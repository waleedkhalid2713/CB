// Database types that match the Supabase schema

export type GenderType = 'Male' | 'Female' | 'Other';
export type EmploymentStatus = 'Active' | 'Resigned' | 'Terminated' | 'Contract Expired' | 'Other';
export type ColumnType = 'Income' | 'Deduction';
export type CalculationBasis = 'Standard 30 Days' | 'Actual Days in Month';
export type PfBasis = 'Gross' | 'Monthly Base';
export type AppRole = 'admin' | 'manager' | 'user';
export type ApproverType = 'prepared_by' | 'checked_by' | 'approved_by';

export interface Branch {
  id: string;
  name: string;
  code: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SalaryCategory {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  employee_id: string;
  name: string;
  cnic: string;
  date_of_birth: string | null;
  gender: GenderType;
  email: string | null;
  phone: string | null;
  branch_id: string | null;
  category_id: string | null;
  designation: string | null;
  date_of_joining: string;
  employment_status: EmploymentStatus;
  inactive_reason: string | null;
  inactive_reason_details: string | null;
  bank_name: string | null;
  account_number: string | null;
  iban: string | null;
  base_salary: number;
  house_rent_allowance: number;
  medical_allowance: number;
  conveyance_allowance: number;
  special_allowance: number;
  rebate_status: boolean;
  rebate_percentage: number;
  advance_tax_paid: number;
  pf_enabled: boolean;
  pf_percentage: number;
  created_at: string;
  updated_at: string;
  // Joined data
  branch?: Branch;
  category?: SalaryCategory;
}

export interface EobiSettings {
  id: string;
  branch_id: string | null;
  employee_rate: number;
  employer_rate: number;
  minimum_wage: number;
  retirement_age_male: number;
  retirement_age_female: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  branch?: Branch;
}

export interface TaxSlab {
  id: string;
  min_income: number;
  max_income: number | null;
  fixed_tax: number;
  rate: number;
  exceeding: number;
  fiscal_year: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface PayrollSettings {
  id: string;
  calculation_basis: CalculationBasis;
  pf_basis: PfBasis;
  fiscal_year: string;
  social_security_rate: number;
  social_security_ceiling: number;
  created_at: string;
  updated_at: string;
}

export interface CustomColumn {
  id: string;
  name: string;
  column_type: ColumnType;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CustomColumnValue {
  id: string;
  employee_id: string;
  column_id: string;
  amount: number;
  month: number;
  year: number;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  column?: CustomColumn;
}

export interface SecurityInstallment {
  id: string;
  employee_id: string;
  total_amount: number;
  installment_count: number;
  installments_paid: number;
  monthly_amount: number;
  start_month: number;
  start_year: number;
  is_active: boolean;
  skipped_months: number;
  reason?: string | null;
  created_at?: string;
  updated_at?: string;
  // Joined fields from SQL query
  employee_name?: string;
  employee_code?: string;
}

export interface PayrollRun {
  id: string;
  month: number;
  year: number;
  status: string;
  processed_at: string | null;
  processed_by: string | null;
  total_gross: number;
  total_deductions: number;
  total_net: number;
  total_employees: number;
  is_locked: boolean;
  created_at: string;
}

export interface PayrollEntry {
  id: string;
  payroll_run_id: string;
  employee_id: string;
  base_salary: number;
  worked_days: number;
  pro_rated_salary: number;
  house_rent_allowance: number;
  medical_allowance: number;
  conveyance_allowance: number;
  special_allowance: number;
  custom_income: number;
  gross_salary: number;
  income_tax: number;
  tax_before_rebate: number;
  rebate_amount: number;
  advance_tax_adjustment: number;
  eobi_employee: number;
  eobi_employer: number;
  pf_employee: number;
  pf_employer: number;
  security_installment: number;
  custom_deductions: number;
  total_deductions: number;
  net_salary: number;
  installment_skipped: boolean;
  remarks: string | null;
  created_at: string;
  employee?: Employee;
}

export interface RemarksLog {
  id: string;
  employee_id: string;
  action_type: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  remarks: string;
  month: number | null;
  year: number | null;
  created_by: string | null;
  created_at: string;
}

export interface FinalSettlement {
  id: string;
  employee_id: string;
  status: string;
  settlement_date: string | null;
  reason: string | null;
  final_amount: number | null;
  processed_at: string | null;
  remarks: string | null;
  created_at: string;
  // Extended fields
  settlement_processed: boolean;
  pf_processed: boolean;
  pf_employee_total: number;
  pf_employer_total: number;
  pf_loan_deduction: number;
  pf_other_deductions: number;
  security_refund_total: number;
  worked_days_final: number;
  pro_rated_salary: number;
  pro_rated_allowances: number;
  gross_additions: number;
  gross_deductions: number;
  confirmation_text: string | null;
  employee?: Employee;
}

export interface SecurityRefundLog {
  id: string;
  final_settlement_id: string;
  employee_id: string;
  month: number;
  year: number;
  amount: number;
  created_at: string;
}

export interface Attendance {
  id: string;
  employee_id: string;
  month: number;
  year: number;
  worked_days: number;
  overtime_hours: number;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  employee?: Employee;
}

export interface AttendanceConfig {
  id: string;
  cut_off_date: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// New types for authentication and approval workflow
export interface Profile {
  id: string;
  user_id: string;
  employee_id: string | null;
  display_name: string | null;
  created_at: string;
  updated_at: string;
  employee?: Employee;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface DocumentApprover {
  id: string;
  document_type: string;
  approver_type: ApproverType;
  employee_id: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  employee?: Employee;
}

export interface DocumentSignature {
  id: string;
  document_type: string;
  document_id: string;
  approver_type: ApproverType;
  employee_id: string | null;
  signed_at: string | null;
  is_signed: boolean;
  created_at: string;
  employee?: Employee;
}
