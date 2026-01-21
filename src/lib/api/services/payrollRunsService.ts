import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { PayrollRun } from '@/types/database';

export const payrollRunsService = {
  async getAll(): Promise<PayrollRun[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<PayrollRun[]>('/payroll-runs');
    }
    
    const { data, error } = await supabase
      .from('payroll_runs')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    
    if (error) throw error;
    return data as PayrollRun[];
  },

  async getByPeriod(month: number, year: number): Promise<PayrollRun | null> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<PayrollRun | null>(`/payroll-runs/period?month=${month}&year=${year}`);
      return data;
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

  async getById(id: string): Promise<PayrollRun> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<PayrollRun>(`/payroll-runs/${id}`);
    }
    
    const { data, error } = await supabase
      .from('payroll_runs')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as PayrollRun;
  },

  async create(run: { month: number; year: number; status?: string; processed_by?: string }): Promise<PayrollRun> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<PayrollRun>('/payroll-runs', run);
    }
    
    const { data, error } = await supabase
      .from('payroll_runs')
      .insert(run)
      .select()
      .single();
    
    if (error) throw error;
    return data as PayrollRun;
  },

  async update(id: string, run: Partial<PayrollRun>): Promise<PayrollRun> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<PayrollRun>(`/payroll-runs/${id}`, run);
    }
    
    const { data, error } = await supabase
      .from('payroll_runs')
      .update(run)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as PayrollRun;
  },

  async toggleLock(id: string, isLocked: boolean): Promise<PayrollRun> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<PayrollRun>(`/payroll-runs/${id}/lock`, { is_locked: isLocked });
    }
    
    const { data, error } = await supabase
      .from('payroll_runs')
      .update({ is_locked: isLocked })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as PayrollRun;
  },

  async delete(id: string): Promise<{ message: string }> {
    if (API_CONFIG.useLocalBackend) {
      return api.delete<{ message: string }>(`/payroll-runs/${id}`);
    }
    
    // First delete all associated payroll entries
    await supabase.from('payroll_entries').delete().eq('payroll_run_id', id);
    
    const { error } = await supabase
      .from('payroll_runs')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    return { message: 'Payroll run deleted' };
  },
};
