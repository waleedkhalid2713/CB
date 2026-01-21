import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useEmployees } from '@/hooks/useEmployees';
import { InstallmentPlan } from '@/hooks/useInstallments';
import { formatCurrency, MONTHS } from '@/lib/payrollEngine';
import { Plus, AlertTriangle, Check, X, Save, SkipForward, Calendar, History, Pencil, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { exportToCSV, exportToPDF } from '@/lib/exportUtils';
import { toast } from 'sonner';

const currentYear = new Date().getFullYear();
const years = [currentYear, currentYear + 1, currentYear + 2];

interface InstallmentPlanPageProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  cardTitle: string;
  cardDescription: string;
  planType: 'security' | 'pf_loan' | 'advance';
  installments: InstallmentPlan[];
  isLoading: boolean;
  onCreateInstallment: (data: {
    employee_id: string;
    total_amount: number;
    installment_count: number;
    start_month: number;
    start_year: number;
    reason?: string;
  }) => Promise<void>;
  onUpdateInstallment: (data: {
    id: string;
    total_amount: number;
    installment_count: number;
    monthly_amount: number;
    reason?: string;
  }) => Promise<void>;
  onDeactivateInstallment: (id: string) => Promise<void>;
  onSkipMonth: (data: {
    planId: string;
    employeeId: string;
    skipMonth: number;
    skipYear: number;
    reason?: string;
  }) => Promise<void>;
  onUnskipMonth: (data: {
    skipLogId: string;
    planId: string;
  }) => Promise<void>;
  skipLog?: Array<{
    id: string;
    plan_id: string;
    skip_month: number;
    skip_year: number;
    reason?: string | null;
    created_at?: string;
  }>;
  processedPayrollMonths?: string[];
  amountLabel?: string;
  amountHint?: string;
}

