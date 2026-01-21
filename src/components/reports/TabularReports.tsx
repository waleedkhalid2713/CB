import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/lib/payrollCalculations';
import { PayrollEntry, CustomColumn } from '@/types/database';
import { 
  PiggyBank, Building2, FileText, Shield, Wallet, TrendingUp, Gift, Columns
} from 'lucide-react';

interface TabularReportsProps {
  reportType: string;
  payrollEntries: (PayrollEntry & { payroll_run?: { month: number; year: number } })[];
  securityData: any[];
  pfLoanData: any[];
  advanceData: any[];
  customColumnData: any[];
  customColumns: CustomColumn[];
}

const months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export function TabularReports({
  reportType,
  payrollEntries,
  securityData,
  pfLoanData,
  advanceData,
  customColumnData,
  customColumns,
}: TabularReportsProps) {
  const getMonthYear = (entry: any) => {
    if (entry.payroll_run) {
      return `${months[entry.payroll_run.month - 1]} ${entry.payroll_run.year}`;
    }
    return '-';
  };

  // PF Report
  if (reportType === 'pf') {
    const totalEmployee = payrollEntries.reduce((sum, e) => sum + (e.pf_employee || 0), 0);
    const totalEmployer = payrollEntries.reduce((sum, e) => sum + (e.pf_employer || 0), 0);
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-emerald-600" />
            Provident Fund Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">Gross Salary</TableHead>
                  <TableHead className="text-right">PF (Employee)</TableHead>
                  <TableHead className="text-right">PF (Employer)</TableHead>
                  <TableHead className="text-right">Total PF</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payrollEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{getMonthYear(entry)}</TableCell>
                    <TableCell>{entry.employee?.employee_id || '-'}</TableCell>
                    <TableCell className="font-medium">{entry.employee?.name || '-'}</TableCell>
                    <TableCell>{entry.employee?.branch?.name || '-'}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.gross_salary || 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.pf_employee || 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.pf_employer || 0)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency((entry.pf_employee || 0) + (entry.pf_employer || 0))}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={5}>Total</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployee)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployer)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployee + totalEmployer)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // EOBI Report
  if (reportType === 'eobi') {
    const totalEmployee = payrollEntries.reduce((sum, e) => sum + (e.eobi_employee || 0), 0);
    const totalEmployer = payrollEntries.reduce((sum, e) => sum + (e.eobi_employer || 0), 0);
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-blue-600" />
            EOBI Contribution Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">EOBI (Employee 1%)</TableHead>
                  <TableHead className="text-right">EOBI (Employer 5%)</TableHead>
                  <TableHead className="text-right">Total EOBI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payrollEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{getMonthYear(entry)}</TableCell>
                    <TableCell>{entry.employee?.employee_id || '-'}</TableCell>
                    <TableCell className="font-medium">{entry.employee?.name || '-'}</TableCell>
                    <TableCell>{entry.employee?.branch?.name || '-'}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.eobi_employee || 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.eobi_employer || 0)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency((entry.eobi_employee || 0) + (entry.eobi_employer || 0))}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={4}>Total Payable to EOBI</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployee)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployer)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalEmployee + totalEmployer)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Income Tax Report
  if (reportType === 'income_tax') {
    const totalTax = payrollEntries.reduce((sum, e) => sum + (e.income_tax || 0), 0);
    const totalRebate = payrollEntries.reduce((sum, e) => sum + (e.rebate_amount || 0), 0);
    const totalAdvanceTax = payrollEntries.reduce((sum, e) => sum + (e.advance_tax_adjustment || 0), 0);
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-red-600" />
            Income Tax Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">Taxable Income</TableHead>
                  <TableHead className="text-right">Tax Before Rebate</TableHead>
                  <TableHead className="text-right">Rebate</TableHead>
                  <TableHead className="text-right">Advance Tax Adj.</TableHead>
                  <TableHead className="text-right">Net Tax</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payrollEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{getMonthYear(entry)}</TableCell>
                    <TableCell>{entry.employee?.employee_id || '-'}</TableCell>
                    <TableCell className="font-medium">{entry.employee?.name || '-'}</TableCell>
                    <TableCell>{entry.employee?.branch?.name || '-'}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.gross_salary || 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.tax_before_rebate || 0)}</TableCell>
                    <TableCell className="text-right text-green-600">{formatCurrency(entry.rebate_amount || 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(entry.advance_tax_adjustment || 0)}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(entry.income_tax || 0)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={5}>Total Payable to FBR</TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right text-green-600">{formatCurrency(totalRebate)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalAdvanceTax)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalTax)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Security Report
  if (reportType === 'security') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-purple-600" />
            Staff Security Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">Total Amount</TableHead>
                  <TableHead className="text-right">Monthly Deduction</TableHead>
                  <TableHead className="text-right">Installments</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {securityData.map((item) => {
                  const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
                  const outstanding = remaining * (item.monthly_amount || 0);
                  const paid = (item.installments_paid || 0) * (item.monthly_amount || 0);
                  
                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.employee?.employee_id || '-'}</TableCell>
                      <TableCell className="font-medium">{item.employee?.name || '-'}</TableCell>
                      <TableCell>{item.employee?.branch?.name || '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total_amount || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.monthly_amount || 0)}</TableCell>
                      <TableCell className="text-right">{item.installment_count || 0}</TableCell>
                      <TableCell className="text-right">{formatCurrency(paid)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(outstanding)}</TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={3}>Total</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(securityData.reduce((sum, s) => sum + (s.total_amount || 0), 0))}
                  </TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(securityData.reduce((sum, s) => sum + ((s.installments_paid || 0) * (s.monthly_amount || 0)), 0))}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(securityData.reduce((sum, s) => {
                      const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
                      return sum + (remaining * (s.monthly_amount || 0));
                    }, 0))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // PF Loan Report
  if (reportType === 'pf_loan') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-orange-600" />
            PF Loan Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Loan Amount</TableHead>
                  <TableHead className="text-right">Monthly EMI</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pfLoanData.map((item) => {
                  const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
                  const outstanding = remaining * (item.monthly_amount || 0);
                  const paid = (item.installments_paid || 0) * (item.monthly_amount || 0);
                  
                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.employee?.employee_id || '-'}</TableCell>
                      <TableCell className="font-medium">{item.employee?.name || '-'}</TableCell>
                      <TableCell>{item.employee?.branch?.name || '-'}</TableCell>
                      <TableCell>{item.reason || '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total_amount || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.monthly_amount || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(paid)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(outstanding)}</TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={4}>Total</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(pfLoanData.reduce((sum, s) => sum + (s.total_amount || 0), 0))}
                  </TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(pfLoanData.reduce((sum, s) => sum + ((s.installments_paid || 0) * (s.monthly_amount || 0)), 0))}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(pfLoanData.reduce((sum, s) => {
                      const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
                      return sum + (remaining * (s.monthly_amount || 0));
                    }, 0))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Advance Report
  if (reportType === 'advance') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-cyan-600" />
            Advance Adjustment Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Advance Amount</TableHead>
                  <TableHead className="text-right">Monthly Deduction</TableHead>
                  <TableHead className="text-right">Recovered</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {advanceData.map((item) => {
                  const remaining = (item.installment_count || 0) - (item.installments_paid || 0) - (item.skipped_months || 0);
                  const outstanding = remaining * (item.monthly_amount || 0);
                  const paid = (item.installments_paid || 0) * (item.monthly_amount || 0);
                  
                  return (
                    <TableRow key={item.id}>
                      <TableCell>{item.employee?.employee_id || '-'}</TableCell>
                      <TableCell className="font-medium">{item.employee?.name || '-'}</TableCell>
                      <TableCell>{item.employee?.branch?.name || '-'}</TableCell>
                      <TableCell>{item.reason || '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total_amount || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.monthly_amount || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(paid)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(outstanding)}</TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={4}>Total</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(advanceData.reduce((sum, s) => sum + (s.total_amount || 0), 0))}
                  </TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(advanceData.reduce((sum, s) => sum + ((s.installments_paid || 0) * (s.monthly_amount || 0)), 0))}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(advanceData.reduce((sum, s) => {
                      const remaining = (s.installment_count || 0) - (s.installments_paid || 0) - (s.skipped_months || 0);
                      return sum + (remaining * (s.monthly_amount || 0));
                    }, 0))}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Allowances Report
  if (reportType === 'allowances') {
    const totalHRA = payrollEntries.reduce((sum, e) => sum + (e.house_rent_allowance || 0), 0);
    const totalMedical = payrollEntries.reduce((sum, e) => sum + (e.medical_allowance || 0), 0);
    const totalConveyance = payrollEntries.reduce((sum, e) => sum + (e.conveyance_allowance || 0), 0);
    const totalSpecial = payrollEntries.reduce((sum, e) => sum + (e.special_allowance || 0), 0);
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-pink-600" />
            Allowances Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead className="text-right">House Rent</TableHead>
                  <TableHead className="text-right">Medical</TableHead>
                  <TableHead className="text-right">Conveyance</TableHead>
                  <TableHead className="text-right">Special</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payrollEntries.map((entry) => {
                  const total = (entry.house_rent_allowance || 0) + (entry.medical_allowance || 0) + 
                               (entry.conveyance_allowance || 0) + (entry.special_allowance || 0);
                  return (
                    <TableRow key={entry.id}>
                      <TableCell>{getMonthYear(entry)}</TableCell>
                      <TableCell>{entry.employee?.employee_id || '-'}</TableCell>
                      <TableCell className="font-medium">{entry.employee?.name || '-'}</TableCell>
                      <TableCell>{entry.employee?.branch?.name || '-'}</TableCell>
                      <TableCell className="text-right">{formatCurrency(entry.house_rent_allowance || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(entry.medical_allowance || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(entry.conveyance_allowance || 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(entry.special_allowance || 0)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(total)}</TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/50 font-bold">
                  <TableCell colSpan={4}>Total</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalHRA)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalMedical)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalConveyance)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalSpecial)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(totalHRA + totalMedical + totalConveyance + totalSpecial)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Custom Columns Report
  if (reportType === 'custom') {
    // Group by column type
    const incomeColumns = customColumns.filter(c => c.column_type === 'Income');
    const deductionColumns = customColumns.filter(c => c.column_type === 'Deduction');
    
    // Group values by employee
    const employeeData = new Map<string, any>();
    customColumnData.forEach((val) => {
      if (!val.employee) return;
      const empId = val.employee_id;
      if (!employeeData.has(empId)) {
        employeeData.set(empId, {
          employee: val.employee,
          values: {},
        });
      }
      employeeData.get(empId).values[val.column_id] = val.amount;
    });
    
    const allColumns = [...incomeColumns, ...deductionColumns];
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Columns className="h-5 w-5 text-indigo-600" />
            Custom Columns Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          {customColumns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No custom columns defined. Create columns in Settings → Custom Columns.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Employee Name</TableHead>
                    <TableHead>Branch</TableHead>
                    {allColumns.map(col => (
                      <TableHead key={col.id} className="text-right">
                        {col.name}
                        <span className={`text-xs ml-1 ${col.column_type === 'Income' ? 'text-green-600' : 'text-red-600'}`}>
                          ({col.column_type === 'Income' ? '+' : '-'})
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="text-right">Net Custom</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from(employeeData.values()).map((data) => {
                    let totalIncome = 0;
                    let totalDeduction = 0;
                    
                    allColumns.forEach(col => {
                      const amount = data.values[col.id] || 0;
                      if (col.column_type === 'Income') {
                        totalIncome += amount;
                      } else {
                        totalDeduction += amount;
                      }
                    });
                    
                    return (
                      <TableRow key={data.employee.id}>
                        <TableCell>{data.employee.employee_id}</TableCell>
                        <TableCell className="font-medium">{data.employee.name}</TableCell>
                        <TableCell>{data.employee.branch?.name || '-'}</TableCell>
                        {allColumns.map(col => (
                          <TableCell key={col.id} className="text-right">
                            {formatCurrency(data.values[col.id] || 0)}
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-medium">
                          {formatCurrency(totalIncome - totalDeduction)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell colSpan={3}>Total</TableCell>
                    {allColumns.map(col => {
                      const total = customColumnData
                        .filter(v => v.column_id === col.id)
                        .reduce((sum, v) => sum + (v.amount || 0), 0);
                      return (
                        <TableCell key={col.id} className="text-right">
                          {formatCurrency(total)}
                        </TableCell>
                      );
                    })}
                    <TableCell className="text-right">
                      {formatCurrency(
                        customColumnData
                          .filter(v => v.column?.column_type === 'Income')
                          .reduce((sum, v) => sum + (v.amount || 0), 0) -
                        customColumnData
                          .filter(v => v.column?.column_type === 'Deduction')
                          .reduce((sum, v) => sum + (v.amount || 0), 0)
                      )}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return null;
}
