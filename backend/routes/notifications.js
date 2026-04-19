const express = require('express');
const router = express.Router();
const AppNotification = require('../models/AppNotification');
const { auth, adminOnly } = require('../middleware/auth');

router.get('/admin', auth, adminOnly, async (req, res) => {
  try {
    const items = await AppNotification.find({ forAdmin: true })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('fromUserId', 'name profilePhoto idNumber');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const items = await AppNotification.find({ toUserId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('fromUserId', 'name profilePhoto');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.patch('/:id/read', auth, async (req, res) => {
  try {
    const n = await AppNotification.findById(req.params.id);
    if (!n) return res.status(404).json({ message: 'Not found' });
    if (n.forAdmin && req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    if (n.toUserId && n.toUserId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    n.read = true;
    await n.save();
    res.json(n);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
