import { Employee, PayrollSettings, PayrollCalculation, TaxSlab } from '@/types/payroll';

export const defaultTaxSlabs: TaxSlab[] = [
  { id: '1', minIncome: 0, maxIncome: 600000, fixedTax: 0, rate: 0, exceeding: 0 },
  { id: '2', minIncome: 600001, maxIncome: 1200000, fixedTax: 0, rate: 1, exceeding: 600000 },
  { id: '3', minIncome: 1200001, maxIncome: 2200000, fixedTax: 6000, rate: 11, exceeding: 1200000 },
  { id: '4', minIncome: 2200001, maxIncome: 3200000, fixedTax: 116000, rate: 23, exceeding: 2200000 },
  { id: '5', minIncome: 3200001, maxIncome: 4100000, fixedTax: 346000, rate: 30, exceeding: 3200000 },
  { id: '6', minIncome: 4100001, maxIncome: null, fixedTax: 616000, rate: 35, exceeding: 4100000 },
];

export const defaultPayrollSettings: PayrollSettings = {
  minimumWage: 40000,
  eobiEmployeeRate: 1,
  eobiEmployerRate: 5,
  socialSecurityRate: 6,
  socialSecurityCeiling: 40000,
  taxSlabs: defaultTaxSlabs,
  fiscalYear: '2025-26',
};

export function calculateAnnualIncomeTax(annualIncome: number, taxSlabs: TaxSlab[]): number {
  if (annualIncome <= 600000) return 0;

  const applicableSlab = taxSlabs.find(slab => {
    if (slab.maxIncome === null) {
      return annualIncome >= slab.minIncome;
    }
    return annualIncome >= slab.minIncome && annualIncome <= slab.maxIncome;
  });

  if (!applicableSlab) return 0;

  const excessAmount = annualIncome - applicableSlab.exceeding;
  const tax = applicableSlab.fixedTax + (excessAmount * applicableSlab.rate / 100);
  
  return Math.round(tax);
}

export function calculateMonthlyIncomeTax(monthlyIncome: number, taxSlabs: TaxSlab[]): number {
  const annualIncome = monthlyIncome * 12;
  const annualTax = calculateAnnualIncomeTax(annualIncome, taxSlabs);
  return Math.round(annualTax / 12);
}

export function calculateGrossSalary(employee: Employee): number {
  const { salaryStructure } = employee;
  return (
    salaryStructure.basicSalary +
    salaryStructure.houseRentAllowance +
    salaryStructure.medicalAllowance +
    salaryStructure.conveyanceAllowance +
    salaryStructure.specialAllowance +
    salaryStructure.overtime +
    salaryStructure.bonus +
    salaryStructure.arrears
  );
}

export function calculatePayroll(
  employee: Employee,
  settings: PayrollSettings,
  month: string,
  year: number
): PayrollCalculation {
  const { salaryStructure } = employee;
  
  // Calculate Gross Salary
  const grossSalary = calculateGrossSalary(employee);
  
  // Calculate Income Tax (monthly)
  const incomeTax = calculateMonthlyIncomeTax(grossSalary, settings.taxSlabs);
  
  // EOBI - Based on minimum wage
  const eobiEmployee = Math.round(settings.minimumWage * settings.eobiEmployeeRate / 100);
  const eobiEmployer = Math.round(settings.minimumWage * settings.eobiEmployerRate / 100);
  
  // Social Security (Employer only, capped at ceiling)
  const socialSecurityBase = Math.min(grossSalary, settings.socialSecurityCeiling);
  const socialSecurity = Math.round(socialSecurityBase * settings.socialSecurityRate / 100);
  
  // Provident Fund (Optional)
  let providentFundEmployee = 0;
  let providentFundEmployer = 0;
  if (employee.providentFundEnabled) {
    providentFundEmployee = Math.round(salaryStructure.basicSalary * employee.providentFundPercentage / 100);
    providentFundEmployer = providentFundEmployee; // Matching contribution
  }
  
  // Total Deductions
  const totalDeductions = incomeTax + eobiEmployee + providentFundEmployee;
  
  // Total Employer Contributions
  const totalEmployerContributions = eobiEmployer + socialSecurity + providentFundEmployer;
  
  // Net Salary
  const netSalary = grossSalary - totalDeductions;
  
  return {
    employeeId: employee.id,
    month,
    year,
    basicSalary: salaryStructure.basicSalary,
    houseRentAllowance: salaryStructure.houseRentAllowance,
    medicalAllowance: salaryStructure.medicalAllowance,
    conveyanceAllowance: salaryStructure.conveyanceAllowance,
    specialAllowance: salaryStructure.specialAllowance,
    overtime: salaryStructure.overtime,
    bonus: salaryStructure.bonus,
    arrears: salaryStructure.arrears,
    grossSalary,
    incomeTax,
    eobiEmployee,
    providentFundEmployee,
    totalDeductions,
    eobiEmployer,
    socialSecurity,
    providentFundEmployer,
    totalEmployerContributions,
    netSalary,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-PK').format(amount);
}
