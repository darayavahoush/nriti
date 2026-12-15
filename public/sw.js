const CACHE_NAME = 'nriti-offline-v30';

const OFFLINE_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-neutral.svg',
  '/assets/scene-monsoon.jpg',
  '/assets/scene-kdrama.jpg',
  '/assets/scene-vicedusk.jpg',
  '/assets/scene-chaiwood.jpg',
  '/assets/scene-midnight.jpg',
  '/assets/scene-fantasy.jpg',
  '/assets/scene-goth.jpg',
  '/assets/scene-victorian.jpg',
  '/assets/scene-gta.jpg',
  '/assets/scene-rdr.jpg',
  '/assets/scene-ghibli.jpg',
  '/assets/scene-cyberpunk.jpg',
  '/assets/myth-storm.jpg',
  '/assets/myth-lotus.jpg',
  '/assets/myth-pause.jpg',
  '/assets/myth-banyan.jpg',
  '/assets/myth-moon.jpg',
  '/assets/plate-home.jpg',
  '/assets/plate-breathe.jpg',
  '/assets/plate-sleep.jpg',
  '/assets/plate-loneliness.jpg',
  '/assets/plate-exams.jpg',
  '/assets/plate-help.jpg',
  '/assets/plate-mirror.jpg',
  '/assets/plate-jpmr.jpg',
  '/assets/plate-journal.jpg',
  '/assets/inkblot-1.jpg',
  '/assets/inkblot-2.jpg',
  '/assets/inkblot-3.jpg',
  '/assets/pattern-tulsi.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_ASSETS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache-first for static assets & pages; network-first for /api/help & /api/content so offline fallback works
  if (url.pathname.startsWith('/api/help') || url.pathname.startsWith('/api/content')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) return;

  // Network-first for HTML navigations so users always receive new builds immediately
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request).then((c) => c || caches.match('/'))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => {
          if (cached) return cached;
          const isHtml =
            request.destination === 'document' ||
            (request.headers.get('accept') || '').includes('text/html');
          return isHtml ? caches.match('/') : Response.error();
        });
      return cached || networkFetch;
    }),
  );
});
