const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const User = require('../models/User');
const { auth, adminOrManager } = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true }).populate('assignedClient', 'buildingName').sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/** Register portal user + employee record (unique employee ID / idNumber) */
router.post('/with-login', auth, adminOrManager, async (req, res) => {
  try {
    const {
      name, email, password, role, employeeId, phone, address,
      canShareLocation, assignedClient, serviceType,
      idProofPhoto, employeePhoto, signature, designation,
    } = req.body;

    if (!name || !email || !password || !employeeId) {
      return res.status(400).json({ message: 'Name, email, password and employee ID are required' });
    }

    const portalRole = role || 'employee';
    if (!['employee', 'manager', 'rounder_supervisor'].includes(portalRole)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const existingEmail = await User.findOne({ email: String(email).toLowerCase() });
    if (existingEmail) return res.status(400).json({ message: 'Email already registered' });

    const dupEmp = await Employee.findOne({ idNumber: String(employeeId).trim() });
    if (dupEmp) return res.status(400).json({ message: 'Employee ID already exists' });

    const dupUserId = await User.findOne({ idNumber: String(employeeId).trim() });
    if (dupUserId) return res.status(400).json({ message: 'Employee ID already assigned to a user' });

    const user = new User({
      name: name.trim(),
      email: String(email).toLowerCase().trim(),
      password,
      role: portalRole,
      designation: designation || serviceType || undefined,
      phone,
      address,
      idNumber: String(employeeId).trim(),
      profilePhoto: employeePhoto || null,
      assignedClient: assignedClient || null,
      canShareLocation: !!canShareLocation,
      isSharingLocation: false,
    });
    await user.save();

    const emp = new Employee({
      name: name.trim(),
      address,
      idNumber: String(employeeId).trim(),
      idProofPhoto,
      employeePhoto,
      signature,
      assignedClient: assignedClient || undefined,
      serviceType: serviceType || 'Watchman',
      addedBy: req.user._id,
      linkedUserId: user._id,
    });
    await emp.save();

    const populated = await Employee.findById(emp._id).populate('assignedClient', 'buildingName');
    res.status(201).json({ employee: populated, user: user.toJSON() });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id).populate('assignedClient');
    if (!emp) return res.status(404).json({ message: 'Employee not found' });
    res.json(emp);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.post('/', auth, adminOrManager, async (req, res) => {
  try {
    const emp = new Employee({ ...req.body, addedBy: req.user._id });
    await emp.save();
    res.status(201).json(emp);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.put('/:id', auth, adminOrManager, async (req, res) => {
  try {
    const emp = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!emp) return res.status(404).json({ message: 'Employee not found' });
    res.json(emp);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    if (!['admin'].includes(req.user.role)) return res.status(403).json({ message: 'Admin only' });
    await Employee.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Employee removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
