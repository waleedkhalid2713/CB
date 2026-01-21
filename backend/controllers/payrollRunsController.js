/**
 * Payroll Runs Controller
 * Database-agnostic route handlers using repository pattern
 */
const express = require('express');
const router = express.Router();
const payrollRunRepository = require('../repositories/PayrollRunRepository');

// GET all payroll runs
router.get('/', async (req, res) => {
  try {
    const runs = await payrollRunRepository.findAll();
    res.json(runs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET payroll run by month/year
router.get('/period', async (req, res) => {
  try {
    const { month, year } = req.query;
    const run = await payrollRunRepository.findByPeriod(month, year);
    res.json(run);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single payroll run
router.get('/:id', async (req, res) => {
  try {
    const run = await payrollRunRepository.findById(req.params.id);
    if (!run) {
      return res.status(404).json({ error: 'Payroll run not found' });
    }
    res.json(run);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create payroll run
router.post('/', async (req, res) => {
  try {
    const result = await payrollRunRepository.create(req.body);
    res.status(201).json({ id: result.id, message: 'Payroll run created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update payroll run
router.put('/:id', async (req, res) => {
  try {
    await payrollRunRepository.update(req.params.id, req.body);
    res.json({ message: 'Payroll run updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT lock/unlock payroll
router.put('/:id/lock', async (req, res) => {
  try {
    const { is_locked } = req.body;
    await payrollRunRepository.setLocked(req.params.id, is_locked);
    res.json({ message: is_locked ? 'Payroll locked' : 'Payroll unlocked' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE payroll run
router.delete('/:id', async (req, res) => {
  try {
    const isLocked = await payrollRunRepository.isLocked(req.params.id);
    if (isLocked) {
      return res.status(400).json({ error: 'Cannot delete locked payroll' });
    }
    
    // Note: Cascade delete of entries should be handled by the database or a service layer
    await payrollRunRepository.delete(req.params.id);
    res.json({ message: 'Payroll run deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
