import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { SalaryCategory } from '@/types/database';

export const categoriesService = {
  async getAll(): Promise<SalaryCategory[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<SalaryCategory[]>('/categories');
    }
    
    const { data, error } = await supabase
      .from('salary_categories')
      .select('*')
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    return data as SalaryCategory[];
  },

  async create(category: { name: string; description?: string }): Promise<SalaryCategory> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<SalaryCategory>('/categories', category);
    }
    
    const { data, error } = await supabase
      .from('salary_categories')
      .insert(category)
      .select()
      .single();
    
    if (error) throw error;
    return data as SalaryCategory;
  },

  async update(id: string, category: Partial<SalaryCategory>): Promise<SalaryCategory> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<SalaryCategory>(`/categories/${id}`, category);
    }
    
    const { data, error } = await supabase
      .from('salary_categories')
      .update(category)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as SalaryCategory;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/categories/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('salary_categories')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
