/* ============================================================================
   Kinetiks — BILAN DU MOIS + MESSAGES DU CLUB (v0.17.3, logique sans affichage)
   - Bilan d'un mois : séances, semaines actives, temps, tonnage, records battus
     dans le mois, objectifs atteints. Proposé du 1er au 7 du mois suivant.
   - Messages du Club « objectif atteint » et « bilan du mois » : construits ici,
     envoyés seulement quand la personne touche le bouton. Le poids de corps
     n'est JAMAIS partagé (objectif de poids = « objectif de poids atteint »).
   Données : p.monthSeen = 'AAAA-MM' (dernier bilan proposé et vu).
   ============================================================================ */
window.K = window.K || {};

K.month = {
  SHOW_DAYS: 7,
  NAMES: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],

  /* 'AAAA-MM' du mois précédent (par rapport à une date AAAA-MM-JJ). */
  prev(today) {
    let y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)) - 1;
    if (m === 0) { m = 12; y--; }
    return y + '-' + String(m).padStart(2, '0');
  },
  label(ym) { return this.NAMES[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4); },

  summary(p, ym) {
    const ses = (p.sessions || []).filter((s) => s.date && s.date.slice(0, 7) === ym);
    let volume = 0, minutes = 0, sets = 0;
    const weeks = {};
    ses.forEach((s) => {
      const sm = K.sessions.summary(s);
      volume += sm.volume; minutes += sm.minutes; sets += sm.sets;
      const d = new Date(s.date + 'T12:00:00'), mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      weeks[mon.toISOString().slice(0, 10)] = 1;
    });
    // Records : meilleure série du mois au-dessus de tout ce qui précède le mois.
    const before = K.sessions.records({ sessions: (p.sessions || []).filter((s) => s.date < ym + '-01') });
    const during = K.sessions.records({ sessions: ses });
    const prs = Object.keys(during).filter((id) => !before[id] || during[id].e1rm > before[id].e1rm)
      .map((id) => ({ name: (K.exById && K.exById[id] ? K.exById[id].n : '') || during[id].name, kg: during[id].kg, reps: during[id].reps, e1rm: during[id].e1rm, first: !before[id] }))
      .filter((r) => !r.first) // un exercice fait pour la 1re fois n'est pas un « record »
      .sort((a, b) => b.e1rm - a.e1rm);
    const goals = (p.goals || []).filter((g) => g.doneAt && g.doneAt.slice(0, 7) === ym);
    return { ym, sessions: ses.length, weeks: Object.keys(weeks).length, volume: Math.round(volume), minutes, sets, prs, goals };
  },

  /* Bilan à proposer maintenant ('AAAA-MM') ou null. */
  due(p, today) {
    today = today || K.ui.today();
    if (Number(today.slice(8, 10)) > this.SHOW_DAYS) return null;
    const ym = this.prev(today);
    if (p.monthSeen && p.monthSeen >= ym) return null;
    return (p.sessions || []).some((s) => s.date && s.date.slice(0, 7) === ym) ? ym : null;
  },
  markSeen(p, ym) { if (!p.monthSeen || p.monthSeen < ym) p.monthSeen = ym; },

  /* ---------- Messages du Club (données seulement : nombres et textes courts) ---------- */
  monthPost(sum) {
    return { type: 'month', data: { month: sum.ym, sessions: sum.sessions, weeks: sum.weeks, minutes: sum.minutes, volume: sum.volume,
      prs: sum.prs.slice(0, 3).map((r) => ({ name: String(r.name).slice(0, 60), kg: r.kg, reps: r.reps })), goals: sum.goals.length } };
  },
  goalPost(g) {
    if (g.kind === 'lift') return { type: 'goal', data: { kind: 'lift', name: String(g.name).slice(0, 60), kg: g.kg, reps: g.reps } };
    return { type: 'goal', data: { kind: 'weight' } }; // jamais le poids
  }
};
