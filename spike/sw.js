// Service worker : rend la page installable et permet de la rouvrir hors ligne.
// Il ne garde QUE les fichiers de la page (même origine). Aucune donnée Google ou Todoist
// n'est mise en cache ici : les événements affichés hors ligne viennent du cache local de l'app.
// Stratégie « réseau d'abord » : une nouvelle version publiée est utilisée dès qu'il y a du réseau.
const CACHE = 'balab-spike-v2';
const FICHIERS = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'config.js', 'icons/icon-192.png',
  'src/app.js', 'src/storage.js', 'src/journal.js', 'src/auth-google.js', 'src/calendar.js', 'src/todoist.js',
  'src/pure/classify-error.js', 'src/pure/merge-events.js', 'src/pure/balab-props.js', 'src/pure/journal-stats.js',
];
const DELAI_RESEAU_MS = 5000;

self.addEventListener('install', (event) => event.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FICHIERS);
  await self.skipWaiting();
})()));
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('config.local.js') || url.searchParams.has('sonde')) return;
  event.respondWith((async () => {
    try {
      const rep = await Promise.race([
        fetch(req),
        new Promise((_, ko) => setTimeout(() => ko(new Error('delai')), DELAI_RESEAU_MS)),
      ]);
      if (rep.ok) (await caches.open(CACHE)).put(req, rep.clone());
      return rep;
    } catch {
      const enCache = await caches.match(req, { ignoreSearch: true });
      if (enCache) return enCache;
      throw new Error('hors ligne');
    }
  })());
});
