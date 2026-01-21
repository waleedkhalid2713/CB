import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { API_CONFIG } from '@/lib/api/config';
import { documentApproversService } from '@/lib/api/services/userManagementService';
import { DocumentApprover, ApproverType } from '@/types/database';
import { toast } from 'sonner';

export function useDocumentApprovers(documentType?: string) {
  return useQuery({
    queryKey: ['document_approvers', documentType],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return documentApproversService.getAll(documentType);
      }

      let query = supabase
        .from('document_approvers')
        .select(`
          *,
          employee:employees(id, employee_id, name, designation, branch:branches(name))
        `)
        .eq('is_active', true)
        .order('sort_order');

      if (documentType) {
        query = query.eq('document_type', documentType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as (DocumentApprover & { employee: any })[];
    },
  });
}

export function useAddDocumentApprover() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (approver: {
      document_type: string;
      approver_type: ApproverType;
      employee_id: string;
      sort_order?: number;
    }) => {
      if (API_CONFIG.useLocalBackend) {
        return documentApproversService.create(approver);
      }

      const { data, error } = await supabase
        .from('document_approvers')
        .insert(approver)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document_approvers'] });
      toast.success('Approver added successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to add approver: ${error.message}`);
    },
  });
}

export function useRemoveDocumentApprover() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (approverId: string) => {
      if (API_CONFIG.useLocalBackend) {
        await documentApproversService.delete(approverId);
        return;
      }

      const { error } = await supabase
        .from('document_approvers')
        .delete()
        .eq('id', approverId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document_approvers'] });
      toast.success('Approver removed successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to remove approver: ${error.message}`);
    },
  });
}

export function useDocumentSignatures(documentType: string, documentId: string) {
  return useQuery({
    queryKey: ['document_signatures', documentType, documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_signatures')
        .select(`
          *,
          employee:employees(id, employee_id, name, designation, branch:branches(name))
        `)
        .eq('document_type', documentType)
        .eq('document_id', documentId);

      if (error) throw error;
      return data;
    },
    enabled: !!documentId,
  });
}

export function useCreateDocumentSignatures() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (signatures: {
      document_type: string;
      document_id: string;
      approver_type: ApproverType;
      employee_id: string;
    }[]) => {
      const { data, error } = await supabase
        .from('document_signatures')
        .insert(signatures)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document_signatures'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to create signatures: ${error.message}`);
    },
  });
}
