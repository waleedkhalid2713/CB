const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET all EOBI settings
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT es.*, b.name as branch_name
      FROM eobi_settings es
      LEFT JOIN branches b ON es.branch_id = b.id
      WHERE es.is_active = 1
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET EOBI settings by branch
router.get('/branch/:branchId', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('branch_id', sql.UniqueIdentifier, req.params.branchId)
      .query('SELECT * FROM eobi_settings WHERE branch_id = @branch_id AND is_active = 1');
    res.json(result.recordset[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST/PUT upsert EOBI settings for branch
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const {
      branch_id, employee_rate, employer_rate, minimum_wage,
      retirement_age_male, retirement_age_female
    } = req.body;

    const existing = await pool.request()
      .input('branch_id', sql.UniqueIdentifier, branch_id)
      .query('SELECT id FROM eobi_settings WHERE branch_id = @branch_id');

    if (existing.recordset.length > 0) {
      await pool.request()
        .input('id', sql.UniqueIdentifier, existing.recordset[0].id)
        .input('employee_rate', sql.Decimal(5, 2), employee_rate || 1)
        .input('employer_rate', sql.Decimal(5, 2), employer_rate || 5)
        .input('minimum_wage', sql.Decimal(18, 2), minimum_wage || 40000)
        .input('retirement_age_male', sql.Int, retirement_age_male || 60)
        .input('retirement_age_female', sql.Int, retirement_age_female || 55)
        .query(`
          UPDATE eobi_settings SET
            employee_rate = @employee_rate, employer_rate = @employer_rate,
            minimum_wage = @minimum_wage, retirement_age_male = @retirement_age_male,
            retirement_age_female = @retirement_age_female, updated_at = GETDATE()
          WHERE id = @id
        `);
      res.json({ message: 'EOBI settings updated' });
    } else {
      const id = uuidv4();
      await pool.request()
        .input('id', sql.UniqueIdentifier, id)
        .input('branch_id', sql.UniqueIdentifier, branch_id)
        .input('employee_rate', sql.Decimal(5, 2), employee_rate || 1)
        .input('employer_rate', sql.Decimal(5, 2), employer_rate || 5)
        .input('minimum_wage', sql.Decimal(18, 2), minimum_wage || 40000)
        .input('retirement_age_male', sql.Int, retirement_age_male || 60)
        .input('retirement_age_female', sql.Int, retirement_age_female || 55)
        .query(`
          INSERT INTO eobi_settings (id, branch_id, employee_rate, employer_rate, minimum_wage, retirement_age_male, retirement_age_female, is_active, created_at, updated_at)
          VALUES (@id, @branch_id, @employee_rate, @employer_rate, @minimum_wage, @retirement_age_male, @retirement_age_female, 1, GETDATE(), GETDATE())
        `);
      res.status(201).json({ id, message: 'EOBI settings created' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
