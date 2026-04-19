const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const { auth, adminOrManager } = require('../middleware/auth');

// Get attendance for a date range
router.get('/', auth, async (req, res) => {
  try {
    const { userId, date, from, to, type } = req.query;
    let filter = {};
    if (userId) filter.userId = userId;
    if (type) filter.type = type;
    if (date) {
      const d = new Date(date);
      filter.date = { $gte: new Date(d.setHours(0,0,0,0)), $lte: new Date(d.setHours(23,59,59,999)) };
    }
    if (from && to) filter.date = { $gte: new Date(from), $lte: new Date(to) };

    // Non-admin can only view their own
    if (!['admin', 'manager', 'rounder_supervisor'].includes(req.user.role)) {
      filter.userId = req.user._id;
    }

    const attendance = await Attendance.find(filter).populate('userId', 'name role').sort({ date: -1 });
    res.json(attendance);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Mark attendance
router.post('/', auth, adminOrManager, async (req, res) => {
  try {
    const { userId, date, status, type, remarks } = req.body;
    const d = new Date(date);

    const att = await Attendance.findOneAndUpdate(
      { userId, date: { $gte: new Date(d.setHours(0,0,0,0)), $lte: new Date(d.setHours(23,59,59,999)) } },
      { userId, date: new Date(date), status, type: type || 'user', markedBy: req.user._id, remarks },
      { upsert: true, new: true }
    );
    res.json(att);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Bulk mark attendance
router.post('/bulk', auth, adminOrManager, async (req, res) => {
  try {
    const { records } = req.body; // [{ userId, date, status, type }]
    const results = [];
    for (const record of records) {
      const d = new Date(record.date);
      const att = await Attendance.findOneAndUpdate(
        { userId: record.userId, date: { $gte: new Date(d.setHours(0,0,0,0)), $lte: new Date(d.setHours(23,59,59,999)) } },
        { ...record, markedBy: req.user._id },
        { upsert: true, new: true }
      );
      results.push(att);
    }
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
