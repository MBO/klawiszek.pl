/*
 * Offline support for klawiszek.pl. Network first: when online the player always gets the newest
 * version (and the copy here is refreshed); offline, the last copy is used.
 * Bump VERSION when files are added to or removed from FILES.
 * Every fetch asks the server first ('no-cache'): GitHub Pages lets the browser keep files for
 * 10 minutes, so right after a deploy it could pair a new page with an old app.js. GitHub's CDN
 * ignores that request, so the pages also add the deploy time to their own files (?v=…, loadOwn).
 */
const VERSION = 'v11';
const CACHE = 'klawiszek-' + VERSION;
const FILES = [
  './', 'index.html', 'zolwik.html', 'landing.css', 'style.css', 'fonts.css',
  'fonts/baloo2-latin.woff2', 'fonts/baloo2-latin-ext.woff2',
  'keyboard.css', 'klawiszek.js', 'keys.js', 'keyboard.js', 'games.js', 'words.js', 'math.js', 'app.js',
  'zajac.html', 'zajac/common.js', 'zajac/touch.js', 'zajac/menu.js', 'zajac/race.js', 'zajac/skoki.js', 'zajac/piosenki.js', 'zajac/pianino.js', 'zajac/perkusja.js', 'zajac/start.js',
  'vendor/phaser/phaser.min.js',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
    fetch(req, { cache: 'no-cache' }).then(res => {
      // kept under the plain address: pages ask for app.js?v=<deploy>, and one copy per file is enough offline
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req.url.split('?')[0], copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
