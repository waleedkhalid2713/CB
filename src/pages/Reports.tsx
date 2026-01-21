import React, { useState, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { ReportFilters } from '@/components/reports/ReportFilters';
import { ReportDashboard } from '@/components/reports/ReportDashboard';
import { TabularReports } from '@/components/reports/TabularReports';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  useAllPayrollEntries, 
  useSecurityReport, 
  usePFLoanReport, 
  useAdvanceReport,
  useCustomColumnReport,
  ReportFilters as IReportFilters 
} from '@/hooks/useReports';
import { useCustomColumns } from '@/hooks/useCustomColumns';
import { exportToCSV, exportToPDF } from '@/lib/exportUtils';
import { formatCurrency } from '@/lib/payrollCalculations';
import { toast } from 'sonner';
import { LayoutDashboard, TableProperties, TrendingUp } from 'lucide-react';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function Reports() {
  const [filters, setFilters] = useState<IReportFilters>({
    reportType: 'dashboard',
  });
  const [viewMode, setViewMode] = useState<'dashboard' | 'tabular'>('dashboard');

  // Fetch data based on filters
  const { data: payrollEntries = [], isLoading: loadingPayroll } = useAllPayrollEntries(filters);
  const { data: securityData = [], isLoading: loadingSecurity } = useSecurityReport(filters);
  const { data: pfLoanData = [], isLoading: loadingPFLoan } = usePFLoanReport(filters);
  const { data: advanceData = [], isLoading: loadingAdvance } = useAdvanceReport(filters);
  const { data: customColumnData = [], isLoading: loadingCustom } = useCustomColumnReport(filters);
  const { data: customColumns = [] } = useCustomColumns();

  const isLoading = loadingPayroll || loadingSecurity || loadingPFLoan || loadingAdvance || loadingCustom;

  // Get period label for exports
  const getPeriodLabel = () => {
    if (filters.month && filters.year) {
      return `${months[filters.month - 1]} ${filters.year}`;
    } else if (filters.year) {
      return `Year ${filters.year}`;
    }
    return 'Since Inception';
  };

  // Prepare export data based on report type
  const getExportData = () => {
    const reportType = filters.reportType;
    
    if (reportType === 'pf' || reportType === 'dashboard') {
      return payrollEntries.map(entry => ({
        'Period': entry.payroll_run ? `${months[(entry.payroll_run as any).month - 1]} ${(entry.payroll_run as any).year}` : '-',
        'Employee ID': entry.employee?.employee_id || '',
        'Employee Name': entry.employee?.name || '',
        'Branch': entry.employee?.branch?.name || '',
        'Gross Salary': entry.gross_salary || 0,
        'PF Employee': entry.pf_employee || 0,
        'PF Employer': entry.pf_employer || 0,
        'Total PF': (entry.pf_employee || 0) + (entry.pf_employer || 0),
      }));
    }
    
    if (reportType === 'eobi') {
      return payrollEntries.map(entry => ({
        'Period': entry.payroll_run ? `${months[(entry.payroll_run as any).month - 1]} ${(entry.payroll_run as any).year}` : '-',
        'Employee ID': entry.employee?.employee_id || '',
        'Employee Name': entry.employee?.name || '',
        'Branch': entry.employee?.branch?.name || '',
        'EOBI Employee': entry.eobi_employee || 0,
        'EOBI Employer': entry.eobi_employer || 0,
        'Total EOBI': (entry.eobi_employee || 0) + (entry.eobi_employer || 0),
      }));
    }
    
    if (reportType === 'income_tax') {
      return payrollEntries.map(entry => ({
        'Period': entry.payroll_run ? `${months[(entry.payroll_run as any).month - 1]} ${(entry.payroll_run as any).year}` : '-',
        'Employee ID': entry.employee?.employee_id || '',
        'Employee Name': entry.employee?.name || '',
        'Branch': entry.employee?.branch?.name || '',
        'Taxable Income': entry.gross_salary || 0,
        'Tax Before Rebate': entry.tax_before_rebate || 0,
        'Rebate': entry.rebate_amount || 0,
        'Advance Tax Adj': entry.advance_tax_adjustment || 0,
        'Net Tax': entry.income_tax || 0,
      }));
    }
    
    if (reportType === 'security') {
      return securityData.map((item: any) => {
        const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
        return {
          'Employee ID': item.employee?.employee_id || '',
          'Employee Name': item.employee?.name || '',
          'Branch': item.employee?.branch?.name || '',
          'Total Amount': item.total_amount || 0,
          'Monthly Deduction': item.monthly_amount || 0,
          'Installments': item.installment_count || 0,
          'Paid': (item.installments_paid || 0) * (item.monthly_amount || 0),
          'Outstanding': remaining * (item.monthly_amount || 0),
        };
      });
    }
    
    if (reportType === 'pf_loan') {
      return pfLoanData.map((item: any) => {
        const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
        return {
          'Employee ID': item.employee?.employee_id || '',
          'Employee Name': item.employee?.name || '',
          'Branch': item.employee?.branch?.name || '',
          'Reason': item.reason || '-',
          'Loan Amount': item.total_amount || 0,
          'Monthly EMI': item.monthly_amount || 0,
          'Paid': (item.installments_paid || 0) * (item.monthly_amount || 0),
          'Outstanding': remaining * (item.monthly_amount || 0),
        };
      });
    }
    
    if (reportType === 'advance') {
      return advanceData.map((item: any) => {
        const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
        return {
          'Employee ID': item.employee?.employee_id || '',
          'Employee Name': item.employee?.name || '',
          'Branch': item.employee?.branch?.name || '',
          'Reason': item.reason || '-',
          'Advance Amount': item.total_amount || 0,
          'Monthly Deduction': item.monthly_amount || 0,
          'Recovered': (item.installments_paid || 0) * (item.monthly_amount || 0),
          'Outstanding': remaining * (item.monthly_amount || 0),
        };
      });
    }
    
    if (reportType === 'allowances') {
      return payrollEntries.map(entry => ({
        'Period': entry.payroll_run ? `${months[(entry.payroll_run as any).month - 1]} ${(entry.payroll_run as any).year}` : '-',
        'Employee ID': entry.employee?.employee_id || '',
        'Employee Name': entry.employee?.name || '',
        'Branch': entry.employee?.branch?.name || '',
        'House Rent': entry.house_rent_allowance || 0,
        'Medical': entry.medical_allowance || 0,
        'Conveyance': entry.conveyance_allowance || 0,
        'Special': entry.special_allowance || 0,
        'Total': (entry.house_rent_allowance || 0) + (entry.medical_allowance || 0) + 
                 (entry.conveyance_allowance || 0) + (entry.special_allowance || 0),
      }));
    }
    
    if (reportType === 'custom') {
      // Group by employee with all custom column values
      const employeeMap = new Map<string, any>();
      customColumnData.forEach((val: any) => {
        if (!val.employee) return;
        const empId = val.employee_id;
        if (!employeeMap.has(empId)) {
          employeeMap.set(empId, {
            'Employee ID': val.employee.employee_id,
            'Employee Name': val.employee.name,
            'Branch': val.employee.branch?.name || '-',
          });
        }
        const colName = val.column?.name || 'Unknown';
        employeeMap.get(empId)[colName] = val.amount || 0;
      });
      return Array.from(employeeMap.values());
    }
    
    return [];
  };

  const handleExportCSV = () => {
    const data = getExportData();
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }
    const reportName = filters.reportType.replace('_', ' ').toUpperCase();
    exportToCSV(data, `${reportName}_Report_${getPeriodLabel().replace(' ', '_')}`);
    toast.success('Report exported to CSV');
  };

  const handleExportPDF = () => {
    const data = getExportData();
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }
    // Format currency values for PDF
    const formattedData = data.map((row: any) => {
      const newRow: any = {};
      Object.entries(row).forEach(([key, value]) => {
        if (typeof value === 'number' && !key.includes('Installments')) {
          newRow[key] = formatCurrency(value);
        } else {
          newRow[key] = value;
        }
      });
      return newRow;
    });
    const reportName = filters.reportType.replace('_', ' ').toUpperCase();
    exportToPDF(formattedData, `${reportName} Report - ${getPeriodLabel()}`, `${reportName}_Report`);
    toast.success('Report exported to PDF');
  };

  const handleReportSelect = (reportType: string) => {
    setFilters(prev => ({ ...prev, reportType }));
    setViewMode('tabular');
  };

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Reports"
          description="View and export comprehensive payroll reports"
          refreshQueryKeys={['report_payroll_entries', 'security_report', 'pf_loan_report', 'advance_report', 'custom_column_report']}
        >
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={isLoading}
          />
        </PageHeader>

        {/* Filters */}
        <ReportFilters filters={filters} onFiltersChange={setFilters} />

        {/* View Mode Tabs */}
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'dashboard' | 'tabular')}>
          <TabsList>
            <TabsTrigger value="dashboard" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard View
            </TabsTrigger>
            <TabsTrigger value="tabular" className="gap-2">
              <TableProperties className="h-4 w-4" />
              Tabular View (Audit)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <TrendingUp className="h-8 w-8 animate-pulse text-muted-foreground" />
              </div>
            ) : payrollEntries.length === 0 && securityData.length === 0 && 
                 pfLoanData.length === 0 && advanceData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-lg font-medium text-muted-foreground">No data available</p>
                <p className="text-sm text-muted-foreground">
                  {filters.month && filters.year 
                    ? `No payroll processed for ${months[filters.month - 1]} ${filters.year}`
                    : 'Process payroll to generate reports'}
                </p>
              </div>
            ) : (
              <ReportDashboard
                payrollEntries={payrollEntries}
                securityData={securityData}
                pfLoanData={pfLoanData}
                advanceData={advanceData}
                customColumnData={customColumnData}
                onReportSelect={handleReportSelect}
              />
            )}
          </TabsContent>

          <TabsContent value="tabular" className="mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <TrendingUp className="h-8 w-8 animate-pulse text-muted-foreground" />
              </div>
            ) : (
              <TabularReports
                reportType={filters.reportType === 'dashboard' ? 'pf' : filters.reportType}
                payrollEntries={payrollEntries}
                securityData={securityData}
                pfLoanData={pfLoanData}
                advanceData={advanceData}
                customColumnData={customColumnData}
                customColumns={customColumns}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
