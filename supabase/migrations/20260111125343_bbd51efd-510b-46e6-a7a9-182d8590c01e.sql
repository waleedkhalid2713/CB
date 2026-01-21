-- Add is_locked column to payroll_runs
ALTER TABLE public.payroll_runs ADD COLUMN IF NOT EXISTS is_locked boolean DEFAULT false;

-- Create attendance table
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id uuid REFERENCES public.employees(id),
  month integer NOT NULL,
  year integer NOT NULL,
  worked_days integer NOT NULL DEFAULT 30,
  overtime_hours numeric DEFAULT 0,
  remarks text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(employee_id, month, year)
);

-- Create attendance configuration table
CREATE TABLE IF NOT EXISTS public.attendance_config (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cut_off_date integer NOT NULL DEFAULT 25,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_config ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for attendance
CREATE POLICY "Allow all operations on attendance" ON public.attendance
  FOR ALL USING (true) WITH CHECK (true);

-- Create RLS policies for attendance_config
CREATE POLICY "Allow all operations on attendance_config" ON public.attendance_config
  FOR ALL USING (true) WITH CHECK (true);

-- Insert default attendance config if not exists
INSERT INTO public.attendance_config (cut_off_date, is_active)
SELECT 25, true
WHERE NOT EXISTS (SELECT 1 FROM public.attendance_config);

-- Create trigger for attendance updated_at
CREATE TRIGGER update_attendance_updated_at
  BEFORE UPDATE ON public.attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for attendance_config updated_at
CREATE TRIGGER update_attendance_config_updated_at
  BEFORE UPDATE ON public.attendance_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();