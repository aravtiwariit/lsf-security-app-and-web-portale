import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation?: string;
  totalPaid: number;
  isActive: boolean;
  createdAt: string;
  canShareLocation?: boolean;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee', designation: '', canShareLocation: false });

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  const openAdd = () => {
    setEditUser(null);
    setForm({ name: '', email: '', password: '', role: 'employee', designation: '', canShareLocation: false });
    setShowModal(true);
  };
  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      designation: u.designation || '',
      canShareLocation: !!u.canShareLocation,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editUser) {
        const data: any = { name: form.name, email: form.email, role: form.role, designation: form.designation, canShareLocation: !!form.canShareLocation };
        if (form.password) data.password = form.password;
        const res = await api.put(`/users/${editUser._id}`, data);
        setUsers(prev => prev.map(u => u._id === editUser._id ? res.data : u));
        toast.success('User updated');
      } else {
        const res = await api.post('/users', form);
        setUsers(prev => [res.data, ...prev]);
        toast.success('User added');
      }
      setShowModal(false);
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this user?')) return;
    try { await api.delete(`/users/${id}`); setUsers(prev => prev.filter(u => u._id !== id)); toast.success('Deleted'); }
    catch { toast.error('Failed to delete'); }
  };

  const roleColors: Record<string, string> = { admin: 'badge-admin', manager: 'badge-manager', rounder_supervisor: 'badge-manager', employee: 'badge-employee' };

  return (
    <>
      <div className="fade-in">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 className="section-title" style={{ margin: 0 }}>👥 <span>User</span> Management</h2>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>+ Add User</button>
        </div>

        {loading ? <div className="loading-screen"><div className="spinner" /></div> : (
          <div className="card table-container">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Location</th><th>Designation</th><th>Total Paid</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12 }}>{u.name?.[0]?.toUpperCase()}</div>
                      <span>{u.name}</span>
                    </div></td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{u.email}</td>
                    <td><span className={`badge ${roleColors[u.role] || 'badge-employee'}`}>{u.role.replace('_', ' ')}</span></td>
                    <td>
                      {u.role === 'admin'
                        ? <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</span>
                        : u.canShareLocation
                          ? <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--success)' }}>Allowed</span>
                          : <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Disabled</span>
                      }
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{u.designation || '—'}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>₹{(u.totalPaid || 0).toLocaleString('en-IN')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u._id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editUser ? 'Edit User' : 'Add User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="input-group"><label>Name</label><input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Full Name" /></div>
                <div className="input-group"><label>Email</label><input required type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="Email" /></div>
                <div className="input-group"><label>Password {editUser && '(leave blank to keep)'}</label><input type="password" required={!editUser} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Password" /></div>
                <div className="input-group"><label>Role</label>
                  <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                    <option value="employee">Employee</option>
                    <option value="rounder_supervisor">Rounder Supervisor</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {form.role !== 'admin' && (
                  <div className="input-group" style={{ marginTop: 4 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, textTransform: 'none', letterSpacing: 0, fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={!!form.canShareLocation}
                        onChange={(e) => setForm(p => ({ ...p, canShareLocation: e.target.checked }))}
                        style={{ width: 16, height: 16 }}
                      />
                      Allow Live Location for this user (show ON/OFF toggle)
                    </label>
                  </div>
                )}
                <div className="input-group"><label>Designation</label><input value={form.designation} onChange={e => setForm(p => ({ ...p, designation: e.target.value }))} placeholder="e.g. Security Guard" /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editUser ? 'Update' : 'Add User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
