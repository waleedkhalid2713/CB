import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  useCustomColumns, 
  useCreateCustomColumn, 
  useUpdateCustomColumn,
  useDeleteCustomColumn
} from '@/hooks/useCustomColumns';
import { CustomColumn, ColumnType } from '@/types/database';
import { Plus, Edit, Trash2, DollarSign, MinusCircle, Save } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { ExcelImport, ImportConfig } from '@/components/import/ExcelImport';
import { useBulkImportCustomColumns } from '@/hooks/useBulkImport';

export default function CustomColumns() {
  const { data: columns = [], isLoading } = useCustomColumns();
  const createColumn = useCreateCustomColumn();
  const updateColumn = useUpdateCustomColumn();
  const deleteColumn = useDeleteCustomColumn();
  const bulkImportColumns = useBulkImportCustomColumns();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<CustomColumn | null>(null);
  const [columnName, setColumnName] = useState('');
  const [columnType, setColumnType] = useState<ColumnType>('Income');
  const [columnDescription, setColumnDescription] = useState('');
  const [deleteColumnId, setDeleteColumnId] = useState<string | null>(null);
  
  const incomeColumns = columns.filter(c => c.column_type === 'Income');
  const deductionColumns = columns.filter(c => c.column_type === 'Deduction');
  
  // Import configuration
  const customColumnImportConfig: ImportConfig = {
    title: 'Import Custom Columns',
    description: 'Upload an Excel file to bulk import custom income/deduction columns.',
    templateColumns: [
      { header: 'Name', example: 'Overtime', required: true },
      { header: 'Type', example: 'Income', required: true },
      { header: 'Description', example: 'Monthly overtime payment', required: false },
    ],
    columnMappings: [
      { excelHeader: 'Name', dbField: 'name', required: true },
      { 
        excelHeader: 'Type', 
        dbField: 'column_type', 
        required: true,
        transform: (val) => {
          const v = String(val).toLowerCase();
          if (v === 'income' || v === 'add' || v === 'allowance') return 'Income';
          if (v === 'deduction' || v === 'subtract' || v === 'deduct') return 'Deduction';
          return 'Income';
        }
      },
      { excelHeader: 'Description', dbField: 'description', required: false },
    ],
    validateRow: (row) => {
      if (!row.name || String(row.name).trim() === '') {
        return 'Name is required';
      }
      const type = String(row.column_type).toLowerCase();
      if (type !== 'income' && type !== 'deduction') {
        return 'Type must be "Income" or "Deduction"';
      }
      return null;
    },
  };
  
  const openDialog = (column?: CustomColumn) => {
    if (column) {
      setEditingColumn(column);
      setColumnName(column.name);
      setColumnType(column.column_type);
      setColumnDescription(column.description || '');
    } else {
      setEditingColumn(null);
      setColumnName('');
      setColumnType('Income');
      setColumnDescription('');
    }
    setDialogOpen(true);
  };
  
  const saveColumn = async () => {
    if (!columnName.trim()) return;
    
    if (editingColumn) {
      await updateColumn.mutateAsync({
        id: editingColumn.id,
        name: columnName.trim(),
        column_type: columnType,
        description: columnDescription.trim() || null,
      });
    } else {
      await createColumn.mutateAsync({
        name: columnName.trim(),
        column_type: columnType,
        description: columnDescription.trim() || null,
        is_active: true,
      });
    }
    
    setDialogOpen(false);
  };
  
  const confirmDelete = async () => {
    if (deleteColumnId) {
      await deleteColumn.mutateAsync(deleteColumnId);
      setDeleteColumnId(null);
    }
  };

  const ColumnTable = ({ columns, type }: { columns: CustomColumn[], type: 'Income' | 'Deduction' }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          {type === 'Income' ? (
            <DollarSign className="h-5 w-5 text-success" />
          ) : (
            <MinusCircle className="h-5 w-5 text-destructive" />
          )}
          <div>
            <CardTitle>{type} Columns</CardTitle>
            <CardDescription>
              Custom {type.toLowerCase()} fields for payroll
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {columns.length === 0 ? (
          <p className="text-muted-foreground text-center py-6">
            No custom {type.toLowerCase()} columns defined yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Column Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {columns.map((column) => (
                <TableRow key={column.id}>
                  <TableCell className="font-medium">{column.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {column.description || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDialog(column)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteColumnId(column.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Custom Columns</h1>
            <p className="text-muted-foreground mt-1">
              Define additional income and deduction fields for payroll
            </p>
          </div>
          <div className="flex gap-2">
            <ExcelImport
              config={customColumnImportConfig}
              onImport={async (data) => {
                await bulkImportColumns.mutateAsync(data as any);
              }}
              buttonLabel="Import"
              buttonVariant="outline"
            />
            <Button onClick={() => openDialog()} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Column
            </Button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="rounded-lg border border-info/20 bg-info/5 p-4">
          <p className="text-sm text-muted-foreground">
            Custom columns allow you to add additional income (like bonuses, overtime, allowances) 
            or deductions (like loans, advances, fines) to employee payroll. Values can be entered 
            manually or imported via Excel for each payroll period.
          </p>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <ColumnTable columns={incomeColumns} type="Income" />
            <ColumnTable columns={deductionColumns} type="Deduction" />
          </div>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingColumn ? 'Edit Column' : 'Add Custom Column'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="columnName">Column Name *</Label>
                <Input
                  id="columnName"
                  value={columnName}
                  onChange={(e) => setColumnName(e.target.value)}
                  placeholder="e.g., Overtime, Transport Allowance, Loan Deduction"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="columnType">Type *</Label>
                <Select value={columnType} onValueChange={(v) => setColumnType(v as ColumnType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Income">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-success" />
                        Income (Adds to salary)
                      </div>
                    </SelectItem>
                    <SelectItem value="Deduction">
                      <div className="flex items-center gap-2">
                        <MinusCircle className="h-4 w-4 text-destructive" />
                        Deduction (Subtracts from salary)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="columnDescription">Description</Label>
                <Textarea
                  id="columnDescription"
                  value={columnDescription}
                  onChange={(e) => setColumnDescription(e.target.value)}
                  placeholder="Optional description for this column"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveColumn} disabled={!columnName.trim()}>
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteColumnId} onOpenChange={() => setDeleteColumnId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Column?</AlertDialogTitle>
              <AlertDialogDescription>
                This will deactivate this column. Historical data will be preserved 
                but the column will no longer appear in payroll processing.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
