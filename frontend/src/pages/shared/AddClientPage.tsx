import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

export default function AddClientPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    buildingName: '', address: '', gstNumber: '', mobileNumber: '', email: '',
    watchmanCount: '', watchmanRate: '',
    bouncerCount: '', bouncerRate: '',
    sweeperCount: '', sweeperRate: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.buildingName) return toast.error('Building name is required');
    setLoading(true);
    try {
      await api.post('/clients', {
        buildingName: form.buildingName,
        address: form.address,
        gstNumber: form.gstNumber,
        mobileNumber: form.mobileNumber,
        email: form.email,
        workers: {
          watchman: { count: Number(form.watchmanCount) || 0, rate: Number(form.watchmanRate) || 0 },
          bouncer: { count: Number(form.bouncerCount) || 0, rate: Number(form.bouncerRate) || 0 },
          sweeper: { count: Number(form.sweeperCount) || 0, rate: Number(form.sweeperRate) || 0 },
        },
      });
      toast.success('Client added successfully!');
      navigate(-1);
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed to add client'); }
    finally { setLoading(false); }
  };

  const f = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm(p => ({ ...p, [key]: e.target.value })),
  });

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>🏢 <span>Add</span> Client</h2>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="input-group"><label>Building / Company Name <span style={{ color: 'var(--danger)' }}>*</span></label><input required placeholder="e.g. Galaxy Apartments" {...f('buildingName')} /></div>
          <div className="input-group"><label>Address</label><input placeholder="Full address" {...f('address')} /></div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group"><label>GST Number</label><input placeholder="22AAAAA0000A1Z5" {...f('gstNumber')} /></div>
            <div className="input-group"><label>Mobile Number</label><input type="tel" placeholder="9876543210" {...f('mobileNumber')} /></div>
          </div>

          <div className="input-group"><label>Email</label><input type="email" placeholder="client@example.com" {...f('email')} /></div>

          {/* Workers Section */}
          <div style={{ margin: '16px 0 12px', padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--primary)' }}>
            <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--primary)' }}>Workers & Rates</h4>

            {([
              { label: 'Watchman', countKey: 'watchmanCount', rateKey: 'watchmanRate' },
              { label: 'Bouncer', countKey: 'bouncerCount', rateKey: 'bouncerRate' },
              { label: 'Sweeper', countKey: 'sweeperCount', rateKey: 'sweeperRate' },
            ] as const).map(row => (
              <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 1fr', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{row.label}</span>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <input type="number" min="0" placeholder="Count" {...f(row.countKey)} />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <input type="number" min="0" placeholder="Rate (₹/month)" {...f(row.rateKey)} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? '⏳ Adding...' : '✅ Add Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
