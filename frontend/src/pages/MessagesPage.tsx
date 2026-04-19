import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { io, Socket } from 'socket.io-client';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const socketBase = (process.env.REACT_APP_API_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

interface MsgUser {
  _id: string;
  name: string;
  profilePhoto?: string;
  role?: string;
  idNumber?: string;
  designation?: string;
  email?: string;
}

interface DMessage {
  _id: string;
  fromUserId: MsgUser;
  toUserId: MsgUser;
  type: 'text' | 'image' | 'video' | 'audio';
  text: string;
  mediaData: string;
  mimeType: string;
  createdAt: string;
}

interface ConvRow {
  user: MsgUser;
  lastMessage: { _id: string; type: string; text: string; createdAt: string; fromSelf: boolean };
  unread: number;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

export default function MessagesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<ConvRow[]>([]);
  const [suggestions, setSuggestions] = useState<MsgUser[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState<MsgUser[]>([]);
  const [partner, setPartner] = useState<MsgUser | null>(null);
  const [thread, setThread] = useState<DMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [micOk, setMicOk] = useState<boolean | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);
  const partnerRef = useRef<string | null>(null);
  partnerRef.current = partner?._id ?? null;

  const scrollBottom = () => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/messages/conversations');
      setConversations(res.data);
    } catch {
      toast.error('Failed to load conversations');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadSuggestions = useCallback(async () => {
    try {
      const res = await api.get('/messages/suggestions');
      setSuggestions(res.data);
    } catch { /* ignore */ }
  }, []);

  const loadThread = useCallback(async (otherId: string) => {
    setLoadingThread(true);
    try {
      const res = await api.get(`/messages/thread/${otherId}`);
      setThread(res.data);
      setTimeout(scrollBottom, 100);
    } catch {
      toast.error('Failed to load messages');
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
    loadSuggestions();
  }, [loadConversations, loadSuggestions]);

  useEffect(() => {
    const withId = searchParams.get('with');
    if (withId && withId !== user?._id) {
      (async () => {
        try {
          const res = await api.get(`/users/profile/${withId}`);
          setPartner(res.data as MsgUser);
          await loadThread(withId);
        } catch {
          toast.error('User not found');
          setSearchParams({});
        }
      })();
    } else {
      setPartner(null);
      setThread([]);
    }
  }, [searchParams, user?._id, loadThread, setSearchParams]);

  useEffect(() => {
    if (!user?._id) return;
    const socket = io(socketBase, { transports: ['websocket', 'polling'] });
    socket.emit('register', user._id);
    socket.on('dm', ({ message }: { message: DMessage }) => {
      const pid = partnerRef.current;
      const from = typeof message.fromUserId === 'object' ? message.fromUserId._id : message.fromUserId;
      const to = typeof message.toUserId === 'object' ? message.toUserId._id : message.toUserId;
      if (!pid) {
        loadConversations();
        return;
      }
      if (
        (from === pid && to === user._id) ||
        (to === pid && from === user._id)
      ) {
        setThread(prev => [...prev, message]);
        setTimeout(scrollBottom, 50);
      }
      loadConversations();
    });
    return () => {
      socket.disconnect();
    };
  }, [user?._id, loadConversations]);

  useEffect(() => {
    scrollBottom();
  }, [thread.length, partner?._id]);

  const openChat = (u: MsgUser) => {
    setPartner(u);
    setSearchParams({ with: u._id });
    loadThread(u._id);
  };

  const closeChat = () => {
    setPartner(null);
    setThread([]);
    setSearchParams({});
    loadConversations();
  };

  const runSearch = async () => {
    if (searchQ.trim().length < 1) {
      setSearchHits([]);
      return;
    }
    try {
      const res = await api.get('/messages/user-search', { params: { q: searchQ.trim() } });
      setSearchHits(res.data);
    } catch {
      toast.error('Search failed');
    }
  };

  const sendText = async () => {
    if (!partner || !draft.trim()) return;
    setSending(true);
    try {
      const res = await api.post('/messages/send', {
        toUserId: partner._id,
        type: 'text',
        text: draft.trim(),
      });
      setThread(prev => [...prev, res.data]);
      setDraft('');
      loadConversations();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const sendMedia = async (type: 'image' | 'video', dataUrl: string, mimeType: string) => {
    if (!partner) return;
    setSending(true);
    try {
      const res = await api.post('/messages/send', {
        toUserId: partner._id,
        type,
        mediaData: dataUrl,
        mimeType,
      });
      setThread(prev => [...prev, res.data]);
      loadConversations();
      toast.success('Sent');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !partner) return;
    if (f.size > 25 * 1024 * 1024) return toast.error('Max 25MB');
    const r = new FileReader();
    r.onload = () => sendMedia('image', r.result as string, f.type || 'image/jpeg');
    r.readAsDataURL(f);
  };

  const onPickVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !partner) return;
    if (f.size > 45 * 1024 * 1024) return toast.error('Video too large (max ~45MB)');
    const r = new FileReader();
    r.onload = () => sendMedia('video', r.result as string, f.type || 'video/mp4');
    r.readAsDataURL(f);
  };

  const ensureMic = async () => {
    if (micOk === true) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      setMicOk(true);
      return true;
    } catch {
      toast.error('Microphone permission denied');
      setMicOk(false);
      return false;
    }
  };

  const startVoiceRecord = async () => {
    if (!partner) return toast.error('Open a chat first');
    const ok = await ensureMic();
    if (!ok) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mr = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = mr;
      mr.ondataavailable = ev => {
        if (ev.data.size) chunksRef.current.push(ev.data);
      };
      mr.start(200);
      setRecording(true);
    } catch {
      toast.error('Could not start recording');
    }
  };

  const stopVoiceRecord = async () => {
    const mr = recorderRef.current;
    if (!mr || mr.state === 'inactive') {
      setRecording(false);
      return;
    }
    return new Promise<void>(resolve => {
      mr.onstop = async () => {
        recorderRef.current = null;
        setRecording(false);
        mr.stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType });
        chunksRef.current = [];
        if (blob.size < 200) {
          resolve();
          return;
        }
        try {
          const dataUrl = await blobToDataUrl(blob);
          if (partner) {
            setSending(true);
            const res = await api.post('/messages/send', {
              toUserId: partner._id,
              type: 'audio',
              mediaData: dataUrl,
              mimeType: mr.mimeType,
            });
            setThread(prev => [...prev, res.data]);
            loadConversations();
            toast.success('Voice message sent');
          }
        } catch (e: any) {
          toast.error(e?.response?.data?.message || 'Send failed');
        } finally {
          setSending(false);
          resolve();
        }
      };
      mr.stop();
    });
  };

  const isMine = (m: DMessage) => {
    const id = typeof m.fromUserId === 'object' ? m.fromUserId._id : m.fromUserId;
    return id === user?._id;
  };

  return (
    <div className="fade-in messages-page">
      <div className="messages-layout">
        <div className="messages-sidebar card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 className="section-title" style={{ margin: 0, fontSize: 18 }}>💬 <span>Messages</span></h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/feed')}>← Feed</button>
          </div>

          <div className="input-group" style={{ marginBottom: 8 }}>
            <label>Search people (name, employee ID, email)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && runSearch()}
                placeholder="Type and press Enter"
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={runSearch}>Search</button>
            </div>
          </div>

          {searchHits.length > 0 && (
            <div className="messages-chip-row" style={{ marginBottom: 12 }}>
              {searchHits.map(u => (
                <button key={u._id} type="button" className="messages-chip" onClick={() => { setSearchHits([]); openChat(u); }}>
                  {u.name}
                  {u.idNumber ? ` · ${u.idNumber}` : ''}
                </button>
              ))}
            </div>
          )}

          {suggestions.length > 0 && (
            <>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Message admin / manager / supervisor</div>
              <div className="messages-chip-row" style={{ marginBottom: 16 }}>
                {suggestions.map(u => (
                  <button key={u._id} type="button" className="messages-chip messages-chip-lead" onClick={() => openChat(u)}>
                    {u.name}
                    <span style={{ opacity: 0.8 }}> ({String(u.role || '').replace('_', ' ')})</span>
                  </button>
                ))}
              </div>
            </>
          )}

          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-muted)' }}>Recent chats</div>
          {loadingList ? <div className="spinner" style={{ width: 24, height: 24 }} /> : (
            <div className="messages-conv-list">
              {conversations.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No messages yet. Search or tap a name above.</p>}
              {conversations.map(c => (
                <button
                  key={c.user._id}
                  type="button"
                  className={`messages-conv-item ${partner?._id === c.user._id ? 'active' : ''}`}
                  onClick={() => openChat(c.user)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                    {c.user.profilePhoto
                      ? <img src={c.user.profilePhoto} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                      : (
                        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff' }}>
                          {c.user.name?.[0]}
                        </div>
                      )}
                    <div style={{ textAlign: 'left', overflow: 'hidden' }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{c.user.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {c.lastMessage.fromSelf ? 'You: ' : ''}
                        {c.lastMessage.type === 'text' ? c.lastMessage.text : `📎 ${c.lastMessage.type}`}
                      </div>
                    </div>
                  </div>
                  {c.unread > 0 && <span className="messages-unread-badge">{c.unread}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="messages-main card">
          {!partner ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', padding: 40, textAlign: 'center' }}>
              Select a conversation or search for someone to message.
            </div>
          ) : (
            <>
              <div className="messages-chat-header">
                <button type="button" className="btn btn-secondary btn-sm" onClick={closeChat}>←</button>
                <button
                  type="button"
                  className="messages-header-name"
                  onClick={() => navigate(`/user/${partner._id}`)}
                >
                  {partner.profilePhoto && <img src={partner.profilePhoto} alt="" />}
                  <div>
                    <div style={{ fontWeight: 800 }}>{partner.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {partner.idNumber ? `ID ${partner.idNumber}` : ''}
                      {partner.designation ? ` · ${partner.designation}` : ''}
                    </div>
                  </div>
                </button>
              </div>

              <div className="messages-thread">
                {loadingThread ? <div className="spinner" style={{ margin: '40px auto' }} /> : (
                  <>
                    {thread.map(m => (
                      <div key={m._id} className={`messages-bubble-wrap ${isMine(m) ? 'mine' : 'theirs'}`}>
                        <div className="messages-bubble">
                          {m.type === 'text' && <p style={{ margin: 0, fontSize: 14 }}>{m.text}</p>}
                          {m.type === 'image' && m.mediaData && (
                            <img src={m.mediaData} alt="" style={{ maxWidth: 'min(260px, 70vw)', borderRadius: 8, display: 'block' }} />
                          )}
                          {m.type === 'video' && m.mediaData && (
                            <video src={m.mediaData} controls style={{ maxWidth: 'min(280px, 85vw)', borderRadius: 8 }} />
                          )}
                          {m.type === 'audio' && m.mediaData && (
                            <audio src={m.mediaData} controls style={{ width: 220, height: 36 }} />
                          )}
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                            {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={threadEndRef} />
                  </>
                )}
              </div>

              <div className="messages-compose">
                <input ref={imgInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onPickImage} />
                <input ref={vidInputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={onPickVideo} />
                <div className="messages-compose-actions">
                  <button type="button" className="btn btn-secondary btn-sm" title="Photo" onClick={() => imgInputRef.current?.click()} disabled={sending}>📷</button>
                  <button type="button" className="btn btn-secondary btn-sm" title="Video" onClick={() => vidInputRef.current?.click()} disabled={sending}>🎬</button>
                  {!recording ? (
                    <button type="button" className="btn btn-secondary btn-sm" title="Record voice" onClick={startVoiceRecord} disabled={sending}>🎤</button>
                  ) : (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => void stopVoiceRecord()}>⏹ Stop & send</button>
                  )}
                </div>
                {recording && <div style={{ fontSize: 12, color: 'var(--danger)', marginBottom: 6 }}>Recording… tap Stop to send</div>}
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    style={{ flex: 1 }}
                    placeholder="Type a message…"
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendText())}
                  />
                  <button type="button" className="btn btn-primary" disabled={sending || !draft.trim()} onClick={sendText}>Send</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
