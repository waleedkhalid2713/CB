import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { customColumnsService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { CustomColumn, CustomColumnValue } from '@/types/database';
import { toast } from 'sonner';

export function useCustomColumns() {
  return useQuery({
    queryKey: ['custom_columns'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return customColumnsService.getAll();
      }
      
      const { data, error } = await supabase
        .from('custom_columns')
        .select('*')
        .eq('is_active', true)
        .order('column_type', { ascending: true })
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data as CustomColumn[];
    },
  });
}

export function useCreateCustomColumn() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (column: Omit<CustomColumn, 'id' | 'created_at'>) => {
      if (API_CONFIG.useLocalBackend) {
        return customColumnsService.create(column);
      }
      
      const { data, error } = await supabase
        .from('custom_columns')
        .insert(column)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom_columns'] });
      toast.success('Custom column created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create column: ${error.message}`);
    },
  });
}

export function useUpdateCustomColumn() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...column }: Partial<CustomColumn> & { id: string }) => {
      if (API_CONFIG.useLocalBackend) {
        return customColumnsService.update(id, column);
      }
      
      const { data, error } = await supabase
        .from('custom_columns')
        .update(column)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom_columns'] });
      toast.success('Custom column updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update column: ${error.message}`);
    },
  });
}

export function useDeleteCustomColumn() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return customColumnsService.delete(id);
      }
      
      const { error } = await supabase
        .from('custom_columns')
        .update({ is_active: false })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom_columns'] });
      toast.success('Custom column deleted');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete column: ${error.message}`);
    },
  });
}

export function useCustomColumnValues(month: number, year: number) {
  return useQuery({
    queryKey: ['custom_column_values', month, year],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return customColumnsService.getValues(month, year);
      }
      
      const { data, error } = await supabase
        .from('custom_column_values')
        .select(`
          *,
          column:custom_columns(*)
        `)
        .eq('month', month)
        .eq('year', year);
      
      if (error) throw error;
      return data as CustomColumnValue[];
    },
    enabled: month > 0 && year > 0,
  });
}

export function useUpsertCustomColumnValue() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (values: Array<{
      employee_id: string;
      column_id: string;
      amount: number;
      month: number;
      year: number;
      remarks?: string;
    }>) => {
      if (API_CONFIG.useLocalBackend) {
        // Process each value individually for SQL Server
        for (const value of values) {
          await customColumnsService.upsertValue(value);
        }
        return;
      }
      
      const { error } = await supabase
        .from('custom_column_values')
        .upsert(values, {
          onConflict: 'employee_id,column_id,month,year',
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['custom_column_values'] });
      toast.success('Values saved');
    },
    onError: (error: Error) => {
      toast.error(`Failed to save values: ${error.message}`);
    },
  });
}
