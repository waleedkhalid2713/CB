-- Migration: 002_full_supabase_sync.sql
-- Description: Full sync of all 22 Supabase tables to SQL Server
-- Created: 2026-01-18
-- This migration ensures SQL Server schema matches Supabase production

-- =====================================================
-- ENUM TYPE EQUIVALENTS (SQL Server uses CHECK constraints)
-- =====================================================

-- Note: SQL Server doesn't have ENUM types like PostgreSQL
-- We use VARCHAR with CHECK constraints or lookup tables

-- =====================================================
-- TABLE 1: branches
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'branches')
BEGIN
    CREATE TABLE branches (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        name NVARCHAR(255) NOT NULL,
        code NVARCHAR(50) NULL,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: branches';
END
GO

-- =====================================================
-- TABLE 2: salary_categories
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'salary_categories')
BEGIN
    CREATE TABLE salary_categories (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        name NVARCHAR(255) NOT NULL,
        description NVARCHAR(MAX) NULL,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: salary_categories';
END
GO

-- =====================================================
-- TABLE 3: employees
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'employees')
BEGIN
    CREATE TABLE employees (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id NVARCHAR(50) NOT NULL,
        name NVARCHAR(255) NOT NULL,
        cnic NVARCHAR(20) NOT NULL,
        email NVARCHAR(255) NULL,
        phone NVARCHAR(50) NULL,
        date_of_birth DATE NULL,
        gender NVARCHAR(10) NULL DEFAULT 'Male' CHECK (gender IN ('Male', 'Female', 'Other')),
        designation NVARCHAR(255) NULL,
        branch_id UNIQUEIDENTIFIER NULL,
        category_id UNIQUEIDENTIFIER NULL,
        date_of_joining DATE NOT NULL,
        employment_status NVARCHAR(20) NULL DEFAULT 'Active' CHECK (employment_status IN ('Active', 'Resigned', 'Terminated', 'Contract Expired')),
        inactive_reason NVARCHAR(255) NULL,
        inactive_reason_details NVARCHAR(MAX) NULL,
        base_salary DECIMAL(18,2) NULL DEFAULT 0,
        house_rent_allowance DECIMAL(18,2) NULL DEFAULT 0,
        medical_allowance DECIMAL(18,2) NULL DEFAULT 0,
        conveyance_allowance DECIMAL(18,2) NULL DEFAULT 0,
        special_allowance DECIMAL(18,2) NULL DEFAULT 0,
        rebate_status BIT NULL DEFAULT 0,
        rebate_percentage DECIMAL(5,2) NULL DEFAULT 25,
        advance_tax_paid DECIMAL(18,2) NULL DEFAULT 0,
        pf_enabled BIT NULL DEFAULT 0,
        pf_percentage DECIMAL(5,2) NULL DEFAULT 8.33,
        bank_name NVARCHAR(255) NULL,
        account_number NVARCHAR(50) NULL,
        iban NVARCHAR(50) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_employees_branch FOREIGN KEY (branch_id) REFERENCES branches(id),
        CONSTRAINT FK_employees_category FOREIGN KEY (category_id) REFERENCES salary_categories(id)
    );
    PRINT 'Created table: employees';
END
GO

