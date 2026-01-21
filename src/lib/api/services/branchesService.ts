import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { Branch } from '@/types/database';

export const branchesService = {
  async getAll(): Promise<Branch[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<Branch[]>('/branches');
    }
    
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    return data as Branch[];
  },

  async getById(id: string): Promise<Branch> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<Branch>(`/branches/${id}`);
    }
    
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as Branch;
  },

  async create(branch: { name: string; code?: string }): Promise<Branch> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<Branch>('/branches', branch);
    }
    
    const { data, error } = await supabase
      .from('branches')
      .insert(branch)
      .select()
      .single();
    
    if (error) throw error;
    return data as Branch;
  },

  async update(id: string, branch: Partial<Branch>): Promise<Branch> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<Branch>(`/branches/${id}`, branch);
    }
    
    const { data, error } = await supabase
      .from('branches')
      .update(branch)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Branch;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/branches/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('branches')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
