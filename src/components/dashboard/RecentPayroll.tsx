import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePayrollRuns, usePayrollEntries } from '@/hooks/usePayrollRuns';
import { useEmployees } from '@/hooks/useEmployees';
import { formatCurrency, getMonthName } from '@/lib/payrollEngine';

export function RecentPayroll() {
  const { data: payrollRuns = [], isLoading: runsLoading } = usePayrollRuns();
  const { data: employees = [] } = useEmployees();
  
  // Get the latest payroll run
  const latestRun = payrollRuns[0];
  const { data: payrollEntries = [], isLoading: entriesLoading } = usePayrollEntries(latestRun?.id || '');

  const isLoading = runsLoading || entriesLoading;

  // Get recent payroll entries with employee info
  const recentEntries = payrollEntries
    .slice(0, 5)
    .map(entry => {
      const employee = employees.find(e => e.id === entry.employee_id);
      return { entry, employee, run: latestRun };
    })
    .filter(item => item.employee);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Payroll</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (recentEntries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Payroll</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">No payroll processed yet</p>
            <p className="text-sm text-muted-foreground">Process your first payroll to see results here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent Payroll</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentEntries.map(({ entry, employee, run }) => {
            if (!employee) return null;

            return (
              <div key={entry.id} className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-medium">{employee.name}</p>
                    <p className="text-sm text-muted-foreground">{employee.designation || 'Employee'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-accent">{formatCurrency(entry.net_salary || 0)}</p>
                  {run && (
                    <Badge variant="secondary" className="text-xs">
                      {getMonthName(run.month)} {run.year}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
