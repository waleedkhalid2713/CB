import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useEmployees } from '@/hooks/useEmployees';
import { useDocumentApprovers, useAddDocumentApprover, useRemoveDocumentApprover } from '@/hooks/useDocumentApprovers';
import { ApproverType } from '@/types/database';
import { Plus, Trash2, Users, FileCheck, ClipboardCheck, ShieldCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface ApproverConfigProps {
  documentType: string;
  title?: string;
  description?: string;
}

export function ApproverConfig({ 
  documentType, 
  title = 'Approval Configuration',
  description = 'Configure who prepares, checks, and approves documents'
}: ApproverConfigProps) {
  const { data: employees = [], isLoading: loadingEmployees } = useEmployees(true);
  const { data: approvers = [], isLoading: loadingApprovers } = useDocumentApprovers(documentType);
  const addApprover = useAddDocumentApprover();
  const removeApprover = useRemoveDocumentApprover();

  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [selectedType, setSelectedType] = useState<ApproverType>('prepared_by');

  const handleAddApprover = () => {
    if (!selectedEmployee) {
      toast.error('Please select an employee');
      return;
    }

    // Check if employee is already assigned to this type
    const exists = approvers.some(
      a => a.employee_id === selectedEmployee && a.approver_type === selectedType
    );

    if (exists) {
      toast.error('Employee is already assigned to this role');
      return;
    }

    addApprover.mutate({
      document_type: documentType,
      approver_type: selectedType,
      employee_id: selectedEmployee,
      sort_order: approvers.filter(a => a.approver_type === selectedType).length,
    });

    setSelectedEmployee('');
  };

  const handleRemoveApprover = (approverId: string) => {
    removeApprover.mutate(approverId);
  };

  const getApproversByType = (type: ApproverType) => 
    approvers.filter(a => a.approver_type === type);

  const getTypeIcon = (type: ApproverType) => {
    switch (type) {
      case 'prepared_by':
        return <FileCheck className="h-4 w-4" />;
      case 'checked_by':
        return <ClipboardCheck className="h-4 w-4" />;
      case 'approved_by':
        return <ShieldCheck className="h-4 w-4" />;
    }
  };

  const getTypeBadgeVariant = (type: ApproverType) => {
    switch (type) {
      case 'prepared_by':
        return 'outline';
      case 'checked_by':
        return 'secondary';
      case 'approved_by':
        return 'default';
    }
  };

  const getTypeLabel = (type: ApproverType) => {
    switch (type) {
      case 'prepared_by':
        return 'Prepared By';
      case 'checked_by':
        return 'Checked By';
      case 'approved_by':
        return 'Approved By';
    }
  };

  if (loadingApprovers || loadingEmployees) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Approver */}
        <div className="flex items-end gap-4 p-4 rounded-lg bg-muted/50">
          <div className="flex-1 space-y-2">
            <Label>Employee</Label>
            <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee..." />
              </SelectTrigger>
              <SelectContent>
                {employees.map((emp) => (
                  <SelectItem key={emp.id} value={emp.id}>
                    <div className="flex flex-col">
                      <span>{emp.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {emp.employee_id} • {emp.branch?.name || 'No Branch'}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 space-y-2">
            <Label>Role</Label>
            <Select value={selectedType} onValueChange={(v) => setSelectedType(v as ApproverType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prepared_by">Prepared By</SelectItem>
                <SelectItem value="checked_by">Checked By</SelectItem>
                <SelectItem value="approved_by">Approved By</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleAddApprover} disabled={addApprover.isPending} className="gap-2">
            {addApprover.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add
          </Button>
        </div>

        {/* Approvers Table */}
        {approvers.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No approvers configured. Add approvers above.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvers.map((approver) => (
                <TableRow key={approver.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{approver.employee?.name}</p>
                      <p className="text-sm text-muted-foreground">{approver.employee?.employee_id}</p>
                    </div>
                  </TableCell>
                  <TableCell>{approver.employee?.designation || '-'}</TableCell>
                  <TableCell>{approver.employee?.branch?.name || '-'}</TableCell>
                  <TableCell>
                    <Badge variant={getTypeBadgeVariant(approver.approver_type as ApproverType)} className="gap-1">
                      {getTypeIcon(approver.approver_type as ApproverType)}
                      {getTypeLabel(approver.approver_type as ApproverType)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveApprover(approver.id)}
                      disabled={removeApprover.isPending}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          {(['prepared_by', 'checked_by', 'approved_by'] as ApproverType[]).map((type) => {
            const typeApprovers = getApproversByType(type);
            return (
              <div key={type} className="text-center p-3 rounded-lg bg-muted/30">
                <div className="flex items-center justify-center gap-2 mb-1">
                  {getTypeIcon(type)}
                  <span className="text-sm font-medium">{getTypeLabel(type)}</span>
                </div>
                <p className="text-2xl font-bold">{typeApprovers.length}</p>
                <p className="text-xs text-muted-foreground">
                  {typeApprovers.length === 1 ? 'person' : 'people'}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
