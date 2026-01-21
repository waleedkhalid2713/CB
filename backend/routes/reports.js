const express = require('express');
const router = express.Router();
const { getConnection, sql } = require('../config/database');

// GET all payroll runs
router.get('/payroll-runs', async (req, res) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query(`
        SELECT * FROM payroll_runs
        ORDER BY year DESC, month DESC
      `);
    res.json(result.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET payroll entries with employee/branch data for reports
router.get('/payroll-entries', async (req, res) => {
  try {
    const { month, year, branchId, employeeId, categoryId } = req.query;
    const pool = await getConnection();
    
    // Build dynamic query
    let query = `
      SELECT 
        pe.*,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id, e.category_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code,
        c.id as cat_id, c.name as category_name,
        pr.month as run_month, pr.year as run_year, pr.status as run_status
      FROM payroll_entries pe
      LEFT JOIN employees e ON pe.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      LEFT JOIN salary_categories c ON e.category_id = c.id
      LEFT JOIN payroll_runs pr ON pe.payroll_run_id = pr.id
      WHERE 1=1
    `;
    
    const request = pool.request();
    
    if (month && year) {
      query += ' AND pr.month = @month AND pr.year = @year';
      request.input('month', sql.Int, parseInt(month));
      request.input('year', sql.Int, parseInt(year));
    } else if (year) {
      query += ' AND pr.year = @year';
      request.input('year', sql.Int, parseInt(year));
    }
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND pe.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    if (categoryId) {
      query += ' AND e.category_id = @categoryId';
      request.input('categoryId', sql.UniqueIdentifier, categoryId);
    }
    
    query += ' ORDER BY e.name';
    
    const result = await request.query(query);
    
    // Transform to match frontend expected format
    const entries = result.recordset.map(row => ({
      ...row,
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        category_id: row.category_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null,
        category: row.cat_id ? {
          id: row.cat_id,
          name: row.category_name
        } : null
      },
      payroll_run: {
        month: row.run_month,
        year: row.run_year,
        status: row.run_status
      }
    }));
    
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET security installments for reports
router.get('/security-installments', async (req, res) => {
  try {
    const { branchId, employeeId } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT 
        si.*,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code
      FROM security_installments si
      LEFT JOIN employees e ON si.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE si.is_active = 1
    `;
    
    const request = pool.request();
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND si.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    query += ' ORDER BY e.name';
    
    const result = await request.query(query);
    
    const data = result.recordset.map(row => ({
      ...row,
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null
      }
    }));
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET PF loan installments for reports
router.get('/pf-loan-installments', async (req, res) => {
  try {
    const { branchId, employeeId } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT 
        pf.*,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code
      FROM pf_loan_installments pf
      LEFT JOIN employees e ON pf.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE pf.is_active = 1
    `;
    
    const request = pool.request();
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND pf.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    query += ' ORDER BY e.name';
    
    const result = await request.query(query);
    
    const data = result.recordset.map(row => ({
      ...row,
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null
      }
    }));
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET advance installments for reports
router.get('/advance-installments', async (req, res) => {
  try {
    const { branchId, employeeId } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT 
        ai.*,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code
      FROM advance_installments ai
      LEFT JOIN employees e ON ai.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE ai.is_active = 1
    `;
    
    const request = pool.request();
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND ai.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    query += ' ORDER BY e.name';
    
    const result = await request.query(query);
    
    const data = result.recordset.map(row => ({
      ...row,
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null
      }
    }));
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET custom column values for reports
router.get('/custom-column-values', async (req, res) => {
  try {
    const { month, year, branchId, employeeId } = req.query;
    const pool = await getConnection();
    
    let query = `
      SELECT 
        ccv.*,
        cc.id as col_id, cc.name as col_name, cc.column_type, cc.description,
        e.id as emp_id, e.employee_id as emp_code, e.name as emp_name, 
        e.designation, e.branch_id,
        b.id as branch_id, b.name as branch_name, b.code as branch_code
      FROM custom_column_values ccv
      LEFT JOIN custom_columns cc ON ccv.column_id = cc.id
      LEFT JOIN employees e ON ccv.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE 1=1
    `;
    
    const request = pool.request();
    
    if (month && year) {
      query += ' AND ccv.month = @month AND ccv.year = @year';
      request.input('month', sql.Int, parseInt(month));
      request.input('year', sql.Int, parseInt(year));
    } else if (year) {
      query += ' AND ccv.year = @year';
      request.input('year', sql.Int, parseInt(year));
    }
    
    if (branchId) {
      query += ' AND e.branch_id = @branchId';
      request.input('branchId', sql.UniqueIdentifier, branchId);
    }
    
    if (employeeId) {
      query += ' AND ccv.employee_id = @employeeId';
      request.input('employeeId', sql.UniqueIdentifier, employeeId);
    }
    
    query += ' ORDER BY e.name, cc.name';
    
    const result = await request.query(query);
    
    const data = result.recordset.map(row => ({
      ...row,
      column: {
        id: row.col_id,
        name: row.col_name,
        column_type: row.column_type,
        description: row.description
      },
      employee: {
        id: row.emp_id,
        employee_id: row.emp_code,
        name: row.emp_name,
        designation: row.designation,
        branch_id: row.branch_id,
        branch: row.branch_id ? {
          id: row.branch_id,
          name: row.branch_name,
          code: row.branch_code
        } : null
      }
    }));
    
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
