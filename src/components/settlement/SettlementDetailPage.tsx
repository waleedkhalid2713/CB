import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency, getMonthName } from '@/lib/payrollEngine';
import { Employee, CalculationBasis } from '@/types/database';
import { Loader2, FileText, Wallet, Calendar, Plus, Trash2 } from 'lucide-react';
import { ApprovalFooter } from '@/components/approval/ApprovalFooter';

interface SecurityRefundItem {
  month: number;
  year: number;
  amount: number;
}

interface AllowanceConfig {
  houseRent: boolean;
  medical: boolean;
  conveyance: boolean;
  special: boolean;
}

interface SettlementMonth {
  month: number;
  year: number;
  workedDays: number;
  daysInMonth: number;
  isLoading: boolean;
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

interface SettlementDetailPageProps {
  employee: Employee;
  settlementData: SettlementFormData;
  setSettlementData: React.Dispatch<React.SetStateAction<SettlementFormData>>;
  pfData: PFFormData;
  setPFData: React.Dispatch<React.SetStateAction<PFFormData>>;
  allowanceConfig: AllowanceConfig;
  setAllowanceConfig: React.Dispatch<React.SetStateAction<AllowanceConfig>>;
  settlementMonths: SettlementMonth[];
  setSettlementMonths: React.Dispatch<React.SetStateAction<SettlementMonth[]>>;
  lastPayrollMonth: { month: number; year: number } | null;
  isLoadingLastPayroll: boolean;
  calculationBasis: CalculationBasis;
  getMonthNameLocal: (month: number) => string;
  handleAddMonth: () => void;
  handleRemoveMonth: (index: number) => void;
  handleUpdateWorkedDays: (index: number, days: number) => void;
  preparedBy: ApproverInfo[];
  checkedBy: ApproverInfo[];
  approvedBy: ApproverInfo[];
}

export function SettlementDetailPage({
  employee,
  settlementData,
  setSettlementData,
  pfData,
  setPFData,
  allowanceConfig,
  setAllowanceConfig,
  settlementMonths,
  setSettlementMonths,
  lastPayrollMonth,
  isLoadingLastPayroll,
  calculationBasis,
  getMonthNameLocal,
  handleAddMonth,
  handleRemoveMonth,
  handleUpdateWorkedDays,
  preparedBy,
  checkedBy,
  approvedBy,
}: SettlementDetailPageProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Section A: Final Settlement Form - Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Section A: Final Settlement Details
            </CardTitle>
            <CardDescription>
              Enter salary, allowances, and deduction details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Settlement Period */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Settlement Period
                </h4>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleAddMonth}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Month
                </Button>
              </div>

