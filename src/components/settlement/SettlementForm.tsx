import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCurrency, getMonthName } from '@/lib/payrollEngine';
import { Employee, SecurityInstallment, Attendance, CalculationBasis } from '@/types/database';
import { FileText, ClipboardList } from 'lucide-react';
import { format } from 'date-fns';
import { API_CONFIG } from '@/lib/api/config';
import { attendanceService } from '@/lib/api/services/attendanceService';
import { fetchPayrollEntries } from '@/lib/api/services/reportsService';
import { supabase } from '@/integrations/supabase/client';
import { usePayrollSettings } from '@/hooks/useSettings';
import { useDocumentApprovers } from '@/hooks/useDocumentApprovers';
import { SettlementDetailPage } from './SettlementDetailPage';
import { SettlementSummaryPage } from './SettlementSummaryPage';

interface SecurityRefundItem {
  month: number;
  year: number;
  amount: number;
}

interface AllowanceConfig {
  houseRent: boolean;
  medical: boolean;
  conveyance: boolean;
  special: boolean;
}

interface SettlementMonth {
  month: number;
  year: number;
  workedDays: number;
  daysInMonth: number;
  isLoading: boolean;
}

interface AdditionalItem {
  id: string;
  explanation: string;
  amount: number;
}

interface SettlementFormData {
  selectedMonth: number;
  selectedYear: number;
  currentSalary: number;
  workedDays: number;
  daysInMonth: number;
  monthSalary: number;
  houseRentAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  proRatedAllowances: number;
  securityRefunds: SecurityRefundItem[];
  securityRefundTotal: number;
  additionalIncomes: AdditionalItem[];
  additionalDeductions: AdditionalItem[];
  eobiDeduction: number;
  taxDeduction: number;
  insuranceDeduction: number;
  grossAdditions: number;
  grossDeductions: number;
  netPayable: number;
}

interface PFFormData {
  employeeShare: number;
  employerShare: number;
  employeeShareDeduction: number;
  employerShareDeduction: number;
  pfLoanDeduction: number;
  otherPFDeductions: number;
  netPFPayable: number;
}

interface ExistingSettlementData {
  proRatedSalary?: number;
  proRatedAllowances?: number;
  securityRefundTotal?: number;
  grossDeductions?: number;
  pfEmployeeTotal?: number;
  pfEmployerTotal?: number;
  pfLoanDeduction?: number;
  pfOtherDeductions?: number;
  workedDays?: number;
}

interface SettlementFormProps {
  employee: Employee;
  attendance: Attendance | null;
  securityInstallments: SecurityInstallment[];
  pfContributions: { employee: number; employer: number };
  onProcessSettlement: (data: {
    settlementData: SettlementFormData;
    pfData: PFFormData;
    confirmationText: string;
  }) => void;
  isProcessing: boolean;
  existingData?: ExistingSettlementData;
}

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

function getNextMonth(month: number, year: number): { month: number; year: number } {
  if (month === 12) {
    return { month: 1, year: year + 1 };
  }
  return { month: month + 1, year };
}

function buildSettlementMonths(
  startMonth: number,
  startYear: number,
  endMonth: number,
  endYear: number,
  calculationBasis: CalculationBasis
): SettlementMonth[] {
  const months: SettlementMonth[] = [];
  let month = startMonth;
  let year = startYear;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const daysInMonth = calculationBasis === 'Standard 30 Days'
      ? 30
      : getDaysInMonth(month, year);

    months.push({
      month,
      year,
      workedDays: 0,
      daysInMonth,
      isLoading: true,
    });

    const next = getNextMonth(month, year);
    month = next.month;
    year = next.year;
  }

  return months;
}

