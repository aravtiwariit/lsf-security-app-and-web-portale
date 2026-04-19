import React, { useMemo, useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import api from '../../utils/api';

const socketBase = (process.env.REACT_APP_API_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

interface LocationData {
  _id: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
  timestamp: string;
}

interface UserRow {
  user: { _id: string; name: string; role: string; profilePhoto?: string; designation?: string; canShareLocation?: boolean; isSharingLocation?: boolean; isOnDuty?: boolean };
  location: LocationData | null;
}

export default function AdminLocationMap() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [addressByKey, setAddressByKey] = useState<Record<string, string>>({});
  const mapRef = useRef<any>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const markerByUserIdRef = useRef<Record<string, any>>({});

  const roleMeta = useMemo(() => ({
    admin: { label: 'Admin', color: '#c0392b' },
    manager: { label: 'Manager', color: '#f39c12' },
    rounder_supervisor: { label: 'Rounder Supervisor', color: '#8e44ad' },
    employee: { label: 'Employee', color: '#27ae60' },
  } as Record<string, { label: string; color: string }>), []);

  const isLive = (loc: LocationData) => {
    const ts = new Date(loc.timestamp).getTime();
    const ageMs = Date.now() - ts;
    // LIVE = active flag + fresh ping (aligns with ~30s client interval + latency)
    return !!loc.isActive && Number.isFinite(ageMs) && ageMs <= 120_000;
  };

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const socket = io(socketBase, { transports: ['websocket', 'polling'] });
    const refresh = () => fetchLocations();
    socket.on('locationUpdate', refresh);
    socket.on('locationStop', refresh);
    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!loading) initMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, rows, showMap]);

  const fetchLocations = async () => {
    try {
      const res = await api.get('/location');
      setRows(res.data);
    } catch { toast.error('Failed to load locations'); }
    finally { setLoading(false); }
  };

  const geocodeKey = (lat: number, lng: number) => `${lat.toFixed(4)},${lng.toFixed(4)}`;

  const reverseGeocode = async (lat: number, lng: number) => {
    // Nominatim reverse geocoding (OpenStreetMap)
    const key = geocodeKey(lat, lng);
    if (addressByKey[key]) return;
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`;
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' },
      });
      if (!res.ok) return;
      const data: any = await res.json();
      const label = data?.name || data?.display_name;
      if (label) {
        setAddressByKey(prev => (prev[key] ? prev : { ...prev, [key]: label }));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    // Preload addresses for the newest points, throttled by caching.
    rows
      .filter(r => !!r.location)
      .slice(0, 20)
      .forEach(r => reverseGeocode(r.location!.latitude, r.location!.longitude));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const initMap = async () => {
    if (!showMap) return;
    const points = rows.filter(r => !!r.location).map(r => r.location!);
    if (!mapRef.current || points.length === 0) return;

    // Dynamically load Leaflet
    if (!(window as any).L) {
      await new Promise<void>(resolve => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);

        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.onload = () => resolve();
        document.head.appendChild(script);
      });
    }

    const L = (window as any).L;
    if (!L) return;

    // Clear existing map
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const firstLoc = points[0];
    const map = L.map(mapRef.current).setView([firstLoc.latitude, firstLoc.longitude], 14);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
    markerByUserIdRef.current = {};

    // Add markers for each location
    rows.filter(r => !!r.location).forEach(r => {
      const loc = r.location!;
      const roleColor = roleMeta[r.user?.role]?.color || '#27ae60';
      const icon = L.divIcon({
        html: `<div style="
          width: 36px; height: 36px; border-radius: 50%; border: 3px solid ${roleColor};
          background: white; display: flex; align-items: center; justify-content: center;
          font-size: 14px; font-weight: 700; color: ${roleColor}; box-shadow: 0 3px 10px rgba(0,0,0,0.3);
        ">${r.user?.name?.[0]?.toUpperCase() || '?'}</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const timeSince = new Date(loc.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      const addr = addressByKey[geocodeKey(loc.latitude, loc.longitude)];
      const marker = L.marker([loc.latitude, loc.longitude], { icon })
        .addTo(map)
        .bindPopup(`
          <div style="font-family: Inter, sans-serif; min-width: 160px;">
            <strong style="font-size: 14px;">${r.user?.name || 'Unknown'}</strong><br/>
            <span style="font-size: 11px; color: #666; text-transform: capitalize;">${r.user?.role?.replace('_', ' ') || ''}</span><br/>
            <span style="font-size: 11px; color: #888;">📍 ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}</span><br/>
            ${addr ? `<span style="font-size: 11px; color: #555;">🏷️ ${String(addr).replaceAll('"', '&quot;')}</span><br/>` : ''}
            <span style="font-size: 11px; color: #888;">🕐 ${timeSince}</span>
          </div>
        `);
      markersRef.current.push(marker);
      markerByUserIdRef.current[r.user?._id] = marker;
    });

    // Fit bounds to all markers
    if (points.length > 1) {
      const bounds = L.latLngBounds(points.map(l => [l.latitude, l.longitude]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  };

  const getRoleLabel = (role: string) => roleMeta[role]?.label || role;

  const focusUser = (userId: string, lat: number, lng: number) => {
    setSelectedUserId(userId);
    if (!showMap) setShowMap(true);
    // Try focusing after map is ready
    setTimeout(() => {
      const map = mapInstanceRef.current;
      const marker = markerByUserIdRef.current[userId];
      if (map && marker) {
        map.setView([lat, lng], Math.max(map.getZoom?.() || 14, 16), { animate: true });
        marker.openPopup?.();
      }
    }, 150);
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 className="section-title" style={{ margin: 0 }}>📍 <span>Live</span> Location Map</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowMap(v => !v)}>{showMap ? '🗺️ Hide Map' : '🗺️ Show Map'}</button>
          <button className="btn btn-secondary btn-sm" onClick={fetchLocations}>🔄 Refresh</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: showMap ? '420px 1fr' : '1fr', gap: 16, alignItems: 'start' }}>
        {/* Active Users List */}
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, marginBottom: 0 }}>
              Users Location <span style={{ color: 'var(--primary)' }}>({rows.length})</span>
            </h3>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>LIVE = green · PAST = grey</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map(r => {
              const role = r.user?.role || '';
              const color = roleMeta[role]?.color || 'var(--primary)';
              const hasLoc = !!r.location;
              const key = hasLoc ? geocodeKey(r.location!.latitude, r.location!.longitude) : '';
              const addr = hasLoc ? addressByKey[key] : '';
              const selected = selectedUserId === r.user?._id;
              const live = hasLoc ? isLive(r.location!) : false;
              return (
                <button
                  key={r.user?._id}
                  type="button"
                  onClick={() => {
                    if (!hasLoc) return;
                    focusUser(r.user?._id, r.location!.latitude, r.location!.longitude);
                  }}
                  className="card"
                  style={{
                    padding: '12px 14px',
                    textAlign: 'left',
                    cursor: hasLoc ? 'pointer' : 'not-allowed',
                    opacity: hasLoc ? 1 : 0.7,
                    border: selected ? `1px solid ${color}` : '1px solid var(--border-light)',
                    boxShadow: selected ? '0 0 0 3px rgba(192,57,43,0.12)' : undefined,
                    background: selected ? 'rgba(255,255,255,0.02)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ position: 'relative' }}>
                      {r.user?.profilePhoto
                        ? <img src={r.user.profilePhoto} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                        : <div style={{ width: 40, height: 40, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff' }}>{r.user?.name?.[0]?.toUpperCase()}</div>
                      }
                      <div
                        className={`status-dot ${hasLoc && live ? 'online' : 'offline'}`}
                        style={{ position: 'absolute', bottom: 0, right: 0, border: '2px solid var(--bg-card)' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.user?.name}</div>
                        <span className="badge" style={{ background: live ? 'rgba(39,174,96,0.15)' : 'rgba(136,146,176,0.12)', border: `1px solid ${live ? 'rgba(39,174,96,0.4)' : 'rgba(136,146,176,0.25)'}`, color: live ? 'var(--success)' : 'var(--text-muted)', fontSize: 10 }}>
                          {!hasLoc ? 'NO DATA' : live ? 'LIVE' : 'PAST'}
                        </span>
                        <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${color}`, color, fontSize: 10 }}>
                          {getRoleLabel(role).replace('Supervisor', 'Sup.')}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {!hasLoc ? 'No location received yet' : addr ? `🏷️ ${addr}` : 'Fetching landmark…'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                        {!hasLoc ? '—' : `🕐 ${new Date(r.location!.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · 📍 ${r.location!.latitude.toFixed(4)}, ${r.location!.longitude.toFixed(4)}`}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
            {rows.length === 0 && !loading && (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px', fontSize: 13 }}>No users found</p>
            )}
            {loading && (
              <div className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Loading active sharers…</span>
              </div>
            )}
          </div>
        </div>

        {/* Map */}
        {showMap && (
          <div>
            {loading ? (
              <div style={{ height: 500, background: 'var(--bg-card)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-light)' }}>
                <div style={{ textAlign: 'center' }}>
                  <div className="spinner" style={{ margin: '0 auto 12px' }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading map...</p>
                </div>
              </div>
            ) : rows.filter(r => !!r.location).length === 0 ? (
              <div style={{ height: 400, background: 'var(--bg-card)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-light)' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📍</div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No location data yet</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>Users will appear on the map after at least one location update.</p>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                  {(['manager', 'rounder_supervisor', 'employee'] as const).map(r => (
                    <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 999, background: roleMeta[r].color, display: 'inline-block' }} />
                      <span>{roleMeta[r].label}</span>
                    </div>
                  ))}
                </div>
                <div ref={mapRef} className="map-container" />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
