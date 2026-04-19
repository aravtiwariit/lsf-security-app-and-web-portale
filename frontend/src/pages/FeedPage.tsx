import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

interface Post {
  _id: string;
  userId: { _id: string; name: string; profilePhoto?: string; role: string };
  assignedClient?: { buildingName: string };
  photo: string;
  caption: string;
  location?: { latitude: number; longitude: number; address?: string };
  likes: string[];
  comments: Array<{ _id: string; userId: { name: string; profilePhoto?: string }; text: string; createdAt: string }>;
  createdAt: string;
}

export default function FeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const postRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCamera, setShowCamera] = useState(false);
  const [caption, setCaption] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [posting, setPosting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    const target = searchParams.get('post');
    if (!target || posts.length === 0) return;
    const el = postRefs.current[target];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.outline = '2px solid var(--primary)';
      const t = window.setTimeout(() => { el.style.outline = ''; }, 2500);
      return () => clearTimeout(t);
    }
  }, [searchParams, posts]);

  const fetchPosts = async () => {
    try {
      const res = await api.get('/feed');
      setPosts(res.data);
    } catch { toast.error('Failed to load feed'); }
    finally { setLoading(false); }
  };

  const startCamera = async () => {
    setShowCamera(true);
    setCapturedPhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch { toast.error('Camera access denied'); setShowCamera(false); }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  };

  const submitPost = async () => {
    if (!capturedPhoto) return toast.error('Please capture a photo first');
    setPosting(true);
    try {
      const position = await new Promise<GeolocationPosition>((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 })
      ).catch(() => null);

      const res = await api.post('/feed', {
        photo: capturedPhoto,
        caption,
        location: position ? { latitude: position.coords.latitude, longitude: position.coords.longitude } : undefined,
      });
      setPosts(prev => [res.data, ...prev]);
      setShowCamera(false);
      setCapturedPhoto(null);
      setCaption('');
      toast.success('Posted!');
    } catch { toast.error('Failed to post'); }
    finally { setPosting(false); }
  };

  const handleLike = async (postId: string) => {
    try {
      const res = await api.post(`/feed/${postId}/like`);
      setPosts(prev => prev.map(p => {
        if (p._id !== postId) return p;
        const likes = res.data.liked
          ? [...p.likes, user!._id]
          : p.likes.filter(id => id !== user!._id);
        return { ...p, likes };
      }));
    } catch {}
  };

  const handleComment = async (postId: string) => {
    const text = commentText[postId];
    if (!text?.trim()) return;
    try {
      const res = await api.post(`/feed/${postId}/comment`, { text });
      setPosts(prev => prev.map(p => p._id === postId ? { ...p, comments: res.data } : p));
      setCommentText(prev => ({ ...prev, [postId]: '' }));
    } catch { toast.error('Failed to comment'); }
  };

  const handleDelete = async (postId: string) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await api.delete(`/feed/${postId}`);
      setPosts(prev => prev.filter(p => p._id !== postId));
      toast.success('Post deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const Avatar = ({ src, name, size = 36 }: { src?: string; name: string; size?: number }) => (
    src ? <img src={src} alt={name} className="avatar" style={{ width: size, height: size }} />
      : <div style={{ width: size, height: size, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: size * 0.35, color: '#fff', flexShrink: 0 }}>{name?.[0]?.toUpperCase()}</div>
  );

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, gap: 10, flexWrap: 'wrap' }}>
        <h2 className="section-title" style={{ margin: 0 }}>📸 <span>Team</span> Feed</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/messages')} title="Messages">
            <span style={{ marginRight: 6 }}>✉️</span> Messages
          </button>
          <button className="btn btn-primary btn-sm" onClick={startCamera}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          New Post
        </button>
        </div>
      </div>

      {/* Camera Modal */}
      {showCamera && (
        <div className="modal-overlay" onClick={() => { stopCamera(); setShowCamera(false); setCapturedPhoto(null); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3>📸 Create Post</h3>
              <button className="modal-close" onClick={() => { stopCamera(); setShowCamera(false); setCapturedPhoto(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!capturedPhoto ? (
                <>
                  <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: 'var(--radius-sm)', background: '#000', maxHeight: 320 }} />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <button className="btn btn-primary btn-full" style={{ marginTop: 12 }} onClick={capturePhoto}>📷 Capture Photo</button>
                </>
              ) : (
                <>
                  <img src={capturedPhoto} alt="Captured" style={{ width: '100%', borderRadius: 'var(--radius-sm)', maxHeight: 280, objectFit: 'cover' }} />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div className="input-group" style={{ marginTop: 12 }}>
                    <label>Caption</label>
                    <input type="text" placeholder="Write something..." value={caption} onChange={e => setCaption(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-secondary" onClick={() => { setCapturedPhoto(null); startCamera(); }}>Retake</button>
                    <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitPost} disabled={posting}>
                      {posting ? 'Posting...' : '✅ Post'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Posts */}
      {loading ? <div className="loading-screen"><div className="spinner" /></div> : (
        posts.length === 0
          ? <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>No posts yet. Be the first to post!</div>
          : posts.map(post => (
            <div
              key={post._id}
              ref={el => { postRefs.current[post._id] = el; }}
              className="feed-post slide-up"
            >
              {/* Post Header */}
              <div className="feed-post-header">
                <Avatar src={post.userId?.profilePhoto} name={post.userId?.name || 'U'} />
                <div style={{ flex: 1 }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/user/${post.userId?._id}`)}
                    style={{
                      fontWeight: 600, fontSize: 14, background: 'none', border: 'none',
                      color: 'var(--text)', cursor: 'pointer', padding: 0, textAlign: 'left',
                    }}
                  >
                    {post.userId?.name}
                  </button>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {post.assignedClient?.buildingName && <span>{post.assignedClient.buildingName} · </span>}
                    {new Date(post.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                {(post.userId?._id === user?._id || user?.role === 'admin') && (
                  <button onClick={() => handleDelete(post._id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>🗑️</button>
                )}
              </div>

              {/* Photo — full image visible (letterboxed) */}
              <div className="feed-post-media">
                <img src={post.photo} alt="Post" className="feed-post-image" />
              </div>

              {/* Caption */}
              {post.caption && <p style={{ padding: '10px 16px', fontSize: 13 }}>{post.caption}</p>}

              {/* Actions */}
              <div className="feed-post-actions">
                <button className={`feed-action-btn ${post.likes.includes(user!._id) ? 'liked' : ''}`} onClick={() => handleLike(post._id)}>
                  {post.likes.includes(user!._id) ? '❤️' : '🤍'} {post.likes.length}
                </button>
                <button className="feed-action-btn" onClick={() => setShowComments(prev => ({ ...prev, [post._id]: !prev[post._id] }))}>
                  💬 {post.comments.length}
                </button>
                {post.location && (
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>📍 Location</span>
                )}
              </div>

              {/* Comments */}
              {showComments[post._id] && (
                <div className="feed-comments">
                  {post.comments.map(c => (
                    <div key={c._id} className="feed-comment">
                      <Avatar src={c.userId?.profilePhoto} name={c.userId?.name || 'U'} size={28} />
                      <div className="feed-comment-text">
                        <strong style={{ fontSize: 11 }}>{c.userId?.name}</strong>
                        <p style={{ marginTop: 2 }}>{c.text}</p>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <input
                      type="text" placeholder="Write a comment..."
                      value={commentText[post._id] || ''}
                      onChange={e => setCommentText(prev => ({ ...prev, [post._id]: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && handleComment(post._id)}
                      style={{ flex: 1, padding: '8px 12px', fontSize: 12 }}
                    />
                    <button className="btn btn-primary btn-sm" onClick={() => handleComment(post._id)}>Send</button>
                  </div>
                </div>
              )}
            </div>
          ))
      )}
    </div>
  );
}
