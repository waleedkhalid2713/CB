import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { categoriesService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { SalaryCategory } from '@/types/database';
import { toast } from 'sonner';

export function useCategories() {
  return useQuery({
    queryKey: ['salary_categories'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return categoriesService.getAll();
      }
      
      const { data, error } = await supabase
        .from('salary_categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as SalaryCategory[];
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (category: Omit<SalaryCategory, 'id' | 'created_at' | 'updated_at'>) => {
      if (API_CONFIG.useLocalBackend) {
        return categoriesService.create(category);
      }
      
      const { data, error } = await supabase
        .from('salary_categories')
        .insert(category)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary_categories'] });
      toast.success('Category created successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create category: ${error.message}`);
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...category }: Partial<SalaryCategory> & { id: string }) => {
      if (API_CONFIG.useLocalBackend) {
        return categoriesService.update(id, category);
      }
      
      const { data, error } = await supabase
        .from('salary_categories')
        .update(category)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary_categories'] });
      toast.success('Category updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update category: ${error.message}`);
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return categoriesService.delete(id);
      }
      
      const { error } = await supabase
        .from('salary_categories')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary_categories'] });
      toast.success('Category deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete category: ${error.message}`);
    },
  });
}
