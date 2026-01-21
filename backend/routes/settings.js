const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET payroll settings
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query('SELECT TOP 1 * FROM payroll_settings');
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST/PUT upsert settings
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const {
      fiscal_year, calculation_basis, pf_basis,
      social_security_rate, social_security_ceiling
    } = req.body;

    const existing = await pool.request().query('SELECT TOP 1 id FROM payroll_settings');
    let settingsId;

    if (existing.recordset.length > 0) {
      settingsId = existing.recordset[0].id;
      await pool.request()
        .input('id', sql.UniqueIdentifier, settingsId)
        .input('fiscal_year', sql.NVarChar, fiscal_year)
        .input('calculation_basis', sql.NVarChar, calculation_basis || 'Standard 30 Days')
        .input('pf_basis', sql.NVarChar, pf_basis || 'Gross')
        .input('social_security_rate', sql.Decimal(5, 2), social_security_rate || 6)
        .input('social_security_ceiling', sql.Decimal(18, 2), social_security_ceiling || 25000)
        .query(`
          UPDATE payroll_settings SET
            fiscal_year = @fiscal_year, calculation_basis = @calculation_basis,
            pf_basis = @pf_basis, social_security_rate = @social_security_rate,
            social_security_ceiling = @social_security_ceiling, updated_at = GETDATE()
          WHERE id = @id
        `);
    } else {
      settingsId = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, settingsId)
        .input('fiscal_year', sql.NVarChar, fiscal_year || '2025-26')
        .input('calculation_basis', sql.NVarChar, calculation_basis || 'Standard 30 Days')
        .input('pf_basis', sql.NVarChar, pf_basis || 'Gross')
        .input('social_security_rate', sql.Decimal(5, 2), social_security_rate || 6)
        .input('social_security_ceiling', sql.Decimal(18, 2), social_security_ceiling || 25000)
        .query(`
          INSERT INTO payroll_settings (id, fiscal_year, calculation_basis, pf_basis, social_security_rate, social_security_ceiling, created_at, updated_at)
          VALUES (@id, @fiscal_year, @calculation_basis, @pf_basis, @social_security_rate, @social_security_ceiling, GETDATE(), GETDATE())
        `);
    }

    // Return the saved settings
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, settingsId)
      .query('SELECT * FROM payroll_settings WHERE id = @id');
    
    res.json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET attendance config
router.get('/attendance-config', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query('SELECT TOP 1 * FROM attendance_config WHERE is_active = 1');
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST attendance config
router.post('/attendance-config', async (req, res) => {
  try {
    const pool = await getConnection();
    const { cut_off_date } = req.body;

    const existing = await pool.request().query('SELECT TOP 1 id FROM attendance_config WHERE is_active = 1');

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('id', sql.UniqueIdentifier, existing.recordset[0].id)
        .input('cut_off_date', sql.Int, cut_off_date || 25)
        .query('UPDATE attendance_config SET cut_off_date = @cut_off_date, updated_at = GETDATE() WHERE id = @id');
      res.json({ message: 'Config updated' });
    } else {
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('cut_off_date', sql.Int, cut_off_date || 25)
        .query(`
          INSERT INTO attendance_config (id, cut_off_date, is_active, created_at, updated_at)
          VALUES (@id, @cut_off_date, 1, GETDATE(), GETDATE())
        `);
      res.status(201).json({ id, message: 'Config created' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
