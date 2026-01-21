const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all custom columns
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT * FROM custom_columns WHERE is_active = 1 ORDER BY name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create custom column
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const { name, column_type, description } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('name', sql.NVarChar, name)
      .input('column_type', sql.NVarChar, column_type)
      .input('description', sql.NVarChar, description || null)
      .query(`
        INSERT INTO custom_columns (id, name, column_type, description, is_active, created_at)
        VALUES (@id, @name, @column_type, @description, 1, GETDATE())
      `);

    res.status(201).json({ id, message: 'Column created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update custom column
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const { name, column_type, description, is_active } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('name', sql.NVarChar, name)
      .input('column_type', sql.NVarChar, column_type)
      .input('description', sql.NVarChar, description || null)
      .input('is_active', sql.Bit, is_active !== false)
      .query(`
        UPDATE custom_columns SET name = @name, column_type = @column_type, description = @description, is_active = @is_active
        WHERE id = @id
      `);

    res.json({ message: 'Column updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET custom column values for employee/month
router.get('/values', async (req, res) => {
  try {
    const { employee_id, month, year } = req.query;
    const pool = await getConnection();
    
    const result = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('month', sql.Int, parseInt(month))
      .input('year', sql.Int, parseInt(year))
      .query(`
        SELECT ccv.*, cc.name as column_name, cc.column_type
        FROM custom_column_values ccv
        LEFT JOIN custom_columns cc ON ccv.column_id = cc.id
        WHERE ccv.employee_id = @employee_id AND ccv.month = @month AND ccv.year = @year
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST upsert custom column value
router.post('/values', async (req, res) => {
  try {
    const pool = await getConnection();
    const { employee_id, column_id, month, year, amount, remarks } = req.body;

    const existing = await pool.request()
      .input('employee_id', sql.UniqueIdentifier, employee_id)
      .input('column_id', sql.UniqueIdentifier, column_id)
      .input('month', sql.Int, month)
      .input('year', sql.Int, year)
      .query(`
        SELECT id FROM custom_column_values 
        WHERE employee_id = @employee_id AND column_id = @column_id AND month = @month AND year = @year
      `);

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('id', sql.UniqueIdentifier, existing.recordset[0].id)
        .input('amount', sql.Decimal(18, 2), amount || 0)
        .input('remarks', sql.NVarChar, remarks || null)
        .query('UPDATE custom_column_values SET amount = @amount, remarks = @remarks, updated_at = GETDATE() WHERE id = @id');
      res.json({ message: 'Value updated' });
    } else {
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('employee_id', sql.UniqueIdentifier, employee_id)
        .input('column_id', sql.UniqueIdentifier, column_id)
        .input('month', sql.Int, month)
        .input('year', sql.Int, year)
        .input('amount', sql.Decimal(18, 2), amount || 0)
        .input('remarks', sql.NVarChar, remarks || null)
        .query(`
          INSERT INTO custom_column_values (id, employee_id, column_id, month, year, amount, remarks, created_at, updated_at)
          VALUES (@id, @employee_id, @column_id, @month, @year, @amount, @remarks, GETDATE(), GETDATE())
        `);
      res.status(201).json({ id, message: 'Value created' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
