/* ============================================================================
   Kinetiks — LOT C (v0.15.2) : matériel à la maison, charges de départ,
   sport ou métier physique, cardio.
   Tous les réglages sont dans p.prefs (K.program.normalizePrefs) et sont
   « vides » par défaut : sans réglage, rien ne change (programme, séances).
   - gear    : matériel précis à la maison (seulement si l'équipement n'est pas
               « Salle complète »). Chaque exercice a ses besoins (needs()).
               Haltères / kettlebell plafonnés : au maximum, on progresse par
               les répétitions, puis une série en plus et une descente lente.
   - records : records connus (« 60 kg × 8 ») sur 5 mouvements de base →
               charge de départ prudente (−10 %, arrondie vers le bas), pour le
               même exercice et 1 ou 2 variantes très proches à la barre.
   - sport   : jours et type de sport. Pas de séance de jambes la veille si
               possible ; sinon séance allégée automatiquement (visible, avec
               un bouton « séance normale »).
   - job     : métier physique → semaine allégée conseillée après 5 semaines au
               lieu de 6, pas de série d'accessoire en plus pour les avancés.
               Effet volontairement modéré : preuves scientifiques faibles.
   - cardio  : 'non' · 'fin' (10 min en fin de séance) · '1' / '2' / '3' séances
               par semaine, notées dans p.cardioLog. Jamais compté dans les
               records ni le volume.
   v0.28 : cardio planifié. cardioDays (jours fixes, facultatif : sinon le nombre
   '1'/'2'/'3'), cardioAct (activité prévue), cardioMin (durée prévue).
   Journal : { date, min, act, int, km } ; act/int absents (avant v0.28) = « autre »
   tranquille. Calories nettes = (MET − 1) × poids × heures, MET d'après le
   Compendium of Physical Activities (Herrmann 2024), arrondies à 10 kcal :
   ajoutées à l'objectif du jour dans Nutrition.
   ============================================================================ */
window.K = window.K || {};

