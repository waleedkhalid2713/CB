import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { TaxSlab } from '@/types/database';

export const taxSlabsService = {
  async getAll(fiscalYear?: string): Promise<TaxSlab[]> {
    if (API_CONFIG.useLocalBackend) {
      const url = fiscalYear ? `/tax-slabs?fiscal_year=${fiscalYear}` : '/tax-slabs';
      return api.get<TaxSlab[]>(url);
    }
    
    let query = supabase
      .from('tax_slabs')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .order('min_income');
    
    if (fiscalYear) {
      query = query.eq('fiscal_year', fiscalYear);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data as TaxSlab[];
  },

  async create(slab: Omit<TaxSlab, 'id' | 'created_at'>): Promise<TaxSlab> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<TaxSlab>('/tax-slabs', slab);
    }
    
    const { data, error } = await supabase
      .from('tax_slabs')
      .insert(slab)
      .select()
      .single();
    
    if (error) throw error;
    return data as TaxSlab;
  },

  async update(id: string, slab: Partial<TaxSlab>): Promise<TaxSlab> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<TaxSlab>(`/tax-slabs/${id}`, slab);
    }
    
    const { data, error } = await supabase
      .from('tax_slabs')
      .update(slab)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as TaxSlab;
  },

  async bulkUpsert(slabs: Array<Partial<TaxSlab> & { fiscal_year: string; min_income: number }>): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post('/tax-slabs/bulk', { slabs });
      return;
    }
    
    // Process each slab
    for (const slab of slabs) {
      if (slab.id) {
        const { id, ...updateData } = slab;
        await supabase
          .from('tax_slabs')
          .update(updateData)
          .eq('id', id);
      } else {
        await supabase
          .from('tax_slabs')
          .insert(slab as { fiscal_year: string; min_income: number });
      }
    }
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/tax-slabs/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('tax_slabs')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
