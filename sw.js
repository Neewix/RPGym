// À chaque ouverture, l'app se met à jour en entier ou pas du tout : index.html et logic.js viennent toujours de la même version.
const CACHE = 'rpgym-1';
const FILES = ['./', 'index.html', 'logic.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
// addAll n'écrit rien si un seul fichier manque ; no-cache évite une vieille copie gardée par le navigateur
const update = async signal => (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: 'no-cache', signal })));
self.addEventListener('install', e => e.waitUntil(update().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const origin = new URL(e.request.url).origin, own = origin === location.origin;
  if (e.request.method !== 'GET' || (!own && !FONTS.includes(origin))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Réseau de salle faible : au-delà de 4 s, la copie locale prend le relais
    if (own) {
      if (e.request.mode === 'navigate') await update(AbortSignal.timeout(4000)).catch(() => {});
      return await cache.match(e.request, { ignoreSearch: true }) || fetch(e.request);
    }
    try {
      const res = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (res.ok || res.type === 'opaque') await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      return await cache.match(e.request) || fetch(e.request);
    }
  })());
});
