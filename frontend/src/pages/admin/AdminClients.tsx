import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { downloadExportBlob } from '../../utils/downloadExport';

interface Client { _id: string; buildingName: string; address?: string; gstNumber?: string; mobileNumber?: string; email?: string; workers: { watchman: { count: number; rate: number }; bouncer: { count: number; rate: number }; sweeper: { count: number; rate: number } }; }

export default function AdminClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Client | null>(null);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => { fetchClients(); }, []);

  const fetchClients = async () => {
    try { const res = await api.get('/clients'); setClients(res.data); }
    catch { toast.error('Failed to load clients'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this client?')) return;
    try { await api.delete(`/clients/${id}`); setClients(p => p.filter(c => c._id !== id)); toast.success('Removed'); }
    catch { toast.error('Failed'); }
  };

  const downloadExcel = async () => {
    setExporting(true);
    try {
      await downloadExportBlob('/exports/clients', 'lvsf-clients.xlsx');
    } finally {
      setExporting(false);
    }
  };

  const filtered = clients.filter(c => c.buildingName.toLowerCase().includes(search.toLowerCase()));

  const getTotalWorkers = (c: Client) => (c.workers?.watchman?.count || 0) + (c.workers?.bouncer?.count || 0) + (c.workers?.sweeper?.count || 0);

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <h2 className="section-title" style={{ margin: 0 }}>🏢 <span>Client</span> List</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadExcel} disabled={exporting}>
            {exporting ? '⏳…' : '📥 Download Excel'}
          </button>
          <a href="/add-client" className="btn btn-primary btn-sm">+ Add Client</a>
        </div>
      </div>

      <div className="input-group">
        <input type="text" placeholder="🔍 Search clients..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? <div className="loading-screen"><div className="spinner" /></div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {filtered.map(client => (
            <div key={client._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontWeight: 700, marginBottom: 4 }}>{client.buildingName}</h3>
                  {client.address && <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{client.address}</p>}
                </div>
                <span style={{ background: 'rgba(192,57,43,0.15)', color: 'var(--primary)', borderRadius: 20, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}>{getTotalWorkers(client)} workers</span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                {client.workers?.watchman?.count > 0 && <span style={{ fontSize: 11, background: '#2980b922', color: '#2980b9', borderRadius: 20, padding: '2px 8px' }}>👮 {client.workers.watchman.count} Watchman</span>}
                {client.workers?.bouncer?.count > 0 && <span style={{ fontSize: 11, background: '#8e44ad22', color: '#8e44ad', borderRadius: 20, padding: '2px 8px' }}>💪 {client.workers.bouncer.count} Bouncer</span>}
                {client.workers?.sweeper?.count > 0 && <span style={{ fontSize: 11, background: '#16a08522', color: '#16a085', borderRadius: 20, padding: '2px 8px' }}>🧹 {client.workers.sweeper.count} Sweeper</span>}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
                {client.mobileNumber && <div>📞 {client.mobileNumber}</div>}
                {client.gstNumber && <div>🏛️ GST: {client.gstNumber}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setSelected(client)}>View</button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(client._id)}>Del</button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>No clients found.</div>}
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>🏢 {selected.buildingName}</h3><button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
            <div className="modal-body" style={{ fontSize: 13 }}>
              {[
                ['Address', selected.address], ['GST Number', selected.gstNumber], ['Mobile', selected.mobileNumber], ['Email', selected.email],
                ['Watchman', `${selected.workers?.watchman?.count || 0} @ ₹${selected.workers?.watchman?.rate || 0}`],
                ['Bouncer', `${selected.workers?.bouncer?.count || 0} @ ₹${selected.workers?.bouncer?.rate || 0}`],
                ['Sweeper', `${selected.workers?.sweeper?.count || 0} @ ₹${selected.workers?.sweeper?.rate || 0}`],
              ].map(([label, val]) => val && (
                <div key={label} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span><span>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
