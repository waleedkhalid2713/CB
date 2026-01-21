import { api } from '../httpClient';

// Import shared type from database types
import type { SecurityInstallment } from '@/types/database';

// InstallmentPlan extends SecurityInstallment for full compatibility
export type InstallmentPlan = SecurityInstallment;

export interface SkipLogEntry {
  id: string;
  plan_type: 'security' | 'pf_loan' | 'advance';
  plan_id: string;
  employee_id: string;
  skip_month: number;
  skip_year: number;
  reason?: string | null;
  created_at?: string;
  created_by?: string | null;
  employee_name?: string;
}

// Service factory for installment plans - SQL Server ONLY
function createInstallmentService(
  endpoint: string,
  _planType: 'security' | 'pf_loan' | 'advance'
) {
  return {
    async getAll(): Promise<InstallmentPlan[]> {
      return api.get<InstallmentPlan[]>(`/installments/${endpoint}`);
    },

    async getAllIncludingInactive(): Promise<InstallmentPlan[]> {
      return api.get<InstallmentPlan[]>(`/installments/${endpoint}?all=true`);
    },

    async getByEmployee(employeeId: string): Promise<InstallmentPlan[]> {
      return api.get<InstallmentPlan[]>(`/installments/${endpoint}/employee/${employeeId}`);
    },

    async create(installment: {
      employee_id: string;
      total_amount: number;
      installment_count: number;
      start_month: number;
      start_year: number;
      reason?: string;
    }): Promise<InstallmentPlan> {
      const monthly_amount = Math.round(installment.total_amount / installment.installment_count);
      
      return api.post<InstallmentPlan>(`/installments/${endpoint}`, {
        ...installment,
        monthly_amount,
        installments_paid: 0,
        is_active: true,
        skipped_months: 0,
      });
    },

    async update(id: string, installment: Partial<InstallmentPlan>): Promise<InstallmentPlan> {
      return api.put<InstallmentPlan>(`/installments/${endpoint}/${id}`, installment);
    },

    async deactivate(id: string): Promise<void> {
      await api.put(`/installments/${endpoint}/${id}`, { is_active: false });
    },

    async delete(id: string): Promise<void> {
      await api.delete(`/installments/${endpoint}/${id}`);
    },
  };
}

// Installment services - all route to SQL Server
export const securityInstallmentsFullService = createInstallmentService('security', 'security');
export const pfLoanInstallmentsService = createInstallmentService('pf-loan', 'pf_loan');
export const advanceInstallmentsService = createInstallmentService('advance', 'advance');

// Skip Log Service - SQL Server ONLY
export const skipLogService = {
  async getAll(planType?: 'security' | 'pf_loan' | 'advance', planId?: string): Promise<SkipLogEntry[]> {
    let url = '/installments/skip-log';
    const params = new URLSearchParams();
    if (planType) params.append('planType', planType);
    if (planId) params.append('planId', planId);
    if (params.toString()) url += `?${params.toString()}`;
    return api.get<SkipLogEntry[]>(url);
  },

  async create(log: Omit<SkipLogEntry, 'id' | 'created_at'>): Promise<SkipLogEntry> {
    return api.post<SkipLogEntry>('/installments/skip-log', log);
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/installments/skip-log/${id}`);
  },
};

// Processed Payroll Months Service - SQL Server ONLY
export const processedPayrollService = {
  async getProcessedMonths(): Promise<string[]> {
    const data = await api.get<{ month: number; year: number }[]>('/payroll-runs/processed');
    return data.map(run => `${run.month}-${run.year}`);
  },
};
