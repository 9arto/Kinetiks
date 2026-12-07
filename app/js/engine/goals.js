/* ============================================================================
   Kinetiks — OBJECTIFS CHIFFRÉS (v0.17.2, logique sans affichage)
   - Objectif sur un exercice (« 100 kg × 1 au développé couché ») : comparé
     au 1RM estimé (Epley ; une série de 1 rep compte pour sa charge réelle).
   - Objectif de poids de corps (perdre ou prendre) : moyenne des pesées des
     7 derniers jours (le poids d'un jour varie de ±1 kg).
   - Projection : droite des 8 dernières semaines (moindres carrés). Aucune
     date avant 4 semaines de données et 4 mesures : trop trompeur sinon.
   - Stagnation : exercice sans progrès sur 4 semaines malgré 3 séances.
   Données : p.goals = [{ id, kind: 'lift'|'weight', exId, name, kg, reps,
     target, start, startDate, due, createdAt, doneAt, seen }]
   3 objectifs en cours max ; 20 gardés au total (atteints compris).
   ============================================================================ */
window.K = window.K || {};

K.goals = {
  MAX_ACTIVE: 3,
  KEEP: 20,
  MIN_DAYS: 28,   // données nécessaires avant d'afficher une date
  WINDOW: 56,     // tendance calculée sur 8 semaines
  HORIZON: 365,   // au-delà : « plus d'un an »

  /* ---------- Données ---------- */
  normalize(raw) {
    const day = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
    const num = (v, lo, hi) => { const n = Number(v); return isFinite(n) && n >= lo && n <= hi ? Math.round(n * 10) / 10 : null; };
    const seen = {};
    return (Array.isArray(raw) ? raw : []).filter((g) => g && (g.kind === 'lift' || g.kind === 'weight')).map((g) => {
      let id = typeof g.id === 'string' && /^g_\w{1,16}$/.test(g.id) ? g.id : 'g_' + Math.random().toString(36).slice(2, 10);
      while (seen[id]) id = 'g_' + Math.random().toString(36).slice(2, 10);
      seen[id] = 1;
      const o = { id, kind: g.kind, target: num(g.target, 20, 600), start: num(g.start, 0, 600), startDate: day(g.startDate) ? g.startDate : null,
        due: day(g.due) ? g.due : null, createdAt: day(g.createdAt) ? g.createdAt : null, doneAt: day(g.doneAt) ? g.doneAt : null, seen: !!g.seen };
      if (g.kind === 'lift') {
        o.exId = typeof g.exId === 'string' && /^[\w-]{1,40}$/.test(g.exId) ? g.exId : null;
        o.name = typeof g.name === 'string' ? g.name.replace(/[<>]/g, '').slice(0, 60) : '';
        o.kg = num(g.kg, 1, 500);
        o.reps = Math.round(Number(g.reps)) >= 1 && Math.round(Number(g.reps)) <= 12 ? Math.round(Number(g.reps)) : 1;
        if (!o.exId || !o.kg) return null;
        o.target = this.est(o.kg, o.reps);
      }
      return o.target ? o : null;
    }).filter(Boolean).slice(-this.KEEP);
  },
  list(p) { if (!Array.isArray(p.goals)) p.goals = []; return p.goals; },
  active(p) { return this.list(p).filter((g) => !g.doneAt); },
  find(p, id) { return this.list(p).find((g) => g.id === id) || null; },

  /* 1RM estimé ; une série de 1 compte pour sa charge réelle. */
  est(kg, reps) { return reps === 1 ? Math.round(kg * 10) / 10 : K.sessions.e1rm(kg, reps); },
  _addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); },
  _days(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); },

  /* Mesures dans le temps : [{ date, v }] (meilleure série de chaque séance, ou pesées). */
  series(p, g) {
    if (g.kind === 'weight') return (p.weightLog || []).map((e) => ({ date: e.date, v: e.kg }));
    const out = [];
    (p.sessions || []).forEach((s) => {
      const it = (s.items || []).find((x) => x.exId === g.exId);
      if (!it || it.unit === 's') return;
      let best = 0;
      (it.log || []).forEach((l) => { if (l.done) best = Math.max(best, this.est(l.kg, l.reps) || 0); });
      if (best) out.push({ date: s.date, v: best });
    });
    return out;
  },
  /* Valeur actuelle : record (exercice) ou moyenne des pesées des 7 derniers jours. */
  current(p, g, today) {
    const pts = this.series(p, g);
    if (!pts.length) return null;
    if (g.kind === 'lift') return Math.max(...pts.map((x) => x.v));
    const last = pts[pts.length - 1].date, from = this._addDays(last, -6);
    const wk = pts.filter((x) => x.date >= from);
    return Math.round(wk.reduce((a, x) => a + x.v, 0) / wk.length * 10) / 10;
  },
  /* Perdre du poids = objectif plus bas que le départ. */
  down(g) { return g.kind === 'weight' && g.start != null && g.target < g.start; },
  reached(g, cur) { return cur != null && (this.down(g) ? cur <= g.target : cur >= g.target); },

  /* Nouvel objectif. Renvoie l'objectif ou un message d'erreur (texte). */
  add(p, o, today) {
    today = today || K.ui.today();
    if (this.active(p).length >= this.MAX_ACTIVE) return this.MAX_ACTIVE + ' objectifs en cours au maximum : termine ou retire-en un.';
    const g = { id: 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), kind: o.kind, createdAt: today, startDate: today, due: o.due || null, doneAt: null, seen: false };
    if (o.due && o.due <= today) return 'Choisis une date dans le futur.';
    if (o.kind === 'lift') {
      const kg = Number(o.kg), reps = Math.round(Number(o.reps)) || 1;
      if (!(kg >= 1 && kg <= 500) || reps < 1 || reps > 12) return 'Charge entre 1 et 500 kg, 1 à 12 répétitions.';
      Object.assign(g, { exId: o.exId, name: o.name, kg, reps, target: this.est(kg, reps) });
      g.start = this.current(p, g, today);
      if (g.start == null) return 'Fais au moins une séance avec cet exercice avant de te fixer un objectif.';
      if (g.start >= g.target) return 'Ton record estimé (' + K.ui.fmtNum(g.start) + ' kg) dépasse déjà cet objectif : vise plus haut.';
    } else {
      const kg = Number(o.target);
      if (!(kg >= 30 && kg <= 300)) return 'Poids visé entre 30 et 300 kg.';
      g.target = Math.round(kg * 10) / 10;
      g.start = this.current(p, g, today) != null ? this.current(p, g, today) : p.weight;
      if (Math.abs(g.start - g.target) < 0.5) return 'Tu y es déjà (' + K.ui.fmtNum(g.start) + ' kg).';
    }
    const n = this.normalize([g])[0];
    if (!n) return 'Objectif invalide.';
    const l = this.list(p);
    l.push(n);
    while (l.length > this.KEEP) { const i = l.findIndex((x) => x.doneAt); l.splice(i >= 0 ? i : 0, 1); } // on oublie les plus vieux atteints
    return n;
  },
  remove(p, id) { const l = this.list(p), i = l.findIndex((g) => g.id === id); if (i < 0) return false; l.splice(i, 1); return true; },

  /* Tendance (unités par jour) sur 8 semaines ; null si moins de 4 semaines / 4 mesures. */
  trend(p, g, today) {
    today = today || K.ui.today();
    const from = this._addDays(today, -this.WINDOW);
    const pts = this.series(p, g).filter((x) => x.date >= from && x.date <= today);
    if (pts.length < 4 || this._days(pts[0].date, pts[pts.length - 1].date) < this.MIN_DAYS) return null;
    const xs = pts.map((x) => this._days(from, x.date)), ys = pts.map((x) => x.v);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
    if (!den) return null;
    const slope = num / den;
    return { slope, at: my + slope * (this._days(from, today) - mx), n: pts.length };
  },
  /* Exercice : pas de progrès sur 4 semaines malgré au moins 3 séances. */
  stalled(p, g, today) {
    if (g.kind !== 'lift') return false;
    today = today || K.ui.today();
    const pts = this.series(p, g), from = this._addDays(today, -this.MIN_DAYS);
    const last = pts.filter((x) => x.date >= from), before = pts.filter((x) => x.date < from);
    if (last.length < 3 || !before.length) return false;
    return Math.max(...last.map((x) => x.v)) <= Math.max(...before.map((x) => x.v));
  },

  /* État complet d'un objectif, pour l'affichage. */
  status(p, g, today) {
    today = today || K.ui.today();
    const cur = this.current(p, g, today);
    const span = g.target - g.start;
    const pct = cur == null || !span ? 0 : Math.max(0, Math.min(100, Math.round((cur - g.start) / span * 100)));
    const out = { cur, pct, eta: null, state: 'early', late: false, stalled: false, perWeek: null };
    if (g.doneAt) { out.state = 'done'; out.pct = 100; return out; }
    if (this.reached(g, cur)) { out.state = 'reached'; out.pct = 100; return out; }
    out.stalled = this.stalled(p, g, today);
    const t = this.trend(p, g, today);
    if (!t) return out; // moins de 4 semaines de données : pas de date
    out.perWeek = Math.round(t.slope * 7 * 100) / 100;
    const gap = g.target - (g.kind === 'lift' ? cur : t.at);
    if (t.slope === 0 || Math.sign(t.slope) !== Math.sign(gap) || Math.abs(t.slope * 7) < (g.kind === 'lift' ? 0.1 : 0.05)) { out.state = 'flat'; return out; }
    const days = Math.ceil(gap / t.slope);
    if (days > this.HORIZON) { out.state = 'far'; return out; }
    out.eta = this._addDays(today, Math.max(1, days));
    out.state = 'ontrack';
    out.late = !!(g.due && out.eta > g.due);
    return out;
  },

  /* Marque les objectifs atteints. Renvoie ceux qui viennent de l'être. */
  check(p, today) {
    today = today || K.ui.today();
    const fresh = [];
    this.active(p).forEach((g) => { if (this.reached(g, this.current(p, g, today))) { g.doneAt = today; g.seen = false; fresh.push(g); } });
    return fresh;
  },
  /* Objectifs atteints pas encore félicités. */
  unseen(p) { return this.list(p).filter((g) => g.doneAt && !g.seen); },

  /* Texte court : « 100 kg × 1 au Développé couché », « 75 kg de poids de corps ». */
  label(g) {
    const f = K.ui.fmtNum;
    return g.kind === 'lift' ? f(g.kg) + ' kg × ' + g.reps + ' · ' + g.name : (this.down(g) ? 'Descendre à ' : 'Monter à ') + f(g.target) + ' kg';
  },
  fmtDay(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ') + (iso.slice(0, 4) !== K.ui.today().slice(0, 4) ? ' ' + iso.slice(0, 4) : ''); }
};
