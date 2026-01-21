import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PayrollRun } from '@/types/database';
import { formatCurrency, getMonthName } from '@/lib/payrollEngine';
import { Users, Wallet, FileText, Building2 } from 'lucide-react';

interface PayrollSummaryCardProps {
  run: PayrollRun;
}

export function PayrollSummaryCard({ run }: PayrollSummaryCardProps) {
  const items = [
    { label: 'Total Employees', value: (run.total_employees || 0).toString(), icon: Users },
    { label: 'Total Gross Salary', value: formatCurrency(run.total_gross || 0), icon: Wallet },
    { label: 'Total Deductions', value: formatCurrency(run.total_deductions || 0), icon: FileText },
    { label: 'Status', value: run.status || 'Draft', icon: Building2 },
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-primary/5 border-b border-border">
        <CardTitle className="flex items-center gap-2">
          <span>Payroll Summary</span>
          <span className="text-muted-foreground font-normal text-sm">
            {getMonthName(run.month)} {run.year}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((item, index) => (
            <div key={index} className="flex items-center gap-3 rounded-lg bg-muted/30 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <item.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-sm font-semibold">{item.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-lg bg-accent/10 p-4">
            <p className="text-sm text-muted-foreground">Total Net Salary</p>
            <p className="text-2xl font-bold text-accent">{formatCurrency(run.total_net || 0)}</p>
          </div>
          <div className="rounded-lg bg-primary/10 p-4">
            <p className="text-sm text-muted-foreground">Total Gross Cost</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(run.total_gross || 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">Before deductions</p>
          </div>
        </div>

        {run.processed_at && (
          <p className="mt-4 text-xs text-muted-foreground">
            Processed on: {new Date(run.processed_at).toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
