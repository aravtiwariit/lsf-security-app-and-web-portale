/* LVSF Background Location Service Worker */
const CACHE_NAME = 'lvsf-v1';
const API_BASE = 'http://localhost:5000/api';

// Install
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Activate
self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// Background sync for location
let locationInterval = null;

self.addEventListener('message', (event) => {
  if (event.data.type === 'START_LOCATION') {
    const { token, userId } = event.data;
    startLocationTracking(token, userId);
  }
  if (event.data.type === 'STOP_LOCATION') {
    stopLocationTracking();
  }
});

function startLocationTracking(token, userId) {
  if (locationInterval) clearInterval(locationInterval);

  const sendLocation = () => {
    if ('geolocation' in self) {
      // In service worker context, we use the clients to get location
      // and send back to main thread if available
    }
  };

  // Periodically notify clients to send location
  locationInterval = setInterval(() => {
    self.clients.matchAll().then(clients => {
      clients.forEach(client => {
        client.postMessage({ type: 'SEND_LOCATION', token, userId });
      });
    });
  }, 30000); // Every 30 seconds
}

function stopLocationTracking() {
  if (locationInterval) {
    clearInterval(locationInterval);
    locationInterval = null;
  }
}
