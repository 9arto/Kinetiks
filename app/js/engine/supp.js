/* ============================================================================
   Kinetiks — COMPLÉMENTS ET EAU (v0.16.0, logique sans affichage)
   - Whey, caséine, gainer : notés comme un aliment dans le journal du jour
     (K.food.add) → comptent dans les calories et les protéines.
   - Créatine : 0 kcal ; on suit la régularité (efficace seulement prise chaque
     jour) et on prévient que le poids monte de 1 à 2 kg d'eau le 1er mois.
     Pas de bonus d'eau : pas démontré (ISSN 2017 : ni déshydratation ni crampes).
   - Caféine / pré-workout : total en mg ; alerte au-delà de 400 mg (EFSA) ou
     après 16 h (sommeil).
   - Vitamine D, oméga-3, magnésium, électrolytes : simple « pris ».
   - Eau : ml bus par jour, objectif = repère existant (K.nutrition.targets().water).
   Données : p.supp = { on: [ids], cfg: { id: { dose, kcal, prot, carb, fat, mg } },
     log: { 'AAAA-MM-JJ': { id: ['HH:MM', …] } }, water: { 'AAAA-MM-JJ': ml } }, 60 jours.
   ============================================================================ */
window.K = window.K || {};

K.supp = {
  KEEP_DAYS: 60,
  /* kind : food = compte dans le journal (macros pour une dose), daily = 1 par jour, caf = caféine (mg), take = simple prise. */
  CATALOG: {
    whey: { name: 'Whey', kind: 'food', dose: 30, kcal: 120, prot: 24, carb: 2.5, fat: 1.8, hint: 'Valeurs d\'une dose de 30 g : adapte à ton étiquette.' },
    caseine: { name: 'Caséine', kind: 'food', dose: 30, kcal: 110, prot: 24, carb: 1.8, fat: 0.6, hint: 'Protéine lente, souvent prise le soir.' },
    gainer: { name: 'Gainer', kind: 'food', dose: 100, kcal: 380, prot: 20, carb: 70, fat: 3, hint: 'Très calorique : surtout pour prendre du poids.' },
    creatine: { name: 'Créatine', kind: 'daily', dose: 5, hint: '3 à 5 g chaque jour, même au repos. 0 calorie.' },
    cafeine: { name: 'Caféine / pré-workout', short: 'Caféine', kind: 'caf', mg: 200, hint: 'Un café ≈ 80 mg, un pré-workout ≈ 150 à 300 mg.' },
    vitd: { name: 'Vitamine D', kind: 'take' },
    omega3: { name: 'Oméga-3', kind: 'take' },
    magnesium: { name: 'Magnésium', kind: 'take' },
    electrolytes: { name: 'Électrolytes', kind: 'take', hint: 'Utile surtout si tu transpires beaucoup.' }
  },
  ORDER: ['whey', 'caseine', 'gainer', 'creatine', 'cafeine', 'vitd', 'omega3', 'magnesium', 'electrolytes'],
  CAF_MAX: 400,
  CAF_LATE: 16,

  /* ---------- Données ---------- */
  normalize(raw) {
    const out = { on: [], cfg: {}, log: {}, water: {} };
    if (!raw || typeof raw !== 'object') return out;
    const num = (v, max) => { const n = Number(v); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null; };
    const day = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
    out.on = (Array.isArray(raw.on) ? raw.on : []).filter((id, i, a) => this.CATALOG[id] && a.indexOf(id) === i);
    Object.keys(raw.cfg || {}).filter((id) => this.CATALOG[id]).forEach((id) => {
      const c = raw.cfg[id] || {}, o = {};
      [['dose', 1000], ['kcal', 2000], ['prot', 200], ['carb', 300], ['fat', 200], ['mg', 1000]].forEach(([k, max]) => { const v = num(c[k], max); if (v != null) o[k] = v; });
      if (Object.keys(o).length) out.cfg[id] = o;
    });
    Object.keys(raw.log || {}).filter(day).forEach((d) => {
      const l = {};
      Object.keys(raw.log[d] || {}).filter((id) => this.CATALOG[id] && Array.isArray(raw.log[d][id])).forEach((id) => {
        const t = raw.log[d][id].filter((x) => typeof x === 'string' && /^\d{2}:\d{2}$/.test(x)).slice(0, 12);
        if (t.length) l[id] = t;
      });
      if (Object.keys(l).length) out.log[d] = l;
    });
    Object.keys(raw.water || {}).filter(day).forEach((d) => { const v = num(raw.water[d], 10000); if (v) out.water[d] = Math.round(v); });
    return out;
  },
  data(p) { if (!p.supp) p.supp = this.normalize(null); return p.supp; },
  /* Réglages d'un complément : valeurs de base + celles de la personne. */
  cfg(p, id) { return Object.assign({}, this.CATALOG[id], this.data(p).cfg[id] || {}); },
  active(p) { const on = this.data(p).on; return this.ORDER.filter((id) => on.includes(id)); },
  setActive(p, ids) { this.data(p).on = this.ORDER.filter((id) => ids.includes(id)); },
  setCfg(p, id, vals) {
    const s = this.data(p);
    const merged = this.normalize({ cfg: { [id]: Object.assign({}, s.cfg[id] || {}, vals) } }).cfg[id];
    if (merged) s.cfg[id] = merged; else delete s.cfg[id];
  },
  prune(p) {
    const s = this.data(p);
    const min = K.nutrition.addDays(K.ui.today(), -this.KEEP_DAYS);
    ['log', 'water'].forEach((k) => Object.keys(s[k]).forEach((d) => { if (d < min) delete s[k][d]; }));
  },
  _now() { const t = new Date(); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); },

  /* ---------- Prises ---------- */
  times(p, id, date) { const l = this.data(p).log[date] || {}; return l[id] || []; },
  count(p, id, date) { return this.times(p, id, date).length; },
  /* Note une prise. Les compléments « food » partent aussi dans le journal alimentaire. Renvoie l'entrée du journal s'il y en a une. */
  take(p, id, date, time) {
    const c = this.cfg(p, id);
    if (!c.name) return null;
    const s = this.data(p);
    const l = (s.log[date] = s.log[date] || {});
    if (c.kind === 'daily' && (l[id] || []).length) return null; // une fois par jour
    (l[id] = l[id] || []).push(time || this._now());
    let entry = null;
    if (c.kind === 'food' && K.food && c.dose > 0) {
      const per = { kcal: c.kcal / c.dose * 100, prot: c.prot / c.dose * 100, carb: c.carb / c.dose * 100, fat: c.fat / c.dose * 100, fib: null, sug: null, salt: null };
      entry = K.food.add(p, { name: c.name, per }, c.dose, date);
    }
    this.prune(p);
    return entry;
  },
  /* Retire la dernière prise du jour (pour les « food », retire aussi la dernière entrée du journal à ce nom). */
  untake(p, id, date) {
    const s = this.data(p);
    const l = s.log[date];
    if (!l || !l[id] || !l[id].length) return false;
    l[id].pop();
    if (!l[id].length) delete l[id];
    if (!Object.keys(l).length) delete s.log[date];
    const c = this.cfg(p, id);
    if (c.kind === 'food' && K.food) {
      const list = K.food.data(p).days[date] || [];
      for (let i = list.length - 1; i >= 0; i--) if (list[i].name === c.name) { list.splice(i, 1); break; }
      if (!list.length) delete K.food.data(p).days[date];
    }
    return true;
  },

  /* ---------- Eau ---------- */
  water(p, date) { return this.data(p).water[date] || 0; },
  addWater(p, ml, date) {
    const s = this.data(p);
    const v = Math.max(0, Math.min(10000, (s.water[date] || 0) + ml));
    if (v) s.water[date] = v; else delete s.water[date];
    this.prune(p);
    return v;
  },
  waterTarget(p, date) {
    try { return Math.round(K.nutrition.targets(p, date).water * 1000); } catch (e) { return 2000; }
  },

  /* ---------- Repères ---------- */
  caffeine(p, date) { return this.count(p, 'cafeine', date) * (this.cfg(p, 'cafeine').mg || 0); },
  /* Jours avec créatine sur les 7 derniers (aujourd'hui compris). */
  creatineWeek(p, date) {
    let n = 0;
    for (let i = 0; i < 7; i++) if (this.count(p, 'creatine', K.nutrition.addDays(date, -i))) n++;
    return n;
  },
  /* 1er jour de la série de créatine en cours (trous de 7 jours max), ou null. */
  creatineStart(p, date) {
    const log = this.data(p).log;
    const days = Object.keys(log).filter((d) => d <= date && log[d].creatine).sort();
    if (!days.length || days[days.length - 1] < K.nutrition.addDays(date, -7)) return null;
    let start = days[days.length - 1];
    for (let i = days.length - 2; i >= 0; i--) { if (days[i] >= K.nutrition.addDays(start, -7)) start = days[i]; else break; }
    return start;
  },
  /* Conseils courts (texte simple), dans l'ordre d'importance. */
  tips(p, date) {
    const out = [];
    const on = this.active(p);
    if (on.includes('cafeine') || this.count(p, 'cafeine', date)) {
      const mg = this.caffeine(p, date);
      const late = this.times(p, 'cafeine', date).some((t) => Number(t.slice(0, 2)) >= this.CAF_LATE);
      if (mg > this.CAF_MAX) out.push({ type: 'warn', text: 'Caféine : ' + mg + ' mg aujourd\'hui, au-dessus du repère de ' + this.CAF_MAX + ' mg par jour.' });
      else if (late) out.push({ type: 'warn', text: 'Caféine prise après ' + this.CAF_LATE + ' h : elle peut raccourcir ta nuit, même si tu t\'endors bien.' });
    }
    const start = on.includes('creatine') ? this.creatineStart(p, date) : null;
    if (start && start > K.nutrition.addDays(date, -28)) out.push({ type: 'info', text: 'Créatine depuis le ' + K.ui.fmtDate(start).slice(0, 5) + ' : le poids peut monter de 1 à 2 kg le 1er mois. C\'est de l\'eau dans les muscles, pas du gras.' });
    if (start && start <= K.nutrition.addDays(date, -6)) { // série d'au moins 7 jours
      const n = this.creatineWeek(p, date);
      if (n && n < 5) out.push({ type: 'info', text: 'Créatine prise ' + n + ' jour' + (n > 1 ? 's' : '') + ' sur 7 : elle agit en s\'accumulant, prends-la aussi les jours de repos.' });
    }
    return out;
  }
};
