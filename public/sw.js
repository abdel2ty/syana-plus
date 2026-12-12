// Offline: show a plain notice. Live data is never cached.
self.addEventListener('install', e => e.waitUntil(caches.open('v2').then(c => c.addAll(['/offline.html','/logo-white.png']))));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html'))); });

self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus().then(c => c.navigate(e.notification.data || '/admin')) : clients.openWindow(e.notification.data || '/admin'))); });

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => { const m = e.data ? e.data.json() : {}; e.waitUntil(self.registration.showNotification(m.title || 'صيانة بلس', { body: m.body, tag: m.tag, data: m.data, icon: '/icon-192.png', badge: '/icon-192.png', dir: 'rtl', lang: 'ar', vibrate: [140, 70, 140] })); });
