
-- Create enum types
CREATE TYPE public.gender_type AS ENUM ('Male', 'Female', 'Other');
CREATE TYPE public.employment_status AS ENUM ('Active', 'Resigned', 'Terminated', 'Contract Expired');
CREATE TYPE public.column_type AS ENUM ('Income', 'Deduction');
CREATE TYPE public.calculation_basis AS ENUM ('Standard 30 Days', 'Actual Days in Month');
CREATE TYPE public.pf_basis AS ENUM ('Gross', 'Monthly Base');

-- Branches table
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Salary Categories table
CREATE TABLE public.salary_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enhanced Employees table
CREATE TABLE public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  cnic TEXT NOT NULL,
  date_of_birth DATE,
  gender gender_type DEFAULT 'Male',
  email TEXT,
  phone TEXT,
  branch_id UUID REFERENCES public.branches(id),
  category_id UUID REFERENCES public.salary_categories(id),
  designation TEXT,
  date_of_joining DATE NOT NULL,
  employment_status employment_status DEFAULT 'Active',
  bank_name TEXT,
  account_number TEXT,
  iban TEXT,
  
  -- Salary structure
  base_salary DECIMAL(12,2) DEFAULT 0,
  house_rent_allowance DECIMAL(12,2) DEFAULT 0,
  medical_allowance DECIMAL(12,2) DEFAULT 0,
  conveyance_allowance DECIMAL(12,2) DEFAULT 0,
  special_allowance DECIMAL(12,2) DEFAULT 0,
  
  -- Tax & Rebate
  rebate_status BOOLEAN DEFAULT false,
  rebate_percentage DECIMAL(5,2) DEFAULT 25,
  advance_tax_paid DECIMAL(12,2) DEFAULT 0,
  
  -- Provident Fund
  pf_enabled BOOLEAN DEFAULT false,
  pf_percentage DECIMAL(5,2) DEFAULT 8.33,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- EOBI Settings (Branch-wise)
CREATE TABLE public.eobi_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES public.branches(id),
  employee_rate DECIMAL(5,2) DEFAULT 1,
  employer_rate DECIMAL(5,2) DEFAULT 5,
  minimum_wage DECIMAL(12,2) DEFAULT 40000,
  retirement_age_male INTEGER DEFAULT 60,
  retirement_age_female INTEGER DEFAULT 55,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(branch_id)
);

-- Tax Slabs table
CREATE TABLE public.tax_slabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  min_income DECIMAL(14,2) NOT NULL,
  max_income DECIMAL(14,2),
  fixed_tax DECIMAL(12,2) DEFAULT 0,
  rate DECIMAL(5,2) DEFAULT 0,
  exceeding DECIMAL(14,2) DEFAULT 0,
  fiscal_year TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- System Settings
CREATE TABLE public.payroll_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calculation_basis calculation_basis DEFAULT 'Standard 30 Days',
  pf_basis pf_basis DEFAULT 'Gross',
  fiscal_year TEXT DEFAULT '2025-26',
  social_security_rate DECIMAL(5,2) DEFAULT 6,
  social_security_ceiling DECIMAL(12,2) DEFAULT 25000,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Custom Columns for Income/Deductions
CREATE TABLE public.custom_columns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  column_type column_type NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Custom Column Values per Employee per Month
CREATE TABLE public.custom_column_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  column_id UUID REFERENCES public.custom_columns(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) DEFAULT 0,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(employee_id, column_id, month, year)
);

-- Security Installments
CREATE TABLE public.security_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  total_amount DECIMAL(12,2) NOT NULL,
  installment_count INTEGER DEFAULT 6,
  installments_paid INTEGER DEFAULT 0,
  monthly_amount DECIMAL(12,2) NOT NULL,
  start_month INTEGER NOT NULL,
  start_year INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  skipped_months INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Payroll Runs
CREATE TABLE public.payroll_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  status TEXT DEFAULT 'Draft',
  processed_at TIMESTAMPTZ,
  processed_by TEXT,
  total_gross DECIMAL(14,2) DEFAULT 0,
  total_deductions DECIMAL(14,2) DEFAULT 0,
  total_net DECIMAL(14,2) DEFAULT 0,
  total_employees INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(month, year)
);

