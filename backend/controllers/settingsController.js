/**
 * Settings Controller
 * Database-agnostic route handlers using repository pattern
 */
const express = require('express');
const router = express.Router();
const settingsRepository = require('../repositories/SettingsRepository');

// GET payroll settings
router.get('/', async (req, res) => {
  try {
    const settings = await settingsRepository.getPayrollSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST/PUT upsert payroll settings
router.post('/', async (req, res) => {
  try {
    const result = await settingsRepository.upsertPayrollSettings(req.body);
    res.json({ id: result.id, message: 'Settings saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET attendance config
router.get('/attendance-config', async (req, res) => {
  try {
    const config = await settingsRepository.getAttendanceConfig();
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST attendance config
router.post('/attendance-config', async (req, res) => {
  try {
    const result = await settingsRepository.upsertAttendanceConfig(req.body);
    res.json({ id: result.id, message: 'Config saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
