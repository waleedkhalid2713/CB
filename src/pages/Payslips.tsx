import React, { useState, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { PayslipCard } from '@/components/payslip/PayslipCard';
import { useEmployees } from '@/hooks/useEmployees';
import { useBranches } from '@/hooks/useBranches';
import { useCategories } from '@/hooks/useCategories';
import { usePayrollRun, usePayrollEntries } from '@/hooks/usePayrollRuns';
import { getMonthName, formatCurrency } from '@/lib/payrollEngine';
import { FileText, Loader2, Download, Filter, X, CheckSquare, Square } from 'lucide-react';
import { toast } from 'sonner';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const years = [currentYear - 1, currentYear, currentYear + 1];

export default function Payslips() {
  const { data: employees = [], isLoading: employeesLoading } = useEmployees();
  const { data: branches = [] } = useBranches();
  const { data: categories = [] } = useCategories();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  
  // Filter states
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);

  const { data: payrollRun, isLoading: runLoading } = usePayrollRun(selectedMonth, selectedYear);
  const { data: payrollEntries = [], isLoading: entriesLoading } = usePayrollEntries(payrollRun?.id || '');

  const isLoading = employeesLoading || runLoading || entriesLoading;

  const getEmployee = (employeeId: string | null) => {
    return employees.find(e => e.id === employeeId);
  };

  const getBranch = (branchId: string | null) => {
    return branches.find(b => b.id === branchId);
  };

  // Filter payroll entries based on criteria
  const filteredEntries = useMemo(() => {
    return payrollEntries.filter(entry => {
      const employee = getEmployee(entry.employee_id);
      if (!employee) return false;

      // Branch filter
      if (selectedBranch !== 'all' && employee.branch_id !== selectedBranch) {
        return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && employee.category_id !== selectedCategory) {
        return false;
      }

      // Search query (name, employee_id, designation)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = employee.name.toLowerCase().includes(query);
        const matchesId = employee.employee_id.toLowerCase().includes(query);
        const matchesDesignation = employee.designation?.toLowerCase().includes(query);
        if (!matchesName && !matchesId && !matchesDesignation) {
          return false;
        }
      }

      // Selected employees filter
      if (selectedEmployeeIds.size > 0 && !selectedEmployeeIds.has(employee.id)) {
        return false;
      }

      return true;
    });
  }, [payrollEntries, employees, selectedBranch, selectedCategory, searchQuery, selectedEmployeeIds]);

  // Toggle employee selection
  const toggleEmployeeSelection = (employeeId: string) => {
    const newSet = new Set(selectedEmployeeIds);
    if (newSet.has(employeeId)) {
      newSet.delete(employeeId);
    } else {
      newSet.add(employeeId);
    }
    setSelectedEmployeeIds(newSet);
  };

  // Select/deselect all visible employees
  const toggleSelectAll = () => {
    if (selectedEmployeeIds.size === filteredEntries.length) {
      setSelectedEmployeeIds(new Set());
    } else {
      const allIds = new Set(filteredEntries.map(e => e.employee_id!).filter(Boolean));
      setSelectedEmployeeIds(allIds);
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setSelectedBranch('all');
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedEmployeeIds(new Set());
  };

  // Generate single payslip HTML content
  const generatePayslipContent = (entry: any, employee: any, branch: any) => {
    return `
      <div style="page-break-after: always; padding: 40px; max-width: 800px; margin: 0 auto; font-family: Arial, sans-serif;">
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="font-size: 24px; font-weight: bold; color: #1a365d;">PayrollPK</div>
          <div style="font-size: 18px; color: #666; margin-top: 10px;">Payslip for ${getMonthName(selectedMonth)} ${selectedYear}</div>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; padding: 20px; background: #f5f5f5; border-radius: 8px;">
          <div>
            <div style="font-size: 12px; color: #666;">Employee Name</div>
            <div style="font-size: 14px; font-weight: 500;">${employee.name}</div>
          </div>
          <div>
            <div style="font-size: 12px; color: #666;">Employee ID</div>
            <div style="font-size: 14px; font-weight: 500;">${employee.employee_id}</div>
          </div>
          <div>
            <div style="font-size: 12px; color: #666;">Branch</div>
            <div style="font-size: 14px; font-weight: 500;">${branch?.name || 'N/A'}</div>
          </div>
          <div>
            <div style="font-size: 12px; color: #666;">Designation</div>
            <div style="font-size: 14px; font-weight: 500;">${employee.designation || 'N/A'}</div>
          </div>
          <div>
            <div style="font-size: 12px; color: #666;">Bank</div>
            <div style="font-size: 14px; font-weight: 500;">${employee.bank_name || 'N/A'}</div>
          </div>
          <div>
            <div style="font-size: 12px; color: #666;">Account</div>
            <div style="font-size: 14px; font-weight: 500;">${employee.account_number || 'N/A'}</div>
          </div>
        </div>

        <div style="margin-bottom: 20px;">
          <div style="font-size: 14px; font-weight: bold; color: #1a365d; margin-bottom: 10px; border-bottom: 2px solid #1a365d; padding-bottom: 5px;">Earnings</div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Base Salary</span><span style="font-weight: 500;">${formatCurrency(entry.base_salary || 0)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">House Rent Allowance</span><span style="font-weight: 500;">${formatCurrency(entry.house_rent_allowance || 0)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Medical Allowance</span><span style="font-weight: 500;">${formatCurrency(entry.medical_allowance || 0)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Conveyance Allowance</span><span style="font-weight: 500;">${formatCurrency(entry.conveyance_allowance || 0)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Special Allowance</span><span style="font-weight: 500;">${formatCurrency(entry.special_allowance || 0)}</span></div>
          ${(entry.custom_income || 0) > 0 ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Other Income</span><span style="font-weight: 500;">${formatCurrency(entry.custom_income || 0)}</span></div>` : ''}
          <div style="display: flex; justify-content: space-between; font-weight: bold; border-top: 2px solid #ddd; margin-top: 10px; padding-top: 10px;">
            <span>Gross Salary</span>
            <span>${formatCurrency(entry.gross_salary || 0)}</span>
          </div>
        </div>

        <div style="margin-bottom: 20px;">
          <div style="font-size: 14px; font-weight: bold; color: #1a365d; margin-bottom: 10px; border-bottom: 2px solid #1a365d; padding-bottom: 5px;">Deductions</div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Income Tax</span><span style="font-weight: 500; color: #dc3545;">-${formatCurrency(entry.income_tax || 0)}</span></div>
          ${(entry.rebate_amount || 0) > 0 ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Tax Rebate Applied</span><span style="font-weight: 500; color: #0d9488;">+${formatCurrency(entry.rebate_amount || 0)}</span></div>` : ''}
          <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">EOBI (Employee)</span><span style="font-weight: 500; color: #dc3545;">-${formatCurrency(entry.eobi_employee || 0)}</span></div>
          ${(entry.pf_employee || 0) > 0 ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Provident Fund</span><span style="font-weight: 500; color: #dc3545;">-${formatCurrency(entry.pf_employee || 0)}</span></div>` : ''}
          ${(entry.security_installment || 0) > 0 ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Security Installment</span><span style="font-weight: 500; color: #dc3545;">-${formatCurrency(entry.security_installment || 0)}</span></div>` : ''}
          ${(entry.custom_deductions || 0) > 0 ? `<div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;"><span style="color: #666;">Other Deductions</span><span style="font-weight: 500; color: #dc3545;">-${formatCurrency(entry.custom_deductions || 0)}</span></div>` : ''}
          <div style="display: flex; justify-content: space-between; font-weight: bold; border-top: 2px solid #ddd; margin-top: 10px; padding-top: 10px; color: #dc3545;">
            <span>Total Deductions</span>
            <span>-${formatCurrency(entry.total_deductions || 0)}</span>
          </div>
        </div>

        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin-top: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 16px;">Net Salary Payable</span>
            <span style="font-size: 24px; font-weight: bold; color: #0d9488;">${formatCurrency(entry.net_salary || 0)}</span>
          </div>
        </div>

        <div style="margin-top: 40px; font-size: 12px; color: #666; text-align: center;">
          This is a computer-generated payslip and does not require a signature.
        </div>
      </div>
    `;
  };

  // Bulk download all filtered payslips
  const handleBulkDownload = () => {
    if (filteredEntries.length === 0) {
      toast.error('No payslips to download');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow popups for bulk download');
      return;
    }

    let allContent = '';
    filteredEntries.forEach((entry) => {
      const employee = getEmployee(entry.employee_id);
      if (employee) {
        const branch = getBranch(employee.branch_id);
        allContent += generatePayslipContent(entry, employee, branch);
      }
    });

    const fullDocument = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Payslips - ${getMonthName(selectedMonth)} ${selectedYear}</title>
          <style>
            @media print {
              body { margin: 0; padding: 0; }
              @page { margin: 0.5cm; }
            }
          </style>
        </head>
        <body>
          ${allContent}
        </body>
      </html>
    `;

    printWindow.document.write(fullDocument);
    printWindow.document.close();
    printWindow.print();
    toast.success(`Prepared ${filteredEntries.length} payslips for printing`);
  };

  const hasActiveFilters = selectedBranch !== 'all' || selectedCategory !== 'all' || searchQuery || selectedEmployeeIds.size > 0;

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payslips</h1>
            <p className="text-muted-foreground mt-1">
              View and download employee payslips
            </p>
          </div>
          {filteredEntries.length > 0 && (
            <Button onClick={handleBulkDownload} className="gap-2">
              <Download className="h-4 w-4" />
              Download All ({filteredEntries.length})
            </Button>
          )}
        </div>

        {/* Controls */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Select Period & Filters
              </CardTitle>
              <Button
                variant={showFilters ? "secondary" : "outline"}
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
              >
                <Filter className="h-4 w-4" />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
                {hasActiveFilters && <Badge variant="destructive" className="ml-1 px-1.5">{selectedEmployeeIds.size > 0 ? selectedEmployeeIds.size : '!'}</Badge>}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Period Selection */}
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="space-y-2">
                <Label>Month</Label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                      <SelectItem key={month} value={month.toString()}>{getMonthName(month)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(year => (
                      <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="border-t pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Filter Employees</h4>
                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                      <X className="h-4 w-4" />
                      Clear Filters
                    </Button>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Search */}
                  <div className="space-y-2">
                    <Label>Search</Label>
                    <Input
                      placeholder="Name, ID, or Designation..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {/* Branch Filter */}
                  <div className="space-y-2">
                    <Label>Branch</Label>
                    <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Branches" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Branches</SelectItem>
                        {branches.map(branch => (
                          <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Category Filter */}
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map(cat => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Employee Multi-Select */}
                {payrollEntries.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Select Specific Employees</Label>
                      <Button variant="ghost" size="sm" onClick={toggleSelectAll} className="gap-1">
                        {selectedEmployeeIds.size === filteredEntries.length ? (
                          <>
                            <Square className="h-4 w-4" />
                            Deselect All
                          </>
                        ) : (
                          <>
                            <CheckSquare className="h-4 w-4" />
                            Select All
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                      {payrollEntries.map((entry) => {
                        const employee = getEmployee(entry.employee_id);
                        if (!employee) return null;
                        
                        // Only show if matches other filters
                        if (selectedBranch !== 'all' && employee.branch_id !== selectedBranch) return null;
                        if (selectedCategory !== 'all' && employee.category_id !== selectedCategory) return null;
                        if (searchQuery) {
                          const query = searchQuery.toLowerCase();
                          if (!employee.name.toLowerCase().includes(query) && 
                              !employee.employee_id.toLowerCase().includes(query)) return null;
                        }
                        
                        return (
                          <div 
                            key={entry.id} 
                            className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer"
                            onClick={() => toggleEmployeeSelection(employee.id)}
                          >
                            <Checkbox 
                              checked={selectedEmployeeIds.has(employee.id)}
                              onCheckedChange={() => toggleEmployeeSelection(employee.id)}
                            />
                            <span className="text-sm truncate">{employee.name}</span>
                          </div>
                        );
                      })}
                    </div>
                    {selectedEmployeeIds.size > 0 && (
                      <p className="text-sm text-muted-foreground">
                        {selectedEmployeeIds.size} employee(s) selected
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payslips Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Loading payslips...</p>
          </div>
        ) : payrollEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">No payslips available</p>
            <p className="text-sm text-muted-foreground">
              Process payroll for {getMonthName(selectedMonth)} {selectedYear} to generate payslips
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Filter className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">No matching payslips</p>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters to see more results
            </p>
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {filteredEntries.length} of {payrollEntries.length} payslips
              </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              {filteredEntries.map((entry) => {
                const employee = getEmployee(entry.employee_id);
                if (!employee) return null;
                const branch = getBranch(employee.branch_id);

                return (
                  <PayslipCard
                    key={entry.id}
                    entry={entry}
                    employee={employee}
                    branch={branch}
                    month={selectedMonth}
                    year={selectedYear}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
