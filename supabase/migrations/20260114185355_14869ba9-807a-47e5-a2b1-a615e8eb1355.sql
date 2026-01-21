-- PF Loan Installments table (same structure as security_installments)
CREATE TABLE public.pf_loan_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  total_amount NUMERIC NOT NULL,
  monthly_amount NUMERIC NOT NULL,
  installment_count INTEGER DEFAULT 6,
  installments_paid INTEGER DEFAULT 0,
  skipped_months INTEGER DEFAULT 0,
  start_month INTEGER NOT NULL,
  start_year INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Advance Adjustment Installments table (same structure as security_installments)
CREATE TABLE public.advance_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  total_amount NUMERIC NOT NULL,
  monthly_amount NUMERIC NOT NULL,
  installment_count INTEGER DEFAULT 6,
  installments_paid INTEGER DEFAULT 0,
  skipped_months INTEGER DEFAULT 0,
  start_month INTEGER NOT NULL,
  start_year INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Skip history table to track manual skips for all plan types
CREATE TABLE public.installment_skip_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_type TEXT NOT NULL, -- 'security', 'pf_loan', 'advance'
  plan_id UUID NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE,
  skip_month INTEGER NOT NULL,
  skip_year INTEGER NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by TEXT
);

-- Add new columns to payroll_entries for loan and advance adjustments
ALTER TABLE public.payroll_entries 
ADD COLUMN IF NOT EXISTS pf_loan_adjustment NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS advance_adjustment NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS pf_loan_skipped BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS advance_skipped BOOLEAN DEFAULT false;

-- Enable RLS on new tables
ALTER TABLE public.pf_loan_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advance_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installment_skip_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for pf_loan_installments
CREATE POLICY "Allow all operations on pf_loan_installments" 
ON public.pf_loan_installments 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Create RLS policies for advance_installments
CREATE POLICY "Allow all operations on advance_installments" 
ON public.advance_installments 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Create RLS policies for installment_skip_log
CREATE POLICY "Allow all operations on installment_skip_log" 
ON public.installment_skip_log 
FOR ALL 
USING (true) 
WITH CHECK (true);