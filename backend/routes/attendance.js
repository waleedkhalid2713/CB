const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET attendance by month/year
router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT a.*, e.name as employee_name, e.employee_id as employee_code
      FROM attendance a
      LEFT JOIN employees e ON a.employee_id = e.id
    `;
    
    if (month && year) {
      query += ` WHERE a.month = @month AND a.year = @year`;
    }
    query += ` ORDER BY e.name`;

    const request = pool.request();
    if (month) request.input('month', sql.Int, parseInt(month));
    if (year) request.input('year', sql.Int, parseInt(year));
    
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET attendance for specific employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const { month, year } = req.query;
    const pool = await getConnection();
    
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, req.params.employeeId)
      .input('month', sql.Int, parseInt(month))
      .input('year', sql.Int, parseInt(year))
      .query(`
        SELECT * FROM attendance 
        WHERE employee_id = @employee_id AND month = @month AND year = @year
      `);
    
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST/PUT upsert attendance
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const { employee_id, month, year, worked_days, overtime_hours, remarks } = req.body;

    // Check if exists
    const existing = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('month', sql.Int, month)
      .input('year', sql.Int, year)
      .query(`
        SELECT id FROM attendance 
        WHERE employee_id = @employee_id AND month = @month AND year = @year
      `);

    if (existing.recordset.length > 0) {
      // Update
      await pool.request()
        .input('id', sql.UniqueIdentifier, existing.recordset[0].id)
        .input('worked_days', sql.Int, worked_days || 30)
        .input('overtime_hours', sql.Decimal(10, 2), overtime_hours || 0)
        .input('remarks', sql.NVarChar, remarks || null)
        .query(`
          UPDATE attendance SET 
            worked_days = @worked_days, overtime_hours = @overtime_hours, 
            remarks = @remarks, updated_at = GETDATE()
          WHERE id = @id
        `);
      res.json({ id: existing.recordset[0].id, message: 'Attendance updated' });
    } else {
      // Insert
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('employee_id', sql.UniqueIdentifier, employee_id)
        .input('month', sql.Int, month)
        .input('year', sql.Int, year)
        .input('worked_days', sql.Int, worked_days || 30)
        .input('overtime_hours', sql.Decimal(10, 2), overtime_hours || 0)
        .input('remarks', sql.NVarChar, remarks || null)
        .query(`
          INSERT INTO attendance (id, employee_id, month, year, worked_days, overtime_hours, remarks, created_at, updated_at)
          VALUES (@id, @employee_id, @month, @year, @worked_days, @overtime_hours, @remarks, GETDATE(), GETDATE())
        `);
      res.status(201).json({ id, message: 'Attendance created' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST bulk import attendance
router.post('/bulk', async (req, res) => {
  try {
    const pool = await getConnection();
    const { records } = req.body;
    
    for (const record of records) {
      const { employee_id, month, year, worked_days, overtime_hours } = record;
      
      const existing = await pool.request()
        .input('employee_id', sql.UniqueIdentifier, employee_id)
        .input('month', sql.Int, month)
        .input('year', sql.Int, year)
        .query(`
          SELECT id FROM attendance 
          WHERE employee_id = @employee_id AND month = @month AND year = @year
        `);

      if (existing.recordset.length > 0) {
        await pool.request()
          .input('id', sql.UniqueIdentifier, existing.recordset[0].id)
          .input('worked_days', sql.Int, worked_days || 30)
          .input('overtime_hours', sql.Decimal(10, 2), overtime_hours || 0)
          .query(`
            UPDATE attendance SET worked_days = @worked_days, overtime_hours = @overtime_hours, updated_at = GETDATE()
            WHERE id = @id
          `);
      } else {
        const id = uuidv4();
        await pool.request()
          .input('id', sql.UniqueIdentifier, id)
          .input('employee_id', sql.UniqueIdentifier, employee_id)
          .input('month', sql.Int, month)
          .input('year', sql.Int, year)
          .input('worked_days', sql.Int, worked_days || 30)
          .input('overtime_hours', sql.Decimal(10, 2), overtime_hours || 0)
          .query(`
            INSERT INTO attendance (id, employee_id, month, year, worked_days, overtime_hours, created_at, updated_at)
            VALUES (@id, @employee_id, @month, @year, @worked_days, @overtime_hours, GETDATE(), GETDATE())
          `);
      }
    }
    
    res.json({ message: `${records.length} attendance records imported` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE attendance
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM attendance WHERE id = @id');
    res.json({ message: 'Attendance deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
