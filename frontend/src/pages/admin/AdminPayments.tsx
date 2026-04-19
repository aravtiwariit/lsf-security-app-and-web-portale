import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

interface UserPayment { _id: string; name: string; role: string; totalPaid: number; paymentHistory: Array<{ amount: number; date: string; description: string }>; }

export default function AdminPayments() {
  const [section, setSection] = useState<'employees' | 'managers'>('employees');
  const [users, setUsers] = useState<UserPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserPayment | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', date: new Date().toISOString().split('T')[0], description: '' });

  useEffect(() => { fetchUsers(); }, [section]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/payments?role=${section}`);
      setUsers(res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      await api.post(`/payments/${selectedUser._id}`, payForm);
      toast.success('Payment added');
      setShowModal(false);
      fetchUsers();
    } catch { toast.error('Failed to add payment'); }
  };

  const openPayModal = (u: UserPayment) => { setSelectedUser(u); setPayForm({ amount: '', date: new Date().toISOString().split('T')[0], description: '' }); setShowModal(true); };

  return (
    <div className="fade-in">
      <h2 className="section-title" style={{ marginBottom: 20 }}>💰 <span>Payment</span> Management</h2>

      {/* Section Toggle */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['employees', 'managers'] as const).map(s => (
          <button key={s} className={`btn ${section === s ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => setSection(s)}>
            {s === 'employees' ? '👷 Employees' : '👔 Managers / Rounders'}
          </button>
        ))}
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {users.map(u => (
            <div key={u._id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16 }}>{u.name?.[0]?.toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                    <span className="badge badge-employee" style={{ fontSize: 10 }}>{u.role.replace('_', ' ')}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Paid</div>
                    <div style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, color: 'var(--success)' }}>₹{(u.totalPaid || 0).toLocaleString('en-IN')}</div>
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={() => openPayModal(u)}>+ Add</button>
                </div>
              </div>

              {/* Payment History */}
              {u.paymentHistory && u.paymentHistory.length > 0 && (
                <div style={{ marginTop: 12, borderTop: '1px solid var(--border-light)', paddingTop: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Recent Payments</div>
                  {u.paymentHistory.slice(-3).reverse().map((p, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border-light)', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)' }}>{new Date(p.date).toLocaleDateString('en-IN')} · {p.description || 'Payment'}</span>
                      <span style={{ color: 'var(--success)', fontWeight: 600 }}>+₹{Number(p.amount).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Payment — {selectedUser.name}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddPayment}>
              <div className="modal-body">
                <div className="input-group"><label>Amount (₹)</label><input required type="number" min="1" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} placeholder="Enter amount" /></div>
                <div className="input-group"><label>Date</label><input required type="date" value={payForm.date} onChange={e => setPayForm(p => ({ ...p, date: e.target.value }))} /></div>
                <div className="input-group"><label>Description</label><input value={payForm.description} onChange={e => setPayForm(p => ({ ...p, description: e.target.value }))} placeholder="e.g. March salary" /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
