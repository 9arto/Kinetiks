/* ============================================================================
   Kinetiks — CONNEXION GYMFIT API (v2)  https://www.gymfit-api.com
   Doc : https://api.gymfit-api.com/docs  (vérifiée le 03/12/2026)
   - Clé dans l'en-tête X-API-Key. Plan gratuit : 1 000 requêtes/mois, 30/min,
     usage non commercial.
   - Ce qu'on utilise : recherche d'exercice, fiche détaillée, schéma SVG des
     muscles (couleurs Kinetiks), suggestions (gratuites, hors quota).
   - Tout est gardé en cache 30 jours sur le téléphone pour économiser le quota.
   - La clé reste sur l'appareil (jamais dans les sauvegardes exportées).
   ============================================================================ */
window.K = window.K || {};

(() => {

const BASE = 'https://api.gymfit-api.com';
const KEY_STORAGE = 'kinetiks_gymfit_key';
const MAP_STORAGE = 'kinetiks_gymfit_map';     // exercice local → exercice GymFit
const USAGE_STORAGE = 'kinetiks_gymfit_usage'; // compteur local du mois
const CACHE_NAME = 'kinetiks-gymfit-v1';
const TTL_MS = 30 * 24 * 3600 * 1000;
const MIN_GAP_MS = 2100;                        // ≤ 30 requêtes/minute
const MONTHLY_LIMIT = 1000;
const COLORS = { target: 'E5A00D', secondary: '8A6208', body: '1E222A', outline: '3A3F4A' };

/* Termes de recherche (anglais) pour retrouver nos exercices dans GymFit. */
const SEARCH_TERMS = {
  squat_barre: 'barbell back squat', front_squat: 'barbell front squat', goblet_squat: 'dumbbell goblet squat',
  hack_squat: 'hack squat', presse: 'leg press', squat_pdc: 'bodyweight squat', pistol_assiste: 'assisted pistol squat',
  bulgare_h: 'dumbbell bulgarian split squat', bulgare_pdc: 'bulgarian split squat', fentes_marchees: 'dumbbell walking lunge',
  fentes_pdc: 'bodyweight lunge', step_up: 'dumbbell step up', sdt: 'barbell deadlift', sdt_roumain: 'barbell romanian deadlift',
  sdt_roumain_h: 'dumbbell romanian deadlift', hip_thrust: 'barbell hip thrust', extension_lombaire: '45 degree back extension',
  pont_fessier: 'single leg glute bridge', rdl_1jambe: 'single leg romanian deadlift', leg_curl_assis: 'seated leg curl',
  leg_curl_allonge: 'lying leg curl', leg_curl_haltere: 'dumbbell lying leg curl', curl_glisse: 'sliding leg curl',
  nordic: 'nordic hamstring curl', leg_ext: 'leg extension', mollets_machine: 'standing calf raise machine',
  mollets_presse: 'leg press calf raise', mollets_haltere: 'single leg dumbbell calf raise', mollets_pdc: 'bodyweight calf raise',
  dc_barre: 'barbell bench press', dc_halteres: 'dumbbell bench press', dc_incline_h: 'incline dumbbell bench press',
  dc_incline_barre: 'incline barbell bench press', chest_press: 'machine chest press', pompes: 'push up',
  pompes_declinees: 'decline push up', dips: 'chest dip', pompes_archer: 'archer push up', ecarte_poulie: 'cable fly',
  pec_deck: 'pec deck fly', ecarte_h: 'dumbbell fly', dm_barre: 'barbell overhead press', dm_halteres: 'seated dumbbell shoulder press',
  shoulder_press: 'machine shoulder press', pike_pushup: 'pike push up', hspu: 'wall handstand push up',
  rowing_barre: 'barbell bent over row', rowing_haltere: 'one arm dumbbell row', tirage_horiz: 'seated cable row',
  rowing_machine: 'chest supported machine row', rowing_inverse: 'inverted row', rowing_elastique: 'resistance band row',
  tractions: 'pull up', chin_up: 'chin up', tractions_neg: 'negative pull up', tirage_vertical: 'lat pulldown',
  tirage_bras_tendus: 'straight arm cable pulldown', pullover_h: 'dumbbell pullover', elev_lat_h: 'dumbbell lateral raise',
  elev_lat_poulie: 'cable lateral raise', elev_lat_elastique: 'resistance band lateral raise', face_pull: 'cable face pull',
  oiseau_h: 'dumbbell reverse fly', face_pull_elastique: 'resistance band face pull', ytw: 'prone y t w raise',
  curl_h: 'dumbbell biceps curl', curl_barre: 'ez bar curl', curl_incline: 'incline dumbbell curl', curl_marteau: 'hammer curl',
  curl_poulie: 'cable biceps curl', curl_elastique: 'resistance band curl', ext_poulie: 'cable triceps pushdown',
  barre_front: 'ez bar skull crusher', ext_nuque_h: 'dumbbell overhead triceps extension', dips_banc: 'bench dip',
  pompes_serrees: 'close grip push up', ext_elastique: 'resistance band triceps extension', planche: 'plank',
  gainage_lateral: 'side plank', dead_bug: 'dead bug', pallof: 'pallof press', releve_jambes: 'hanging leg raise',
  crunch_poulie: 'cable crunch', ab_wheel: 'ab wheel rollout', squat_saute: 'jump squat', box_jump: 'box jump',
  broad_jump: 'broad jump', swing: 'kettlebell swing', lancer_medball: 'medicine ball chest pass', farmer: 'farmer walk'
};

/* Erreur lisible pour l'utilisateur. */
class GymFitError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const readJSON = (k, fb) => { try { return JSON.parse(K.SafeStorage.getItem(k)) || fb; } catch (e) { return fb; } };
const monthKey = () => K.ui.today().slice(0, 7);

/* ---------- Cache (Cache API du navigateur, sinon mémoire) ---------- */
const memCache = new Map();
async function cacheGet(url) {
  try {
    if (window.caches) {
      const c = await caches.open(CACHE_NAME);
      const res = await c.match(url);
      if (!res) return null;
      const at = Number(res.headers.get('x-k-cached-at') || 0);
      if (Date.now() - at > TTL_MS) return null;
      return await res.text();
    }
  } catch (e) {}
  const hit = memCache.get(url);
  return hit && Date.now() - hit.at < TTL_MS ? hit.body : null;
}
async function cachePut(url, body, type) {
  memCache.set(url, { at: Date.now(), body });
  try {
    if (window.caches) {
      const c = await caches.open(CACHE_NAME);
      await c.put(url, new Response(body, { headers: { 'content-type': type, 'x-k-cached-at': String(Date.now()) } }));
    }
  } catch (e) {}
}

/* ---------- File d'attente : respecte la limite de 30 requêtes/minute ---------- */
let lastCall = 0;
let chain = Promise.resolve();
let blockedUntil = 0;
function throttled(fn) {
  const run = chain.then(async () => {
    const wait = Math.max(0, lastCall + MIN_GAP_MS - Date.now(), blockedUntil - Date.now());
    if (wait) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

K.gymfit = {
  COLORS, SEARCH_TERMS, GymFitError,
  _inflight: new Map(),
  _blobs: new Map(),

  /* ----- Clé ----- */
  getKey() { return (K.SafeStorage.getItem(KEY_STORAGE) || '').trim(); },
  setKey(v) {
    const k = String(v || '').trim();
    if (k) K.SafeStorage.setItem(KEY_STORAGE, k); else K.SafeStorage.removeItem(KEY_STORAGE);
  },
  enabled() { return !!(K.FEATURES && K.FEATURES.gymfit) && !!this.getKey(); },

  /* ----- Compteur local (estimation : les en-têtes de quota ne sont pas lisibles depuis le web) ----- */
  usage() {
    const u = readJSON(USAGE_STORAGE, {});
    return { month: monthKey(), used: u.month === monthKey() ? (u.used || 0) : 0, limit: MONTHLY_LIMIT };
  },
  _count() {
    const u = this.usage();
    K.SafeStorage.setItem(USAGE_STORAGE, JSON.stringify({ month: u.month, used: u.used + 1 }));
  },

  /* ----- Requête de base ----- */
  async request(path, params, opts) {
    opts = opts || {};
    const key = this.getKey();
    if (!key) throw new GymFitError('no_key', 'Ajoute ta clé GymFit dans ton profil (rond en haut à droite).');
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    const url = BASE + path + qs;

    if (!opts.noCache) {
      const cached = await cacheGet(url);
      if (cached != null) return opts.text ? cached : JSON.parse(cached);
    }
    // Évite de lancer deux fois la même requête en parallèle.
    if (this._inflight.has(url)) return this._inflight.get(url);

    const p = throttled(async () => {
      if (Date.now() < blockedUntil) throw new GymFitError('rate_limited', 'Trop de requêtes GymFit, réessaie dans un instant.');
      let res;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        res = await fetch(url, { headers: { 'X-API-Key': key, Accept: opts.text ? 'image/svg+xml' : 'application/json' }, signal: ctrl.signal });
      } catch (e) {
        throw new GymFitError('network', 'GymFit injoignable (pas de réseau, ou appel bloqué par le navigateur).');
      } finally { clearTimeout(timer); }

      if (res.status === 401 || res.status === 403) throw new GymFitError('invalid_key', 'Clé GymFit refusée. Vérifie-la dans ton profil (rond en haut à droite).');
      if (res.status === 429) {
        const retry = Number(res.headers.get('Retry-After')) || 60;
        blockedUntil = Date.now() + retry * 1000;
        let code = 'rate_limited';
        try { const j = await res.json(); if (j && j.code) code = j.code; } catch (e) {}
        throw new GymFitError(code, code === 'quota_exceeded'
          ? 'Quota GymFit du mois atteint (1 000 requêtes). Les fiches déjà vues restent disponibles.'
          : 'Trop de requêtes GymFit, réessaie dans ' + retry + ' s.');
      }
      if (res.status === 404) throw new GymFitError('not_found', 'Exercice introuvable chez GymFit.');
      if (!res.ok) throw new GymFitError('http_' + res.status, 'Erreur GymFit (' + res.status + ').');

      const body = await res.text();
      if (!opts.free) this._count();
      if (!opts.noCache) await cachePut(url, body, opts.text ? 'image/svg+xml' : 'application/json');
      return opts.text ? body : JSON.parse(body);
    });
    this._inflight.set(url, p);
    try { return await p; } finally { this._inflight.delete(url); }
  },

  /* ----- Fonctions utilisées par l'appli ----- */

  /* Vérifie la clé et lit le quota réel (gratuit, hors quota). */
  checkKey() { return this.request('/v2/usage/current', null, { free: true, noCache: true }); },

  /* Autocomplétion (gratuite, hors quota). */
  suggest(q) { return this.request('/v2/exercises/suggest', { q, limit: 10 }, { free: true }); },

  search(query, limit) { return this.request('/v2/exercises/search', { query: query.slice(0, 100), limit: limit || 5 }); },

  details(gfId) { return this.request('/v2/exercises/' + encodeURIComponent(gfId)); },

  /* Schéma SVG des muscles → adresse d'image utilisable dans <img> (le SVG ne peut rien exécuter dans une balise img). */
  async heatmapUrl(gfId, view) {
    const k = gfId + '|' + (view || 'both');
    if (this._blobs.has(k)) return this._blobs.get(k);
    const svg = await this.request('/v2/exercises/' + encodeURIComponent(gfId) + '/heatmap',
      Object.assign({ view: view || 'both' }, COLORS), { text: true });
    if (!/<svg[\s>]/i.test(svg)) throw new GymFitError('bad_svg', 'Schéma GymFit illisible.');
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    this._blobs.set(k, url);
    return url;
  },

  /* ----- Correspondance exercice local ↔ GymFit ----- */
  getMap() { return readJSON(MAP_STORAGE, {}); },
  setMatch(localId, gf) {
    const m = this.getMap();
    m[localId] = { id: gf.id || gf.slug, slug: gf.slug || '', name: gf.name || '', manual: !!gf.manual };
    K.SafeStorage.setItem(MAP_STORAGE, JSON.stringify(m));
  },

  /* Renvoie {id, name} de l'exercice GymFit correspondant (recherche une seule fois, puis mémorisé). */
  async match(item) {
    if (item.gf) return { id: item.gf.id, name: item.gf.name };   // exercice ajouté depuis GymFit
    const m = this.getMap()[item.exId];
    if (m) return m;
    const ex = K.exById[item.exId];
    const term = SEARCH_TERMS[item.exId] || (ex && ex.n);
    if (!term) throw new GymFitError('not_found', 'Pas de correspondance GymFit.');
    const res = await this.search(term, 5);
    const first = res && Array.isArray(res.results) && res.results[0];
    if (!first) throw new GymFitError('not_found', 'Pas de correspondance GymFit pour « ' + term + ' ».');
    this.setMatch(item.exId, first);
    return this.getMap()[item.exId];
  },

  /* Résultats de recherche pour corriger une correspondance (souvent déjà en cache). */
  async candidatesFor(exId) {
    const term = SEARCH_TERMS[exId] || (K.exById[exId] && K.exById[exId].n);
    const res = await this.search(term, 5);
    return (res && res.results) || [];
  },

  async clearCache() {
    memCache.clear();
    this._blobs.forEach((u) => URL.revokeObjectURL(u));
    this._blobs.clear();
    try { if (window.caches) await caches.delete(CACHE_NAME); } catch (e) {}
  }
};

// v0.18.1 : GymFit retiré → clé et images en cache effacées du téléphone.
if (K.FEATURES && !K.FEATURES.gymfit && K.SafeStorage) {
  try { K.SafeStorage.removeItem(KEY_STORAGE); K.SafeStorage.removeItem(USAGE_STORAGE); } catch (e) {}
  if (typeof window !== 'undefined' && window.caches) K.gymfit.clearCache().catch(() => {});
}

})();
