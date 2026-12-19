// Service worker: keeps the game playable offline and powers the in-app
// Update button. The deploy workflow replaces __BUILD__ with the build id,
// so every deploy is a new worker that the app can detect and install.
const BUILD = '__BUILD__';
const CACHE = 'ramen-' + BUILD;
const ASSETS = [
  './',
  'index.html',
  'css/style.css',
  'js/version.js',
  'js/config.js',
  'js/data.js',
  'js/audio.js',
  'js/art.js',
  'css/fonts/fredoka-latin.woff2',
  'js/game.js',
  'js/update.js',
  'js/debug.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  clients.forEach((c) => c.postMessage(msg));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    for (const url of ASSETS) {
      // cache: 'reload' skips the browser's HTTP cache so we get the new files.
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error('Failed to download ' + url + ' (' + res.status + ')');
      await cache.put(url, res);
      done++;
      broadcast({ type: 'update-progress', build: BUILD, done, total: ASSETS.length });
    }
    // The first install takes over right away. Later updates wait for the
    // player to press Update (or for auto-install on launch).
    if (!self.registration.active) self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('ramen-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
  if (event.data === 'getBuild' && event.source) event.source.postMessage({ type: 'build', build: BUILD });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Version info must always come from the network.
  if (url.pathname.endsWith('/version.json')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      const hit = await cache.match('index.html');
      if (hit) return hit;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (e) {
      return (await cache.match('index.html')) || Response.error();
    }
  })());
});
