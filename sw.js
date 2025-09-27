const CACHE_NAME = 'niger-qcm-cache-v1';
const OFFLINE_URLS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './questions.json',
  './manifest.webmanifest',
  './favicon.svg',
  './assets/logo.svg',
  './assets/hero.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/bookmark.svg',
  './assets/icons/clock.svg',
  './assets/icons/download.svg',
  './assets/icons/filter.svg',
  './assets/icons/history.svg',
  './assets/icons/moon.svg',
  './assets/icons/search.svg',
  './assets/icons/settings.svg',
  './assets/icons/share.svg',
  './assets/icons/score.svg',
  './assets/icons/sun.svg',
  './assets/icons/bookmark.svg'
];

const CDN_RESOURCES = [
  'https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.3/jspdf.plugin.autotable.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll([...OFFLINE_URLS, ...CDN_RESOURCES])).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.pathname.endsWith('questions.json')) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (OFFLINE_URLS.some(asset => url.pathname.endsWith(asset.replace('./', '')))) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (CDN_RESOURCES.includes(request.url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreVary: true, ignoreSearch: true });
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreVary: true, ignoreSearch: true });
    if (cached) {
      return cached;
    }
    throw error;
  }
}
