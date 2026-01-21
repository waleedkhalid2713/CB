import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { payrollRunsService, payrollEntriesService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { PayrollRun, PayrollEntry } from '@/types/database';
import { toast } from 'sonner';

export function usePayrollRuns() {
  return useQuery({
    queryKey: ['payroll_runs'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return payrollRunsService.getAll();
      }
      
      const { data, error } = await supabase
        .from('payroll_runs')
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false });
      
      if (error) throw error;
      return data as PayrollRun[];
    },
  });
}

export function usePayrollRun(month: number, year: number) {
  return useQuery({
    queryKey: ['payroll_runs', month, year],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return payrollRunsService.getByPeriod(month, year);
      }
      
      const { data, error } = await supabase
        .from('payroll_runs')
        .select('*')
        .eq('month', month)
        .eq('year', year)
        .maybeSingle();
      
      if (error) throw error;
      return data as PayrollRun | null;
    },
    enabled: month > 0 && year > 0,
  });
}

export function usePayrollEntries(runId: string) {
  return useQuery({
    queryKey: ['payroll_entries', runId],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return payrollEntriesService.getByRunId(runId);
      }
      
      const { data, error } = await supabase
        .from('payroll_entries')
        .select(`
          *,
          employee:employees(
            *,
            branch:branches(*),
            category:salary_categories(*)
          )
        `)
        .eq('payroll_run_id', runId);
      
      if (error) throw error;
      return data as PayrollEntry[];
    },
    enabled: !!runId,
  });
}

export function useCreatePayrollRun() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ month, year }: { month: number; year: number }) => {
      if (API_CONFIG.useLocalBackend) {
        // Check if exists first
        const existing = await payrollRunsService.getByPeriod(month, year);
        if (existing) {
          return existing;
        }
        return payrollRunsService.create({ month, year, status: 'Draft' });
      }
      
      // First check if a run already exists
      const { data: existing } = await supabase
        .from('payroll_runs')
        .select('id')
        .eq('month', month)
        .eq('year', year)
        .maybeSingle();
      
      if (existing) {
        // Delete existing entries
        await supabase
          .from('payroll_entries')
          .delete()
          .eq('payroll_run_id', existing.id);
        
        return existing;
      }
      
      // Create new run
      const { data, error } = await supabase
        .from('payroll_runs')
        .insert({
          month,
          year,
          status: 'Draft',
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll_runs'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to create payroll run: ${error.message}`);
    },
  });
}

export function useInsertPayrollEntries() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ runId, entries }: { 
      runId: string; 
      entries: Omit<PayrollEntry, 'id' | 'created_at' | 'payroll_run_id' | 'employee'>[] 
    }) => {
      if (API_CONFIG.useLocalBackend) {
        return payrollEntriesService.bulkInsert(runId, entries);
      }
      
      const entriesWithRunId = entries.map(e => ({
        ...e,
        payroll_run_id: runId,
      }));
      
      const { error } = await supabase
        .from('payroll_entries')
        .insert(entriesWithRunId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll_entries'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to save payroll entries: ${error.message}`);
    },
  });
}

export function useUpdatePayrollRun() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...run }: Partial<PayrollRun> & { id: string }) => {
      if (API_CONFIG.useLocalBackend) {
        return payrollRunsService.update(id, run);
      }
      
      const { data, error } = await supabase
        .from('payroll_runs')
        .update(run)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll_runs'] });
      toast.success('Payroll run updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update payroll run: ${error.message}`);
    },
  });
}

export function useDeletePayrollRun() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      // Use service for both local and Supabase (service handles both)
      return payrollRunsService.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll_runs'] });
      queryClient.invalidateQueries({ queryKey: ['payroll_entries'] });
      toast.success('Payroll run deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete payroll run: ${error.message}`);
    },
  });
}
