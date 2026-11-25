const CACHE_VERSION = 'verbmaster-pwa-v3-20261125af';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/assets/cat-mascot.svg',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/src/dist/app.min.css?v=20261125af',
  '/src/dist/theme-init.min.js?v=20261125af',
  '/src/dist/core.min.js?v=20261125af',
  '/src/dist/api-config.min.js?v=20261125af',
  '/src/dist/index-page.min.js?v=20261125af',
  '/src/dist/quiz-page.min.js?v=20261125af',
  '/src/dist/pages-common.min.js?v=20261125af',
  '/src/dist/mai.min.js?v=20261125af',
  '/src/dist/quiz.min.js?v=20261125af',
  '/src/dist/clips.min.js?v=20261125af',
  '/src/dist/cat-assistant.min.js?v=20261125af',
  '/src/dist/profile.min.js?v=20261125af',
  '/src/dist/teacher-modules.min.js?v=20261125af',
  '/pages/quizz.html',
  '/pages/clips.html',
  '/pages/profile.html',
  '/pages/login.html',
  '/pages/register.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache authenticated user endpoints, auth routes, or AI endpoints
  if (
    url.pathname.includes('/api/Auth/') ||
    url.pathname.includes('/api/ai/') ||
    url.pathname.includes('/api/Admin/') ||
    url.pathname.includes('/api/History/') ||
    url.pathname.includes('/api/UserVerbs/') ||
    url.pathname.includes('/api/notifications/') ||
    url.pathname.includes('/api/quiz-attempts/') ||
    url.pathname.includes('/api/study-notes/') ||
    url.pathname.includes('/api/learning-events/') ||
    url.pathname.includes('/api/support-tickets/') ||
    url.pathname.includes('/api/clips-progress/')
  ) {
    return;
  }

  // Offline-friendly cache for public Verbs, Sentences, and Dictionary read-only catalog
  if (
    url.pathname.endsWith('/api/Verbs') ||
    url.pathname.includes('/api/Sentences') ||
    url.pathname.includes('/api/dictionary/')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Only handle same-origin pages & static assets (let external CDN CSS/fonts use native HTTP cache & style-src/font-src CSP)
  if (url.origin !== self.location.origin) return;

  // HTML navigations: Stale-While-Revalidate for instant 0ms navbar transitions + background refresh
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(async () => cached || (await caches.match('/index.html')));
        return cached || networkFetch;
      })
    );
    return;
  }

  // Static CSS / JS: exact ?v= versioned assets use Cache-First for instant repeat loads;
  // unversioned assets stay Network-First with offline fallback.
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    if (url.searchParams.has('v')) {
      event.respondWith(
        caches.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          });
        }).catch(() => caches.match(req, { ignoreSearch: true }))
      );
      return;
    }

    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Images, manifest & icons: Stale-while-revalidate
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