(() => {

/* Matériel à la maison : clés et libellés (booléens) ; db et kb = charge max en kg. */
const GEAR = [
  ['barbell', 'Barre et disques'],
  ['rack', 'Support à barre (squat, développé)'],
  ['bench', 'Banc'],
  ['pullup', 'Barre de traction'],
  ['dips', 'Barres à dips'],
  ['bands', 'Élastiques']
];
const DB_STEPS = [0, 5, 8, 10, 12, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 40, 45, 50];
const KB_STEPS = [0, 8, 12, 16, 20, 24, 28, 32];

/* Besoins particuliers (en plus du type : barre → barbell, haltères → db, kettlebell → kb, élastique → bands).
   Liste relue à la main le 05/12/2026 (exercices utilisables hors salle). */
const NEED_EXTRA = {
  bench: ['dc_barre', 'dc_halteres', 'dc_incline_h', 'dc_incline_barre', 'ecarte_h', 'dm_halteres', 'hip_thrust', 'hip_thrust_h',
    'dc_decline_barre', 'dc_decline_h', 'dc_serre', 'rowing_appui', 'curl_incline', 'spider_curl', 'oiseau_incline',
    'leg_curl_haltere', 'pullover_h', 'barre_front', 'barre_front_h', 'bulgare_h', 'ext_allonge_1haltere'],
  rack: ['squat_barre', 'front_squat', 'dc_barre', 'dc_incline_barre', 'dc_decline_barre', 'dc_serre', 'dm_barre', 'push_press', 'good_morning', 'rack_pull'],
  pullup: ['tractions', 'chin_up', 'tractions_neg', 'tractions_neutres', 'tractions_lestees', 'chin_up_lestees', 'tractions_commando',
    'tractions_scapulaires', 'releve_jambes', 'releve_genoux', 'suspension_barre', 'tractions_lsit', 'tractions_serviette'],
  dips: ['dips', 'dips_lestes'],
  load: ['pompes_lestees', 'dips_lestes', 'tractions_lestees', 'chin_up_lestees'], // un lest : haltère, kettlebell ou disque
  straps: ['leg_curl_sangles'], // sangles de suspension : pas dans la liste, donc écartées quand le matériel est précisé
  wheel: ['ab_wheel'] // roue abdominale : pas dans la liste, donc écartée quand le matériel est précisé
};
const NEED_BY_ID = {};
Object.keys(NEED_EXTRA).forEach((n) => NEED_EXTRA[n].forEach((id) => (NEED_BY_ID[id] = (NEED_BY_ID[id] || []).concat(n))));
const NEED_BY_KIND = { barre: 'barbell', halteres: 'db', kettlebell: 'kb', elastique: 'bands' };

/* Records connus → exercices concernés et coefficient (variantes très proches, même matériel). */
const LIFTS = {
  squat: { label: 'Squat barre', ex: { squat_barre: 1 } },
  bench: { label: 'Développé couché barre', ex: { dc_barre: 1, dc_serre: 0.9, dc_incline_barre: 0.85 } },
  deadlift: { label: 'Soulevé de terre', ex: { sdt: 1 } },
  ohp: { label: 'Développé militaire barre', ex: { dm_barre: 1 } },
  row: { label: 'Rowing barre', ex: { rowing_barre: 1, rowing_pendlay: 0.9 } }
};

const SPORT_TYPES = {
  jambes: { label: 'Surtout les jambes', hint: 'foot, rugby, basket, ski…', legs: true },
  complet: { label: 'Tout le corps', hint: 'judo, crossfit, escalade…', legs: true },
  endurance: { label: 'Endurance', hint: 'course, vélo, trail…', legs: true },
  haut: { label: 'Surtout le haut', hint: 'tennis, boxe, natation…', legs: false }
};
const CARDIO = { non: 'Non', fin: '10 min en fin de séance', 1: '1 séance par semaine', 2: '2 séances par semaine', 3: '3 séances par semaine' };
/* v0.28 : activités de cardio. met = [tranquille, soutenu, fractionné] (Compendium 2024, valeurs arrondies). */
const CARDIO_ACTS = {
  velo: { label: 'Vélo', icon: 'bike', met: [5, 7, 9] },
  course: { label: 'Course', icon: 'footprints', met: [8, 10, 11.5] },
  rameur: { label: 'Rameur', icon: 'sailboat', met: [5, 7, 9] },
  marche: { label: 'Marche', icon: 'person-standing', met: [3.5, 4.3, 5] },
  tapis: { label: 'Tapis incliné', icon: 'trending-up', met: [6, 8, 9] },
  escalier: { label: 'Escalier', icon: 'stairs-arrow-up-right', met: [7, 9, 10] },
  elliptique: { label: 'Elliptique', icon: 'mountain', met: [5, 6.5, 8] },
  natation: { label: 'Natation', icon: 'waves', met: [6, 8, 10] },
  corde: { label: 'Corde à sauter', icon: 'zap', met: [8.8, 11.8, 12.3] },
  autre: { label: 'Autre', icon: 'activity', met: [4, 6, 8] }
};
const CARDIO_INT = {
  z2: { label: 'Tranquille', hint: 'Tu peux parler en phrases', i: 0 },
  soutenu: { label: 'Soutenu', hint: 'Phrases courtes, tu respires fort', i: 1 },
  fraction: { label: 'Fractionné', hint: 'Accélérations courtes et récupération', i: 2 }
};
const CARDIO_MINS = [15, 20, 30, 45, 60, 90];
const LEG_MUSCLES = ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'];

const kgNum = (v, min, max) => {
  const n = K.profiles && K.profiles._num ? K.profiles._num(v) : Number(String(v).replace(',', '.'));
  return isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
};

K.perso = {
  GEAR, DB_STEPS, KB_STEPS, LIFTS, SPORT_TYPES, CARDIO, CARDIO_ACTS, CARDIO_INT, CARDIO_MINS, NEED_EXTRA,

  /* ---------- Nettoyage des réglages (appelé par K.program.normalizePrefs) ---------- */
  normalize(r) {
    r = r && typeof r === 'object' ? r : {};
    const out = {};
    // Matériel : null = pas précisé (comportement d'avant).
    const g = r.gear;
    if (g && typeof g === 'object' && !Array.isArray(g)) {
      out.gear = { db: DB_STEPS.includes(Number(g.db)) ? Number(g.db) : 0, kb: KB_STEPS.includes(Number(g.kb)) ? Number(g.kb) : 0 };
      GEAR.forEach(([k]) => { out.gear[k] = !!g[k]; });
    } else out.gear = null;
    // Records connus : kg 1-500, répétitions 1-12 (au-delà, l'estimation n'est plus fiable).
    out.records = {};
    if (r.records && typeof r.records === 'object') Object.keys(LIFTS).forEach((k) => {
      const x = r.records[k];
      const kg = x && kgNum(x.kg, 1, 500), reps = x && Math.round(Number(x.reps));
      if (kg && reps >= 1 && reps <= 12) out.records[k] = { kg, reps };
    });
    // Sport : jours 0-6 et type.
    const sd = r.sport && Array.isArray(r.sport.days) ? r.sport.days.map(Number).filter((d, i, l) => Number.isInteger(d) && d >= 0 && d <= 6 && l.indexOf(d) === i).sort((a, b) => a - b) : [];
    out.sport = { days: sd, type: r.sport && SPORT_TYPES[r.sport.type] ? r.sport.type : 'jambes' };
    out.job = r.job === 'physique' ? 'physique' : 'non';
    out.cardio = Object.prototype.hasOwnProperty.call(CARDIO, r.cardio) ? String(r.cardio) : 'non';
    // v0.28 : jours de cardio (facultatif), activité et durée prévues.
    out.cardioDays = Array.isArray(r.cardioDays) ? r.cardioDays.map(Number).filter((d, i, l) => Number.isInteger(d) && d >= 0 && d <= 6 && l.indexOf(d) === i).sort((a, b) => a - b) : [];
    out.cardioAct = CARDIO_ACTS[r.cardioAct] ? r.cardioAct : null;
    const cm = Math.round(Number(r.cardioMin));
    out.cardioMin = cm >= 10 && cm <= 120 ? cm : 30;
    return out;
  },

  /* Partie de la signature du programme (vide si rien n'est réglé → signature inchangée). */
  basis(p, pr) {
    const parts = [];
    if (this.hasGear(p, pr)) parts.push('g:' + GEAR.filter(([k]) => pr.gear[k]).map(([k]) => k).join(',') + ':' + pr.gear.db + ':' + pr.gear.kb);
    if (pr.sport.days.length && SPORT_TYPES[pr.sport.type].legs) parts.push('s:' + pr.sport.days.join(',') + ':' + pr.sport.type);
    if (pr.job === 'physique') parts.push('j');
    return parts.join('|');
  },

  /* ---------- Matériel ---------- */
  hasGear(p, pr) {
    pr = pr || K.program.prefs(p);
    return !!pr.gear && p.equip !== 'salle_complete';
  },
  needs(ex) {
    const l = (NEED_BY_ID[ex.id] || []).slice();
    if (NEED_BY_KIND[ex.k]) l.unshift(NEED_BY_KIND[ex.k]);
    return l.filter((x, i) => l.indexOf(x) === i);
  },
  /* L'exercice est-il faisable avec le matériel précisé ? (toujours oui si rien n'est précisé) */
  gearOk(ex, p, pr) {
    pr = pr || K.program.prefs(p);
    if (!this.hasGear(p, pr)) return true;
    const g = pr.gear;
    return this.needs(ex).every((n) => (n === 'db' ? g.db > 0 : n === 'kb' ? g.kb > 0 : n === 'load' ? (g.db > 0 || g.kb > 0 || g.barbell) : n === 'wheel' ? false : !!g[n]));
  },
  /* Charge maximale pour ce type de matériel (haltères, kettlebell), ou null. */
  cap(p, k) {
    const pr = K.program.prefs(p);
    if (!this.hasGear(p, pr)) return null;
    if (k === 'halteres' && pr.gear.db) return pr.gear.db;
    if (k === 'kettlebell' && pr.gear.kb) return pr.gear.kb;
    return null;
  },

  /* ---------- Charges de départ ---------- */
  /* Charge de départ estimée pour un exercice jamais fait, ou null.
     1RM estimé (Epley) → charge pour (reps visées + 2 en réserve), −10 %, arrondie vers le bas. */
  startLoad(p, item) {
    if (item.unit === 's') return null;
    const pr = K.program.prefs(p);
    for (const key of Object.keys(LIFTS)) {
      const f = LIFTS[key].ex[item.exId];
      const r = pr.records[key];
      if (!f || !r) continue;
      const e1 = r.kg * (1 + r.reps / 30);
      const reps = Number(item.min) || 8;
      const kg = Math.floor(e1 / (1 + (reps + 2) / 30) * 0.9 * f / 2.5) * 2.5;
      return kg >= 20 ? { kg, from: LIFTS[key].label, rec: r } : null;
    }
    return null;
  },

  /* ---------- Sport ---------- */
  legSport(pr) { return pr.sport.days.length && SPORT_TYPES[pr.sport.type].legs ? pr.sport.days : []; },
  isLegDay(item) {
    const ex = K.exById[item.exId];
    return !!ex && ex.m.some((m) => LEG_MUSCLES.includes(m));
  },
  /* Date ISO → jour de la semaine (0 = lundi). */
  weekday(date) { const d = new Date(date + 'T12:00:00'); return (d.getDay() + 6) % 7; },
  /* Sport « jambes » le lendemain de cette date ? */
  sportTomorrow(p, date) {
    const days = this.legSport(K.program.prefs(p));
    return days.length ? days.includes((this.weekday(date) + 1) % 7) : false;
  },
  /* Séance allégée (veille de sport) : −1 série et 1 rép. de plus en réserve sur les exercices de jambes.
     Les séries retirées sont gardées (it.cut) pour « Séance normale ». */
  lightenForSport(s) {
    let n = 0;
    s.items.forEach((it) => {
      if (!this.isLegDay(it) || it.log.length < 2) return;
      it.cut = { set: it.log[it.log.length - 1], rir: it.rir, up: it.up };
      it.log = it.log.slice(0, -1);
      it.sets = it.log.length;
      it.rir = K.sessions.bumpRir(it.rir, 1);
      it.up = false;
      n++;
    });
    if (n) s.sportLight = true;
    return n;
  },
  undoSportLight(s) {
    s.items.forEach((it) => {
      if (!it.cut) return;
      it.log.push(Object.assign({}, it.cut.set, { done: false }));
      it.sets = it.log.length;
      it.rir = it.cut.rir;
      it.up = it.cut.up;
      delete it.cut;
    });
    s.sportLight = false;
  },

  /* ---------- Métier physique ---------- */
  deloadWeeks(p) { return K.program.prefs(p).job === 'physique' ? 5 : 6; },

  /* ---------- Cardio ---------- */
  cardioPref(p) { return K.program.prefs(p).cardio; },
  /* Fréquence cardiaque de la zone 2 (texte), ou ''. */
  zone2(p) {
    if (!K.cardio || !K.cardio.zones) return '';
    try { const z = K.cardio.zones(p).list.find((x) => x.z === 2); return z ? z.from + '–' + z.to + ' bpm' : ''; } catch (e) { return ''; }
  },
  /* v0.28 : cardio en séances dédiées ? Nombre visé par semaine (jours fixes, sinon 1 à 3). */
  dedicated(p) { const c = this.cardioPref(p); return c === '1' || c === '2' || c === '3'; },
  goal(p) {
    if (!this.dedicated(p)) return 0;
    const pr = K.program.prefs(p);
    return pr.cardioDays.length || Number(pr.cardio);
  },
  /* Activité prévue : choisie, sinon selon le matériel. */
  plannedAct(p) {
    const pr = K.program.prefs(p);
    return pr.cardioAct || (p.equip === 'salle_complete' ? 'velo' : 'marche');
  },
  isCardioDay(p, wd) { return this.dedicated(p) && K.program.prefs(p).cardioDays.includes(wd); },
  /* Jour de jambes au programme (au moins 2 exercices dont le muscle principal est aux jambes). */
  legsDay(p, wd) {
    const prog = p.program && Array.isArray(p.program.days) ? p.program : null;
    const d = prog && prog.days.find((x) => x.weekday === wd && x.exercises && x.exercises.length);
    if (!d) return false;
    return d.exercises.filter((it) => { const ex = K.exById && K.exById[it.exId]; return ex && ex.m && LEG_MUSCLES.includes(ex.m[0]); }).length >= 2;
  },
  /* Jours de cardio qui tombent la veille d'une séance de jambes. */
  beforeLegs(p, days) { return (days || []).filter((d) => this.legsDay(p, (d + 1) % 7)); },
  /* Calories nettes d'une séance de cardio (en plus du métabolisme déjà compté), arrondies à 10. */
  kcal(p, act, int, min) {
    const a = CARDIO_ACTS[act] || CARDIO_ACTS.autre, k = (CARDIO_INT[int] || CARDIO_INT.z2).i;
    const kg = Number(p && p.weight) || 75;
    return Math.round((a.met[k] - 1) * kg * (Number(min) || 0) / 60 / 10) * 10;
  },
  entryKcal(p, x) { return this.kcal(p, x.act || 'autre', x.int || 'z2', x.min); },
  /* Cardio noté un jour donné : liste et calories. */
  day(p, date) {
    const list = (p.cardioLog || []).filter((x) => x.date === date);
    return { list, kcal: list.reduce((a, x) => a + this.entryKcal(p, x), 0), min: list.reduce((a, x) => a + x.min, 0) };
  },
  label(x) { const a = CARDIO_ACTS[x.act] || CARDIO_ACTS.autre; return x.act ? a.label : 'Cardio'; },
  /* Idées de cardio selon le matériel. */
  cardioIdeas(p) {
    return p.equip === 'salle_complete' ? 'vélo, rameur ou tapis incliné' : 'marche rapide, vélo ou corde à sauter';
  },
  normalizeLog(raw) {
    return (Array.isArray(raw) ? raw : []).filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Number(x.min) >= 5 && Number(x.min) <= 300)
      .slice(-3000).map((x) => { // v0.37 : 300 avant, le plus ancien cardio finissait effacé
        const o = { date: x.date, min: Math.round(Number(x.min)) };
        // v0.28 : activité, intensité, distance (absentes avant : rien n'est inventé).
        if (CARDIO_ACTS[x.act]) o.act = x.act;
        if (CARDIO_INT[x.int]) o.int = x.int;
        const km = Number(String(x.km == null ? '' : x.km).replace(',', '.'));
        if (x.km != null && x.km !== '' && isFinite(km) && km > 0 && km <= 300) o.km = Math.round(km * 10) / 10;
        // v0.29 : nom de la séance cardio guidée.
        if (typeof x.name === 'string' && x.name.trim()) o.name = x.name.trim().slice(0, 40);
        return o;
      });
  },
  /* Séances de cardio de la semaine (lundi → dimanche) : nombre et minutes. Le cardio de fin de séance compte dans les minutes. */
  week(p, monday) {
    const end = K.tabs && K.tabs.scanstats ? K.tabs.scanstats.addDays(monday, 7) : null;
    const inW = (d) => d >= monday && (!end || d < end);
    const own = (p.cardioLog || []).filter((x) => inW(x.date));
    const fin = (p.sessions || []).filter((s) => inW(s.date) && s.cardio && s.cardio.done);
    return { count: own.length, minutes: own.reduce((a, x) => a + x.min, 0) + fin.reduce((a, s) => a + s.cardio.min, 0) };
  },
  /* logCardio(p, 30) (ancien appel) ou logCardio(p, { min, act, int, km }, date). */
  logCardio(p, e, date) {
    const x = typeof e === 'object' && e ? Object.assign({}, e) : { min: e };
    x.date = date || x.date || K.ui.today();
    p.cardioLog = this.normalizeLog((p.cardioLog || []).concat(x));
  },
  removeCardio(p, idx) {
    p.cardioLog = (p.cardioLog || []).filter((_, i) => i !== idx);
  }
};
})();
