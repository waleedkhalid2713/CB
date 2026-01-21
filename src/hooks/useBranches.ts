import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { branchesService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { Branch } from '@/types/database';
import { toast } from 'sonner';

export function useBranches() {
  return useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return branchesService.getAll();
      }
      
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as Branch[];
    },
  });
}

export function useCreateBranch() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (branch: Omit<Branch, 'id' | 'created_at' | 'updated_at'>) => {
      if (API_CONFIG.useLocalBackend) {
        return branchesService.create(branch);
      }
      
      const { data, error } = await supabase
        .from('branches')
        .insert(branch)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success('Branch created successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create branch: ${error.message}`);
    },
  });
}

export function useUpdateBranch() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...branch }: Partial<Branch> & { id: string }) => {
      if (API_CONFIG.useLocalBackend) {
        return branchesService.update(id, branch);
      }
      
      const { data, error } = await supabase
        .from('branches')
        .update(branch)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success('Branch updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update branch: ${error.message}`);
    },
  });
}

export function useDeleteBranch() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return branchesService.delete(id);
      }
      
      const { error } = await supabase
        .from('branches')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success('Branch deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete branch: ${error.message}`);
    },
  });
}
