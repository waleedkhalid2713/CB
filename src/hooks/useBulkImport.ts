import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { parseFlexibleDate, parseFlexibleBoolean, parseFlexibleNumber } from '@/lib/dateUtils';

export function useBulkImportBranches() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (branches: { name: string; code: string | null; is_active: boolean }[]) => {
      const { data, error } = await supabase
        .from('branches')
        .upsert(
          branches.map(b => ({
            name: b.name,
            code: b.code || null,
            is_active: b.is_active ?? true,
          })),
          { onConflict: 'name' }
        )
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success(`Successfully imported ${data.length} branches`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to import branches: ${error.message}`);
    },
  });
}

export function useBulkImportCategories() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (categories: { name: string; description: string | null; is_active: boolean }[]) => {
      const { data, error } = await supabase
        .from('salary_categories')
        .upsert(
          categories.map(c => ({
            name: c.name,
            description: c.description || null,
            is_active: c.is_active ?? true,
          })),
          { onConflict: 'name' }
        )
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['salary_categories'] });
      toast.success(`Successfully imported ${data.length} categories`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to import categories: ${error.message}`);
    },
  });
}

export function useBulkImportEmployees() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (employees: Record<string, any>[]) => {
      // First, get branch and category mappings
      const { data: branches } = await supabase
        .from('branches')
        .select('id, name, code');
      
      const { data: categories } = await supabase
        .from('salary_categories')
        .select('id, name');
      
      const branchMap = new Map<string, string>();
      branches?.forEach(b => {
        branchMap.set(b.name.toLowerCase(), b.id);
        if (b.code) branchMap.set(b.code.toLowerCase(), b.id);
      });
      
      const categoryMap = new Map<string, string>();
      categories?.forEach(c => {
        categoryMap.set(c.name.toLowerCase(), c.id);
      });
      
      // Map employees with flexible parsing
      const mappedEmployees = employees.map(emp => {
        const branchKey = emp.branch?.toString().toLowerCase();
        const categoryKey = emp.category?.toString().toLowerCase();
        
        // Parse dates flexibly
        const dateOfBirth = parseFlexibleDate(emp.date_of_birth);
        const dateOfJoining = parseFlexibleDate(emp.date_of_joining) || new Date().toISOString().split('T')[0];
        
        return {
          employee_id: String(emp.employee_id || '').trim(),
          name: String(emp.name || '').trim(),
          cnic: String(emp.cnic || '').trim(),
          date_of_birth: dateOfBirth,
          gender: emp.gender || 'Male',
          email: emp.email || null,
          phone: emp.phone ? String(emp.phone) : null,
          branch_id: branchKey ? branchMap.get(branchKey) || null : null,
          category_id: categoryKey ? categoryMap.get(categoryKey) || null : null,
          designation: emp.designation || null,
          date_of_joining: dateOfJoining,
          employment_status: emp.employment_status || 'Active',
          bank_name: emp.bank_name || null,
          account_number: emp.account_number ? String(emp.account_number) : null,
          iban: emp.iban || null,
          base_salary: parseFlexibleNumber(emp.base_salary, 0),
          house_rent_allowance: parseFlexibleNumber(emp.house_rent_allowance, 0),
          medical_allowance: parseFlexibleNumber(emp.medical_allowance, 0),
          conveyance_allowance: parseFlexibleNumber(emp.conveyance_allowance, 0),
          special_allowance: parseFlexibleNumber(emp.special_allowance, 0),
          rebate_status: parseFlexibleBoolean(emp.rebate_status),
          rebate_percentage: parseFlexibleNumber(emp.rebate_percentage, 0),
          advance_tax_paid: parseFlexibleNumber(emp.advance_tax_paid, 0),
          pf_enabled: parseFlexibleBoolean(emp.pf_enabled),
          pf_percentage: parseFlexibleNumber(emp.pf_percentage, 0),
        };
      });
      
      const { data, error } = await supabase
        .from('employees')
        .upsert(mappedEmployees, { onConflict: 'employee_id' })
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success(`Successfully imported ${data.length} employees`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to import employees: ${error.message}`);
    },
  });
}

export function useBulkImportCustomColumns() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (columns: { name: string; column_type: 'Income' | 'Deduction'; description: string | null }[]) => {
      const { data, error } = await supabase
        .from('custom_columns')
        .upsert(
          columns.map(c => ({
            name: c.name,
            column_type: c.column_type,
            description: c.description || null,
            is_active: true,
          })),
          { onConflict: 'name' }
        )
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['custom_columns'] });
      toast.success(`Successfully imported ${data.length} custom columns`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to import custom columns: ${error.message}`);
    },
  });
}

export function useBulkImportTaxSlabs() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (slabs: {
      min_income: number;
      max_income: number | null;
      fixed_tax: number;
      rate: number;
      exceeding: number;
      fiscal_year: string;
    }[]) => {
      // First, deactivate existing slabs for the fiscal year
      const fiscalYear = slabs[0]?.fiscal_year;
      if (fiscalYear) {
        await supabase
          .from('tax_slabs')
          .update({ is_active: false })
          .eq('fiscal_year', fiscalYear);
      }
      
      const { data, error } = await supabase
        .from('tax_slabs')
        .insert(
          slabs.map((s, index) => ({
            min_income: s.min_income,
            max_income: s.max_income,
            fixed_tax: s.fixed_tax,
            rate: s.rate,
            exceeding: s.exceeding,
            fiscal_year: s.fiscal_year,
            is_active: true,
            sort_order: index + 1,
          }))
        )
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tax_slabs'] });
      toast.success(`Successfully imported ${data.length} tax slabs`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to import tax slabs: ${error.message}`);
    },
  });
}
