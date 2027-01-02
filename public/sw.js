/* Avinya Diagnostics service worker — offline shell + static asset caching.
   Never intercepts /api/, cross-origin requests, or Next.js RSC/prefetch data. */
const CACHE_VERSION = 'avinya-diag-v2';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/404.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// Next.js App Router client-navigation/prefetch payloads must go straight to the
// network. Caching/replaying these (often header-varying RSC) requests in the
// earlier catch-all handler caused failed and looping prefetches in the browser.
function isNextDataRequest(request, url) {
  if (request.headers.has('RSC')) return true;
  if (request.headers.has('Next-Router-Prefetch')) return true;
  if (request.headers.has('Next-Router-State-Tree')) return true;
  if (url.searchParams.has('_rsc')) return true;
  if (url.pathname.includes('/__next.')) return true;
  if (url.pathname.endsWith('.txt')) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (isNextDataRequest(request, url)) return; // browser handles natively; do not respondWith

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match('/')) || Response.error();
        }),
    );
    return;
  }

  // Hashed build assets, fonts and images: stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok && response.type === 'basic') {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