export function SettlementForm({
  employee,
  attendance,
  securityInstallments,
  pfContributions,
  onProcessSettlement,
  isProcessing,
  existingData,
}: SettlementFormProps) {
  const { data: payrollSettings } = usePayrollSettings();
  const { data: documentApprovers = [] } = useDocumentApprovers('final_settlement');
  
  const calculationBasis: CalculationBasis = payrollSettings?.calculation_basis || 'Standard 30 Days';
  
  // Current tab
  const [activeTab, setActiveTab] = useState('details');
  
  // Last processed payroll month tracking
  const [lastPayrollMonth, setLastPayrollMonth] = useState<{ month: number; year: number } | null>(null);
  const [isLoadingLastPayroll, setIsLoadingLastPayroll] = useState(true);

  // Multiple settlement months
  const [settlementMonths, setSettlementMonths] = useState<SettlementMonth[]>([]);

  const initialDaysInMonth = calculationBasis === 'Standard 30 Days' 
    ? 30 
    : getDaysInMonth(currentMonth, currentYear);
  const workedDays = existingData?.workedDays || attendance?.worked_days || 0;

  // Allowance selection state
  const [allowanceConfig, setAllowanceConfig] = useState<AllowanceConfig>({
    houseRent: true,
    medical: true,
    conveyance: true,
    special: true,
  });

  // Settlement form state
  const [settlementData, setSettlementData] = useState<SettlementFormData>({
    selectedMonth: currentMonth,
    selectedYear: currentYear,
    currentSalary: employee.base_salary || 0,
    workedDays: workedDays,
    daysInMonth: initialDaysInMonth,
    monthSalary: existingData?.proRatedSalary || 0,
    houseRentAllowance: employee.house_rent_allowance || 0,
    medicalAllowance: employee.medical_allowance || 0,
    conveyanceAllowance: employee.conveyance_allowance || 0,
    specialAllowance: employee.special_allowance || 0,
    proRatedAllowances: existingData?.proRatedAllowances || 0,
    securityRefunds: [],
    securityRefundTotal: existingData?.securityRefundTotal || 0,
    additionalIncomes: [],
    additionalDeductions: [],
    eobiDeduction: 0,
    taxDeduction: 0,
    insuranceDeduction: 0,
    grossAdditions: 0,
    grossDeductions: existingData?.grossDeductions || 0,
    netPayable: 0,
  });

  // Provident Fund form state
  const [pfData, setPFData] = useState<PFFormData>({
    employeeShare: existingData?.pfEmployeeTotal || pfContributions.employee,
    employerShare: existingData?.pfEmployerTotal || pfContributions.employer,
    employeeShareDeduction: 0,
    employerShareDeduction: 0,
    pfLoanDeduction: existingData?.pfLoanDeduction || 0,
    otherPFDeductions: existingData?.pfOtherDeductions || 0,
    netPFPayable: 0,
  });

  // Get approvers by type
  const preparedBy = documentApprovers.filter(a => a.approver_type === 'prepared_by');
  const checkedBy = documentApprovers.filter(a => a.approver_type === 'checked_by');
  const approvedBy = documentApprovers.filter(a => a.approver_type === 'approved_by');

  // Fetch the last processed payroll month for the employee
  useEffect(() => {
    const fetchLastPayrollMonth = async () => {
      if (!employee.id) return;
      setIsLoadingLastPayroll(true);
      
      try {
        // Get last processed payroll entry for this employee
        let latestMonth = 0;
        let latestYear = 0;

        if (API_CONFIG.useLocalBackend) {
          const entries = await fetchPayrollEntries({
            reportType: 'payroll-entries',
            employeeId: employee.id,
          });

          entries.forEach((entry: any) => {
            const run = entry.payroll_run;
            if (run && run.status === 'Processed') {
              if (run.year > latestYear || (run.year === latestYear && run.month > latestMonth)) {
                latestMonth = run.month;
                latestYear = run.year;
              }
            }
          });
        } else {
          const { data: entries, error } = await supabase
            .from('payroll_entries')
            .select(`
              payroll_run_id,
              payroll_run:payroll_runs(month, year, status)
            `)
            .eq('employee_id', employee.id);
          
          if (error) throw error;

          (entries || []).forEach((entry: any) => {
            const run = entry.payroll_run;
            if (run && run.status === 'Processed') {
              if (run.year > latestYear || (run.year === latestYear && run.month > latestMonth)) {
                latestMonth = run.month;
                latestYear = run.year;
              }
            }
          });
        }

        let startMonth = currentMonth;
        let startYear = currentYear;

        if (API_CONFIG.useLocalBackend) {
          const entries = await fetchPayrollEntries({
            reportType: 'payroll-entries',
            employeeId: employee.id,
          });

          entries.forEach((entry: any) => {
            const run = entry.payroll_run;
            if (run && run.status === 'Processed') {
              if (run.year > latestYear || (run.year === latestYear && run.month > latestMonth)) {
                latestMonth = run.month;
                latestYear = run.year;
              }
            }
          });
        } else {
          const { data: entries, error } = await supabase
            .from('payroll_entries')
            .select(`
              payroll_run_id,
              payroll_run:payroll_runs(month, year, status)
            `)
            .eq('employee_id', employee.id);
          
          if (error) throw error;

          (entries || []).forEach((entry: any) => {
            const run = entry.payroll_run;
            if (run && run.status === 'Processed') {
              if (run.year > latestYear || (run.year === latestYear && run.month > latestMonth)) {
                latestMonth = run.month;
                latestYear = run.year;
              }
            }
          });
        }
        codex/access-project-link-on-github-4qgkdu
        let startMonth = currentMonth;
        let startYear = currentYear;
        main
        if (latestMonth > 0 && latestYear > 0) {
          setLastPayrollMonth({ month: latestMonth, year: latestYear });
          const nextMonthData = getNextMonth(latestMonth, latestYear);
          startMonth = nextMonthData.month;
          startYear = nextMonthData.year;
        }

        const months = buildSettlementMonths(
          startMonth,
          startYear,
          currentMonth,
          currentYear,
          calculationBasis
        );

        setSettlementMonths(months.length > 0 ? months : [{
          month: currentMonth,
          year: currentYear,
          workedDays: 0,
          daysInMonth: calculationBasis === 'Standard 30 Days'
            ? 30
            : getDaysInMonth(currentMonth, currentYear),
          isLoading: true,
        }]);
      } catch (err) {
        console.error('Error fetching last payroll month:', err);
        // Default to current month on error
        const daysInMonth = calculationBasis === 'Standard 30 Days' 
          ? 30 
          : getDaysInMonth(currentMonth, currentYear);
        
        setSettlementMonths([{
          month: currentMonth,
          year: currentYear,
          workedDays: 0,
          daysInMonth,
          isLoading: true,
        }]);
      } finally {
        setIsLoadingLastPayroll(false);
      }
    };

    fetchLastPayrollMonth();
  }, [employee.id, calculationBasis]);

  // Fetch attendance for each settlement month
  useEffect(() => {
    const fetchAttendanceForMonths = async () => {
      if (!employee.id || settlementMonths.length === 0) return;

      const updatedMonths = await Promise.all(
        settlementMonths.map(async (sm) => {
          const daysInMonth = calculationBasis === 'Standard 30 Days' 
            ? 30 
            : getDaysInMonth(sm.month, sm.year);
          let attendanceData = null;

          if (sm.isLoading) {
            attendanceData = await attendanceService.getByEmployee(employee.id, sm.month, sm.year);
          }

          return {
            ...sm,
            workedDays: sm.isLoading ? attendanceData?.worked_days || 0 : sm.workedDays,
            daysInMonth,
            isLoading: false,
          };
        })
      );

      setSettlementMonths(updatedMonths);
    };

    // Only fetch if there are months with isLoading true
    if (settlementMonths.some(sm => sm.isLoading)) {
      fetchAttendanceForMonths();
    }
  }, [employee.id, settlementMonths, calculationBasis]);

  // Update total worked days in settlementData when settlementMonths changes
  useEffect(() => {
    const totalWorkedDays = settlementMonths.reduce((sum, sm) => sum + sm.workedDays, 0);
    const totalDaysInMonth = settlementMonths.reduce((sum, sm) => sum + sm.daysInMonth, 0);
    
    setSettlementData(prev => ({
      ...prev,
      workedDays: totalWorkedDays,
      daysInMonth: totalDaysInMonth || 30,
    }));
  }, [settlementMonths]);

  // Add a new settlement month
  const handleAddMonth = () => {
    const lastMonth = settlementMonths[settlementMonths.length - 1];
    if (!lastMonth) return;

    const nextMonthData = getNextMonth(lastMonth.month, lastMonth.year);
    const daysInMonth = calculationBasis === 'Standard 30 Days'
      ? 30
      : getDaysInMonth(nextMonthData.month, nextMonthData.year);

    setSettlementMonths(prev => [...prev, {
      month: nextMonthData.month,
      year: nextMonthData.year,
      workedDays: 0,
      daysInMonth,
      isLoading: true,
    }]);
  };

  // Remove a settlement month
  const handleRemoveMonth = (index: number) => {
    if (settlementMonths.length <= 1) return;
    setSettlementMonths(prev => prev.filter((_, i) => i !== index));
  };

  // Update worked days for a specific month
  const handleUpdateWorkedDays = (index: number, days: number) => {
    setSettlementMonths(prev => prev.map((sm, i) =>
      i === index ? { ...sm, workedDays: days } : sm
    ));
  };

  // Calculate security refunds from installment history
  useEffect(() => {
    const refunds: SecurityRefundItem[] = securityInstallments.flatMap(installment => {
      const items: SecurityRefundItem[] = [];
      let currentMonth = installment.start_month;
      let currentYear = installment.start_year;
      
      for (let i = 0; i < installment.installments_paid; i++) {
        items.push({
          month: currentMonth,
          year: currentYear,
          amount: installment.monthly_amount,
        });
        currentMonth++;
        if (currentMonth > 12) {
          currentMonth = 1;
          currentYear++;
        }
      }
      return items;
    });

    const refundTotal = refunds.reduce((sum, r) => sum + r.amount, 0);
    
    setSettlementData(prev => ({
      ...prev,
      securityRefunds: refunds,
      securityRefundTotal: refundTotal,
    }));
  }, [securityInstallments]);

  // Recalculate settlements when inputs change
  useEffect(() => {
    const monthSalary = (settlementData.currentSalary / settlementData.daysInMonth) * settlementData.workedDays;
    
    // Only include selected allowances
    let totalAllowances = 0;
    if (allowanceConfig.houseRent) totalAllowances += settlementData.houseRentAllowance;
    if (allowanceConfig.medical) totalAllowances += settlementData.medicalAllowance;
    if (allowanceConfig.conveyance) totalAllowances += settlementData.conveyanceAllowance;
    if (allowanceConfig.special) totalAllowances += settlementData.specialAllowance;
    
    const proRatedAllowances = (totalAllowances / settlementData.daysInMonth) * settlementData.workedDays;
    
    // Calculate additional incomes total
    const additionalIncomeTotal = settlementData.additionalIncomes.reduce((sum, item) => sum + item.amount, 0);
    
    // Calculate additional deductions total
    const additionalDeductionsTotal = settlementData.additionalDeductions.reduce((sum, item) => sum + item.amount, 0);
    
    const grossAdditions = monthSalary + proRatedAllowances + settlementData.securityRefundTotal + additionalIncomeTotal;
    const grossDeductions = settlementData.eobiDeduction + settlementData.taxDeduction + 
      settlementData.insuranceDeduction + additionalDeductionsTotal;
    const netPayable = Math.max(0, grossAdditions - grossDeductions);

    setSettlementData(prev => ({
      ...prev,
      monthSalary: Math.round(monthSalary),
      proRatedAllowances: Math.round(proRatedAllowances),
      grossAdditions: Math.round(grossAdditions),
      grossDeductions: Math.round(grossDeductions),
      netPayable: Math.round(netPayable),
    }));
  }, [
    settlementData.currentSalary,
    settlementData.workedDays,
    settlementData.daysInMonth,
    settlementData.houseRentAllowance,
    settlementData.medicalAllowance,
    settlementData.conveyanceAllowance,
    settlementData.specialAllowance,
    settlementData.securityRefundTotal,
    settlementData.additionalIncomes,
    settlementData.additionalDeductions,
    settlementData.eobiDeduction,
    settlementData.taxDeduction,
    settlementData.insuranceDeduction,
    allowanceConfig,
  ]);

  // Recalculate Provident Fund when inputs change
  useEffect(() => {
    const totalContributions = pfData.employeeShare + pfData.employerShare;
    const totalDeductions = pfData.employeeShareDeduction + pfData.employerShareDeduction + 
      pfData.pfLoanDeduction + pfData.otherPFDeductions;
    const netPFPayable = Math.max(0, totalContributions - totalDeductions);
    
    setPFData(prev => ({
      ...prev,
      netPFPayable: Math.round(netPFPayable),
    }));
  }, [
    pfData.employeeShare, 
    pfData.employerShare, 
    pfData.employeeShareDeduction,
    pfData.employerShareDeduction,
    pfData.pfLoanDeduction, 
    pfData.otherPFDeductions
  ]);

  const confirmationText = `I, ${employee.name} bearing CNIC No ${employee.cnic}, hereby confirm that I have received my final settlement and Provident Fund dues as detailed above. I acknowledge that all calculations are correct and I have no further claims against the organization.`;

  const getMonthNameLocal = (month: number) => {
    return format(new Date(2000, month - 1, 1), 'MMM');
  };

  const handleSubmit = () => {
    onProcessSettlement({
      settlementData,
      pfData,
      confirmationText,
    });
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="details" className="gap-2">
            <ClipboardList className="h-4 w-4" />
            Details
          </TabsTrigger>
          <TabsTrigger value="summary" className="gap-2">
            <FileText className="h-4 w-4" />
            Summary
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <SettlementDetailPage
            employee={employee}
            settlementData={settlementData}
            setSettlementData={setSettlementData}
            pfData={pfData}
            setPFData={setPFData}
            allowanceConfig={allowanceConfig}
            setAllowanceConfig={setAllowanceConfig}
            settlementMonths={settlementMonths}
            setSettlementMonths={setSettlementMonths}
            lastPayrollMonth={lastPayrollMonth}
            isLoadingLastPayroll={isLoadingLastPayroll}
            calculationBasis={calculationBasis}
            getMonthNameLocal={getMonthNameLocal}
            handleAddMonth={handleAddMonth}
            handleRemoveMonth={handleRemoveMonth}
            handleUpdateWorkedDays={handleUpdateWorkedDays}
            preparedBy={preparedBy}
            checkedBy={checkedBy}
            approvedBy={approvedBy}
          />
        </TabsContent>

        <TabsContent value="summary" className="mt-6">
          <SettlementSummaryPage
            employee={employee}
            settlementData={settlementData}
            pfData={pfData}
            confirmationText={confirmationText}
            onSubmit={handleSubmit}
            isProcessing={isProcessing}
            preparedBy={preparedBy}
            checkedBy={checkedBy}
            approvedBy={approvedBy}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
