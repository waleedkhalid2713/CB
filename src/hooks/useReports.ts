// Reports Hook - Uses local SQL Server backend via httpClient
// Zero Supabase dependency - all data routed through /api/reports/*

import { useQuery } from '@tanstack/react-query';
import { 
  fetchAllPayrollRuns,
  fetchPayrollEntries,
  fetchSecurityReport,
  fetchPFLoanReport,
  fetchAdvanceReport,
  fetchCustomColumnReport,
  ReportFilters
} from '@/lib/api/services/reportsService';

export type { ReportFilters };

// Fetch all payroll runs for reports
export function useAllPayrollRuns() {
  return useQuery({
    queryKey: ['all_payroll_runs'],
    queryFn: fetchAllPayrollRuns,
  });
}

// Fetch payroll entries with employee/branch data
export function useAllPayrollEntries(filters: ReportFilters) {
  return useQuery({
    queryKey: ['report_payroll_entries', filters],
    queryFn: () => fetchPayrollEntries(filters),
  });
}

// Fetch security installments
export function useSecurityReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ['security_report', filters],
    queryFn: () => fetchSecurityReport(filters),
  });
}

// Fetch PF loan installments
export function usePFLoanReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ['pf_loan_report', filters],
    queryFn: () => fetchPFLoanReport(filters),
  });
}

// Fetch advance installments
export function useAdvanceReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ['advance_report', filters],
    queryFn: () => fetchAdvanceReport(filters),
  });
}

// Fetch custom column values
export function useCustomColumnReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ['custom_column_report', filters],
    queryFn: () => fetchCustomColumnReport(filters),
  });
}
