-- C&B Processor Database Schema for SQL Server
-- Run this script in SSMS to create all tables

-- Create Database (run separately if needed)
-- CREATE DATABASE CBProcessor;
-- GO
-- USE CBProcessor;
-- GO

-- Branches Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'branches')
CREATE TABLE branches (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(255) NOT NULL,
    code NVARCHAR(50) NULL,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Salary Categories Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'salary_categories')
CREATE TABLE salary_categories (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(255) NOT NULL,
    description NVARCHAR(500) NULL,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Employees Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'employees')
CREATE TABLE employees (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id NVARCHAR(50) NOT NULL,
    name NVARCHAR(255) NOT NULL,
    cnic NVARCHAR(20) NOT NULL,
    date_of_joining DATE NOT NULL,
    date_of_birth DATE NULL,
    gender NVARCHAR(10) DEFAULT 'Male',
    branch_id UNIQUEIDENTIFIER NULL,
    category_id UNIQUEIDENTIFIER NULL,
    designation NVARCHAR(255) NULL,
    employment_status NVARCHAR(50) DEFAULT 'Active',
    base_salary DECIMAL(18, 2) DEFAULT 0,
    house_rent_allowance DECIMAL(18, 2) DEFAULT 0,
    medical_allowance DECIMAL(18, 2) DEFAULT 0,
    conveyance_allowance DECIMAL(18, 2) DEFAULT 0,
    special_allowance DECIMAL(18, 2) DEFAULT 0,
    rebate_status BIT DEFAULT 0,
    rebate_percentage DECIMAL(5, 2) DEFAULT 25,
    advance_tax_paid DECIMAL(18, 2) DEFAULT 0,
    pf_enabled BIT DEFAULT 0,
    pf_percentage DECIMAL(5, 2) DEFAULT 8.33,
    bank_name NVARCHAR(255) NULL,
    account_number NVARCHAR(50) NULL,
    iban NVARCHAR(50) NULL,
    email NVARCHAR(255) NULL,
    phone NVARCHAR(50) NULL,
    inactive_reason NVARCHAR(100) NULL,
    inactive_reason_details NVARCHAR(MAX) NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_employees_branch FOREIGN KEY (branch_id) REFERENCES branches(id),
    CONSTRAINT FK_employees_category FOREIGN KEY (category_id) REFERENCES salary_categories(id)
);
GO

-- Attendance Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'attendance')
CREATE TABLE attendance (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    worked_days INT DEFAULT 30,
    overtime_hours DECIMAL(10, 2) DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);
GO

-- Attendance Config Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'attendance_config')
CREATE TABLE attendance_config (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    cut_off_date INT DEFAULT 25,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Payroll Settings Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_settings')
CREATE TABLE payroll_settings (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    fiscal_year NVARCHAR(20) DEFAULT '2025-26',
    calculation_basis NVARCHAR(50) DEFAULT 'Standard 30 Days',
    pf_basis NVARCHAR(50) DEFAULT 'Gross',
    social_security_rate DECIMAL(5, 2) DEFAULT 6,
    social_security_ceiling DECIMAL(18, 2) DEFAULT 25000,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE()
);
GO

-- EOBI Settings Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'eobi_settings')
CREATE TABLE eobi_settings (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    branch_id UNIQUEIDENTIFIER NULL,
    employee_rate DECIMAL(5, 2) DEFAULT 1,
    employer_rate DECIMAL(5, 2) DEFAULT 5,
    minimum_wage DECIMAL(18, 2) DEFAULT 40000,
    retirement_age_male INT DEFAULT 60,
    retirement_age_female INT DEFAULT 55,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_eobi_branch FOREIGN KEY (branch_id) REFERENCES branches(id)
);
GO

