import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { finalSettlementsService, SettlementWithEmployee } from '@/lib/api/services/finalSettlementsService';
import { securityRefundLogService } from '@/lib/api/services/securityRefundLogService';
import { securityInstallmentsFullService } from '@/lib/api/services/installmentsService';
import { attendanceService } from '@/lib/api/services/attendanceService';
import { payrollEntriesService } from '@/lib/api/services/payrollEntriesService';
import { toast } from 'sonner';

export function useFinalSettlements() {
  return useQuery({
    queryKey: ['final_settlements'],
    queryFn: () => finalSettlementsService.getAllWithEmployees(),
  });
}

export function useSecurityInstallmentsForEmployee(employeeId: string | null) {
  return useQuery({
    queryKey: ['security_installments', employeeId],
    queryFn: async () => {
      if (!employeeId) return [];
      return securityInstallmentsFullService.getByEmployee(employeeId);
    },
    enabled: !!employeeId,
  });
}

export function useAttendanceForEmployee(employeeId: string | null) {
  return useQuery({
    queryKey: ['attendance', employeeId],
    queryFn: async () => {
      if (!employeeId) return null;
      // Get attendance for all months - we'll sort to get most recent
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      
      // Try current month first, then previous months
      for (let i = 0; i < 12; i++) {
        let month = currentMonth - i;
        let year = currentYear;
        if (month <= 0) {
          month += 12;
          year -= 1;
        }
        const attendance = await attendanceService.getByEmployee(employeeId, month, year);
        if (attendance) return attendance;
      }
      return null;
    },
    enabled: !!employeeId,
  });
}

export function usePFContributionsForEmployee(employeeId: string | null) {
  return useQuery({
    queryKey: ['pf_contributions', employeeId],
    queryFn: async () => {
      if (!employeeId) return { employee: 0, employer: 0 };
      const entries = await payrollEntriesService.getByEmployee(employeeId);
      
      const totals = (entries || []).reduce((acc, entry) => ({
        employee: acc.employee + (entry.pf_employee || 0),
        employer: acc.employer + (entry.pf_employer || 0),
      }), { employee: 0, employer: 0 });
      
      return totals;
    },
    enabled: !!employeeId,
  });
}

export function useSyncInactiveEmployees() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (existingSettlements: SettlementWithEmployee[]) => {
      // Get all inactive employees (Resigned, Terminated, Contract Expired, Other only)
      const inactiveEmployees = await finalSettlementsService.getInactiveEmployees();
      
      const totalInactiveCount = inactiveEmployees?.length || 0;
      
      const existingEmployeeIds = existingSettlements
        .filter(s => s.employee_id)
        .map(s => s.employee_id);

      const missingEmployees = (inactiveEmployees || []).filter(
        emp => !existingEmployeeIds.includes(emp.id)
      );

      if (missingEmployees.length === 0) {
        return { 
          count: 0, 
          totalInactive: totalInactiveCount,
          message: `All ${totalInactiveCount} inactive employee(s) already have settlement records` 
        };
      }

      const count = await finalSettlementsService.syncInactiveEmployees(missingEmployees);
      return { 
        count, 
        totalInactive: totalInactiveCount,
        message: `Added ${count} of ${totalInactiveCount} inactive employee(s) to settlement queue` 
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['final_settlements'] });
      if (result.count === 0) {
        toast.info(result.message);
      } else {
        toast.success(result.message);
      }
    },
    onError: (error: Error) => {
      toast.error(`Sync failed: ${error.message}`);
    },
  });
}

export function useProcessSettlement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      settlementId, 
      settlementData, 
      pfData, 
      confirmationText,
      employeeId,
    }: { 
      settlementId: string;
      settlementData: any;
      pfData: any;
      confirmationText: string;
      employeeId?: string;
    }) => {
      const finalAmount = settlementData.netPayable + pfData.netPFPayable;

      const result = await finalSettlementsService.processSettlement(settlementId, {
        worked_days_final: settlementData.workedDays,
        pro_rated_salary: settlementData.monthSalary,
        pro_rated_allowances: settlementData.proRatedAllowances,
        security_refund_total: settlementData.securityRefundTotal,
        gross_additions: settlementData.grossAdditions,
        gross_deductions: settlementData.grossDeductions,
        final_amount: finalAmount,
        confirmation_text: confirmationText,
        remarks: `Final settlement processed. Net Payable: PKR ${finalAmount.toLocaleString()}`,
        pf_employee_total: pfData.employeeShare,
        pf_employer_total: pfData.employerShare,
        pf_loan_deduction: pfData.pfLoanDeduction,
        pf_other_deductions: pfData.otherPFDeductions,
      });

      // Log security refunds
      if (settlementData.securityRefunds && settlementData.securityRefunds.length > 0 && employeeId) {
        const refundLogs = settlementData.securityRefunds.map((refund: any) => ({
          final_settlement_id: settlementId,
          employee_id: employeeId,
          month: refund.month,
          year: refund.year,
          amount: refund.amount,
        }));

        await securityRefundLogService.bulkCreate(refundLogs);
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['final_settlements'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Settlement and PF processed successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to process settlement: ${error.message}`);
    },
  });
}

export function useResetSettlement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settlementId: string) => {
      // Delete any security refund logs
      await securityRefundLogService.deleteBySettlement(settlementId);
      
      // Reset settlement to pending
      await finalSettlementsService.resetSettlement(settlementId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['final_settlements'] });
      toast.success('Settlement reset to pending. Employee returned to settlement queue.');
    },
    onError: (error: Error) => {
      toast.error(`Failed to reset settlement: ${error.message}`);
    },
  });
}
