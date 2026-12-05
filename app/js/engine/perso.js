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
   - cardio  : 'non' · 'fin' (10 min en fin de séance) · '1' / '2' séances par
               semaine, notées simplement (durée + fait) dans p.cardioLog.
               Jamais compté dans les records ni le volume.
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
    'leg_curl_haltere', 'pullover_h', 'barre_front', 'barre_front_h', 'bulgare_h'],
  rack: ['squat_barre', 'front_squat', 'dc_barre', 'dc_incline_barre', 'dc_decline_barre', 'dc_serre', 'dm_barre', 'push_press', 'good_morning', 'rack_pull'],
  pullup: ['tractions', 'chin_up', 'tractions_neg', 'tractions_neutres', 'tractions_lestees', 'chin_up_lestees', 'tractions_commando',
    'tractions_scapulaires', 'releve_jambes', 'releve_genoux'],
  dips: ['dips', 'dips_lestes'],
  load: ['pompes_lestees', 'dips_lestes', 'tractions_lestees', 'chin_up_lestees'], // un lest : haltère, kettlebell ou disque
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
const CARDIO = { non: 'Non', fin: '10 min en fin de séance', 1: '1 séance par semaine', 2: '2 séances par semaine' };
const LEG_MUSCLES = ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'];

const kgNum = (v, min, max) => {
  const n = K.profiles && K.profiles._num ? K.profiles._num(v) : Number(String(v).replace(',', '.'));
  return isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
};

K.perso = {
  GEAR, DB_STEPS, KB_STEPS, LIFTS, SPORT_TYPES, CARDIO, NEED_EXTRA,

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
  /* Idées de cardio selon le matériel. */
  cardioIdeas(p) {
    return p.equip === 'salle_complete' ? 'vélo, rameur ou tapis incliné' : 'marche rapide, vélo ou corde à sauter';
  },
  normalizeLog(raw) {
    return (Array.isArray(raw) ? raw : []).filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Number(x.min) >= 5 && Number(x.min) <= 300)
      .slice(-300).map((x) => ({ date: x.date, min: Math.round(Number(x.min)) }));
  },
  /* Séances de cardio de la semaine (lundi → dimanche) : nombre et minutes. Le cardio de fin de séance compte dans les minutes. */
  week(p, monday) {
    const end = K.tabs && K.tabs.scanstats ? K.tabs.scanstats.addDays(monday, 7) : null;
    const inW = (d) => d >= monday && (!end || d < end);
    const own = (p.cardioLog || []).filter((x) => inW(x.date));
    const fin = (p.sessions || []).filter((s) => inW(s.date) && s.cardio && s.cardio.done);
    return { count: own.length, minutes: own.reduce((a, x) => a + x.min, 0) + fin.reduce((a, s) => a + s.cardio.min, 0) };
  },
  logCardio(p, min, date) {
    p.cardioLog = this.normalizeLog((p.cardioLog || []).concat({ date: date || K.ui.today(), min }));
  },
  removeCardio(p, idx) {
    p.cardioLog = (p.cardioLog || []).filter((_, i) => i !== idx);
  }
};
})();
