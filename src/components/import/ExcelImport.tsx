import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';

export interface ColumnMapping {
  excelHeader: string;
  dbField: string;
  required: boolean;
  transform?: (value: any) => any;
}

export interface ImportConfig {
  title: string;
  description: string;
  templateColumns: { header: string; example: string; required: boolean }[];
  columnMappings: ColumnMapping[];
  validateRow?: (row: Record<string, any>) => string | null;
}

interface ExcelImportProps {
  config: ImportConfig;
  onImport: (data: Record<string, any>[]) => Promise<void>;
  buttonLabel?: string;
  buttonVariant?: 'default' | 'outline' | 'secondary';
  buttonSize?: 'default' | 'sm' | 'lg' | 'icon';
}

export function ExcelImport({
  config,
  onImport,
  buttonLabel = 'Import Excel',
  buttonVariant = 'outline',
  buttonSize = 'default',
}: ExcelImportProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, any>[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      config.templateColumns.map(col => col.header),
      config.templateColumns.map(col => col.example),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `${config.title.replace(/\s+/g, '_')}_template.xlsx`);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet);

      if (jsonData.length === 0) {
        setErrors(['The file appears to be empty or has no data rows.']);
        setPreviewData([]);
        return;
      }

      // Map Excel columns to database fields
      const mappedData: Record<string, any>[] = [];
      const validationErrors: string[] = [];

      jsonData.forEach((row, index) => {
        const mappedRow: Record<string, any> = {};
        
        config.columnMappings.forEach(mapping => {
          const value = row[mapping.excelHeader];
          if (mapping.required && (value === undefined || value === null || value === '')) {
            validationErrors.push(`Row ${index + 2}: Missing required field "${mapping.excelHeader}"`);
          }
          mappedRow[mapping.dbField] = mapping.transform ? mapping.transform(value) : value;
        });

        // Custom row validation
        if (config.validateRow) {
          const rowError = config.validateRow(mappedRow);
          if (rowError) {
            validationErrors.push(`Row ${index + 2}: ${rowError}`);
          }
        }

        mappedData.push(mappedRow);
      });

      setPreviewData(mappedData);
      setErrors(validationErrors);
      setImportSuccess(false);
    } catch (error) {
      setErrors(['Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.']);
      setPreviewData([]);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImport = async () => {
    if (errors.length > 0 || previewData.length === 0) return;

    setIsImporting(true);
    try {
      await onImport(previewData);
      setImportSuccess(true);
      setPreviewData([]);
    } catch (error: any) {
      setErrors([error.message || 'Failed to import data']);
    } finally {
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    setDialogOpen(false);
    setPreviewData([]);
    setErrors([]);
    setImportSuccess(false);
  };

  return (
    <>
      <Button
        variant={buttonVariant}
        size={buttonSize}
        onClick={() => setDialogOpen(true)}
        className="gap-2"
      >
        <Upload className="h-4 w-4" />
        {buttonLabel}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              {config.title}
            </DialogTitle>
            <DialogDescription>{config.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Template Download */}
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
              <div>
                <p className="font-medium">Download Template</p>
                <p className="text-sm text-muted-foreground">
                  Use this template to ensure correct column headers
                </p>
              </div>
              <Button variant="outline" onClick={downloadTemplate} className="gap-2">
                <Download className="h-4 w-4" />
                Download Template
              </Button>
            </div>

            {/* File Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Upload Excel File</label>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="cursor-pointer"
              />
            </div>

            {/* Success Message */}
            {importSuccess && (
              <Alert className="border-success bg-success/10">
                <CheckCircle className="h-4 w-4 text-success" />
                <AlertDescription className="text-success">
                  Data imported successfully!
                </AlertDescription>
              </Alert>
            )}

            {/* Errors */}
            {errors.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-1">
                    {errors.slice(0, 5).map((error, i) => (
                      <p key={i}>{error}</p>
                    ))}
                    {errors.length > 5 && (
                      <p className="font-medium">...and {errors.length - 5} more errors</p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Data Preview */}
            {previewData.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Preview ({previewData.length} rows)
                </p>
                <ScrollArea className="h-64 border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        {config.columnMappings.slice(0, 5).map(col => (
                          <TableHead key={col.dbField}>{col.excelHeader}</TableHead>
                        ))}
                        {config.columnMappings.length > 5 && (
                          <TableHead>...</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.slice(0, 10).map((row, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                          {config.columnMappings.slice(0, 5).map(col => (
                            <TableCell key={col.dbField}>
                              {String(row[col.dbField] ?? '-')}
                            </TableCell>
                          ))}
                          {config.columnMappings.length > 5 && (
                            <TableCell>...</TableCell>
                          )}
                        </TableRow>
                      ))}
                      {previewData.length > 10 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center text-muted-foreground">
                            ...and {previewData.length - 10} more rows
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={previewData.length === 0 || errors.length > 0 || isImporting}
            >
              {isImporting ? 'Importing...' : `Import ${previewData.length} Rows`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
