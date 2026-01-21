/**
 * Unified Installments Routes
 * Handles security, PF loan, and advance installments
 */
const express = require('express');
const router = express.Router();
const dbFactory = require('../config/dbFactory');

// ============ SECURITY INSTALLMENTS ============
router.get('/security', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT si.*, e.name as employee_name, e.employee_id as employee_code
      FROM security_installments si
      LEFT JOIN employees e ON si.employee_id = e.id
      WHERE si.is_active = 1
      ORDER BY si.created_at DESC
    `);
    res.json(result);
  } catch (error) {
    console.error('Error fetching security installments:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/security/employee/:employeeId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM security_installments 
      WHERE employee_id = @employeeId AND is_active = 1
    `, { employeeId: req.params.employeeId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/security', async (req, res) => {
  try {
    const { employee_id, total_amount, installment_count, start_month, start_year, reason } = req.body;
    const monthly_amount = Math.ceil(total_amount / installment_count);
    
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      INSERT INTO security_installments (employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason, installments_paid, skipped_months, is_active)
      OUTPUT INSERTED.*
      VALUES (@employee_id, @total_amount, @monthly_amount, @installment_count, @start_month, @start_year, @reason, 0, 0, 1)
    `, { employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/security/:id', async (req, res) => {
  try {
    const { installments_paid, skipped_months, is_active } = req.body;
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      UPDATE security_installments 
      SET installments_paid = COALESCE(@installments_paid, installments_paid),
          skipped_months = COALESCE(@skipped_months, skipped_months),
          is_active = COALESCE(@is_active, is_active),
          updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id, installments_paid, skipped_months, is_active });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/security/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.queryOne(`
      UPDATE security_installments SET is_active = 0, updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PF LOAN INSTALLMENTS ============
router.get('/pf-loan', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT pl.*, e.name as employee_name, e.employee_id as employee_code
      FROM pf_loan_installments pl
      LEFT JOIN employees e ON pl.employee_id = e.id
      WHERE pl.is_active = 1
      ORDER BY pl.created_at DESC
    `);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/pf-loan/employee/:employeeId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM pf_loan_installments 
      WHERE employee_id = @employeeId AND is_active = 1
    `, { employeeId: req.params.employeeId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/pf-loan', async (req, res) => {
  try {
    const { employee_id, total_amount, installment_count, start_month, start_year, reason } = req.body;
    const monthly_amount = Math.ceil(total_amount / installment_count);
    
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      INSERT INTO pf_loan_installments (employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason, installments_paid, skipped_months, is_active)
      OUTPUT INSERTED.*
      VALUES (@employee_id, @total_amount, @monthly_amount, @installment_count, @start_month, @start_year, @reason, 0, 0, 1)
    `, { employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/pf-loan/:id', async (req, res) => {
  try {
    const { installments_paid, skipped_months, is_active } = req.body;
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      UPDATE pf_loan_installments 
      SET installments_paid = COALESCE(@installments_paid, installments_paid),
          skipped_months = COALESCE(@skipped_months, skipped_months),
          is_active = COALESCE(@is_active, is_active),
          updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id, installments_paid, skipped_months, is_active });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/pf-loan/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.queryOne(`
      UPDATE pf_loan_installments SET is_active = 0, updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ADVANCE INSTALLMENTS ============
router.get('/advance', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT ai.*, e.name as employee_name, e.employee_id as employee_code
      FROM advance_installments ai
      LEFT JOIN employees e ON ai.employee_id = e.id
      WHERE ai.is_active = 1
      ORDER BY ai.created_at DESC
    `);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/advance/employee/:employeeId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM advance_installments 
      WHERE employee_id = @employeeId AND is_active = 1
    `, { employeeId: req.params.employeeId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/advance', async (req, res) => {
  try {
    const { employee_id, total_amount, installment_count, start_month, start_year, reason } = req.body;
    const monthly_amount = Math.ceil(total_amount / installment_count);
    
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      INSERT INTO advance_installments (employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason, installments_paid, skipped_months, is_active)
      OUTPUT INSERTED.*
      VALUES (@employee_id, @total_amount, @monthly_amount, @installment_count, @start_month, @start_year, @reason, 0, 0, 1)
    `, { employee_id, total_amount, monthly_amount, installment_count, start_month, start_year, reason });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/advance/:id', async (req, res) => {
  try {
    const { installments_paid, skipped_months, is_active } = req.body;
    const provider = dbFactory.getProvider();
    const result = await provider.queryOne(`
      UPDATE advance_installments 
      SET installments_paid = COALESCE(@installments_paid, installments_paid),
          skipped_months = COALESCE(@skipped_months, skipped_months),
          is_active = COALESCE(@is_active, is_active),
          updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id, installments_paid, skipped_months, is_active });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/advance/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.queryOne(`
      UPDATE advance_installments SET is_active = 0, updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ SKIP LOG ============
router.get('/skip-log', async (req, res) => {
  try {
    const { planType, planId } = req.query;
    const provider = dbFactory.getProvider();
    
    let query = `
      SELECT isl.*, e.name as employee_name
      FROM installment_skip_log isl
      LEFT JOIN employees e ON isl.employee_id = e.id
      WHERE 1=1
    `;
    const params = {};
    
    if (planType) {
      query += ` AND isl.plan_type = @planType`;
      params.planType = planType;
    }
    if (planId) {
      query += ` AND isl.plan_id = @planId`;
      params.planId = planId;
    }
    
    query += ` ORDER BY isl.created_at DESC`;
    
    const result = await provider.query(query, params);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/skip-log', async (req, res) => {
  try {
    const { plan_id, plan_type, employee_id, skip_month, skip_year, reason, created_by } = req.body;
    const provider = dbFactory.getProvider();
    
    const result = await provider.queryOne(`
      INSERT INTO installment_skip_log (plan_id, plan_type, employee_id, skip_month, skip_year, reason, created_by)
      OUTPUT INSERTED.*
      VALUES (@plan_id, @plan_type, @employee_id, @skip_month, @skip_year, @reason, @created_by)
    `, { plan_id, plan_type, employee_id, skip_month, skip_year, reason, created_by });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/skip-log/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.execute(`DELETE FROM installment_skip_log WHERE id = @id`, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
