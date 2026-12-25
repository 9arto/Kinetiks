/* ============================================================================
   Kinetiks — PROFILS (création, validation, changement, suivi du poids)
   ============================================================================ */
window.K = window.K || {};

K.OPTIONS = {
  sex: { M: 'Homme', F: 'Femme' },
  level: {
    debutant: 'Débutant (0-1 an)',
    intermediaire: 'Intermédiaire (1-3 ans)',
    avance: 'Avancé / Pro (3+ ans)'
  },
  freq: { 2: '2 jours / sem', 3: '3 jours / sem', 4: '4 jours / sem', 5: '5 jours / sem', 6: '6 jours / sem' },
  style: {
    hypertrophie: 'Hypertrophie Esthétique (Volume & Galbe)',
    powerbuilding: 'Powerbuilding (Force + Hypertrophie)',
    force: 'Force Pure (5x5 & Charges lourdes)',
    heavyduty: 'Heavy-Duty / HIT (Haute intensité, volume bas)',
    perte_gras: 'Perte de gras & Densité métabolique',
    calisthenie: 'Calisthénie & Poids du corps',
    athletique: 'Athlétique & Explosivité',
    longevite: 'Santé, Posture & Longévité articulaire'
  },
  equip: {
    salle_complete: 'Salle complète (Machines / Poulies / Libres)',
    halteres_banc: 'Haltères, Barre & Banc',
    poids_corps: 'Poids du corps / Parc / Élastiques'
  }
};

/* Valeurs acceptées : [minimum, maximum] */
/* Mensurations suivies (cm). */
K.MEASURES = { waist: 'Tour de taille', hips: 'Hanches', chest: 'Poitrine', arm: 'Bras (contracté)', thigh: 'Cuisse', calf: 'Mollet', neck: 'Cou' };
K.MEASURES_KEYS = Object.keys(K.MEASURES);

K.LIMITS = { age: [14, 90], height: [130, 230], weight: [35, 250], bf: [3, 60] };

