import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

export default function AdminBillHistoryPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [form, setForm] = useState({ clientName: '', amount: '', paid: false });

  const load = useCallback(() => {
    setLoading(true);
    api.get('/bill-records', { params: { month } })
      .then(r => setRows(r.data))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const addRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName || !form.amount) return toast.error('Client and amount required');
    try {
      await api.post('/bill-records', {
        month,
        clientName: form.clientName,
        amount: Number(form.amount),
        paid: form.paid,
      });
      toast.success('Saved');
      setForm({ clientName: '', amount: '', paid: false });
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed');
    }
  };

  const togglePaid = async (id: string, paid: boolean) => {
    try {
      await api.patch(`/bill-records/${id}`, { paid });
      load();
    } catch {
      toast.error('Update failed');
    }
  };

  const creditEmployee = async (billId: string) => {
    const uid = window.prompt('Employee user ID (Mongo _id)');
    const amtStr = window.prompt('Amount (₹)');
    if (!uid || !amtStr) return;
    const amount = Number(amtStr);
    if (!Number.isFinite(amount) || amount <= 0) return toast.error('Invalid amount');
    try {
      await api.post(`/bill-records/${billId}/credit-employee`, { employeeUserId: uid, amount });
      toast.success('Credited to employee My Payments');
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed');
    }
  };

  const totalMonth = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const paidCount = rows.filter(r => r.paid).length;

  return (
    <div className="fade-in">
      <h2 className="section-title" style={{ marginBottom: 16 }}>📑 <span>Bill</span> history</h2>

      <div className="card" style={{ marginBottom: 16, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'end' }}>
        <div className="input-group" style={{ marginBottom: 0, minWidth: 160 }}>
          <label>Month</label>
          <input type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Bills this month: <strong style={{ color: 'var(--text)' }}>{rows.length}</strong>
          {' · '}
          Paid: <strong style={{ color: 'var(--success)' }}>{paidCount}</strong>
          {' · '}
          Total amount: <strong>₹{totalMonth.toLocaleString('en-IN')}</strong>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginBottom: 12, fontSize: 15 }}>Add record</h3>
        <form onSubmit={addRow} style={{ display: 'grid', gridTemplateColumns: '1fr 120px auto auto', gap: 12, alignItems: 'end' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Client name</label>
            <input value={form.clientName} onChange={e => setForm(f => ({ ...f, clientName: e.target.value }))} />
          </div>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label>Amount</label>
            <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 8 }}>
            <input type="checkbox" checked={form.paid} onChange={e => setForm(f => ({ ...f, paid: e.target.checked }))} />
            Paid
          </label>
          <button type="submit" className="btn btn-primary">Add</button>
        </form>
      </div>

      {loading ? <div className="spinner" /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map(r => (
            <div key={r._id} className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>{r.clientName}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    ₹{Number(r.amount).toLocaleString('en-IN')} · {r.paid ? '✅ Paid' : '❌ Unpaid'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => togglePaid(r._id, !r.paid)}>
                    Mark {r.paid ? 'unpaid' : 'paid'}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => creditEmployee(r._id)}>
                    Credit employee
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
