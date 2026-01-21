/**
 * Attendance Controller
 * Database-agnostic route handlers using repository pattern
 */
const express = require('express');
const router = express.Router();
const attendanceRepository = require('../repositories/AttendanceRepository');

// GET attendance by month/year
router.get('/', async (req, res) => {
  try {
    const { month, year } = req.query;
    const attendance = await attendanceRepository.findByPeriod(month, year);
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET attendance for specific employee
router.get('/employee/:employeeId', async (req, res) => {
  try {
    const { month, year } = req.query;
    const attendance = await attendanceRepository.findByEmployee(
      req.params.employeeId,
      month,
      year
    );
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST/PUT upsert attendance
router.post('/', async (req, res) => {
  try {
    const result = await attendanceRepository.upsert(req.body);
    res.status(201).json({ id: result.id, message: 'Attendance saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST bulk import attendance
router.post('/bulk', async (req, res) => {
  try {
    const { records } = req.body;
    await attendanceRepository.bulkImport(records);
    res.json({ message: `${records.length} attendance records imported` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST bulk delete attendance
router.post('/bulk-delete', async (req, res) => {
  try {
    const { ids } = req.body;
    await attendanceRepository.bulkDelete(ids);
    res.json({ message: `${ids.length} attendance records deleted` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update attendance
router.put('/:id', async (req, res) => {
  try {
    await attendanceRepository.update(req.params.id, req.body);
    res.json({ message: 'Attendance updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE attendance
router.delete('/:id', async (req, res) => {
  try {
    await attendanceRepository.delete(req.params.id);
    res.json({ message: 'Attendance deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