export function InstallmentPlanPage({
  title,
  description,
  icon,
  cardTitle,
  cardDescription,
  planType,
  installments,
  isLoading,
  onCreateInstallment,
  onUpdateInstallment,
  onDeactivateInstallment,
  onSkipMonth,
  onUnskipMonth,
  skipLog = [],
  processedPayrollMonths = [],
  amountLabel = 'Total Amount (PKR)',
  amountHint,
}: InstallmentPlanPageProps) {
  const { data: employees = [] } = useEmployees();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [skipDialogOpen, setSkipDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<InstallmentPlan | null>(null);
  const [editingPlan, setEditingPlan] = useState<InstallmentPlan | null>(null);
  
  const [employeeId, setEmployeeId] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [installmentCount, setInstallmentCount] = useState('6');
  const [startMonth, setStartMonth] = useState((new Date().getMonth() + 1).toString());
  const [startYear, setStartYear] = useState(currentYear.toString());
  const [reason, setReason] = useState('');
  
  const [skipMonth, setSkipMonth] = useState((new Date().getMonth() + 1).toString());
  const [skipYear, setSkipYear] = useState(currentYear.toString());
  const [skipReason, setSkipReason] = useState('');
  
  const [deactivateId, setDeactivateId] = useState<string | null>(null);

  const openDialog = () => {
    setEmployeeId('');
    setTotalAmount('');
    setInstallmentCount('6');
    setStartMonth((new Date().getMonth() + 1).toString());
    setStartYear(currentYear.toString());
    setReason('');
    setDialogOpen(true);
  };

  const openSkipDialog = (plan: InstallmentPlan) => {
    setSelectedPlan(plan);
    setSkipMonth((new Date().getMonth() + 1).toString());
    setSkipYear(currentYear.toString());
    setSkipReason('');
    setSkipDialogOpen(true);
  };

  const openHistoryDialog = (plan: InstallmentPlan) => {
    setSelectedPlan(plan);
    setHistoryDialogOpen(true);
  };

  const openEditDialog = (plan: InstallmentPlan) => {
    setEditingPlan(plan);
    setTotalAmount(plan.total_amount.toString());
    setInstallmentCount(plan.installment_count.toString());
    setReason(plan.reason || '');
    setEditDialogOpen(true);
  };

  const saveEditedInstallment = async () => {
    if (!editingPlan || !totalAmount) return;

    const newMonthlyAmount = Math.round(parseFloat(totalAmount) / parseInt(installmentCount));

    await onUpdateInstallment({
      id: editingPlan.id,
      total_amount: parseFloat(totalAmount),
      installment_count: parseInt(installmentCount),
      monthly_amount: newMonthlyAmount,
      reason: reason || undefined,
    });

    setEditDialogOpen(false);
    setEditingPlan(null);
  };

  const saveInstallment = async () => {
    if (!employeeId || !totalAmount) return;

    await onCreateInstallment({
      employee_id: employeeId,
      total_amount: parseFloat(totalAmount),
      installment_count: parseInt(installmentCount),
      start_month: parseInt(startMonth),
      start_year: parseInt(startYear),
      reason: reason || undefined,
    });

    setDialogOpen(false);
  };

  const handleSkipMonth = async () => {
    if (!selectedPlan) return;

    await onSkipMonth({
      planId: selectedPlan.id,
      employeeId: selectedPlan.employee_id,
      skipMonth: parseInt(skipMonth),
      skipYear: parseInt(skipYear),
      reason: skipReason || undefined,
    });

    setSkipDialogOpen(false);
    setSelectedPlan(null);
  };

  const confirmDeactivate = async () => {
    if (deactivateId) {
      await onDeactivateInstallment(deactivateId);
      setDeactivateId(null);
    }
  };

  const getEmployeeName = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    return emp ? emp.name : 'Unknown';
  };

  const getEmployeeCode = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    return emp?.employee_id || '';
  };

  const getProgress = (inst: InstallmentPlan) => {
    const total = inst.installment_count + inst.skipped_months;
    const paid = inst.installments_paid;
    return Math.round((paid / total) * 100);
  };

  const getRemainingInstallments = (inst: InstallmentPlan) => {
    return (inst.installment_count + inst.skipped_months) - inst.installments_paid;
  };

  const isPayrollProcessed = (month: number, year: number) => {
    return processedPayrollMonths.includes(`${month}-${year}`);
  };

  const handleUnskipMonth = async (skipLogId: string, planId: string) => {
    await onUnskipMonth({ skipLogId, planId });
  };

  const handleExportCSV = () => {
    const data = installments.map(inst => ({
      'Employee': getEmployeeName(inst.employee_id),
      'Employee ID': getEmployeeCode(inst.employee_id),
      'Total Amount': inst.total_amount,
      'Monthly Installment': inst.monthly_amount,
      'Installments Paid': inst.installments_paid,
      'Total Installments': inst.installment_count + inst.skipped_months,
      'Remaining': getRemainingInstallments(inst),
      'Skipped Months': inst.skipped_months,
      'Start Period': `${MONTHS[inst.start_month - 1]} ${inst.start_year}`,
      'Status': inst.installments_paid >= inst.installment_count ? 'Completed' : 'Active',
      'Reason': inst.reason || '',
    }));
    exportToCSV(data, `${planType}_installments`);
    toast.success('Exported to CSV');
  };

  const handleExportPDF = () => {
    const data = installments.map(inst => ({
      'Employee': getEmployeeName(inst.employee_id),
      'Total': inst.total_amount,
      'Monthly': inst.monthly_amount,
      'Progress': `${inst.installments_paid}/${inst.installment_count + inst.skipped_months}`,
      'Status': inst.installments_paid >= inst.installment_count ? 'Completed' : 'Active',
    }));
    exportToPDF(data, title, `${planType}_installments`);
    toast.success('Exported to PDF');
  };

  const planSkipHistory = skipLog.filter(log => log.id && selectedPlan?.id);

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader title={title} description={description}>
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={installments.length === 0}
          />
          <Button onClick={openDialog} className="gap-2">
            <Plus className="h-4 w-4" />
            New Plan
          </Button>
        </PageHeader>

        {/* Info Banner */}
        <div className="rounded-lg border border-warning/20 bg-warning/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
            <div>
              <p className="font-medium text-warning">Skip Month Feature</p>
              <p className="text-sm text-muted-foreground">
                When you skip a month, <strong>no deduction will be applied</strong> to payroll for that period.
                The plan extends by one month automatically. Progress bar updates only when payroll is processed 
                and the deduction is successfully applied.
              </p>
            </div>
          </div>
        </div>

        {/* Installments Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {icon}
              {cardTitle}
            </CardTitle>
            <CardDescription>{cardDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : installments.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No active plans. Create one to start tracking.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Total Amount</TableHead>
                      <TableHead>Monthly</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Remaining</TableHead>
                      <TableHead>Start Period</TableHead>
                      <TableHead>Skipped</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {installments.map((inst) => (
                      <TableRow key={inst.id}>
                        <TableCell className="font-medium">
                          <div>
                            <p>{getEmployeeName(inst.employee_id)}</p>
                            <p className="text-xs text-muted-foreground">{getEmployeeCode(inst.employee_id)}</p>
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(inst.total_amount)}</TableCell>
                        <TableCell>{formatCurrency(inst.monthly_amount)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${getProgress(inst)}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {inst.installments_paid}/{inst.installment_count + inst.skipped_months}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {getRemainingInstallments(inst)} months
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {MONTHS[inst.start_month - 1]} {inst.start_year}
                        </TableCell>
                        <TableCell>
                          {inst.skipped_months > 0 ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openHistoryDialog(inst)}
                              className="text-warning p-0 h-auto"
                            >
                              <Badge variant="outline" className="text-warning border-warning cursor-pointer">
                                {inst.skipped_months} month(s)
                              </Badge>
                            </Button>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {inst.installments_paid >= inst.installment_count ? (
                              <Badge className="bg-success/10 text-success border-success">
                                <Check className="h-3 w-3 mr-1" />
                                Completed
                              </Badge>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditDialog(inst)}
                                  className="gap-1"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openSkipDialog(inst)}
                                  className="gap-1"
                                >
                                  <SkipForward className="h-3 w-3" />
                                  Skip
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeactivateId(inst.id)}
                                  className="text-destructive"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Plan</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Employee *</Label>
                <Select value={employeeId} onValueChange={setEmployeeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name} ({emp.employee_id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalAmount">{amountLabel} *</Label>
                <Input
                  id="totalAmount"
                  type="number"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  placeholder="Enter total amount"
                />
                {amountHint && (
                  <p className="text-xs text-muted-foreground">{amountHint}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Number of Installments *</Label>
                  <Select value={installmentCount} onValueChange={setInstallmentCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[3, 4, 5, 6, 9, 12, 18, 24].map((n) => (
                        <SelectItem key={n} value={n.toString()}>
                          {n} months
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Monthly Deduction</Label>
                  <div className="h-10 px-3 py-2 rounded-md border bg-muted/50 text-sm">
                    {totalAmount && installmentCount
                      ? formatCurrency(Math.round(parseFloat(totalAmount) / parseInt(installmentCount)))
                      : '-'}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Month *</Label>
                  <Select value={startMonth} onValueChange={setStartMonth}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((month, idx) => (
                        <SelectItem key={idx} value={(idx + 1).toString()}>
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Start Year *</Label>
                  <Select value={startYear} onValueChange={setStartYear}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason / Notes</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional notes about this plan"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveInstallment} disabled={!employeeId || !totalAmount}>
                <Save className="h-4 w-4 mr-2" />
                Create Plan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Plan Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Pencil className="h-5 w-5" />
                Edit Plan
              </DialogTitle>
              <DialogDescription>
                Edit the plan for {editingPlan ? getEmployeeName(editingPlan.employee_id) : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="editTotalAmount">{amountLabel} *</Label>
                <Input
                  id="editTotalAmount"
                  type="number"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  placeholder="Enter total amount"
                />
                {amountHint && (
                  <p className="text-xs text-muted-foreground">{amountHint}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Number of Installments *</Label>
                  <Select value={installmentCount} onValueChange={setInstallmentCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[3, 4, 5, 6, 9, 12, 18, 24].map((n) => (
                        <SelectItem key={n} value={n.toString()}>
                          {n} months
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Monthly Deduction</Label>
                  <div className="h-10 px-3 py-2 rounded-md border bg-muted/50 text-sm">
                    {totalAmount && installmentCount
                      ? formatCurrency(Math.round(parseFloat(totalAmount) / parseInt(installmentCount)))
                      : '-'}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="editReason">Reason / Notes</Label>
                <Textarea
                  id="editReason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional notes about this plan"
                  rows={2}
                />
              </div>
              {editingPlan && editingPlan.installments_paid > 0 && (
                <div className="rounded-lg border border-warning/20 bg-warning/5 p-3">
                  <p className="text-sm text-warning">
                    <strong>Note:</strong> {editingPlan.installments_paid} installment(s) already processed. 
                    Changes will apply to remaining installments only.
                  </p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveEditedInstallment} disabled={!totalAmount}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={skipDialogOpen} onOpenChange={setSkipDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <SkipForward className="h-5 w-5" />
                Skip Month
              </DialogTitle>
              <DialogDescription>
                Skip a month's deduction for {selectedPlan ? getEmployeeName(selectedPlan.employee_id) : ''}. 
                The plan will be extended by 1 month.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Month to Skip *</Label>
                  <Select value={skipMonth} onValueChange={setSkipMonth}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((month, idx) => (
                        <SelectItem key={idx} value={(idx + 1).toString()}>
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Year *</Label>
                  <Select value={skipYear} onValueChange={setSkipYear}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="skipReason">Reason for Skipping</Label>
                <Textarea
                  id="skipReason"
                  value={skipReason}
                  onChange={(e) => setSkipReason(e.target.value)}
                  placeholder="e.g., Leave without pay, financial hardship, etc."
                  rows={2}
                />
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-3">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  <strong>Note:</strong> This will add 1 month to the remaining installments. 
                  Current remaining: {selectedPlan ? getRemainingInstallments(selectedPlan) : 0} → 
                  New remaining: {selectedPlan ? getRemainingInstallments(selectedPlan) + 1 : 1} months
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSkipDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSkipMonth} className="gap-2">
                <SkipForward className="h-4 w-4" />
                Skip & Extend
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Skip History Dialog */}
        <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Skip History
              </DialogTitle>
              <DialogDescription>
                Months skipped for {selectedPlan ? getEmployeeName(selectedPlan.employee_id) : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {planSkipHistory.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">
                  No skip history recorded for this plan.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month/Year</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {planSkipHistory.map((log) => {
                      const payrollProcessed = isPayrollProcessed(log.skip_month, log.skip_year);
                      return (
                        <TableRow key={log.id}>
                          <TableCell>
                            {MONTHS[log.skip_month - 1]} {log.skip_year}
                          </TableCell>
                          <TableCell>{log.reason || '-'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {log.created_at ? new Date(log.created_at).toLocaleDateString() : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            {payrollProcessed ? (
                              <Badge variant="outline" className="text-muted-foreground">
                                Payroll Processed
                              </Badge>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUnskipMonth(log.id, log.plan_id)}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                              >
                                <Trash2 className="h-3 w-3" />
                                Remove
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Deactivate Confirmation */}
        <AlertDialog open={!!deactivateId} onOpenChange={() => setDeactivateId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel Plan?</AlertDialogTitle>
              <AlertDialogDescription>
                This will stop future deductions for this plan. Already deducted amounts 
                will not be refunded automatically.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep Active</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeactivate}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Cancel Plan
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
