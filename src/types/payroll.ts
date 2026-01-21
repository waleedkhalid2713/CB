export type Province = 'Punjab' | 'Sindh' | 'KPK' | 'Balochistan' | 'Islamabad' | 'AJK' | 'Gilgit-Baltistan';

export interface Employee {
  id: string;
  name: string;
  employeeId: string;
  cnic: string;
  department: string;
  designation: string;
  dateOfJoining: string;
  province: Province;
  bankName: string;
  accountNumber: string;
  iban: string;
  email: string;
  phone: string;
  isActive: boolean;
  salaryStructure: SalaryStructure;
  providentFundEnabled: boolean;
  providentFundPercentage: number;
}

export interface SalaryStructure {
  basicSalary: number;
  houseRentAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  overtime: number;
  bonus: number;
  arrears: number;
}

export interface TaxSlab {
  id: string;
  minIncome: number;
  maxIncome: number | null;
  fixedTax: number;
  rate: number;
  exceeding: number;
}

export interface PayrollSettings {
  minimumWage: number;
  eobiEmployeeRate: number;
  eobiEmployerRate: number;
  socialSecurityRate: number;
  socialSecurityCeiling: number;
  taxSlabs: TaxSlab[];
  fiscalYear: string;
}

export interface PayrollCalculation {
  employeeId: string;
  month: string;
  year: number;
  
  // Earnings
  basicSalary: number;
  houseRentAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  overtime: number;
  bonus: number;
  arrears: number;
  grossSalary: number;
  
  // Deductions
  incomeTax: number;
  eobiEmployee: number;
  providentFundEmployee: number;
  totalDeductions: number;
  
  // Employer Contributions
  eobiEmployer: number;
  socialSecurity: number;
  providentFundEmployer: number;
  totalEmployerContributions: number;
  
  // Net
  netSalary: number;
}

export interface PayrollSummary {
  month: string;
  year: number;
  totalEmployees: number;
  totalGrossSalary: number;
  totalIncomeTax: number;
  totalEobiEmployee: number;
  totalEobiEmployer: number;
  totalSocialSecurity: number;
  totalProvidentFund: number;
  totalNetSalary: number;
  totalPayrollCost: number;
}
