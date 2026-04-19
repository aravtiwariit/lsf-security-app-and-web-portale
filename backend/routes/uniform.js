const express = require('express');
const router = express.Router();
const UniformStock = require('../models/UniformStock');
const UniformDistribution = require('../models/UniformDistribution');
const User = require('../models/User');
const AppNotification = require('../models/AppNotification');
const { auth, adminOnly, adminOrManager } = require('../middleware/auth');

async function getStockDoc() {
  let s = await UniformStock.findOne();
  if (!s) s = await UniformStock.create({});
  return s;
}

const KINDS = ['shirt', 'pant', 'shoe', 'cap'];

router.get('/stock', auth, adminOrManager, async (req, res) => {
  try {
    const s = await getStockDoc();
    res.json(s);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.put('/stock', auth, adminOnly, async (req, res) => {
  try {
    const body = req.body || {};
    const s = await getStockDoc();
    for (const k of KINDS) {
      if (body[k]) {
        if (body[k].qty != null) s[k].qty = Math.max(0, Number(body[k].qty) || 0);
        if (body[k].unitPrice != null) s[k].unitPrice = Math.max(0, Number(body[k].unitPrice) || 0);
      }
    }
    s.updatedBy = req.user._id;
    await s.save();
    res.json(s);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/distribute', auth, adminOrManager, async (req, res) => {
  try {
    const { employeeUserId, items } = req.body;
    if (!employeeUserId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'employeeUserId and items required' });
    }

    const employee = await User.findById(employeeUserId);
    if (!employee || !employee.isActive) return res.status(404).json({ message: 'Employee user not found' });

    const stock = await getStockDoc();
    let totalAmount = 0;
    const normalized = [];

    for (const row of items) {
      const kind = String(row.kind || '').toLowerCase();
      const qty = Math.max(1, Math.floor(Number(row.quantity) || 0));
      if (!KINDS.includes(kind)) return res.status(400).json({ message: `Invalid kind: ${kind}` });
      const have = stock[kind].qty || 0;
      if (have < qty) return res.status(400).json({ message: `Insufficient stock: ${kind}` });
      const price = Number(stock[kind].unitPrice) || 0;
      totalAmount += qty * price;
      normalized.push({ kind, quantity: qty, unitPrice: price });
    }

    for (const row of normalized) {
      stock[row.kind].qty -= row.quantity;
    }
    stock.updatedBy = req.user._id;
    await stock.save();

    const dist = await UniformDistribution.create({
      employeeUserId,
      issuedBy: req.user._id,
      items: normalized,
      totalAmount,
    });

    const lines = normalized.map(r => `${r.kind}×${r.quantity}`).join(', ');
    employee.paymentHistory.push({
      amount: totalAmount,
      date: new Date(),
      description: `Uniform: ${lines}`,
      addedBy: req.user._id,
    });
    employee.totalPaid = (employee.totalPaid || 0) + totalAmount;
    await employee.save();

    await AppNotification.create({
      type: 'uniform',
      title: 'Uniform issued',
      body: `${req.user.name} issued uniform to ${employee.name}: ${lines} (₹${totalAmount})`,
      forAdmin: true,
      fromUserId: req.user._id,
      meta: { distributionId: dist._id, employeeUserId },
    });

    await AppNotification.create({
      type: 'uniform',
      title: 'Uniform received',
      body: `You received: ${lines}. Value ₹${totalAmount} added to My Payments.`,
      forAdmin: false,
      toUserId: employee._id,
      fromUserId: req.user._id,
      meta: { distributionId: dist._id, totalAmount },
    });

    res.status(201).json({ distribution: dist, stock, employeeSummary: { totalPaid: employee.totalPaid } });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/distributions', auth, adminOrManager, async (req, res) => {
  try {
    const list = await UniformDistribution.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('employeeUserId', 'name idNumber')
      .populate('issuedBy', 'name');
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
