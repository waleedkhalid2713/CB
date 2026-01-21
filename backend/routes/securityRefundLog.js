/**
 * Security Refund Log Routes
 * Handles security deposit refund tracking for final settlements
 */
const express = require('express');
const router = express.Router();
const dbFactory = require('../config/dbFactory');

// GET all refund logs
router.get('/', async (req, res) => {
  try {
    const { employee_id, settlement_id } = req.query;
    const provider = dbFactory.getProvider();
    
    let query = `
      SELECT srl.*, e.name as employee_name, e.employee_id as employee_code
      FROM security_refund_log srl
      LEFT JOIN employees e ON srl.employee_id = e.id
      WHERE 1=1
    `;
    const params = {};
    
    if (employee_id) {
      query += ` AND srl.employee_id = @employee_id`;
      params.employee_id = employee_id;
    }
    if (settlement_id) {
      query += ` AND srl.final_settlement_id = @settlement_id`;
      params.settlement_id = settlement_id;
    }
    
    query += ` ORDER BY srl.created_at DESC`;
    
    const result = await provider.query(query, params);
    res.json(result);
  } catch (error) {
    console.error('Error fetching security refund logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET refund logs for settlement
router.get('/settlement/:settlementId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM security_refund_log 
      WHERE final_settlement_id = @settlementId
      ORDER BY year, month
    `, { settlementId: req.params.settlementId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET refund logs for employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM security_refund_log 
      WHERE employee_id = @employeeId
      ORDER BY year DESC, month DESC
    `, { employeeId: req.params.employeeId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create refund log entry
router.post('/', async (req, res) => {
  try {
    const { final_settlement_id, employee_id, month, year, amount } = req.body;
    const provider = dbFactory.getProvider();
    
    const result = await provider.queryOne(`
      INSERT INTO security_refund_log (final_settlement_id, employee_id, month, year, amount)
      OUTPUT INSERTED.*
      VALUES (@final_settlement_id, @employee_id, @month, @year, @amount)
    `, { final_settlement_id, employee_id, month, year, amount: amount || 0 });
    
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST bulk insert refund logs
router.post('/bulk', async (req, res) => {
  try {
    const { logs } = req.body;
    const provider = dbFactory.getProvider();
    
    const results = [];
    for (const log of logs) {
      const result = await provider.queryOne(`
        INSERT INTO security_refund_log (final_settlement_id, employee_id, month, year, amount)
        OUTPUT INSERTED.*
        VALUES (@final_settlement_id, @employee_id, @month, @year, @amount)
      `, {
        final_settlement_id: log.final_settlement_id,
        employee_id: log.employee_id,
        month: log.month,
        year: log.year,
        amount: log.amount || 0
      });
      results.push(result);
    }
    
    res.status(201).json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE refund log entry
router.delete('/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.execute(`DELETE FROM security_refund_log WHERE id = @id`, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE all refund logs for settlement
router.delete('/settlement/:settlementId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.execute(`DELETE FROM security_refund_log WHERE final_settlement_id = @settlementId`, { 
      settlementId: req.params.settlementId 
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
