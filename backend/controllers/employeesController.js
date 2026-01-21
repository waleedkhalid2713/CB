/**
 * Employees Controller
 * Database-agnostic route handlers using repository pattern
 */
const express = require('express');
const router = express.Router();
const employeeRepository = require('../repositories/EmployeeRepository');

// GET all employees
router.get('/', async (req, res) => {
  try {
    const employees = await employeeRepository.findAll();
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET active employees only - MUST be before /:id route
router.get('/status/active', async (req, res) => {
  try {
    const employees = await employeeRepository.findActive();
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET inactive employees only - MUST be before /:id route
// Only returns: Resigned, Terminated, Contract Expired, Other
router.get('/status/inactive', async (req, res) => {
  try {
    const employees = await employeeRepository.findInactive();
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update employment status - MUST be before /:id route
// This also auto-creates a final_settlement record if status is inactive
router.put('/status', async (req, res) => {
  try {
    const { id, status, reason } = req.body;
    if (!id || !status) {
      return res.status(400).json({ error: 'id and status are required' });
    }
    const result = await employeeRepository.updateStatus(id, status, reason);
    res.json({ message: 'Employment status updated', ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single employee
router.get('/:id', async (req, res) => {
  try {
    const employee = await employeeRepository.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json(employee);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create employee
router.post('/', async (req, res) => {
  try {
    const result = await employeeRepository.create(req.body);
    res.status(201).json({ id: result.id, message: 'Employee created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update employee
router.put('/:id', async (req, res) => {
  try {
    await employeeRepository.update(req.params.id, req.body);
    res.json({ message: 'Employee updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE employee
router.delete('/:id', async (req, res) => {
  try {
    await employeeRepository.delete(req.params.id);
    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
