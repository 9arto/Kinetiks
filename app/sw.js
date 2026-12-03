/* Kinetiks — mode hors-ligne.
   À chaque mise à jour, augmenter VERSION (nettoie l'ancien cache)
   et ajouter tout nouveau fichier à la liste FILES. */
const VERSION = 'kinetiks-v0.4';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/backup.js', 'js/timer.js',
  'js/data/exercises.js', 'js/engine/program.js', 'js/engine/nutrition.js', 'js/api/gymfit.js',
  'js/tabs/programme.js', 'js/tabs/seance.js', 'js/tabs/club.js', 'js/tabs/stats.js', 'js/tabs/profil.js',
  'js/onboarding.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Fichiers de l'appli : d'abord le réseau (toujours la dernière version),
   et si pas de réseau en 3 s (salle de sport en sous-sol…), la copie en cache.
   Les autres sites (futures API) ne passent pas par ici. */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(networkFirst(e.request));
});

function networkFirst(request) {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = () => caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request));
    const timer = setTimeout(() => { if (!settled) { settled = true; resolve(fallback()); } }, 3000);
    fetch(request).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(request, copy));
      }
      if (!settled) { settled = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      if (!settled) { settled = true; clearTimeout(timer); resolve(fallback()); }
    });
  });
}
