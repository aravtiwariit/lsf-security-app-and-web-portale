import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

interface Attendance { _id: string; date: string; status: string; }

export default function MyAttendancePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { fetchAttendance(); }, [month]);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const from = `${month}-01`;
      const lastDay = new Date(Number(month.split('-')[0]), Number(month.split('-')[1]), 0).getDate();
      const to = `${month}-${lastDay}`;
      const res = await api.get(`/attendance?userId=${user?._id}&from=${from}&to=${to}`);
      setRecords(res.data);
    } catch { toast.error('Failed to load attendance'); }
    finally { setLoading(false); }
  };

  const statusConfig: Record<string, { emoji: string; color: string; label: string }> = {
    present: { emoji: '✅', color: 'var(--success)', label: 'Present' },
    absent: { emoji: '❌', color: 'var(--danger)', label: 'Absent' },
    half_day: { emoji: '🕑', color: 'var(--warning)', label: 'Half Day' },
    leave: { emoji: '🏖️', color: '#8e44ad', label: 'Leave' },
  };

  const presentCount = records.filter(r => r.status === 'present').length;
  const absentCount = records.filter(r => r.status === 'absent').length;
  const halfCount = records.filter(r => r.status === 'half_day').length;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>📅 <span>My</span> Attendance</h2>
      </div>

      {/* Month Picker */}
      <div className="input-group">
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} style={{ width: 'auto' }} />
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Present', value: presentCount, color: 'var(--success)' },
          { label: 'Absent', value: absentCount, color: 'var(--danger)' },
          { label: 'Half Day', value: halfCount, color: 'var(--warning)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: 14 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {records.length === 0
            ? <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No attendance records for this month</div>
            : records.map(r => {
              const cfg = statusConfig[r.status] || { emoji: '❓', color: 'var(--text-muted)', label: r.status };
              return (
                <div key={r._id} className="card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 13 }}>
                    <span style={{ fontWeight: 600 }}>
                      {new Date(r.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
                    </span>
                  </div>
                  <span style={{ background: cfg.color + '22', color: cfg.color, border: `1px solid ${cfg.color}44`, borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>
                    {cfg.emoji} {cfg.label}
                  </span>
                </div>
              );
            })
          }
        </div>
      )}
    </div>
  );
}
