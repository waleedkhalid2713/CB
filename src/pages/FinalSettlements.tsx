import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { SettlementWithEmployee } from '@/lib/api/services/finalSettlementsService';
import { formatCurrency } from '@/lib/payrollEngine';
import { 
  UserX, Clock, CheckCircle, Calculator, Loader2, ArrowLeft, 
  FileText, Wallet, RefreshCw, Edit, Trash2, Settings2 
} from 'lucide-react';
import { toast } from 'sonner';
import { exportToExcel, exportToCSV, exportToPDF } from '@/lib/exportUtils';
import { SettlementForm } from '@/components/settlement/SettlementForm';
import { ApprovalFooter } from '@/components/approval/ApprovalFooter';
import { ApproverConfig } from '@/components/approval/ApproverConfig';
import { useDocumentApprovers } from '@/hooks/useDocumentApprovers';
import { 
  useFinalSettlements, 
  useSyncInactiveEmployees, 
  useProcessSettlement, 
  useResetSettlement,
  useSecurityInstallmentsForEmployee,
  useAttendanceForEmployee,
  usePFContributionsForEmployee 
} from '@/hooks/useFinalSettlements';

export default function FinalSettlements() {
  const [selectedSettlement, setSelectedSettlement] = useState<SettlementWithEmployee | null>(null);
  const [editingSettlement, setEditingSettlement] = useState<SettlementWithEmployee | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  // Fetch document approvers for final settlements
  const { data: approvers = [] } = useDocumentApprovers('final_settlement');

  const getApproversByType = (type: string) => 
    approvers.filter(a => a.approver_type === type);

  // Fetch all settlements using the new hook
  const { data: settlements = [], isLoading, refetch } = useFinalSettlements();

  // Get employee ID for data fetching
  const currentEmployeeId = selectedSettlement?.employee_id || editingSettlement?.employee_id || null;

  // Fetch security installments for selected employee
  const { data: securityInstallments = [] } = useSecurityInstallmentsForEmployee(currentEmployeeId);

  // Fetch attendance for selected employee
  const { data: attendance } = useAttendanceForEmployee(currentEmployeeId);

  // Fetch historical PF contributions
  const { data: pfContributions = { employee: 0, employer: 0 } } = usePFContributionsForEmployee(currentEmployeeId);

  // Mutations
  const syncMutation = useSyncInactiveEmployees();
  const processSettlementMutation = useProcessSettlement();
  const resetSettlementMutation = useResetSettlement();

  // Sync inactive employees handler
  const handleSyncInactiveEmployees = () => {
    syncMutation.mutate(settlements);
  };

  const pendingSettlements = settlements.filter(
    s => !s.settlement_processed && s.employee?.employment_status !== 'Active'
  );
  const processedSettlements = settlements.filter(s => s.settlement_processed);
  const pendingGrossTotal = pendingSettlements.reduce((sum, settlement) => {
    const grossSalary = (settlement.employee?.base_salary || 0) +
      (settlement.employee?.house_rent_allowance || 0) +
      (settlement.employee?.medical_allowance || 0) +
      (settlement.employee?.conveyance_allowance || 0) +
      (settlement.employee?.special_allowance || 0);
    return sum + grossSalary;
  }, 0);
  const processedTotal = processedSettlements.reduce(
    (sum, settlement) => sum + (settlement.final_amount || 0),
    0
  );

  const getStatusBadge = (settlement: SettlementWithEmployee) => {
    if (settlement.settlement_processed && settlement.pf_processed) {
      return (
        <div className="flex gap-1">
          <Badge className="bg-success/10 text-success border-success"><CheckCircle className="h-3 w-3 mr-1" /> Settlement</Badge>
          <Badge className="bg-accent/10 text-accent border-accent"><CheckCircle className="h-3 w-3 mr-1" /> Provident Fund</Badge>
        </div>
      );
    }
    return <Badge variant="outline" className="text-warning border-warning"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
  };

  const handleProcessClick = (settlement: SettlementWithEmployee) => {
    setSelectedSettlement(settlement);
  };

  const handleEditClick = (settlement: SettlementWithEmployee) => {
    setEditingSettlement(settlement);
  };

  const handleProcessSettlement = async (data: {
    settlementData: any;
    pfData: any;
    confirmationText: string;
  }) => {
    const currentSettlement = selectedSettlement || editingSettlement;
    if (!currentSettlement) return;
    
    setIsProcessing(true);
    processSettlementMutation.mutate({
      settlementId: currentSettlement.id,
      employeeId: currentSettlement.employee_id || undefined,
      ...data,
    }, {
      onSettled: () => {
        setIsProcessing(false);
        setSelectedSettlement(null);
        setEditingSettlement(null);
      }
    });
  };

  const handleExportCSV = () => {
    if (settlements.length === 0) return;
    const exportData = settlements.map(s => ({
      'Employee ID': s.employee?.employee_id,
      'Employee Name': s.employee?.name,
      'Settlement Status': s.settlement_processed ? 'Processed' : 'Pending',
      'Final Amount': s.final_amount || 0,
    }));
    exportToCSV(exportData, 'Final_Settlements');
    toast.success('Settlements exported to CSV');
  };

  const handleExportPDF = () => {
    if (settlements.length === 0) return;
    const exportData = settlements.map(s => ({
      'Emp ID': s.employee?.employee_id,
      'Name': s.employee?.name,
      'Status': s.settlement_processed ? 'Processed' : 'Pending',
      'Amount': formatCurrency(s.final_amount || 0),
    }));
    exportToPDF(exportData, 'Final Settlements', 'Final_Settlements');
    toast.success('Settlements exported to PDF');
  };

  // If processing/editing a settlement, show the settlement form
  if (selectedSettlement || editingSettlement) {
    const currentSettlement = selectedSettlement || editingSettlement;
    return (
      <MainLayout>
        <div className="space-y-6 animate-fade-in">
          {/* Header */}
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => { setSelectedSettlement(null); setEditingSettlement(null); }}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {editingSettlement ? 'Edit Settlement & Provident Fund' : 'Process Settlement & Provident Fund'}
              </h1>
              <p className="text-muted-foreground mt-1">
                {currentSettlement?.employee?.name} ({currentSettlement?.employee?.employee_id})
              </p>
            </div>
          </div>

          <SettlementForm
            employee={currentSettlement!.employee}
            attendance={attendance || null}
            securityInstallments={securityInstallments as any}
            pfContributions={pfContributions}
            onProcessSettlement={handleProcessSettlement}
            isProcessing={isProcessing}
            existingData={editingSettlement ? {
              proRatedSalary: editingSettlement.pro_rated_salary,
              proRatedAllowances: editingSettlement.pro_rated_allowances,
              securityRefundTotal: editingSettlement.security_refund_total,
              grossDeductions: editingSettlement.gross_deductions,
              pfEmployeeTotal: editingSettlement.pf_employee_total,
              pfEmployerTotal: editingSettlement.pf_employer_total,
              pfLoanDeduction: editingSettlement.pf_loan_deduction,
              pfOtherDeductions: editingSettlement.pf_other_deductions,
              workedDays: editingSettlement.worked_days_final,
            } : undefined}
          />

          {/* Approval Footer */}
          <ApprovalFooter
            preparedBy={getApproversByType('prepared_by')}
            checkedBy={getApproversByType('checked_by')}
            approvedBy={getApproversByType('approved_by')}
          />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Final Settlements"
          description="Process settlements for inactive employees (Resigned, Terminated, Contract Expired)"
        >
          <Button 
            variant="outline" 
            onClick={handleSyncInactiveEmployees} 
            disabled={syncMutation.isPending}
            className="gap-2"
            size="sm"
          >
            {syncMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Sync Inactive
          </Button>
          <ExportDropdown
            onExportCSV={handleExportCSV}
            onExportPDF={handleExportPDF}
            disabled={settlements.length === 0}
          />
        </PageHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pending Settlements</CardDescription>
                <CardTitle className="text-2xl">{pendingSettlements.length}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
                <Wallet className="h-4 w-4" />
                {formatCurrency(pendingGrossTotal)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Processed Settlements</CardDescription>
                <CardTitle className="text-2xl">{processedSettlements.length}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-success" />
                Completed records
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Final Amount</CardDescription>
                <CardTitle className="text-2xl">{formatCurrency(processedTotal)}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                Processed payout total
              </CardContent>
            </Card>
          </div>

          <TabsList>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="h-4 w-4" />
              Pending ({pendingSettlements.length})
            </TabsTrigger>
            <TabsTrigger value="processed" className="gap-2">
              <CheckCircle className="h-4 w-4" />
              Processed ({processedSettlements.length})
            </TabsTrigger>
            <TabsTrigger value="config" className="gap-2">
              <Settings2 className="h-4 w-4" />
              Approval Config
            </TabsTrigger>
          </TabsList>

          {/* Pending Settlements Tab */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserX className="h-5 w-5 text-warning" />
                  Pending Settlements
                </CardTitle>
                <CardDescription>
                  Inactive employees awaiting final settlement processing
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : pendingSettlements.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No pending settlements. All inactive employees have been processed.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead>Inactive Reason</TableHead>
                        <TableHead>Gross Salary</TableHead>
                        <TableHead>Added On</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingSettlements.map((settlement) => {
                        const grossSalary = (settlement.employee?.base_salary || 0) +
                          (settlement.employee?.house_rent_allowance || 0) +
                          (settlement.employee?.medical_allowance || 0) +
                          (settlement.employee?.conveyance_allowance || 0) +
                          (settlement.employee?.special_allowance || 0);
                        
                        return (
                          <TableRow key={settlement.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{settlement.employee?.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {settlement.employee?.employee_id} • {settlement.employee?.cnic}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell>
                              {settlement.employee?.branch?.name || '-'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {settlement.employee?.inactive_reason || settlement.reason || settlement.employee?.employment_status || '-'}
                              </Badge>
                            </TableCell>
                            <TableCell>{formatCurrency(grossSalary)}</TableCell>
                            <TableCell>
                              {new Date(settlement.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{getStatusBadge(settlement)}</TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="default" 
                                size="sm" 
                                className="gap-2"
                                onClick={() => handleProcessClick(settlement)}
                              >
                                <Calculator className="h-4 w-4" />
                                Process Settlement & PF
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Processed Settlements Tab */}
          <TabsContent value="processed">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  Processed Settlements
                </CardTitle>
                <CardDescription>
                  Completed final settlement records. You can edit or reset processed settlements.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {processedSettlements.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No processed settlements yet.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Branch</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Settlement Date</TableHead>
                        <TableHead>Pro-rated Salary</TableHead>
                        <TableHead>Security Refund</TableHead>
                        <TableHead>PF Total</TableHead>
                        <TableHead>Final Amount</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {processedSettlements.map((settlement) => (
                        <TableRow key={settlement.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{settlement.employee?.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {settlement.employee?.employee_id}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {settlement.employee?.branch?.name || '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{settlement.reason || settlement.employee?.inactive_reason || '-'}</Badge>
                          </TableCell>
                          <TableCell>
                            {settlement.settlement_date 
                              ? new Date(settlement.settlement_date).toLocaleDateString()
                              : '-'
                            }
                          </TableCell>
                          <TableCell>
                            {formatCurrency(settlement.pro_rated_salary || 0)}
                          </TableCell>
                          <TableCell>
                            {formatCurrency(settlement.security_refund_total || 0)}
                          </TableCell>
                          <TableCell>
                            {formatCurrency((settlement.pf_employee_total || 0) + (settlement.pf_employer_total || 0))}
                          </TableCell>
                          <TableCell className="font-semibold text-success">
                            {settlement.final_amount 
                              ? formatCurrency(settlement.final_amount)
                              : '-'
                            }
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1"
                                onClick={() => handleEditClick(settlement)}
                              >
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1 text-destructive border-destructive/50 hover:bg-destructive/10"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Reset
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Reset Settlement?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will reset the settlement to "Pending" status. The employee 
                                      ({settlement.employee?.name}) will be returned to the pending 
                                      settlement queue. This action can be undone by reprocessing the settlement.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => resetSettlementMutation.mutate(settlement.id)}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      Reset Settlement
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

          {/* Approval Config Tab */}
          <TabsContent value="config">
            <ApproverConfig 
              documentType="final_settlement"
              title="Final Settlement Approvers"
              description="Configure who prepares, checks, and approves final settlement documents"
            />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
