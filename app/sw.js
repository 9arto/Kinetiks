/* Kinetiks — mode hors-ligne.
   À chaque mise à jour, augmenter VERSION (nettoie l'ancien cache)
   et ajouter tout nouveau fichier à la liste FILES. */
const VERSION = 'kinetiks-v0.13.2';
importScripts('js/data/exercise_images.js', 'js/data/exercise_drawings.js'); // photos (self.K_EX_IMG) et dessins (self.K.DRAWINGS)
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/backup.js', 'js/timer.js', 'js/charts.js', 'js/gym_tools.js',
  'js/data/exercises.js', 'js/data/exercise_drawings.js', 'js/data/exercise_images.js', 'js/data/icons.js', 'js/data/body_shapes.js', 'js/bodymap.js', 'js/engine/program.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/engine/review.js', 'js/api/gymfit.js', 'js/api/gemini.js', 'js/coach.js', 'js/tweaks_ui.js', 'js/library.js', 'js/body.js', 'js/food.js', 'js/health.js', 'js/calendar.js', 'js/repcam.js', 'js/club/config.js', 'js/club/firebase.js', 'js/club/club.js', 'js/club/challenges.js',
  'js/tabs/programme.js', 'js/tabs/seance.js', 'js/tabs/club.js', 'js/tabs/stats.js', 'js/tabs/profil.js',
  'js/prefs.js', 'js/recovery.js', 'js/share.js', 'js/tabs/today.js', 'js/tabs/nutrition.js', 'js/onboarding.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))
    // Photos des mouvements (~4 Mo) : en plus, sans bloquer l'installation si l'une échoue.
    .then(() => Promise.all((self.K_EX_IMG || []).flatMap((id) => [0, 1].map((n) => c.add('img/ex/' + id + '_' + n + '.jpg').catch(() => {})))))
    // Miniatures dessinées (pose 2, ~2,5 Mo) ; les poses 1 et 3 se gardent au fil des fiches ouvertes.
    .then(() => Promise.all([...new Set(Object.values((self.K && self.K.DRAWINGS) || {}))].map((s) => c.add('img/wg/' + s + '-2.svg').catch(() => {})))))
  );
  // Pas de skipWaiting ici : la nouvelle version attend que l'utilisateur touche « Mettre à jour »
  // (bandeau dans l'appli). Première installation : elle s'active toute seule (rien n'est en place).
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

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
    // no-cache : le navigateur revérifie auprès du site au lieu de resservir une vieille copie.
    fetch(request, { cache: 'no-cache' }).then((res) => {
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
