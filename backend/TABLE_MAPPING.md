# Supabase to SQL Server Table Mapping

This document provides a complete mapping of all 24 Supabase tables to their SQL Server backend routes and frontend services.

## Table Coverage Summary

| # | Supabase Table | Backend Route | Frontend Service | Status |
|---|----------------|---------------|------------------|--------|
| 1 | `employees` | `/api/employees` | `employeesService` | ✅ Complete |
| 2 | `branches` | `/api/branches` | `branchesService` | ✅ Complete |
| 3 | `salary_categories` | `/api/categories` | `categoriesService` | ✅ Complete |
| 4 | `attendance` | `/api/attendance` | `attendanceService` | ✅ Complete |
| 5 | `attendance_config` | `/api/settings/attendance-config` | `attendanceService` | ✅ Complete |
| 6 | `payroll_runs` | `/api/payroll-runs` | `payrollRunsService` | ✅ Complete |
| 7 | `payroll_entries` | `/api/payroll-entries` | `payrollEntriesService` | ✅ Complete |
| 8 | `payroll_settings` | `/api/settings` | `settingsService` | ✅ Complete |
| 9 | `tax_slabs` | `/api/tax-slabs` | `taxSlabsService` | ✅ Complete |
| 10 | `eobi_settings` | `/api/eobi-settings` | `settingsService` | ✅ Complete |
| 11 | `security_installments` | `/api/installments/security` | `securityInstallmentsFullService` | ✅ Complete |
| 12 | `pf_loan_installments` | `/api/installments/pf-loan` | `pfLoanInstallmentsService` | ✅ Complete |
| 13 | `advance_installments` | `/api/installments/advance` | `advanceInstallmentsService` | ✅ Complete |
| 14 | `installment_skip_log` | `/api/installments/skip-log` | `skipLogService` | ✅ Complete |
| 15 | `custom_columns` | `/api/custom-columns` | `customColumnsService` | ✅ Complete |
| 16 | `custom_column_values` | `/api/custom-columns/values` | `customColumnsService` | ✅ Complete |
| 17 | `final_settlements` | `/api/final-settlements` | `finalSettlementsService` | ✅ Complete |
| 18 | `security_refund_log` | `/api/security-refund-log` | `securityRefundLogService` | ✅ Complete |
| 19 | `profiles` | `/api/users` | `userManagementService` | ✅ Complete |
| 20 | `user_roles` | `/api/users/roles/:userId` | `userManagementService` | ✅ Complete |
| 21 | `user_permissions` | `/api/users/permissions` | `userPermissionsService` | ✅ Complete |
| 22 | `document_approvers` | `/api/users/document-approvers` | `documentApproversService` | ✅ Complete |
| 23 | `document_signatures` | `/api/users/document-signatures` | `documentSignaturesService` | ✅ Complete |
| 24 | `remarks_log` | `/api/remarks-log` | `remarksLogService` | ✅ Complete |

## Architecture Overview

### Backend Structure

```
backend/
├── config/
│   ├── dbFactory.js          # Database provider factory (SQL Server/Supabase)
│   ├── providers/
│   │   ├── sqlServerProvider.js
│   │   └── supabaseProvider.js
├── controllers/              # Repository-pattern controllers
│   ├── employeesController.js
│   ├── branchesController.js
│   ├── categoriesController.js
│   ├── attendanceController.js
│   ├── payrollRunsController.js
│   └── settingsController.js
├── repositories/             # Data access layer
│   ├── BaseRepository.js
│   ├── EmployeeRepository.js
│   ├── BranchRepository.js
│   └── ...
├── routes/                   # Express routes
│   ├── installments.js       # Unified security/pf-loan/advance
│   ├── users.js              # profiles/roles/permissions/approvers/signatures
│   ├── securityRefundLog.js
│   └── ...
└── migrations/
    ├── 001_create_tables.sql
    ├── 002_full_supabase_sync.sql
    └── run-migrations.js
```

### Frontend Structure

```
src/lib/api/
├── config.ts                 # API_CONFIG for backend switching
├── httpClient.ts             # HTTP client wrapper
├── index.ts                  # Service exports with table mapping docs
└── services/
    ├── employeesService.ts
    ├── branchesService.ts
    ├── categoriesService.ts
    ├── attendanceService.ts
    ├── payrollRunsService.ts
    ├── payrollEntriesService.ts
    ├── taxSlabsService.ts
    ├── settingsService.ts
    ├── securityInstallmentsService.ts
    ├── installmentsService.ts
    ├── customColumnsService.ts
    ├── finalSettlementsService.ts
    ├── securityRefundLogService.ts
    ├── remarksLogService.ts
    ├── userManagementService.ts
    └── documentSignaturesService.ts
```

## API Endpoint Reference

### Core Entities

#### Employees (`/api/employees`)
- `GET /` - List all employees
- `GET /:id` - Get employee by ID
- `POST /` - Create employee
- `PUT /:id` - Update employee
- `DELETE /:id` - Delete employee

#### Branches (`/api/branches`)
- `GET /` - List all branches
- `GET /:id` - Get branch by ID
- `POST /` - Create branch
- `PUT /:id` - Update branch
- `DELETE /:id` - Delete branch

#### Categories (`/api/categories`)
- `GET /` - List all salary categories
- `GET /:id` - Get category by ID
- `POST /` - Create category
- `PUT /:id` - Update category
- `DELETE /:id` - Delete category

