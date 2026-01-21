import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { employeesService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { supabase } from '@/integrations/supabase/client';
import type { Employee, EmploymentStatus } from '@/types/database';
import { toast } from 'sonner';

export function useEmployees(includeInactive = false) {
  return useQuery({
    queryKey: ['employees', includeInactive],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        const data = includeInactive 
          ? await employeesService.getAll()
          : await employeesService.getActive();
        return data;
      }
      
      let query = supabase
        .from('employees')
        .select(`
          *,
          branch:branches(*),
          category:salary_categories(*)
        `)
        .order('name');
      
      if (!includeInactive) {
        query = query.eq('employment_status', 'Active');
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as Employee[];
    },
  });
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: ['employees', id],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return employeesService.getById(id);
      }
      
      const { data, error } = await supabase
        .from('employees')
        .select(`
          *,
          branch:branches(*),
          category:salary_categories(*)
        `)
        .eq('id', id)
        .maybeSingle();
      
      if (error) throw error;
      return data as Employee | null;
    },
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (employee: Omit<Employee, 'id' | 'created_at' | 'updated_at' | 'branch' | 'category'>) => {
      if (API_CONFIG.useLocalBackend) {
        return employeesService.create(employee);
      }
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await supabase
        .from('employees')
        .insert(employee as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Employee created successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create employee: ${error.message}`);
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...employee }: Partial<Employee> & { id: string }) => {
      // Remove joined data before update
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { branch, category, ...updateData } = employee as any;
      
      if (API_CONFIG.useLocalBackend) {
        return employeesService.update(id, updateData);
      }
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await supabase
        .from('employees')
        .update(updateData as any)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Employee updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update employee: ${error.message}`);
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return employeesService.delete(id);
      }
      
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Employee deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete employee: ${error.message}`);
    },
  });
}

export function useUpdateEmploymentStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: EmploymentStatus; reason?: string }) => {
      // Use the unified updateStatus method that handles both SQL Server and Supabase
      // This method also auto-creates a final_settlement record when status is inactive
      await employeesService.updateStatus(id, status, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['final_settlements'] });
      toast.success('Employment status updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update status: ${error.message}`);
    },
  });
}