-- Tax Slabs Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'tax_slabs')
CREATE TABLE tax_slabs (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    fiscal_year NVARCHAR(20) NOT NULL,
    min_income DECIMAL(18, 2) NOT NULL,
    max_income DECIMAL(18, 2) NULL,
    fixed_tax DECIMAL(18, 2) DEFAULT 0,
    rate DECIMAL(5, 2) DEFAULT 0,
    exceeding DECIMAL(18, 2) DEFAULT 0,
    sort_order INT DEFAULT 0,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Payroll Runs Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_runs')
CREATE TABLE payroll_runs (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    month INT NOT NULL,
    year INT NOT NULL,
    status NVARCHAR(50) DEFAULT 'Draft',
    is_locked BIT DEFAULT 0,
    total_employees INT DEFAULT 0,
    total_gross DECIMAL(18, 2) DEFAULT 0,
    total_deductions DECIMAL(18, 2) DEFAULT 0,
    total_net DECIMAL(18, 2) DEFAULT 0,
    processed_by NVARCHAR(255) NULL,
    processed_at DATETIME2 NULL,
    created_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Payroll Entries Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payroll_entries')
CREATE TABLE payroll_entries (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    payroll_run_id UNIQUEIDENTIFIER NULL,
    employee_id UNIQUEIDENTIFIER NULL,
    base_salary DECIMAL(18, 2) DEFAULT 0,
    worked_days INT DEFAULT 0,
    pro_rated_salary DECIMAL(18, 2) DEFAULT 0,
    house_rent_allowance DECIMAL(18, 2) DEFAULT 0,
    medical_allowance DECIMAL(18, 2) DEFAULT 0,
    conveyance_allowance DECIMAL(18, 2) DEFAULT 0,
    special_allowance DECIMAL(18, 2) DEFAULT 0,
    custom_income DECIMAL(18, 2) DEFAULT 0,
    gross_salary DECIMAL(18, 2) DEFAULT 0,
    income_tax DECIMAL(18, 2) DEFAULT 0,
    tax_before_rebate DECIMAL(18, 2) DEFAULT 0,
    rebate_amount DECIMAL(18, 2) DEFAULT 0,
    advance_tax_adjustment DECIMAL(18, 2) DEFAULT 0,
    eobi_employee DECIMAL(18, 2) DEFAULT 0,
    eobi_employer DECIMAL(18, 2) DEFAULT 0,
    pf_employee DECIMAL(18, 2) DEFAULT 0,
    pf_employer DECIMAL(18, 2) DEFAULT 0,
    security_installment DECIMAL(18, 2) DEFAULT 0,
    custom_deductions DECIMAL(18, 2) DEFAULT 0,
    total_deductions DECIMAL(18, 2) DEFAULT 0,
    net_salary DECIMAL(18, 2) DEFAULT 0,
    installment_skipped BIT DEFAULT 0,
    remarks NVARCHAR(MAX) NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_entries_run FOREIGN KEY (payroll_run_id) REFERENCES payroll_runs(id),
    CONSTRAINT FK_entries_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);
GO

-- Custom Columns Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_columns')
CREATE TABLE custom_columns (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(255) NOT NULL,
    column_type NVARCHAR(50) NOT NULL, -- 'Income' or 'Deduction'
    description NVARCHAR(500) NULL,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Custom Column Values Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_column_values')
CREATE TABLE custom_column_values (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    column_id UNIQUEIDENTIFIER NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    amount DECIMAL(18, 2) DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_ccv_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
    CONSTRAINT FK_ccv_column FOREIGN KEY (column_id) REFERENCES custom_columns(id)
);
GO

-- Security Installments Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'security_installments')
CREATE TABLE security_installments (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    total_amount DECIMAL(18, 2) NOT NULL,
    monthly_amount DECIMAL(18, 2) NOT NULL,
    installment_count INT DEFAULT 6,
    installments_paid INT DEFAULT 0,
    skipped_months INT DEFAULT 0,
    start_month INT NOT NULL,
    start_year INT NOT NULL,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT GETDATE(),
    updated_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_si_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);
GO

-- Final Settlements Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'final_settlements')
CREATE TABLE final_settlements (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    settlement_date DATE NULL,
    reason NVARCHAR(255) NULL,
    status NVARCHAR(50) DEFAULT 'Pending',
    settlement_processed BIT DEFAULT 0,
    pf_processed BIT DEFAULT 0,
    worked_days_final DECIMAL(10, 2) DEFAULT 0,
    pro_rated_salary DECIMAL(18, 2) DEFAULT 0,
    pro_rated_allowances DECIMAL(18, 2) DEFAULT 0,
    security_refund_total DECIMAL(18, 2) DEFAULT 0,
    gross_additions DECIMAL(18, 2) DEFAULT 0,
    gross_deductions DECIMAL(18, 2) DEFAULT 0,
    final_amount DECIMAL(18, 2) DEFAULT 0,
    pf_employee_total DECIMAL(18, 2) DEFAULT 0,
    pf_employer_total DECIMAL(18, 2) DEFAULT 0,
    pf_loan_deduction DECIMAL(18, 2) DEFAULT 0,
    pf_other_deductions DECIMAL(18, 2) DEFAULT 0,
    confirmation_text NVARCHAR(MAX) NULL,
    remarks NVARCHAR(MAX) NULL,
    processed_at DATETIME2 NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_fs_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);
GO

-- Security Refund Log Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'security_refund_log')
CREATE TABLE security_refund_log (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    final_settlement_id UNIQUEIDENTIFIER NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    amount DECIMAL(18, 2) DEFAULT 0,
    created_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_srl_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
    CONSTRAINT FK_srl_settlement FOREIGN KEY (final_settlement_id) REFERENCES final_settlements(id)
);
GO

-- Remarks Log Table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'remarks_log')
CREATE TABLE remarks_log (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    employee_id UNIQUEIDENTIFIER NULL,
    action_type NVARCHAR(100) NOT NULL,
    field_name NVARCHAR(100) NULL,
    old_value NVARCHAR(MAX) NULL,
    new_value NVARCHAR(MAX) NULL,
    remarks NVARCHAR(MAX) NOT NULL,
    month INT NULL,
    year INT NULL,
    created_by NVARCHAR(255) NULL,
    created_at DATETIME2 DEFAULT GETDATE(),
    CONSTRAINT FK_remarks_employee FOREIGN KEY (employee_id) REFERENCES employees(id)
);
GO

-- Create Indexes for better performance
CREATE INDEX IX_employees_branch ON employees(branch_id);
CREATE INDEX IX_employees_category ON employees(category_id);
CREATE INDEX IX_employees_status ON employees(employment_status);
CREATE INDEX IX_attendance_emp_month ON attendance(employee_id, month, year);
CREATE INDEX IX_payroll_entries_run ON payroll_entries(payroll_run_id);
CREATE INDEX IX_payroll_entries_emp ON payroll_entries(employee_id);
CREATE INDEX IX_payroll_runs_period ON payroll_runs(month, year);
CREATE INDEX IX_tax_slabs_year ON tax_slabs(fiscal_year);
GO

PRINT 'All tables created successfully!';
GO
