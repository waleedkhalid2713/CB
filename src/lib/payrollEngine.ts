import { 
  Employee, 
  PayrollSettings, 
  TaxSlab, 
  EobiSettings, 
  CustomColumnValue, 
  SecurityInstallment,
  PayrollEntry 
} from '@/types/database';
import { InstallmentPlan } from '@/hooks/useInstallments';

// Calculate age from date of birth
export function calculateAge(dateOfBirth: string | null): number {
  if (!dateOfBirth) return 0;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// Get days in a month
export function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

// Calculate annual income tax
export function calculateAnnualIncomeTax(annualIncome: number, taxSlabs: TaxSlab[]): number {
  if (annualIncome <= 0 || taxSlabs.length === 0) return 0;
  
  const sortedSlabs = [...taxSlabs].sort((a, b) => a.min_income - b.min_income);
  
  const applicableSlab = sortedSlabs.find(slab => {
    if (slab.max_income === null) {
      return annualIncome >= slab.min_income;
    }
    return annualIncome >= slab.min_income && annualIncome <= slab.max_income;
  });
  
  if (!applicableSlab) return 0;
  
  const excessAmount = annualIncome - applicableSlab.exceeding;
  const tax = applicableSlab.fixed_tax + (excessAmount * applicableSlab.rate / 100);
  
  return Math.max(0, Math.round(tax));
}

// Calculate monthly income tax with rebate
export function calculateMonthlyTax(
  monthlyGross: number, 
  taxSlabs: TaxSlab[],
  rebateStatus: boolean,
  rebatePercentage: number,
  advanceTaxPaid: number
): { 
  taxBeforeRebate: number; 
  rebateAmount: number; 
  advanceTaxAdjustment: number;
  finalTax: number;
} {
  const annualIncome = monthlyGross * 12;
  const annualTax = calculateAnnualIncomeTax(annualIncome, taxSlabs);
  const monthlyTaxBeforeRebate = Math.round(annualTax / 12);
  
  // Apply rebate if eligible
  let rebateAmount = 0;
  if (rebateStatus && rebatePercentage > 0) {
    rebateAmount = Math.round(monthlyTaxBeforeRebate * rebatePercentage / 100);
  }
  
  const taxAfterRebate = monthlyTaxBeforeRebate - rebateAmount;
  
  // Apply advance tax adjustment (monthly portion)
  const monthlyAdvanceTax = Math.round(advanceTaxPaid / 12);
  const advanceTaxAdjustment = Math.min(monthlyAdvanceTax, taxAfterRebate);
  
  const finalTax = Math.max(0, taxAfterRebate - advanceTaxAdjustment);
  
  return {
    taxBeforeRebate: monthlyTaxBeforeRebate,
    rebateAmount,
    advanceTaxAdjustment,
    finalTax,
  };
}

// Check if employee should have EOBI deduction based on age
export function shouldDeductEobi(
  employee: Employee, 
  eobiSettings: EobiSettings | null
): { shouldDeduct: boolean; reason?: string } {
  if (!eobiSettings || !eobiSettings.is_active) {
    return { shouldDeduct: false, reason: 'EOBI Exempt: EOBI settings inactive' };
  }
  
  const age = calculateAge(employee.date_of_birth);
  
  // If no DOB, we cannot determine age - assume eligible but log
  if (age === 0 && !employee.date_of_birth) {
    return { shouldDeduct: true };
  }
  
  const retirementAge = employee.gender === 'Male' 
    ? eobiSettings.retirement_age_male 
    : eobiSettings.retirement_age_female;
  
  if (age >= retirementAge) {
    return { 
      shouldDeduct: false, 
      reason: `EOBI Exempt: Over Age (${age} years, retirement age: ${retirementAge})` 
    };
  }
  
  return { shouldDeduct: true };
}

// Calculate security installment with negative salary protection and skip check
export function calculateSecurityInstallment(
  installment: SecurityInstallment | null,
  grossSalary: number,
  otherDeductions: number,
  month: number,
  year: number,
  skipLog: SkipLogEntryForPayroll[] = []
): {
  deduction: number;
  skipped: boolean;
  reason?: string;
} {
  if (!installment || !installment.is_active) {
    return { deduction: 0, skipped: false };
  }
  
  // Check if all installments are paid (including skipped months extension)
  const totalInstallments = (installment.installment_count || 0) + (installment.skipped_months || 0);
  if ((installment.installments_paid || 0) >= totalInstallments) {
    return { deduction: 0, skipped: false };
  }

  // Check if this month is manually skipped
  const isManuallySkipped = skipLog.some(
    log => log.plan_id === installment.id && log.skip_month === month && log.skip_year === year
  );

  if (isManuallySkipped) {
    return { 
      deduction: 0, 
      skipped: true,
      reason: 'Security manually skipped for this month'
    };
  }
  
  const proposedDeduction = installment.monthly_amount;
  const remainingAfterDeduction = grossSalary - otherDeductions - proposedDeduction;
  
  // Negative salary protection
  if (remainingAfterDeduction < 0) {
    return { 
      deduction: 0, 
      skipped: true,
      reason: 'Security skipped to prevent negative salary - schedule extended by 1 month'
    };
  }
  
  return { deduction: proposedDeduction, skipped: false };
}

// Skip log entry type for payroll calculation
export interface SkipLogEntryForPayroll {
  plan_id: string;
  skip_month: number;
  skip_year: number;
}

// Calculate generic installment with negative salary protection and skip check
export function calculateInstallmentDeduction(
  installment: InstallmentPlan | null,
  grossSalary: number,
  otherDeductions: number,
  planName: string,
  month: number,
  year: number,
  skipLog: SkipLogEntryForPayroll[] = []
): {
  deduction: number;
  skipped: boolean;
  reason?: string;
} {
  if (!installment || !installment.is_active) {
    return { deduction: 0, skipped: false };
  }
  
  // Check if all installments are paid
  const totalInstallments = installment.installment_count + installment.skipped_months;
  if (installment.installments_paid >= totalInstallments) {
    return { deduction: 0, skipped: false };
  }

  // Check if this month is manually skipped
  const isManuallySkipped = skipLog.some(
    log => log.plan_id === installment.id && log.skip_month === month && log.skip_year === year
  );

  if (isManuallySkipped) {
    return { 
      deduction: 0, 
      skipped: true,
      reason: `${planName} manually skipped for this month`
    };
  }
  
  const proposedDeduction = installment.monthly_amount;
  const remainingAfterDeduction = grossSalary - otherDeductions - proposedDeduction;
  
  // Negative salary protection
  if (remainingAfterDeduction < 0) {
    return { 
      deduction: 0, 
      skipped: true,
      reason: `${planName} skipped to prevent negative salary - schedule extended by 1 month`
    };
  }
  
  return { deduction: proposedDeduction, skipped: false };
}

// Create empty payroll entry
function createEmptyPayrollEntry(employeeId: string): Omit<PayrollEntry, 'id' | 'created_at' | 'payroll_run_id' | 'employee'> {
  return {
    employee_id: employeeId,
    base_salary: 0,
    worked_days: 0,
    pro_rated_salary: 0,
    house_rent_allowance: 0,
    medical_allowance: 0,
    conveyance_allowance: 0,
    special_allowance: 0,
    custom_income: 0,
    gross_salary: 0,
    income_tax: 0,
    tax_before_rebate: 0,
    rebate_amount: 0,
    advance_tax_adjustment: 0,
    eobi_employee: 0,
    eobi_employer: 0,
    pf_employee: 0,
    pf_employer: 0,
    security_installment: 0,
    custom_deductions: 0,
    total_deductions: 0,
    net_salary: 0,
    installment_skipped: false,
    remarks: null,
  };
}

// Extended payroll entry type
export interface ExtendedPayrollEntry extends Omit<PayrollEntry, 'id' | 'created_at' | 'payroll_run_id' | 'employee'> {
  pf_loan_adjustment?: number;
  advance_adjustment?: number;
  pf_loan_skipped?: boolean;
  advance_skipped?: boolean;
}

// Main payroll calculation function
export function calculatePayrollEntry(
  employee: Employee,
  settings: PayrollSettings | null,
  taxSlabs: TaxSlab[],
  eobiSettings: EobiSettings | null,
  customColumnValues: CustomColumnValue[],
  securityInstallment: SecurityInstallment | null,
  workedDays: number,
  month: number,
  year: number,
  pfLoanInstallment?: InstallmentPlan | null,
  advanceInstallment?: InstallmentPlan | null,
  skipLog?: SkipLogEntryForPayroll[]
): ExtendedPayrollEntry {
  
  const allSkipLogs = skipLog || [];
  
  // Handle missing settings
  if (!settings) {
    return {
      ...createEmptyPayrollEntry(employee.id),
      pf_loan_adjustment: 0,
      advance_adjustment: 0,
      pf_loan_skipped: false,
      advance_skipped: false,
    };
  }
  
  // Collect remarks
  const remarks: string[] = [];
  
  // Determine calculation basis
  const daysInMonth = settings.calculation_basis === 'Standard 30 Days' 
    ? 30 
    : getDaysInMonth(month, year);
  
  // Calculate pro-rated salary
  const dailyRate = employee.base_salary / daysInMonth;
  const proRatedSalary = Math.round(dailyRate * workedDays);
  
  // Calculate allowances (pro-rated)
  const proRationFactor = workedDays / daysInMonth;
  const houseRentAllowance = Math.round(employee.house_rent_allowance * proRationFactor);
  const medicalAllowance = Math.round(employee.medical_allowance * proRationFactor);
  const conveyanceAllowance = Math.round(employee.conveyance_allowance * proRationFactor);
  const specialAllowance = Math.round(employee.special_allowance * proRationFactor);
  
  // Custom income columns
  const employeeCustomValues = customColumnValues.filter(
    v => v.employee_id === employee.id
  );
  const customIncome = employeeCustomValues
    .filter(v => v.column?.column_type === 'Income')
    .reduce((sum, v) => sum + v.amount, 0);
  const customDeductions = employeeCustomValues
    .filter(v => v.column?.column_type === 'Deduction')
    .reduce((sum, v) => sum + v.amount, 0);
  
  // Gross salary
  const grossSalary = proRatedSalary + houseRentAllowance + medicalAllowance + 
    conveyanceAllowance + specialAllowance + customIncome;
  
  // Tax calculation
  const taxResult = calculateMonthlyTax(
    grossSalary,
    taxSlabs,
    employee.rebate_status,
    employee.rebate_percentage,
    employee.advance_tax_paid
  );
  
  // EOBI calculation with age validation
  let eobiEmployee = 0;
  let eobiEmployer = 0;
  const eobiResult = shouldDeductEobi(employee, eobiSettings);
  
  if (eobiResult.shouldDeduct && eobiSettings) {
    eobiEmployee = Math.round(eobiSettings.minimum_wage * eobiSettings.employee_rate / 100);
    eobiEmployer = Math.round(eobiSettings.minimum_wage * eobiSettings.employer_rate / 100);
  } else if (eobiResult.reason) {
    remarks.push(eobiResult.reason);
  }
  
  // Provident Fund calculation
  let pfEmployee = 0;
  let pfEmployer = 0;
  if (employee.pf_enabled && employee.pf_percentage > 0) {
    const pfBase = settings.pf_basis === 'Gross' ? grossSalary : proRatedSalary;
    pfEmployee = Math.round(pfBase * employee.pf_percentage / 100);
    pfEmployer = pfEmployee; // Matching contribution
  }
  
  // Pre-installment deductions
  const preInstallmentDeductions = taxResult.finalTax + eobiEmployee + pfEmployee + customDeductions;
  
  // Security installment with negative salary protection and skip check
  const installmentResult = calculateSecurityInstallment(
    securityInstallment,
    grossSalary,
    preInstallmentDeductions,
    month,
    year,
    allSkipLogs
  );
  
  if (installmentResult.reason) {
    remarks.push(installmentResult.reason);
  }
  
  // PF Loan installment with negative salary protection and skip check
  let runningDeductions = preInstallmentDeductions + installmentResult.deduction;
  const pfLoanResult = calculateInstallmentDeduction(
    pfLoanInstallment || null,
    grossSalary,
    runningDeductions,
    'PF Loan',
    month,
    year,
    allSkipLogs
  );
  
  if (pfLoanResult.reason) {
    remarks.push(pfLoanResult.reason);
  }
  
  // Advance installment with negative salary protection and skip check
  runningDeductions += pfLoanResult.deduction;
  const advanceResult = calculateInstallmentDeduction(
    advanceInstallment || null,
    grossSalary,
    runningDeductions,
    'Advance',
    month,
    year,
    allSkipLogs
  );
  
  if (advanceResult.reason) {
    remarks.push(advanceResult.reason);
  }
  
  // Total deductions
  const totalDeductions = preInstallmentDeductions + 
    installmentResult.deduction + 
    pfLoanResult.deduction + 
    advanceResult.deduction;
  
  // Net salary
  const netSalary = Math.max(0, grossSalary - totalDeductions);
  
  return {
    employee_id: employee.id,
    base_salary: employee.base_salary,
    worked_days: workedDays,
    pro_rated_salary: proRatedSalary,
    house_rent_allowance: houseRentAllowance,
    medical_allowance: medicalAllowance,
    conveyance_allowance: conveyanceAllowance,
    special_allowance: specialAllowance,
    custom_income: customIncome,
    gross_salary: grossSalary,
    income_tax: taxResult.finalTax,
    tax_before_rebate: taxResult.taxBeforeRebate,
    rebate_amount: taxResult.rebateAmount,
    advance_tax_adjustment: taxResult.advanceTaxAdjustment,
    eobi_employee: eobiEmployee,
    eobi_employer: eobiEmployer,
    pf_employee: pfEmployee,
    pf_employer: pfEmployer,
    security_installment: installmentResult.deduction,
    pf_loan_adjustment: pfLoanResult.deduction,
    advance_adjustment: advanceResult.deduction,
    custom_deductions: customDeductions,
    total_deductions: totalDeductions,
    net_salary: netSalary,
    installment_skipped: installmentResult.skipped,
    pf_loan_skipped: pfLoanResult.skipped,
    advance_skipped: advanceResult.skipped,
    remarks: remarks.length > 0 ? remarks.join('; ') : null,
  };
}

// Format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format number
export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-PK').format(amount);
}

// Month names
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Get month number from name (1-indexed)
export function getMonthNumber(monthName: string): number {
  return MONTHS.indexOf(monthName) + 1;
}

// Get month name from number (1-indexed)
export function getMonthName(monthNumber: number): string {
  return MONTHS[monthNumber - 1] || '';
}
