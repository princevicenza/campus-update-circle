// Campus Pulse push notifications worker (no caching).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = { title: 'Campus Pulse', body: '', url: '/' };
  try { d = { ...d, ...event.data.json() }; } catch (_) { /* plain text */ }
  event.waitUntil(self.registration.showNotification(d.title, {
    body: d.body, tag: d.tag, icon: '/icon-192.png', badge: '/icon-192.png',
    vibrate: [200, 100, 200], data: { url: d.url },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { await c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
