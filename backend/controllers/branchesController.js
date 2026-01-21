/**
 * Branches Controller
 * Database-agnostic route handlers using repository pattern
 */
const express = require('express');
const router = express.Router();
const branchRepository = require('../repositories/BranchRepository');

// GET all branches
router.get('/', async (req, res) => {
  try {
    const branches = await branchRepository.findAll();
    res.json(branches);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single branch
router.get('/:id', async (req, res) => {
  try {
    const branch = await branchRepository.findById(req.params.id);
    if (!branch) {
      return res.status(404).json({ error: 'Branch not found' });
    }
    res.json(branch);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create branch
router.post('/', async (req, res) => {
  try {
    const result = await branchRepository.create(req.body);
    res.status(201).json({ id: result.id, message: 'Branch created successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update branch
router.put('/:id', async (req, res) => {
  try {
    await branchRepository.update(req.params.id, req.body);
    res.json({ message: 'Branch updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE branch
router.delete('/:id', async (req, res) => {
  try {
    await branchRepository.delete(req.params.id);
    res.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
