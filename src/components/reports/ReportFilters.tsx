import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Filter, X } from 'lucide-react';
import { useBranches } from '@/hooks/useBranches';
import { useEmployees } from '@/hooks/useEmployees';
import { useCategories } from '@/hooks/useCategories';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

const fiscalYears = ['2025-26', '2024-25', '2023-24', '2022-23'];

const reportTypes = [
  { value: 'dashboard', label: 'Dashboard Overview' },
  { value: 'pf', label: 'Provident Fund Report' },
  { value: 'eobi', label: 'EOBI Report' },
  { value: 'income_tax', label: 'Income Tax Report' },
  { value: 'security', label: 'Staff Security Report' },
  { value: 'pf_loan', label: 'Provident Fund Loan Report' },
  { value: 'advance', label: 'Advance Adjustment Report' },
  { value: 'allowances', label: 'Allowances Report' },
  { value: 'custom', label: 'Custom Columns Report' },
];

interface ReportFiltersProps {
  filters: {
    reportType: string;
    branchId?: string;
    employeeId?: string;
    categoryId?: string;
    month?: number;
    year?: number;
    fiscalYear?: string;
  };
  onFiltersChange: (filters: any) => void;
}

export function ReportFilters({ filters, onFiltersChange }: ReportFiltersProps) {
  const { data: branches = [] } = useBranches();
  const { data: employees = [] } = useEmployees();
  const { data: categories = [] } = useCategories();

  const handleChange = (key: string, value: string | undefined) => {
    const newFilters = { ...filters };
    
    if (value === 'all' || !value) {
      delete (newFilters as any)[key];
    } else if (key === 'month' || key === 'year') {
      (newFilters as any)[key] = parseInt(value);
    } else {
      (newFilters as any)[key] = value;
    }
    
    onFiltersChange(newFilters);
  };

  const clearFilters = () => {
    onFiltersChange({
      reportType: 'dashboard',
    });
  };

  const hasActiveFilters = filters.branchId || filters.employeeId || filters.categoryId || filters.month || filters.year || filters.fiscalYear;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-5 w-5 text-muted-foreground" />
          <span className="font-medium">Filters</span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto gap-1">
              <X className="h-4 w-4" />
              Clear All
            </Button>
          )}
        </div>
        
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-7">
          {/* Report Type */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Report Type</label>
            <Select 
              value={filters.reportType} 
              onValueChange={(v) => handleChange('reportType', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Report" />
              </SelectTrigger>
              <SelectContent>
                {reportTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Branch */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Branch</label>
            <Select 
              value={filters.branchId || 'all'} 
              onValueChange={(v) => handleChange('branchId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {branches.filter(b => b.is_active).map(branch => (
                  <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Employee */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Employee</label>
            <Select 
              value={filters.employeeId || 'all'} 
              onValueChange={(v) => handleChange('employeeId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Employees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {employees.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.name} ({emp.employee_id})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Department/Category */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Department</label>
            <Select 
              value={filters.categoryId || 'all'} 
              onValueChange={(v) => handleChange('categoryId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {categories.filter(c => c.is_active).map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Month */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Month</label>
            <Select 
              value={filters.month?.toString() || 'all'} 
              onValueChange={(v) => handleChange('month', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Months" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {months.map((month, index) => (
                  <SelectItem key={month} value={(index + 1).toString()}>{month}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Year */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Year</label>
            <Select 
              value={filters.year?.toString() || 'all'} 
              onValueChange={(v) => handleChange('year', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Years" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Since Inception</SelectItem>
                {years.map(year => (
                  <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Fiscal Year */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Fiscal Year</label>
            <Select 
              value={filters.fiscalYear || 'all'} 
              onValueChange={(v) => handleChange('fiscalYear', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Fiscal Years" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fiscal Years</SelectItem>
                {fiscalYears.map(fy => (
                  <SelectItem key={fy} value={fy}>{fy}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
