import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useEmployees } from '@/hooks/useEmployees';
import { useAttendance, useAttendanceConfig, useUpdateAttendanceConfig, useBulkImportAttendance, useUpdateAttendance, useDeleteAttendance, useBulkDeleteAttendance, useUpsertAttendance } from '@/hooks/useAttendance';
import { usePayrollSettings, useUpdatePayrollSettings } from '@/hooks/useSettings';
import { ExcelImport, ImportConfig } from '@/components/import/ExcelImport';
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/exportUtils';
import { getMonthName } from '@/lib/payrollEngine';
import { CalendarDays, Settings, Upload, Download, Save, Pencil, Trash2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CalculationBasis, Attendance as AttendanceType } from '@/types/database';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const years = [currentYear - 1, currentYear, currentYear + 1];

export default function Attendance() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [cutOffDate, setCutOffDate] = useState(25);
  const [calculationBasis, setCalculationBasis] = useState<CalculationBasis>('Standard 30 Days');
  
  // Edit dialog state
  const [editingRecord, setEditingRecord] = useState<AttendanceType | null>(null);
  const [editWorkedDays, setEditWorkedDays] = useState(0);
  const [editOvertimeHours, setEditOvertimeHours] = useState(0);
  const [editRemarks, setEditRemarks] = useState('');
  
  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  
  // Manual entry dialog state
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addEmployeeId, setAddEmployeeId] = useState('');
  const [addWorkedDays, setAddWorkedDays] = useState(30);
  const [addOvertimeHours, setAddOvertimeHours] = useState(0);
  const [addRemarks, setAddRemarks] = useState('');
  const [employeeSearchOpen, setEmployeeSearchOpen] = useState(false);
  
  const { data: employees = [], isLoading: employeesLoading } = useEmployees();
  const { data: attendance = [], isLoading: attendanceLoading } = useAttendance(selectedMonth, selectedYear);
  const { data: config } = useAttendanceConfig();
  const { data: payrollSettings } = usePayrollSettings();
  const updateConfig = useUpdateAttendanceConfig();
  const updatePayrollSettings = useUpdatePayrollSettings();
  const bulkImport = useBulkImportAttendance();
  const upsertAttendance = useUpsertAttendance();
  const updateAttendance = useUpdateAttendance();
  const deleteAttendance = useDeleteAttendance();
  const bulkDeleteAttendance = useBulkDeleteAttendance();
  
  React.useEffect(() => {
    if (config) {
      setCutOffDate(config.cut_off_date);
    }
  }, [config]);

  React.useEffect(() => {
    if (payrollSettings?.calculation_basis) {
      setCalculationBasis(payrollSettings.calculation_basis);
    }
  }, [payrollSettings]);
  
  const activeEmployees = employees.filter(e => e.employment_status === 'Active');
  
  // Clear selection when month/year changes
  React.useEffect(() => {
    setSelectedIds(new Set());
  }, [selectedMonth, selectedYear]);
  
  const toggleSelectAll = () => {
    if (selectedIds.size === attendance.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(attendance.map(a => a.id)));
    }
  };
  
  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };
  
  const handleBulkDelete = async () => {
    await bulkDeleteAttendance.mutateAsync(Array.from(selectedIds));
    setSelectedIds(new Set());
    setShowBulkDeleteDialog(false);
  };
  
  const handleEditClick = (record: AttendanceType) => {
    setEditingRecord(record);
    setEditWorkedDays(record.worked_days);
    setEditOvertimeHours(record.overtime_hours || 0);
    setEditRemarks(record.remarks || '');
  };
  
  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    
    await updateAttendance.mutateAsync({
      id: editingRecord.id,
      worked_days: editWorkedDays,
      overtime_hours: editOvertimeHours,
      remarks: editRemarks || null,
    });
    
    setEditingRecord(null);
  };
  
  const handleDelete = async (id: string) => {
    await deleteAttendance.mutateAsync(id);
  };
  
  // Handle manual entry
  const handleAddAttendance = async () => {
    if (!addEmployeeId) {
      toast.error('Please select an employee');
      return;
    }
    
    await upsertAttendance.mutateAsync({
      employee_id: addEmployeeId,
      month: selectedMonth,
      year: selectedYear,
      worked_days: addWorkedDays,
      overtime_hours: addOvertimeHours,
      remarks: addRemarks || null,
    });
    
    setShowAddDialog(false);
    setAddEmployeeId('');
    setAddWorkedDays(30);
    setAddOvertimeHours(0);
    setAddRemarks('');
    toast.success('Attendance added successfully');
  };
  
  // Get employees without attendance for the selected period
  const employeesWithoutAttendance = activeEmployees.filter(
    emp => !attendance.some(a => a.employee_id === emp.id)
  );
  
  const attendanceImportConfig: ImportConfig = {
    title: 'Import Attendance',
    description: `Upload attendance data for ${getMonthName(selectedMonth)} ${selectedYear}. Required fields: Employee ID and Worked Days.`,
    templateColumns: [
      { header: 'Employee ID', example: 'EMP001', required: true },
      { header: 'Worked Days', example: '26', required: true },
      { header: 'Overtime Hours', example: '8', required: false },
      { header: 'Remarks', example: 'On leave 4 days', required: false },
    ],
    columnMappings: [
      { excelHeader: 'Employee ID', dbField: 'employee_id', required: true },
      { 
        excelHeader: 'Worked Days', 
        dbField: 'worked_days', 
        required: true,
        transform: (val) => parseInt(String(val)) || 0
      },
      { 
        excelHeader: 'Overtime Hours', 
        dbField: 'overtime_hours', 
        required: false,
        transform: (val) => parseFloat(String(val)) || 0
      },
      { excelHeader: 'Remarks', dbField: 'remarks', required: false },
    ],
    validateRow: (row) => {
      if (!row.employee_id) return 'Employee ID is required';
      if (!row.worked_days && row.worked_days !== 0) return 'Worked Days is required';
      return null;
    },
  };
  
  const handleImport = async (data: any[]) => {
    // Map employee_id strings to UUIDs
    const employeeMap = new Map(employees.map(e => [e.employee_id, e.id]));
    
    const records = data.map(row => ({
      employee_id: employeeMap.get(row.employee_id) || '',
      worked_days: row.worked_days,
      overtime_hours: row.overtime_hours || 0,
      remarks: row.remarks || null,
    })).filter(r => r.employee_id);
    
    if (records.length === 0) {
      toast.error('No valid records found. Check that Employee IDs match.');
      return;
    }
    
    await bulkImport.mutateAsync({ month: selectedMonth, year: selectedYear, records });
  };
  
  const handleExport = () => {
    const exportData = attendance.map(a => ({
      'Employee ID': a.employee?.employee_id || '',
      'Employee Name': a.employee?.name || '',
      'Worked Days': a.worked_days,
      'Overtime Hours': a.overtime_hours,
      'Remarks': a.remarks || '',
    }));
    
    exportToExcel(exportData, `Attendance_${getMonthName(selectedMonth)}_${selectedYear}`, 'Attendance');
    toast.success('Attendance exported successfully');
  };
  
  const handleExportCSV = () => {
    const exportData = attendance.map(a => ({
      'Employee ID': a.employee?.employee_id || '',
      'Employee Name': a.employee?.name || '',
      'Worked Days': a.worked_days,
      'Overtime Hours': a.overtime_hours,
      'Remarks': a.remarks || '',
    }));
    exportToCSV(exportData, `Attendance_${getMonthName(selectedMonth)}_${selectedYear}`);
    toast.success('Attendance exported to CSV');
  };

  const handleExportPDF = () => {
    const exportData = attendance.map(a => ({
      'Employee ID': a.employee?.employee_id || '',
      'Name': a.employee?.name || '',
      'Worked Days': a.worked_days,
      'OT Hours': a.overtime_hours || 0,
      'Remarks': a.remarks || '-',
    }));
    exportToPDF(exportData, `Attendance - ${getMonthName(selectedMonth)} ${selectedYear}`, 'Attendance');
    toast.success('Attendance exported to PDF');
  };
  
  const handleSaveConfig = async () => {
    await updateConfig.mutateAsync({ cut_off_date: cutOffDate });
    await updatePayrollSettings.mutateAsync({ calculation_basis: calculationBasis });
  };
  
  const getAttendanceForEmployee = (employeeId: string) => {
    return attendance.find(a => a.employee_id === employeeId);
  };
  
  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Attendance Management"
          description="Import and manage employee attendance records"
        >
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={attendance.length === 0}
          />
        </PageHeader>

        <Tabs defaultValue="attendance" className="space-y-6">
          <TabsList>
            <TabsTrigger value="attendance" className="gap-2">
              <CalendarDays className="h-4 w-4" />
              Monthly Attendance
            </TabsTrigger>
            <TabsTrigger value="config" className="gap-2">
              <Settings className="h-4 w-4" />
              Configuration
            </TabsTrigger>
          </TabsList>

          <TabsContent value="attendance">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Monthly Attendance</CardTitle>
                  <CardDescription>
                    Import or view attendance for the selected period
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                        <SelectItem key={month} value={month.toString()}>{getMonthName(month)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map(year => (
                        <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-muted-foreground">
                      {attendance.length} of {activeEmployees.length} employees have attendance records
                    </p>
                    {selectedIds.size > 0 && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setShowBulkDeleteDialog(true)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Selected ({selectedIds.size})
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="default" 
                      size="sm" 
                      onClick={() => setShowAddDialog(true)}
                      disabled={employeesWithoutAttendance.length === 0}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Entry
                    </Button>
                    <ExcelImport
                      config={attendanceImportConfig}
                      onImport={handleImport}
                      buttonLabel="Import"
                      buttonVariant="outline"
                      buttonSize="sm"
                    />
                    <Button variant="outline" size="sm" onClick={handleExport} disabled={attendance.length === 0}>
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </div>
                
                {attendanceLoading || employeesLoading ? (
                  <p className="text-muted-foreground text-center py-8">Loading...</p>
                ) : attendance.length === 0 ? (
                  <div className="text-center py-12 bg-muted/30 rounded-lg">
                    <CalendarDays className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-lg font-medium text-muted-foreground">No attendance data</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Import attendance data for {getMonthName(selectedMonth)} {selectedYear}
                    </p>
                    <div className="mt-4">
                      <ExcelImport
                        config={attendanceImportConfig}
                        onImport={handleImport}
                        buttonLabel="Import Attendance"
                        buttonVariant="default"
                        buttonSize="default"
                      />
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedIds.size === attendance.length && attendance.length > 0}
                            onCheckedChange={toggleSelectAll}
                          />
                        </TableHead>
                        <TableHead>Employee ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-center">Worked Days</TableHead>
                        <TableHead className="text-center">Overtime Hours</TableHead>
                        <TableHead>Remarks</TableHead>
                        <TableHead className="text-center">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendance.map((record) => (
                        <TableRow key={record.id} className={selectedIds.has(record.id) ? 'bg-muted/50' : ''}>
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.has(record.id)}
                              onCheckedChange={() => toggleSelect(record.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{record.employee?.employee_id}</TableCell>
                          <TableCell>{record.employee?.name}</TableCell>
                          <TableCell className="text-center">{record.worked_days}</TableCell>
                          <TableCell className="text-center">{record.overtime_hours || 0}</TableCell>
                          <TableCell className="text-muted-foreground">{record.remarks || '-'}</TableCell>
                          <TableCell>
                            <div className="flex justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditClick(record)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Attendance Record</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete the attendance record for {record.employee?.name}? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(record.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="config">
            <Card>
              <CardHeader>
                <CardTitle>Attendance Configuration</CardTitle>
                <CardDescription>
                  Configure attendance cut-off dates and calculation basis for payroll and final settlement
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="max-w-lg space-y-6">
                  {/* Calculation Basis */}
                  <div className="space-y-3">
                    <Label className="text-base font-semibold">Working Days Calculation Basis</Label>
                    <p className="text-sm text-muted-foreground">
                      This setting affects payroll and final settlement calculations
                    </p>
                    <RadioGroup 
                      value={calculationBasis} 
                      onValueChange={(value) => setCalculationBasis(value as CalculationBasis)}
                      className="grid gap-3"
                    >
                      <div className="flex items-start space-x-3 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value="Standard 30 Days" id="standard" className="mt-1" />
                        <div className="space-y-1">
                          <Label htmlFor="standard" className="font-medium cursor-pointer">
                            Standard Working Days (Divided by 30 Days)
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Salary is always calculated based on 30 days per month, regardless of actual days in the month
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value="Actual Days in Month" id="actual" className="mt-1" />
                        <div className="space-y-1">
                          <Label htmlFor="actual" className="font-medium cursor-pointer">
                            Monthly Working Days (Divided by Number of Days in Month)
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Salary is calculated based on the actual number of days in the month (28, 29, 30, or 31)
                          </p>
                        </div>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Cut-off Date */}
                  <div className="space-y-2">
                    <Label htmlFor="cutoff">Cut-off Date</Label>
                    <Input
                      id="cutoff"
                      type="number"
                      min="1"
                      max="31"
                      value={cutOffDate}
                      onChange={(e) => setCutOffDate(parseInt(e.target.value) || 25)}
                      className="max-w-[120px]"
                    />
                    <p className="text-sm text-muted-foreground">
                      Attendance records will be considered until the {cutOffDate}th of each month
                    </p>
                  </div>
                  
                  <Button onClick={handleSaveConfig} disabled={updateConfig.isPending || updatePayrollSettings.isPending}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Configuration
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Attendance Dialog */}
        <Dialog open={!!editingRecord} onOpenChange={(open) => !open && setEditingRecord(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Attendance</DialogTitle>
              <DialogDescription>
                Update attendance for {editingRecord?.employee?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-worked-days">Worked Days</Label>
                <Input
                  id="edit-worked-days"
                  type="number"
                  min="0"
                  max="31"
                  value={editWorkedDays}
                  onChange={(e) => setEditWorkedDays(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-overtime">Overtime Hours</Label>
                <Input
                  id="edit-overtime"
                  type="number"
                  min="0"
                  step="0.5"
                  value={editOvertimeHours}
                  onChange={(e) => setEditOvertimeHours(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-remarks">Remarks</Label>
                <Input
                  id="edit-remarks"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Optional remarks"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingRecord(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit} disabled={updateAttendance.isPending}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Attendance Entry Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Attendance Entry</DialogTitle>
              <DialogDescription>
                Manually add attendance for {getMonthName(selectedMonth)} {selectedYear}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Employee</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between"
                    >
                      {addEmployeeId
                        ? (() => {
                            const emp = activeEmployees.find(e => e.id === addEmployeeId);
                            return emp ? `${emp.name} (${emp.employee_id})` : 'Select employee...';
                          })()
                        : 'Search and select employee...'}
                      <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search by name or employee ID..." />
                      <CommandList>
                        <CommandEmpty>No employee found or all employees have attendance.</CommandEmpty>
                        <CommandGroup>
                          {employeesWithoutAttendance.map((emp) => (
                            <CommandItem
                              key={emp.id}
                              value={`${emp.name} ${emp.employee_id}`}
                              onSelect={() => {
                                setAddEmployeeId(emp.id);
                              }}
                            >
                              <div className="flex flex-col">
                                <span className={addEmployeeId === emp.id ? 'font-medium' : ''}>
                                  {emp.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {emp.employee_id} • {emp.designation || 'No designation'}
                                </span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="add-worked-days">Worked Days</Label>
                  <Input
                    id="add-worked-days"
                    type="number"
                    min="0"
                    max="31"
                    value={addWorkedDays}
                    onChange={(e) => setAddWorkedDays(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-overtime">Overtime Hours</Label>
                  <Input
                    id="add-overtime"
                    type="number"
                    min="0"
                    step="0.5"
                    value={addOvertimeHours}
                    onChange={(e) => setAddOvertimeHours(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-remarks">Remarks</Label>
                <Input
                  id="add-remarks"
                  value={addRemarks}
                  onChange={(e) => setAddRemarks(e.target.value)}
                  placeholder="Optional remarks"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddAttendance} disabled={upsertAttendance.isPending || !addEmployeeId}>
                {upsertAttendance.isPending ? 'Adding...' : 'Add Entry'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Delete Confirmation Dialog */}
        <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Multiple Attendance Records</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete {selectedIds.size} attendance record(s)? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleBulkDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={bulkDeleteAttendance.isPending}
              >
                {bulkDeleteAttendance.isPending ? 'Deleting...' : 'Delete All'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
