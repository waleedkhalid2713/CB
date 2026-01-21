// Reports Service - Routes all report data through local SQL Server backend
import { api } from '../httpClient';

export interface ReportFilters {
  reportType: string;
  branchId?: string;
  employeeId?: string;
  categoryId?: string;
  month?: number;
  year?: number;
  fiscalYear?: string;
}

// Build query string from filters
function buildQueryString(filters: ReportFilters): string {
  const params = new URLSearchParams();
  
  if (filters.month) params.append('month', filters.month.toString());
  if (filters.year) params.append('year', filters.year.toString());
  if (filters.branchId) params.append('branchId', filters.branchId);
  if (filters.employeeId) params.append('employeeId', filters.employeeId);
  if (filters.categoryId) params.append('categoryId', filters.categoryId);
  
  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
}

// Fetch all payroll runs
export async function fetchAllPayrollRuns() {
  return api.get<any[]>('/reports/payroll-runs');
}

// Fetch payroll entries with employee/branch data
export async function fetchPayrollEntries(filters: ReportFilters) {
  const query = buildQueryString(filters);
  return api.get<any[]>(`/reports/payroll-entries${query}`);
}

// Fetch security installments
export async function fetchSecurityReport(filters: ReportFilters) {
  const params = new URLSearchParams();
  if (filters.branchId) params.append('branchId', filters.branchId);
  if (filters.employeeId) params.append('employeeId', filters.employeeId);
  const query = params.toString();
  return api.get<any[]>(`/reports/security-installments${query ? `?${query}` : ''}`);
}

// Fetch PF loan installments
export async function fetchPFLoanReport(filters: ReportFilters) {
  const params = new URLSearchParams();
  if (filters.branchId) params.append('branchId', filters.branchId);
  if (filters.employeeId) params.append('employeeId', filters.employeeId);
  const query = params.toString();
  return api.get<any[]>(`/reports/pf-loan-installments${query ? `?${query}` : ''}`);
}

// Fetch advance installments
export async function fetchAdvanceReport(filters: ReportFilters) {
  const params = new URLSearchParams();
  if (filters.branchId) params.append('branchId', filters.branchId);
  if (filters.employeeId) params.append('employeeId', filters.employeeId);
  const query = params.toString();
  return api.get<any[]>(`/reports/advance-installments${query ? `?${query}` : ''}`);
}

// Fetch custom column values
export async function fetchCustomColumnReport(filters: ReportFilters) {
  const query = buildQueryString(filters);
  return api.get<any[]>(`/reports/custom-column-values${query}`);
}

export const reportsService = {
  fetchAllPayrollRuns,
  fetchPayrollEntries,
  fetchSecurityReport,
  fetchPFLoanReport,
  fetchAdvanceReport,
  fetchCustomColumnReport,
};