-- =====================================================
-- TABLE 4: attendance
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'attendance')
BEGIN
    CREATE TABLE attendance (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        month INT NOT NULL,
        year INT NOT NULL,
        worked_days INT NOT NULL DEFAULT 30,
        overtime_hours DECIMAL(10,2) NULL DEFAULT 0,
        remarks NVARCHAR(MAX) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: attendance';
END
GO

-- =====================================================
-- TABLE 5: attendance_config
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'attendance_config')
BEGIN
    CREATE TABLE attendance_config (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        cut_off_date INT NOT NULL DEFAULT 25,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: attendance_config';
END
GO

-- =====================================================
-- TABLE 6: payroll_settings
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_settings')
BEGIN
    CREATE TABLE payroll_settings (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        fiscal_year NVARCHAR(20) NULL DEFAULT '2025-26',
        calculation_basis NVARCHAR(30) NULL DEFAULT 'Standard 30 Days' CHECK (calculation_basis IN ('Standard 30 Days', 'Actual Days in Month')),
        pf_basis NVARCHAR(20) NULL DEFAULT 'Gross' CHECK (pf_basis IN ('Gross', 'Monthly Base')),
        social_security_rate DECIMAL(5,2) NULL DEFAULT 6,
        social_security_ceiling DECIMAL(18,2) NULL DEFAULT 25000,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: payroll_settings';
END
GO

-- =====================================================
-- TABLE 7: eobi_settings
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'eobi_settings')
BEGIN
    CREATE TABLE eobi_settings (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        branch_id UNIQUEIDENTIFIER NULL,
        employee_rate DECIMAL(5,2) NULL DEFAULT 1,
        employer_rate DECIMAL(5,2) NULL DEFAULT 5,
        minimum_wage DECIMAL(18,2) NULL DEFAULT 40000,
        retirement_age_male INT NULL DEFAULT 60,
        retirement_age_female INT NULL DEFAULT 55,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_eobi_settings_branch FOREIGN KEY (branch_id) REFERENCES branches(id),
        CONSTRAINT UQ_eobi_settings_branch UNIQUE (branch_id)
    );
    PRINT 'Created table: eobi_settings';
END
GO

-- =====================================================
-- TABLE 8: tax_slabs
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'tax_slabs')
BEGIN
    CREATE TABLE tax_slabs (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        fiscal_year NVARCHAR(20) NOT NULL,
        min_income DECIMAL(18,2) NOT NULL,
        max_income DECIMAL(18,2) NULL,
        fixed_tax DECIMAL(18,2) NULL DEFAULT 0,
        rate DECIMAL(5,2) NULL DEFAULT 0,
        exceeding DECIMAL(18,2) NULL DEFAULT 0,
        is_active BIT NULL DEFAULT 1,
        sort_order INT NULL DEFAULT 0,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: tax_slabs';
END
GO

-- =====================================================
-- TABLE 9: payroll_runs
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_runs')
BEGIN
    CREATE TABLE payroll_runs (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        month INT NOT NULL,
        year INT NOT NULL,
        status NVARCHAR(20) NULL DEFAULT 'Draft',
        is_locked BIT NULL DEFAULT 0,
        total_employees INT NULL DEFAULT 0,
        total_gross DECIMAL(18,2) NULL DEFAULT 0,
        total_deductions DECIMAL(18,2) NULL DEFAULT 0,
        total_net DECIMAL(18,2) NULL DEFAULT 0,
        processed_at DATETIMEOFFSET NULL,
        processed_by NVARCHAR(255) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: payroll_runs';
END
GO

-- =====================================================
-- TABLE 10: payroll_entries
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_entries')
BEGIN
    CREATE TABLE payroll_entries (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        payroll_run_id UNIQUEIDENTIFIER NULL,
        employee_id UNIQUEIDENTIFIER NULL,
        base_salary DECIMAL(18,2) NULL DEFAULT 0,
        worked_days INT NULL DEFAULT 0,
        pro_rated_salary DECIMAL(18,2) NULL DEFAULT 0,
        house_rent_allowance DECIMAL(18,2) NULL DEFAULT 0,
        medical_allowance DECIMAL(18,2) NULL DEFAULT 0,
        conveyance_allowance DECIMAL(18,2) NULL DEFAULT 0,
        special_allowance DECIMAL(18,2) NULL DEFAULT 0,
        custom_income DECIMAL(18,2) NULL DEFAULT 0,
        gross_salary DECIMAL(18,2) NULL DEFAULT 0,
        income_tax DECIMAL(18,2) NULL DEFAULT 0,
        tax_before_rebate DECIMAL(18,2) NULL DEFAULT 0,
        rebate_amount DECIMAL(18,2) NULL DEFAULT 0,
        advance_tax_adjustment DECIMAL(18,2) NULL DEFAULT 0,
        eobi_employee DECIMAL(18,2) NULL DEFAULT 0,
        eobi_employer DECIMAL(18,2) NULL DEFAULT 0,
        pf_employee DECIMAL(18,2) NULL DEFAULT 0,
        pf_employer DECIMAL(18,2) NULL DEFAULT 0,
        pf_loan_adjustment DECIMAL(18,2) NULL DEFAULT 0,
        pf_loan_skipped BIT NULL DEFAULT 0,
        advance_adjustment DECIMAL(18,2) NULL DEFAULT 0,
        advance_skipped BIT NULL DEFAULT 0,
        security_installment DECIMAL(18,2) NULL DEFAULT 0,
        installment_skipped BIT NULL DEFAULT 0,
        custom_deductions DECIMAL(18,2) NULL DEFAULT 0,
        total_deductions DECIMAL(18,2) NULL DEFAULT 0,
        net_salary DECIMAL(18,2) NULL DEFAULT 0,
        remarks NVARCHAR(MAX) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_payroll_entries_run FOREIGN KEY (payroll_run_id) REFERENCES payroll_runs(id),
        CONSTRAINT FK_payroll_entries_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: payroll_entries';
END
GO

-- =====================================================
-- TABLE 11: custom_columns
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_columns')
BEGIN
    CREATE TABLE custom_columns (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        name NVARCHAR(255) NOT NULL,
        description NVARCHAR(MAX) NULL,
        column_type NVARCHAR(20) NOT NULL CHECK (column_type IN ('Income', 'Deduction')),
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: custom_columns';
END
GO

-- =====================================================
-- TABLE 12: custom_column_values
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_column_values')
BEGIN
    CREATE TABLE custom_column_values (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        column_id UNIQUEIDENTIFIER NULL,
        amount DECIMAL(18,2) NULL DEFAULT 0,
        month INT NOT NULL,
        year INT NOT NULL,
        remarks NVARCHAR(MAX) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_custom_column_values_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
        CONSTRAINT FK_custom_column_values_column FOREIGN KEY (column_id) REFERENCES custom_columns(id)
    );
    PRINT 'Created table: custom_column_values';
END
GO

-- =====================================================
-- TABLE 13: security_installments
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'security_installments')
BEGIN
    CREATE TABLE security_installments (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        total_amount DECIMAL(18,2) NOT NULL,
        monthly_amount DECIMAL(18,2) NOT NULL,
        installment_count INT NULL DEFAULT 6,
        installments_paid INT NULL DEFAULT 0,
        skipped_months INT NULL DEFAULT 0,
        start_month INT NOT NULL,
        start_year INT NOT NULL,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_security_installments_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: security_installments';
END
GO

-- =====================================================
-- TABLE 14: advance_installments
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'advance_installments')
BEGIN
    CREATE TABLE advance_installments (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        total_amount DECIMAL(18,2) NOT NULL,
        monthly_amount DECIMAL(18,2) NOT NULL,
        installment_count INT NULL DEFAULT 6,
        installments_paid INT NULL DEFAULT 0,
        skipped_months INT NULL DEFAULT 0,
        start_month INT NOT NULL,
        start_year INT NOT NULL,
        reason NVARCHAR(MAX) NULL,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_advance_installments_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: advance_installments';
END
GO

-- =====================================================
-- TABLE 15: pf_loan_installments
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'pf_loan_installments')
BEGIN
    CREATE TABLE pf_loan_installments (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        total_amount DECIMAL(18,2) NOT NULL,
        monthly_amount DECIMAL(18,2) NOT NULL,
        installment_count INT NULL DEFAULT 6,
        installments_paid INT NULL DEFAULT 0,
        skipped_months INT NULL DEFAULT 0,
        start_month INT NOT NULL,
        start_year INT NOT NULL,
        reason NVARCHAR(MAX) NULL,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_pf_loan_installments_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: pf_loan_installments';
END
GO

-- =====================================================
-- TABLE 16: installment_skip_log
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'installment_skip_log')
BEGIN
    CREATE TABLE installment_skip_log (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        plan_id UNIQUEIDENTIFIER NOT NULL,
        plan_type NVARCHAR(50) NOT NULL,
        employee_id UNIQUEIDENTIFIER NULL,
        skip_month INT NOT NULL,
        skip_year INT NOT NULL,
        reason NVARCHAR(MAX) NULL,
        created_by NVARCHAR(255) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_installment_skip_log_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: installment_skip_log';
END
GO

-- =====================================================
-- TABLE 17: final_settlements
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'final_settlements')
BEGIN
    CREATE TABLE final_settlements (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        settlement_date DATE NULL,
        status NVARCHAR(20) NULL DEFAULT 'Pending',
        reason NVARCHAR(MAX) NULL,
        remarks NVARCHAR(MAX) NULL,
        confirmation_text NVARCHAR(MAX) NULL,
        worked_days_final DECIMAL(10,2) NULL DEFAULT 0,
        pro_rated_salary DECIMAL(18,2) NULL DEFAULT 0,
        pro_rated_allowances DECIMAL(18,2) NULL DEFAULT 0,
        gross_additions DECIMAL(18,2) NULL DEFAULT 0,
        gross_deductions DECIMAL(18,2) NULL DEFAULT 0,
        pf_employee_total DECIMAL(18,2) NULL DEFAULT 0,
        pf_employer_total DECIMAL(18,2) NULL DEFAULT 0,
        pf_loan_deduction DECIMAL(18,2) NULL DEFAULT 0,
        pf_other_deductions DECIMAL(18,2) NULL DEFAULT 0,
        pf_processed BIT NULL DEFAULT 0,
        security_refund_total DECIMAL(18,2) NULL DEFAULT 0,
        final_amount DECIMAL(18,2) NULL,
        settlement_processed BIT NULL DEFAULT 0,
        processed_at DATETIMEOFFSET NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_final_settlements_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: final_settlements';
END
GO

-- =====================================================
-- TABLE 18: security_refund_log
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'security_refund_log')
BEGIN
    CREATE TABLE security_refund_log (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        final_settlement_id UNIQUEIDENTIFIER NULL,
        employee_id UNIQUEIDENTIFIER NULL,
        month INT NOT NULL,
        year INT NOT NULL,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_security_refund_log_settlement FOREIGN KEY (final_settlement_id) REFERENCES final_settlements(id),
        CONSTRAINT FK_security_refund_log_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: security_refund_log';
END
GO

-- =====================================================
-- TABLE 19: remarks_log
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'remarks_log')
BEGIN
    CREATE TABLE remarks_log (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        employee_id UNIQUEIDENTIFIER NULL,
        month INT NULL,
        year INT NULL,
        action_type NVARCHAR(50) NOT NULL,
        field_name NVARCHAR(100) NULL,
        old_value NVARCHAR(MAX) NULL,
        new_value NVARCHAR(MAX) NULL,
        remarks NVARCHAR(MAX) NOT NULL,
        created_by NVARCHAR(255) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_remarks_log_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: remarks_log';
END
GO

-- =====================================================
-- TABLE 20: profiles (User profiles linked to auth)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'profiles')
BEGIN
    CREATE TABLE profiles (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        user_id UNIQUEIDENTIFIER NOT NULL,
        employee_id UNIQUEIDENTIFIER NULL,
        display_name NVARCHAR(255) NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_profiles_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
        CONSTRAINT UQ_profiles_user UNIQUE (user_id)
    );
    PRINT 'Created table: profiles';
END
GO

-- =====================================================
-- TABLE 21: user_roles
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_roles')
BEGIN
    CREATE TABLE user_roles (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'user')),
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: user_roles';
END
GO

-- =====================================================
-- TABLE 22: user_permissions
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_permissions')
BEGIN
    CREATE TABLE user_permissions (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        user_id UNIQUEIDENTIFIER NOT NULL,
        permission_key NVARCHAR(100) NOT NULL,
        is_enabled BIT NOT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET()
    );
    PRINT 'Created table: user_permissions';
END
GO

-- =====================================================
-- TABLE 23: document_approvers
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'document_approvers')
BEGIN
    CREATE TABLE document_approvers (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        document_type NVARCHAR(50) NOT NULL,
        approver_type NVARCHAR(50) NOT NULL,
        employee_id UNIQUEIDENTIFIER NOT NULL,
        sort_order INT NULL DEFAULT 0,
        is_active BIT NULL DEFAULT 1,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        updated_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_document_approvers_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: document_approvers';
END
GO

-- =====================================================
-- TABLE 24: document_signatures
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'document_signatures')
BEGIN
    CREATE TABLE document_signatures (
        id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
        document_id UNIQUEIDENTIFIER NOT NULL,
        document_type NVARCHAR(50) NOT NULL,
        approver_type NVARCHAR(50) NOT NULL,
        employee_id UNIQUEIDENTIFIER NULL,
        is_signed BIT NULL DEFAULT 0,
        signed_at DATETIMEOFFSET NULL,
        created_at DATETIMEOFFSET NULL DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_document_signatures_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
    );
    PRINT 'Created table: document_signatures';
END
GO

-- =====================================================
-- INDEXES for Performance
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_employees_employee_id')
    CREATE INDEX IX_employees_employee_id ON employees(employee_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_employees_branch_id')
    CREATE INDEX IX_employees_branch_id ON employees(branch_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_employees_category_id')
    CREATE INDEX IX_employees_category_id ON employees(category_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_employees_employment_status')
    CREATE INDEX IX_employees_employment_status ON employees(employment_status);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_attendance_employee_month_year')
    CREATE INDEX IX_attendance_employee_month_year ON attendance(employee_id, month, year);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payroll_entries_run_id')
    CREATE INDEX IX_payroll_entries_run_id ON payroll_entries(payroll_run_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payroll_entries_employee_id')
    CREATE INDEX IX_payroll_entries_employee_id ON payroll_entries(employee_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payroll_runs_month_year')
    CREATE INDEX IX_payroll_runs_month_year ON payroll_runs(month, year);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_tax_slabs_fiscal_year')
    CREATE INDEX IX_tax_slabs_fiscal_year ON tax_slabs(fiscal_year);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_custom_column_values_employee_month_year')
    CREATE INDEX IX_custom_column_values_employee_month_year ON custom_column_values(employee_id, month, year);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_remarks_log_employee_id')
    CREATE INDEX IX_remarks_log_employee_id ON remarks_log(employee_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_user_roles_user_id')
    CREATE INDEX IX_user_roles_user_id ON user_roles(user_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_user_permissions_user_id')
    CREATE INDEX IX_user_permissions_user_id ON user_permissions(user_id);
GO

PRINT '====================================================';
PRINT 'Migration 002_full_supabase_sync.sql completed!';
PRINT 'All 24 tables synced with Supabase production schema';
PRINT '====================================================';
