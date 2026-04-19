const express = require('express');
const router = express.Router();
const BillRecord = require('../models/BillRecord');
const User = require('../models/User');
const AppNotification = require('../models/AppNotification');
const { auth, adminOnly } = require('../middleware/auth');

router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { month } = req.query;
    const q = month ? { month } : {};
    const rows = await BillRecord.find(q).sort({ createdAt: -1 }).limit(500);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { month, clientName, clientId, amount, billData, paid } = req.body;
    if (!month || !clientName || amount == null) {
      return res.status(400).json({ message: 'month, clientName and amount required' });
    }
    const row = await BillRecord.create({
      month,
      clientName,
      clientId: clientId || null,
      amount: Number(amount) || 0,
      paid: !!paid,
      billData: billData || {},
      createdBy: req.user._id,
    });
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.patch('/:id', auth, adminOnly, async (req, res) => {
  try {
    const updates = { ...req.body };
    delete updates._id;
    const row = await BillRecord.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!row) return res.status(404).json({ message: 'Not found' });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/** Credit an employee when client payment is allocated */
router.post('/:id/credit-employee', auth, adminOnly, async (req, res) => {
  try {
    const { employeeUserId, amount, description } = req.body;
    const amt = Number(amount);
    if (!employeeUserId || !Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ message: 'employeeUserId and positive amount required' });
    }
    const bill = await BillRecord.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    const emp = await User.findById(employeeUserId);
    if (!emp) return res.status(404).json({ message: 'User not found' });

    emp.paymentHistory.push({
      amount: amt,
      date: new Date(),
      description: description || `From bill ${bill.clientName} (${bill.month})`,
      addedBy: req.user._id,
    });
    emp.totalPaid = (emp.totalPaid || 0) + amt;
    await emp.save();

    await AppNotification.create({
      type: 'bill_credit',
      title: 'Payment credited',
      body: `₹${amt} from bill ${bill.clientName} credited to ${emp.name}`,
      forAdmin: true,
      fromUserId: req.user._id,
      meta: { billId: bill._id, employeeUserId },
    });

    res.json({ bill, employee: emp.toJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
