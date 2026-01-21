import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { PayrollEntry, Employee, Branch } from '@/types/database';
import { formatCurrency, getMonthName } from '@/lib/payrollEngine';
import { Download } from 'lucide-react';

interface PayslipCardProps {
  entry: PayrollEntry;
  employee: Employee;
  branch?: Branch;
  month: number;
  year: number;
}

export function PayslipCard({ entry, employee, branch, month, year }: PayslipCardProps) {
  const handleDownload = () => {
    // Create printable content
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const content = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payslip - ${employee.name} - ${getMonthName(month)} ${year}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
            .header { text-align: center; margin-bottom: 30px; }
            .company { font-size: 24px; font-weight: bold; color: #1a365d; }
            .title { font-size: 18px; color: #666; margin-top: 10px; }
            .employee-info { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; padding: 20px; background: #f5f5f5; border-radius: 8px; }
            .info-item { }
            .info-label { font-size: 12px; color: #666; }
            .info-value { font-size: 14px; font-weight: 500; }
            .section { margin-bottom: 20px; }
            .section-title { font-size: 14px; font-weight: bold; color: #1a365d; margin-bottom: 10px; border-bottom: 2px solid #1a365d; padding-bottom: 5px; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .row:last-child { border-bottom: none; }
            .label { color: #666; }
            .value { font-weight: 500; }
            .negative { color: #dc3545; }
            .positive { color: #0d9488; }
            .total-row { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-top: 20px; }
            .total-label { font-size: 16px; }
            .total-value { font-size: 24px; font-weight: bold; color: #0d9488; }
            @media print { body { padding: 20px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company">PayrollPK</div>
            <div class="title">Payslip for ${getMonthName(month)} ${year}</div>
          </div>
          
          <div class="employee-info">
            <div class="info-item">
              <div class="info-label">Employee Name</div>
              <div class="info-value">${employee.name}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Employee ID</div>
              <div class="info-value">${employee.employee_id}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Branch</div>
              <div class="info-value">${branch?.name || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Designation</div>
              <div class="info-value">${employee.designation || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Bank</div>
              <div class="info-value">${employee.bank_name || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Account</div>
              <div class="info-value">${employee.account_number || 'N/A'}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Earnings</div>
            <div class="row"><span class="label">Base Salary</span><span class="value">${formatCurrency(entry.base_salary || 0)}</span></div>
            <div class="row"><span class="label">House Rent Allowance</span><span class="value">${formatCurrency(entry.house_rent_allowance || 0)}</span></div>
            <div class="row"><span class="label">Medical Allowance</span><span class="value">${formatCurrency(entry.medical_allowance || 0)}</span></div>
            <div class="row"><span class="label">Conveyance Allowance</span><span class="value">${formatCurrency(entry.conveyance_allowance || 0)}</span></div>
            <div class="row"><span class="label">Special Allowance</span><span class="value">${formatCurrency(entry.special_allowance || 0)}</span></div>
            ${(entry.custom_income || 0) > 0 ? `<div class="row"><span class="label">Other Income</span><span class="value">${formatCurrency(entry.custom_income || 0)}</span></div>` : ''}
            <div class="row" style="font-weight: bold; border-top: 2px solid #ddd; margin-top: 10px; padding-top: 10px;">
              <span class="label">Gross Salary</span>
              <span class="value">${formatCurrency(entry.gross_salary || 0)}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Deductions</div>
            <div class="row"><span class="label">Income Tax</span><span class="value negative">-${formatCurrency(entry.income_tax || 0)}</span></div>
            ${(entry.rebate_amount || 0) > 0 ? `<div class="row"><span class="label">Tax Rebate Applied</span><span class="value positive">+${formatCurrency(entry.rebate_amount || 0)}</span></div>` : ''}
            <div class="row"><span class="label">EOBI (Employee)</span><span class="value negative">-${formatCurrency(entry.eobi_employee || 0)}</span></div>
            ${(entry.pf_employee || 0) > 0 ? `<div class="row"><span class="label">Provident Fund</span><span class="value negative">-${formatCurrency(entry.pf_employee || 0)}</span></div>` : ''}
            ${(entry.security_installment || 0) > 0 ? `<div class="row"><span class="label">Security Installment</span><span class="value negative">-${formatCurrency(entry.security_installment || 0)}</span></div>` : ''}
            ${(entry.custom_deductions || 0) > 0 ? `<div class="row"><span class="label">Other Deductions</span><span class="value negative">-${formatCurrency(entry.custom_deductions || 0)}</span></div>` : ''}
            <div class="row" style="font-weight: bold; border-top: 2px solid #ddd; margin-top: 10px; padding-top: 10px;">
              <span class="label">Total Deductions</span>
              <span class="value negative">-${formatCurrency(entry.total_deductions || 0)}</span>
            </div>
          </div>

          <div class="total-row">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="total-label">Net Salary Payable</span>
              <span class="total-value">${formatCurrency(entry.net_salary || 0)}</span>
            </div>
          </div>

          <div style="margin-top: 40px; font-size: 12px; color: #666; text-align: center;">
            This is a computer-generated payslip and does not require a signature.
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-primary/5 border-b border-border py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
              {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <h3 className="font-semibold">{employee.name}</h3>
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">{employee.designation || 'Employee'}</p>
                {branch && <Badge variant="outline" className="text-xs">{branch.name}</Badge>}
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {/* Earnings */}
        <div>
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Earnings</h4>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Base Salary</span>
              <span className="font-medium">{formatCurrency(entry.base_salary || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">House Rent Allowance</span>
              <span className="font-medium">{formatCurrency(entry.house_rent_allowance || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Medical Allowance</span>
              <span className="font-medium">{formatCurrency(entry.medical_allowance || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Conveyance Allowance</span>
              <span className="font-medium">{formatCurrency(entry.conveyance_allowance || 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Special Allowance</span>
              <span className="font-medium">{formatCurrency(entry.special_allowance || 0)}</span>
            </div>
            {(entry.custom_income || 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Other Income</span>
                <span className="font-medium">{formatCurrency(entry.custom_income || 0)}</span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between font-semibold">
              <span>Gross Salary</span>
              <span>{formatCurrency(entry.gross_salary || 0)}</span>
            </div>
          </div>
        </div>

        {/* Deductions */}
        <div>
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Deductions</h4>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Income Tax</span>
              <span className="font-medium text-destructive">-{formatCurrency(entry.income_tax || 0)}</span>
            </div>
            {(entry.rebate_amount || 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax Rebate Applied</span>
                <span className="font-medium text-emerald-600">+{formatCurrency(entry.rebate_amount || 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">EOBI (Employee)</span>
              <span className="font-medium text-destructive">-{formatCurrency(entry.eobi_employee || 0)}</span>
            </div>
            {(entry.pf_employee || 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Provident Fund</span>
                <span className="font-medium text-destructive">-{formatCurrency(entry.pf_employee || 0)}</span>
              </div>
            )}
            {(entry.security_installment || 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Security Installment</span>
                <span className="font-medium text-destructive">-{formatCurrency(entry.security_installment || 0)}</span>
              </div>
            )}
            {entry.installment_skipped && (
              <div className="flex justify-between text-sm">
                <span className="text-amber-600">Security installment skipped (negative salary protection)</span>
              </div>
            )}
            {(entry.custom_deductions || 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Other Deductions</span>
                <span className="font-medium text-destructive">-{formatCurrency(entry.custom_deductions || 0)}</span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between font-semibold text-destructive">
              <span>Total Deductions</span>
              <span>-{formatCurrency(entry.total_deductions || 0)}</span>
            </div>
          </div>
        </div>

        {/* Net Salary */}
        <div className="rounded-lg bg-accent/10 p-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">Net Salary Payable</span>
            <span className="text-2xl font-bold text-accent">{formatCurrency(entry.net_salary || 0)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
