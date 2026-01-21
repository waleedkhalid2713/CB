# Reports Architecture - SQL Server Local Deployment

## Overview

All reports in this application route through the local SQL Server backend. This document ensures that **any new feature, table, or module added to the system automatically becomes reportable** by following the established pattern.

---

## Architecture

```
Frontend (React)          →  Service Layer          →  Backend (Express)     →  SQL Server
useReports.ts hooks       →  reportsService.ts      →  /api/reports/*        →  JOINed queries
```

**Zero Supabase Dependency**: Reports never call Supabase directly. All data flows through `httpClient` → Express → SQL Server.

---

## Adding a New Reportable Feature

When you add a new table or module (e.g., `overtime_records`, `bonuses`, `leaves`), follow these 4 steps:

### Step 1: Add Backend Endpoint

Add a new route in `backend/routes/reports.js`:

```javascript
// GET {feature_name} for reports
router.get('/{feature-name}', async (req, res) => {
  try {
    const { branchId, employeeId, month, year } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT 
        t.*,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code
      FROM {table_name} t
      LEFT JOIN employees e ON t.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE 1=1
    `;
    
    const request = pool.request();
    
    // Standard filters - ALWAYS include these
    if (month && year) {
      query += ' AND t.month = @month AND t.year = @year';
      request.input('month', sql.Int, parseInt(month));
      request.input('year', sql.Int, parseInt(year));
    }
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND t.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    query += ' ORDER BY e.name';
    
    const result = await request.query(query);
    
    // Transform to include nested employee/branch objects
    const data = result.recordset.map(row => ({
      ...row,
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null
      }
    }));
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Step 2: Add Service Function

Add to `src/lib/api/services/reportsService.ts`:

```typescript
// Fetch {feature_name} data
export async function fetch{FeatureName}Report(filters: ReportFilters) {
  const params = new URLSearchParams();
  if (filters.month) params.append('month', filters.month.toString());
  if (filters.year) params.append('year', filters.year.toString());
  if (filters.branchId) params.append('branchId', filters.branchId);
  if (filters.employeeId) params.append('employeeId', filters.employeeId);
  const query = params.toString();
  return api.get<any[]>(`/reports/{feature-name}${query ? `?${query}` : ''}`);
}

// Add to export object
export const reportsService = {
  // ... existing exports
  fetch{FeatureName}Report,
};
```

### Step 3: Add React Query Hook

Add to `src/hooks/useReports.ts`:

```typescript
import { fetch{FeatureName}Report } from '@/lib/api/services/reportsService';

export function use{FeatureName}Report(filters: ReportFilters) {
  return useQuery({
    queryKey: ['{feature_name}_report', filters],
    queryFn: () => fetch{FeatureName}Report(filters),
  });
}
```

### Step 4: Add to Reports UI

In `src/pages/Reports.tsx`:

1. Import and use the new hook:
```typescript
const { data: {featureName}Data = [], isLoading: loading{FeatureName} } = use{FeatureName}Report(filters);
```

2. Add to loading state:
```typescript
const isLoading = loadingPayroll || ... || loading{FeatureName};
```

3. Add export mapping in `getExportData()`:
```typescript
if (reportType === '{feature_name}') {
  return {featureName}Data.map((item: any) => ({
    'Employee ID': item.employee?.employee_id || '',
    'Employee Name': item.employee?.name || '',
    'Branch': item.employee?.branch?.name || '',
    // Add feature-specific columns
  }));
}
```

4. Add to `ReportDashboard.tsx` and `TabularReports.tsx` components.

---

## Standard Filter Parameters

All report endpoints MUST support these filters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `month` | number | 1-12, filter by month |
| `year` | number | e.g., 2025 |
| `branchId` | UUID | Filter by branch |
| `employeeId` | UUID | Filter by specific employee |
| `categoryId` | UUID | Filter by salary category (optional) |

---

## Data Response Format

All report endpoints MUST return nested employee/branch data:

```json
{
  "id": "uuid",
  "...other_fields": "...",
  "employee": {
    "id": "uuid",
    "employee_id": "EMP001",
    "name": "John Doe",
    "designation": "Manager",
    "branch_id": "uuid",
    "branch": {
      "id": "uuid",
      "name": "Head Office",
      "code": "HO"
    }
  }
}
```

---

## Existing Report Endpoints

| Endpoint | Table | Description |
|----------|-------|-------------|
| `/api/reports/payroll-runs` | payroll_runs | All payroll runs |
| `/api/reports/payroll-entries` | payroll_entries | Payroll with employee/branch |
| `/api/reports/security-installments` | security_installments | Active security plans |
| `/api/reports/pf-loan-installments` | pf_loan_installments | Active PF loans |
| `/api/reports/advance-installments` | advance_installments | Active advances |
| `/api/reports/custom-column-values` | custom_column_values | Custom income/deductions |

---

## Checklist for New Features

When adding any new table/module, check these items:

- [ ] Backend endpoint added to `backend/routes/reports.js`
- [ ] Service function added to `src/lib/api/services/reportsService.ts`
- [ ] Hook added to `src/hooks/useReports.ts`
- [ ] Export mapping added to `src/pages/Reports.tsx`
- [ ] Dashboard card added to `src/components/reports/ReportDashboard.tsx`
- [ ] Table view added to `src/components/reports/TabularReports.tsx`
- [ ] Standard filters (month, year, branch, employee) supported
- [ ] Response includes nested employee/branch objects

---

## Testing

After adding a new reportable feature:

1. Restart backend: `cd backend && node server.js`
2. Navigate to Reports page
3. Select the new report type
4. Verify data appears in both Dashboard and Tabular views
5. Test CSV and PDF exports
6. Test all filter combinations (branch, employee, month/year)

---

## Notes

- **No Supabase in Local Deployment**: All reports use SQL Server via Express
- **Real-time Reflection**: Any INSERT/UPDATE/DELETE in the app immediately reflects in reports (no caching)
- **Type Safety**: Use TypeScript interfaces for all report data structures
