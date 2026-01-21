import React, { useState, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { EmployeeFilters } from '@/components/employees/EmployeeFilters';
import { EmployeeTable } from '@/components/employees/EmployeeTable';
import { EmployeeCard } from '@/components/employees/EmployeeCard';
import { EmployeeForm } from '@/components/employees/EmployeeForm';
import { Button } from '@/components/ui/button';
import { useEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee, useUpdateEmploymentStatus } from '@/hooks/useEmployees';
import { useBranches } from '@/hooks/useBranches';
import { useCategories } from '@/hooks/useCategories';
import { useEobiSettings } from '@/hooks/useSettings';
import { Employee, EmploymentStatus } from '@/types/database';
import { UserPlus, Loader2, LayoutGrid, Table } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ExcelImport, ImportConfig } from '@/components/import/ExcelImport';
import { useBulkImportEmployees } from '@/hooks/useBulkImport';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { finalSettlementsService } from '@/lib/api/services/finalSettlementsService';
import { exportToCSV, exportToPDF, transformEmployeesForExport } from '@/lib/exportUtils';

export default function Employees() {
  const queryClient = useQueryClient();
  const { data: employees = [], isLoading } = useEmployees(true); // Include inactive
  const { data: branches = [] } = useBranches();
  const { data: categories = [] } = useCategories();
  const { data: eobiSettings = [] } = useEobiSettings();
  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const updateEmploymentStatus = useUpdateEmploymentStatus();
  const deleteEmployee = useDeleteEmployee();
  const bulkImportEmployees = useBulkImportEmployees();
  
  // Fetch settlement statuses for all employees
  const { data: settlementStatuses = {} } = useQuery({
    queryKey: ['settlement_statuses'],
    queryFn: async () => {
      const data = await finalSettlementsService.getAll();
      const statusMap: Record<string, { settlement_processed: boolean; pf_processed: boolean }> = {};
      (data || []).forEach(s => {
        if (s.employee_id) statusMap[s.employee_id] = { settlement_processed: s.settlement_processed || false, pf_processed: s.pf_processed || false };
      });
      return statusMap;
    },
  });
  
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);
  
  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    branch: 'all',
    category: 'all',
    designation: 'all',
    status: 'all',
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  
  // View mode: 'cards' or 'table'
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Check if any filter is active
  const hasActiveFilters = useMemo(() => {
    return filters.search !== '' || 
           filters.branch !== 'all' || 
           filters.category !== 'all' || 
           filters.designation !== 'all' || 
           filters.status !== 'all';
  }, [filters]);

  // Get unique designations from employees
  const uniqueDesignations = useMemo(() => {
    const designations = employees
      .map(emp => emp.designation)
      .filter((d): d is string => !!d && d.trim() !== '');
    return [...new Set(designations)].sort();
  }, [employees]);

  // Apply filters
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch = 
          emp.name.toLowerCase().includes(searchLower) ||
          emp.employee_id.toLowerCase().includes(searchLower) ||
          (emp.email?.toLowerCase().includes(searchLower) ?? false) ||
          (emp.cnic?.toLowerCase().includes(searchLower) ?? false);
        if (!matchesSearch) return false;
      }
      
      // Branch filter
      if (filters.branch !== 'all' && emp.branch_id !== filters.branch) {
        return false;
      }
      
      // Category/Department filter
      if (filters.category !== 'all' && emp.category_id !== filters.category) {
        return false;
      }
      
      // Designation filter
      if (filters.designation !== 'all' && emp.designation !== filters.designation) {
        return false;
      }
      
      // Status filter
      if (filters.status !== 'all' && emp.employment_status !== filters.status) {
        return false;
      }
      
      return true;
    });
  }, [employees, filters]);

  // Paginated employees
  const paginatedEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredEmployees.slice(startIndex, startIndex + pageSize);
  }, [filteredEmployees, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredEmployees.length / pageSize);

  // Reset to page 1 when filters change
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      search: '',
      branch: 'all',
      category: 'all',
      designation: 'all',
      status: 'all',
    });
    setCurrentPage(1);
    setViewMode('cards'); // Reset to cards when clearing filters
  };

  // View profile handler - opens edit form as profile view
  const handleViewProfile = (employee: Employee) => {
    setEditingEmployee(employee);
    setShowForm(true);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  // Employee import configuration - minimal required fields only
  const employeeImportConfig: ImportConfig = {
    title: 'Import Employees',
    description: 'Upload an Excel file to bulk import employees. Only Employee ID, Name, CNIC, and Date of Joining are required. All date formats are supported (e.g., 15-01-2024, 01/15/2024, Jan 15, 2024).',
    templateColumns: [
      { header: 'Employee ID', example: 'EMP001', required: true },
      { header: 'Name', example: 'John Doe', required: true },
      { header: 'CNIC', example: '12345-1234567-1', required: true },
      { header: 'Date of Joining', example: '15-Jan-2024', required: true },
      { header: 'Date of Birth', example: '01/15/1990', required: false },
      { header: 'Gender', example: 'Male', required: false },
      { header: 'Email', example: 'john@example.com', required: false },
      { header: 'Phone', example: '0300-1234567', required: false },
      { header: 'Branch', example: 'Head Office', required: false },
      { header: 'Category', example: 'Teaching', required: false },
      { header: 'Designation', example: 'Manager', required: false },
      { header: 'Employment Status', example: 'Active', required: false },
      { header: 'Bank Name', example: 'HBL', required: false },
      { header: 'Account Number', example: '1234567890', required: false },
      { header: 'IBAN', example: 'PK00HABB0001234567890', required: false },
      { header: 'Base Salary', example: '50000', required: false },
      { header: 'House Rent Allowance', example: '22500', required: false },
      { header: 'Medical Allowance', example: '5000', required: false },
      { header: 'Conveyance Allowance', example: '3000', required: false },
      { header: 'Special Allowance', example: '2000', required: false },
      { header: 'Rebate Status', example: 'Yes', required: false },
      { header: 'Rebate Percentage', example: '50', required: false },
      { header: 'Advance Tax Paid', example: '0', required: false },
      { header: 'PF Enabled', example: 'Yes', required: false },
      { header: 'PF Percentage', example: '8.33', required: false },
    ],
    columnMappings: [
      { excelHeader: 'Employee ID', dbField: 'employee_id', required: true },
      { excelHeader: 'Name', dbField: 'name', required: true },
      { excelHeader: 'CNIC', dbField: 'cnic', required: true },
      { excelHeader: 'Date of Joining', dbField: 'date_of_joining', required: true },
      { excelHeader: 'Date of Birth', dbField: 'date_of_birth', required: false },
      { excelHeader: 'Gender', dbField: 'gender', required: false },
      { excelHeader: 'Email', dbField: 'email', required: false },
      { excelHeader: 'Phone', dbField: 'phone', required: false },
      { excelHeader: 'Branch', dbField: 'branch', required: false },
      { excelHeader: 'Category', dbField: 'category', required: false },
      { excelHeader: 'Designation', dbField: 'designation', required: false },
      { excelHeader: 'Employment Status', dbField: 'employment_status', required: false },
      { excelHeader: 'Bank Name', dbField: 'bank_name', required: false },
      { excelHeader: 'Account Number', dbField: 'account_number', required: false },
      { excelHeader: 'IBAN', dbField: 'iban', required: false },
      { excelHeader: 'Base Salary', dbField: 'base_salary', required: false },
      { excelHeader: 'House Rent Allowance', dbField: 'house_rent_allowance', required: false },
      { excelHeader: 'Medical Allowance', dbField: 'medical_allowance', required: false },
      { excelHeader: 'Conveyance Allowance', dbField: 'conveyance_allowance', required: false },
      { excelHeader: 'Special Allowance', dbField: 'special_allowance', required: false },
      { excelHeader: 'Rebate Status', dbField: 'rebate_status', required: false },
      { excelHeader: 'Rebate Percentage', dbField: 'rebate_percentage', required: false },
      { excelHeader: 'Advance Tax Paid', dbField: 'advance_tax_paid', required: false },
      { excelHeader: 'PF Enabled', dbField: 'pf_enabled', required: false },
      { excelHeader: 'PF Percentage', dbField: 'pf_percentage', required: false },
    ],
    validateRow: (row) => {
      if (!row.employee_id || String(row.employee_id).trim() === '') {
        return 'Employee ID is required';
      }
      if (!row.name || String(row.name).trim() === '') {
        return 'Name is required';
      }
      if (!row.cnic || String(row.cnic).trim() === '') {
        return 'CNIC is required';
      }
      // Date of joining validation is relaxed - will use current date as fallback
      return null;
    },
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setEmployeeToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (employeeToDelete) {
      await deleteEmployee.mutateAsync(employeeToDelete);
      setEmployeeToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  const handleSubmit = async (employeeData: Partial<Employee>) => {
    if (editingEmployee) {
      const wasActive = editingEmployee.employment_status === 'Active';
      const isNowActive = employeeData.employment_status === 'Active';
      const statusChanged = employeeData.employment_status !== undefined &&
        employeeData.employment_status !== editingEmployee.employment_status;
      
      // Check if employee is being reactivated
      if (!wasActive && isNowActive) {
        // Remove from final settlements if exists (re-activation logic)
        try {
          const existingStatus = settlementStatuses[editingEmployee.id];
          if (existingStatus?.settlement_processed || existingStatus?.pf_processed) {
            toast.error('Cannot reactivate: Final settlement has been processed. Reset the settlement first.');
            return;
          }
        } catch (error) {
          console.error('Failed to remove settlement entry:', error);
        }
      }

      // Always update the entire employee record with all fields including employment_status
      await updateEmployee.mutateAsync({ id: editingEmployee.id, ...employeeData });
      
      // Then update the employment status via the dedicated endpoint if status changed
      // This ensures the status change is properly registered with final settlement logic
      if (statusChanged) {
        await updateEmploymentStatus.mutateAsync({
          id: editingEmployee.id,
          status: employeeData.employment_status as EmploymentStatus,
          reason: employeeData.inactive_reason,
        });
      }
      
      // Invalidate settlement statuses
      queryClient.invalidateQueries({ queryKey: ['settlement_statuses'] });
    } else {
      await createEmployee.mutateAsync(employeeData as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    setEditingEmployee(undefined);
    setShowForm(false);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingEmployee(undefined);
  };

  const handleExportCSV = () => {
    const data = transformEmployeesForExport(filteredEmployees);
    exportToCSV(data, 'Employees');
    toast.success('Employees exported to CSV');
  };

  const handleExportPDF = () => {
    const data = transformEmployeesForExport(filteredEmployees);
    exportToPDF(data, 'Employees List', 'Employees');
    toast.success('Employees exported to PDF');
  };

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Employee Master Data"
          description="Manage your employee profiles, salary structures, and employment records"
        >
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={filteredEmployees.length === 0}
          />
          <ExcelImport
            config={employeeImportConfig}
            onImport={async (data) => {
              await bulkImportEmployees.mutateAsync(data);
            }}
            buttonLabel="Import Excel"
            buttonVariant="outline"
          />
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Add Employee
          </Button>
        </PageHeader>

        {/* Filters with View Toggle */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <EmployeeFilters
              branches={branches}
              categories={categories}
              designations={uniqueDesignations}
              filters={filters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              totalCount={employees.length}
              filteredCount={filteredEmployees.length}
            />
            
            {/* View Toggle Buttons */}
            <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
              <Button
                variant={viewMode === 'cards' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('cards')}
                className="gap-2"
              >
                <LayoutGrid className="h-4 w-4" />
                Cards
              </Button>
              <Button
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
                className="gap-2"
              >
                <Table className="h-4 w-4" />
                Table
              </Button>
            </div>
          </div>
        </div>

        {/* Employee Display */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="mt-2 text-muted-foreground">Loading employees...</p>
          </div>
        ) : viewMode === 'cards' ? (
          /* Card View */
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {paginatedEmployees.map((employee) => {
              const branch = branches.find(b => b.id === employee.branch_id);
              const category = categories.find(c => c.id === employee.category_id);
              const branchEobi = eobiSettings.find(e => e.branch_id === employee.branch_id) 
                || eobiSettings.find(e => !e.branch_id) 
                || eobiSettings[0] 
                || null;
              
              return (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  branch={branch}
                  category={category}
                  eobiSettings={branchEobi}
                  settlementStatus={settlementStatuses[employee.id]}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              );
            })}
          </div>
        ) : (
          /* Table View */
          <EmployeeTable
            employees={paginatedEmployees}
            branches={branches}
            categories={categories}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onViewProfile={handleViewProfile}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalCount={filteredEmployees.length}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
        
        {/* Pagination for Card View */}
        {viewMode === 'cards' && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        )}

        {/* Form Dialog */}
        <EmployeeForm
          open={showForm}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
          employee={editingEmployee}
          branches={branches}
          categories={categories}
          isSubmitting={createEmployee.isPending || updateEmployee.isPending}
          hasProcessedSettlement={
            editingEmployee 
              ? (settlementStatuses[editingEmployee.id]?.settlement_processed || 
                 settlementStatuses[editingEmployee.id]?.pf_processed) 
              : false
          }
        />

        {/* Delete Confirmation */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the employee
                and all associated payroll data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={confirmDelete} 
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deleteEmployee.isPending}
              >
                {deleteEmployee.isPending ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
