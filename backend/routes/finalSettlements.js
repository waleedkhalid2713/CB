const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all settlements with full employee data
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT fs.*, 
             e.name as employee_name, 
             e.employee_id as employee_code,
             e.cnic, 
             e.employment_status, 
             e.inactive_reason, 
             e.date_of_joining,
             e.base_salary,
             e.house_rent_allowance,
             e.medical_allowance,
             e.conveyance_allowance,
             e.special_allowance,
             e.pf_enabled,
             e.pf_percentage,
             b.name as branch_name
      FROM final_settlements fs
      LEFT JOIN employees e ON fs.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE fs.settlement_processed = 1
        OR e.employment_status IS NULL
        OR e.employment_status <> 'Active'
      ORDER BY fs.created_at DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET settlement for employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, req.params.employeeId)
      .query('SELECT * FROM final_settlements WHERE employee_id = @employee_id');
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create settlement
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const { employee_id, settlement_date, reason } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('settlement_date', sql.Date, settlement_date || null)
      .input('reason', sql.NVarChar, reason || null)
      .query(`
        INSERT INTO final_settlements (
          id, employee_id, settlement_date, reason, status,
          settlement_processed, pf_processed, created_at
        ) VALUES (
          @id, @employee_id, @settlement_date, @reason, 'Pending', 0, 0, GETDATE()
        )
      `);

    res.status(201).json({ id, message: 'Settlement created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST sync inactive employees
router.post('/sync', async (req, res) => {
  try {
    const pool = await getConnection();
    const { employees } = req.body;
    
    if (!employees || employees.length === 0) {
      return res.json({ count: 0 });
    }
    
    let insertedCount = 0;
    for (const emp of employees) {
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('employee_id', sql.UniqueIdentifier, emp.id)
        .input('reason', sql.NVarChar, emp.inactive_reason || emp.employment_status || null)
        .query(`
          INSERT INTO final_settlements (
            id, employee_id, reason, status,
            settlement_processed, pf_processed, created_at
          ) VALUES (
            @id, @employee_id, @reason, 'Pending', 0, 0, GETDATE()
          )
        `);
      insertedCount++;
    }
    
    res.json({ count: insertedCount });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT process settlement
router.put('/:id/process', async (req, res) => {
  try {
    const pool = await getConnection();
    const {
      worked_days_final, pro_rated_salary, pro_rated_allowances,
      security_refund_total, gross_additions, gross_deductions,
      final_amount, confirmation_text, remarks,
      pf_employee_total, pf_employer_total, pf_loan_deduction, pf_other_deductions
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('worked_days_final', sql.Decimal(10, 2), worked_days_final || 0)
      .input('pro_rated_salary', sql.Decimal(18, 2), pro_rated_salary || 0)
      .input('pro_rated_allowances', sql.Decimal(18, 2), pro_rated_allowances || 0)
      .input('security_refund_total', sql.Decimal(18, 2), security_refund_total || 0)
      .input('gross_additions', sql.Decimal(18, 2), gross_additions || 0)
      .input('gross_deductions', sql.Decimal(18, 2), gross_deductions || 0)
      .input('final_amount', sql.Decimal(18, 2), final_amount || 0)
      .input('confirmation_text', sql.NVarChar, confirmation_text || null)
      .input('remarks', sql.NVarChar, remarks || null)
      .input('pf_employee_total', sql.Decimal(18, 2), pf_employee_total || 0)
      .input('pf_employer_total', sql.Decimal(18, 2), pf_employer_total || 0)
      .input('pf_loan_deduction', sql.Decimal(18, 2), pf_loan_deduction || 0)
      .input('pf_other_deductions', sql.Decimal(18, 2), pf_other_deductions || 0)
      .query(`
        UPDATE final_settlements SET
          worked_days_final = @worked_days_final, pro_rated_salary = @pro_rated_salary,
          pro_rated_allowances = @pro_rated_allowances, security_refund_total = @security_refund_total,
          gross_additions = @gross_additions, gross_deductions = @gross_deductions,
          final_amount = @final_amount, confirmation_text = @confirmation_text,
          remarks = @remarks, pf_employee_total = @pf_employee_total,
          pf_employer_total = @pf_employer_total, pf_loan_deduction = @pf_loan_deduction,
          pf_other_deductions = @pf_other_deductions,
          settlement_processed = 1, pf_processed = 1,
          status = 'Processed', processed_at = GETDATE(),
          settlement_date = CAST(GETDATE() AS DATE)
        WHERE id = @id
      `);

    // Fetch and return the updated record
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('SELECT * FROM final_settlements WHERE id = @id');

    res.json(result.recordset[0] || { message: 'Settlement processed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT reset settlement to pending
router.put('/:id/reset', async (req, res) => {
  try {
    const pool = await getConnection();
    
    // First delete any security refund logs
    await pool.request()
      .input('settlement_id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM security_refund_log WHERE final_settlement_id = @settlement_id');

    // Reset settlement to pending state
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query(`
        UPDATE final_settlements SET
          status = 'Pending',
          settlement_processed = 0,
          pf_processed = 0,
          final_amount = NULL,
          settlement_date = NULL,
          processed_at = NULL,
          pro_rated_salary = 0,
          pro_rated_allowances = 0,
          security_refund_total = 0,
          gross_additions = 0,
          gross_deductions = 0,
          worked_days_final = 0,
          pf_employee_total = 0,
          pf_employer_total = 0,
          pf_loan_deduction = 0,
          pf_other_deductions = 0,
          confirmation_text = NULL,
          remarks = NULL
        WHERE id = @id
      `);

    res.json({ message: 'Settlement reset to pending' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update settlement
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const updates = req.body;
    
    // Build dynamic update query
    const updateFields = [];
    const request = pool.request().input('id', sql.UniqueIdentifier, req.params.id);
    
    if (updates.status !== undefined) {
      updateFields.push('status = @status');
      request.input('status', sql.NVarChar, updates.status);
    }
    if (updates.reason !== undefined) {
      updateFields.push('reason = @reason');
      request.input('reason', sql.NVarChar, updates.reason);
    }
    if (updates.settlement_date !== undefined) {
      updateFields.push('settlement_date = @settlement_date');
      request.input('settlement_date', sql.Date, updates.settlement_date);
    }
    
    if (updateFields.length > 0) {
      await request.query(`UPDATE final_settlements SET ${updateFields.join(', ')} WHERE id = @id`);
    }

    res.json({ message: 'Settlement updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE settlement
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    
    // First delete any security refund logs
    await pool.request()
      .input('settlement_id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM security_refund_log WHERE final_settlement_id = @settlement_id');
    
    // Then delete the settlement
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM final_settlements WHERE id = @id');
    res.json({ message: 'Settlement deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
