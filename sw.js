// Po każdej zmianie plików aplikacji podbij numer wersji (ten sam co VERSION w app.js).
const CACHE = 'kadra-v2';
// Duży, niezmienny czytnik pobierany przy pierwszym użyciu. Zmień numer po jego podmianie.
const LIBS = 'kadra-biblioteki-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'core.js', 'club.js', 'read.js', 'manifest.webmanifest', 'drewno.webp', 'drewno-ciemne.webp',
  ...[500, 600, 700].flatMap(w => [`fonts/semi-latin-${w}.woff2`, `fonts/semi-latin-ext-${w}.woff2`]), 'ikona-180.png', 'ikona-192.png', 'ikona-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('kadra-') && k !== CACHE && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const lib = url.pathname.includes('/vendor/');
    const cache = await caches.open(lib ? LIBS : CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (lib && res.ok) e.waitUntil(cache.put(e.request, res.clone()));
    return res;
  })());
});
