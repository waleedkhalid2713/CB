const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// GET active employees only - MUST be before /:id route
router.get('/status/active', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT e.*, b.name as branch_name, c.name as category_name
      FROM employees e
      LEFT JOIN branches b ON e.branch_id = b.id
      LEFT JOIN salary_categories c ON e.category_id = c.id
      WHERE e.employment_status = 'Active'
      ORDER BY e.name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET inactive employees only - MUST be before /:id route
// Only returns employees with specific inactive statuses: Resigned, Terminated, Contract Expired, Other
router.get('/status/inactive', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT e.id, e.name, e.employee_id, e.employment_status, e.inactive_reason
      FROM employees e
      WHERE e.employment_status IN ('Resigned', 'Terminated', 'Contract Expired', 'Other')
      ORDER BY e.name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET all employees
router.get('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT e.*, b.name as branch_name, c.name as category_name
      FROM employees e
      LEFT JOIN branches b ON e.branch_id = b.id
      LEFT JOIN salary_categories c ON e.category_id = c.id
      ORDER BY e.name
    `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single employee
router.get('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query(`
        SELECT e.*, b.name as branch_name, c.name as category_name
        FROM employees e
        LEFT JOIN branches b ON e.branch_id = b.id
        LEFT JOIN salary_categories c ON e.category_id = c.id
        WHERE e.id = @id
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create employee

// POST create employee
router.post('/', async (req, res) => {
  try {
    const pool = await getConnection();
    const id = uuidv4();
    const {
      employee_id, name, cnic, date_of_joining, date_of_birth, gender,
      branch_id, category_id, designation, employment_status,
      base_salary, house_rent_allowance, medical_allowance,
      conveyance_allowance, special_allowance, rebate_status,
      rebate_percentage, advance_tax_paid, pf_enabled, pf_percentage,
      bank_name, account_number, iban, email, phone,
      inactive_reason, inactive_reason_details
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, id)
      .input('employee_id', sql.NVarChar, employee_id)
      .input('name', sql.NVarChar, name)
      .input('cnic', sql.NVarChar, cnic)
      .input('date_of_joining', sql.Date, date_of_joining)
      .input('date_of_birth', sql.Date, date_of_birth || null)
      .input('gender', sql.NVarChar, gender || 'Male')
      .input('branch_id', sql.UniqueIdentifier, branch_id || null)
      .input('category_id', sql.UniqueIdentifier, category_id || null)
      .input('designation', sql.NVarChar, designation || null)
      .input('employment_status', sql.NVarChar, employment_status || 'Active')
      .input('base_salary', sql.Decimal(18, 2), base_salary || 0)
      .input('house_rent_allowance', sql.Decimal(18, 2), house_rent_allowance || 0)
      .input('medical_allowance', sql.Decimal(18, 2), medical_allowance || 0)
      .input('conveyance_allowance', sql.Decimal(18, 2), conveyance_allowance || 0)
      .input('special_allowance', sql.Decimal(18, 2), special_allowance || 0)
      .input('rebate_status', sql.Bit, rebate_status || false)
      .input('rebate_percentage', sql.Decimal(5, 2), rebate_percentage || 25)
      .input('advance_tax_paid', sql.Decimal(18, 2), advance_tax_paid || 0)
      .input('pf_enabled', sql.Bit, pf_enabled || false)
      .input('pf_percentage', sql.Decimal(5, 2), pf_percentage || 8.33)
      .input('bank_name', sql.NVarChar, bank_name || null)
      .input('account_number', sql.NVarChar, account_number || null)
      .input('iban', sql.NVarChar, iban || null)
      .input('email', sql.NVarChar, email || null)
      .input('phone', sql.NVarChar, phone || null)
      .input('inactive_reason', sql.NVarChar, inactive_reason || null)
      .input('inactive_reason_details', sql.NVarChar, inactive_reason_details || null)
      .query(`
        INSERT INTO employees (
          id, employee_id, name, cnic, date_of_joining, date_of_birth, gender,
          branch_id, category_id, designation, employment_status,
          base_salary, house_rent_allowance, medical_allowance,
          conveyance_allowance, special_allowance, rebate_status,
          rebate_percentage, advance_tax_paid, pf_enabled, pf_percentage,
          bank_name, account_number, iban, email, phone,
          inactive_reason, inactive_reason_details, created_at, updated_at
        ) VALUES (
          @id, @employee_id, @name, @cnic, @date_of_joining, @date_of_birth, @gender,
          @branch_id, @category_id, @designation, @employment_status,
          @base_salary, @house_rent_allowance, @medical_allowance,
          @conveyance_allowance, @special_allowance, @rebate_status,
          @rebate_percentage, @advance_tax_paid, @pf_enabled, @pf_percentage,
          @bank_name, @account_number, @iban, @email, @phone,
          @inactive_reason, @inactive_reason_details, GETDATE(), GETDATE()
        )
      `);

    res.status(201).json({ id, message: 'Employee created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update employee
router.put('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    const {
      employee_id, name, cnic, date_of_joining, date_of_birth, gender,
      branch_id, category_id, designation, employment_status,
      base_salary, house_rent_allowance, medical_allowance,
      conveyance_allowance, special_allowance, rebate_status,
      rebate_percentage, advance_tax_paid, pf_enabled, pf_percentage,
      bank_name, account_number, iban, email, phone,
      inactive_reason, inactive_reason_details
    } = req.body;

    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .input('employee_id', sql.NVarChar, employee_id)
      .input('name', sql.NVarChar, name)
      .input('cnic', sql.NVarChar, cnic)
      .input('date_of_joining', sql.Date, date_of_joining)
      .input('date_of_birth', sql.Date, date_of_birth || null)
      .input('gender', sql.NVarChar, gender || 'Male')
      .input('branch_id', sql.UniqueIdentifier, branch_id || null)
      .input('category_id', sql.UniqueIdentifier, category_id || null)
      .input('designation', sql.NVarChar, designation || null)
      .input('employment_status', sql.NVarChar, employment_status || 'Active')
      .input('base_salary', sql.Decimal(18, 2), base_salary || 0)
      .input('house_rent_allowance', sql.Decimal(18, 2), house_rent_allowance || 0)
      .input('medical_allowance', sql.Decimal(18, 2), medical_allowance || 0)
      .input('conveyance_allowance', sql.Decimal(18, 2), conveyance_allowance || 0)
      .input('special_allowance', sql.Decimal(18, 2), special_allowance || 0)
      .input('rebate_status', sql.Bit, rebate_status || false)
      .input('rebate_percentage', sql.Decimal(5, 2), rebate_percentage || 25)
      .input('advance_tax_paid', sql.Decimal(18, 2), advance_tax_paid || 0)
      .input('pf_enabled', sql.Bit, pf_enabled || false)
      .input('pf_percentage', sql.Decimal(5, 2), pf_percentage || 8.33)
      .input('bank_name', sql.NVarChar, bank_name || null)
      .input('account_number', sql.NVarChar, account_number || null)
      .input('iban', sql.NVarChar, iban || null)
      .input('email', sql.NVarChar, email || null)
      .input('phone', sql.NVarChar, phone || null)
      .input('inactive_reason', sql.NVarChar, inactive_reason || null)
      .input('inactive_reason_details', sql.NVarChar, inactive_reason_details || null)
      .query(`
        UPDATE employees SET
          employee_id = @employee_id, name = @name, cnic = @cnic,
          date_of_joining = @date_of_joining, date_of_birth = @date_of_birth,
          gender = @gender, branch_id = @branch_id, category_id = @category_id,
          designation = @designation, employment_status = @employment_status,
          base_salary = @base_salary, house_rent_allowance = @house_rent_allowance,
          medical_allowance = @medical_allowance, conveyance_allowance = @conveyance_allowance,
          special_allowance = @special_allowance, rebate_status = @rebate_status,
          rebate_percentage = @rebate_percentage, advance_tax_paid = @advance_tax_paid,
          pf_enabled = @pf_enabled, pf_percentage = @pf_percentage,
          bank_name = @bank_name, account_number = @account_number, iban = @iban,
          email = @email, phone = @phone, inactive_reason = @inactive_reason,
          inactive_reason_details = @inactive_reason_details, updated_at = GETDATE()
        WHERE id = @id
      `);

    res.json({ message: 'Employee updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE employee
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getConnection();
    await pool.request()
      .input('id', sql.UniqueIdentifier, req.params.id)
      .query('DELETE FROM employees WHERE id = @id');
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
