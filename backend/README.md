# C&B Processor Backend

Express.js API server with SQL Server (MSSQL) database connection.

## Prerequisites

- Node.js 18+ installed
- SQL Server installed (or SQL Server Express)
- SSMS (SQL Server Management Studio)

## Setup Instructions

### 1. Create Database in SSMS

Open SSMS and run:
```sql
CREATE DATABASE CBProcessor;
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update with your SQL Server credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```
DB_SERVER=localhost
DB_DATABASE=CBProcessor
DB_USER=sa
DB_PASSWORD=YourPassword123
DB_PORT=1433
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
PORT=5000
```

### 3. Install Dependencies

```bash
cd backend
npm install
```

### 4. Run Database Migrations

This creates all required tables:

```bash
npm run migrate
```

### 5. Start the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The API will be running at: `http://localhost:5000`

## API Endpoints

### Health Check
- `GET /api/health` - Check if API is running

### Employees
- `GET /api/employees` - Get all employees
- `GET /api/employees/:id` - Get single employee
- `GET /api/employees/status/active` - Get active employees only
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

### Branches
- `GET /api/branches` - Get all branches
- `POST /api/branches` - Create branch
- `PUT /api/branches/:id` - Update branch
- `DELETE /api/branches/:id` - Delete branch

### Categories
- `GET /api/categories` - Get all salary categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Attendance
- `GET /api/attendance?month=1&year=2025` - Get attendance by period
- `GET /api/attendance/employee/:employeeId?month=1&year=2025` - Get employee attendance
- `POST /api/attendance` - Create/update attendance
- `POST /api/attendance/bulk` - Bulk import attendance

### Payroll Runs
- `GET /api/payroll-runs` - Get all payroll runs
- `GET /api/payroll-runs/period?month=1&year=2025` - Get by period
- `POST /api/payroll-runs` - Create payroll run
- `PUT /api/payroll-runs/:id` - Update payroll run
- `PUT /api/payroll-runs/:id/lock` - Lock/unlock payroll
- `DELETE /api/payroll-runs/:id` - Delete payroll run

### Payroll Entries
- `GET /api/payroll-entries/run/:runId` - Get entries by run
- `POST /api/payroll-entries` - Create entry
- `PUT /api/payroll-entries/:id` - Update entry
- `DELETE /api/payroll-entries/:id` - Delete entry

### Tax Slabs
- `GET /api/tax-slabs?fiscal_year=2025-26` - Get tax slabs
- `POST /api/tax-slabs` - Create tax slab
- `PUT /api/tax-slabs/:id` - Update tax slab
- `POST /api/tax-slabs/bulk` - Bulk update tax slabs

### Settings
- `GET /api/settings` - Get payroll settings
- `POST /api/settings` - Update settings
- `GET /api/settings/attendance-config` - Get attendance config
- `POST /api/settings/attendance-config` - Update attendance config

### EOBI Settings
- `GET /api/eobi-settings` - Get all EOBI settings
- `GET /api/eobi-settings/branch/:branchId` - Get by branch
- `POST /api/eobi-settings` - Create/update EOBI settings

### Security Installments
- `GET /api/security-installments` - Get all active installments
- `GET /api/security-installments/employee/:employeeId` - Get by employee
- `POST /api/security-installments` - Create installment plan
- `PUT /api/security-installments/:id` - Update installment
- `PUT /api/security-installments/:id/deactivate` - Deactivate

### Final Settlements
- `GET /api/final-settlements` - Get all settlements
- `GET /api/final-settlements/employee/:employeeId` - Get by employee
- `POST /api/final-settlements` - Create settlement
- `PUT /api/final-settlements/:id/process` - Process settlement

### Custom Columns
- `GET /api/custom-columns` - Get all custom columns
- `POST /api/custom-columns` - Create column
- `PUT /api/custom-columns/:id` - Update column
- `GET /api/custom-columns/values?employee_id=...&month=1&year=2025` - Get values
- `POST /api/custom-columns/values` - Create/update value

### Remarks Log
- `GET /api/remarks-log/employee/:employeeId` - Get remarks for employee
- `GET /api/remarks-log?month=1&year=2025` - Get by period
- `POST /api/remarks-log` - Create remark

## Connecting Frontend

Update your frontend to use the local API instead of Supabase:

1. Create a new API service file
2. Replace Supabase calls with fetch/axios calls to `http://localhost:5000/api/...`

## Troubleshooting

### Connection Issues
- Ensure SQL Server is running
- Check if TCP/IP is enabled in SQL Server Configuration Manager
- Verify firewall allows port 1433
- Make sure your SQL Server allows SQL authentication

### Authentication Issues
- Enable SQL Server and Windows Authentication mode
- Create a login with proper permissions:
```sql
CREATE LOGIN cb_user WITH PASSWORD = 'YourPassword123';
USE CBProcessor;
CREATE USER cb_user FOR LOGIN cb_user;
ALTER ROLE db_owner ADD MEMBER cb_user;
```
