/* ============================================================================
   Kinetiks — RETOUCHES TEMPORAIRES DU PROGRAMME
   Le programme (p.program) reste le plan de fond. Par-dessus :
   - « Envie de la semaine » (p.weekWish) : focus bras, semaine légère, pas ma
     salle… Valable jusqu'au dimanche, puis tout revient au normal tout seul.
   - Retouches d'une séance (p.dayEdits) : « cette séance seulement » (effacée
     dès que la séance est faite) ou « cette semaine » (propositions du coach).
   K.tweaks.effective(p) donne le programme réellement suivi cette semaine.
   Rien ici ne modifie p.program.
   ============================================================================ */
window.K = window.K || {};

K.tweaks = {
  /* [clé, titre, explication]. kind : 'add' (exercices en plus), 'mod' (séries), 'regen' (semaine recalculée). */
  WISHES: [
    { key: 'bras', label: 'Plus de bras', icon: 'biceps-flexed', kind: 'add', why: '1 à 2 exercices de biceps / triceps en plus sur les séances du haut.' },
    { key: 'jambes', label: 'Focus fessiers et jambes', icon: 'footprints', kind: 'add', why: 'Un exercice fessiers / jambes en plus sur chaque séance.' },
    { key: 'haut', label: 'Plus de haut du corps', icon: 'person-standing', kind: 'add', why: 'Épaules et pecs en plus sur les séances du haut.' },
    { key: 'motive', label: 'Semaine motivée', icon: 'flame', kind: 'mod', why: '1 série de plus sur les exercices principaux.' },
    { key: 'leger', label: 'Semaine légère', icon: 'leaf', kind: 'mod', why: 'Stress, fatigue, vacances : 1 série de moins partout et 1 répétition de plus en réserve.' },
    { key: 'nouveau', label: 'Envie de nouveauté', icon: 'repeat', kind: 'mod', why: 'Les exercices secondaires et accessoires changent ; les principaux restent pour suivre ta progression.' },
    { key: 'maison', label: 'Pas ma salle : poids du corps', icon: 'house', kind: 'regen', why: 'Semaine refaite sans matériel (voyage, maison).' },
    { key: 'halteres', label: 'Pas ma salle : haltères', icon: 'dumbbell', kind: 'regen', why: 'Semaine refaite avec haltères et banc seulement.' },
    { key: 'moins', label: 'Moins de jours', icon: 'calendar', kind: 'regen', why: '2 séances complètes (full body) au lieu de ton rythme habituel.' }
  ],
  wish(key) { return this.WISHES.find((w) => w.key === key) || null; },

  /* Lundi de la semaine d'une date (AAAA-MM-JJ). */
  monday(d) {
    const x = new Date((d || K.ui.today()) + 'T12:00:00Z');
    x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7);
    return x.toISOString().slice(0, 10);
  },

  /* Envies proposées pour ce profil (sans les choix qui n'ont pas de sens). */
  wishesFor(p) {
    return this.WISHES.filter((w) => !(w.key === 'moins' && p.freq <= 2)
      && !(w.key === 'maison' && (p.equip === 'poids_corps' || p.style === 'calisthenie'))
      && !(w.key === 'halteres' && (p.equip !== 'salle_complete' || p.style === 'calisthenie')));
  },

  /* Envie active cette semaine (ou null). Les envies périmées sont effacées. */
  activeWish(p) {
    const w = p.weekWish;
    if (!w || w.monday !== this.monday() || !this.wish(w.key)) return null;
    return w.key;
  },
  setWish(p, key) {
    if (key && !this.wishesFor(p).some((w) => w.key === key)) return;
    p.weekWish = key ? { key, monday: this.monday() } : null;
    // Les retouches d'une semaine recalculée ne correspondent plus aux nouvelles séances.
    p.dayEdits = {};
    K.db.save();
  },

  /* ---------- Retouches d'une séance ---------- */
  _cleanItem(p, it) {
    const ex = it && K.exById[it.exId];
    if (!ex) return null;
    const role = ['M', 'S', 'A', 'power'].includes(it.role) ? it.role : 'A';
    const base = K.program.scheme(p, role, ex);
    const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
    const min = n(it.min, 1, 60, base.min), max = Math.max(min, n(it.max, 1, 60, base.max));
    return { exId: ex.id, role, sets: n(it.sets, 1, 8, base.sets), min, max, rest: n(it.rest, 15, 600, base.rest),
      rir: /^[0-9]([+-][0-9]?)?$|^\d-\d$/.test(String(it.rir || '')) ? String(it.rir) : base.rir, unit: base.unit, tmp: it.tmp || undefined };
  },
  /* Retouches valides pour la semaine en cours et l'envie en cours. */
  edits(p) {
    const out = {};
    const mon = this.monday(), wish = this.activeWish(p) || '';
    Object.keys(p.dayEdits || {}).forEach((id) => {
      const e = p.dayEdits[id];
      if (e && e.monday === mon && (e.wish || '') === wish && Array.isArray(e.exercises) && e.exercises.length) out[id] = e;
    });
    return out;
  },
  /* scope : 'once' (cette séance seulement) ou 'week'. exercises : liste complète de la séance retouchée. */
  setEdit(p, dayId, exercises, scope, source, extra) {
    const list = (exercises || []).map((it) => this._cleanItem(p, it)).filter(Boolean).slice(0, 14);
    if (!list.length) return false;
    p.dayEdits = Object.assign({}, this.edits(p));
    p.dayEdits[dayId] = { monday: this.monday(), wish: this.activeWish(p) || '', scope: scope === 'week' ? 'week' : 'once', source: ['coach', 'ami'].includes(source) ? source : 'user', exercises: list };
    // v0.21 : séance d'un ami (nom affiché « Pecs & dos avec Max »).
    if (extra && extra.name) { p.dayEdits[dayId].name = String(extra.name).slice(0, 80); p.dayEdits[dayId].with = String(extra.with || '').slice(0, 40); }
    K.db.save();
    return true;
  },
  clearEdit(p, dayId) {
    if (p.dayEdits && p.dayEdits[dayId]) { delete p.dayEdits[dayId]; K.db.save(); }
  },
  /* Séance terminée : une retouche « cette séance seulement » a fait son travail. */
  consume(p, dayId) {
    const e = p.dayEdits && p.dayEdits[dayId];
    if (e && e.scope === 'once') delete p.dayEdits[dayId];
  },

  /* ---------- Programme effectif ---------- */
  effective(p) {
    const base = p.program;
    if (!base || !Array.isArray(base.days)) return base;
    const key = this.activeWish(p);
    const eds = this.edits(p);
    const mv = this.moves(p);
    const rap = base.days.some((d) => d.template === 'rappel' && !eds[d.id]);
    if (!key && !Object.keys(eds).length && !mv && !rap) return base;
    let days = key ? this.applyWish(p, key) : base.days.map((d) => Object.assign({}, d, { exercises: d.exercises.map((e) => Object.assign({}, e)) }));
    days = days.map((d) => (eds[d.id] ? Object.assign({}, d, { exercises: eds[d.id].exercises.map((e) => Object.assign({}, e)), edited: eds[d.id].scope, editedBy: eds[d.id].source }, eds[d.id].name ? { name: eds[d.id].name, with: eds[d.id].with } : {}) : d));
    if (mv) days = days.map((d) => (mv[d.id] != null && mv[d.id] !== d.weekday ? Object.assign({}, d, { weekday: mv[d.id], movedFrom: d.weekday }) : d));
    // v0.24 : rappel (PPL 4 jours) recomposé selon la semaine : séance manquée, sinon muscles en retard.
    if (rap && K.program && K.program.rappelFor) days = days.map((d) => {
      if (d.template !== 'rappel' || eds[d.id]) return d;
      const r = K.program.rappelFor(p, days, d);
      return r.exercises.length ? Object.assign({}, d, { exercises: r.exercises, rappel: { reason: r.reason, why: r.why } }) : d;
    });
    return Object.assign({}, base, { days, wish: key || null, temp: true });
  },

  /* ---------- Faire une autre séance aujourd'hui (v0.18.2) ----------
     p.weekMove = { monday, set: { idDuJour: jourDeLaSemaine } } : valable jusqu'au dimanche.
     La séance choisie passe à aujourd'hui ; celle d'aujourd'hui (si pas encore faite)
     prend la place libérée si elle est à venir, sinon le prochain jour libre de la semaine. */
  moves(p) {
    const m = p.weekMove;
    return m && m.monday === this.monday() && m.set && Object.keys(m.set).length ? m.set : null;
  },
  moveToday(p, dayId, wd) {
    wd = wd == null ? (new Date().getDay() + 6) % 7 : wd;
    const eff = this.effective(p);
    const d = eff && eff.days.find((x) => x.id === dayId);
    if (!d || d.weekday === wd) return null;
    const set = Object.assign({}, this.moves(p) || {});
    const from = d.weekday;
    set[d.id] = wd;
    const here = eff.days.find((x) => x.weekday === wd && x.id !== d.id && x.exercises.length);
    let to = null;
    if (here) {
      const mon = this.monday();
      const doneIds = new Set((p.sessions || []).filter((s) => s.date >= mon).map((s) => s.dayId));
      if (!doneIds.has(here.id)) {
        const busy = new Set(eff.days.filter((x) => x.id !== d.id && x.id !== here.id && x.exercises.length).map((x) => x.weekday));
        if (from > wd) to = from;
        else for (let i = wd + 1; i <= 6; i++) if (!busy.has(i)) { to = i; break; }
        set[here.id] = to == null ? from : to;
      } // déjà faite aujourd'hui : elle reste à aujourd'hui
    }
    const moved = !!here && set[here.id] != null;
    const ret = { day: d, from, displaced: moved ? here : null, to: moved ? set[here.id] : null };
    // Une séance revenue à son jour prévu n'est plus « déplacée ».
    (p.program.days || []).forEach((x) => { if (set[x.id] === x.weekday) delete set[x.id]; });
    p.weekMove = Object.keys(set).length ? { monday: this.monday(), set } : null;
    K.db.save();
    return ret;
  },
  clearMoves(p) { p.weekMove = null; K.db.save(); },

  _type(day) {
    const t = day.template || '';
    if (/^(upper|push|pull)/.test(t)) return t.startsWith('push') ? 'push' : t.startsWith('pull') ? 'pull' : 'upper';
    if (/^(lower|legs)/.test(t)) return 'lower';
    if (/^full/.test(t)) return 'full';
    const low = ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'];
    const n = day.exercises.filter((e) => K.exById[e.exId] && K.exById[e.exId].m.some((m) => low.includes(m))).length;
    return n >= day.exercises.length / 2 ? 'lower' : 'upper';
  },

  /* Profil « vu par l'envie » : matériel ou fréquence de la semaine recalculée. */
  profileFor(p, key) {
    key = key === undefined ? this.activeWish(p) : key;
    if (key === 'moins') return Object.assign({}, p, { freq: 2 });
    if (key === 'maison' || key === 'halteres') return Object.assign({}, p, { equip: key === 'maison' ? 'poids_corps' : 'halteres_banc' });
    return p;
  },

  applyWish(p, key) {
    const prog = p.program;
    const copy = () => prog.days.map((d) => Object.assign({}, d, { exercises: d.exercises.map((e) => Object.assign({}, e)) }));
    if (key === 'maison' || key === 'halteres' || key === 'moins') {
      return K.program.generate(this.profileFor(p, key)).days.map((d) => Object.assign(d, { id: 'w' + key + '_' + d.id }));
    }
    const days = copy();
    if (key === 'motive') {
      days.forEach((d) => d.exercises.forEach((e) => { if (e.role === 'M' && e.sets < 6) e.sets++; }));
      return days;
    }
    if (key === 'leger') {
      days.forEach((d) => d.exercises.forEach((e) => { if (e.sets > 1) e.sets = Math.max(e.role === 'M' ? 2 : 1, e.sets - 1); e.rir = K.sessions.bumpRir(e.rir, 1); }));
      return days;
    }
    if (key === 'nouveau') {
      const weekUsed = new Set();
      days.forEach((d) => d.exercises.forEach((e) => weekUsed.add(e.exId)));
      days.forEach((d) => d.exercises.forEach((e, i) => {
        if (e.role === 'M' || e.role === 'power') return;
        const alt = K.program.alternatives(p, d, i).find((x) => !weekUsed.has(x.id));
        if (!alt) return;
        weekUsed.add(alt.id);
        d.exercises[i] = Object.assign({ exId: alt.id, role: e.role, tmp: true }, K.program.scheme(p, e.role, alt));
      }));
      return days;
    }
    const PLAN = {
      bras: { upper: ['biceps', 'triceps'], pull: ['biceps'], push: ['triceps'], full: ['biceps'], lower: [] },
      jambes: { upper: ['lunge'], pull: ['hip_iso'], push: ['lunge'], full: ['hip_iso'], lower: ['hip_iso', 'lunge'] },
      haut: { upper: ['lat_delt', 'chest_iso'], pull: ['rear_delt'], push: ['lat_delt'], full: ['lat_delt'], lower: [] }
    }[key];
    if (!PLAN) return days;
    const weekUsed = new Set();
    days.forEach((d) => d.exercises.forEach((e) => weekUsed.add(e.exId)));
    days.forEach((d) => {
      if (!d.exercises.length) return;
      const inDay = new Set(d.exercises.map((e) => e.exId));
      PLAN[this._type(d)].forEach((pattern) => {
        const pool = K.program.candidates(pattern, p, 'A').filter((x) => !inDay.has(x.id));
        const ex = pool.find((x) => !weekUsed.has(x.id)) || pool[0];
        if (!ex) return;
        inDay.add(ex.id); weekUsed.add(ex.id);
        d.exercises.push(Object.assign({ exId: ex.id, role: 'A', tmp: true }, K.program.scheme(p, 'A', ex)));
      });
    });
    return days;
  },

  /* ---------- Propositions du coach IA ----------
     Le coach termine sa réponse par un bloc ```kinetiks {…}```. On le lit comme
     des données (jamais exécuté), on le vérifie, et on le montre en carte
     « Appliquer / Refuser ». Rien n'est appliqué sans le geste de l'utilisateur. */
  extract(text) {
    const m = /```kinetiks\s*([\s\S]*?)```/.exec(String(text || ''));
    if (!m) return { text: String(text || ''), raw: null };
    let raw = null;
    try { raw = JSON.parse(m[1]); } catch (e) { raw = null; }
    return { text: String(text).replace(m[0], '').trim(), raw };
  },

  /* Vérifie une proposition. Renvoie { ok, prop, errors } ; prop = forme propre et sûre. */
  validate(p, raw) {
    const errors = [];
    if (!raw || typeof raw !== 'object') return { ok: false, errors: ['proposition illisible'] };
    const eff = this.effective(p);
    const scope = raw.portee === 'semaine' ? 'week' : 'once';
    const wish = typeof raw.envie === 'string' && this.wishesFor(p).some((w) => w.key === raw.envie) ? raw.envie : null;
    const pw = this.profileFor(p, wish || this.activeWish(p));
    const allowed = K.program.allowedEq(pw), blocked = K.program.blocked(pw);
    const okEx = (id) => {
      const ex = K.exById[id];
      if (!ex) { errors.push('exercice inconnu « ' + String(id).slice(0, 30) + ' »'); return null; }
      if (!K.program.eqOk(ex, pw, allowed)) { errors.push(ex.n + ' : matériel non disponible'); return null; }
      if (blocked.has(ex.id)) { errors.push(ex.n + ' : écarté (douleur ou exercice évité)'); return null; }
      return ex;
    };
    const dayOf = (id) => (eff && eff.days.find((d) => d.id === id)) || null;
    const changes = (Array.isArray(raw.changes) ? raw.changes : []).slice(0, 12);
    const out = [];
    changes.forEach((c) => {
      if (!c || typeof c !== 'object') return;
      const day = c.jour ? dayOf(c.jour) : null;
      if (c.jour && !day) { errors.push('séance inconnue « ' + String(c.jour).slice(0, 20) + ' »'); return; }
      const intIn = (v, lo, hi) => (Number.isFinite(+v) && +v >= lo && +v <= hi ? Math.round(+v) : null);
      switch (c.op) {
        case 'remplacer': { const a = K.exById[c.de], b = okEx(c.par); if (!a) errors.push('exercice à remplacer inconnu'); if (a && b) out.push({ op: 'remplacer', jour: day && day.id, de: a.id, par: b.id }); break; }
        case 'ajouter': { const b = okEx(c.ex); if (b && !day) errors.push('ajout sans séance précisée'); if (b && day) out.push({ op: 'ajouter', jour: day.id, ex: b.id }); break; }
        case 'retirer': { const a = K.exById[c.ex]; if (a) out.push({ op: 'retirer', jour: day && day.id, ex: a.id }); else errors.push('exercice à retirer inconnu'); break; }
        case 'series': { const a = K.exById[c.ex], n = intIn(c.n, 1, 6); if (a && n) out.push({ op: 'series', jour: day && day.id, ex: a.id, n }); else errors.push('séries invalides'); break; }
        case 'reps': { const a = K.exById[c.ex], lo = intIn(c.min, 1, 30), hi = intIn(c.max, 1, 30); if (a && lo && hi && lo <= hi) out.push({ op: 'reps', jour: day && day.id, ex: a.id, min: lo, max: hi }); else errors.push('répétitions invalides'); break; }
        default: if (c.op) errors.push('action inconnue « ' + String(c.op).slice(0, 20) + ' »');
      }
    });
    if (scope === 'once' && out.some((c) => !c.jour)) {
      // « Cette séance » sans jour précisé : on prend la séance du jour (ou la prochaine).
      const di = K.tabs && K.tabs.today ? K.tabs.today.todayIndex(eff) : -1;
      const d = eff.days[di >= 0 ? di : 0];
      out.forEach((c) => { if (!c.jour) c.jour = d.id; });
    }
    const prop = { scope, wish, changes: out, resume: String(raw.resume || '').slice(0, 200) };
    // Simulation : la proposition doit réellement changer quelque chose sans vider une séance.
    const sim = this._simulate(p, prop);
    errors.push(...sim.skipped);
    if (!wish && !sim.touched.length) errors.push('aucun changement applicable');
    if (sim.empty) errors.push('une séance se retrouverait vide');
    return { ok: !!(wish || sim.touched.length) && !sim.empty, prop, errors, preview: sim };
  },

  _simulate(p, prop) {
    const eff = this.effective(p);
    const days = {};
    const touched = new Set();
    const skipped = [];
    const n = (id) => (K.exById[id] ? K.exById[id].n : id);
    const get = (id) => { if (!days[id]) { const d = eff.days.find((x) => x.id === id); days[id] = d ? d.exercises.map((e) => Object.assign({}, e)) : null; } return days[id]; };
    prop.changes.forEach((c) => {
      const ids = c.jour ? [c.jour] : eff.days.filter((d) => d.exercises.some((e) => e.exId === (c.de || c.ex))).map((d) => d.id);
      ids.forEach((id) => {
        const list = get(id);
        if (!list) return;
        const i = list.findIndex((e) => e.exId === (c.de || c.ex));
        if (c.op === 'ajouter') {
          if (i >= 0) { skipped.push(n(c.ex) + ' : déjà dans la séance'); return; }
          const ex = K.exById[c.ex];
          list.push(Object.assign({ exId: ex.id, role: 'A', tmp: true }, K.program.scheme(this.profileFor(p, prop.wish || undefined), 'A', ex)));
        } else if (i < 0) { if (c.jour) skipped.push(n(c.de || c.ex) + ' : absent de cette séance'); return; }
        else if (c.op === 'remplacer') {
          if (list.some((e) => e.exId === c.par)) { skipped.push(n(c.par) + ' : déjà dans la séance'); return; }
          const ex = K.exById[c.par];
          list[i] = Object.assign({ exId: ex.id, role: list[i].role, tmp: true }, K.program.scheme(p, list[i].role, ex));
        } else if (c.op === 'retirer') list.splice(i, 1);
        else if (c.op === 'series') list[i].sets = c.n;
        else if (c.op === 'reps') { list[i].min = c.min; list[i].max = c.max; }
        touched.add(id);
      });
    });
    return { days, touched: [...touched], skipped, empty: [...touched].some((id) => !days[id].length) };
  },

  /* Applique une proposition validée. Renvoie le texte de confirmation. */
  applyProposal(p, prop) {
    if (prop.wish && prop.wish !== this.activeWish(p)) this.setWish(p, prop.wish);
    const sim = this._simulate(p, prop);
    sim.touched.forEach((id) => this.setEdit(p, id, sim.days[id], prop.scope, 'coach'));
    K.db.save();
    const w = prop.wish ? this.wish(prop.wish).label : '';
    return [w, sim.touched.length ? (sim.touched.length > 1 ? sim.touched.length + ' séances modifiées' : 'Séance modifiée') + (prop.scope === 'week' ? ' pour cette semaine' : ' pour cette fois seulement') : ''].filter(Boolean).join(' · ');
  },

  /* Texte lisible d'une proposition (pour la carte). */
  describe(p, prop) {
    const eff = this.effective(p);
    const n = (id) => (K.exById[id] ? K.exById[id].n : id);
    const dn = (id) => { const d = id && eff.days.find((x) => x.id === id); return d ? K.program.WEEKDAYS[d.weekday] + ' ' + d.name : 'toutes les séances concernées'; };
    const lines = [];
    if (prop.wish) lines.push('Envie de la semaine : ' + this.wish(prop.wish).label);
    prop.changes.forEach((c) => {
      if (c.op === 'remplacer') lines.push(dn(c.jour) + ' : ' + n(c.de) + ' → ' + n(c.par));
      if (c.op === 'ajouter') lines.push(dn(c.jour) + ' : + ' + n(c.ex));
      if (c.op === 'retirer') lines.push(dn(c.jour) + ' : − ' + n(c.ex));
      if (c.op === 'series') lines.push(dn(c.jour) + ' : ' + n(c.ex) + ' en ' + c.n + ' séries');
      if (c.op === 'reps') lines.push(dn(c.jour) + ' : ' + n(c.ex) + ' en ' + c.min + '-' + c.max + ' reps');
    });
    return lines;
  },

  /* Données pour le coach IA : séances de la semaine (avec identifiants) et exercices autorisés. */
  coachContext(p) {
    const eff = this.effective(p);
    if (!eff || !eff.days) return '';
    const pw = this.profileFor(p);
    const allowed = K.program.allowedEq(pw), blocked = K.program.blocked(pw);
    const lines = ['SÉANCES DE CETTE SEMAINE (identifiants pour les propositions) :'];
    eff.days.forEach((d) => lines.push('- ' + d.id + ' = ' + K.program.WEEKDAYS[d.weekday] + ' ' + d.name + (d.edited ? ' (déjà retouchée)' : '') + ' : '
      + d.exercises.map((e) => e.exId + ' ' + e.sets + '×' + e.min + '-' + e.max).join(', ')));
    const w = this.activeWish(p);
    lines.push('ENVIE DE LA SEMAINE : ' + (w ? w + ' (' + this.wish(w).label + ')' : 'aucune') + '. Envies possibles : ' + this.wishesFor(p).map((x) => x.key).join(', ') + '.');
    const by = {};
    K.EXERCISES.forEach((e) => { if (K.program.eqOk(e, pw, allowed) && !blocked.has(e.id)) (by[e.p] = by[e.p] || []).push(e.id + '=' + e.n); });
    lines.push('EXERCICES AUTORISÉS (identifiant=nom), par mouvement :');
    Object.keys(by).forEach((pat) => lines.push('- ' + pat + ' : ' + by[pat].join(' ; ')));
    return lines.join('\n');
  }
};
