import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  securityInstallmentsFullService,
  pfLoanInstallmentsService,
  advanceInstallmentsService,
  skipLogService,
  processedPayrollService,
  InstallmentPlan,
  SkipLogEntry,
} from '@/lib/api/services/installmentsService';

// Re-export types for consumers
export type { InstallmentPlan, SkipLogEntry };

// Type for the service interface
interface InstallmentService {
  getAll(): Promise<InstallmentPlan[]>;
  getAllIncludingInactive(): Promise<InstallmentPlan[]>;
  getByEmployee(employeeId: string): Promise<InstallmentPlan[]>;
  create(installment: {
    employee_id: string;
    total_amount: number;
    installment_count: number;
    start_month: number;
    start_year: number;
    reason?: string;
  }): Promise<InstallmentPlan>;
  update(id: string, installment: Partial<InstallmentPlan>): Promise<InstallmentPlan>;
  deactivate(id: string): Promise<void>;
  delete(id: string): Promise<void>;
}

// Generic hook factory for installment plans - uses API services (SQL Server ONLY)
function createInstallmentHooks(
  service: InstallmentService,
  planType: 'security' | 'pf_loan' | 'advance',
  displayName: string
) {
  const queryKey = [`${planType}_installments`];

  function useInstallments() {
    return useQuery({
      queryKey,
      queryFn: () => service.getAll(),
    });
  }

  function useAllInstallments() {
    return useQuery({
      queryKey: [...queryKey, 'all'],
      queryFn: () => service.getAllIncludingInactive(),
    });
  }

  function useEmployeeInstallments(employeeId: string) {
    return useQuery({
      queryKey: [...queryKey, employeeId],
      queryFn: () => service.getByEmployee(employeeId),
      enabled: !!employeeId,
    });
  }

  function useCreateInstallment() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: (installment: {
        employee_id: string;
        total_amount: number;
        installment_count: number;
        start_month: number;
        start_year: number;
        reason?: string;
      }) => service.create(installment),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey });
        toast.success(`${displayName} plan created`);
      },
      onError: (error: Error) => {
        toast.error(`Failed to create ${displayName.toLowerCase()} plan: ${error.message}`);
      },
    });
  }

  function useUpdateInstallment() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: ({ id, ...installment }: Partial<InstallmentPlan> & { id: string }) =>
        service.update(id, installment),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey });
        toast.success(`${displayName} plan updated`);
      },
      onError: (error: Error) => {
        toast.error(`Failed to update ${displayName.toLowerCase()} plan: ${error.message}`);
      },
    });
  }

  function useDeactivateInstallment() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: (id: string) => service.deactivate(id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey });
        toast.success(`${displayName} plan deactivated`);
      },
      onError: (error: Error) => {
        toast.error(`Failed to deactivate ${displayName.toLowerCase()} plan: ${error.message}`);
      },
    });
  }

  function useSkipMonth() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: async ({
        planId,
        employeeId,
        skipMonth,
        skipYear,
        reason,
      }: {
        planId: string;
        employeeId: string;
        skipMonth: number;
        skipYear: number;
        reason?: string;
      }) => {
        // Get all plans and find the specific one
        const allPlans = await service.getAll();
        const plan = allPlans.find(p => p.id === planId);
        
        if (!plan) throw new Error('Plan not found');

        // Update the plan with incremented skipped_months
        await service.update(planId, {
          skipped_months: (plan.skipped_months || 0) + 1,
        });

        // Log the skip via API
        await skipLogService.create({
          plan_type: planType,
          plan_id: planId,
          employee_id: employeeId,
          skip_month: skipMonth,
          skip_year: skipYear,
          reason,
        });

        return { success: true };
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey });
        queryClient.invalidateQueries({ queryKey: ['installment_skip_log'] });
        toast.success('Month skipped - plan extended by 1 month');
      },
      onError: (error: Error) => {
        toast.error(`Failed to skip month: ${error.message}`);
      },
    });
  }

  return {
    useInstallments,
    useAllInstallments,
    useEmployeeInstallments,
    useCreateInstallment,
    useUpdateInstallment,
    useDeactivateInstallment,
    useSkipMonth,
  };
}

