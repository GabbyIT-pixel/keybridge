// KeyBridge offline support for the web version (keybridge.gabrielmugisha.tech/app/).
// The app itself is cached on the first visit, so lessons and tests work with no internet afterwards.
// Videos stream from the site and are not stored, to save space; the desktop and zip versions include them.
const CACHE = 'keybridge-v3';
const SHELL = ['./', './index.html', './styles.css', './lessons.js', './guides.js', './store.js', './app.js',
  './logo.png', './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/videos/')) return;
  // Network first so updates arrive; fall back to the cached copy when offline.
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    if (res.ok) caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
