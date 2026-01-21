# Database Migrations

This folder contains versioned SQL Server migrations that sync with the Supabase production schema.

## Migration Structure

```
migrations/
├── 001_create_tables.sql       # Legacy initial schema
├── 002_full_supabase_sync.sql  # Full sync with Supabase (24 tables)
├── migration_log.json          # Migration tracking metadata
├── run-migrations.js           # Migration runner script
└── README.md                   # This file
```

## Running Migrations

```bash
# Run all pending migrations
cd backend
node migrations/run-migrations.js

# Run a specific migration version
node migrations/run-migrations.js --version=002

# Force re-run all migrations (use with caution!)
node migrations/run-migrations.js --force

# Show help
node migrations/run-migrations.js --help
```

## Creating New Migrations

1. Create a new SQL file with the naming convention: `XXX_description.sql`
   - Example: `003_add_audit_log.sql`

2. Update `migration_log.json` with the new migration entry:
   ```json
   {
     "version": "003",
     "file": "003_add_audit_log.sql",
     "description": "Add audit logging table",
     "status": "pending"
   }
   ```

3. Write your SQL using idempotent patterns:
   ```sql
   -- Always check if object exists before creating
   IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'audit_log')
   BEGIN
       CREATE TABLE audit_log (...);
   END
   GO
   ```

## Tables Synced from Supabase

| # | Table | Description |
|---|-------|-------------|
| 1 | branches | Company branches/locations |
| 2 | salary_categories | Salary classification categories |
| 3 | employees | Employee master data |
| 4 | attendance | Monthly attendance records |
| 5 | attendance_config | Attendance cutoff configuration |
| 6 | payroll_settings | Global payroll settings |
| 7 | eobi_settings | EOBI contribution settings per branch |
| 8 | tax_slabs | Income tax brackets by fiscal year |
| 9 | payroll_runs | Payroll processing runs |
| 10 | payroll_entries | Individual payroll calculations |
| 11 | custom_columns | User-defined income/deduction columns |
| 12 | custom_column_values | Values for custom columns |
| 13 | security_installments | Security deposit installments |
| 14 | advance_installments | Salary advance installments |
| 15 | pf_loan_installments | PF loan repayment installments |
| 16 | installment_skip_log | Log of skipped installments |
| 17 | final_settlements | Employee final settlement records |
| 18 | security_refund_log | Security refund transactions |
| 19 | remarks_log | Audit trail for changes |
| 20 | profiles | User profiles linked to employees |
| 21 | user_roles | User role assignments |
| 22 | user_permissions | Granular user permissions |
| 23 | document_approvers | Document approval chain config |
| 24 | document_signatures | Document signature records |

## Migration Tracking

The system uses a `_migrations` table in SQL Server to track which migrations have been applied:

```sql
SELECT * FROM _migrations ORDER BY applied_at;
```

## Supabase Differences

Some Supabase features are handled differently in SQL Server:

| Supabase | SQL Server Equivalent |
|----------|----------------------|
| `uuid` with `gen_random_uuid()` | `UNIQUEIDENTIFIER` with `NEWID()` |
| `timestamptz` with `now()` | `DATETIMEOFFSET` with `SYSDATETIMEOFFSET()` |
| `text` | `NVARCHAR(MAX)` |
| `boolean` | `BIT` |
| `numeric` | `DECIMAL(18,2)` |
| ENUM types | `NVARCHAR` with CHECK constraints |
| RLS Policies | Application-level authorization |

## Best Practices

1. **Always use IF NOT EXISTS** - Makes migrations idempotent
2. **Add GO statements** - Separates batches for SQL Server
3. **Include PRINT statements** - Helps with debugging
4. **Test locally first** - Run against dev database before production
5. **Version control** - Commit migrations with feature code
