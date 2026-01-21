import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PayrollEntry, Employee, Branch } from '@/types/database';
import { formatCurrency } from '@/lib/payrollEngine';

interface PayrollTableProps {
  entries: PayrollEntry[];
  employees: Employee[];
  branches: Branch[];
}

export function PayrollTable({ entries, employees, branches }: PayrollTableProps) {
  const getEmployee = (employeeId: string | null) => {
    return employees.find(e => e.id === employeeId);
  };

  const getBranch = (branchId: string | null) => {
    return branches.find(b => b.id === branchId);
  };

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-lg font-medium text-muted-foreground">No payroll data</p>
        <p className="text-sm text-muted-foreground">Process payroll to see results</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="font-semibold">Employee</TableHead>
            <TableHead className="font-semibold">Branch</TableHead>
            <TableHead className="text-right font-semibold">Gross</TableHead>
            <TableHead className="text-right font-semibold">Tax</TableHead>
            <TableHead className="text-right font-semibold">EOBI</TableHead>
            <TableHead className="text-right font-semibold">Provident Fund</TableHead>
            <TableHead className="text-right font-semibold">Security</TableHead>
            <TableHead className="text-right font-semibold">PF Loan</TableHead>
            <TableHead className="text-right font-semibold">Advance</TableHead>
            <TableHead className="text-right font-semibold">Total Ded.</TableHead>
            <TableHead className="text-right font-semibold">Net Salary</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => {
            const employee = getEmployee(entry.employee_id);
            if (!employee) return null;
            const branch = getBranch(employee.branch_id);

            return (
              <TableRow key={entry.id} className="hover:bg-muted/30">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium">{employee.name}</p>
                      <p className="text-xs text-muted-foreground">{employee.employee_id}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {branch ? (
                    <Badge variant="outline">{branch.name}</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(entry.gross_salary || 0)}
                </TableCell>
                <TableCell className="text-right text-destructive">
                  -{formatCurrency(entry.income_tax || 0)}
                  {entry.rebate_amount && entry.rebate_amount > 0 && (
                    <p className="text-xs text-emerald-600">Rebate: {formatCurrency(entry.rebate_amount)}</p>
                  )}
                </TableCell>
                <TableCell className="text-right text-destructive">
                  -{formatCurrency(entry.eobi_employee || 0)}
                </TableCell>
                <TableCell className="text-right">
                  {(entry.pf_employee || 0) > 0 ? (
                    <span className="text-destructive">-{formatCurrency(entry.pf_employee || 0)}</span>
                  ) : (
                    <Badge variant="secondary" className="text-xs">N/A</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {(entry.security_installment || 0) > 0 ? (
                    <span className="text-destructive">-{formatCurrency(entry.security_installment || 0)}</span>
                  ) : entry.installment_skipped ? (
                    <Badge variant="outline" className="text-xs text-amber-600">Skipped</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {((entry as any).pf_loan_adjustment || 0) > 0 ? (
                    <span className="text-destructive">-{formatCurrency((entry as any).pf_loan_adjustment || 0)}</span>
                  ) : (entry as any).pf_loan_skipped ? (
                    <Badge variant="outline" className="text-xs text-amber-600">Skipped</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {((entry as any).advance_adjustment || 0) > 0 ? (
                    <span className="text-destructive">-{formatCurrency((entry as any).advance_adjustment || 0)}</span>
                  ) : (entry as any).advance_skipped ? (
                    <Badge variant="outline" className="text-xs text-amber-600">Skipped</Badge>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-medium text-destructive">
                  -{formatCurrency(entry.total_deductions || 0)}
                </TableCell>
                <TableCell className="text-right">
                  <span className="text-lg font-bold text-accent">{formatCurrency(entry.net_salary || 0)}</span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
