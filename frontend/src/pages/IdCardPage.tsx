import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/images/logo.jpeg';

const COMPANY_SITE = 'lakshyagroups.com';
const COMPANY_PHONE = '9699520007';

export default function IdCardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);

  const download = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#1a1a2e',
      });
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `LVSF-ID-${user?.idNumber || user?._id || 'card'}.png`;
      a.click();
    } catch {
      /* ignore */
    }
  };

  if (!user) return null;

  const photo = user.profilePhoto;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>🪪 <span>My ID</span> Card</h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={download}>⬇️ Download PNG</button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 40px' }}>
        <div
          ref={cardRef}
          style={{
            width: 340,
            minHeight: 220,
            borderRadius: 16,
            overflow: 'hidden',
            position: 'relative',
            border: '2px solid rgba(192,57,43,0.5)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: `url(${logo})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.12,
          }} />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(135deg, rgba(26,26,46,0.97) 0%, rgba(22,33,62,0.95) 100%)',
          }} />
          <div style={{ position: 'relative', zIndex: 1, padding: 20, display: 'flex', gap: 16 }}>
            <div style={{ flexShrink: 0 }}>
              {photo ? (
                <img
                  src={photo}
                  alt=""
                  crossOrigin="anonymous"
                  style={{ width: 96, height: 112, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--primary)' }}
                />
              ) : (
                <div style={{
                  width: 96, height: 112, borderRadius: 8, background: 'var(--primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, color: '#fff',
                }}>
                  {user.name?.[0]?.toUpperCase()}
                </div>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10, letterSpacing: 2, color: '#c0392b', fontWeight: 700 }}>LAKSHYA VIDHEE SECURITY FORCE</div>
              <h3 style={{ margin: '6px 0 4px', fontSize: 18, fontFamily: 'var(--font-heading)' }}>{user.name}</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.designation || user.role?.replace('_', ' ')}</div>
              <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600 }}>
                ID: <span style={{ color: 'var(--primary-light)' }}>{user.idNumber || '—'}</span>
              </div>
              <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                🌐 {COMPANY_SITE}<br />
                📞 {COMPANY_PHONE}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
