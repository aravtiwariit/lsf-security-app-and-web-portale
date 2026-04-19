const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const DirectMessage = require('../models/DirectMessage');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const populateUser = 'name profilePhoto role idNumber designation email';

/** Admin, manager, rounder_supervisor for quick-pick (employees see leadership first) */
router.get('/suggestions', auth, async (req, res) => {
  try {
    const users = await User.find({
      isActive: true,
      role: { $in: ['admin', 'manager', 'rounder_supervisor'] },
      _id: { $ne: req.user._id },
    })
      .select('name profilePhoto role idNumber designation')
      .sort({ role: 1, name: 1 })
      .limit(40);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/** Search any active user by name, company employee ID, or email */
router.get('/user-search', auth, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 1) return res.json([]);
    const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(esc, 'i');
    const users = await User.find({
      isActive: true,
      _id: { $ne: req.user._id },
      $or: [{ name: regex }, { idNumber: regex }, { email: regex }],
    })
      .select('name idNumber role profilePhoto designation email')
      .limit(25)
      .sort({ name: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/conversations', auth, async (req, res) => {
  try {
    const me = req.user._id;
    const recent = await DirectMessage.find({
      $or: [{ fromUserId: me }, { toUserId: me }],
    })
      .sort({ createdAt: -1 })
      .limit(400)
      .populate('fromUserId', populateUser)
      .populate('toUserId', populateUser);

    const byPartner = new Map();
    for (const m of recent) {
      const fromId = String(m.fromUserId._id || m.fromUserId);
      const toId = String(m.toUserId._id || m.toUserId);
      const other = fromId === String(me) ? toId : fromId;
      if (!byPartner.has(other)) {
        byPartner.set(other, {
          user: fromId === String(me) ? m.toUserId : m.fromUserId,
          lastMessage: m,
          unread: 0,
        });
      }
    }

    const unreadCounts = await DirectMessage.aggregate([
      {
        $match: {
          toUserId: new mongoose.Types.ObjectId(me),
          read: false,
        },
      },
      { $group: { _id: '$fromUserId', c: { $sum: 1 } } },
    ]);
    const unreadMap = new Map(unreadCounts.map(u => [String(u._id), u.c]));

    const list = [...byPartner.entries()].map(([id, v]) => ({
      user: v.user,
      lastMessage: {
        _id: v.lastMessage._id,
        type: v.lastMessage.type,
        text: v.lastMessage.text,
        createdAt: v.lastMessage.createdAt,
        fromSelf: String(v.lastMessage.fromUserId._id || v.lastMessage.fromUserId) === String(me),
      },
      unread: unreadMap.get(id) || 0,
    }));

    list.sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/thread/:otherUserId', auth, async (req, res) => {
  try {
    const me = req.user._id;
    const other = req.params.otherUserId;
    const limit = Math.min(Number(req.query.limit) || 80, 200);

    const messages = await DirectMessage.find({
      $or: [
        { fromUserId: me, toUserId: other },
        { fromUserId: other, toUserId: me },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('fromUserId', populateUser)
      .populate('toUserId', populateUser);

    await DirectMessage.updateMany(
      { fromUserId: other, toUserId: me, read: false },
      { $set: { read: true } }
    );

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/send', auth, async (req, res) => {
  try {
    const { toUserId, type, text, mediaData, mimeType } = req.body;
    if (!toUserId || !type) {
      return res.status(400).json({ message: 'toUserId and type required' });
    }
    if (!['text', 'image', 'video', 'audio'].includes(type)) {
      return res.status(400).json({ message: 'Invalid type' });
    }
    if (String(toUserId) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot message yourself' });
    }

    const recipient = await User.findById(toUserId).select('isActive');
    if (!recipient || !recipient.isActive) {
      return res.status(404).json({ message: 'Recipient not found' });
    }

    if (type === 'text') {
      if (!text || !String(text).trim()) {
        return res.status(400).json({ message: 'Text required' });
      }
    } else if (!mediaData || String(mediaData).length < 20) {
      return res.status(400).json({ message: 'Media required' });
    }

    const doc = await DirectMessage.create({
      fromUserId: req.user._id,
      toUserId,
      type,
      text: text ? String(text).trim() : '',
      mediaData: mediaData ? String(mediaData) : '',
      mimeType: mimeType ? String(mimeType) : '',
      read: false,
    });

    const populated = await DirectMessage.findById(doc._id)
      .populate('fromUserId', populateUser)
      .populate('toUserId', populateUser);

    if (req.io) {
      req.io.to(`user:${toUserId}`).emit('dm', { message: populated });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
