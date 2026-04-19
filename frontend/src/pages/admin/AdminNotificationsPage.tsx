import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

interface NotifRow {
  _id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  read?: boolean;
  meta?: { postId?: string; authorId?: string; employeeUserId?: string };
  fromUserId?: { _id: string; name: string; idNumber?: string };
}

export default function AdminNotificationsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<NotifRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get('/notifications/admin')
      .then(r => setRows(r.data))
      .catch(() => toast.error('Failed to load notifications'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openNotif = (n: NotifRow) => {
    if (n.type === 'feed_post' && n.meta?.postId) {
      navigate(`/feed?post=${n.meta.postId}`);
      return;
    }
    if (n.meta?.employeeUserId) {
      navigate(`/user/${n.meta.employeeUserId}`);
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 className="section-title" style={{ margin: 0 }}>🔔 <span>Notifications</span></h2>
        <button type="button" className="btn btn-secondary btn-sm" onClick={load}>Refresh</button>
      </div>

      {loading ? <div className="loading-screen"><div className="spinner" /></div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {rows.length === 0 && (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>No notifications yet.</p>
          )}
          {rows.map(n => (
            <button
              key={n._id}
              type="button"
              className="card"
              onClick={() => openNotif(n)}
              style={{
                textAlign: 'left', cursor: 'pointer',
                border: n.read ? '1px solid var(--border-light)' : '1px solid rgba(192,57,43,0.35)',
                opacity: n.read ? 0.85 : 1,
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                {new Date(n.createdAt).toLocaleString('en-IN')}
                {' · '}
                <span style={{ textTransform: 'uppercase' }}>{n.type.replace('_', ' ')}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{n.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>{n.body}</div>
              {n.fromUserId && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={e => {
                    e.stopPropagation();
                    navigate(`/user/${n.fromUserId!._id}`);
                  }}
                >
                  View {n.fromUserId.name}
                  {n.fromUserId.idNumber ? ` (${n.fromUserId.idNumber})` : ''}
                </button>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
