const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all payroll runs
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT * FROM payroll_runs ORDER BY year DESC, month DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET payroll run by month/year
router.get('/period', async (req, res) => {
  try {
    const { month, year } = req.query;
    const pool = await getConnection();
    
    const result = await pool.request()
      .input('month', sql.Int, parseInt(month))
      .input('year', sql.Int, parseInt(year))
      .query(`
        SELECT * FROM payroll_runs WHERE month = @month AND year = @year
      `);
    
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single payroll run
router.get('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('SELECT * FROM payroll_runs WHERE id = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Payroll run not found' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create payroll run
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const { month, year, status, processed_by } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('month', sql.Int, month)
      .input('year', sql.Int, year)
      .input('status', sql.NVarChar, status || 'Draft')
      .input('processed_by', sql.NVarChar, processed_by || null)
      .query(`
        INSERT INTO payroll_runs (id, month, year, status, is_locked, total_employees, total_gross, total_deductions, total_net, processed_by, created_at)
        VALUES (@id, @month, @year, @status, 0, 0, 0, 0, 0, @processed_by, GETDATE())
      `);

    res.status(201).json({ id, message: 'Payroll run created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update payroll run
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const { status, is_locked, total_employees, total_gross, total_deductions, total_net, processed_at } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('status', sql.NVarChar, status)
      .input('is_locked', sql.Bit, is_locked || false)
      .input('total_employees', sql.Int, total_employees || 0)
      .input('total_gross', sql.Decimal(18, 2), total_gross || 0)
      .input('total_deductions', sql.Decimal(18, 2), total_deductions || 0)
      .input('total_net', sql.Decimal(18, 2), total_net || 0)
      .input('processed_at', sql.DateTime, processed_at || null)
      .query(`
        UPDATE payroll_runs SET 
          status = @status, is_locked = @is_locked, total_employees = @total_employees,
          total_gross = @total_gross, total_deductions = @total_deductions, 
          total_net = @total_net, processed_at = @processed_at
        WHERE id = @id
      `);

    res.json({ message: 'Payroll run updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT lock/unlock payroll
router.put('/:id/lock', async (req, res) => {
  try {
    const pool = await getConnection();
    const { is_locked } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('is_locked', sql.Bit, is_locked)
      .query('UPDATE payroll_runs SET is_locked = @is_locked WHERE id = @id');

    res.json({ message: is_locked ? 'Payroll locked' : 'Payroll unlocked' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE payroll run (cascade deletes entries)
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    
    // Check if locked
    const check = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('SELECT is_locked FROM payroll_runs WHERE id = @id');
    
    if (check.recordset[0]?.is_locked) {
      return res.status(400).json({ error: 'Cannot delete locked payroll' });
    }

    // Delete entries first
    await pool.request()
      .input('payroll_run_id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM payroll_entries WHERE payroll_run_id = @payroll_run_id');
    
    // Delete run
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM payroll_runs WHERE id = @id');

    res.json({ message: 'Payroll run deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
