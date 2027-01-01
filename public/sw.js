/*
 * Service worker for the installable app.
 *
 * Pages and data are fetched network-first, so a reader always gets the
 * latest deploy and the latest data snapshot; the cached copy is used only
 * when the network fails. Only content-hashed build assets are served
 * cache-first, because a new deploy gives them new names. Cross-origin
 * requests (APIs, third-party scripts) are never touched. The cache name
 * carries the build version stamped in after the build, and an activated
 * worker deletes the caches of older versions. The start pages, this
 * helper, the floating support button and float-tuck.js are cached at install. A new worker waits until the
 * page asks it to take over, after the reader accepts the update notice.
 */
const VERSION = '__PWA_VERSION__';
const PREFIX = 'voltfare-';
const CACHE = PREFIX + VERSION;
const START_PAGES = ['/', '/en/'];
const PRECACHE = [
  ...START_PAGES,
  '/pwa.js',
  '/support/support-button.js',
  '/support/support-button.css',
  '/float-tuck.js',
];
const IMMUTABLE = /^\/_astro\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })))),
      ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) return;
  if (IMMUTABLE.test(url.pathname)) {
    event.respondWith(cacheFirst(event, request));
    return;
  }
  event.respondWith(networkFirst(event, request, url));
});

function storable(response) {
  return (
    response.ok &&
    response.type === 'basic' &&
    !response.headers.get('cache-control')?.includes('no-store')
  );
}

async function cacheFirst(event, request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (storable(response)) event.waitUntil(cache.put(request, response.clone()));
  return response;
}

async function networkFirst(event, request, url) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (storable(response)) event.waitUntil(cache.put(request, response.clone()));
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const start =
        START_PAGES.find((page) => page !== '/' && url.pathname.startsWith(page)) ?? START_PAGES[0];
      const fallback = await cache.match(start);
      if (fallback) return fallback;
    }
    throw error;
  }
}
