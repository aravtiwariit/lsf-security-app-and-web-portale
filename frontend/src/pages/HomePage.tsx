import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import securityTeam from '../assets/images/security_team.png';
import api from '../utils/api';

const icons: Record<string, React.ReactNode> = {
  payments: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  employees: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  clients: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  billing: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  attendance: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>,
  location: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  addEmployee: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>,
  addClient: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><line x1="12" y1="6" x2="12" y2="12"/><line x1="9" y1="9" x2="15" y2="9"/></svg>,
  myAttendance: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  myPayments: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  liveLocation: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/></svg>,
  idCard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h2M7 11h6"/></svg>,
  uniform: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M6 3h12l2 4v16H4V7z"/><path d="M8 7h8"/></svg>,
  billHistory: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>,
};

interface GridButton { label: string; icon: React.ReactNode; path: string; color?: string; }

export default function HomePage() {
  const { user, isAdmin, isManager, updateUser } = useAuth();
  const navigate = useNavigate();
  const [dutyModalOpen, setDutyModalOpen] = useState(false);
  const [dutyLoading, setDutyLoading] = useState(false);
  const [dutySummary, setDutySummary] = useState<{ counts: { onDuty: number; offDuty: number }; onDuty: any[]; offDuty: any[] } | null>(null);

  const canToggleLiveLocation = user?.role !== 'admin' && !!user?.canShareLocation;
  const isOnDuty = !!user?.isOnDuty;
  const isSharing = !!user?.isSharingLocation;

  const roleLabel = useMemo(() => {
    const labels: Record<string, string> = { admin: 'Administrator', manager: 'Manager', rounder_supervisor: 'Rounder Supervisor', employee: 'Security Personnel' };
    return labels[user?.role || ''] || '';
  }, [user?.role]);

  const adminButtons: GridButton[] = [
    { label: 'Payments', icon: icons.payments, path: '/admin/payments' },
    { label: 'Employees', icon: icons.employees, path: '/admin/employees' },
    { label: 'Clients', icon: icons.clients, path: '/admin/clients' },
    { label: 'Billing', icon: icons.billing, path: '/admin/billing' },
    { label: 'Bill history', icon: icons.billHistory, path: '/admin/bills' },
    { label: 'Attendance', icon: icons.attendance, path: '/admin/attendance' },
    { label: 'Live Map', icon: icons.location, path: '/admin/location' },
    { label: 'Uniform stock', icon: icons.uniform, path: '/admin/uniform' },
    { label: 'Issue uniform', icon: icons.uniform, path: '/uniform/distribute' },
    { label: 'Add Employee', icon: icons.addEmployee, path: '/add-employee' },
    { label: 'Add Client', icon: icons.addClient, path: '/add-client' },
    { label: 'My ID Card', icon: icons.idCard, path: '/id-card' },
    { label: 'My Attendance', icon: icons.myAttendance, path: '/my-attendance' },
    { label: 'My Payments', icon: icons.myPayments, path: '/my-payments' },
  ];

  const managerButtons: GridButton[] = [
    { label: 'Add Employee', icon: icons.addEmployee, path: '/add-employee' },
    { label: 'Add Client', icon: icons.addClient, path: '/add-client' },
    { label: 'Attendance', icon: icons.attendance, path: '/admin/attendance' },
    { label: 'Live Map', icon: icons.location, path: '/admin/location' },
    { label: 'Issue uniform', icon: icons.uniform, path: '/uniform/distribute' },
    { label: 'My ID Card', icon: icons.idCard, path: '/id-card' },
    { label: 'My Attendance', icon: icons.myAttendance, path: '/my-attendance' },
    { label: 'My Payments', icon: icons.myPayments, path: '/my-payments' },
  ];

  const employeeButtons: GridButton[] = [
    { label: 'Live Location', icon: icons.liveLocation, path: '#location' },
    { label: 'My ID Card', icon: icons.idCard, path: '/id-card' },
    { label: 'My Attendance', icon: icons.myAttendance, path: '/my-attendance' },
    { label: 'My Payments', icon: icons.myPayments, path: '/my-payments' },
  ];

  const buttons = isAdmin ? adminButtons : isManager ? managerButtons : employeeButtons;

  const handleButtonClick = (path: string) => {
    if (path === '#location') {
      // Location sharing is controlled from Profile (On Duty toggle)
      navigate('/profile');
      return;
    }
    navigate(path);
  };

  const fetchDutySummary = async () => {
    setDutyLoading(true);
    try {
      const res = await api.get('/users/duty-summary');
      setDutySummary(res.data);
    } catch {
      toast.error('Failed to load duty summary');
    } finally {
      setDutyLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) fetchDutySummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const setOnDuty = async (next: boolean) => {
    try {
      const res = await api.patch('/users/me/on-duty', { isOnDuty: next });
      updateUser({ isOnDuty: res.data.isOnDuty });
      toast.success(next ? 'On Duty' : 'Off Duty');
      // If user goes OFF duty, ensure location sharing is stopped server-side
      if (!next) {
        try { await api.post('/location/stop'); } catch {}
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update duty');
    }
  };

  const setLiveSharing = async (next: boolean) => {
    try {
      const res = await api.patch('/users/me/location-sharing', { isSharingLocation: next });
      updateUser({ isSharingLocation: res.data.isSharingLocation, canShareLocation: res.data.canShareLocation });
      toast.success(next ? 'Live location ON' : 'Live location OFF');
      if (!next) {
        try { await api.post('/location/stop'); } catch {}
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update live location');
    }
  };

  return (
    <>
      <div className="fade-in">
      {/* Welcome Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--secondary), #1e1e3a)',
        borderRadius: 'var(--radius)', padding: '20px', marginBottom: '20px',
        border: '1px solid var(--border-light)', position: 'relative', overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '40%', overflow: 'hidden', opacity: 0.2 }}>
          <img src={securityTeam} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }}>Welcome back</p>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, marginBottom: 4 }}>
            {user?.name}
          </h2>
          <span className={`badge badge-${user?.role === 'admin' ? 'admin' : user?.role === 'employee' ? 'employee' : 'manager'}`}>
            {roleLabel}
          </span>
        </div>
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'right' }}>
          {isAdmin && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => { setDutyModalOpen(true); fetchDutySummary(); }}
              style={{ marginBottom: 10 }}
            >
              👷 On Duty: {dutySummary?.counts?.onDuty ?? '—'} · 💤 Off Duty: {dutySummary?.counts?.offDuty ?? '—'}
            </button>
          )}
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long' })}</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>
            {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date().getFullYear()}</div>
        </div>
      </div>

      {/* Duty / Live Location Controls (all users) */}
      {user?.role !== 'admin' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 800, color: 'var(--primary)' }}>Duty Status</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Set On Duty / Off Duty for today</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className={`btn btn-sm ${isOnDuty ? 'btn-success' : 'btn-secondary'}`} onClick={() => setOnDuty(true)}>
                ✅ On Duty
              </button>
              <button type="button" className={`btn btn-sm ${!isOnDuty ? 'btn-danger' : 'btn-secondary'}`} onClick={() => setOnDuty(false)}>
                💤 Off Duty
              </button>
            </div>
          </div>

          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>Live Location Sharing</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {canToggleLiveLocation ? 'Share location to Admin (updates every 30 seconds)' : 'Admin has not enabled live location for your account'}
                </div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${isSharing ? 'btn-danger' : 'btn-primary'}`}
                disabled={!canToggleLiveLocation}
                onClick={() => setLiveSharing(!isSharing)}
              >
                {isSharing ? 'Turn OFF' : 'Turn ON'}
              </button>
            </div>
            {!isOnDuty && canToggleLiveLocation && isSharing && (
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--warning)' }}>
                You are Off Duty. Turn On Duty to actually share live location.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Grid Buttons */}
      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, letterSpacing: 1, marginBottom: 14, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
        Quick Actions
      </h3>
      <div className="home-grid">
        {buttons.map((btn) => (
          <button
            key={btn.path}
            className="grid-btn"
            onClick={() => handleButtonClick(btn.path)}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </div>
      </div>

      {/* Admin duty summary modal */}
      {dutyModalOpen && (
        <div className="modal-overlay" onClick={() => setDutyModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Duty Summary</h3>
              <button className="modal-close" onClick={() => setDutyModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              {dutyLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Loading…</span>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                    <div className="card" style={{ padding: 12, flex: '1 1 200px' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>On Duty</div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 800, color: 'var(--success)' }}>
                        {dutySummary?.counts?.onDuty ?? 0}
                      </div>
                    </div>
                    <div className="card" style={{ padding: 12, flex: '1 1 200px' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Off Duty</div>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: 22, fontWeight: 800, color: 'var(--danger)' }}>
                        {dutySummary?.counts?.offDuty ?? 0}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 800, marginBottom: 8, color: 'var(--success)' }}>✅ On Duty</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(dutySummary?.onDuty || []).map((u: any) => (
                          <div key={u._id} className="card" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: 13 }}>{u.name}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{String(u.role || '').replace('_', ' ')}</span>
                          </div>
                        ))}
                        {(dutySummary?.onDuty || []).length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No one is On Duty.</div>}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, marginBottom: 8, color: 'var(--danger)' }}>💤 Off Duty</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(dutySummary?.offDuty || []).map((u: any) => (
                          <div key={u._id} className="card" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: 13 }}>{u.name}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{String(u.role || '').replace('_', ' ')}</span>
                          </div>
                        ))}
                        {(dutySummary?.offDuty || []).length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No one is Off Duty.</div>}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" type="button" onClick={() => setDutyModalOpen(false)}>Close</button>
              <button className="btn btn-secondary" type="button" onClick={fetchDutySummary}>Refresh</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
