const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET entries by payroll run
router.get('/run/:runId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('payroll_run_id', sql.UniqueIdentifier, req.params.runId)
      .query(`
        SELECT pe.*, e.name as employee_name, e.employee_id as employee_code, 
               e.designation, b.name as branch_name
        FROM payroll_entries pe
        LEFT JOIN employees e ON pe.employee_id = e.id
        LEFT JOIN branches b ON e.branch_id = b.id
        WHERE pe.payroll_run_id = @payroll_run_id
        ORDER BY e.name
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// POST bulk insert entries - MUST be before /:id route
router.post('/bulk', async (req, res) => {
  try {
    const pool = await getConnection();
    const { runId, entries } = req.body;

    if (!runId || !entries || !Array.isArray(entries)) {
      return res.status(400).json({ error: 'runId and entries array are required' });
    }

    // Delete existing entries for this run first
    await pool.request()
      .input('payroll_run_id', sql.UniqueIdentifier, runId)
      .query('DELETE FROM payroll_entries WHERE payroll_run_id = @payroll_run_id');

    // Insert all entries
    for (const entry of entries) {
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('payroll_run_id', sql.UniqueIdentifier, runId)
        .input('employee_id', sql.UniqueIdentifier, entry.employee_id)
        .input('base_salary', sql.Decimal(18, 2), entry.base_salary || 0)
        .input('worked_days', sql.Int, entry.worked_days || 0)
        .input('pro_rated_salary', sql.Decimal(18, 2), entry.pro_rated_salary || 0)
        .input('house_rent_allowance', sql.Decimal(18, 2), entry.house_rent_allowance || 0)
        .input('medical_allowance', sql.Decimal(18, 2), entry.medical_allowance || 0)
        .input('conveyance_allowance', sql.Decimal(18, 2), entry.conveyance_allowance || 0)
        .input('special_allowance', sql.Decimal(18, 2), entry.special_allowance || 0)
        .input('custom_income', sql.Decimal(18, 2), entry.custom_income || 0)
        .input('gross_salary', sql.Decimal(18, 2), entry.gross_salary || 0)
        .input('income_tax', sql.Decimal(18, 2), entry.income_tax || 0)
        .input('tax_before_rebate', sql.Decimal(18, 2), entry.tax_before_rebate || 0)
        .input('rebate_amount', sql.Decimal(18, 2), entry.rebate_amount || 0)
        .input('advance_tax_adjustment', sql.Decimal(18, 2), entry.advance_tax_adjustment || 0)
        .input('eobi_employee', sql.Decimal(18, 2), entry.eobi_employee || 0)
        .input('eobi_employer', sql.Decimal(18, 2), entry.eobi_employer || 0)
        .input('pf_employee', sql.Decimal(18, 2), entry.pf_employee || 0)
        .input('pf_employer', sql.Decimal(18, 2), entry.pf_employer || 0)
        .input('pf_loan_adjustment', sql.Decimal(18, 2), entry.pf_loan_adjustment || 0)
        .input('pf_loan_skipped', sql.Bit, entry.pf_loan_skipped || false)
        .input('advance_adjustment', sql.Decimal(18, 2), entry.advance_adjustment || 0)
        .input('advance_skipped', sql.Bit, entry.advance_skipped || false)
        .input('security_installment', sql.Decimal(18, 2), entry.security_installment || 0)
        .input('installment_skipped', sql.Bit, entry.installment_skipped || false)
        .input('custom_deductions', sql.Decimal(18, 2), entry.custom_deductions || 0)
        .input('total_deductions', sql.Decimal(18, 2), entry.total_deductions || 0)
        .input('net_salary', sql.Decimal(18, 2), entry.net_salary || 0)
        .input('remarks', sql.NVarChar, entry.remarks || null)
        .query(`
          INSERT INTO payroll_entries (
            id, payroll_run_id, employee_id, base_salary, worked_days, pro_rated_salary,
            house_rent_allowance, medical_allowance, conveyance_allowance, special_allowance,
            custom_income, gross_salary, income_tax, tax_before_rebate, rebate_amount,
            advance_tax_adjustment, eobi_employee, eobi_employer, pf_employee, pf_employer,
            pf_loan_adjustment, pf_loan_skipped, advance_adjustment, advance_skipped,
            security_installment, installment_skipped, custom_deductions, total_deductions, 
            net_salary, remarks, created_at
          ) VALUES (
            @id, @payroll_run_id, @employee_id, @base_salary, @worked_days, @pro_rated_salary,
            @house_rent_allowance, @medical_allowance, @conveyance_allowance, @special_allowance,
            @custom_income, @gross_salary, @income_tax, @tax_before_rebate, @rebate_amount,
            @advance_tax_adjustment, @eobi_employee, @eobi_employer, @pf_employee, @pf_employer,
            @pf_loan_adjustment, @pf_loan_skipped, @advance_adjustment, @advance_skipped,
            @security_installment, @installment_skipped, @custom_deductions, @total_deductions,
            @net_salary, @remarks, GETDATE()
          )
        `);
    }

    res.status(201).json({ message: `${entries.length} entries inserted`, count: entries.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET entries for employee
// MUST be before /:id route
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, req.params.employeeId)
      .query(`
        SELECT pe.*, pr.month as run_month, pr.year as run_year, pr.status as run_status
        FROM payroll_entries pe
        LEFT JOIN payroll_runs pr ON pe.payroll_run_id = pr.id
        WHERE pe.employee_id = @employee_id
        ORDER BY pr.year DESC, pr.month DESC
      `);
    
    const entries = result.recordset.map(row => ({
      ...row,
      payroll_run: {
        month: row.run_month,
        year: row.run_year,
        status: row.run_status
      }
    }));
    
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single entry
router.get('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query(`
        SELECT pe.*, e.name as employee_name
        FROM payroll_entries pe
        LEFT JOIN employees e ON pe.employee_id = e.id
        WHERE pe.id = @id
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create entry
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const {
      payroll_run_id, employee_id, base_salary, worked_days, pro_rated_salary,
      house_rent_allowance, medical_allowance, conveyance_allowance, special_allowance,
      custom_income, gross_salary, income_tax, tax_before_rebate, rebate_amount,
      advance_tax_adjustment, eobi_employee, eobi_employer, pf_employee, pf_employer,
      security_installment, custom_deductions, total_deductions, net_salary,
      installment_skipped, remarks
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('payroll_run_id', sql.UniqueIdentifier, payroll_run_id)
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('base_salary', sql.Decimal(18, 2), base_salary || 0)
      .input('worked_days', sql.Int, worked_days || 0)
      .input('pro_rated_salary', sql.Decimal(18, 2), pro_rated_salary || 0)
      .input('house_rent_allowance', sql.Decimal(18, 2), house_rent_allowance || 0)
      .input('medical_allowance', sql.Decimal(18, 2), medical_allowance || 0)
      .input('conveyance_allowance', sql.Decimal(18, 2), conveyance_allowance || 0)
      .input('special_allowance', sql.Decimal(18, 2), special_allowance || 0)
      .input('custom_income', sql.Decimal(18, 2), custom_income || 0)
      .input('gross_salary', sql.Decimal(18, 2), gross_salary || 0)
      .input('income_tax', sql.Decimal(18, 2), income_tax || 0)
      .input('tax_before_rebate', sql.Decimal(18, 2), tax_before_rebate || 0)
      .input('rebate_amount', sql.Decimal(18, 2), rebate_amount || 0)
      .input('advance_tax_adjustment', sql.Decimal(18, 2), advance_tax_adjustment || 0)
      .input('eobi_employee', sql.Decimal(18, 2), eobi_employee || 0)
      .input('eobi_employer', sql.Decimal(18, 2), eobi_employer || 0)
      .input('pf_employee', sql.Decimal(18, 2), pf_employee || 0)
      .input('pf_employer', sql.Decimal(18, 2), pf_employer || 0)
      .input('security_installment', sql.Decimal(18, 2), security_installment || 0)
      .input('custom_deductions', sql.Decimal(18, 2), custom_deductions || 0)
      .input('total_deductions', sql.Decimal(18, 2), total_deductions || 0)
      .input('net_salary', sql.Decimal(18, 2), net_salary || 0)
      .input('installment_skipped', sql.Bit, installment_skipped || false)
      .input('remarks', sql.NVarChar, remarks || null)
      .query(`
        INSERT INTO payroll_entries (
          id, payroll_run_id, employee_id, base_salary, worked_days, pro_rated_salary,
          house_rent_allowance, medical_allowance, conveyance_allowance, special_allowance,
          custom_income, gross_salary, income_tax, tax_before_rebate, rebate_amount,
          advance_tax_adjustment, eobi_employee, eobi_employer, pf_employee, pf_employer,
          security_installment, custom_deductions, total_deductions, net_salary,
          installment_skipped, remarks, created_at
        ) VALUES (
          @id, @payroll_run_id, @employee_id, @base_salary, @worked_days, @pro_rated_salary,
          @house_rent_allowance, @medical_allowance, @conveyance_allowance, @special_allowance,
          @custom_income, @gross_salary, @income_tax, @tax_before_rebate, @rebate_amount,
          @advance_tax_adjustment, @eobi_employee, @eobi_employer, @pf_employee, @pf_employer,
          @security_installment, @custom_deductions, @total_deductions, @net_salary,
          @installment_skipped, @remarks, GETDATE()
        )
      `);

    res.status(201).json({ id, message: 'Entry created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update entry
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const {
      base_salary, worked_days, pro_rated_salary, house_rent_allowance,
      medical_allowance, conveyance_allowance, special_allowance, custom_income,
      gross_salary, income_tax, tax_before_rebate, rebate_amount, advance_tax_adjustment,
      eobi_employee, eobi_employer, pf_employee, pf_employer, security_installment,
      custom_deductions, total_deductions, net_salary, installment_skipped, remarks
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('base_salary', sql.Decimal(18, 2), base_salary || 0)
      .input('worked_days', sql.Int, worked_days || 0)
      .input('pro_rated_salary', sql.Decimal(18, 2), pro_rated_salary || 0)
      .input('house_rent_allowance', sql.Decimal(18, 2), house_rent_allowance || 0)
      .input('medical_allowance', sql.Decimal(18, 2), medical_allowance || 0)
      .input('conveyance_allowance', sql.Decimal(18, 2), conveyance_allowance || 0)
      .input('special_allowance', sql.Decimal(18, 2), special_allowance || 0)
      .input('custom_income', sql.Decimal(18, 2), custom_income || 0)
      .input('gross_salary', sql.Decimal(18, 2), gross_salary || 0)
      .input('income_tax', sql.Decimal(18, 2), income_tax || 0)
      .input('tax_before_rebate', sql.Decimal(18, 2), tax_before_rebate || 0)
      .input('rebate_amount', sql.Decimal(18, 2), rebate_amount || 0)
      .input('advance_tax_adjustment', sql.Decimal(18, 2), advance_tax_adjustment || 0)
      .input('eobi_employee', sql.Decimal(18, 2), eobi_employee || 0)
      .input('eobi_employer', sql.Decimal(18, 2), eobi_employer || 0)
      .input('pf_employee', sql.Decimal(18, 2), pf_employee || 0)
      .input('pf_employer', sql.Decimal(18, 2), pf_employer || 0)
      .input('security_installment', sql.Decimal(18, 2), security_installment || 0)
      .input('custom_deductions', sql.Decimal(18, 2), custom_deductions || 0)
      .input('total_deductions', sql.Decimal(18, 2), total_deductions || 0)
      .input('net_salary', sql.Decimal(18, 2), net_salary || 0)
      .input('installment_skipped', sql.Bit, installment_skipped || false)
      .input('remarks', sql.NVarChar, remarks || null)
      .query(`
        UPDATE payroll_entries SET
          base_salary = @base_salary, worked_days = @worked_days, pro_rated_salary = @pro_rated_salary,
          house_rent_allowance = @house_rent_allowance, medical_allowance = @medical_allowance,
          conveyance_allowance = @conveyance_allowance, special_allowance = @special_allowance,
          custom_income = @custom_income, gross_salary = @gross_salary, income_tax = @income_tax,
          tax_before_rebate = @tax_before_rebate, rebate_amount = @rebate_amount,
          advance_tax_adjustment = @advance_tax_adjustment, eobi_employee = @eobi_employee,
          eobi_employer = @eobi_employer, pf_employee = @pf_employee, pf_employer = @pf_employer,
          security_installment = @security_installment, custom_deductions = @custom_deductions,
          total_deductions = @total_deductions, net_salary = @net_salary,
          installment_skipped = @installment_skipped, remarks = @remarks
        WHERE id = @id
      `);

    res.json({ message: 'Entry updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE entry
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM payroll_entries WHERE id = @id');
    res.json({ message: 'Entry deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
