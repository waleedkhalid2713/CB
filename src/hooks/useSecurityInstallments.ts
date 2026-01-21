import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { securityInstallmentsService } from '@/lib/api';
import { SecurityInstallment } from '@/types/database';
import { toast } from 'sonner';

// Legacy hooks that route through the unified installments service (SQL Server ONLY)
export function useSecurityInstallments() {
  return useQuery({
    queryKey: ['security_installments'],
    queryFn: () => securityInstallmentsService.getAll(),
  });
}

export function useEmployeeInstallments(employeeId: string) {
  return useQuery({
    queryKey: ['security_installments', employeeId],
    queryFn: () => securityInstallmentsService.getByEmployee(employeeId),
    enabled: !!employeeId,
  });
}

export function useCreateSecurityInstallment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (installment: {
      employee_id: string;
      total_amount: number;
      installment_count: number;
      start_month: number;
      start_year: number;
      reason?: string;
    }) => securityInstallmentsService.create(installment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security_installments'] });
      toast.success('Security installment created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create installment: ${error.message}`);
    },
  });
}

export function useUpdateSecurityInstallment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, ...installment }: Partial<SecurityInstallment> & { id: string }) =>
      securityInstallmentsService.update(id, installment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security_installments'] });
      toast.success('Installment updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update installment: ${error.message}`);
    },
  });
}

export function useDeactivateSecurityInstallment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => securityInstallmentsService.deactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security_installments'] });
      toast.success('Installment deactivated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to deactivate installment: ${error.message}`);
    },
  });
}
