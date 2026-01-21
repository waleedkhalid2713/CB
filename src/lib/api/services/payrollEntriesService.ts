import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { PayrollEntry } from '@/types/database';

export const payrollEntriesService = {
  async getByRunId(runId: string): Promise<PayrollEntry[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<PayrollEntry[]>(`/payroll-entries/run/${runId}`);
    }
    
    const { data, error } = await supabase
      .from('payroll_entries')
      .select('*, employees(name, employee_id, branch_id, branches(name))')
      .eq('payroll_run_id', runId);
    
    if (error) throw error;
    return data as PayrollEntry[];
  },

  async getById(id: string): Promise<PayrollEntry> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<PayrollEntry>(`/payroll-entries/${id}`);
    }
    
    const { data, error } = await supabase
      .from('payroll_entries')
      .select('*, employees(name)')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as PayrollEntry;
  },

  async create(entry: Omit<PayrollEntry, 'id' | 'created_at'>): Promise<PayrollEntry> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<PayrollEntry>('/payroll-entries', entry);
    }
    
    const { data, error } = await supabase
      .from('payroll_entries')
      .insert(entry)
      .select()
      .single();
    
    if (error) throw error;
    return data as PayrollEntry;
  },

  async update(id: string, entry: Partial<PayrollEntry>): Promise<PayrollEntry> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<PayrollEntry>(`/payroll-entries/${id}`, entry);
    }
    
    const { data, error } = await supabase
      .from('payroll_entries')
      .update(entry)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as PayrollEntry;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/payroll-entries/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('payroll_entries')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async bulkInsert(runId: string, entries: Omit<PayrollEntry, 'id' | 'created_at' | 'payroll_run_id' | 'employee'>[]): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post(`/payroll-entries/bulk`, { runId, entries });
      return;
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

  async getByEmployee(employeeId: string): Promise<PayrollEntry[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<PayrollEntry[]>(`/payroll-entries/employee/${employeeId}`);
    }
    
    const { data, error } = await supabase
      .from('payroll_entries')
      .select('*')
      .eq('employee_id', employeeId);
    
    if (error) throw error;
    return data as PayrollEntry[];
  },
};
