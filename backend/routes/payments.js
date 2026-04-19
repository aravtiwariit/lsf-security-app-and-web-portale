const express = require('express');
const router = express.Router();
const User = require('../models/User');
const AppNotification = require('../models/AppNotification');
const { auth, adminOnly, adminOrManager } = require('../middleware/auth');

// Get all users with payment summary (admin) — before /:userId
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { role } = req.query;
    let filter = {};
    if (role === 'employees') filter.role = 'employee';
    else if (role === 'managers') filter.role = { $in: ['manager', 'rounder_supervisor'] };

    const users = await User.find(filter)
      .select('name role totalPaid paymentHistory designation operatingBalance')
      .sort({ name: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/** Add to manager/supervisor operating balance (admin) */
router.post('/fund/:userId', auth, adminOnly, async (req, res) => {
  try {
    const amt = Number(req.body.amount);
    if (!Number.isFinite(amt) || amt <= 0) return res.status(400).json({ message: 'Positive amount required' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.operatingBalance = (user.operatingBalance || 0) + amt;
    await user.save();
    res.json(user.toJSON());
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/** Pay salary from issuer balance (manager / supervisor / admin unlimited) */
router.post('/salary-transfer', auth, adminOrManager, async (req, res) => {
  try {
    const { toUserId, amount, description } = req.body;
    const amt = Number(amount);
    if (!toUserId || !Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ message: 'toUserId and positive amount required' });
    }

    const from = await User.findById(req.user._id);
    const to = await User.findById(toUserId);
    if (!from || !to) return res.status(404).json({ message: 'User not found' });

    if (from.role !== 'admin') {
      const bal = from.operatingBalance || 0;
      if (bal < amt) return res.status(400).json({ message: 'Insufficient operating balance' });
      from.operatingBalance = bal - amt;
      await from.save();
    }

    to.paymentHistory.push({
      amount: amt,
      date: new Date(),
      description: description || `Salary from ${from.name}`,
      addedBy: from._id,
    });
    to.totalPaid = (to.totalPaid || 0) + amt;
    await to.save();

    await AppNotification.create({
      type: 'salary',
      title: 'Salary payment',
      body: `${from.name} paid ₹${amt} to ${to.name} (ID: ${to.idNumber || to._id})`,
      forAdmin: true,
      fromUserId: from._id,
      meta: { toUserId: to._id, amount: amt },
    });

    res.json({ from: from.toJSON(), to: to.toJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get payment history for a user
router.get('/:userId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const user = await User.findById(req.params.userId).select('name paymentHistory totalPaid role operatingBalance');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Add payment (admin)
router.post('/:userId', auth, adminOnly, async (req, res) => {
  try {
    const { amount, date, description } = req.body;
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.paymentHistory.push({ amount, date: date || new Date(), description, addedBy: req.user._id });
    user.totalPaid += Number(amount);
    await user.save();
    res.json(user.toJSON());
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
