import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatCurrency } from '@/lib/payrollEngine';
import { Employee } from '@/types/database';
import { Loader2, FileText, Wallet, CheckCircle } from 'lucide-react';
import { ApprovalFooter } from '@/components/approval/ApprovalFooter';

interface SecurityRefundItem {
  month: number;
  year: number;
  amount: number;
}

interface AdditionalItem {
  id: string;
  explanation: string;
  amount: number;
}

interface SettlementFormData {
  selectedMonth: number;
  selectedYear: number;
  currentSalary: number;
  workedDays: number;
  daysInMonth: number;
  monthSalary: number;
  houseRentAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  proRatedAllowances: number;
  securityRefunds: SecurityRefundItem[];
  securityRefundTotal: number;
  additionalIncomes: AdditionalItem[];
  additionalDeductions: AdditionalItem[];
  eobiDeduction: number;
  taxDeduction: number;
  insuranceDeduction: number;
  grossAdditions: number;
  grossDeductions: number;
  netPayable: number;
}

interface PFFormData {
  employeeShare: number;
  employerShare: number;
  employeeShareDeduction: number;
  employerShareDeduction: number;
  pfLoanDeduction: number;
  otherPFDeductions: number;
  netPFPayable: number;
}

interface ApproverInfo {
  id: string;
  approver_type: string;
  employee?: {
    id: string;
    employee_id: string;
    name: string;
    designation: string | null;
    branch?: { name: string } | null;
  };
  is_signed?: boolean;
  signed_at?: string | null;
}

interface SettlementSummaryPageProps {
  employee: Employee;
  settlementData: SettlementFormData;
  pfData: PFFormData;
  confirmationText: string;
  onSubmit: () => void;
  isProcessing: boolean;
  preparedBy: ApproverInfo[];
  checkedBy: ApproverInfo[];
  approvedBy: ApproverInfo[];
}

export function SettlementSummaryPage({
  employee,
  settlementData,
  pfData,
  confirmationText,
  onSubmit,
  isProcessing,
  preparedBy,
  checkedBy,
  approvedBy,
}: SettlementSummaryPageProps) {
  return (
    <div className="space-y-6">
      {/* Confirmation Header */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <p className="text-sm italic text-muted-foreground leading-relaxed">
            "{confirmationText}"
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Final Settlement Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Final Settlement Summary
            </CardTitle>
            <CardDescription>
              Summary of salary, allowances, and deductions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">Particulars</TableHead>
                    <TableHead className="text-right font-semibold">Amount (PKR)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Pro-rated Salary</TableCell>
                    <TableCell className="text-right">{formatCurrency(settlementData.monthSalary)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Pro-rated Allowances</TableCell>
                    <TableCell className="text-right">{formatCurrency(settlementData.proRatedAllowances)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Security Refund</TableCell>
                    <TableCell className="text-right">{formatCurrency(settlementData.securityRefundTotal)}</TableCell>
                  </TableRow>
                  {settlementData.additionalIncomes.map((item, idx) => (
                    <TableRow key={`income-${idx}`}>
                      <TableCell className="text-success">{item.explanation || 'Additional Income'}</TableCell>
                      <TableCell className="text-right text-success">{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-success/10 font-medium">
                    <TableCell>Gross Additions</TableCell>
                    <TableCell className="text-right text-success">{formatCurrency(settlementData.grossAdditions)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>EOBI Deduction</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(settlementData.eobiDeduction)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Income Tax</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(settlementData.taxDeduction)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Insurance</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(settlementData.insuranceDeduction)}</TableCell>
                  </TableRow>
                  {settlementData.additionalDeductions.map((item, idx) => (
                    <TableRow key={`deduction-${idx}`}>
                      <TableCell className="text-destructive">{item.explanation || 'Other Deduction'}</TableCell>
                      <TableCell className="text-right text-destructive">-{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-destructive/10 font-medium">
                    <TableCell>Gross Deductions</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(settlementData.grossDeductions)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            
            <div className="flex items-center justify-between p-4 rounded-lg bg-primary/10 border border-primary/20">
              <span className="font-semibold text-lg">Net Payable (Settlement)</span>
              <span className="text-2xl font-bold text-primary">{formatCurrency(settlementData.netPayable)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Provident Fund Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-accent" />
              Provident Fund Summary
            </CardTitle>
            <CardDescription>
              Summary of PF contributions and deductions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">Particulars</TableHead>
                    <TableHead className="text-right font-semibold">Amount (PKR)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>Employee Share (Total)</TableCell>
                    <TableCell className="text-right">{formatCurrency(pfData.employeeShare)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Employer Share (Total)</TableCell>
                    <TableCell className="text-right">{formatCurrency(pfData.employerShare)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-success/10 font-medium">
                    <TableCell>Total PF Balance</TableCell>
                    <TableCell className="text-right text-success">{formatCurrency(pfData.employeeShare + pfData.employerShare)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Employee Share Deduction</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(pfData.employeeShareDeduction)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Employer Share Deduction</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(pfData.employerShareDeduction)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>PF Loan Deduction</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(pfData.pfLoanDeduction)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Other PF Deductions</TableCell>
                    <TableCell className="text-right text-destructive">-{formatCurrency(pfData.otherPFDeductions)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-destructive/10 font-medium">
                    <TableCell>Total PF Deductions</TableCell>
                    <TableCell className="text-right text-destructive">
                      -{formatCurrency(
                        pfData.employeeShareDeduction + 
                        pfData.employerShareDeduction + 
                        pfData.pfLoanDeduction + 
                        pfData.otherPFDeductions
                      )}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            
            <div className="flex items-center justify-between p-4 rounded-lg bg-accent/10 border border-accent/20">
              <span className="font-semibold text-lg">Net Payable (Provident Fund)</span>
              <span className="text-2xl font-bold text-accent">{formatCurrency(pfData.netPFPayable)}</span>
            </div>

            {/* Total Combined */}
            <div className="mt-8 p-6 rounded-lg bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30">
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground uppercase tracking-wide">Grand Total Payable</p>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(settlementData.netPayable + pfData.netPFPayable)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Settlement: {formatCurrency(settlementData.netPayable)} + Provident Fund: {formatCurrency(pfData.netPFPayable)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Approval Footer */}
      <ApprovalFooter
        preparedBy={preparedBy}
        checkedBy={checkedBy}
        approvedBy={approvedBy}
        showSignatures={false}
      />

      {/* Submit Button */}
      <div className="flex justify-end gap-4">
        <Button 
          size="lg" 
          className="gap-2"
          onClick={onSubmit}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              Process Settlement & Provident Fund
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
