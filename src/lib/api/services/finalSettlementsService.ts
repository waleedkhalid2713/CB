import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { FinalSettlement, Employee, EmploymentStatus } from '@/types/database';

export type SettlementWithEmployee = FinalSettlement & {
  employee: Employee & {
    branch: { name: string } | null;
  };
};

const INACTIVE_STATUSES: EmploymentStatus[] = [
  'Resigned',
  'Terminated',
  'Contract Expired',
  'Other',
];

export const finalSettlementsService = {
  async getAllWithEmployees(): Promise<SettlementWithEmployee[]> {
    if (API_CONFIG.useLocalBackend) {
      // Backend returns flattened data, transform to match expected structure
      const data = await api.get<any[]>('/final-settlements');
      return data.map(item => ({
        ...item,
        employee: {
          id: item.employee_id,
          employee_id: item.employee_code,
          name: item.employee_name,
          cnic: item.cnic,
          employment_status: item.employment_status,
          inactive_reason: item.inactive_reason,
          date_of_joining: item.date_of_joining,
          base_salary: item.base_salary || 0,
          house_rent_allowance: item.house_rent_allowance || 0,
          medical_allowance: item.medical_allowance || 0,
          conveyance_allowance: item.conveyance_allowance || 0,
          special_allowance: item.special_allowance || 0,
          pf_enabled: item.pf_enabled || false,
          pf_percentage: item.pf_percentage || 0,
          branch: item.branch_name ? { name: item.branch_name } : null,
        },
      }));
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .select(`
        *,
        employee:employees(
          *,
          branch:branches(name)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as SettlementWithEmployee[];
  },

  async getAll(): Promise<FinalSettlement[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<FinalSettlement[]>('/final-settlements');
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .select('*, employees(name, employee_id)')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as FinalSettlement[];
  },

  async getByEmployee(employeeId: string): Promise<FinalSettlement | null> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<FinalSettlement | null>(`/final-settlements/employee/${employeeId}`);
      return data;
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .select('*')
      .eq('employee_id', employeeId)
      .maybeSingle();
    
    if (error) throw error;
    return data as FinalSettlement | null;
  },

  async create(settlement: Omit<FinalSettlement, 'id' | 'created_at'>): Promise<FinalSettlement> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<FinalSettlement>('/final-settlements', settlement);
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .insert(settlement)
      .select()
      .single();
    
    if (error) throw error;
    return data as FinalSettlement;
  },

  async processSettlement(id: string, settlementData: {
    worked_days_final?: number;
    pro_rated_salary?: number;
    pro_rated_allowances?: number;
    security_refund_total?: number;
    gross_additions?: number;
    gross_deductions?: number;
    final_amount?: number;
    confirmation_text?: string;
    remarks?: string;
    pf_employee_total?: number;
    pf_employer_total?: number;
    pf_loan_deduction?: number;
    pf_other_deductions?: number;
  }): Promise<FinalSettlement> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<FinalSettlement>(`/final-settlements/${id}/process`, settlementData);
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .update({
        ...settlementData,
        status: 'Processed',
        settlement_processed: true,
        pf_processed: true,
        settlement_date: new Date().toISOString().split('T')[0],
        processed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as FinalSettlement;
  },

  async resetSettlement(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.put(`/final-settlements/${id}/reset`, {});
      return;
    }
    
    const { error } = await supabase
      .from('final_settlements')
      .update({
        status: 'Pending',
        settlement_processed: false,
        pf_processed: false,
        final_amount: null,
        settlement_date: null,
        processed_at: null,
        pro_rated_salary: 0,
        pro_rated_allowances: 0,
        security_refund_total: 0,
        gross_additions: 0,
        gross_deductions: 0,
        worked_days_final: 0,
        pf_employee_total: 0,
        pf_employer_total: 0,
        pf_loan_deduction: 0,
        pf_other_deductions: 0,
        confirmation_text: null,
        remarks: null,
      })
      .eq('id', id);
    
    if (error) throw error;
  },

  async update(id: string, settlement: Partial<FinalSettlement>): Promise<FinalSettlement> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<FinalSettlement>(`/final-settlements/${id}`, settlement);
    }
    
    const { data, error } = await supabase
      .from('final_settlements')
      .update(settlement)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as FinalSettlement;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/final-settlements/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('final_settlements')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async getInactiveEmployees(): Promise<any[]> {
    if (API_CONFIG.useLocalBackend) {
      // Use the correct endpoint for inactive employees
      // Only returns: Resigned, Terminated, Contract Expired, Other
      return api.get<any[]>('/employees/status/inactive');
    }
    
    // Only get employees with specific inactive statuses (Supabase enum values)
codex/access-project-link-on-github-4qgkdu
    const inactiveStatuses: EmploymentStatus[] = ['Resigned', 'Terminated', 'Contract Expired', 'Other'];
    const { data, error } = await supabase
      .from('employees')
      .select('id, name, employee_id, employment_status, inactive_reason')
      .in('employment_status', INACTIVE_STATUSES);
    
    if (error) throw error;
    return data || [];
  },

  async syncInactiveEmployees(missingEmployees: { id: string; inactive_reason?: string; employment_status?: string }[]): Promise<number> {
    if (API_CONFIG.useLocalBackend) {
      const result = await api.post<{ count: number }>('/final-settlements/sync', { employees: missingEmployees });
      return result.count;
    }
    
    const newSettlements = missingEmployees.map(emp => ({
      employee_id: emp.id,
      status: 'Pending',
      reason: emp.inactive_reason || emp.employment_status,
    }));

    const { error } = await supabase
      .from('final_settlements')
      .insert(newSettlements);

    if (error) throw error;
    return missingEmployees.length;
  },
};
