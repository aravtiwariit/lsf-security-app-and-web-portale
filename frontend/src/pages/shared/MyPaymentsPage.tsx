import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

interface PaymentRecord { amount: number; date: string; description: string; }

export default function MyPaymentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?._id) return;
    api.get(`/payments/${user._id}`)
      .then(res => { setPayments(res.data.paymentHistory || []); setTotalPaid(res.data.totalPaid || 0); })
      .catch(() => toast.error('Failed to load payments'))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>💰 <span>My</span> Payments</h2>
      </div>

      {/* Total Card */}
      <div style={{ background: 'linear-gradient(135deg, var(--secondary), #1e3a2f)', borderRadius: 'var(--radius)', padding: '24px', marginBottom: 20, border: '1px solid rgba(39,174,96,0.2)', textAlign: 'center' }}>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Total Amount Received</p>
        <div style={{ fontFamily: 'var(--font-heading)', fontSize: 36, fontWeight: 700, color: 'var(--success)' }}>
          ₹{totalPaid.toLocaleString('en-IN')}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>{payments.length} payment{payments.length !== 1 ? 's' : ''} total</p>
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div> : (
        <div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Payment History</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {payments.length === 0
              ? <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No payment records yet</div>
              : [...payments].reverse().map((p, i) => (
                <div key={i} className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{p.description || 'Salary Payment'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {new Date(p.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, color: 'var(--success)' }}>
                    +₹{Number(p.amount).toLocaleString('en-IN')}
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
}
