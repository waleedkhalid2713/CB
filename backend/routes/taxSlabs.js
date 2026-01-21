const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all tax slabs
router.get('/', async (req, res) => {
  try {
    const { fiscal_year } = req.query;
    const pool = await getConnection();
    
    let query = 'SELECT * FROM tax_slabs WHERE is_active = 1';
    if (fiscal_year) {
      query += ' AND fiscal_year = @fiscal_year';
    }
    query += ' ORDER BY sort_order, min_income';

    const request = pool.request();
    if (fiscal_year) request.input('fiscal_year', sql.NVarChar, fiscal_year);
    
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create tax slab
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const { fiscal_year, min_income, max_income, fixed_tax, rate, exceeding, sort_order } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('fiscal_year', sql.NVarChar, fiscal_year)
      .input('min_income', sql.Decimal(18, 2), min_income)
      .input('max_income', sql.Decimal(18, 2), max_income || null)
      .input('fixed_tax', sql.Decimal(18, 2), fixed_tax || 0)
      .input('rate', sql.Decimal(5, 2), rate || 0)
      .input('exceeding', sql.Decimal(18, 2), exceeding || 0)
      .input('sort_order', sql.Int, sort_order || 0)
      .query(`
        INSERT INTO tax_slabs (id, fiscal_year, min_income, max_income, fixed_tax, rate, exceeding, sort_order, is_active, created_at)
        VALUES (@id, @fiscal_year, @min_income, @max_income, @fixed_tax, @rate, @exceeding, @sort_order, 1, GETDATE())
      `);

    res.status(201).json({ id, message: 'Tax slab created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update tax slab
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const { min_income, max_income, fixed_tax, rate, exceeding, sort_order } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('min_income', sql.Decimal(18, 2), min_income)
      .input('max_income', sql.Decimal(18, 2), max_income || null)
      .input('fixed_tax', sql.Decimal(18, 2), fixed_tax || 0)
      .input('rate', sql.Decimal(5, 2), rate || 0)
      .input('exceeding', sql.Decimal(18, 2), exceeding || 0)
      .input('sort_order', sql.Int, sort_order || 0)
      .query(`
        UPDATE tax_slabs SET 
          min_income = @min_income, max_income = @max_income, fixed_tax = @fixed_tax,
          rate = @rate, exceeding = @exceeding, sort_order = @sort_order
        WHERE id = @id
      `);

    res.json({ message: 'Tax slab updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST bulk upsert tax slabs
router.post('/bulk', async (req, res) => {
  try {
    const pool = await getConnection();
    const { slabs } = req.body;

    for (const slab of slabs) {
      if (slab.id) {
        await pool.request()
          .input('id', sql.UniqueIdentifier, slab.id)
          .input('min_income', sql.Decimal(18, 2), slab.min_income)
          .input('max_income', sql.Decimal(18, 2), slab.max_income || null)
          .input('fixed_tax', sql.Decimal(18, 2), slab.fixed_tax || 0)
          .input('rate', sql.Decimal(5, 2), slab.rate || 0)
          .input('exceeding', sql.Decimal(18, 2), slab.exceeding || 0)
          .query(`
            UPDATE tax_slabs SET min_income = @min_income, max_income = @max_income,
            fixed_tax = @fixed_tax, rate = @rate, exceeding = @exceeding WHERE id = @id
          `);
      } else {
        const id = uuidv4();
        await pool.request()
          .input('id', sql.UniqueIdentifier, id)
          .input('fiscal_year', sql.NVarChar, slab.fiscal_year)
          .input('min_income', sql.Decimal(18, 2), slab.min_income)
          .input('max_income', sql.Decimal(18, 2), slab.max_income || null)
          .input('fixed_tax', sql.Decimal(18, 2), slab.fixed_tax || 0)
          .input('rate', sql.Decimal(5, 2), slab.rate || 0)
          .input('exceeding', sql.Decimal(18, 2), slab.exceeding || 0)
          .input('sort_order', sql.Int, slab.sort_order || 0)
          .query(`
            INSERT INTO tax_slabs (id, fiscal_year, min_income, max_income, fixed_tax, rate, exceeding, sort_order, is_active, created_at)
            VALUES (@id, @fiscal_year, @min_income, @max_income, @fixed_tax, @rate, @exceeding, @sort_order, 1, GETDATE())
          `);
      }
    }

    res.json({ message: 'Tax slabs updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE tax slab
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM tax_slabs WHERE id = @id');
    res.json({ message: 'Tax slab deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