              {/* Last Payroll Info */}
              {lastPayrollMonth && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border">
                  <p className="text-xs text-muted-foreground">
                    Last Salary Processed: <span className="font-medium text-foreground">{getMonthName(lastPayrollMonth.month)} {lastPayrollMonth.year}</span>
                  </p>
                </div>
              )}
              
              {isLoadingLastPayroll ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">Loading payroll history...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {settlementMonths.map((sm, index) => (
                    <div key={`${sm.month}-${sm.year}`} className="p-4 rounded-lg border border-border bg-card">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-medium text-sm">
                          {getMonthName(sm.month)} {sm.year}
                        </span>
                        {settlementMonths.length > 1 && (
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleRemoveMonth(index)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Working Days (Attendance)</Label>
                          <Input 
                            type="number" 
                            value={sm.workedDays}
                            className="h-9"
                            onChange={(e) => handleUpdateWorkedDays(index, Number(e.target.value))}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Days in Month</Label>
                          <div className="h-9 flex items-center px-3 rounded-md bg-muted text-sm">
                            {sm.daysInMonth} days
                          </div>
                        </div>
                      </div>
                      {sm.isLoading && (
                        <div className="flex items-center mt-2 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          Fetching attendance...
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Total Summary */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10">
                <span className="text-sm font-medium">Total Working Days</span>
                <span className="font-bold">{settlementData.workedDays} days</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Calculation basis: {calculationBasis} (Total: {settlementData.daysInMonth} days across {settlementMonths.length} month{settlementMonths.length > 1 ? 's' : ''})
              </p>
            </div>

            <Separator />

            {/* Salary Calculation */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Salary Calculation</h4>
              
              <div className="space-y-2">
                <Label>Monthly Base Salary (PKR)</Label>
                <Input 
                  type="number" 
                  value={settlementData.currentSalary}
                  onChange={(e) => setSettlementData(prev => ({ ...prev, currentSalary: Number(e.target.value) }))}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm">Pro-rated Salary</span>
                <span className="font-semibold">{formatCurrency(settlementData.monthSalary)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Formula: (Monthly Salary × {settlementMonths.length}) / {settlementData.daysInMonth} total days × {settlementData.workedDays} worked days
              </p>
            </div>

            <Separator />

            {/* Allowances Selection */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Select Allowances for Settlement</h4>
              <p className="text-xs text-muted-foreground">Choose which allowances to include in the final settlement</p>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                  <Checkbox 
                    id="houseRent" 
                    checked={allowanceConfig.houseRent}
                    onCheckedChange={(checked) => setAllowanceConfig(prev => ({ ...prev, houseRent: !!checked }))}
                  />
                  <div className="flex-1">
                    <Label htmlFor="houseRent" className="cursor-pointer text-sm">House Rent</Label>
                    <p className="text-xs text-muted-foreground">{formatCurrency(settlementData.houseRentAllowance)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                  <Checkbox 
                    id="medical" 
                    checked={allowanceConfig.medical}
                    onCheckedChange={(checked) => setAllowanceConfig(prev => ({ ...prev, medical: !!checked }))}
                  />
                  <div className="flex-1">
                    <Label htmlFor="medical" className="cursor-pointer text-sm">Medical</Label>
                    <p className="text-xs text-muted-foreground">{formatCurrency(settlementData.medicalAllowance)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                  <Checkbox 
                    id="conveyance" 
                    checked={allowanceConfig.conveyance}
                    onCheckedChange={(checked) => setAllowanceConfig(prev => ({ ...prev, conveyance: !!checked }))}
                  />
                  <div className="flex-1">
                    <Label htmlFor="conveyance" className="cursor-pointer text-sm">Conveyance</Label>
                    <p className="text-xs text-muted-foreground">{formatCurrency(settlementData.conveyanceAllowance)}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                  <Checkbox 
                    id="special" 
                    checked={allowanceConfig.special}
                    onCheckedChange={(checked) => setAllowanceConfig(prev => ({ ...prev, special: !!checked }))}
                  />
                  <div className="flex-1">
                    <Label htmlFor="special" className="cursor-pointer text-sm">Special</Label>
                    <p className="text-xs text-muted-foreground">{formatCurrency(settlementData.specialAllowance)}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                <span className="text-sm">Pro-rated Allowances</span>
                <span className="font-semibold">{formatCurrency(settlementData.proRatedAllowances)}</span>
              </div>
            </div>

            <Separator />

            {/* Security Refund */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Staff Security Refund</h4>
              
              {settlementData.securityRefunds.length > 0 ? (
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {settlementData.securityRefunds.map((refund, idx) => (
                    <div key={idx} className="flex justify-between text-sm py-1 border-b border-border/50">
                      <span>{getMonthNameLocal(refund.month)} {refund.year}</span>
                      <span>{formatCurrency(refund.amount)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No security deposits found</p>
              )}

              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/10">
                <span className="text-sm font-medium">Total Security Refund</span>
                <span className="font-bold text-accent">{formatCurrency(settlementData.securityRefundTotal)}</span>
              </div>
            </div>

            <Separator />

            {/* Additional Income Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase">Additional Income</h4>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    const newItem = {
                      id: crypto.randomUUID(),
                      explanation: '',
                      amount: 0
                    };
                    setSettlementData(prev => ({
                      ...prev,
                      additionalIncomes: [...prev.additionalIncomes, newItem]
                    }));
                  }}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Income
                </Button>
              </div>

              {settlementData.additionalIncomes.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-lg">
                  No additional income added. Click "Add Income" to add.
                </p>
              ) : (
                <div className="space-y-3">
                  {settlementData.additionalIncomes.map((item, index) => (
                    <div key={item.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 space-y-2">
                          <Label className="text-xs">Explanation (Required)</Label>
                          <Input 
                            placeholder="Enter explanation for this income..."
                            value={item.explanation}
                            onChange={(e) => {
                              setSettlementData(prev => ({
                                ...prev,
                                additionalIncomes: prev.additionalIncomes.map((i, idx) => 
                                  idx === index ? { ...i, explanation: e.target.value } : i
                                )
                              }));
                            }}
                          />
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            setSettlementData(prev => ({
                              ...prev,
                              additionalIncomes: prev.additionalIncomes.filter((_, idx) => idx !== index)
                            }));
                          }}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive mt-5"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Amount (PKR)</Label>
                        <Input 
                          type="number" 
                          placeholder="0"
                          value={item.amount || ''}
                          onChange={(e) => {
                            setSettlementData(prev => ({
                              ...prev,
                              additionalIncomes: prev.additionalIncomes.map((i, idx) => 
                                idx === index ? { ...i, amount: Number(e.target.value) } : i
                              )
                            }));
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {settlementData.additionalIncomes.length > 0 && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-success/10">
                  <span className="text-sm font-medium">Total Additional Income</span>
                  <span className="font-bold text-success">
                    {formatCurrency(settlementData.additionalIncomes.reduce((sum, item) => sum + item.amount, 0))}
                  </span>
                </div>
              )}
            </div>

            <Separator />

            {/* Standard Deductions */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Standard Deductions</h4>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>EOBI</Label>
                  <Input 
                    type="number" 
                    value={settlementData.eobiDeduction}
                    onChange={(e) => setSettlementData(prev => ({ ...prev, eobiDeduction: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Income Tax</Label>
                  <Input 
                    type="number" 
                    value={settlementData.taxDeduction}
                    onChange={(e) => setSettlementData(prev => ({ ...prev, taxDeduction: Number(e.target.value) }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Insurance</Label>
                  <Input 
                    type="number" 
                    value={settlementData.insuranceDeduction}
                    onChange={(e) => setSettlementData(prev => ({ ...prev, insuranceDeduction: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Other Deductions Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase">Other Deductions</h4>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    const newItem = {
                      id: crypto.randomUUID(),
                      explanation: '',
                      amount: 0
                    };
                    setSettlementData(prev => ({
                      ...prev,
                      additionalDeductions: [...prev.additionalDeductions, newItem]
                    }));
                  }}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Deduction
                </Button>
              </div>

              {settlementData.additionalDeductions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-lg">
                  No other deductions added. Click "Add Deduction" to add.
                </p>
              ) : (
                <div className="space-y-3">
                  {settlementData.additionalDeductions.map((item, index) => (
                    <div key={item.id} className="p-4 rounded-lg border border-border bg-card space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 space-y-2">
                          <Label className="text-xs">Explanation (Required)</Label>
                          <Input 
                            placeholder="Enter explanation for this deduction..."
                            value={item.explanation}
                            onChange={(e) => {
                              setSettlementData(prev => ({
                                ...prev,
                                additionalDeductions: prev.additionalDeductions.map((i, idx) => 
                                  idx === index ? { ...i, explanation: e.target.value } : i
                                )
                              }));
                            }}
                          />
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            setSettlementData(prev => ({
                              ...prev,
                              additionalDeductions: prev.additionalDeductions.filter((_, idx) => idx !== index)
                            }));
                          }}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive mt-5"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Amount (PKR)</Label>
                        <Input 
                          type="number" 
                          placeholder="0"
                          value={item.amount || ''}
                          onChange={(e) => {
                            setSettlementData(prev => ({
                              ...prev,
                              additionalDeductions: prev.additionalDeductions.map((i, idx) => 
                                idx === index ? { ...i, amount: Number(e.target.value) } : i
                              )
                            }));
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {settlementData.additionalDeductions.length > 0 && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/10">
                  <span className="text-sm font-medium">Total Other Deductions</span>
                  <span className="font-bold text-destructive">
                    -{formatCurrency(settlementData.additionalDeductions.reduce((sum, item) => sum + item.amount, 0))}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section B: Provident Fund Form - Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-accent" />
              Section B: Provident Fund Details
            </CardTitle>
            <CardDescription>
              Enter Provident Fund contributions and deductions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Provident Fund Input Section */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Provident Fund Contributions</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee Share (Total)</Label>
                  <Input 
                    type="number" 
                    value={pfData.employeeShare}
                    onChange={(e) => setPFData(prev => ({ ...prev, employeeShare: Number(e.target.value) }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Employer Share (Total)</Label>
                  <Input 
                    type="number" 
                    value={pfData.employerShare}
                    onChange={(e) => setPFData(prev => ({ ...prev, employerShare: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Provident Fund Deductions Input */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase">Provident Fund Deductions</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee Share Deduction</Label>
                  <Input 
                    type="number" 
                    value={pfData.employeeShareDeduction}
                    onChange={(e) => setPFData(prev => ({ ...prev, employeeShareDeduction: Number(e.target.value) }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Employer Share Deduction</Label>
                  <Input 
                    type="number" 
                    value={pfData.employerShareDeduction}
                    onChange={(e) => setPFData(prev => ({ ...prev, employerShareDeduction: Number(e.target.value) }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>PF Loan Deduction</Label>
                  <Input 
                    type="number" 
                    value={pfData.pfLoanDeduction}
                    onChange={(e) => setPFData(prev => ({ ...prev, pfLoanDeduction: Number(e.target.value) }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Other PF Deductions</Label>
                  <Input 
                    type="number" 
                    value={pfData.otherPFDeductions}
                    onChange={(e) => setPFData(prev => ({ ...prev, otherPFDeductions: Number(e.target.value) }))}
                  />
                </div>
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
    </div>
  );
}
