-- Add inactive reason columns to employees table
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS inactive_reason text,
ADD COLUMN IF NOT EXISTS inactive_reason_details text;

-- Add settlement and PF processing status columns to final_settlements
ALTER TABLE public.final_settlements
ADD COLUMN IF NOT EXISTS settlement_processed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pf_processed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pf_employee_total numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS pf_employer_total numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS pf_loan_deduction numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS pf_other_deductions numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS security_refund_total numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS worked_days_final numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS pro_rated_salary numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS pro_rated_allowances numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS gross_additions numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS gross_deductions numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS confirmation_text text;

-- Create security_refund_log table to track individual security installment refunds
CREATE TABLE IF NOT EXISTS public.security_refund_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  final_settlement_id uuid REFERENCES public.final_settlements(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  month integer NOT NULL,
  year integer NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on security_refund_log
ALTER TABLE public.security_refund_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for security_refund_log
CREATE POLICY "Allow all operations on security_refund_log" 
ON public.security_refund_log 
FOR ALL 
USING (true) 
WITH CHECK (true);