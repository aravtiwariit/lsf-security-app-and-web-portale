const express = require('express');
const XLSX = require('xlsx');
const router = express.Router();
const { auth, adminOrManager } = require('../middleware/auth');
const User = require('../models/User');
const Client = require('../models/Client');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');

function pad(n) {
  return String(n).padStart(2, '0');
}

function localDayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

/** Clients: name, address, GST, mobile, email */
router.get('/clients', auth, adminOrManager, async (req, res) => {
  try {
    const clients = await Client.find({ isActive: true }).sort({ buildingName: 1 }).lean();
    const rows = clients.map(c => ({
      'Building / Name': c.buildingName || '',
      Address: c.address || '',
      'GST Number': c.gstNumber || '',
      Mobile: c.mobileNumber || '',
      Email: c.email || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Clients');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="lvsf-clients.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: 'Export failed', error: err.message });
  }
});

/** Employee registry (security staff records): name, address, ID, service, client */
router.get('/employees-registry', auth, adminOrManager, async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true })
      .populate('assignedClient', 'buildingName')
      .sort({ name: 1 })
      .lean();
    const rows = employees.map(e => ({
      Name: e.name || '',
      Address: e.address || '',
      'ID Number': e.idNumber || '',
      'Service Type': e.serviceType || '',
      'Assigned Client': e.assignedClient?.buildingName || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Employees');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="lvsf-employee-registry.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: 'Export failed', error: err.message });
  }
});

/** Portal users (role employee): name, phone, address, email */
router.get('/portal-employees', auth, adminOrManager, async (req, res) => {
  try {
    const users = await User.find({ role: 'employee', isActive: true })
      .select('name phone address email designation')
      .sort({ name: 1 })
      .lean();
    const rows = users.map(u => ({
      Name: u.name || '',
      Mobile: u.phone || '',
      Address: u.address || '',
      Email: u.email || '',
      Designation: u.designation || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PortalEmployees');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="lvsf-portal-employees.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: 'Export failed', error: err.message });
  }
});

/**
 * Monthly attendance matrix: query year, month (1-12), section=employees|rounders
 */
router.get('/attendance-month', auth, adminOrManager, async (req, res) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const month = parseInt(req.query.month, 10) || (new Date().getMonth() + 1);
    const section = req.query.section === 'rounders' ? 'rounders' : 'employees';
    const role = section === 'rounders' ? 'rounder_supervisor' : 'employee';
    const attType = section === 'rounders' ? 'rounder' : 'user';

    const users = await User.find({ role, isActive: true }).select('name').sort({ name: 1 }).lean();
    const userIds = users.map(u => u._id);
    const daysInMonth = new Date(year, month, 0).getDate();

    const from = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const to = new Date(year, month - 1, daysInMonth, 23, 59, 59, 999);

    const records = await Attendance.find({
      userId: { $in: userIds },
      type: attType,
      date: { $gte: from, $lte: to },
    }).lean();

    const byUserDay = new Map();
    for (const r of records) {
      const uid = String(r.userId);
      const dk = localDayKey(r.date);
      byUserDay.set(`${uid}|${dk}`, r.status || '');
    }

    const header = ['Employee Name'];
    for (let d = 1; d <= daysInMonth; d += 1) {
      header.push(`${pad(d)}/${pad(month)}`);
    }
    header.push('Present', 'Half day', 'Absent', 'Leave', 'Duty days (P+½)');

    const aoa = [header];

    for (const u of users) {
      const uid = String(u._id);
      const row = [u.name || ''];
      let present = 0;
      let half = 0;
      let absent = 0;
      let leave = 0;
      for (let d = 1; d <= daysInMonth; d += 1) {
        const dk = `${year}-${pad(month)}-${pad(d)}`;
        const st = byUserDay.get(`${uid}|${dk}`) || '';
        const label = st === 'present' ? 'P' : st === 'half_day' ? '½' : st === 'leave' ? 'L' : st === 'absent' ? 'A' : '';
        row.push(label);
        if (st === 'present') present += 1;
        else if (st === 'half_day') half += 1;
        else if (st === 'leave') leave += 1;
        else if (st === 'absent') absent += 1;
      }
      row.push(present, half, absent, leave, present + half);
      aoa.push(row);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const fn = `lvsf-attendance-${year}-${pad(month)}-${section}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${fn}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: 'Export failed', error: err.message });
  }
});

module.exports = router;
