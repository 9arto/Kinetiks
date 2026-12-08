/* ============================================================================
   Kinetiks — CARDIO COMPLET (v0.29, maquettes app/_apercu/maquettes_cardio2/)
   - records(p)        : records cardio par activité (plus long, plus loin, meilleure allure),
                         calculés depuis p.cardioLog (rien n'est stocké en plus).
   - suggest(p)        : cardio conseillé selon le profil (objectif, niveau, âge, douleurs,
                         problèmes de santé, matériel, sport). Pas selon le sexe : aucune
                         différence prouvée pour choisir durée ou intensité.
   - séances cardio    : p.cardioMine = [{ id, name, act, blocks, at }] ; blocs
                         warm / cool / cont { min, int } et int { n, on, off } (secondes).
                         phases() → déroulé seconde par seconde pour le chrono guidé.
   - p.cardioSugg      : signature du dernier conseil montré (accepté ou refusé).
   ============================================================================ */
window.K = window.K || {};

(() => {
const PACE = { course: 'km', marche: 'km', tapis: 'km', velo: 'kmh', rameur: '500', natation: '100' };
// Vitesse plausible (km/h) : au-delà, faute de frappe probable → pas de record d'allure.
const SPEED = { course: [4, 25], marche: [2, 9], tapis: [2, 20], velo: [5, 60], rameur: [4, 25], natation: [0.5, 7] };
const LOW_IMPACT_PAINS = ['genou', 'hanche', 'cheville', 'dos', 'hernie', 'osteoporose'];
const MODELS = {
  z2: { name: 'Zone 2 continue', blocks: [{ k: 'warm', min: 5 }, { k: 'cont', min: 25, int: 'z2' }, { k: 'cool', min: 5 }] },
  n4x4: { name: '4 × 4 min', blocks: [{ k: 'warm', min: 10 }, { k: 'int', n: 4, on: 240, off: 180 }, { k: 'cool', min: 5 }] },
  n10x1: { name: '10 × 1 min', blocks: [{ k: 'warm', min: 8 }, { k: 'int', n: 10, on: 60, off: 60 }, { k: 'cool', min: 5 }] },
  s3030: { name: '30-30', blocks: [{ k: 'warm', min: 8 }, { k: 'int', n: 10, on: 30, off: 30 }, { k: 'cool', min: 5 }] }
};
const BLOCK = { warm: 'Échauffement', cool: 'Retour au calme', cont: 'Continu', int: 'Fractionné' };
const clampInt = (v, a, b, d) => { const n = Math.round(Number(v)); return isFinite(n) && n >= a && n <= b ? n : d; };
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

K.cardioPlan = {
  PACE, MODELS, BLOCK, mmss,

  /* ---------- Records ---------- */
  _speed(x) { return x.km && x.min ? x.km / (x.min / 60) : 0; },
  /* Valeur comparable (plus grand = mieux) et texte. */
  fmt(kind, act, v) {
    if (kind === 'long') return v + ' min';
    if (kind === 'far') return K.ui.fmtNum(v) + ' km';
    const u = PACE[act];
    if (u === 'kmh') return K.ui.fmtNum(Math.round(v * 10) / 10) + ' km/h';
    const per = u === '500' ? 0.5 : u === '100' ? 0.1 : 1;
    return mmss(3600 / v * per) + (u === '500' ? ' /500 m' : u === '100' ? ' /100 m' : ' /km');
  },
  KINDS: { long: 'Plus long', far: 'Plus loin', pace: 'Meilleure allure' },
  /* Records d'une liste d'entrées : { 'velo|long': { act, kind, v, date } }. */
  bestOf(list) {
    const out = {};
    const put = (act, kind, v, date) => { const k = act + '|' + kind; if (v > 0 && (!out[k] || v > out[k].v)) out[k] = { act, kind, v, date }; };
    (list || []).forEach((x) => {
      if (!x || !x.act || x.act === 'autre') return;
      put(x.act, 'long', x.min, x.date);
      if (x.km) {
        // Vitesse impossible (faute de frappe probable) : la distance est ignorée pour les records.
        const sp = this._speed(x), r = SPEED[x.act];
        if (r && (sp < r[0] || sp > r[1])) return;
        put(x.act, 'far', x.km, x.date);
        if (PACE[x.act] && r && x.min >= 5) put(x.act, 'pace', Math.round(sp * 100) / 100, x.date);
      }
    });
    return out;
  },
  /* Liste affichable, la plus récente d'abord. */
  records(p) {
    const b = this.bestOf(p.cardioLog);
    return Object.keys(b).map((k) => Object.assign({}, b[k], { text: this.fmt(b[k].kind, b[k].act, b[k].v) }))
      .sort((a, c) => (c.date + c.kind).localeCompare(a.date + a.kind));
  },
  /* Records battus en passant de la liste « avant » à « après » : il faut un record d'avant à battre. */
  beaten(before, after) {
    const a = this.bestOf(before), b = this.bestOf(after);
    return Object.keys(b).filter((k) => a[k] && b[k].v > a[k].v)
      .map((k) => ({ act: b[k].act, kind: b[k].kind, text: this.fmt(b[k].kind, b[k].act, b[k].v), old: this.fmt(a[k].kind, a[k].act, a[k].v) }));
  },

  /* ---------- Cardio conseillé ---------- */
  goalKey(p) { try { return K.nutrition.settings(p).goalKey; } catch (e) { return 'maintien'; } },
  bmi(p) { const w = Number(p.weight), h = Number(p.height); return w > 0 && h > 0 ? w / Math.pow(h / 100, 2) : 0; },
  trainingDays(p) { return p.program && Array.isArray(p.program.days) ? p.program.days.filter((d) => d.exercises && d.exercises.length).map((d) => d.weekday) : []; },
  /* Jours conseillés : jamais la veille de jambes, de préférence les jours sans séance, bien répartis. */
  pickDays(p, n) {
    const P = K.perso, train = this.trainingDays(p), sport = K.program.prefs(p).sport.days;
    const score = (d) => (P.legsDay(p, (d + 1) % 7) ? -100 : 0) + (train.includes(d) ? 0 : 2) + (P.legsDay(p, d) ? -1 : 0) + (sport.includes(d) ? -3 : 0);
    let best = null;
    const rec = (start, pick) => {
      if (pick.length === n) {
        let gap = 7;
        for (let i = 0; i < n; i++) { const g = ((pick[(i + 1) % n] - pick[i]) + 7) % 7 || 7; if (g < gap) gap = g; }
        const s = pick.reduce((a, d) => a + score(d), 0) * 10 + gap;
        if (!best || s > best.s) best = { s, pick: pick.slice() };
        return;
      }
      for (let d = start; d < 7; d++) rec(d + 1, pick.concat(d));
    };
    rec(0, []);
    return best ? best.pick : [];
  },
  suggest(p) {
    const P = K.perso, pr = K.program.prefs(p), goal = this.goalKey(p), lvl = p.level || 'intermediaire';
    const age = Number(p.age) || 0, bmi = this.bmi(p), pains = pr.pains || [];
    const why = [];
    let n = goal === 'perte' ? 3 : goal === 'prise' ? 1 : 2;
    if (goal === 'perte' && lvl === 'debutant') n = 2;
    if (goal === 'prise' && lvl !== 'debutant') n = 2;
    const busy = pr.sport.days.length >= 2 || pr.job === 'physique';
    if (busy && n > 1) n--;
    let min = lvl === 'debutant' ? 20 : goal === 'perte' ? 40 : 30;
    if (age >= 60 && min > 30) min = 30;
    const G = { perte: 'perdre du gras', recompo: 'recomposition', maintien: 'garder la forme', prise: 'prendre du muscle' };
    why.push({ ico: 'target', html: 'Objectif <b>' + G[goal] + '</b> : ' + (goal === 'perte' ? 'tranquille, ça s\'ajoute sans gêner la récupération.' : goal === 'prise' ? 'peu et tranquille, loin des jambes : bon pour le cœur sans freiner les progrès.' : 'tranquille, bon pour le cœur et la récupération.') });
    // Sans impact : âge, surpoids important, douleurs des jambes ou du dos, ostéoporose.
    const painHit = pains.filter((k) => LOW_IMPACT_PAINS.includes(k));
    const low = age >= 60 || bmi >= 30 || painHit.length > 0;
    let acts = p.equip === 'salle_complete' ? ['velo', 'elliptique', 'rameur', 'tapis', 'escalier', 'course', 'natation'] : ['marche', 'velo', 'course', 'corde', 'natation'];
    if (low) acts = acts.filter((a) => a !== 'course' && a !== 'corde');
    if (pains.includes('dos') || pains.includes('hernie')) acts = acts.filter((a) => a !== 'rameur');
    if (pains.includes('epaule')) acts = acts.filter((a) => a !== 'rameur' && a !== 'natation');
    if (!acts.length) acts = ['velo', 'marche'];
    if (low) {
      const r = painHit.length ? K.program.PAINS[painHit[0]].label.toLowerCase() : age >= 60 ? '60 ans et plus' : 'poids à ménager pour les articulations';
      why.push({ ico: 'triangle-alert', html: '<b>' + K.ui.esc(r.charAt(0).toUpperCase() + r.slice(1)) + '</b> : sans impact. ' + acts.slice(0, 3).map((a) => P.CARDIO_ACTS[a].label).join(', ') + ', pas de course ni de corde à sauter.' });
    }
    if (lvl === 'debutant') why.push({ ico: 'trending-up', html: '<b>Débutant</b> : on commence à ' + min + ' min, +5 min par semaine jusqu\'à ' + (age >= 60 ? 30 : 45) + '.' });
    if (busy) why.push({ ico: 'activity', html: (pr.job === 'physique' ? '<b>Métier physique</b>' : '<b>Sport à côté</b>') + ' : une séance de moins, tu bouges déjà.' });
    // Fractionné : seulement intermédiaire/avancé, sans tension ni âge ≥ 60.
    const hiitOk = lvl !== 'debutant' && age < 60 && !pains.includes('tension');
    if (pains.includes('tension')) why.push({ ico: 'heart-pulse', html: '<b>Tension</b> : tranquille seulement, pas de fractionné sans avis médical.' });
    else if (hiitOk && n >= 2) why.push({ ico: 'zap', html: 'Envie de varier : une des séances peut être un <b>fractionné</b> (4 × 4 min).' });
    const days = this.pickDays(p, n);
    const W = K.program.WEEKDAYS;
    if (days.length) why.push({ ico: 'calendar', html: days.map((d) => W[d].charAt(0) + W[d].slice(1).toLowerCase()).join(' et ') + ' : jamais la veille de tes jambes.' });
    const act = acts[0];
    return { n, min, act, alt: acts[1] || null, days, int: 'z2', hiitOk, why, kcal: P.kcal(p, act, 'z2', min),
      sig: [goal, lvl, age >= 60 ? 'a' : '', low ? 'l' : '', pains.slice().sort().join('.'), p.equip, n].join('|') };
  },
  /* Le conseil est-il à montrer ? Une fois par profil (et à chaque changement qui le modifie). */
  showSuggest(p) {
    if (!p || !p.program) return false;
    const s = this.suggest(p);
    if (p.cardioSugg === s.sig) return false;
    // Déjà réglé exactement comme conseillé : rien à proposer.
    const pr = K.program.prefs(p);
    if (K.perso.dedicated(p) && K.perso.goal(p) === s.n && pr.cardioMin === s.min) return false;
    return true;
  },
  apply(p, s) {
    s = s || this.suggest(p);
    p.prefs = K.program.normalizePrefs(Object.assign({}, K.program.prefs(p), { cardio: String(s.n), cardioDays: s.days, cardioAct: s.act, cardioMin: s.min }));
    p.cardioSugg = s.sig;
  },
  dismiss(p) { p.cardioSugg = this.suggest(p).sig; },

  /* ---------- Séances cardio perso ---------- */
  normBlock(b) {
    if (!b || !BLOCK[b.k]) return null;
    if (b.k === 'int') return { k: 'int', n: clampInt(b.n, 1, 30, 8), on: clampInt(b.on, 10, 600, 30), off: clampInt(b.off, 10, 600, 90) };
    const o = { k: b.k, min: clampInt(b.min, 1, 90, 5) };
    if (b.k === 'cont') o.int = b.int === 'soutenu' ? 'soutenu' : 'z2';
    return o;
  },
  normOne(t) {
    if (!t || typeof t !== 'object') return null;
    const blocks = (Array.isArray(t.blocks) ? t.blocks : []).map((b) => this.normBlock(b)).filter(Boolean).slice(0, 12);
    if (!blocks.length) return null;
    return { id: /^[\w-]{1,40}$/.test(t.id || '') ? t.id : 'c' + Date.now().toString(36),
      name: String(t.name || 'Ma séance cardio').trim().slice(0, 40) || 'Ma séance cardio',
      act: K.perso.CARDIO_ACTS[t.act] ? t.act : 'velo', blocks, at: Number(t.at) || 0 };
  },
  normalizeMine(raw) { return (Array.isArray(raw) ? raw : []).map((t) => this.normOne(t)).filter(Boolean).slice(0, 30); },
  mine(p) { if (!Array.isArray(p.cardioMine)) p.cardioMine = []; return p.cardioMine; },
  save(p, t) {
    const x = this.normOne(Object.assign({}, t, { at: Date.now() }));
    if (!x) return null;
    const l = this.mine(p), i = l.findIndex((y) => y.id === x.id);
    if (i >= 0) l[i] = x; else l.push(x);
    p.cardioMine = l.slice(-30);
    return x;
  },
  remove(p, id) { p.cardioMine = this.mine(p).filter((t) => t.id !== id); },
  fromModel(key, act) { const m = MODELS[key] || MODELS.z2; return { name: m.name, act: act || 'velo', blocks: JSON.parse(JSON.stringify(m.blocks)) }; },
  /* Déroulé : [{ k: warm|cool|cont|fast|slow, sec, b, rep, of, int }]. */
  phases(t) {
    const out = [];
    (t.blocks || []).forEach((b, bi) => {
      if (b.k === 'int') for (let r = 1; r <= b.n; r++) {
        out.push({ k: 'fast', sec: b.on, b: bi, rep: r, of: b.n });
        if (r < b.n || bi < t.blocks.length - 1) out.push({ k: 'slow', sec: b.off, b: bi, rep: r, of: b.n });
      } else out.push({ k: b.k, sec: b.min * 60, b: bi, int: b.int || 'z2' });
    });
    return out;
  },
  total(t) { return this.phases(t).reduce((a, x) => a + x.sec, 0); },
  fastSec(t) { return this.phases(t).filter((x) => x.k === 'fast').reduce((a, x) => a + x.sec, 0); },
  intOf(t) { const ph = this.phases(t); return ph.some((x) => x.k === 'fast') ? 'fraction' : ph.some((x) => x.int === 'soutenu') ? 'soutenu' : 'z2'; },
  /* Calories estimées : phases rapides au MET « fractionné », lentes et échauffement au MET tranquille. */
  kcalSec(p, act, phases) {
    const A = K.perso.CARDIO_ACTS[act] || K.perso.CARDIO_ACTS.autre, kg = Number(p && p.weight) || 75;
    return (phases || []).reduce((a, x) => a + (A.met[x.k === 'fast' ? 2 : x.int === 'soutenu' ? 1 : 0] - 1) * kg * x.sec / 3600, 0);
  },
  kcal(p, t) { return Math.round(this.kcalSec(p, t.act, this.phases(t)) / 10) * 10; },
  /* Texte court d'un bloc. */
  blockText(b) {
    if (b.k === 'int') return b.n + ' × ' + this.dur(b.on) + ' vite · ' + this.dur(b.off) + ' lent';
    return b.min + ' min' + (b.k === 'cont' ? (b.int === 'soutenu' ? ' soutenu' : ' tranquille') : ' tranquille');
  },
  dur(s) { return s < 60 ? s + ' s' : s % 60 ? mmss(s) : (s / 60) + ' min'; }
};
})();
