import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTaxSlabs, useUpdateTaxSlab } from '@/hooks/useSettings';
import { TaxSlab } from '@/types/database';
import { Save, Loader2, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { ExcelImport, ImportConfig } from '@/components/import/ExcelImport';
import { useBulkImportTaxSlabs } from '@/hooks/useBulkImport';

export default function TaxSlabs() {
  const { data: taxSlabs = [], isLoading: loadingSlabs } = useTaxSlabs();
  const updateTaxSlab = useUpdateTaxSlab();
  const bulkImportTaxSlabs = useBulkImportTaxSlabs();
  const [localTaxSlabs, setLocalTaxSlabs] = useState<TaxSlab[]>([]);

  const taxSlabsImportConfig: ImportConfig = {
    title: 'Import Tax Slabs',
    description: 'Upload an Excel file to import tax slabs.',
    templateColumns: [
      { header: 'Min Income', example: '0', required: true },
      { header: 'Max Income', example: '600000', required: false },
      { header: 'Fixed Tax', example: '0', required: true },
      { header: 'Rate', example: '0', required: true },
      { header: 'Exceeding', example: '0', required: true },
      { header: 'Fiscal Year', example: '2025-26', required: true },
    ],
    columnMappings: [
      { excelHeader: 'Min Income', dbField: 'min_income', required: true, transform: (v) => parseInt(v) || 0 },
      { excelHeader: 'Max Income', dbField: 'max_income', required: false, transform: (v) => v ? parseInt(v) : null },
      { excelHeader: 'Fixed Tax', dbField: 'fixed_tax', required: true, transform: (v) => parseInt(v) || 0 },
      { excelHeader: 'Rate', dbField: 'rate', required: true, transform: (v) => parseFloat(v) || 0 },
      { excelHeader: 'Exceeding', dbField: 'exceeding', required: true, transform: (v) => parseInt(v) || 0 },
      { excelHeader: 'Fiscal Year', dbField: 'fiscal_year', required: true },
    ],
    validateRow: (row) => {
      if (row.min_income === undefined) return 'Min Income is required';
      if (!row.fiscal_year) return 'Fiscal Year is required';
      return null;
    },
  };

  useEffect(() => {
    if (taxSlabs.length > 0) setLocalTaxSlabs(taxSlabs);
  }, [taxSlabs]);

  const handleTaxSlabChange = (index: number, field: keyof TaxSlab, value: number | null) => {
    const updated = [...localTaxSlabs];
    updated[index] = { ...updated[index], [field]: value };
    setLocalTaxSlabs(updated);
  };

  const handleSaveTaxSlabs = async () => {
    for (const slab of localTaxSlabs) {
      await updateTaxSlab.mutateAsync({
        id: slab.id,
        min_income: slab.min_income,
        max_income: slab.max_income,
        fixed_tax: slab.fixed_tax,
        rate: slab.rate,
        exceeding: slab.exceeding,
      });
    }
    toast.success('Tax slabs updated successfully');
  };

  if (loadingSlabs) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tax Slabs</h1>
          <p className="text-muted-foreground mt-1">Configure income tax slabs as per Pakistan Finance Act</p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Table2 className="h-5 w-5" />
                Income Tax Slabs (Tax Year 2025-26)
              </CardTitle>
              <CardDescription>Salaried person income tax slabs as per Pakistan Finance Act</CardDescription>
            </div>
            <ExcelImport 
              config={taxSlabsImportConfig} 
              onImport={async (data) => { await bulkImportTaxSlabs.mutateAsync(data as any); }} 
              buttonLabel="Import Tax Slabs" 
              buttonVariant="outline" 
              buttonSize="sm" 
            />
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Slab</TableHead>
                    <TableHead>Min Income</TableHead>
                    <TableHead>Max Income</TableHead>
                    <TableHead>Fixed Tax</TableHead>
                    <TableHead>Rate (%)</TableHead>
                    <TableHead>Exceeding</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {localTaxSlabs.map((slab, index) => (
                    <TableRow key={slab.id}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={slab.min_income} 
                          onChange={(e) => handleTaxSlabChange(index, 'min_income', parseInt(e.target.value) || 0)} 
                          className="w-32" 
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={slab.max_income || ''} 
                          onChange={(e) => handleTaxSlabChange(index, 'max_income', e.target.value ? parseInt(e.target.value) : null)} 
                          placeholder="No limit" 
                          className="w-32" 
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={slab.fixed_tax || 0} 
                          onChange={(e) => handleTaxSlabChange(index, 'fixed_tax', parseInt(e.target.value) || 0)} 
                          className="w-28" 
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          step="0.1" 
                          value={slab.rate || 0} 
                          onChange={(e) => handleTaxSlabChange(index, 'rate', parseFloat(e.target.value) || 0)} 
                          className="w-20" 
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={slab.exceeding || 0} 
                          onChange={(e) => handleTaxSlabChange(index, 'exceeding', parseInt(e.target.value) || 0)} 
                          className="w-32" 
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Button onClick={handleSaveTaxSlabs} className="mt-4 gap-2" disabled={updateTaxSlab.isPending}>
              {updateTaxSlab.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Tax Slabs
            </Button>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
