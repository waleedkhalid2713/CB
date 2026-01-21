import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { PayrollSettings, EobiSettings } from '@/types/database';

export const settingsService = {
  // Payroll Settings
  async getPayrollSettings(): Promise<PayrollSettings | null> {
    if (API_CONFIG.useLocalBackend) {
      // Backend returns single object or null, not an array
      const data = await api.get<PayrollSettings | null>('/settings');
      return data;
    }
    
    const { data, error } = await supabase
      .from('payroll_settings')
      .select('*')
      .maybeSingle();
    
    if (error) throw error;
    return data as PayrollSettings | null;
  },

  async upsertPayrollSettings(settings: Partial<PayrollSettings>): Promise<PayrollSettings> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<PayrollSettings>('/settings', settings);
    }
    
    const existing = await this.getPayrollSettings();
    
    if (existing) {
      const { data, error } = await supabase
        .from('payroll_settings')
        .update(settings)
        .eq('id', existing.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as PayrollSettings;
    } else {
      const { data, error } = await supabase
        .from('payroll_settings')
        .insert(settings)
        .select()
        .single();
      
      if (error) throw error;
      return data as PayrollSettings;
    }
  },

  // EOBI Settings
  async getEOBISettings(): Promise<EobiSettings[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<EobiSettings[]>('/eobi-settings');
    }
    
    const { data, error } = await supabase
      .from('eobi_settings')
      .select('*, branches(name)')
      .eq('is_active', true);
    
    if (error) throw error;
    return data as EobiSettings[];
  },

  async getEOBISettingsByBranch(branchId: string): Promise<EobiSettings | null> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<EobiSettings | null>(`/eobi-settings/branch/${branchId}`);
      return data;
    }
    
    const { data, error } = await supabase
      .from('eobi_settings')
      .select('*')
      .eq('branch_id', branchId)
      .eq('is_active', true)
      .maybeSingle();
    
    if (error) throw error;
    return data as EobiSettings | null;
  },

  async upsertEOBISettings(settings: Partial<EobiSettings> & { branch_id: string }): Promise<EobiSettings> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<EobiSettings>('/eobi-settings', settings);
    }
    
    const existing = await this.getEOBISettingsByBranch(settings.branch_id);
    
    if (existing) {
      const { data, error } = await supabase
        .from('eobi_settings')
        .update(settings)
        .eq('id', existing.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as EobiSettings;
    } else {
      const { data, error } = await supabase
        .from('eobi_settings')
        .insert(settings)
        .select()
        .single();
      
      if (error) throw error;
      return data as EobiSettings;
    }
  },
};
