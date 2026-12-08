/* ============================================================================
   Kinetiks — CYCLES DE 4 À 6 SEMAINES (périodisation par blocs, simple)
   Proposé avec 1 bouton, jamais imposé (même logique que la semaine allégée).
   - Volume : 1 série de plus sur les exercices secondaires et accessoires.
   - Intensité : exercices principaux plus lourds (fourchette de répétitions
     baissée de 2, 30 s de repos en plus).
   - Allégée : dernière semaine, moitié des séries (voir engine/deload.js).
   À la fin : bilan, et pour les exercices principaux qui stagnent, une autre
   variante est proposée pour le cycle suivant.
   Preuves : la périodisation fait un peu mieux que pas de structure du tout
   pour la force (Williams 2017, méta-analyse), sans modèle clairement supérieur
   aux autres. L'essentiel reste la régularité et la progression des charges.
   ============================================================================ */
window.K = window.K || {};

(() => {
const PLANS = { 4: ['V', 'V', 'I', 'D'], 5: ['V', 'V', 'I', 'I', 'D'], 6: ['V', 'V', 'V', 'I', 'I', 'D'] };
const LABEL = { V: 'Volume', I: 'Intensité', D: 'Semaine allégée' };
const WHAT = {
  V: '1 série de plus sur les exercices secondaires et accessoires. Charges habituelles.',
  I: 'Exercices principaux plus lourds : 2 répétitions de moins par série, 30 s de repos en plus.',
  D: 'Moitié des séries, mêmes charges, loin de l\'échec : la fatigue retombe, la force remonte.'
};
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const monday = (iso) => { const d = parse(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return fmt(d); };
const today = () => (K.ui && K.ui.today ? K.ui.today() : fmt(new Date()));

K.cycle = {
  PLANS, LABEL, WHAT, monday,

  normalize(raw) {
    if (!raw || !ISO.test(raw.start || '') || !PLANS[raw.weeks]) return null;
    return { start: monday(raw.start), weeks: Number(raw.weeks), n: Math.max(1, Math.min(99, Number(raw.n) || 1)) };
  },

  /* Semaine en cours du cycle (0 = 1re) ; peut dépasser la fin. */
  index(p, date) {
    const c = p.cycle;
    if (!c) return null;
    return Math.floor((parse(monday(date || today())) - parse(c.start)) / (7 * 864e5) + 0.01);
  },
  /* Cycle en cours (ou null s'il n'y en a pas ou s'il est fini). */
  current(p, date) {
    const i = this.index(p, date);
    if (i == null || i < 0 || i >= p.cycle.weeks) return null;
    const ph = PLANS[p.cycle.weeks][i];
    return { i, week: i + 1, weeks: p.cycle.weeks, phase: ph, label: LABEL[ph], what: WHAT[ph], n: p.cycle.n };
  },
  phase(p, date) { const c = this.current(p, date); return c ? c.phase : null; },
  finished(p) { const i = this.index(p); return i != null && i >= p.cycle.weeks; },

  /* Proposer un cycle ? Après quelques séances, si aucun n'est en cours. */
  advice(p) {
    if (this.current(p)) return null;
    if (p.cycleDismissedWeek === monday(today())) return null;
    if (this.finished(p)) return { kind: 'next', n: p.cycle.n + 1 };
    if (p.sessions.filter((s) => !s.deload).length < 4) return null;
    return { kind: 'first', n: 1 };
  },

  start(p, weeks) {
    const n = p.cycle ? p.cycle.n + 1 : 1;
    p.cycle = { start: monday(today()), weeks: PLANS[weeks] ? weeks : 5, n };
    p.deload = null;
    K.db.save();
  },
  stop(p) { p.cycle = null; K.db.save(); },
  dismiss(p) { p.cycleDismissedWeek = monday(today()); K.db.save(); },

  /* Applique la phase à une séance qui démarre (la semaine allégée passe par K.deload). */
  apply(p, s) {
    const ph = this.phase(p);
    if (!ph) return;
    s.phase = ph;
    if (ph === 'V') {
      s.items.forEach((it) => {
        if (it.role === 'M' || it.role === 'power' || it.sets >= 6) return;
        it.sets++;
        const last = it.log[it.log.length - 1] || { kg: null, reps: it.min };
        it.log.push({ kg: last.kg, reps: last.reps, done: false });
      });
    } else if (ph === 'I') {
      s.items.forEach((it) => {
        if (it.role !== 'M' || it.unit === 's') return;
        it.min = Math.max(K.program && K.program.repFloor ? K.program.repFloor(p) : 3, it.min - 2); // v0.25 : 6 avant 18 ans
        it.max = Math.max(it.min, it.max - 2);
        it.rest = Math.min(300, it.rest + 30);
        it.log.forEach((l) => { if (l.reps != null) l.reps = Math.min(it.max, Math.max(it.min, l.reps)); });
      });
    }
  },

  /* Exercices principaux qui stagnent → variante proposée pour le cycle suivant. */
  swaps(p, stalledNames) {
    const prog = p.program;
    if (!prog || !stalledNames || !stalledNames.length) return [];
    const out = [];
    prog.days.forEach((day, di) => day.exercises.forEach((it, idx) => {
      const ex = K.exById[it.exId];
      if (!ex || it.role !== 'M' || !stalledNames.includes(ex.n)) return;
      const alt = K.program.alternatives(p, day, idx)[0];
      if (!alt) return;
      out.push({ di, idx, from: it.exId, to: alt.id, fromName: ex.n, toName: alt.n });
    }));
    // Même exercice sur plusieurs jours : même remplaçant partout.
    const first = {};
    return out.map((x) => { if (first[x.from]) { x.to = first[x.from].to; x.toName = first[x.from].toName; } else first[x.from] = x; return x; });
  },
  applySwaps(p, list) {
    list.forEach((x) => {
      const it = p.program.days[x.di] && p.program.days[x.di].exercises[x.idx];
      if (it && it.exId === x.from) it.exId = x.to;
    });
    if (list.length) p.program.customized = true;
    K.db.save();
  }
};
})();
