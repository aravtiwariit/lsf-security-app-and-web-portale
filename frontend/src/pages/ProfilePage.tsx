import React, { useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = { admin: 'Administrator', manager: 'Manager', rounder_supervisor: 'Rounder Supervisor', employee: 'Security Personnel' };
    return labels[role] || role;
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error('Photo must be under 2MB');

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await api.put('/auth/profile-photo', { photo: base64 });
        updateUser({ profilePhoto: base64 });
        toast.success('Profile photo updated!');
      } catch { toast.error('Failed to update photo'); }
    };
    reader.readAsDataURL(file);
  };

  const InfoRow = ({ label, value }: { label: string; value?: string }) => (
    <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 13, color: 'var(--text-light)', fontWeight: 500 }}>{value || '—'}</span>
    </div>
  );

  return (
    <div className="fade-in">
      <h2 className="section-title">👤 My <span>Profile</span></h2>

      <div className="profile-hero">
        <div className="profile-avatar-wrapper">
          {user?.profilePhoto
            ? <img src={user.profilePhoto} alt={user.name} />
            : <div style={{ width: 90, height: 90, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--primary-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, color: '#fff', border: '3px solid var(--primary)' }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
          }
          <div className="profile-avatar-edit" onClick={() => fileRef.current?.click()}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />

        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{user?.name}</h2>
        <span className={`badge badge-${user?.role === 'admin' ? 'admin' : user?.role === 'employee' ? 'employee' : 'manager'}`} style={{ marginBottom: 8, display: 'inline-block' }}>
          {getRoleLabel(user?.role || '')}
        </span>
        {user?.designation && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.designation}</p>}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 12, color: 'var(--primary)' }}>Account Information</h3>
        <InfoRow label="Full Name" value={user?.name} />
        <InfoRow label="Email" value={user?.email} />
        <InfoRow label="Role" value={getRoleLabel(user?.role || '')} />
        <InfoRow label="Designation" value={user?.designation} />
      </div>

      {user?.role !== 'admin' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 12, color: 'var(--primary)' }}>Duty & Live Location</h3>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            On Duty / Off Duty aur Live Location sharing controls ab Home page se manage hote hain.
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 12, color: 'var(--primary)' }}>Payment Summary</h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Total Received</span>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 700, color: 'var(--success)' }}>
            ₹{(user?.totalPaid || 0).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <button
        className="btn btn-danger btn-full"
        onClick={() => {
          if (window.confirm('Are you sure you want to sign out?')) logout();
        }}
        style={{ marginTop: 8 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Sign Out
      </button>
    </div>
  );
}
