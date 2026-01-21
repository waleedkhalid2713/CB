-- Migration: 003_add_reason_to_security_installments.sql
-- Description: Add missing 'reason' column to security_installments table
-- Created: 2026-01-19
-- This aligns security_installments with advance_installments and pf_loan_installments

-- =====================================================
-- Add reason column to security_installments
-- =====================================================
IF NOT EXISTS (
    SELECT * FROM sys.columns 
    WHERE object_id = OBJECT_ID('security_installments') 
    AND name = 'reason'
)
BEGIN
    ALTER TABLE security_installments
    ADD reason NVARCHAR(MAX) NULL;
    PRINT 'Added column: reason to security_installments';
END
GO
