import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import logo from '../../assets/images/logo.jpeg';
import guardImg from '../../assets/images/guard.png';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return toast.error('Please fill all fields');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Panel */}
      <div className="login-left">
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 480 }}>
          <div style={{ marginBottom: 32 }}>
            <img src={logo} alt="LVSF Logo" style={{ width: 100, height: 100, objectFit: 'contain', marginBottom: 16 }} />
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 36, fontWeight: 700, letterSpacing: 2, marginBottom: 8 }}>
              LAKSHYA VIDHEE<br /><span style={{ color: 'var(--primary)' }}>SECURITY FORCE</span>
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6 }}>
              Professional Security Management System<br />
              Track · Manage · Protect
            </p>
          </div>

          <div style={{ position: 'relative', height: 340 }}>
            <img src={guardImg} alt="Security Guard" style={{
              height: '100%', objectFit: 'contain', objectPosition: 'center',
              filter: 'drop-shadow(0 10px 40px rgba(192,57,43,0.3))',
            }} />
            {/* Animated rings */}
            <div style={{
              position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
              width: 200, height: 200, borderRadius: '50%',
              border: '1px solid rgba(192,57,43,0.2)',
              animation: 'ping 2s cubic-bezier(0,0,0.2,1) infinite',
            }} />
          </div>

          <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginTop: 24 }}>
            {['24/7 Support', 'Live Tracking', 'Secure Access'].map(f => (
              <div key={f} style={{ textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(192,57,43,0.15)', border: '1px solid rgba(192,57,43,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>
                  <span style={{ color: 'var(--primary)', fontSize: 16 }}>✦</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: 0.5 }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="login-right">
        <div className="login-form fade-in">
          <div className="login-logo">
            <img src={logo} alt="LVSF" />
            <h2>Welcome Back</h2>
            <p>Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading} style={{ marginTop: 8, padding: '14px', fontSize: 15, fontFamily: 'var(--font-heading)', letterSpacing: 1 }}>
              {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Signing In...</> : '🔐 SIGN IN'}
            </button>
          </form>

          <div style={{ marginTop: 24, padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginBottom: 8 }}>Default Admin Credentials</p>
            <p style={{ fontSize: 12, color: 'var(--text-light)', textAlign: 'center' }}>admin@lvsf.com / Admin@123</p>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
              Run <code style={{ color: 'var(--accent)' }}>POST /api/auth/seed-admin</code> first
            </p>
          </div>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-muted)' }}>
            © 2024 Lakshya Vidhee Security Force
          </p>
        </div>
      </div>

      <style>{`
        @keyframes ping {
          75%, 100% { transform: translateX(-50%) scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
