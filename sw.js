/* Prem Foundation Offline-Ready Read-Only Service Worker (v1) */
const STATIC_CACHE = 'pf-static-v2';
const PAGE_CACHE = 'pf-pages-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.addAll([
        '/manifest.webmanifest',
        '/images/logo-128.webp',
        '/images/favicon.svg',
        '/404.html'
      ]).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== PAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // NEVER cache API routes, admin actions, or dynamic mutations
  if (url.pathname.startsWith('/api/')) return;

  // Skip range video requests so browser streaming works natively
  if (req.headers.get('range') || url.pathname.startsWith('/videos/')) return;

  // Static assets: stale-while-revalidate (instant repeat visits, fresh updates in background)
  if (
    url.pathname.startsWith('/css/') ||
    url.pathname.startsWith('/js/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/webfonts/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/data/')
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});
              return res;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // HTML navigations: network-first with offline cache fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(PAGE_CACHE).then((c) => c.put(req, copy).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/404.html')))
    );
  }
});
