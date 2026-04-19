import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { downloadExportBlob } from '../../utils/downloadExport';

interface User { _id: string; name: string; role: string; }
interface AttRecord { userId: string; status: string; }

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export default function AdminAttendance() {
  const [section, setSection] = useState<'users' | 'rounders'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMonth, setExportMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  });

  useEffect(() => { fetchUsers(); }, [section]);
  useEffect(() => { if (users.length) fetchAttendance(); }, [users, date]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const role = section === 'rounders' ? 'rounder_supervisor' : 'employee';
      const res = await api.get(`/users?role=${role}`);
      setUsers(res.data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  const fetchAttendance = async () => {
    try {
      const promises = users.map(u => api.get(`/attendance?userId=${u._id}&date=${date}`));
      const results = await Promise.all(promises);
      const map: Record<string, string> = {};
      users.forEach((u, i) => {
        const records = results[i].data;
        map[u._id] = records.length > 0 ? records[0].status : 'absent';
      });
      setAttendance(map);
    } catch {}
  };

  const saveAttendance = async () => {
    setSaving(true);
    try {
      const records = users.map(u => ({
        userId: u._id,
        date,
        status: attendance[u._id] || 'absent',
        type: section === 'rounders' ? 'rounder' : 'user',
      }));
      await api.post('/attendance/bulk', { records });
      toast.success('Attendance saved!');
    } catch { toast.error('Failed to save attendance'); }
    finally { setSaving(false); }
  };

  const downloadMonthlyExcel = async () => {
    const [y, m] = exportMonth.split('-').map(Number);
    setExporting(true);
    try {
      await downloadExportBlob(
        '/exports/attendance-month',
        `lvsf-attendance-${y}-${pad2(m)}-${section}.xlsx`,
        {
          year: y,
          month: m,
          section: section === 'rounders' ? 'rounders' : 'employees',
        }
      );
    } finally {
      setExporting(false);
    }
  };

  const statusColors: Record<string, string> = {
    present: 'var(--success)', absent: 'var(--danger)', half_day: 'var(--warning)', leave: '#8e44ad',
  };

  const StatusBtn = ({ userId, status }: { userId: string; status: string }) => (
    <button
      onClick={() => setAttendance(p => ({ ...p, [userId]: status }))}
      style={{
        padding: '6px 12px', borderRadius: 20, cursor: 'pointer', fontSize: 11, fontWeight: 700,
        background: attendance[userId] === status ? statusColors[status] + '33' : 'var(--bg-input)',
        color: attendance[userId] === status ? statusColors[status] : 'var(--text-muted)',
        border: attendance[userId] === status ? `1px solid ${statusColors[status]}` : '1px solid transparent',
        transition: 'all 0.2s',
      }}
    >
      {status === 'present' ? '✅' : status === 'absent' ? '❌' : status === 'half_day' ? '🕑' : '🏖️'}
      {' '}{status.replace('_', ' ')}
    </button>
  );

  const presentCount = Object.values(attendance).filter(s => s === 'present').length;
  const absentCount = Object.values(attendance).filter(s => s === 'absent').length;

  return (
    <div className="fade-in">
      <h2 className="section-title" style={{ marginBottom: 20 }}>🗓️ <span>Attendance</span></h2>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className={`btn ${section === 'users' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setSection('users')}>👷 Employees</button>
        <button className={`btn ${section === 'rounders' ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setSection('rounders')}>🚗 Rounders</button>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ padding: '8px 12px', fontSize: 13, width: 'auto', marginLeft: 'auto' }} />
      </div>

      <div className="card" style={{ marginBottom: 16, padding: '14px 16px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>📥 Monthly Excel</span>
        <input type="month" value={exportMonth} onChange={e => setExportMonth(e.target.value)} style={{ padding: '8px 12px', fontSize: 13 }} />
        <button type="button" className="btn btn-primary btn-sm" onClick={downloadMonthlyExcel} disabled={exporting}>
          {exporting ? '⏳…' : 'Download full month (all days)'}
        </button>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Uses current tab (Employees or Rounders). Includes duty-day totals.</span>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'Total', value: users.length, color: 'var(--text)' },
          { label: 'Present', value: presentCount, color: 'var(--success)' },
          { label: 'Absent', value: absentCount, color: 'var(--danger)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: '14px 10px' }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {users.map(u => (
            <div key={u._id} className="card" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{u.name?.[0]?.toUpperCase()}</div>
                  <span style={{ fontWeight: 600 }}>{u.name}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <StatusBtn userId={u._id} status="present" />
                  <StatusBtn userId={u._id} status="absent" />
                  <StatusBtn userId={u._id} status="half_day" />
                  <StatusBtn userId={u._id} status="leave" />
                </div>
              </div>
            </div>
          ))}
          {users.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No users found</div>}
        </div>
      )}

      {users.length > 0 && (
        <button className="btn btn-primary btn-full" style={{ marginTop: 20 }} onClick={saveAttendance} disabled={saving}>
          {saving ? '⏳ Saving...' : '💾 Save Attendance'}
        </button>
      )}
    </div>
  );
}
