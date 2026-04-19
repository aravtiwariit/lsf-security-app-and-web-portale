import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const KINDS = [
  { key: 'shirt', label: 'Shirt' },
  { key: 'pant', label: 'Pant' },
  { key: 'shoe', label: 'Shoes' },
  { key: 'cap', label: 'Cap / Topi' },
] as const;

export default function AdminUniformPage() {
  const [stock, setStock] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get('/uniform/stock')
      .then(r => setStock(r.data))
      .catch(() => toast.error('Failed to load stock'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const updateField = (kind: string, field: 'qty' | 'unitPrice', val: string) => {
    const n = Number(val);
    if (!stock) return;
    setStock({
      ...stock,
      [kind]: { ...stock[kind], [field]: Number.isFinite(n) ? n : 0 },
    });
  };

  const save = async () => {
    if (!stock) return;
    setSaving(true);
    try {
      const body: any = {};
      KINDS.forEach(({ key }) => {
        body[key] = {
          qty: stock[key]?.qty ?? 0,
          unitPrice: stock[key]?.unitPrice ?? 0,
        };
      });
      const res = await api.put('/uniform/stock', body);
      setStock(res.data);
      toast.success('Stock saved');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !stock) {
    return <div className="loading-screen"><div className="spinner" /></div>;
  }

  return (
    <div className="fade-in">
      <h2 className="section-title" style={{ marginBottom: 20 }}>👔 <span>Uniform</span> inventory</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>
        Set quantity on hand and unit price. Remaining = quantity below (updated when you distribute from the Issue screen).
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          {KINDS.map(({ key, label }) => (
            <div key={key}>
              <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--primary)' }}>{label}</div>
              <div className="input-group">
                <label>Quantity remaining</label>
                <input
                  type="number"
                  min={0}
                  value={stock[key]?.qty ?? 0}
                  onChange={e => updateField(key, 'qty', e.target.value)}
                />
              </div>
              <div className="input-group">
                <label>Unit price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={stock[key]?.unitPrice ?? 0}
                  onChange={e => updateField(key, 'unitPrice', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} disabled={saving} onClick={save}>
          {saving ? 'Saving…' : 'Save inventory'}
        </button>
      </div>
    </div>
  );
}
