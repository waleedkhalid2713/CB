import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useEmployees } from '@/hooks/useEmployees';
import { useBranches } from '@/hooks/useBranches';
import { formatCurrency } from '@/lib/payrollEngine';

export function DepartmentBreakdown() {
  const { data: employees = [], isLoading: employeesLoading } = useEmployees();
  const { data: branches = [], isLoading: branchesLoading } = useBranches();

  const isLoading = employeesLoading || branchesLoading;

  // Group employees by branch
  const branchData = employees.reduce((acc, employee) => {
    const branchId = employee.branch_id || 'unassigned';
    if (!acc[branchId]) {
      acc[branchId] = { count: 0, totalSalary: 0 };
    }
    
    const grossSalary = (employee.base_salary || 0) +
      (employee.house_rent_allowance || 0) +
      (employee.medical_allowance || 0) +
      (employee.conveyance_allowance || 0) +
      (employee.special_allowance || 0);
    
    acc[branchId].count += 1;
    acc[branchId].totalSalary += grossSalary;
    return acc;
  }, {} as Record<string, { count: number; totalSalary: number }>);

  const departmentList = Object.entries(branchData).map(([branchId, data]) => {
    const branch = branches.find(b => b.id === branchId);
    return {
      name: branch?.name || 'Unassigned',
      ...data,
    };
  }).sort((a, b) => b.totalSalary - a.totalSalary);

  const maxSalary = Math.max(...departmentList.map(d => d.totalSalary), 1);

  const colors = [
    'bg-primary',
    'bg-accent',
    'bg-blue-500',
    'bg-amber-500',
    'bg-emerald-500',
  ];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Branch Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (departmentList.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Branch Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">No employees yet</p>
            <p className="text-sm text-muted-foreground">Add employees to see branch breakdown</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Branch Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {departmentList.map((dept, index) => (
            <div key={dept.name} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{dept.name}</span>
                <span className="text-muted-foreground">{dept.count} employees</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${colors[index % colors.length]}`}
                    style={{ width: `${(dept.totalSalary / maxSalary) * 100}%` }}
                  />
                </div>
                <span className="min-w-[100px] text-right text-sm font-semibold">
                  {formatCurrency(dept.totalSalary)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
