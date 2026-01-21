import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { SecurityRefundLog } from '@/types/database';

export const securityRefundLogService = {
  async getAll(employeeId?: string, settlementId?: string): Promise<SecurityRefundLog[]> {
    if (API_CONFIG.useLocalBackend) {
      const params = new URLSearchParams();
      if (employeeId) params.append('employee_id', employeeId);
      if (settlementId) params.append('settlement_id', settlementId);
      const url = params.toString() ? `/security-refund-log?${params}` : '/security-refund-log';
      return api.get<SecurityRefundLog[]>(url);
    }
    
    let query = supabase
      .from('security_refund_log')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (employeeId) {
      query = query.eq('employee_id', employeeId);
    }
    if (settlementId) {
      query = query.eq('final_settlement_id', settlementId);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data as SecurityRefundLog[];
  },

  async getBySettlement(settlementId: string): Promise<SecurityRefundLog[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<SecurityRefundLog[]>(`/security-refund-log/settlement/${settlementId}`);
    }
    
    const { data, error } = await supabase
      .from('security_refund_log')
      .select('*')
      .eq('final_settlement_id', settlementId)
      .order('year')
      .order('month');
    
    if (error) throw error;
    return data as SecurityRefundLog[];
  },

  async getByEmployee(employeeId: string): Promise<SecurityRefundLog[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<SecurityRefundLog[]>(`/security-refund-log/employee/${employeeId}`);
    }
    
    const { data, error } = await supabase
      .from('security_refund_log')
      .select('*')
      .eq('employee_id', employeeId)
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    
    if (error) throw error;
    return data as SecurityRefundLog[];
  },

  async create(log: Omit<SecurityRefundLog, 'id' | 'created_at'>): Promise<SecurityRefundLog> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<SecurityRefundLog>('/security-refund-log', log);
    }
    
    const { data, error } = await supabase
      .from('security_refund_log')
      .insert(log)
      .select()
      .single();
    
    if (error) throw error;
    return data as SecurityRefundLog;
  },

  async bulkCreate(logs: Omit<SecurityRefundLog, 'id' | 'created_at'>[]): Promise<SecurityRefundLog[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<SecurityRefundLog[]>('/security-refund-log/bulk', { logs });
    }
    
    const { data, error } = await supabase
      .from('security_refund_log')
      .insert(logs)
      .select();
    
    if (error) throw error;
    return data as SecurityRefundLog[];
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/security-refund-log/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('security_refund_log')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async deleteBySettlement(settlementId: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/security-refund-log/settlement/${settlementId}`);
      return;
    }
    
    const { error } = await supabase
      .from('security_refund_log')
      .delete()
      .eq('final_settlement_id', settlementId);
    
    if (error) throw error;
  },
};
