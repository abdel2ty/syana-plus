// Offline: show a plain notice. Live data is never cached.
self.addEventListener('install', e => e.waitUntil(caches.open('v2').then(c => c.addAll(['/offline.html','/logo-white.png']))));
self.addEventListener('fetch', e => { if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html'))); });