K.profiles = {
  newId() {
    return 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  },

  _num(v) {
    if (typeof v === 'number') return v;
    const s = String(v == null ? '' : v).trim().replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; // refuse « 76kg », « abc », vide…
  },

  _pick(map, v, fallback) {
    return Object.prototype.hasOwnProperty.call(map, v) ? v : fallback;
  },

  /* Remet un profil en forme (utilisé au chargement et à l'import).
     Les valeurs hors limites sont ramenées dans les limites. */
  normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const clamp = (v, key, fb) => {
      const n = this._num(v);
      if (!isFinite(n)) return fb;
      return Math.min(K.LIMITS[key][1], Math.max(K.LIMITS[key][0], n));
    };
    const id = typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : this.newId();
    const weightLog = Array.isArray(raw.weightLog) ? raw.weightLog
      .filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && isFinite(this._num(e.kg)))
      .map((e) => ({ date: e.date, kg: clamp(e.kg, 'weight', 80) })) : [];
    const p = {
      id,
      name: String(raw.name || 'Athlète').trim().slice(0, 30) || 'Athlète',
      sex: this._pick(K.OPTIONS.sex, raw.sex, 'M'),
      age: Math.round(clamp(raw.age, 'age', 28)),
      height: Math.round(clamp(raw.height, 'height', 175)),
      weight: clamp(raw.weight, 'weight', 75),
      bf: isFinite(this._num(raw.bf)) ? clamp(raw.bf, 'bf', null) : null,
      level: this._pick(K.OPTIONS.level, raw.level, 'intermediaire'),
      freq: Number(this._pick(K.OPTIONS.freq, String(raw.freq), '4')),
      style: this._pick(K.OPTIONS.style, raw.style, 'hypertrophie'),
      equip: this._pick(K.OPTIONS.equip, raw.equip, 'salle_complete'),
      // v0.18.1 : coach IA retiré → clé effacée (le reste des données est gardé).
      geminiKey: K.FEATURES && !K.FEATURES.coachIA ? '' : typeof raw.geminiKey === 'string' ? raw.geminiKey.trim().slice(0, 200) : '',
      isDemo: !!raw.isDemo,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      weightLog,
      program: raw.program && typeof raw.program === 'object' ? raw.program : null,
      dayNames: raw.dayNames && typeof raw.dayNames === 'object' ? Object.fromEntries(Object.entries(raw.dayNames)
        .filter(([k, v]) => /^[\w-]{1,20}$/.test(k) && typeof v === 'string' && v.trim()).slice(0, 20).map(([k, v]) => [k, v.trim().slice(0, 30)])) : {},
      // Séances terminées (vérifiées une par une) et séance en cours éventuelle.
      sessions: Array.isArray(raw.sessions)
        ? raw.sessions.map((s) => K.sessions.normalize(s, false)).filter(Boolean)
          .sort((a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt))
        : [],
      activeSession: raw.activeSession ? K.sessions.normalize(raw.activeSession, true) : null,
      // Mensurations (cm) et semaine allégée.
      measures: Array.isArray(raw.measures) ? raw.measures
        .filter((m) => m && /^\d{4}-\d{2}-\d{2}$/.test(m.date))
        .map((m) => {
          const o = { date: m.date };
          K.MEASURES_KEYS.forEach((k) => { const n = this._num(m[k]); if (isFinite(n) && n >= 10 && n <= 250) o[k] = Math.round(n * 10) / 10; });
          return o;
        }).sort((a, b) => a.date.localeCompare(b.date)) : [],
      deload: raw.deload && typeof raw.deload.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.deload.week) ? { week: raw.deload.week, at: String(raw.deload.at || '') } : null,
      lastDeloadWeek: /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDeloadWeek || '') ? raw.lastDeloadWeek : null,
      deloadDismissedWeek: /^\d{4}-\d{2}-\d{2}$/.test(raw.deloadDismissedWeek || '') ? raw.deloadDismissedWeek : null,
      // Préférences d'entraînement (temps, douleurs, exercices aimés/évités), cycle, bilan vu.
      prefs: K.program ? K.program.normalizePrefs(raw.prefs) : (raw.prefs || {}),
      cycle: K.cycle ? K.cycle.normalize(raw.cycle) : null,
      cycleDismissedWeek: /^\d{4}-\d{2}-\d{2}$/.test(raw.cycleDismissedWeek || '') ? raw.cycleDismissedWeek : null,
      reviewSeen: /^\d{4}-\d{2}-\d{2}$/.test(raw.reviewSeen || '') ? raw.reviewSeen : null,
      // Récupération (recovery.js) : mobilité faite, conseil sommeil vu, objectif de pas.
      mobilityLog: Array.isArray(raw.mobilityLog) ? raw.mobilityLog.filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && typeof x.key === 'string').slice(-3000).map((x) => ({ date: x.date, key: x.key.slice(0, 20) })) : [],
      sleepTipSeen: /^\d{4}-\d{2}-\d{2}$/.test(raw.sleepTipSeen || '') ? raw.sleepTipSeen : null,
      // v0.27 : séances créées par la personne (engine/mine.js).
      mine: K.mine ? K.mine.normalize(raw.mine) : (Array.isArray(raw.mine) ? raw.mine : []),
      // v0.26 : onglets masqués (rien n'est effacé ; absent = affiché).
      show: { nutrition: !(raw.show && raw.show.nutrition === false), club: !(raw.show && raw.show.club === false), dayHealth: !!(raw.show && raw.show.dayHealth === true), nutriTips: !!(raw.show && raw.show.nutriTips === true) },
      tipsRead: raw.tipsRead && Array.isArray(raw.tipsRead.list) ? { list: raw.tipsRead.list.filter((x) => typeof x === 'string').slice(-60).map((x) => x.slice(0, 300)) } : null, // v0.34.1 : conseils de Nutrition déjà lus
      suppFold: raw.suppFold === true, // v0.33 : compléments repliés (l'eau reste visible)
      ringView: raw.ringView === 'classic' ? 'classic' : null, // v0.18.8 : chiffres du jour en vue classique (null = détaillée)
      stepGoal: [6000, 7000, 8000, 10000, 12000].includes(Number(raw.stepGoal)) ? Number(raw.stepGoal) : null,
      // Retouches temporaires du programme (engine/tweaks.js) : envie de la semaine, séances retouchées.
      // v0.18.2 : séances déplacées cette semaine ({ monday, set: { idDuJour: 0-6 } }).
      weekMove: raw.weekMove && /^\d{4}-\d{2}-\d{2}$/.test(raw.weekMove.monday || '') && raw.weekMove.set && typeof raw.weekMove.set === 'object'
        ? { monday: raw.weekMove.monday, set: Object.fromEntries(Object.entries(raw.weekMove.set).filter(([k, v]) => /^[\w-]{1,40}$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 6).slice(0, 7)) } : null,
      weekWish: raw.weekWish && typeof raw.weekWish.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.weekWish.monday || '') ? { key: raw.weekWish.key.slice(0, 20), monday: raw.weekWish.monday } : null,
      dayEdits: raw.dayEdits && typeof raw.dayEdits === 'object' && !Array.isArray(raw.dayEdits) ? Object.fromEntries(Object.entries(raw.dayEdits).slice(0, 12).filter(([k, e]) => /^[\w-]{1,40}$/.test(k) && e && Array.isArray(e.exercises) && /^\d{4}-\d{2}-\d{2}$/.test(e.monday || '')).map(([k, e]) => [k, Object.assign({ monday: e.monday, wish: String(e.wish || '').slice(0, 20), scope: e.scope === 'week' ? 'week' : 'once', source: ['coach', 'ami'].includes(e.source) ? e.source : 'user', exercises: e.exercises.slice(0, 14).filter((x) => x && typeof x.exId === 'string') }, typeof e.name === 'string' && e.name ? { name: e.name.slice(0, 80), with: String(e.with || '').slice(0, 40) } : {})])) : {},
      // Ce que l'appli apprend des séances (engine/learn.js) : propositions refusées, remplacements, rythme.
      learn: K.learn ? K.learn.normalize(raw.learn) : (raw.learn || null),
      // v0.21 : invitations à une séance ensemble (réponses, séances d'amis à faire).
      together: K.together ? K.together.normalize(raw.together) : (Array.isArray(raw.together) ? raw.together : []),
      // v0.22 : médailles déjà montrées (null = pas encore initialisé : les médailles méritées seront données d'un coup).
      medals: K.medals ? K.medals.normalize(raw.medals) : (raw.medals || null),
      cardioLog: K.perso ? K.perso.normalizeLog(raw.cardioLog) : (Array.isArray(raw.cardioLog) ? raw.cardioLog : []),
      // v0.29 : séances cardio perso et dernier conseil cardio montré (engine/cardioplan.js).
      myEx: K.myEx ? K.myEx.normalize(raw.myEx) : (Array.isArray(raw.myEx) ? raw.myEx : []),
      cardioMine: K.cardioPlan ? K.cardioPlan.normalizeMine(raw.cardioMine) : (Array.isArray(raw.cardioMine) ? raw.cardioMine : []),
      cardioSugg: typeof raw.cardioSugg === 'string' ? raw.cardioSugg.slice(0, 160) : null,
      // Compléments et eau (engine/supp.js).
      supp: K.supp ? K.supp.normalize(raw.supp) : (raw.supp || null),
      // Objectifs chiffrés (engine/goals.js).
      goals: K.goals ? K.goals.normalize(raw.goals) : (Array.isArray(raw.goals) ? raw.goals : []),
      monthSeen: /^\d{4}-\d{2}$/.test(raw.monthSeen || '') ? raw.monthSeen : null,
      // v0.18.5 : guide « Complète ton profil » (étapes faites ou passées, masqué jusqu'au…).
      tips: K.tips ? K.tips.normalize(raw.tips) : (raw.tips && typeof raw.tips === 'object' ? raw.tips : null),
      setup: K.setup ? K.setup.normalize(raw.setup) : (raw.setup && typeof raw.setup === 'object' ? raw.setup : null),
      // Journal alimentaire (food.js).
      food: K.food ? K.food.normalize(raw.food) : (raw.food || { days: {}, recent: [] }),
      // Objectifs nutrition (engine/nutrition.js) et données de l'appli Santé (health.js).
      nutri: K.nutrition ? K.nutrition.normalize(raw.nutri) : (raw.nutri || {}),
      health: K.health ? K.health.normalize(raw.health) : (raw.health || null),
      // Historique des échanges avec le coach IA (les derniers seulement).
      coachLog: Array.isArray(raw.coachLog) ? raw.coachLog
        .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string')
        .slice(-30).map((m) => Object.assign({ role: m.role, text: m.text.slice(0, 8000), at: typeof m.at === 'string' ? m.at : '' },
          // Proposition du coach (revérifiée avant d'être appliquée) et son état.
          m.prop && typeof m.prop === 'object' ? { prop: m.prop, propState: ['pending', 'applied', 'refused', 'undone'].includes(m.propState) ? m.propState : 'pending' } : {})) : []
    };
    this._sortLog(p);
    if (K.program && K.program.migrateNames) K.program.migrateNames(p); // noms de séance v0.13.7
    return p;
  },

  /* Vérifie un formulaire de profil. Renvoie { ok, errors, values }. */
  validate(f) {
    const errors = [];
    const values = {};
    values.name = String(f.name || '').trim().slice(0, 30);
    if (!values.name) errors.push({ field: 'name', msg: 'Indique un prénom ou un pseudo.' });

    const checks = [['age', 'Âge', 'ans'], ['height', 'Taille', 'cm'], ['weight', 'Poids', 'kg']];
    checks.forEach(([key, label, unit]) => {
      const n = this._num(f[key]);
      const [min, max] = K.LIMITS[key];
      if (!isFinite(n) || n < min || n > max) errors.push({ field: key, msg: label + ' : entre ' + min + ' et ' + max + ' ' + unit + '.' });
      else values[key] = key === 'weight' ? Math.round(n * 10) / 10 : Math.round(n);
    });

    if (f.bf === '' || f.bf == null) values.bf = null;
    else {
      const n = this._num(f.bf);
      if (!isFinite(n) || n < K.LIMITS.bf[0] || n > K.LIMITS.bf[1]) errors.push({ field: 'bf', msg: '% de gras : entre 3 et 60, ou laisse vide.' });
      else values.bf = Math.round(n * 2) / 2;
    }

    values.sex = this._pick(K.OPTIONS.sex, f.sex, 'M');
    values.level = this._pick(K.OPTIONS.level, f.level, 'intermediaire');
    values.freq = Number(this._pick(K.OPTIONS.freq, String(f.freq), '4'));
    values.style = this._pick(K.OPTIONS.style, f.style, 'hypertrophie');
    values.equip = this._pick(K.OPTIONS.equip, f.equip, 'salle_complete');
    return { ok: errors.length === 0, errors, values };
  },

  list() {
    return Object.values(K.db.data.profiles).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
  active() {
    return K.db.data.profiles[K.db.data.activeProfileId] || null;
  },
  setActive(id) {
    if (!K.db.data.profiles[id]) return false;
    K.db.data.activeProfileId = id;
    K.db.save();
    return true;
  },

  create(values, opts) {
    const p = this.normalize(Object.assign({}, values, {
      id: this.newId(),
      isDemo: !!(opts && opts.isDemo),
      createdAt: new Date().toISOString(),
      weightLog: (opts && opts.weightLog) || [{ date: K.ui.today(), kg: values.weight }]
    }));
    K.db.data.profiles[p.id] = p;
    K.db.data.activeProfileId = p.id;
    K.db.save();
    return p;
  },

  update(id, patch) {
    const p = K.db.data.profiles[id];
    if (!p) return null;
    const weightChanged = patch.weight != null && Math.abs(patch.weight - p.weight) >= 0.05;
    Object.assign(p, patch);
    if (weightChanged) this.logWeight(id, patch.weight, K.ui.today(), true);
    K.db.save();
    return p;
  },

  remove(id) {
    delete K.db.data.profiles[id];
    if (K.db.data.activeProfileId === id) {
      const rest = this.list();
      K.db.data.activeProfileId = rest.length ? rest[0].id : null;
    }
    K.db.save();
  },

  /* Une pesée par jour : une nouvelle pesée le même jour remplace l'ancienne. */
  logWeight(id, kg, date, skipSave) {
    const p = K.db.data.profiles[id];
    if (!p) return;
    p.weightLog = p.weightLog.filter((e) => e.date !== date);
    p.weightLog.push({ date, kg: Math.round(kg * 10) / 10 });
    this._sortLog(p);
    if (!skipSave) K.db.save();
  },
  removeWeight(id, date) {
    const p = K.db.data.profiles[id];
    if (!p) return;
    p.weightLog = p.weightLog.filter((e) => e.date !== date);
    this._sortLog(p);
    K.db.save();
  },
  /* Trie les pesées et aligne le poids du profil sur la plus récente. */
  _sortLog(p) {
    p.weightLog.sort((a, b) => a.date.localeCompare(b.date));
    if (p.weightLog.length) p.weight = p.weightLog[p.weightLog.length - 1].kg;
  },

  /* Repères simples. Métabolisme de base : formule de Mifflin-St Jeor (1990). */
  metrics(p) {
    const h = p.height / 100;
    const bmi = p.weight / (h * h);
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'F' ? -161 : 5);
    return { bmi: Math.round(bmi * 10) / 10, bmr: Math.round(bmr) };
  }
};

/* v0.26 : onglet affiché pour ce profil ? (Nutrition, Club). Absent = oui. */
K.shown = (p, k) => (k === 'dayHealth' || k === 'nutriTips') ? !!(p && p.show && p.show[k] === true) : !(p && p.show && p.show[k] === false);