-- Payroll Entries (individual calculations)
CREATE TABLE public.payroll_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_run_id UUID REFERENCES public.payroll_runs(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES public.employees(id),
  
  -- Earnings
  base_salary DECIMAL(12,2) DEFAULT 0,
  worked_days INTEGER DEFAULT 0,
  pro_rated_salary DECIMAL(12,2) DEFAULT 0,
  house_rent_allowance DECIMAL(12,2) DEFAULT 0,
  medical_allowance DECIMAL(12,2) DEFAULT 0,
  conveyance_allowance DECIMAL(12,2) DEFAULT 0,
  special_allowance DECIMAL(12,2) DEFAULT 0,
  custom_income DECIMAL(12,2) DEFAULT 0,
  gross_salary DECIMAL(12,2) DEFAULT 0,
  
  -- Deductions
  income_tax DECIMAL(12,2) DEFAULT 0,
  tax_before_rebate DECIMAL(12,2) DEFAULT 0,
  rebate_amount DECIMAL(12,2) DEFAULT 0,
  advance_tax_adjustment DECIMAL(12,2) DEFAULT 0,
  eobi_employee DECIMAL(12,2) DEFAULT 0,
  eobi_employer DECIMAL(12,2) DEFAULT 0,
  pf_employee DECIMAL(12,2) DEFAULT 0,
  pf_employer DECIMAL(12,2) DEFAULT 0,
  security_installment DECIMAL(12,2) DEFAULT 0,
  custom_deductions DECIMAL(12,2) DEFAULT 0,
  total_deductions DECIMAL(12,2) DEFAULT 0,
  
  -- Net
  net_salary DECIMAL(12,2) DEFAULT 0,
  
  -- Metadata
  installment_skipped BOOLEAN DEFAULT false,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Remarks/Audit Log
CREATE TABLE public.remarks_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  remarks TEXT NOT NULL,
  month INTEGER,
  year INTEGER,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Final Settlement Queue
CREATE TABLE public.final_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'Pending',
  settlement_date DATE,
  reason TEXT,
  final_amount DECIMAL(12,2),
  processed_at TIMESTAMPTZ,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eobi_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_slabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_column_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.remarks_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_settlements ENABLE ROW LEVEL SECURITY;

-- Create public read/write policies (for now - can add auth later)
CREATE POLICY "Allow all operations on branches" ON public.branches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on salary_categories" ON public.salary_categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on employees" ON public.employees FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on eobi_settings" ON public.eobi_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on tax_slabs" ON public.tax_slabs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on payroll_settings" ON public.payroll_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on custom_columns" ON public.custom_columns FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on custom_column_values" ON public.custom_column_values FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on security_installments" ON public.security_installments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on payroll_runs" ON public.payroll_runs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on payroll_entries" ON public.payroll_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on remarks_log" ON public.remarks_log FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on final_settlements" ON public.final_settlements FOR ALL USING (true) WITH CHECK (true);

-- Insert default tax slabs for 2025-26
INSERT INTO public.tax_slabs (min_income, max_income, fixed_tax, rate, exceeding, fiscal_year, sort_order) VALUES
(0, 600000, 0, 0, 0, '2025-26', 1),
(600001, 1200000, 0, 1, 600000, '2025-26', 2),
(1200001, 2200000, 6000, 11, 1200000, '2025-26', 3),
(2200001, 3200000, 116000, 23, 2200000, '2025-26', 4),
(3200001, 4100000, 346000, 30, 3200000, '2025-26', 5),
(4100001, NULL, 616000, 35, 4100000, '2025-26', 6);

-- Insert default payroll settings
INSERT INTO public.payroll_settings (calculation_basis, pf_basis, fiscal_year) VALUES ('Standard 30 Days', 'Gross', '2025-26');

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_branches_updated_at BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_salary_categories_updated_at BEFORE UPDATE ON public.salary_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_eobi_settings_updated_at BEFORE UPDATE ON public.eobi_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payroll_settings_updated_at BEFORE UPDATE ON public.payroll_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_custom_column_values_updated_at BEFORE UPDATE ON public.custom_column_values FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_security_installments_updated_at BEFORE UPDATE ON public.security_installments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
