import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function UserProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    if (me?._id === id) {
      navigate('/profile', { replace: true });
      return;
    }
    api.get(`/users/profile/${id}`)
      .then(r => setProfile(r.data))
      .catch(() => toast.error('Profile not found'))
      .finally(() => setLoading(false));
  }, [id, me?._id, navigate]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="fade-in">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>User not found.</p>
      </div>
    );
  }

  const photo = profile.profilePhoto as string | undefined;
  const client = profile.assignedClient;

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
        <h2 className="section-title" style={{ margin: 0 }}>👤 <span>Profile</span></h2>
        {id && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/messages?with=${id}`)}>
            ✉️ Message
          </button>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 28, gap: 16 }}>
        {photo
          ? <img src={photo} alt="" style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }} />
          : (
            <div style={{
              width: 120, height: 120, borderRadius: '50%', background: 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, fontWeight: 800, color: '#fff',
            }}>
              {profile.name?.[0]?.toUpperCase()}
            </div>
          )}
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 22, margin: 0 }}>{profile.name}</h3>
        <span className="badge">{String(profile.role || '').replace('_', ' ')}</span>
        {profile.designation && (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{profile.designation}</p>
        )}
        {profile.idNumber && (
          <p style={{ fontSize: 13 }}><strong>Employee ID:</strong> {profile.idNumber}</p>
        )}
        {client?.buildingName && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
            📍 {client.buildingName}
          </p>
        )}
      </div>
    </div>
  );
}
