// Offline: show a plain notice. Live data is never cached.
self.addEventListener('install', e => e.waitUntil(caches.open('v2').then(c => c.addAll(['/offline.html','/logo-white.png']))));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html'))); });

self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus().then(c => c.navigate(e.notification.data || '/admin')) : clients.openWindow(e.notification.data || '/admin'))); });
