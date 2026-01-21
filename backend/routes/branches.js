const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all branches
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT * FROM branches WHERE is_active = 1 ORDER BY name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single branch
router.get('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('SELECT * FROM branches WHERE id = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Branch not found' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create branch
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const { name, code, is_active } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('name', sql.NVarChar, name)
      .input('code', sql.NVarChar, code || null)
      .input('is_active', sql.Bit, is_active !== false)
      .query(`
        INSERT INTO branches (id, name, code, is_active, created_at, updated_at)
        VALUES (@id, @name, @code, @is_active, GETDATE(), GETDATE())
      `);

    res.status(201).json({ id, message: 'Branch created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update branch
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const { name, code, is_active } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('name', sql.NVarChar, name)
      .input('code', sql.NVarChar, code || null)
      .input('is_active', sql.Bit, is_active !== false)
      .query(`
        UPDATE branches SET name = @name, code = @code, is_active = @is_active, updated_at = GETDATE()
        WHERE id = @id
      `);

    res.json({ message: 'Branch updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE branch
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM branches WHERE id = @id');
    res.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
