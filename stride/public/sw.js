self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e =>
  e.waitUntil(self.clients.claim())
);

self.addEventListener('message', event => {
  if (event.data?.type !== 'SCHEDULE_NOTIFICATION') return;
  const { title, body, delay, tag } = event.data;
  setTimeout(() => {
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-72.png',
      vibrate: [200, 100, 200],
      tag: tag || 'habit-reminder',
      requireInteraction: false,
    });
  }, Math.max(0, delay));
});
