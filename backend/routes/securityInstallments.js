const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all active installments
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT si.*, e.name as employee_name, e.employee_id as employee_code
      FROM security_installments si
      LEFT JOIN employees e ON si.employee_id = e.id
      WHERE si.is_active = 1
      ORDER BY e.name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET installments for employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, req.params.employeeId)
      .query(`
        SELECT * FROM security_installments 
        WHERE employee_id = @employee_id AND is_active = 1
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create installment plan
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const {
      employee_id, total_amount, monthly_amount, installment_count,
      start_month, start_year, reason
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('total_amount', sql.Decimal(18, 2), total_amount)
      .input('monthly_amount', sql.Decimal(18, 2), monthly_amount)
      .input('installment_count', sql.Int, installment_count || 6)
      .input('start_month', sql.Int, start_month)
      .input('start_year', sql.Int, start_year)
      .input('reason', sql.NVarChar(sql.MAX), reason || null)
      .query(`
        INSERT INTO security_installments (
          id, employee_id, total_amount, monthly_amount, installment_count,
          installments_paid, skipped_months, start_month, start_year, reason, is_active, created_at, updated_at
        ) VALUES (
          @id, @employee_id, @total_amount, @monthly_amount, @installment_count,
          0, 0, @start_month, @start_year, @reason, 1, GETDATE(), GETDATE()
        )
      `);

    res.status(201).json({ id, message: 'Installment plan created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update installment (e.g., increment paid)
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const { installments_paid, skipped_months, is_active } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('installments_paid', sql.Int, installments_paid)
      .input('skipped_months', sql.Int, skipped_months || 0)
      .input('is_active', sql.Bit, is_active !== false)
      .query(`
        UPDATE security_installments SET
          installments_paid = @installments_paid, skipped_months = @skipped_months,
          is_active = @is_active, updated_at = GETDATE()
        WHERE id = @id
      `);

    res.json({ message: 'Installment updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT deactivate installment
router.put('/:id/deactivate', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('UPDATE security_installments SET is_active = 0, updated_at = GETDATE() WHERE id = @id');
    res.json({ message: 'Installment deactivated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
