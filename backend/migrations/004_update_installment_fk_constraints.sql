-- Migration: 004_update_installment_fk_constraints.sql
-- Description: Update FK constraints on installment tables to use ON DELETE SET NULL
-- Created: 2026-01-19
-- This prevents FK constraint errors when inserting or when employees are deleted

-- =====================================================
-- Drop and recreate FK constraints with ON DELETE SET NULL
-- =====================================================

-- Security Installments FK
IF EXISTS (
    SELECT * FROM sys.foreign_keys 
    WHERE name = 'FK_security_installments_employee'
)
BEGIN
    ALTER TABLE security_installments DROP CONSTRAINT FK_security_installments_employee;
    PRINT 'Dropped FK: FK_security_installments_employee';
END
GO

ALTER TABLE security_installments
ADD CONSTRAINT FK_security_installments_employee 
FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
PRINT 'Created FK: FK_security_installments_employee with ON DELETE SET NULL';
GO

-- Advance Installments FK
IF EXISTS (
    SELECT * FROM sys.foreign_keys 
    WHERE name = 'FK_advance_installments_employee'
)
BEGIN
    ALTER TABLE advance_installments DROP CONSTRAINT FK_advance_installments_employee;
    PRINT 'Dropped FK: FK_advance_installments_employee';
END
GO

ALTER TABLE advance_installments
ADD CONSTRAINT FK_advance_installments_employee 
FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
PRINT 'Created FK: FK_advance_installments_employee with ON DELETE SET NULL';
GO

-- PF Loan Installments FK
IF EXISTS (
    SELECT * FROM sys.foreign_keys 
    WHERE name = 'FK_pf_loan_installments_employee'
)
BEGIN
    ALTER TABLE pf_loan_installments DROP CONSTRAINT FK_pf_loan_installments_employee;
    PRINT 'Dropped FK: FK_pf_loan_installments_employee';
END
GO

ALTER TABLE pf_loan_installments
ADD CONSTRAINT FK_pf_loan_installments_employee 
FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
PRINT 'Created FK: FK_pf_loan_installments_employee with ON DELETE SET NULL';
GO

-- Installment Skip Log FK
IF EXISTS (
    SELECT * FROM sys.foreign_keys 
    WHERE name = 'FK_installment_skip_log_employee'
)
BEGIN
    ALTER TABLE installment_skip_log DROP CONSTRAINT FK_installment_skip_log_employee;
    PRINT 'Dropped FK: FK_installment_skip_log_employee';
END
GO

ALTER TABLE installment_skip_log
ADD CONSTRAINT FK_installment_skip_log_employee 
FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
PRINT 'Created FK: FK_installment_skip_log_employee with ON DELETE SET NULL';
GO

PRINT '=== Migration 004 complete: FK constraints updated for installment tables ===';
GO
