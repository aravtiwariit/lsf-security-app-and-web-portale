import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { downloadExportBlob } from '../../utils/downloadExport';

interface Employee { _id: string; name: string; address: string; idNumber: string; employeePhoto?: string; serviceType: string; assignedClient?: { buildingName: string }; createdAt: string; }

export default function AdminEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [exporting, setExporting] = useState<'none' | 'registry' | 'portal'>('none');

  useEffect(() => { fetchEmployees(); }, []);

  const fetchEmployees = async () => {
    try { const res = await api.get('/employees'); setEmployees(res.data); }
    catch { toast.error('Failed to load employees'); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this employee?')) return;
    try { await api.delete(`/employees/${id}`); setEmployees(p => p.filter(e => e._id !== id)); toast.success('Removed'); }
    catch { toast.error('Failed'); }
  };

  const downloadRegistry = async () => {
    setExporting('registry');
    try {
      await downloadExportBlob('/exports/employees-registry', 'lvsf-employee-registry.xlsx');
    } finally {
      setExporting('none');
    }
  };

  const downloadPortalUsers = async () => {
    setExporting('portal');
    try {
      await downloadExportBlob('/exports/portal-employees', 'lvsf-portal-employees.xlsx');
    } finally {
      setExporting('none');
    }
  };

  const serviceColors: Record<string, string> = { Watchman: '#2980b9', Bouncer: '#8e44ad', Sweeper: '#16a085' };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <h2 className="section-title" style={{ margin: 0 }}>👷 <span>Employee</span> List</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadRegistry} disabled={exporting !== 'none'}>
            {exporting === 'registry' ? '⏳…' : '📥 Registry Excel'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadPortalUsers} disabled={exporting !== 'none'}>
            {exporting === 'portal' ? '⏳…' : '📥 Portal users Excel'}
          </button>
          <a href="/add-employee" className="btn btn-primary btn-sm">+ Add Employee</a>
        </div>
      </div>

      {loading ? <div className="loading-screen"><div className="spinner" /></div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
            {employees.map(emp => (
              <div key={emp._id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelected(emp)}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {emp.employeePhoto
                    ? <img src={emp.employeePhoto} alt={emp.name} style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }} />
                    : <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, flexShrink: 0 }}>{emp.name?.[0]?.toUpperCase()}</div>
                  }
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{emp.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>ID: {emp.idNumber}</div>
                    <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 20, background: serviceColors[emp.serviceType] + '22', color: serviceColors[emp.serviceType], border: `1px solid ${serviceColors[emp.serviceType]}44`, fontWeight: 600 }}>{emp.serviceType}</span>
                  </div>
                </div>
                {emp.assignedClient && (
                  <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    📍 {emp.assignedClient.buildingName}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                  <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={e => { e.stopPropagation(); setSelected(emp); }}>View</button>
                  <button className="btn btn-danger btn-sm" onClick={e => { e.stopPropagation(); handleDelete(emp._id); }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
          {employees.length === 0 && <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>No employees yet. Add one!</div>}
        </>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Employee Profile</h3>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                {selected.employeePhoto
                  ? <img src={selected.employeePhoto} alt={selected.name} style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)', marginBottom: 8 }} />
                  : <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, margin: '0 auto 8px' }}>{selected.name?.[0]?.toUpperCase()}</div>
                }
                <h3>{selected.name}</h3>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>ID: {selected.idNumber}</span>
              </div>
              <div style={{ fontSize: 13 }}>
                <div style={{ padding: '8px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Service Type</span><span>{selected.serviceType}</span></div>
                <div style={{ padding: '8px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Address</span><span style={{ textAlign: 'right', maxWidth: '60%' }}>{selected.address || '—'}</span></div>
                <div style={{ padding: '8px 0', display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Client</span><span>{selected.assignedClient?.buildingName || '—'}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
