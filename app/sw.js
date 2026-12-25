/* Kinetiks — mode hors-ligne.
   À chaque mise à jour, augmenter VERSION (nettoie l'ancien cache du code)
   et ajouter tout nouveau fichier à la liste FILES.
   Les images (photos, dessins) ont leur propre cache IMG, gardé d'une version
   à l'autre : une mise à jour ne retélécharge que le code (~100 Ko au lieu de ~8 Mo).
   Si une image change SANS changer de nom, augmenter IMG. */
const VERSION = 'kinetiks-v0.37.0';
const IMG = 'kinetiks-img-v1';
importScripts('js/data/exercise_images.js', 'js/data/exercise_drawings.js'); // photos (self.K_EX_IMG) et dessins (self.K.DRAWINGS)
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/theme.js',
  'js/features.js', 'js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/backup.js', 'js/timer.js', 'js/viewport.js', 'js/navbar.js', 'js/charts.js', 'js/gym_tools.js',
  'js/data/exercises.js', 'js/data/exercise_drawings.js', 'js/data/wg_box.js', 'js/data/exercise_images.js', 'js/data/icons.js', 'js/data/body_shapes.js', 'js/bodymap.js', 'js/engine/program.js', 'js/data/ciqual.js', 'js/data/gamelle.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/together.js', 'js/engine/medals.js', 'js/engine/deload.js', 'js/engine/learn.js', 'js/engine/perso.js', 'js/engine/supp.js', 'js/engine/goals.js', 'js/engine/month.js', 'js/engine/cycle.js', 'js/engine/review.js', 'js/engine/mine.js', 'js/engine/cardioplan.js', 'js/api/gymfit.js', 'js/api/gemini.js', 'js/coach.js', 'js/tweaks_ui.js', 'js/mine_ui.js', 'js/perso_ui.js', 'js/cardio_ui.js', 'js/supp_ui.js', 'js/goals_ui.js', 'js/month_ui.js', 'js/library.js', 'js/myex.js', 'js/body.js', 'js/photo_zip.js', 'js/food.js', 'js/mydishes.js', 'js/health.js', 'js/calendar.js', 'js/repcam.js', 'js/club/config.js', 'js/club/firebase.js', 'js/club/safe.js', 'js/club/club.js', 'js/club/challenges.js', 'js/together_ui.js', 'js/medals_ui.js',
  'js/tabs/programme.js', 'js/tabs/history_cal.js', 'js/tabs/seance.js', 'js/tabs/club.js', 'js/tabs/stats.js', 'js/tabs/profil.js',
  'js/prefs.js', 'js/recovery.js', 'js/warmup.js', 'js/setup.js', 'js/tips.js', 'js/motion.js', 'js/drag.js', 'js/share.js', 'js/tabs/today.js', 'js/tabs/nutrition.js', 'js/onboarding.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

/* Ajoute une image au cache IMG seulement si elle n'y est pas déjà. */
function keepImage(c, url) {
  return c.match(url).then((hit) => hit || c.add(url).catch(() => {}));
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    // Images, sans bloquer l'installation si l'une échoue : photos des mouvements (~4 Mo)
    // et dessins pose 1 (miniatures, ~2 Mo). La pose 3 se garde au fil des fiches ouvertes.
    .then(() => caches.open(IMG))
    .then((c) => Promise.all([
      ...(self.K_EX_IMG || []).flatMap((id) => [0, 1].map((n) => keepImage(c, 'img/ex/' + id + '_' + n + '.jpg'))),
      ...[...new Set(Object.values((self.K && self.K.DRAWINGS) || {}).concat((self.K && self.K.EXTRA_DRAWINGS) || []))].map((sl) => keepImage(c, 'img/wg/' + sl + '-1.svg'))
    ]))
  );
  // Pas de skipWaiting ici : la nouvelle version attend que l'utilisateur touche « Mettre à jour »
  // (bandeau dans l'appli). Première installation : elle s'active toute seule (rien n'est en place).
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

// Le site 9arto.github.io héberge plusieurs applis qui partagent la même liste de caches :
// ne supprimer que ceux de Kinetiks, jamais ceux d'une autre appli (En soi…).
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kinetiks-') && k !== VERSION && k !== IMG).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Fichiers de l'appli : d'abord le réseau (toujours la dernière version),
   et si pas de réseau en 3 s (salle de sport en sous-sol…), la copie en cache.
   Les autres sites (futures API) ne passent pas par ici. */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Images : d'abord le cache (elles ne changent pas), sinon le réseau, puis on les garde.
  if (/\/img\/(ex|wg)\//.test(url.pathname)) { e.respondWith(cacheFirst(e.request)); return; }
  e.respondWith(networkFirst(e.request));
});

function cacheFirst(request) {
  return caches.open(IMG).then((c) => c.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request).then((res) => {
    if (res && res.ok) c.put(request, res.clone());
    return res;
  })));
}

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
