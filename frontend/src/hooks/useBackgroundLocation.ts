import { useEffect, useRef } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

/**
 * useBackgroundLocation
 * - Sends location every 30 seconds when active
 * - Registers service worker message listener for background mode
 * - Starts only when user enables "On Duty" sharing
 */
export function useBackgroundLocation() {
  const { user, token } = useAuth();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const watchRef = useRef<number | null>(null);
  const swMessageHandlerRef = useRef<((event: MessageEvent) => void) | null>(null);
  const isTrackingRef = useRef(false);
  const isShareEnabled = () => !!user?.canShareLocation && !!user?.isSharingLocation && !!user?.isOnDuty;

  const sendLocation = (lat: number, lng: number) => {
    api.post('/location/update', { latitude: lat, longitude: lng }).catch(() => {});
  };

  const startTracking = () => {
    if (isTrackingRef.current) return;
    if (!navigator.geolocation) return;
    isTrackingRef.current = true;

    // Watch position for continuous updates
    watchRef.current = navigator.geolocation.watchPosition(
      pos => sendLocation(pos.coords.latitude, pos.coords.longitude),
      err => console.warn('Location error:', err),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 }
    );

    // Also send every 30 seconds as a backup
    intervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        pos => sendLocation(pos.coords.latitude, pos.coords.longitude),
        err => console.warn('Location interval error:', err),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }, 30000);
  };

  const stopTracking = () => {
    if (!isTrackingRef.current) {
      api.post('/location/stop').catch(() => {});
      return;
    }
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    isTrackingRef.current = false;
    api.post('/location/stop').catch(() => {});
  };

  useEffect(() => {
    // Only non-admin can share location
    if (!user || user.role === 'admin') {
      stopTracking();
      return;
    }

    if (isShareEnabled()) startTracking();
    else stopTracking();

    // Register service worker
    if ('serviceWorker' in navigator && token) {
      navigator.serviceWorker.register('/sw.js').then(reg => {
        reg.active?.postMessage({ type: 'START_LOCATION', token, userId: user._id });
      }).catch(() => {});

      // Listen for SW messages to send location
      if (!swMessageHandlerRef.current) {
        swMessageHandlerRef.current = (event: MessageEvent) => {
          if (!isShareEnabled()) return;
          if (event.data?.type === 'SEND_LOCATION') {
            navigator.geolocation.getCurrentPosition(
              pos => sendLocation(pos.coords.latitude, pos.coords.longitude),
              () => {}
            );
          }
        };
        navigator.serviceWorker.addEventListener('message', swMessageHandlerRef.current);
      }
    }

    // Handle page visibility - resume on focus
    const handleVisibility = () => {
      if (!isShareEnabled()) return;
      if (!document.hidden) {
        navigator.geolocation.getCurrentPosition(
          pos => sendLocation(pos.coords.latitude, pos.coords.longitude),
          () => {}
        );
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      // On logout/user-change, stop any tracking for safety
      stopTracking();
    };
  }, [user, token]);

  return { startTracking, stopTracking, isShareEnabled };
}
