import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { Employee } from '@/types/database';

export const employeesService = {
  async getAll(): Promise<Employee[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<Employee[]>('/employees');
    }
    
    const { data, error } = await supabase
      .from('employees')
      .select('*, branches(name), salary_categories(name)')
      .order('name');
    
    if (error) throw error;
    return data as Employee[];
  },

  async getActive(): Promise<Employee[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<Employee[]>('/employees/status/active');
    }
    
    const { data, error } = await supabase
      .from('employees')
      .select('*, branches(name), salary_categories(name)')
      .eq('employment_status', 'Active')
      .order('name');
    
    if (error) throw error;
    return data as Employee[];
  },

  async getById(id: string): Promise<Employee> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<Employee>(`/employees/${id}`);
    }
    
    const { data, error } = await supabase
      .from('employees')
      .select('*, branches(name), salary_categories(name)')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as Employee;
  },

  async create(employee: Omit<Employee, 'id' | 'created_at' | 'updated_at'>): Promise<Employee> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<Employee>('/employees', employee);
    }
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await supabase
      .from('employees')
      .insert(employee as any)
      .select()
      .single();
    
    if (error) throw error;
    return data as Employee;
  },

  async update(id: string, employee: Partial<Employee>): Promise<Employee> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<Employee>(`/employees/${id}`, employee);
    }
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await supabase
      .from('employees')
      .update(employee as any)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Employee;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/employees/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  /**
   * Update employment status and auto-create final settlement if inactive
   * Works with both SQL Server and Supabase backends
   */
  async updateStatus(id: string, status: string, reason?: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.put('/employees/status', { id, status, reason });
      return;
    }
    
    // Supabase: Update employee status
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: updateError } = await supabase
      .from('employees')
      .update({ employment_status: status, inactive_reason: reason } as any)
      .eq('id', id);
    
    if (updateError) throw updateError;
    
    // If not active, create final settlement entry
    if (status !== 'Active') {
      // Check if settlement already exists
      const { data: existing } = await supabase
        .from('final_settlements')
        .select('id')
        .eq('employee_id', id)
        .maybeSingle();
      
      if (!existing) {
        const { error: settlementError } = await supabase
          .from('final_settlements')
          .insert({
            employee_id: id,
            status: 'Pending',
            reason: reason || status,
          });
        
        if (settlementError) throw settlementError;
      }
    } else {
      // If status changed back to Active, delete any pending settlement
      await supabase
        .from('final_settlements')
        .delete()
        .eq('employee_id', id)
        .eq('status', 'Pending');
    }
  },
};
