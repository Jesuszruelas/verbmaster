const CACHE_VERSION = 'verbmaster-pwa-v3-20261125v';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/assets/cat-mascot.svg',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/src/css/main.css?v=20261125v',
  '/src/css/ios-dark-mode.css?v=20261125v',
  '/src/js/theme-init.js?v=20261125v',
  '/src/js/translations.js?v=20261125v',
  '/src/js/api-config.js?v=20261125v',
  '/src/js/index-page.js?v=20261125v',
  '/src/js/quiz-page.js?v=20261125v',
  '/src/js/pages-common.js?v=20261125v',
  '/src/js/mai.js?v=20261125v',
  '/src/js/quiz.js?v=20261125v',
  '/src/js/clips.js?v=20261125v',
  '/src/js/cat-assistant.js?v=20261125v',
  '/src/js/profile.js?v=20261125v',
  '/src/js/auth.js?v=20261125v',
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

  // Cache static CDN icon fonts & Chart.js (Cache-First) for instant zero-blocking renders across tabs
  if (url.origin === 'https://cdnjs.cloudflare.com' || url.origin === 'https://cdn.jsdelivr.net') {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Only handle same-origin pages & static assets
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
