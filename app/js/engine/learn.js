/* ============================================================================
   Kinetiks — CE QUE L'APPLI APPREND DES SÉANCES (v0.15.1)
   Rien n'est appliqué tout seul : chaque constat devient une proposition dans
   Aujourd'hui (1 appui pour appliquer, « Plus tard », « Non »).
   - Note de fin de séance (s.rating : facile / correct / dur) : 3 « dur » de
     suite → 1 série de moins sur les secondaires et accessoires cette semaine ;
     3 « facile » → 1 série de plus sur les accessoires cette semaine.
   - Stagnation d'un exercice (1RM estimé qui ne monte plus sur 3 séances) →
     autre fourchette de répétitions ou variante.
   - Exercice sauté ou remplacé 3 fois sur les 5 dernières séances de ce jour
     (s.skipped) → le retirer ou le remplacer pour de bon.
   - Séances plus longues que prévu (s.planned) 4 fois de suite → raccourcir
     (temps par séance + rythme réel pris en compte : p.learn.pace).
   Données : p.learn = { no: {clé: date}, swaps: {exId: exId}, pace }.
   ============================================================================ */
window.K = window.K || {};

K.learn = {
  RATINGS: [['facile', 'Facile'], ['correct', 'Correcte'], ['dur', 'Dure']],

  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const idOk = (x) => typeof x === 'string' && /^[\w-]{1,80}$/.test(x);
    const no = {};
    Object.keys(r.no && typeof r.no === 'object' ? r.no : {}).filter(idOk).slice(-60).forEach((k) => { if (/^\d{4}-\d{2}-\d{2}$/.test(r.no[k])) no[k] = r.no[k]; });
    const swaps = {};
    Object.keys(r.swaps && typeof r.swaps === 'object' ? r.swaps : {}).filter(idOk).slice(-60).forEach((k) => { if (idOk(r.swaps[k])) swaps[k] = r.swaps[k]; });
    const pace = Number(r.pace);
    return { no, swaps, pace: isFinite(pace) && pace > 1 && pace <= 1.6 ? Math.round(pace * 100) / 100 : 1 };
  },
  data(p) { if (!p.learn || typeof p.learn !== 'object') p.learn = this.normalize(null); return p.learn; },
  /* Rythme réel : durée réelle / durée estimée (1 = estimation juste). */
  pace(p) { return (p && p.learn && p.learn.pace > 1) ? p.learn.pace : 1; },

  /* ---------- Enregistrement ---------- */
  rate(p, id, v) {
    const s = p.sessions.find((x) => x.id === id);
    if (!s || !this.RATINGS.some((r) => r[0] === v)) return false;
    s.rating = s.rating === v ? undefined : v;
    K.db.save();
    return true;
  },
  /* À la fin d'une séance : exercices prévus non faits (sautés ou remplacés).
     Seulement sans envie de la semaine qui change les séances, et hors exercices
     retirés pour tenir dans le temps. planned = liste des exId prévus. */
  skippedOf(s, planned) {
    const done = new Set(s.items.filter((it) => it.log.some((l) => l.done)).map((it) => it.exId));
    const cut = new Set((s.fit && s.fit.removedIds) || []);
    return planned.filter((id, i) => planned.indexOf(id) === i && !done.has(id) && !cut.has(id)).slice(0, 30);
  },
  /* Remplacement choisi par la personne (« Modifier cette séance ») : retenu pour la proposition. */
  noteSwap(p, from, to) {
    if (!from || !to || from === to) return;
    this.data(p).swaps[from] = to;
  },

  /* ---------- Constats ---------- */
  dismissed(p, key) { return !!(p.learn && p.learn.no && p.learn.no[key]); },
  dismiss(p, key) { this.data(p).no[key] = K.ui.today(); K.db.save(); },

  realMinutes(s) {
    if (!s.endedAt || !s.startedAt) return null;
    const m = (Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60000;
    return m > 5 && m < 240 ? m : null; // séance oubliée ouverte : ignorée
  },

  /* 3 dernières notes identiques (dur ou facile). */
  ratingTrend(p) {
    const rated = p.sessions.filter((s) => s.rating);
    const last = p.sessions.slice(-3);
    if (last.length < 3 || last.some((s) => !s.rating) || rated.length < 3) return null;
    const v = last[0].rating;
    if (v === 'correct' || !last.every((s) => s.rating === v)) return null;
    return { v, key: 'rate_' + v + '_' + last[2].id };
  },

  /* Exercices du programme qui ne progressent plus (3 dernières séances). */
  stalls(p) {
    if (!p.program || (K.deload && (K.deload.active(p) || K.deload.advice(p))) || (K.cycle && K.cycle.current(p))) return [];
    const inProg = {};
    p.program.days.forEach((d, di) => d.exercises.forEach((it, i) => { if (it.unit !== 's' && it.role !== 'power' && !inProg[it.exId]) inProg[it.exId] = { di, i, role: it.role, it }; }));
    const out = [];
    Object.keys(inProg).forEach((exId) => {
      const occ = [];
      for (let k = p.sessions.length - 1; k >= 0 && occ.length < 3; k--) {
        const s = p.sessions[k];
        if (s.deload || s.adapted) continue;
        const it = s.items.find((x) => x.exId === exId);
        if (!it) continue;
        let best = Math.max(0, ...it.log.filter((l) => l.done !== false && l.kg > 0 && l.reps > 0).map((l) => K.sessions.e1rm(l.kg, l.reps)));
        // v0.25 : poids du corps / élastique (sans charge) : on suit le total de répétitions.
        if (!best && !it.log.some((l) => l.kg > 0)) best = it.log.filter((l) => l.done !== false && l.reps > 0).reduce((a, l) => a + l.reps, 0);
        if (best) occ.unshift({ v: best, id: s.id });
      }
      if (occ.length < 3 || Math.max(occ[1].v, occ[2].v) > occ[0].v) return;
      const ex = K.exById[exId];
      if (!ex) return;
      out.push(Object.assign({ exId, name: ex.n, key: 'stall_' + exId + '_' + occ[2].id }, inProg[exId]));
    });
    const rank = { M: 1, S: 2, A: 3 };
    return out.filter((x) => !this.dismissed(p, x.key)).sort((a, b) => (rank[a.role] || 4) - (rank[b.role] || 4));
  },
  /* Nouvelle fourchette : on alterne lourd ↔ léger (8-12 → 5-8, 5-8 → 8-12). */
  newRange(it, p) {
    // v0.25 : jamais sous le minimum de l'âge (6 répétitions avant 18 ans).
    const floor = p && K.program && K.program.repFloor ? K.program.repFloor(p) : 3;
    if (it.max >= 9 && it.min - 3 >= floor) return { min: Math.max(floor, it.min - 3), max: Math.max(it.min, floor + 2) };
    if (it.max >= 9 && it.min > floor) return { min: floor, max: Math.max(it.min, floor + 2) };
    return { min: it.max, max: it.max + 4 };
  },

  /* Exercices du programme sautés ou remplacés 3 fois sur les 5 dernières séances du même jour. */
  skips(p) {
    if (!p.program) return [];
    const out = [];
    p.program.days.forEach((d, di) => {
      const last = p.sessions.filter((s) => s.dayId === d.id && Array.isArray(s.skipped)).slice(-5);
      if (last.length < 3) return;
      d.exercises.forEach((it, i) => {
        const n = last.filter((s) => s.skipped.includes(it.exId)).length;
        if (n < 3) return;
        const ex = K.exById[it.exId];
        if (!ex) return;
        const key = 'skip_' + it.exId + '_' + last[last.length - 1].id;
        if (this.dismissed(p, key) || out.some((o) => o.exId === it.exId)) return;
        const pref = K.exById[(p.learn && p.learn.swaps && p.learn.swaps[it.exId]) || ''];
        const alt = pref && !d.exercises.some((e) => e.exId === pref.id) ? pref : K.program.alternatives(p, d, i)[0] || null;
        out.push({ exId: it.exId, name: ex.n, di, i, n, of: last.length, alt: alt ? alt.id : null, altName: alt ? alt.n : null, chosen: !!(pref && alt === pref), key });
      });
    });
    return out;
  },

  /* 4 dernières séances plus longues que prévu (+15 % et +10 min). */
  tooLong(p) {
    const last = p.sessions.filter((s) => s.planned && this.realMinutes(s)).slice(-4);
    if (last.length < 4) return null;
    if (!last.every((s) => { const r = this.realMinutes(s); return r > s.planned * 1.15 && r - s.planned >= 10; })) return null;
    const real = last.reduce((a, s) => a + this.realMinutes(s), 0) / 4;
    const planned = last.reduce((a, s) => a + s.planned, 0) / 4;
    const key = 'long_' + last[3].id;
    if (this.dismissed(p, key)) return null;
    return { real: Math.round(real), planned: Math.round(planned), pace: Math.min(1.6, Math.round(this.pace(p) * real / planned * 100) / 100), key };
  },

  /* ---------- Propositions pour Aujourd'hui ---------- */
  suggestions(p) {
    const esc = K.ui.esc;
    const out = [];
    const no = (key) => ['Non', 'K.learn.no(\'' + key + '\')'];
    const tr = this.ratingTrend(p);
    if (tr && !this.dismissed(p, tr.key)) {
      out.push(tr.v === 'dur'
        ? { key: tr.key, ico: 'battery-medium', title: '3 séances dures de suite', text: 'On allège cette semaine : 1 série de moins sur les exercices secondaires et accessoires. Les principaux ne changent pas.', actions: [['Alléger cette semaine', 'K.learn.apply(\'' + tr.key + '\')', 1], no(tr.key)] }
        : { key: tr.key, ico: 'trending-up', title: '3 séances faciles de suite', text: 'Tu as de la marge : 1 série de plus sur les accessoires cette semaine.', actions: [['Ajouter cette semaine', 'K.learn.apply(\'' + tr.key + '\')', 1], no(tr.key)] });
    }
    const st = this.stalls(p)[0];
    if (st) {
      const r = this.newRange(st.it, p);
      const alt = K.program.alternatives(p, p.program.days[st.di], st.i)[0];
      out.push({ key: st.key, ico: 'chart-line', title: esc(st.name) + ' ne progresse plus',
        text: 'Même niveau sur tes 3 dernières séances. Changer de stimulus relance souvent la progression : ' + r.min + '-' + r.max + ' répétitions au lieu de ' + st.it.min + '-' + st.it.max + (alt ? ', ou ' + esc(alt.n) : '') + '.',
        actions: [['Passer à ' + r.min + '-' + r.max + ' reps', 'K.learn.apply(\'' + st.key + '\',\'range\')', 1]].concat(alt ? [['Changer d\'exercice', 'K.learn.apply(\'' + st.key + '\',\'swap\')']] : [], [no(st.key)]) });
    }
    const sk = this.skips(p)[0];
    if (sk) {
      out.push({ key: sk.key, ico: 'ban', title: esc(sk.name) + ' souvent pas fait',
        text: 'Sauté ou remplacé ' + sk.n + ' fois sur tes ' + sk.of + ' dernières séances ' + esc(p.program.days[sk.di].name) + '.' + (sk.alt ? (sk.chosen ? ' Tu l\'as remplacé par ' : ' Remplaçant possible : ') + esc(sk.altName) + '.' : ''),
        actions: (sk.alt ? [['Remplacer pour de bon', 'K.learn.apply(\'' + sk.key + '\',\'swap\')', 1]] : []).concat([['Le retirer', 'K.learn.apply(\'' + sk.key + '\',\'remove\')', sk.alt ? 0 : 1], no(sk.key)]) });
    }
    const lg = this.tooLong(p);
    if (lg) {
      const pr = K.program.prefs(p);
      const target = pr.minutes || K.program.MINUTES.filter((m) => m <= lg.planned + 2).pop() || K.program.MINUTES[0];
      out.push({ key: lg.key, ico: 'clock', title: 'Tes séances durent plus que prévu', text: 'En moyenne ' + lg.real + ' min au lieu de ' + lg.planned + ' sur les 4 dernières. Je peux en tenir compte pour qu\'elles tiennent en ' + target + ' min (exercices principaux gardés).',
        actions: [['Tenir en ' + target + ' min', 'K.learn.apply(\'' + lg.key + '\')', 1], no(lg.key)], target });
    }
    return out;
  },

  /* ---------- Appliquer une proposition ---------- */
  no(key) { this.dismiss(K.profiles.active(), key); K.ui.toast('D\'accord, je ne le propose plus.'); K.app.render(); },
  apply(key, how) {
    const p = K.profiles.active();
    const msg = this.applyTo(p, key, how);
    if (!msg) { K.ui.toast('Proposition plus valable.'); K.app.render(); return; }
    this.dismiss(p, key);
    K.ui.haptic();
    K.ui.toast(msg);
    K.app.render();
  },
  /* Sans interface (testable). Renvoie le message, ou null si rien n'a été fait. */
  applyTo(p, key, how) {
    if (/^rate_/.test(key)) {
      const tr = this.ratingTrend(p);
      if (!tr || tr.key !== key) return null;
      const prog = K.tweaks.effective(p);
      let n = 0;
      prog.days.forEach((d) => {
        const list = d.exercises.map((e) => {
          const x = Object.assign({}, e);
          if (tr.v === 'dur' && (x.role === 'S' || x.role === 'A') && x.sets > 2) { x.sets--; n++; }
          if (tr.v === 'facile' && x.role === 'A' && x.sets < 5) { x.sets++; n++; }
          return x;
        });
        K.tweaks.setEdit(p, d.id, list, 'week', 'user');
      });
      if (!n) return null;
      return tr.v === 'dur' ? 'Semaine allégée : ' + n + ' série(s) en moins.' : 'Cette semaine : ' + n + ' série(s) en plus.';
    }
    if (/^stall_/.test(key)) {
      const st = this.stalls(p).find((x) => x.key === key);
      if (!st) return null;
      if (how === 'swap') {
        const alt = K.program.alternatives(p, p.program.days[st.di], st.i)[0];
        if (!alt) return null;
        this.replaceEverywhere(p, st.exId, alt);
        return st.name + ' → ' + alt.n + '.';
      }
      const r = this.newRange(st.it, p);
      p.program.days.forEach((d) => d.exercises.forEach((it) => { if (it.exId === st.exId) { it.min = r.min; it.max = r.max; } }));
      p.program.customized = true;
      K.db.save();
      return st.name + ' : ' + r.min + '-' + r.max + ' répétitions.';
    }
    if (/^skip_/.test(key)) {
      const sk = this.skips(p).find((x) => x.key === key);
      if (!sk) return null;
      const d = p.program.days[sk.di];
      if (how === 'swap') {
        const alt = K.exById[sk.alt];
        if (!alt) return null;
        const it = d.exercises[sk.i];
        d.exercises[sk.i] = Object.assign({ exId: alt.id, role: it.role }, K.program.scheme(p, it.role, alt));
        p.program.customized = true;
        K.db.save();
        return sk.name + ' remplacé par ' + alt.n + '.';
      }
      if (d.exercises.length <= 2) return null;
      d.exercises.splice(sk.i, 1);
      p.program.customized = true;
      K.db.save();
      return sk.name + ' retiré de ' + d.name + '.';
    }
    if (/^long_/.test(key)) {
      const lg = this.tooLong(p);
      if (!lg || lg.key !== key) return null;
      const pr = K.program.prefs(p);
      const target = pr.minutes || K.program.MINUTES.filter((m) => m <= lg.planned + 2).pop() || K.program.MINUTES[0];
      p.prefs = K.program.normalizePrefs(Object.assign(pr, { minutes: target }));
      this.data(p).pace = lg.pace;
      K.db.save();
      return 'Séances prévues pour ' + target + ' min, à ton rythme réel.';
    }
    return null;
  },
  /* Remplace un exercice dans tout le programme (mêmes séries/répétitions qu'un exercice de ce rôle). */
  replaceEverywhere(p, exId, alt) {
    p.program.days.forEach((d) => d.exercises.forEach((it, i) => {
      if (it.exId !== exId || d.exercises.some((e) => e.exId === alt.id)) return;
      d.exercises[i] = Object.assign({ exId: alt.id, role: it.role }, K.program.scheme(p, it.role, alt));
    }));
    p.program.customized = true;
    K.db.save();
  }
};
