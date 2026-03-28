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
      icon: '/icon.svg',
      vibrate: [200, 100, 200],
      tag: tag || 'habit-reminder',
      requireInteraction: false,
      silent: true // Prevents dual native/custom sound conflict
    });
  }, Math.max(0, delay));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      if (windowClients.length > 0) {
        windowClients[0].focus();
      } else {
        clients.openWindow('/');
      }
    })
  );
});
