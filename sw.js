// Réseau d'abord (les mises à jour arrivent seules), copie locale si hors ligne.
const CACHE = 'rpgym-1';
const FILES = ['./', 'index.html', 'logic.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const origin = new URL(e.request.url).origin;
  if (e.request.method !== 'GET' || (origin !== location.origin && !FONTS.includes(origin))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Réseau de salle faible : au-delà de 4 s, la copie locale prend le relais
      const res = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (res.ok || res.type === 'opaque') await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      return await cache.match(e.request, { ignoreSearch: origin === location.origin }) || fetch(e.request);
    }
  })());
});
