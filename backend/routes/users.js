const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth, adminOnly, adminOrManager } = require('../middleware/auth');

// Get all users (admin)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { role } = req.query;
    const filter = {};
    if (role) filter.role = role;
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public-ish profile for any signed-in user (feed / team directory)
router.get('/profile/:userId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('name role designation profilePhoto assignedClient idNumber phone isActive')
      .populate('assignedClient', 'buildingName address');
    if (!user || !user.isActive) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Duty summary (admin) — must be before GET /:id or "duty-summary" is captured as id
router.get('/search', auth, adminOrManager, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json([]);
    const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(esc, 'i');
    const users = await User.find({
      isActive: true,
      role: { $ne: 'admin' },
      $or: [{ name: regex }, { idNumber: regex }],
    }).select('name idNumber role profilePhoto designation').limit(30).sort({ name: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/duty-summary', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find({}).select('name role isOnDuty isActive').sort({ name: 1 });
    const onDuty = users.filter(u => u.isActive && u.isOnDuty);
    const offDuty = users.filter(u => u.isActive && !u.isOnDuty);
    res.json({
      counts: { onDuty: onDuty.length, offDuty: offDuty.length },
      onDuty,
      offDuty,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get single user
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').populate('assignedClient');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Add user (admin only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, email, password, role, designation, phone, address, canShareLocation } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });

    const user = new User({ name, email, password, role, designation, phone, address, canShareLocation: !!canShareLocation });
    await user.save();
    res.status(201).json(user.toJSON());
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update own duty status
router.patch('/me/on-duty', auth, async (req, res) => {
  try {
    const { isOnDuty } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { isOnDuty: !!isOnDuty },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update own location sharing toggle (only if admin allowed)
router.patch('/me/location-sharing', auth, async (req, res) => {
  try {
    const { isSharingLocation } = req.body;
    const current = await User.findById(req.user._id).select('-password');
    if (!current) return res.status(404).json({ message: 'User not found' });
    if (current.role === 'admin') return res.status(400).json({ message: 'Admin does not share live location' });
    if (!current.canShareLocation) return res.status(403).json({ message: 'Live location is not enabled for this user' });

    current.isSharingLocation = !!isSharingLocation;
    await current.save();
    res.json(current);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update user
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.password) {
      const bcrypt = require('bcryptjs');
      updates.password = await bcrypt.hash(updates.password, 12);
    }
    // If admin disables live location permission, force user sharing off.
    if (Object.prototype.hasOwnProperty.call(updates, 'canShareLocation') && !updates.canShareLocation) {
      updates.isSharingLocation = false;
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete user
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
