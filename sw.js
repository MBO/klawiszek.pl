/*
 * Offline support for klawiszek.pl. Network first: when online the player always gets the newest
 * version (and the copy here is refreshed); offline, the last copy is used.
 * Bump VERSION when files are added to or removed from FILES.
 */
const VERSION = 'v1';
const CACHE = 'klawiszek-' + VERSION;
const FILES = [
  './', 'index.html', 'zolwik.html', 'landing.css', 'style.css', 'fonts.css',
  'fonts/fredoka-latin.woff2', 'fonts/fredoka-latin-ext.woff2',
  'klawiszek.js', 'words.js', 'math.js', 'app.js',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('klawiszek-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
