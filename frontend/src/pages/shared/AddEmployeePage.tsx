import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee' as 'employee' | 'manager' | 'rounder_supervisor',
    employeeId: '',
    phone: '',
    address: '',
    designation: '',
    serviceType: 'Watchman',
    assignedClient: '',
    canShareLocation: false,
  });
  const [idProofPhoto, setIdProofPhoto] = useState<string>('');
  const [employeePhoto, setEmployeePhoto] = useState<string>('');
  const [signature, setSignature] = useState<string>('');
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.get('/clients').then(r => setClients(r.data)).catch(() => {}); }, []);

  const handleFileRead = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast.error('File too large (max 3MB)');
    const reader = new FileReader();
    reader.onload = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.employeeId || !form.email || !form.password) {
      return toast.error('Name, Employee ID, email and password are required');
    }
    setLoading(true);
    try {
      await api.post('/employees/with-login', {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        employeeId: form.employeeId,
        phone: form.phone || undefined,
        address: form.address || undefined,
        designation: form.designation || undefined,
        serviceType: form.serviceType,
        assignedClient: form.assignedClient || undefined,
        canShareLocation: form.canShareLocation,
        idProofPhoto,
        employeePhoto,
        signature,
      });
      toast.success('Employee registered with app login!');
      navigate(-1);
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed to register'); }
    finally { setLoading(false); }
  };

  const PhotoUpload = ({ label, value, setter, required }: { label: string; value: string; setter: (v: string) => void; required?: boolean }) => (
    <div className="input-group">
      <label>{label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}</label>
      {value ? (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img src={value} alt={label} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '2px solid var(--border)' }} />
          <button type="button" onClick={() => setter('')} style={{ position: 'absolute', top: -8, right: -8, background: 'var(--danger)', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', color: '#fff', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </div>
      ) : (
        <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', border: '2px dashed var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', gap: 6, transition: 'border-color 0.2s' }}>
          <span style={{ fontSize: 24 }}>📷</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Click to upload</span>
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileRead(setter)} />
        </label>
      )}
    </div>
  );

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>➕ <span>Register</span> employee + login</h2>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
            Creates portal login and employee record. Employee ID must be unique across all users.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group" style={{ gridColumn: '1 / -1' }}>
              <label>Full name <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Full name" />
            </div>
            <div className="input-group">
              <label>Employee ID <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input required value={form.employeeId} onChange={e => setForm(p => ({ ...p, employeeId: e.target.value }))} placeholder="Unique ID on ID card" />
            </div>
            <div className="input-group">
              <label>Role <span style={{ color: 'var(--danger)' }}>*</span></label>
              <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value as typeof form.role }))}>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="rounder_supervisor">Rounder supervisor</option>
              </select>
            </div>
            <div className="input-group">
              <label>Email (login) <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input required type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="input-group">
              <label>Password <span style={{ color: 'var(--danger)' }}>*</span></label>
              <input required type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} minLength={6} />
            </div>
            <div className="input-group">
              <label>Phone</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div className="input-group">
              <label>Designation</label>
              <input value={form.designation} onChange={e => setForm(p => ({ ...p, designation: e.target.value }))} placeholder="Optional" />
            </div>
            <div className="input-group">
              <label>Service type</label>
              <select value={form.serviceType} onChange={e => setForm(p => ({ ...p, serviceType: e.target.value }))}>
                <option>Watchman</option><option>Bouncer</option><option>Sweeper</option>
              </select>
            </div>
            <div className="input-group" style={{ gridColumn: '1 / -1' }}>
              <label>Address</label>
              <textarea value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} rows={2} />
            </div>
            <div className="input-group" style={{ gridColumn: '1 / -1' }}>
              <label>Assigned client</label>
              <select value={form.assignedClient} onChange={e => setForm(p => ({ ...p, assignedClient: e.target.value }))}>
                <option value="">— None —</option>
                {clients.map(c => <option key={c._id} value={c._id}>{c.buildingName}</option>)}
              </select>
            </div>
            <label style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.canShareLocation}
                onChange={e => setForm(p => ({ ...p, canShareLocation: e.target.checked }))}
              />
              Allow live location (admin can turn on map sharing for this user)
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 8 }}>
            <PhotoUpload label="ID proof" value={idProofPhoto} setter={setIdProofPhoto} />
            <PhotoUpload label="Employee photo" value={employeePhoto} setter={setEmployeePhoto} />
            <PhotoUpload label="Signature" value={signature} setter={setSignature} />
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? '⏳ Saving…' : '✅ Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
