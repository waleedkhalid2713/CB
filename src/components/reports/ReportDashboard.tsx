import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/payrollCalculations';
import { 
  PiggyBank, Building2, FileText, Shield, Wallet, TrendingUp, Gift, Columns
} from 'lucide-react';
import { PayrollEntry } from '@/types/database';

interface ReportDashboardProps {
  payrollEntries: PayrollEntry[];
  securityData: any[];
  pfLoanData: any[];
  advanceData: any[];
  customColumnData: any[];
  onReportSelect: (reportType: string) => void;
}

export function ReportDashboard({ 
  payrollEntries, 
  securityData, 
  pfLoanData, 
  advanceData,
  customColumnData,
  onReportSelect 
}: ReportDashboardProps) {
  // Calculate PF totals
  const totalPFEmployee = payrollEntries.reduce((sum, e) => sum + (e.pf_employee || 0), 0);
  const totalPFEmployer = payrollEntries.reduce((sum, e) => sum + (e.pf_employer || 0), 0);
  
  // Calculate EOBI totals
  const totalEobiEmployee = payrollEntries.reduce((sum, e) => sum + (e.eobi_employee || 0), 0);
  const totalEobiEmployer = payrollEntries.reduce((sum, e) => sum + (e.eobi_employer || 0), 0);
  
  // Calculate Income Tax total
  const totalIncomeTax = payrollEntries.reduce((sum, e) => sum + (e.income_tax || 0), 0);
  
  // Calculate Security total
  const totalSecurityDeducted = payrollEntries.reduce((sum, e) => sum + (e.security_installment || 0), 0);
  const totalSecurityOutstanding = securityData.reduce((sum, s) => {
    const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
    return sum + (remaining * (s.monthly_amount || 0));
  }, 0);
  
  // Calculate PF Loan total
  const totalPFLoanDeducted = payrollEntries.reduce((sum, e) => sum + ((e as any).pf_loan_adjustment || 0), 0);
  const totalPFLoanOutstanding = pfLoanData.reduce((sum, s) => {
    const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
    return sum + (remaining * (s.monthly_amount || 0));
  }, 0);
  
  // Calculate Advance total
  const totalAdvanceDeducted = payrollEntries.reduce((sum, e) => sum + ((e as any).advance_adjustment || 0), 0);
  const totalAdvanceOutstanding = advanceData.reduce((sum, s) => {
    const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
    return sum + (remaining * (s.monthly_amount || 0));
  }, 0);
  
  // Calculate Allowances total
  const totalAllowances = payrollEntries.reduce((sum, e) => 
    sum + (e.house_rent_allowance || 0) + (e.medical_allowance || 0) + 
    (e.conveyance_allowance || 0) + (e.special_allowance || 0), 0);
  
  // Calculate Custom Columns total
  const totalCustomIncome = customColumnData
    .filter(c => c.column?.column_type === 'income')
    .reduce((sum, c) => sum + (c.amount || 0), 0);
  const totalCustomDeductions = customColumnData
    .filter(c => c.column?.column_type === 'deduction')
    .reduce((sum, c) => sum + (c.amount || 0), 0);

  const reportCards = [
    {
      title: 'Provident Fund',
      subtitle: 'Employee + Employer Contribution',
      value: formatCurrency(totalPFEmployee + totalPFEmployer),
      detail: `Emp: ${formatCurrency(totalPFEmployee)} | Empr: ${formatCurrency(totalPFEmployer)}`,
      icon: PiggyBank,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      reportType: 'pf',
    },
    {
      title: 'EOBI',
      subtitle: 'Social Security Contribution',
      value: formatCurrency(totalEobiEmployee + totalEobiEmployer),
      detail: `Emp: ${formatCurrency(totalEobiEmployee)} | Empr: ${formatCurrency(totalEobiEmployer)}`,
      icon: Building2,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      reportType: 'eobi',
    },
    {
      title: 'Income Tax',
      subtitle: 'Tax Deducted at Source',
      value: formatCurrency(totalIncomeTax),
      detail: `${payrollEntries.filter(e => (e.income_tax || 0) > 0).length} employees taxable`,
      icon: FileText,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      reportType: 'income_tax',
    },
    {
      title: 'Staff Security',
      subtitle: 'Security Deductions',
      value: formatCurrency(totalSecurityDeducted),
      detail: `Outstanding: ${formatCurrency(totalSecurityOutstanding)}`,
      icon: Shield,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      reportType: 'security',
    },
    {
      title: 'PF Loan',
      subtitle: 'Loan Recovery',
      value: formatCurrency(totalPFLoanDeducted),
      detail: `Outstanding: ${formatCurrency(totalPFLoanOutstanding)}`,
      icon: Wallet,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      reportType: 'pf_loan',
    },
    {
      title: 'Advance Adjustment',
      subtitle: 'Advance Recovery',
      value: formatCurrency(totalAdvanceDeducted),
      detail: `Outstanding: ${formatCurrency(totalAdvanceOutstanding)}`,
      icon: TrendingUp,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-100',
      reportType: 'advance',
    },
    {
      title: 'Allowances',
      subtitle: 'Total Allowances Paid',
      value: formatCurrency(totalAllowances),
      detail: `HRA, Medical, Conveyance, Special`,
      icon: Gift,
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
      reportType: 'allowances',
    },
    {
      title: 'Custom Columns',
      subtitle: 'User-Defined Income/Deductions',
      value: formatCurrency(totalCustomIncome - totalCustomDeductions),
      detail: `Income: ${formatCurrency(totalCustomIncome)} | Ded: ${formatCurrency(totalCustomDeductions)}`,
      icon: Columns,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
      reportType: 'custom',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {reportCards.map((card) => (
          <Card 
            key={card.reportType}
            className="cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02]"
            onClick={() => onReportSelect(card.reportType)}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.bgColor}`}>
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                </div>
                <div>
                  <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                  <p className="text-xs text-muted-foreground">{card.subtitle}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{card.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
