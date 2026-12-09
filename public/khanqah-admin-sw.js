/* Isolated Service Worker strictly scoped to /khanqah-admin.html */

const ADMIN_CACHE_NAME = 'kdf-admin-shell-v4';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('kdf-admin-shell-') && k !== ADMIN_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Safe network-first handler for /khanqah-admin.html without ever caching redirects
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' && url.pathname.endsWith('/khanqah-admin.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && !res.redirected && res.type === 'basic') {
            const copy = res.clone();
            caches.open(ADMIN_CACHE_NAME).then((c) => c.put('/khanqah-admin.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match('/khanqah-admin.html').then((cached) => {
            if (cached && !cached.redirected && cached.type === 'basic') return cached;
            return fetch(req);
          })
        )
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const targetTab = typeof notifData.tab === 'string' ? notifData.tab : 'donations';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && client.url.includes('khanqah-admin.html')) {
          try {
            client.postMessage({ type: 'KDF_ADMIN_OPEN_TAB', tab: targetTab });
          } catch {
            // Ignore postMessage failure
          }
          if ('focus' in client) {
            return client.focus();
          }
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/khanqah-admin.html?source=pwa&tab=' + encodeURIComponent(targetTab));
      }
      return undefined;
    })
  );
});
