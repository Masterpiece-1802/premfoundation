/* Prem Foundation Offline-Ready Service Worker (v4 — core shell precache + update signal) */
const STATIC_CACHE = 'pf-static-v4';
const PAGE_CACHE = 'pf-pages-v4';

const PRECACHE_URLS = [
  '/manifest.webmanifest',
  '/images/logo-128.webp',
  '/images/favicon.svg',
  '/404.html',
  '/css/bootstrap.min.css?v=20261231f',
  '/css/fa.min.css?v=20261231h',
  '/css/fonts.css?v=20261231h',
  '/css/theme.css?v=20261231h',
  '/js/core.js?v=20261231h',
  '/js/i18n.js?v=20261231h',
  '/js/search.js?v=20261231h'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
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
  if (url.pathname.startsWith('/api/')) return;
  if (req.headers.get('range') || url.pathname.startsWith('/videos/')) return;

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
          const net = fetch(req)
            .then((res) => {
              if (res && res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});
              return res;
            })
            .catch(() => cached);
          return cached || net;
        })
      )
    );
    return;
  }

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
