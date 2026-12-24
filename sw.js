// Offline play. Uses the network first, so players get updates, and the saved copy when offline.
const CACHE = 'robo-boogie-3';
const FILES = ['./', 'style.css', 'js/art.js', 'js/art2.js', 'js/world.js', 'js/audio.js', 'js/levels.js', 'js/game.js', 'manifest.webmanifest',
  'fonts/lilita-one-latin-400-normal.woff2', 'fonts/nunito-latin-800-normal.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async c => {
  await c.addAll(FILES);
  // Sounds are nice to have: one that fails must not stop the rest.
  const r = await fetch('audio/list.json').catch(() => null); if (!r?.ok) return; await c.put('audio/list.json', r.clone()); const l = await r.json();
  await Promise.allSettled(l.sfx.map(n => c.add('audio/sfx/' + n + '.mp3')));
})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('robo-boogie') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await caches.match('./')) || Response.error()));
});
