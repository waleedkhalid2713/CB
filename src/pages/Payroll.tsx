import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PayrollTable } from '@/components/payroll/PayrollTable';
import { PayrollSummaryCard } from '@/components/payroll/PayrollSummaryCard';
import { useEmployees } from '@/hooks/useEmployees';
import { useBranches } from '@/hooks/useBranches';
import { usePayrollSettings, useTaxSlabs, useEobiSettings } from '@/hooks/useSettings';
import { usePayrollRuns, usePayrollRun, usePayrollEntries, useCreatePayrollRun, useInsertPayrollEntries, useUpdatePayrollRun, useDeletePayrollRun } from '@/hooks/usePayrollRuns';
import { useSecurityInstallments, useUpdateSecurityInstallment } from '@/hooks/useSecurityInstallments';
import { 
  usePFLoanInstallments, 
  useAdvanceInstallments, 
  useSkipLog,
  useUpdatePFLoanInstallment,
  useUpdateAdvanceInstallment,
  useUpdateSecurityInstallmentNew
} from '@/hooks/useInstallments';
import { useCustomColumns, useCustomColumnValues } from '@/hooks/useCustomColumns';
import { useAttendance } from '@/hooks/useAttendance';
import { calculatePayrollEntry, getMonthName, getDaysInMonth, SkipLogEntryForPayroll } from '@/lib/payrollEngine';
import { exportToExcel, exportToCSV, exportToPDF, transformPayrollEntriesForExport } from '@/lib/exportUtils';
import { PayrollEntry } from '@/types/database';
import { Calculator, Play, Loader2, Lock, Unlock, Download, AlertCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const years = [currentYear - 1, currentYear, currentYear + 1];

export default function Payroll() {
  const { data: employees = [], isLoading: employeesLoading } = useEmployees();
  const { data: branches = [] } = useBranches();
  const { data: payrollSettings, isLoading: settingsLoading } = usePayrollSettings();
  const { data: taxSlabs = [] } = useTaxSlabs();
  const { data: eobiSettings = [] } = useEobiSettings();
  const { data: installments = [] } = useSecurityInstallments();
  const { data: pfLoanInstallments = [] } = usePFLoanInstallments();
  const { data: advanceInstallments = [] } = useAdvanceInstallments();
  const { data: skipLog = [] } = useSkipLog();
  const { data: customColumns = [] } = useCustomColumns();
  
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showLockDialog, setShowLockDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [lockAction, setLockAction] = useState<'lock' | 'unlock'>('lock');

  const { data: columnValues = [] } = useCustomColumnValues(selectedMonth, selectedYear);
  const { data: existingRun } = usePayrollRun(selectedMonth, selectedYear);
  const { data: existingEntries = [] } = usePayrollEntries(existingRun?.id || '');
  const { data: attendance = [] } = useAttendance(selectedMonth, selectedYear);
  
  const createPayrollRun = useCreatePayrollRun();
  const insertPayrollEntries = useInsertPayrollEntries();
  const updatePayrollRun = useUpdatePayrollRun();
  const deletePayrollRun = useDeletePayrollRun();
  const updateSecurityInstallment = useUpdateSecurityInstallmentNew();
  const updatePFLoanInstallment = useUpdatePFLoanInstallment();
  const updateAdvanceInstallment = useUpdateAdvanceInstallment();

  const activeEmployees = employees.filter(e => e.employment_status === 'Active');
  const isLoading = employeesLoading || settingsLoading;
  const hasAttendance = attendance.length > 0;
  const isLocked = existingRun?.is_locked || false;

  const handleProcessPayroll = async () => {
    if (activeEmployees.length === 0) {
      toast.error('No active employees to process');
      return;
    }

    if (!payrollSettings) {
      toast.error('Payroll settings not configured');
      return;
    }

    if (!hasAttendance) {
      toast.error('Please import attendance first before processing payroll');
      return;
    }

    if (isLocked) {
      toast.error('This payroll is locked. Unlock it first to make changes.');
      return;
    }

    setIsProcessing(true);
    
    try {
      // Create or get existing payroll run
      const run = await createPayrollRun.mutateAsync({ month: selectedMonth, year: selectedYear });
      
      // Calculate payroll for each active employee
      const entries: Omit<PayrollEntry, 'id' | 'created_at' | 'payroll_run_id' | 'employee'>[] = [];
      let totalGross = 0;
      let totalNet = 0;
      let totalDeductions = 0;

      const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);

      for (const employee of activeEmployees) {
        // Get attendance for employee or use full month
        const employeeAttendance = attendance.find(a => a.employee_id === employee.id);
        const workedDays = employeeAttendance?.worked_days ?? daysInMonth;
        
        // Get EOBI settings for employee's branch (branch-specific first, then fallback to global)
        const branchEobi = eobiSettings.find(e => e.branch_id === employee.branch_id) 
          || eobiSettings.find(e => !e.branch_id) 
          || eobiSettings[0] 
          || null;
        
        // Get security installment for employee
        const employeeInstallment = installments.find(
          i => i.employee_id === employee.id && i.is_active
        ) || null;

        // Get PF Loan installment for employee
        const employeePFLoan = pfLoanInstallments.find(
          i => i.employee_id === employee.id && i.is_active
        ) || null;

        // Get Advance installment for employee
        const employeeAdvance = advanceInstallments.find(
          i => i.employee_id === employee.id && i.is_active
        ) || null;

        // Get custom column values for employee
        const employeeColumnValues = columnValues.filter(
          cv => cv.employee_id === employee.id
        );

        // Convert skip log to format needed for calculation
        const skipLogForPayroll: SkipLogEntryForPayroll[] = skipLog.map(s => ({
          plan_id: s.plan_id,
          skip_month: s.skip_month,
          skip_year: s.skip_year,
        }));

        const entry = calculatePayrollEntry(
          employee,
          payrollSettings,
          taxSlabs,
          branchEobi,
          employeeColumnValues,
          employeeInstallment,
          workedDays,
          selectedMonth,
          selectedYear,
          employeePFLoan,
          employeeAdvance,
          skipLogForPayroll
        );

        entries.push(entry);
        totalGross += entry.gross_salary || 0;
        totalNet += entry.net_salary || 0;
        totalDeductions += entry.total_deductions || 0;

        // Update installments_paid for each plan that was deducted (not skipped)
        if (employeeInstallment && (entry.security_installment || 0) > 0 && !entry.installment_skipped) {
          await updateSecurityInstallment.mutateAsync({
            id: employeeInstallment.id,
            installments_paid: (employeeInstallment.installments_paid || 0) + 1,
          });
        }

        if (employeePFLoan && (entry.pf_loan_adjustment || 0) > 0 && !entry.pf_loan_skipped) {
          await updatePFLoanInstallment.mutateAsync({
            id: employeePFLoan.id,
            installments_paid: (employeePFLoan.installments_paid || 0) + 1,
          });
        }

        if (employeeAdvance && (entry.advance_adjustment || 0) > 0 && !entry.advance_skipped) {
          await updateAdvanceInstallment.mutateAsync({
            id: employeeAdvance.id,
            installments_paid: (employeeAdvance.installments_paid || 0) + 1,
          });
        }
      }

      // Insert payroll entries
      await insertPayrollEntries.mutateAsync({ runId: run.id, entries });

      // Update payroll run with totals
      await updatePayrollRun.mutateAsync({
        id: run.id,
        total_employees: activeEmployees.length,
        total_gross: totalGross,
        total_net: totalNet,
        total_deductions: totalDeductions,
        status: 'Processed',
        processed_at: new Date().toISOString(),
      });

      toast.success(`Payroll processed for ${getMonthName(selectedMonth)} ${selectedYear}`);
    } catch (error) {
      console.error('Payroll processing error:', error);
      toast.error('Failed to process payroll');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLockUnlock = async () => {
    if (!existingRun) return;
    
    await updatePayrollRun.mutateAsync({
      id: existingRun.id,
      is_locked: lockAction === 'lock',
    });
    
    toast.success(`Payroll ${lockAction === 'lock' ? 'locked' : 'unlocked'} successfully`);
    setShowLockDialog(false);
  };

  const handleDeletePayroll = async () => {
    if (!existingRun) return;
    
    try {
      // Revert installments_paid for each entry that had a deduction
      for (const entry of existingEntries) {
        const employee = employees.find(e => e.id === entry.employee_id);
        if (!employee) continue;

        // Cast entry to access additional fields from database
        const extEntry = entry as PayrollEntry & {
          pf_loan_adjustment?: number;
          pf_loan_skipped?: boolean;
          advance_adjustment?: number;
          advance_skipped?: boolean;
        };

        // Revert security installment
        if ((entry.security_installment || 0) > 0 && !entry.installment_skipped) {
          const empInstallment = installments.find(
            i => i.employee_id === employee.id && i.is_active
          );
          if (empInstallment && (empInstallment.installments_paid || 0) > 0) {
            await updateSecurityInstallment.mutateAsync({
              id: empInstallment.id,
              installments_paid: (empInstallment.installments_paid || 0) - 1,
            });
          }
        }

        // Revert PF Loan installment
        if ((extEntry.pf_loan_adjustment || 0) > 0 && !extEntry.pf_loan_skipped) {
          const empPFLoan = pfLoanInstallments.find(
            i => i.employee_id === employee.id && i.is_active
          );
          if (empPFLoan && (empPFLoan.installments_paid || 0) > 0) {
            await updatePFLoanInstallment.mutateAsync({
              id: empPFLoan.id,
              installments_paid: (empPFLoan.installments_paid || 0) - 1,
            });
          }
        }

        // Revert Advance installment
        if ((extEntry.advance_adjustment || 0) > 0 && !extEntry.advance_skipped) {
          const empAdvance = advanceInstallments.find(
            i => i.employee_id === employee.id && i.is_active
          );
          if (empAdvance && (empAdvance.installments_paid || 0) > 0) {
            await updateAdvanceInstallment.mutateAsync({
              id: empAdvance.id,
              installments_paid: (empAdvance.installments_paid || 0) - 1,
            });
          }
        }
      }

      await deletePayrollRun.mutateAsync(existingRun.id);
      toast.success('Payroll deleted and installment progress reverted');
      setShowDeleteDialog(false);
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete payroll');
    }
  };

  const handleExport = () => {
    if (existingEntries.length === 0) return;
    
    const exportData = transformPayrollEntriesForExport(existingEntries, employees, branches);
    exportToExcel(exportData, `Payroll_${getMonthName(selectedMonth)}_${selectedYear}`, 'Payroll');
    toast.success('Payroll exported successfully');
  };

  const handleExportCSV = () => {
    if (existingEntries.length === 0) return;
    const exportData = transformPayrollEntriesForExport(existingEntries, employees, branches);
    exportToCSV(exportData, `Payroll_${getMonthName(selectedMonth)}_${selectedYear}`);
    toast.success('Payroll exported to CSV');
  };

  const handleExportPDF = () => {
    if (existingEntries.length === 0) return;
    const exportData = existingEntries.map(entry => {
      const employee = employees.find(e => e.id === entry.employee_id);
      return {
        'Emp ID': employee?.employee_id || '',
        'Name': employee?.name || '',
        'Gross': entry.gross_salary || 0,
        'Deductions': entry.total_deductions || 0,
        'Net': entry.net_salary || 0,
      };
    });
    exportToPDF(exportData, `Payroll - ${getMonthName(selectedMonth)} ${selectedYear}`, 'Payroll');
    toast.success('Payroll exported to PDF');
  };

  const openLockDialog = (action: 'lock' | 'unlock') => {
    setLockAction(action);
    setShowLockDialog(true);
  };

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Process Payroll"
          description="Calculate and process monthly payroll for all employees"
        >
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={existingEntries.length === 0}
          />
        </PageHeader>

        {/* Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Payroll Period
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 md:flex-row md:items-end">
              <div className="space-y-2">
                <label className="text-sm font-medium">Month</label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                      <SelectItem key={month} value={month.toString()}>{getMonthName(month)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Year</label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(year => (
                      <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button 
                onClick={handleProcessPayroll} 
                disabled={isProcessing || isLoading || isLocked || !hasAttendance}
                className="gap-2"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Process Payroll
                  </>
                )}
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {activeEmployees.length} active employees will be processed
                  </p>
                  {!hasAttendance && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Please import attendance for {getMonthName(selectedMonth)} {selectedYear} before processing payroll.
                      </AlertDescription>
                    </Alert>
                  )}
                  {existingRun && (
                    <p className={isLocked ? "text-destructive" : "text-amber-600"}>
                      {isLocked ? (
                        <>🔒 Payroll is locked for {getMonthName(selectedMonth)} {selectedYear}.</>
                      ) : (
                        <>Payroll already processed for {getMonthName(selectedMonth)} {selectedYear}. Processing again will update the calculations.</>
                      )}
                    </p>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        {existingRun && (
          <div className="animate-slide-up">
            <div className="flex justify-between items-start mb-4">
              <PayrollSummaryCard run={existingRun} />
            </div>
            <div className="flex gap-2 mt-4 flex-wrap">
              {isLocked ? (
                <Button variant="outline" onClick={() => openLockDialog('unlock')} className="gap-2">
                  <Unlock className="h-4 w-4" />
                  Unlock Payroll
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => openLockDialog('lock')} className="gap-2">
                    <Lock className="h-4 w-4" />
                    Lock Payroll
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowDeleteDialog(true)} 
                    className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Payroll
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={handleExport} disabled={existingEntries.length === 0} className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        )}

        {/* Payroll Table */}
        {existingEntries.length > 0 && (
          <Card className="animate-slide-up">
            <CardHeader>
              <CardTitle>Payroll Details</CardTitle>
            </CardHeader>
            <CardContent>
              <PayrollTable 
                entries={existingEntries} 
                employees={employees}
                branches={branches}
              />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Lock/Unlock Confirmation Dialog */}
      <AlertDialog open={showLockDialog} onOpenChange={setShowLockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lockAction === 'lock' ? 'Lock Payroll?' : 'Unlock Payroll?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lockAction === 'lock' 
                ? 'Locking the payroll will prevent any modifications. Only unlock if corrections are needed.'
                : 'Unlocking will allow editing this payroll run. Make sure you have proper authorization.'
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleLockUnlock}>
              {lockAction === 'lock' ? 'Lock' : 'Unlock'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payroll Run?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the payroll run for {getMonthName(selectedMonth)} {selectedYear} and all associated payroll entries. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeletePayroll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Payroll
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
