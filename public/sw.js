const CACHE_NAME = 'sophia-codex-v3-static';
const PRECACHE_ASSETS = [
  '/',
  '/css/app.css',
  '/js/core/api.js',
  '/js/core/auth.js',
  '/js/core/dom.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept authenticated or API requests
  if (request.headers.has('Authorization') || url.pathname.includes('/api/')) {
    return;
  }

  const accept = request.headers.get('accept') || '';
  const isHtmlNav = request.mode === 'navigate' || accept.includes('text/html');
  const isCodeAsset = url.pathname.startsWith('/css/') || url.pathname.startsWith('/js/');

  // HTML, CSS, and JS: Network-first with cache update & offline fallback
  if (isHtmlNav || isCodeAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Static immutable media/icons under /assets/: Cache-first with network fallback
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((response) => {
        if (response && response.ok && response.type === 'basic' && url.pathname.startsWith('/assets/')) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
