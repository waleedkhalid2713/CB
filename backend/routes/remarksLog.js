const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET remarks for employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, req.params.employeeId)
      .query(`
        SELECT * FROM remarks_log 
        WHERE employee_id = @employee_id 
        ORDER BY created_at DESC
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET remarks by month/year
router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const pool = await getConnection();
    
    const result = await pool.request()
      .input('month', sql.Int, parseInt(month))
      .input('year', sql.Int, parseInt(year))
      .query(`
        SELECT rl.*, e.name as employee_name
        FROM remarks_log rl
        LEFT JOIN employees e ON rl.employee_id = e.id
        WHERE rl.month = @month AND rl.year = @year
        ORDER BY rl.created_at DESC
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create remark
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const {
      employee_id, action_type, field_name, old_value, new_value,
      remarks, month, year, created_by
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('action_type', sql.NVarChar, action_type)
      .input('field_name', sql.NVarChar, field_name || null)
      .input('old_value', sql.NVarChar, old_value || null)
      .input('new_value', sql.NVarChar, new_value || null)
      .input('remarks', sql.NVarChar, remarks)
      .input('month', sql.Int, month || null)
      .input('year', sql.Int, year || null)
      .input('created_by', sql.NVarChar, created_by || null)
      .query(`
        INSERT INTO remarks_log (
          id, employee_id, action_type, field_name, old_value, new_value,
          remarks, month, year, created_by, created_at
        ) VALUES (
          @id, @employee_id, @action_type, @field_name, @old_value, @new_value,
          @remarks, @month, @year, @created_by, GETDATE()
        )
      `);

    res.status(201).json({ id, message: 'Remark logged' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
