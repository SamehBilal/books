// Keeps a copy of the page so it opens offline. Online, the newest files always win.
const NAME = 'my-library-1';
const FILES = [
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'css/templates.css',
  'js/app.js',
  'js/cover.js',
  'js/import.js',
  'js/known.js',
  'js/lookup.js',
  'js/match.js',
  'js/samples.js',
  'js/shelf3d.js',
  'js/store.js',
  'assets/fonts/inter-tight/inter-tight-cyrillic-ext.woff2',
  'assets/fonts/inter-tight/inter-tight-cyrillic.woff2',
  'assets/fonts/inter-tight/inter-tight-greek-ext.woff2',
  'assets/fonts/inter-tight/inter-tight-greek.woff2',
  'assets/fonts/inter-tight/inter-tight-latin-ext.woff2',
  'assets/fonts/inter-tight/inter-tight-latin.woff2',
  'assets/fonts/inter-tight/inter-tight-vietnamese.woff2',
  'assets/fonts/inter-tight/inter-tight.css',
  'assets/fonts/newsreader/newsreader-italic-latin-ext.woff2',
  'assets/fonts/newsreader/newsreader-italic-latin.woff2',
  'assets/fonts/newsreader/newsreader-italic-vietnamese.woff2',
  'assets/fonts/newsreader/newsreader-latin-ext.woff2',
  'assets/fonts/newsreader/newsreader-latin.woff2',
  'assets/fonts/newsreader/newsreader-vietnamese.woff2',
  'assets/fonts/newsreader/newsreader.css',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/vendor/bookblock/bookblock.css',
  'assets/vendor/bookblock/bookblock.min.js',
  'assets/vendor/bookblock/modernizr.custom.js',
];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('my-library-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(NAME), saved = () => cache.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request.url.split(/[?#]/)[0], r.clone()); return r; });
    net.catch(() => {});
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]); } catch { return await saved() || net; }   // slow or no connection
  })());
});
