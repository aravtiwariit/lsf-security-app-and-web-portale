const express = require('express');
const router = express.Router();
const Location = require('../models/Location');
const { auth, adminOrManager } = require('../middleware/auth');
const User = require('../models/User');

// Latest locations for admin + manager + rounder supervisor
router.get('/', auth, adminOrManager, async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } })
      .select('name role designation profilePhoto isActive canShareLocation isSharingLocation isOnDuty idNumber')
      .sort({ name: 1 });

    const userIds = users.map(u => u._id);
    const locations = await Location.find({ userId: { $in: userIds } }).sort({ timestamp: -1 });
    const locByUserId = new Map();
    for (const l of locations) {
      const id = String(l.userId);
      if (!locByUserId.has(id)) locByUserId.set(id, l);
    }

    const payload = users.map(u => {
      const loc = locByUserId.get(String(u._id));
      return {
        user: u,
        location: loc ? {
          _id: loc._id,
          latitude: loc.latitude,
          longitude: loc.longitude,
          isActive: loc.isActive,
          timestamp: loc.timestamp,
        } : null,
      };
    });

    res.json(payload);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update own location
router.post('/update', auth, async (req, res) => {
  try {
    // Enforce admin-controlled + user-controlled gates
    const u = await User.findById(req.user._id).select('role canShareLocation isSharingLocation isOnDuty isActive name');
    if (!u || !u.isActive) return res.status(401).json({ message: 'User not found or inactive' });
    if (u.role === 'admin') return res.status(403).json({ message: 'Admin location sharing disabled' });
    if (!u.canShareLocation) return res.status(403).json({ message: 'Live location not enabled by admin' });
    if (!u.isSharingLocation) return res.status(403).json({ message: 'Live location is OFF' });
    if (!u.isOnDuty) return res.status(403).json({ message: 'User is OFF duty' });

    const lat = Number(req.body.latitude);
    const lng = Number(req.body.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ message: 'Invalid latitude or longitude' });
    }

    const location = await Location.findOneAndUpdate(
      { userId: req.user._id },
      { userId: req.user._id, latitude: lat, longitude: lng, isActive: true, timestamp: new Date() },
      { upsert: true, new: true }
    );

    // Broadcast via socket
    if (req.io) {
      req.io.emit('locationUpdate', {
        userId: req.user._id,
        latitude: lat,
        longitude: lng,
        timestamp: new Date(),
        user: { name: req.user.name, role: req.user.role },
      });
    }

    res.json(location);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Stop sharing location
router.post('/stop', auth, async (req, res) => {
  try {
    await Location.findOneAndUpdate({ userId: req.user._id }, { isActive: false });

    if (req.io) {
      req.io.emit('locationStop', { userId: req.user._id, timestamp: new Date() });
    }

    res.json({ message: 'Location sharing stopped' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
