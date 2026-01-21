// API Services Index - Environment-based database switching
// All 22 Supabase tables are mapped to SQL Server backend
export { API_CONFIG } from './config';
export { api } from './httpClient';

// Core Entity Services
export { employeesService } from './services/employeesService';
export { branchesService } from './services/branchesService';
export { categoriesService } from './services/categoriesService';

// Attendance Services
export { attendanceService } from './services/attendanceService';

// Payroll Services
export { payrollRunsService } from './services/payrollRunsService';
export { payrollEntriesService } from './services/payrollEntriesService';

// Settings Services
export { taxSlabsService } from './services/taxSlabsService';
export { settingsService } from './services/settingsService';

// Installment Services (Security, PF Loan, Advance) - SQL Server ONLY
export { 
  securityInstallmentsFullService,
  pfLoanInstallmentsService, 
  advanceInstallmentsService,
  skipLogService,
  processedPayrollService 
} from './services/installmentsService';

// Legacy alias for backwards compatibility
export { securityInstallmentsFullService as securityInstallmentsService } from './services/installmentsService';

// Settlement Services
export { finalSettlementsService } from './services/finalSettlementsService';
export { securityRefundLogService } from './services/securityRefundLogService';

// Custom Columns Services
export { customColumnsService } from './services/customColumnsService';

// Logging Services
export { remarksLogService } from './services/remarksLogService';

// User Management Services
export { 
  userManagementService, 
  userPermissionsService,
  documentApproversService 
} from './services/userManagementService';

// Document Services
export { documentSignaturesService } from './services/documentSignaturesService';

// Reports Services (SQL Server only - no Supabase dependency)
export { reportsService } from './services/reportsService';

/**
 * TABLE MAPPING REFERENCE (22 Supabase Tables → SQL Server)
 * =========================================================
 * 
 * Core Tables:
 * 1. employees → employeesService
 * 2. branches → branchesService  
 * 3. salary_categories → categoriesService
 * 
 * Attendance Tables:
 * 4. attendance → attendanceService
 * 5. attendance_config → attendanceService.getConfig/updateConfig
 * 
 * Payroll Tables:
 * 6. payroll_runs → payrollRunsService
 * 7. payroll_entries → payrollEntriesService
 * 8. payroll_settings → settingsService.getPayrollSettings
 * 
 * Tax & EOBI Tables:
 * 9. tax_slabs → taxSlabsService
 * 10. eobi_settings → settingsService.getEOBISettings
 * 
 * Installment Tables:
 * 11. security_installments → securityInstallmentsFullService (alias: securityInstallmentsService)
 * 12. pf_loan_installments → pfLoanInstallmentsService
 * 13. advance_installments → advanceInstallmentsService
 * 14. installment_skip_log → skipLogService
 * 
 * Custom Columns Tables:
 * 15. custom_columns → customColumnsService
 * 16. custom_column_values → customColumnsService.getValues/upsertValue
 * 
 * Settlement Tables:
 * 17. final_settlements → finalSettlementsService
 * 18. security_refund_log → securityRefundLogService
 * 
 * User Management Tables:
 * 19. profiles → userManagementService
 * 20. user_roles → userManagementService.updateUserRole
 * 21. user_permissions → userPermissionsService
 * 
 * Document Tables:
 * 22. document_approvers → documentApproversService
 * 23. document_signatures → documentSignaturesService
 * 
 * Logging Tables:
 * 24. remarks_log → remarksLogService
 */