// Security Installments - routes to SQL Server via API
export const {
  useInstallments: useSecurityInstallmentsNew,
  useAllInstallments: useAllSecurityInstallments,
  useEmployeeInstallments: useEmployeeSecurityInstallments,
  useCreateInstallment: useCreateSecurityInstallmentNew,
  useUpdateInstallment: useUpdateSecurityInstallmentNew,
  useDeactivateInstallment: useDeactivateSecurityInstallmentNew,
  useSkipMonth: useSkipSecurityMonth,
} = createInstallmentHooks(securityInstallmentsFullService, 'security', 'Security');

// PF Loan Installments - routes to SQL Server via API
export const {
  useInstallments: usePFLoanInstallments,
  useAllInstallments: useAllPFLoanInstallments,
  useEmployeeInstallments: useEmployeePFLoanInstallments,
  useCreateInstallment: useCreatePFLoanInstallment,
  useUpdateInstallment: useUpdatePFLoanInstallment,
  useDeactivateInstallment: useDeactivatePFLoanInstallment,
  useSkipMonth: useSkipPFLoanMonth,
} = createInstallmentHooks(pfLoanInstallmentsService, 'pf_loan', 'PF Loan');

// Advance Installments - routes to SQL Server via API
export const {
  useInstallments: useAdvanceInstallments,
  useAllInstallments: useAllAdvanceInstallments,
  useEmployeeInstallments: useEmployeeAdvanceInstallments,
  useCreateInstallment: useCreateAdvanceInstallment,
  useUpdateInstallment: useUpdateAdvanceInstallment,
  useDeactivateInstallment: useDeactivateAdvanceInstallment,
  useSkipMonth: useSkipAdvanceMonth,
} = createInstallmentHooks(advanceInstallmentsService, 'advance', 'Advance');

// Skip Log Hook - routes to SQL Server via API
export function useSkipLog(planType?: 'security' | 'pf_loan' | 'advance', planId?: string) {
  return useQuery({
    queryKey: ['installment_skip_log', planType, planId],
    queryFn: () => skipLogService.getAll(planType, planId),
    enabled: true,
  });
}

// Unskip Hook Factory - routes to SQL Server via API
function createUnskipHook(
  service: InstallmentService,
  planType: 'security' | 'pf_loan' | 'advance',
  displayName: string
) {
  const queryKey = [`${planType}_installments`];

  return function useUnskipMonth() {
    const queryClient = useQueryClient();

    return useMutation({
      mutationFn: async ({
        skipLogId,
        planId,
      }: {
        skipLogId: string;
        planId: string;
      }) => {
        // Get current plan
        const allPlans = await service.getAll();
        const plan = allPlans.find(p => p.id === planId);

        if (!plan) throw new Error('Plan not found');

        // Decrement skipped_months
        const newSkippedMonths = Math.max(0, (plan.skipped_months || 0) - 1);
        
        await service.update(planId, {
          skipped_months: newSkippedMonths,
        });

        // Delete the skip log entry
        await skipLogService.delete(skipLogId);

        return { success: true };
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey });
        queryClient.invalidateQueries({ queryKey: ['installment_skip_log'] });
        toast.success(`Skip removed - ${displayName.toLowerCase()} plan schedule restored`);
      },
      onError: (error: Error) => {
        toast.error(`Failed to remove skip: ${error.message}`);
      },
    });
  };
}

// Create unskip hooks for each plan type - all route to SQL Server
export const useUnskipSecurityMonth = createUnskipHook(securityInstallmentsFullService, 'security', 'Security');
export const useUnskipPFLoanMonth = createUnskipHook(pfLoanInstallmentsService, 'pf_loan', 'PF Loan');
export const useUnskipAdvanceMonth = createUnskipHook(advanceInstallmentsService, 'advance', 'Advance');

// Hook to check processed payroll months - routes to SQL Server via API
export function useProcessedPayrollMonths() {
  return useQuery({
    queryKey: ['processed_payroll_months'],
    queryFn: () => processedPayrollService.getProcessedMonths(),
  });
}
