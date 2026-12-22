// The saved copy of the page opens first, so it doesn't wait for the connection, and it works offline.
// VERSION is a fingerprint of the files below. After changing any of them run: node tests/sw.test.js --stamp
const VERSION = 'f7466347f5';
const NAME = 'my-library-' + VERSION;
// Covers, fonts and pictures are kept from one version to the next. js/pwa.js saves all those in assets/offline.json ahead of time. Raise the number if one changes but keeps its file name.
const ART = 'my-library-art-1';
const FILES = [
  'index.html',
  'manifest.webmanifest',
  'assets/offline.json',
  'css/app.css',
  'css/midad.css',
  'css/capsule.css',
  'css/templates.css',
  'css/reports.css',
  'js/app.js',
  'js/cover.js',
  'js/import.js',
  'js/i18n.js',
  'js/known.js',
  'js/lookup.js',
  'js/match.js',
  'js/midad.js',
  'js/pwa.js',
  'js/mybooks.js',
  'js/tobuy.js',
  'js/goodreads.js',
  'js/aktbooks.js',
  'js/pages.js',
  'js/reports.js',
  'js/results.js',
  'js/samples.js',
  'js/shelf3d.js',
  'js/store.js',
  'assets/fonts/amiri/amiri.css',
  'assets/fonts/noto-kufi-arabic/noto-kufi-arabic.css',
  'assets/fonts/instrument-serif/instrument-serif.css',
  'assets/fonts/inter-tight/inter-tight.css',
  'assets/fonts/markazi-text/markazi-text.css',
  'assets/fonts/newsreader/newsreader.css',
  'assets/fonts/noto-sans-arabic/noto-sans-arabic.css',
  'assets/vendor/bookblock/bookblock.css',
  'assets/vendor/bookblock/bookblock.min.js',
  'assets/vendor/bookblock/modernizr.custom.js',
];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('my-library-') && k !== NAME && k !== ART).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || e.request.headers.has('x-keep')) return;
  e.respondWith((async () => {
    const page = await caches.open(NAME), hit = await page.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    if (hit) return hit;
    if (!url.pathname.includes('/assets/')) return fetch(e.request);
    const art = await caches.open(ART), kept = await art.match(url.pathname);
    if (kept) return kept;
    const r = await fetch(e.request);
    if (r.status === 200) e.waitUntil(art.put(url.pathname, r.clone()));
    return r;
  })());
});
