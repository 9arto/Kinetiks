/* ============================================================================
   Kinetiks — MÉDAILLES PERSO (v0.22.0, plan docs/PLAN_V022.md)
   Calculées à partir de l'historique, sur le téléphone : rien n'est modifié.
   On gagne en tenant SON plan (semaines et mois complets par rapport à ses
   séances prévues), jamais au volume brut ni au poids du corps.
   p.medals = { seen: [ids déjà montrés], intro: carte « Nouveau » à montrer }.
   ============================================================================ */
(function () {
  const DAY = 86400000;
  const iso = (d) => d.toISOString().slice(0, 10);
  const parse = (s) => new Date(s + 'T12:00:00Z');
  const addDays = (s, n) => iso(new Date(parse(s).getTime() + n * DAY));
  const monday = (s) => { const d = parse(s); return addDays(s, -((d.getUTCDay() + 6) % 7)); };
  const daysIn = (ym) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  // [clé, titre de la famille, icône, paliers [n, palier], titre d'une médaille, explication]
  const FAMS = [
    ['sessions', 'Séances faites', 'dumbbell', [[1, 'b'], [10, 'b'], [25, 'a'], [50, 'a'], [100, 'o'], [250, 'o'], [500, 'o']],
      (n) => n === 1 ? 'Première séance' : n + ' séances', 'Séances enregistrées.'],
    ['weeks', 'Semaines complètes', 'flame', [[4, 'b'], [8, 'a'], [12, 'a'], [26, 'o'], [52, 'o']],
      (n) => n + ' semaines complètes', 'D\'affilée, avec toutes les séances prévues de la semaine.'],
    ['months', 'Mois complets', 'calendar', [[1, 'b'], [3, 'a'], [6, 'o'], [12, 'o']],
      (n) => n === 1 ? 'Mois complet' : n + ' mois complets', 'Toutes les séances prévues du mois faites.'],
    ['records', 'Records', 'trophy', [[1, 'b'], [25, 'b'], [100, 'a'], [250, 'o'], [500, 'o']],
      (n) => n === 1 ? 'Premier record' : n + ' records', 'Meilleure série battue sur un exercice déjà fait.'],
    ['comeback', 'Retours', 'rotate-ccw', [[1, 'b'], [3, 'a']],
      (n) => n === 1 ? 'De retour' : n + ' retours', 'Reprise après 3 semaines de pause ou plus.'],
    ['together', 'Séances ensemble', 'users', [[1, 'b'], [5, 'a'], [10, 'o']],
      (n) => n === 1 ? 'Séance à deux' : n + ' séances ensemble', 'Séances faites avec un ami du Club.'],
    ['goals', 'Objectifs', 'target', [[1, 'b'], [3, 'a'], [5, 'o']],
      (n) => n === 1 ? 'Objectif atteint' : n + ' objectifs atteints', 'Objectifs chiffrés atteints.'],
    // v0.29 : cardio.
    ['cardio', 'Séances de cardio', 'heart-pulse', [[1, 'b'], [10, 'b'], [25, 'a'], [50, 'a'], [100, 'o']],
      (n) => n === 1 ? 'Premier cardio' : n + ' cardios', 'Séances de cardio notées.'],
    ['cardioWeeks', 'Semaines à 150 min', 'timer', [[1, 'b'], [4, 'a'], [12, 'a'], [26, 'o']],
      (n) => n === 1 ? 'Semaine à 150 min' : n + ' semaines à 150 min', 'Semaines avec au moins 150 min de cardio (recommandation de l\'OMS).']
  ];
  const CARDIO_FAMS = ['cardio', 'cardioWeeks'];
  const TIERS = { b: 'Bronze', a: 'Argent', o: 'Or' };
  const IDS = new Set();
  FAMS.forEach(([k, , , lv]) => lv.forEach(([n]) => IDS.add(k + '_' + n)));

  /* Événements datés de chaque famille : la n-ième date = palier n atteint.
     Pour les semaines (série qui peut retomber), on garde la date où la série atteint chaque longueur. */
  function events(p, today) {
    const ss = (Array.isArray(p.sessions) ? p.sessions : []).filter((s) => s && isDay(s.date))
      .slice().sort((a, b) => (a.date + (a.startedAt || '')).localeCompare(b.date + (b.startedAt || '')));
    const freq = Math.min(6, Math.max(1, Number(p.freq) || 3));
    const ev = { sessions: ss.map((s) => s.date), records: [], comeback: [], together: [], goals: [], months: [], cardio: [], cardioWeeks: [] };
    // v0.29 : cardio noté (et 10 min de fin de séance pour les minutes de la semaine).
    const cl = (Array.isArray(p.cardioLog) ? p.cardioLog : []).filter((x) => x && isDay(x.date) && x.date <= today).slice().sort((a, b) => a.date.localeCompare(b.date));
    ev.cardio = cl.map((x) => x.date);
    const cm = cl.map((x) => ({ date: x.date, min: Number(x.min) || 0 }))
      .concat(ss.filter((s) => s.cardio && s.cardio.done && s.date <= today).map((s) => ({ date: s.date, min: Number(s.cardio.min) || 0 })))
      .sort((a, b) => a.date.localeCompare(b.date));
    const wk = {};
    cm.forEach((x) => { const w = monday(x.date); const before = wk[w] || 0; wk[w] = before + x.min; if (before < 150 && wk[w] >= 150) ev.cardioWeeks.push(x.date); });
    ev.cardioMin = cm;
    // Records : une fois par exercice et par séance, comme le bilan de fin de séance.
    const best = {};
    ss.forEach((s) => (s.items || []).forEach((it) => {
      if (!it || it.unit === 's' || !Array.isArray(it.log)) return;
      let top = 0;
      it.log.forEach((l) => { if (l && l.done) { const e = K.sessions.e1rm(Number(l.kg) || 0, Number(l.reps) || 0); if (e > top) top = e; } });
      if (!top) return;
      if (best[it.exId] && top > best[it.exId]) ev.records.push(s.date);
      if (!best[it.exId] || top > best[it.exId]) best[it.exId] = top;
    }));
    // Retours : au moins 21 jours sans séance avant celle-ci.
    for (let i = 1; i < ss.length; i++) if ((parse(ss[i].date) - parse(ss[i - 1].date)) / DAY >= 21) ev.comeback.push(ss[i].date);
    ss.forEach((s) => { if (s.with) ev.together.push(s.date); });
    const goals = K.goals && K.goals.list ? K.goals.list(p) : (Array.isArray(p.goals) ? p.goals : []);
    ev.goals = goals.map((g) => g && g.doneAt).filter(isDay).sort();
    // Semaines complètes d'affilée : la semaine en cours pas encore complète ne casse pas la série.
    const byWeek = {}, byMonth = {};
    ss.forEach((s) => { (byWeek[monday(s.date)] = byWeek[monday(s.date)] || []).push(s.date); (byMonth[s.date.slice(0, 7)] = byMonth[s.date.slice(0, 7)] || []).push(s.date); });
    const weekDates = {}; let run = 0, bestRun = 0;
    if (ss.length) {
      const cur = monday(today);
      for (let w = monday(ss[0].date); w <= cur; w = addDays(w, 7)) {
        const l = byWeek[w] || [];
        if (l.length >= freq) { run++; if (run > bestRun) { bestRun = run; weekDates[run] = l[freq - 1]; } }
        else if (w !== cur) run = 0;
      }
    }
    // Mois complets : séances du mois ≥ séances par semaine × jours du mois / 7 (arrondi bas).
    Object.keys(byMonth).sort().forEach((ym) => {
      const need = Math.floor(freq * daysIn(ym) / 7), l = byMonth[ym];
      if (l.length >= need) ev.months.push(l[need - 1]);
    });
    return { ev, weekDates, bestRun, run, freq };
  }

  K.medals = {
    FAMS, TIERS, IDS,
    _events: events,

    /* Toutes les familles avec leurs paliers : got = date de gain ou null. */
    compute(p, today) {
      today = today || K.ui.today();
      const { ev, weekDates, bestRun } = events(p, today);
      return FAMS.map(([key, label, ico, lv, title, desc]) => {
        const cur = key === 'weeks' ? bestRun : ev[key].length;
        return {
          key, label, ico, desc, cur,
          levels: lv.map(([n, t]) => ({
            id: key + '_' + n, fam: key, n, tier: t, title: title(n), ico,
            got: key === 'weeks' ? (weekDates[n] || null) : (ev[key][n - 1] || null)
          }))
        };
      });
    },
    earned(p, today) {
      const out = [];
      this.compute(p, today).forEach((f) => f.levels.forEach((l) => { if (l.got) out.push(l); }));
      return out.sort((a, b) => a.got.localeCompare(b.got));
    },
    find(p, id) { return this.earned(p).find((m) => m.id === id) || null; },
    /* v0.29 : profils qui avaient déjà des médailles : le cardio déjà noté est donné sans fête. */
    _c29(p) {
      if (!p.medals || p.medals.c29) return;
      const set = new Set(p.medals.seen);
      this.earned(p).forEach((m) => { if (CARDIO_FAMS.includes(m.fam)) set.add(m.id); });
      p.medals.seen = [...set];
      p.medals.c29 = true;
    },

    /* Première fois (profil d'avant les médailles) : ce qui est déjà mérité est donné d'un coup, sans fête par médaille. */
    init(p) {
      if (p.medals && Array.isArray(p.medals.seen)) return false;
      const got = this.earned(p).map((m) => m.id);
      p.medals = { seen: got, intro: got.length > 0, c29: true };
      return true;
    },
    fresh(p) {
      this.init(p);
      this._c29(p);
      const seen = new Set(p.medals.seen);
      return this.earned(p).filter((m) => !seen.has(m.id));
    },
    markSeen(p, ids) {
      this.init(p);
      const set = new Set(p.medals.seen);
      (ids || []).forEach((id) => { if (IDS.has(id)) set.add(id); });
      p.medals.seen = [...set];
    },

    normalize(raw) {
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.seen)) return null;
      return { seen: [...new Set(raw.seen.filter((id) => typeof id === 'string' && IDS.has(id)))], intro: !!raw.intro, c29: raw.c29 ? true : undefined,
        trophy: typeof raw.trophy === 'string' && /^\d{4}-\d{2}$/.test(raw.trophy) ? raw.trophy : undefined }; // dernier mois de trophées vu
    },

    /* ---------- Trophées du Club (lot 2) ----------
       Chiffres d'un mois envoyés dans sa fiche membre : séances, prévues, records, séances ensemble,
       série de semaines complètes à la fin du mois. Jamais le poids ni les charges. */
    monthStats(p, ym, today) {
      today = today || K.ui.today();
      const last = ym + '-' + String(daysIn(ym)).padStart(2, '0');
      const end = last < today ? last : today;
      const { ev, run, freq } = events(p, end);
      const inM = (d) => d.slice(0, 7) === ym;
      return {
        key: ym,
        sessions: ev.sessions.filter(inM).length,
        planned: Math.floor(freq * daysIn(ym) / 7),
        records: ev.records.filter(inM).length,
        together: ev.together.filter(inM).length,
        streak: run,
        cardio: ev.cardioMin.filter((x) => inM(x.date)).reduce((a, x) => a + x.min, 0) // v0.29 : minutes de cardio du mois
      };
    },
    prevMonth(ym) { const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); },
    TROPHIES: [
      ['regular', 'Le plus régulier', 'flame', (s) => s.sessions ? Math.min(1, s.sessions / Math.max(1, s.planned)) : 0, (v) => Math.round(v * 100) + ' % du plan'],
      ['streak', 'La plus longue série', 'calendar', (s) => s.sessions ? s.streak : 0, (v) => v + ' sem. complètes'],
      ['records', 'Le plus de records', 'trophy', (s) => s.records, (v) => v + ' record' + (v > 1 ? 's' : '')],
      ['together', 'Le plus de séances ensemble', 'users', (s) => s.together, (v) => v + ' séance' + (v > 1 ? 's' : '') + ' ensemble'],
      ['cardio', 'Le plus de cardio', 'heart-pulse', (s) => s.cardio, (v) => v + ' min de cardio']
    ],
    /* Trophées du mois ym pour une liste de membres [{ uid, pseudo, stats: { month, prevMonth } }].
       Même calcul sur tous les téléphones ; égalité = plusieurs gagnants ; il faut au moins 1. */
    trophies(members, ym) {
      const rows = (members || []).map((m) => {
        const st = m && m.stats ? [m.stats.month, m.stats.prevMonth].find((x) => x && x.key === ym) : null;
        if (!st) return null;
        const n = (v, hi) => { v = Number(v); return isFinite(v) && v >= 0 ? Math.min(v, hi) : 0; };
        return { uid: m.uid, pseudo: m.pseudo, s: { sessions: n(st.sessions, 62), planned: n(st.planned, 31), records: n(st.records, 999), together: n(st.together, 62), streak: n(st.streak, 520), cardio: n(st.cardio, 6000) } };
      }).filter(Boolean);
      return this.TROPHIES.map(([key, label, ico, val, fmt]) => {
        const best = rows.reduce((mx, r) => Math.max(mx, val(r.s)), 0);
        const win = best > 0 ? rows.filter((r) => val(r.s) === best) : [];
        return { key, label, ico, value: best > 0 ? fmt(best) : '', winners: win.map((r) => ({ uid: r.uid, pseudo: r.pseudo })) };
      }).filter((t) => t.winners.length);
    },

    /* Post du fil du Club (au toucher seulement). Rien sur le poids. */
    post(m) {
      return { type: 'medal', data: { id: m.id, title: m.title, tier: m.tier }, text: 'Médaille ' + TIERS[m.tier].toLowerCase() + ' : ' + m.title };
    }
  };
})();
