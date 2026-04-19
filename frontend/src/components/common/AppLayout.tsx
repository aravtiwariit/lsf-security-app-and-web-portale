import React from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/images/logo.jpeg';

const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);
const FeedIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
  </svg>
);
const ProfileIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const BellIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

export default function AppLayout() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Administrator', manager: 'Manager',
      rounder_supervisor: 'Rounder Supervisor', employee: 'Employee',
    };
    return labels[role] || role;
  };

  const location = useLocation();

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-logo">
          <img src={logo} alt="LVSF Logo" />
          <h1>LVSF <span>Force</span></h1>
        </div>
        <div className="header-right">
          <div className="header-user">
            {user?.profilePhoto
              ? <img src={user.profilePhoto} alt={user.name} className="avatar avatar-sm" />
              : <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>
                  {user?.name?.[0]?.toUpperCase()}
                </div>
            }
            <div className="header-user-info">
              <span>{user?.name}</span>
              <small>{getRoleLabel(user?.role || '')}</small>
            </div>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <div className="page-content">
          <Outlet />
        </div>
      </main>

      <nav className="app-footer">
        <NavLink to="/" end className={({ isActive }) => `footer-tab ${isActive ? 'active' : ''}`}>
          <HomeIcon /><span>Home</span>
        </NavLink>
        <NavLink to="/feed" className={({ isActive }) => `footer-tab ${isActive ? 'active' : ''}`}>
          <FeedIcon /><span>Feed</span>
        </NavLink>
        {isAdmin && (
          <button
            type="button"
            className={`footer-tab ${location.pathname.startsWith('/admin/notifications') ? 'active' : ''}`}
            onClick={() => navigate('/admin/notifications')}
          >
            <BellIcon /><span>Alerts</span>
          </button>
        )}
        <NavLink to="/profile" className={({ isActive }) => `footer-tab ${isActive ? 'active' : ''}`}>
          <ProfileIcon /><span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}
