/* ============================================================================
   Kinetiks — SEMAINE ALLÉGÉE (« deload ») et RAPPEL DE SAUVEGARDE
   Semaine allégée conseillée quand :
   - 6 semaines d'entraînement d'affilée depuis la dernière semaine allégée, ou
   - au moins 2 exercices principaux stagnent (1RM estimé des 2 dernières
     séances pas meilleur que celui des 2 précédentes).
   Pendant la semaine allégée : moitié des séries, mêmes charges, RIR +2.
   Ces séances ne servent pas de base aux charges proposées ensuite.
   Base : pratique courante en périodisation ; les preuves sur le moment idéal
   sont limitées (Bell et coll. 2023), d'où une simple suggestion, jamais imposée.
   ============================================================================ */
window.K = window.K || {};

K.deload = {
  week() { return K.tabs.scanstats.monday(K.ui.today()); },
  active(p) { return !!(p.deload && p.deload.week === this.week()) || !!(K.cycle && K.cycle.phase(p) === 'D'); },

  /* Semaines d'affilée avec séance, depuis la dernière semaine allégée. */
  weeksInRow(p) {
    const ss = K.tabs.scanstats;
    const set = new Set(p.sessions.filter((s) => !s.deload).map((s) => ss.monday(s.date)));
    let w = ss.monday(K.ui.today());
    if (!set.has(w)) w = ss.addDays(w, -7);
    let n = 0;
    while (set.has(w) && (!p.lastDeloadWeek || w > p.lastDeloadWeek)) { n++; w = ss.addDays(w, -7); }
    return n;
  },

  /* Exercices principaux qui stagnent (noms). */
  stalled(p) {
    const from = K.tabs.scanstats.addDays(K.ui.today(), -42);
    const byEx = {};
    p.sessions.filter((s) => s.date >= from && !s.deload && (!p.lastDeloadWeek || s.date >= p.lastDeloadWeek)).forEach((s) => s.items.forEach((it) => {
      if (it.role !== 'M' || it.unit === 's') return;
      const best = Math.max(0, ...it.log.map((l) => K.sessions.e1rm(l.kg, l.reps)));
      if (best) (byEx[it.exId] = byEx[it.exId] || { name: it.name, v: [] }).v.push(best);
    }));
    return Object.values(byEx).filter((e) => {
      if (e.v.length < 4) return false;
      const v = e.v.slice(-4);
      return Math.max(v[2], v[3]) <= Math.max(v[0], v[1]);
    }).map((e) => e.name);
  },

  /* Conseil à afficher, ou null. */
  advice(p) {
    if (this.active(p) || p.deloadDismissedWeek === this.week()) return null;
    if (K.cycle && K.cycle.current(p)) return null; // le cycle prévoit déjà sa semaine allégée
    const n = this.weeksInRow(p);
    const st = this.stalled(p);
    if (st.length >= 2) return { why: 'Tu stagnes sur ' + st.slice(0, 3).join(', ') + '. Une semaine plus légère laisse la fatigue retomber : la force remonte souvent juste après.' };
    if (n >= (K.perso ? K.perso.deloadWeeks(p) : 6)) return { why: n + ' semaines d\'entraînement d\'affilée. Une semaine plus légère aide à récupérer (articulations, sommeil, motivation) avant de repartir.' };
    return null;
  },

  start(p) {
    p.deload = { week: this.week(), at: new Date().toISOString() };
    p.lastDeloadWeek = this.week();
    K.db.save();
  },
  stop(p) { p.deload = null; K.db.save(); },
  dismiss(p) { p.deloadDismissedWeek = this.week(); K.db.save(); },

  /* Applique l'allègement à une séance qui démarre. */
  apply(s) {
    s.deload = true;
    s.dayName += ' (allégée)';
    s.items.forEach((it) => {
      const n = Math.max(1, Math.ceil(it.sets / 2));
      it.sets = n;
      it.log = it.log.slice(0, n);
      it.up = false;
      it.rir = K.sessions.bumpRir(it.rir, 2);
      // Pas d'augmentation de charge pendant la semaine allégée.
      const last = K.sessions.last(K.profiles.active(), it.exId);
      if (last) {
        const kg = Math.max(...last.sets.map((l) => l.kg || 0));
        it.log.forEach((l) => { if (kg) l.kg = kg; });
      }
    });
  }
};

K.reminder = {
  /* Rappel d'export : seulement si on a des séances et aucune sauvegarde depuis 14 jours. */
  due(p) {
    if (!p || p.sessions.length < 3) return null;
    const d = K.db.data;
    const last = [d.lastExportAt, d.lastCloudBackupAt].filter(Boolean).map(Date.parse).sort().pop() || 0;
    const days = Math.floor((Date.now() - last) / 86400000);
    if (last && days < 14) return null;
    if (d.exportReminderAt && Date.now() - Date.parse(d.exportReminderAt) < 3 * 86400000) return null;
    return { days: last ? days : null };
  },
  later() { K.db.data.exportReminderAt = new Date().toISOString(); K.db.save(); K.app.render(); }
};
