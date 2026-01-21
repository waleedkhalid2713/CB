import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { RemarksLog } from '@/types/database';

export const remarksLogService = {
  async getByEmployee(employeeId: string): Promise<RemarksLog[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<RemarksLog[]>(`/remarks-log/employee/${employeeId}`);
    }
    
    const { data, error } = await supabase
      .from('remarks_log')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as RemarksLog[];
  },

  async getByPeriod(month: number, year: number): Promise<RemarksLog[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<RemarksLog[]>(`/remarks-log?month=${month}&year=${year}`);
    }
    
    const { data, error } = await supabase
      .from('remarks_log')
      .select('*, employees(name)')
      .eq('month', month)
      .eq('year', year)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as RemarksLog[];
  },

  async create(remark: {
    employee_id: string;
    action_type: string;
    field_name?: string;
    old_value?: string;
    new_value?: string;
    remarks: string;
    month?: number;
    year?: number;
    created_by?: string;
  }): Promise<RemarksLog> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<RemarksLog>('/remarks-log', remark);
    }
    
    const { data, error } = await supabase
      .from('remarks_log')
      .insert(remark)
      .select()
      .single();
    
    if (error) throw error;
    return data as RemarksLog;
  },
};