### Attendance

#### Attendance (`/api/attendance`)
- `GET /` - List attendance records
- `GET /month/:month/year/:year` - Get by month/year
- `GET /employee/:employeeId` - Get by employee
- `POST /` - Create/update attendance
- `POST /bulk` - Bulk upsert

#### Attendance Config (`/api/settings/attendance-config`)
- `GET /` - Get cut-off date config
- `POST /` - Update config

### Payroll

#### Payroll Runs (`/api/payroll-runs`)
- `GET /` - List all runs
- `GET /:id` - Get run by ID
- `GET /month/:month/year/:year` - Get by period
- `GET /processed` - Get processed months
- `POST /` - Create run
- `PUT /:id` - Update run
- `DELETE /:id` - Delete run

#### Payroll Entries (`/api/payroll-entries`)
- `GET /run/:runId` - Get entries for run
- `POST /bulk` - Bulk insert entries
- `PUT /:id` - Update entry

### Settings

#### Payroll Settings (`/api/settings`)
- `GET /` - Get settings
- `POST /` - Upsert settings

#### Tax Slabs (`/api/tax-slabs`)
- `GET /` - List all slabs
- `POST /` - Create slab
- `PUT /:id` - Update slab
- `DELETE /:id` - Delete slab

#### EOBI Settings (`/api/eobi-settings`)
- `GET /` - List all EOBI settings
- `GET /branch/:branchId` - Get by branch
- `POST /` - Upsert settings

### Installments

#### Security Installments (`/api/installments/security`)
- `GET /` - List active installments
- `GET /employee/:employeeId` - Get by employee
- `POST /` - Create installment
- `PUT /:id` - Update installment
- `DELETE /:id` - Deactivate

#### PF Loan Installments (`/api/installments/pf-loan`)
- Same endpoints as security installments

#### Advance Installments (`/api/installments/advance`)
- Same endpoints as security installments

#### Skip Log (`/api/installments/skip-log`)
- `GET /` - List skip entries
- `POST /` - Create skip entry
- `DELETE /:id` - Delete skip entry

### Custom Columns

#### Columns (`/api/custom-columns`)
- `GET /` - List columns
- `POST /` - Create column
- `PUT /:id` - Update column

#### Values (`/api/custom-columns/values`)
- `GET /` - Get values by employee/month/year
- `POST /` - Upsert value

### Settlements

#### Final Settlements (`/api/final-settlements`)
- `GET /` - List all settlements
- `GET /employee/:employeeId` - Get by employee
- `POST /` - Create settlement
- `PUT /:id/process` - Process settlement
- `DELETE /:id` - Delete settlement

#### Security Refund Log (`/api/security-refund-log`)
- `GET /` - List refund logs
- `GET /settlement/:settlementId` - Get by settlement
- `GET /employee/:employeeId` - Get by employee
- `POST /` - Create log entry
- `POST /bulk` - Bulk create entries
- `DELETE /:id` - Delete entry
- `DELETE /settlement/:settlementId` - Delete by settlement

### User Management

#### Users/Profiles (`/api/users`)
- `GET /` - List all users with profiles
- `PUT /profiles/:profileId` - Update profile
- `DELETE /profiles/:userId` - Delete user

#### Roles (`/api/users/roles`)
- `PUT /:userId` - Update user role

#### Permissions (`/api/users/permissions`)
- `GET /` - List all permissions
- `GET /:userId` - Get by user
- `POST /` - Upsert permission
- `PUT /bulk/:userId` - Bulk update

#### Document Approvers (`/api/users/document-approvers`)
- `GET /` - List approvers
- `POST /` - Create approver
- `DELETE /:id` - Deactivate approver

#### Document Signatures (`/api/users/document-signatures`)
- `GET /` - Get signatures by document
- `POST /bulk` - Bulk create signatures
- `PUT /:id/sign` - Sign document
- `DELETE /:id` - Delete signature

### Logging

#### Remarks Log (`/api/remarks-log`)
- `GET /employee/:employeeId` - Get by employee
- `GET /` - Get by month/year
- `POST /` - Create log entry

## Environment Configuration

### Local Development (SQL Server)

```env
# backend/.env
NODE_ENV=development
DB_PROVIDER=sqlserver
DB_SERVER=localhost
DB_DATABASE=CBProcessor
DB_USER=sa
DB_PASSWORD=your_password
PORT=5000
```

```env
# .env (frontend)
VITE_LOCAL_API_URL=http://localhost:5000/api
```

### Production (Supabase)

```env
# .env (frontend)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
# Do NOT set VITE_LOCAL_API_URL
```

## Adding New Tables

When adding a new table to Supabase:

1. **Create Migration**: Add SQL to `backend/migrations/XXX_table_name.sql`
2. **Create Backend Route**: Add `backend/routes/tableName.js`
3. **Register Route**: Add to `backend/server.js`
4. **Create Frontend Service**: Add `src/lib/api/services/tableNameService.ts`
5. **Export Service**: Add to `src/lib/api/index.ts`
6. **Update Documentation**: Add to this mapping file

## Running Migrations

```bash
cd backend
node migrations/run-migrations.js
```

Options:
- `--version=002` - Run specific migration
- `--force` - Re-run all migrations
