import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { RecentPayroll } from '@/components/dashboard/RecentPayroll';
import { DepartmentBreakdown } from '@/components/dashboard/DepartmentBreakdown';
import { useEmployees } from '@/hooks/useEmployees';
import { usePayrollRuns } from '@/hooks/usePayrollRuns';
import { formatCurrency } from '@/lib/payrollEngine';
import { Users, Wallet, FileText, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const { data: employees = [], isLoading: employeesLoading } = useEmployees();
  const { data: payrollRuns = [], isLoading: payrollLoading } = usePayrollRuns();

  const activeEmployees = employees.filter(e => e.employment_status === 'Active');
  
  // Calculate total gross salary from active employees
  const totalGrossSalary = activeEmployees.reduce((sum, emp) => {
    const base = emp.base_salary || 0;
    const hra = emp.house_rent_allowance || 0;
    const medical = emp.medical_allowance || 0;
    const conveyance = emp.conveyance_allowance || 0;
    const special = emp.special_allowance || 0;
    return sum + base + hra + medical + conveyance + special;
  }, 0);

  // Get totals from latest payroll run if available
  const latestRun = payrollRuns[0];
  const estimatedMonthlyTax = latestRun?.total_deductions || 0;
  const totalPayrollCost = latestRun?.total_gross || totalGrossSalary;

  const isLoading = employeesLoading || payrollLoading;

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back! Here's an overview of your payroll.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Employees"
            value={isLoading ? "..." : activeEmployees.length.toString()}
            subtitle="Active employees"
            icon={Users}
            variant="primary"
          />
          <StatsCard
            title="Monthly Gross"
            value={isLoading ? "..." : formatCurrency(totalGrossSalary)}
            subtitle="Total gross salary"
            icon={Wallet}
            variant="accent"
          />
          <StatsCard
            title="Monthly Deductions"
            value={isLoading ? "..." : formatCurrency(estimatedMonthlyTax)}
            subtitle="Total deductions"
            icon={FileText}
            variant="default"
          />
          <StatsCard
            title="Total Payroll Cost"
            value={isLoading ? "..." : formatCurrency(totalPayrollCost)}
            subtitle="Including employer contributions"
            icon={TrendingUp}
            variant="success"
          />
        </div>

        {/* Content Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          <RecentPayroll />
          <DepartmentBreakdown />
        </div>
      </div>
    </MainLayout>
  );
}
