/* ============================================================================
   Kinetiks — BILAN DE LA SEMAINE (proposé le dimanche et le lundi)
   Séances faites / prévues, records, poids (moyenne de la semaine contre la
   précédente : une pesée isolée varie de ±1 kg avec l'eau et le sel),
   mensurations, nutrition des jours notés, et 3 actions concrètes.
   ============================================================================ */
window.K = window.K || {};

K.review = {
  /* Lundi de la semaine à résumer : dimanche → semaine en cours, lundi à samedi → semaine précédente. */
  weekFor(date) {
    const c = K.cycle;
    const d = date || K.ui.today();
    const m = c.monday(d);
    const [y, mo, da] = d.split('-').map(Number);
    return new Date(y, mo - 1, da).getDay() === 0 ? m : K.nutrition.addDays(m, -7);
  },

  build(p, monday) {
    const N = K.nutrition;
    const end = N.addDays(monday, 6);
    const inWeek = (d) => d >= monday && d <= end;
    const sess = p.sessions.filter((s) => inWeek(s.date));
    const planned = p.program ? p.program.days.filter((d) => d.exercises && d.exercises.length).length : 0;
    // Records battus cette semaine (par rapport à tout ce qui précède).
    const records = [];
    sess.forEach((s) => {
      const before = { sessions: p.sessions.filter((x) => (x.date + x.startedAt) < (s.date + s.startedAt)) };
      const prev = K.sessions.records(before);
      const now = K.sessions.records({ sessions: [s] });
      Object.keys(now).forEach((id) => { if (prev[id] && now[id].e1rm > prev[id].e1rm) records.push({ name: now[id].name, e1rm: now[id].e1rm, prev: prev[id].e1rm }); });
    });
    const sets = sess.reduce((a, s) => a + K.sessions.summary(s).sets, 0);
    const minutes = sess.reduce((a, s) => a + K.sessions.summary(s).minutes, 0);
    // Poids : moyenne de la semaine contre la précédente.
    const avgW = (a, b) => { const l = p.weightLog.filter((e) => e.date >= a && e.date <= b); return l.length ? { v: l.reduce((x, e) => x + e.kg, 0) / l.length, n: l.length } : null; };
    const w = avgW(monday, end), w0 = avgW(N.addDays(monday, -7), N.addDays(monday, -1));
    const weight = w ? { avg: Math.round(w.v * 10) / 10, n: w.n, delta: w0 ? Math.round((w.v - w0.v) * 10) / 10 : null } : null;
    // Tour de taille : dernière mesure de la semaine contre celle d'environ 4 semaines avant.
    let waist = null;
    const mw = p.measures.filter((m) => m.waist != null && m.date <= end);
    const lastW = mw.filter((m) => inWeek(m.date)).pop();
    if (lastW) {
      const ref = mw.filter((m) => m.date <= N.addDays(lastW.date, -21)).pop();
      waist = { v: lastW.waist, delta: ref ? Math.round((lastW.waist - ref.waist) * 10) / 10 : null };
    }
    // Nutrition : jours notés.
    const days = [];
    for (let i = 0; i < 7; i++) days.push(N.addDays(monday, i));
    const food = (p.food && p.food.days) || {};
    const hist = (p.food && p.food.hist) || {}; // totaux des jours anciens (v0.38)
    const logged = days.filter((d) => (food[d] && food[d].length) || hist[d]);
    const sum = (d, k) => (food[d] || []).reduce((a, e) => a + (Number(e[k]) || 0), 0) + (hist[d] ? Number(hist[d][k]) || 0 : 0);
    const t = N.targets(p);
    const nutri = logged.length && K.shown(p, 'nutrition') ? { days: logged.length, kcal: Math.round(logged.reduce((a, d) => a + sum(d, 'kcal'), 0) / logged.length), prot: Math.round(logged.reduce((a, d) => a + sum(d, 'prot'), 0) / logged.length), tKcal: t.kcal, tProt: t.protein } : null;
    const r = { monday, end, sessions: sess.length, planned, sets, minutes, records, weight, waist, nutri, cycle: K.cycle.current(p, end) };
    r.actions = this.actions(p, r);
    return r;
  },

  /* 3 actions maximum, de la plus utile à la moins utile. */
  actions(p, r) {
    const a = [];
    const goal = K.nutrition.settings(p).goalKey;
    const nOn = K.shown(p, 'nutrition'); // v0.26 : pas de conseil en kcal si la nutrition est masquée
    if (r.planned && r.sessions < r.planned) {
      a.push(r.sessions === 0
        ? 'Reprendre en douceur : vise ' + Math.min(2, r.planned) + ' séances cette semaine. Si le temps manque, utilise « J\'ai X minutes ».'
        : 'Caler les séances manquées : bloque-les dans ton agenda (bouton du programme), même en version courte.');
    }
    if (r.nutri && r.nutri.prot < r.nutri.tProt * 0.85) a.push('Protéines : ' + r.nutri.prot + ' g/jour pour un repère de ' + r.nutri.tProt + ' g. Ajoute une source par repas (skyr, œufs, poulet, tofu, lentilles).');
    if (r.weight && r.weight.delta != null) {
      const d = r.weight.delta;
      if (nOn && goal === 'perte' && d > 0.2) a.push('Poids en hausse (+' + String(d).replace('.', ',') + ' kg) alors que tu vises la perte : vérifie les portions et les boissons sucrées, ou ajuste de −150 kcal dans « Mon plan ».');
      else if (nOn && goal === 'prise' && d < -0.2) a.push('Poids en baisse alors que tu vises la prise : ajoute ~200 kcal par jour (une collation de plus).');
      else if (goal === 'perte' && d < -1.2) a.push('Perte rapide (' + String(d).replace('.', ',') + ' kg) : au-delà de ~1 % par semaine, le muscle risque de partir. Mange un peu plus les jours d\'entraînement.');
    }
    if (!r.weight || r.weight.n < 3) a.push('Pèse-toi 3 matins par semaine, à jeun : c\'est la moyenne qui guide les ajustements, pas une pesée isolée.');
    if (!r.nutri && nOn) a.push('Note au moins 2 journées types de repas cette semaine : sans ça, impossible de savoir si les calories collent à ton objectif.');
    if (r.records.length) a.push('Bravo pour ' + (r.records.length === 1 ? 'ton record' : 'tes ' + r.records.length + ' records') + ' : garde les mêmes horaires de sommeil pour consolider.');
    if (r.planned && r.sessions >= r.planned && !r.records.length) a.push('Séances toutes faites : vise +1 répétition ou +2,5 kg sur ton premier exercice à chaque séance.');
    a.push('Dors 7 à 9 h : c\'est là que la récupération et les progrès se font.');
    return a.slice(0, 3);
  },

  /* À proposer sur l'écran Aujourd'hui : dimanche et lundi, si pas déjà vu. */
  due(p) {
    const d = K.ui.today();
    const [y, m, da] = d.split('-').map(Number);
    const wd = new Date(y, m - 1, da).getDay();
    if (wd !== 0 && wd !== 1) return null;
    const monday = this.weekFor(d);
    if (p.reviewSeen === monday) return null;
    if (!p.sessions.length && !(p.weightLog || []).length) return null;
    return monday;
  }
};
