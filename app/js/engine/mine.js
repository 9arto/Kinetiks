/* ============================================================================
   Kinetiks — MES SÉANCES (v0.27)
   Séances créées par la personne, en plus de son programme : de zéro, ou à partir
   d'une séance faite. Elles se lancent n'importe quel jour, à la place de la séance
   du jour ou en plus, et comptent comme de vraies séances (historique, records,
   charges proposées). Le programme n'est jamais modifié.
   Données : p.mine = [{ id, name, items: [{ exId, role, unit, sets, min, max, rest, rir }], at }]
   ============================================================================ */
window.K = window.K || {};

K.mine = {
  MAX: 30,          // séances enregistrées au plus
  MAX_ITEMS: 20,    // exercices par séance au plus
  COMPOUND: ['squat', 'lunge', 'hinge', 'h_push', 'v_push', 'h_pull', 'v_pull'],

  _num(v, a, b, d) { const n = Number(v); return v != null && v !== '' && isFinite(n) ? Math.round(Math.min(b, Math.max(a, n))) : d; }, // borné
  normItem(it) {
    if (!it || typeof it.exId !== 'string' || !/^[\w-]{1,80}$/.test(it.exId)) return null;
    const unit = it.unit === 's' ? 's' : 'reps';
    const min = this._num(it.min, 1, 600, unit === 's' ? 30 : 8);
    return {
      exId: it.exId,
      role: ['M', 'S', 'A', 'power'].includes(it.role) ? it.role : 'A',
      unit,
      sets: this._num(it.sets, 1, 10, 3),
      min,
      max: Math.max(min, this._num(it.max, 1, 600, min)),
      rest: this._num(it.rest, 0, 600, 90),
      rir: typeof it.rir === 'string' ? it.rir.slice(0, 10) : '1-2'
    };
  },
  normalize(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter((t) => t && typeof t.id === 'string' && /^[\w-]{1,20}$/.test(t.id) && !seen.has(t.id) && seen.add(t.id))
      .slice(0, this.MAX)
      .map((t) => ({
        id: t.id,
        name: String(t.name || '').trim().slice(0, 40) || 'Ma séance',
        items: (Array.isArray(t.items) ? t.items : []).map((it) => this.normItem(it)).filter(Boolean).slice(0, this.MAX_ITEMS),
        at: typeof t.at === 'string' ? t.at.slice(0, 30) : ''
      }));
  },
  list(p) { if (!Array.isArray(p.mine)) p.mine = []; return p.mine; },
  get(p, id) { return this.list(p).find((t) => t.id === id) || null; },
  newId() { return 'm' + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 5); },

  /* Rôle d'un exercice ajouté : le 1er gros mouvement = principal, les autres gros = secondaires,
     le reste = accessoire. Sert aux réglages par défaut (séries, répétitions, repos, réserve). */
  roleFor(ex, items) {
    if (!ex) return 'A';
    if (ex.p === 'power') return 'power';
    if (this.COMPOUND.includes(ex.p) && !ex.lim) return items.some((it) => it.role === 'M') ? 'S' : 'M';
    return 'A';
  },
  /* Exercice prêt à ajouter, réglé comme dans un programme pour ce profil (âge et niveau compris). */
  itemFor(p, exId, items) {
    const ex = K.exById[exId];
    if (!ex) return null;
    const role = this.roleFor(ex, items || []);
    const sc = K.program.scheme(p, role === 'power' ? 'A' : role, ex);
    return this.normItem(Object.assign({ exId, role }, sc));
  },

  save(p, tpl) {
    const t = this.normalize([Object.assign({}, tpl, { id: tpl.id || this.newId(), at: new Date().toISOString() })])[0];
    if (!t || !t.items.length) return null;
    const l = this.list(p), i = l.findIndex((x) => x.id === t.id);
    if (i >= 0) l[i] = t;
    else { if (l.length >= this.MAX) return null; l.push(t); }
    return t;
  },
  remove(p, id) { const l = this.list(p), n = l.length; p.mine = l.filter((t) => t.id !== id); return p.mine.length < n; },
  duplicate(p, id) {
    const t = this.get(p, id);
    if (!t) return null;
    return this.save(p, { name: (t.name + ' (copie)').slice(0, 40), items: JSON.parse(JSON.stringify(t.items)) });
  },

  /* Séance faite → modèle : exercices faits, avec le nombre de séries réellement validées. */
  fromSession(s) {
    const items = (s.items || []).map((it) => {
      const done = (it.log || []).filter((l) => l.done).length;
      return done ? this.normItem(Object.assign({}, it, { sets: done })) : null;
    }).filter(Boolean);
    return { name: String(s.dayName || 'Ma séance').slice(0, 40), items };
  },

  /* « Jour » au format du programme, pour K.sessions.start. replaceId : séance du jour remplacée. */
  dayOf(t, replaceId) {
    return { id: replaceId || ('my_' + t.id).slice(0, 20), name: t.name, exercises: t.items.map((it) => Object.assign({}, it)) };
  },

  /* Exercices déconseillés pour ce profil (douleurs, exercices évités, sauts à 60 ans et plus) :
     gardés s'ils ont été choisis, mais signalés. */
  warnings(p, t) {
    const no = K.program.blocked(p);
    return t.items.filter((it) => no.has(it.exId)).map((it) => (K.exById[it.exId] || {}).n || it.exId);
  },
  /* Muscles travaillés (principaux). */
  muscles(items) {
    const m = new Set();
    items.forEach((it) => ((K.exById[it.exId] || {}).m || []).forEach((x) => m.add(x)));
    return m;
  },
  /* Séance du jour remplacée : muscles principaux prévus qui ne seront pas travaillés. */
  missing(t, day) {
    if (!day) return [];
    const has = this.muscles(t.items);
    const want = this.muscles(day.exercises.filter((it) => it.role === 'M' || it.role === 'S'));
    return [...want].filter((m) => !has.has(m)).map((m) => K.MUSCLES[m] || m);
  },
  /* Durée estimée (min), même calcul que les séances du programme. */
  minutes(t) {
    try { return K.program.duration({ exercises: t.items }, true); } catch (e) { return 0; }
  }
};
