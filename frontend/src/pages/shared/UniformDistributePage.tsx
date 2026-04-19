import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const KINDS = [
  { key: 'shirt', label: 'Shirt' },
  { key: 'pant', label: 'Pant' },
  { key: 'shoe', label: 'Shoes' },
  { key: 'cap', label: 'Cap' },
] as const;

export default function UniformDistributePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [qty, setQty] = useState<Record<string, number>>({ shirt: 0, pant: 0, shoe: 0, cap: 0 });
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const search = async () => {
    if (!q.trim()) return;
    setSearching(true);
    try {
      const res = await api.get('/users/search', { params: { q: q.trim() } });
      setResults(res.data);
      if (res.data.length === 0) toast.error('No users found');
    } catch {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const submit = async () => {
    if (!selected) return toast.error('Select an employee');
    const items = KINDS.filter(k => (qty[k.key] || 0) > 0).map(k => ({ kind: k.key, quantity: qty[k.key] }));
    if (items.length === 0) return toast.error('Enter at least one quantity');
    setSubmitting(true);
    try {
      await api.post('/uniform/distribute', { employeeUserId: selected._id, items });
      toast.success('Uniform issued');
      setQty({ shirt: 0, pant: 0, shoe: 0, cap: 0 });
      navigate(-1);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>📦 <span>Issue</span> uniform</h2>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="input-group">
          <label>Search by name or employee ID</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Name or code" onKeyDown={e => e.key === 'Enter' && search()} />
            <button type="button" className="btn btn-primary" disabled={searching} onClick={search}>Search</button>
          </div>
        </div>
        {results.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {results.map(u => (
              <button
                key={u._id}
                type="button"
                className="card"
                onClick={() => setSelected(u)}
                style={{
                  padding: 10,
                  textAlign: 'left',
                  border: selected?._id === u._id ? '2px solid var(--primary)' : undefined,
                }}
              >
                <strong>{u.name}</strong>
                <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>{u.idNumber || '—'}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Quantities for {selected.name}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {KINDS.map(({ key, label }) => (
              <div className="input-group" key={key}>
                <label>{label}</label>
                <input
                  type="number"
                  min={0}
                  value={qty[key]}
                  onChange={e => setQty(p => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))}
                />
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-primary" style={{ marginTop: 16 }} disabled={submitting} onClick={submit}>
            {submitting ? 'Submitting…' : 'Confirm issue'}
          </button>
        </div>
      )}
    </div>
  );
}
