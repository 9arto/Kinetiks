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
      geminiKey: typeof raw.geminiKey === 'string' ? raw.geminiKey.trim().slice(0, 200) : '',
      isDemo: !!raw.isDemo,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      weightLog,
      // Réservés aux étapes suivantes (programme, séances) : conservés tels quels.
      program: raw.program && typeof raw.program === 'object' ? raw.program : null,
      sessions: Array.isArray(raw.sessions) ? raw.sessions : []
    };
    this._sortLog(p);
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
