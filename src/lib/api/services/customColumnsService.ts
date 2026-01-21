import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { CustomColumn, CustomColumnValue } from '@/types/database';

export const customColumnsService = {
  async getAll(): Promise<CustomColumn[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<CustomColumn[]>('/custom-columns');
    }
    
    const { data, error } = await supabase
      .from('custom_columns')
      .select('*')
      .eq('is_active', true)
      .order('column_type')
      .order('name');
    
    if (error) throw error;
    return data as CustomColumn[];
  },

  async create(column: { name: string; column_type: 'Income' | 'Deduction'; description?: string }): Promise<CustomColumn> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<CustomColumn>('/custom-columns', column);
    }
    
    const { data, error } = await supabase
      .from('custom_columns')
      .insert(column)
      .select()
      .single();
    
    if (error) throw error;
    return data as CustomColumn;
  },

  async update(id: string, column: Partial<CustomColumn>): Promise<CustomColumn> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<CustomColumn>(`/custom-columns/${id}`, column);
    }
    
    const { data, error } = await supabase
      .from('custom_columns')
      .update(column)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as CustomColumn;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/custom-columns/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('custom_columns')
      .update({ is_active: false })
      .eq('id', id);
    
    if (error) throw error;
  },

  // Custom Column Values
  async getValues(month: number, year: number): Promise<CustomColumnValue[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<CustomColumnValue[]>(`/custom-columns/values?month=${month}&year=${year}`);
    }
    
    const { data, error } = await supabase
      .from('custom_column_values')
      .select('*, custom_columns(*)')
      .eq('month', month)
      .eq('year', year);
    
    if (error) throw error;
    return data as CustomColumnValue[];
  },

  async upsertValue(value: {
    employee_id: string;
    column_id: string;
    amount: number;
    month: number;
    year: number;
    remarks?: string;
  }): Promise<CustomColumnValue> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<CustomColumnValue>('/custom-columns/values', value);
    }
    
    const { data, error } = await supabase
      .from('custom_column_values')
      .upsert(value, {
        onConflict: 'employee_id,column_id,month,year',
        ignoreDuplicates: false,
      })
      .select()
      .single();
    
    if (error) throw error;
    return data as CustomColumnValue;
  },
};
