import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { settingsService, taxSlabsService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { PayrollSettings, TaxSlab, EobiSettings } from '@/types/database';
import { toast } from 'sonner';

export function usePayrollSettings() {
  return useQuery({
    queryKey: ['payroll_settings'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return settingsService.getPayrollSettings();
      }
      
      const { data, error } = await supabase
        .from('payroll_settings')
        .select('*')
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as PayrollSettings | null;
    },
  });
}

export function useUpdatePayrollSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (settings: Partial<PayrollSettings>) => {
      if (API_CONFIG.useLocalBackend) {
        return settingsService.upsertPayrollSettings(settings);
      }
      
      // Get the first settings record
      const { data: existing } = await supabase
        .from('payroll_settings')
        .select('id')
        .limit(1)
        .maybeSingle();
      
      if (existing) {
        const { data, error } = await supabase
          .from('payroll_settings')
          .update(settings)
          .eq('id', existing.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('payroll_settings')
          .insert(settings as PayrollSettings)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll_settings'] });
      toast.success('Settings updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });
}

export function useTaxSlabs() {
  return useQuery({
    queryKey: ['tax_slabs'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return taxSlabsService.getAll();
      }
      
      const { data, error } = await supabase
        .from('tax_slabs')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
      
      if (error) throw error;
      return data as TaxSlab[];
    },
  });
}

export function useUpdateTaxSlab() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...slab }: Partial<TaxSlab> & { id: string }) => {
      if (API_CONFIG.useLocalBackend) {
        return taxSlabsService.update(id, slab);
      }
      
      const { data, error } = await supabase
        .from('tax_slabs')
        .update(slab)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax_slabs'] });
      toast.success('Tax slab updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update tax slab: ${error.message}`);
    },
  });
}

export function useCreateTaxSlab() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (slab: Omit<TaxSlab, 'id' | 'created_at'>) => {
      if (API_CONFIG.useLocalBackend) {
        return taxSlabsService.create(slab);
      }
      
      const { data, error } = await supabase
        .from('tax_slabs')
        .insert(slab)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax_slabs'] });
      toast.success('Tax slab created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create tax slab: ${error.message}`);
    },
  });
}

export function useDeleteTaxSlab() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return taxSlabsService.delete(id);
      }
      
      const { error } = await supabase
        .from('tax_slabs')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tax_slabs'] });
      toast.success('Tax slab deleted');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete tax slab: ${error.message}`);
    },
  });
}

export function useEobiSettings() {
  return useQuery({
    queryKey: ['eobi_settings'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return settingsService.getEOBISettings();
      }
      
      const { data, error } = await supabase
        .from('eobi_settings')
        .select(`
          *,
          branch:branches(*)
        `)
        .order('created_at');
      
      if (error) throw error;
      return data as EobiSettings[];
    },
  });
}

export function useCreateEobiSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (settings: Omit<EobiSettings, 'id' | 'created_at' | 'updated_at' | 'branch'>) => {
      if (API_CONFIG.useLocalBackend) {
        return settingsService.upsertEOBISettings(settings as any);
      }
      
      const { data, error } = await supabase
        .from('eobi_settings')
        .insert(settings)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eobi_settings'] });
      toast.success('EOBI settings created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create EOBI settings: ${error.message}`);
    },
  });
}

export function useUpdateEobiSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...settings }: Partial<EobiSettings> & { id: string }) => {
      const { branch, ...updateData } = settings as any;
      
      if (API_CONFIG.useLocalBackend) {
        return settingsService.upsertEOBISettings({ ...updateData, branch_id: settings.branch_id || '' });
      }
      
      const { data, error } = await supabase
        .from('eobi_settings')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eobi_settings'] });
      toast.success('EOBI settings updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update EOBI settings: ${error.message}`);
    },
  });
}

export function useDeleteEobiSettings() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        // For SQL Server, we'll deactivate instead of delete
        const { data, error } = await supabase
          .from('eobi_settings')
          .update({ is_active: false })
          .eq('id', id);
        if (error) throw error;
        return data;
      }
      
      const { error } = await supabase
        .from('eobi_settings')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eobi_settings'] });
      toast.success('EOBI settings deleted');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete EOBI settings: ${error.message}`);
    },
  });
}
