/* ============================================================================
   Kinetiks — DÉFIS ENTRE AMIS (Club)
   Un défi = { id, title, metric: 'sessions'|'volume', mode: 'each'|'team',
               target, start, end (AAAA-MM-JJ), createdBy, createdAt }
   - each : chacun vise l'objectif (ex. 12 séances en décembre).
   - team : on additionne tout le club (ex. 100 t de volume cumulé).
   Chaque membre calcule SA progression sur son téléphone (séances du profil lié)
   et l'envoie dans sa fiche membre (members/{uid}.challenges[id]). Rien d'autre.
   ============================================================================ */
window.K = window.K || {};

K.challenges = {
  METRICS: { sessions: { label: 'séances', fmt: (v) => String(v) }, volume: { label: 'tonnes', fmt: (v) => K.ui.fmtNum(v / 1000, 1) } },
  MONTHS: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],

  period(kind, today) {
    today = today || K.ui.today();
    if (kind === 'week') {
      const mon = K.tabs.scanstats.monday(today);
      return { start: mon, end: K.nutrition.addDays(mon, 6), label: 'cette semaine' };
    }
    const [y, m] = today.split('-').map(Number);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const mm = String(m).padStart(2, '0');
    return { start: y + '-' + mm + '-01', end: y + '-' + mm + '-' + String(last).padStart(2, '0'), label: 'en ' + this.MONTHS[m - 1] };
  },

  /* Modèles proposés (objectif ajustable). */
  templates(p, today) {
    const month = this.period('month', today);
    const week = this.period('week', today);
    const freq = (p && p.freq) || 3;
    return [
      { key: 'month_sessions', metric: 'sessions', mode: 'each', target: freq * 4, period: month, title: (n) => n + ' séances ' + month.label },
      { key: 'week_sessions', metric: 'sessions', mode: 'each', target: freq, period: week, title: (n) => n + ' séances ' + week.label },
      { key: 'month_volume', metric: 'volume', mode: 'team', target: 50000, period: month, title: (n) => K.ui.fmtNum(n / 1000) + ' tonnes à plusieurs ' + month.label }
    ];
  },

  /* Valeur d'un profil sur la période du défi (calculée sur le téléphone). */
  value(p, ch) {
    if (!p) return 0;
    const list = (p.sessions || []).filter((s) => s.date >= ch.start && s.date <= ch.end);
    if (ch.metric === 'sessions') return list.length;
    return list.reduce((a, s) => a + K.sessions.summary(s).volume, 0);
  },

  /* Nettoyage d'un défi lu sur le serveur (données d'autres personnes). */
  normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null);
    const start = date(raw.start), end = date(raw.end);
    if (!start || !end || end < start || !this.METRICS[raw.metric]) return null;
    const target = Math.round(Number(raw.target));
    if (!isFinite(target) || target <= 0 || target > 10000000) return null;
    return { id: String(raw.id || ''), title: String(raw.title || '').slice(0, 60), metric: raw.metric, mode: raw.mode === 'team' ? 'team' : 'each',
      target, start, end, createdBy: String(raw.createdBy || ''), createdAt: Number(raw.createdAt) || 0 };
  },
  active(list, today) { today = today || K.ui.today(); return list.filter((c) => c.end >= today && c.start <= today).sort((a, b) => a.end.localeCompare(b.end)); },
  ended(list, today) { today = today || K.ui.today(); return list.filter((c) => c.end < today).sort((a, b) => b.end.localeCompare(a.end)).slice(0, 3); },
  /* Défis dont on doit envoyer la progression (en cours ou finis depuis moins de 7 jours). */
  tracked(list, today) { today = today || K.ui.today(); const lim = K.nutrition.addDays(today, -7); return list.filter((c) => c.end >= lim && c.start <= today); },

  /* Classement : [{ uid, pseudo, v, done }] ; myVal remplace la valeur serveur pour soi (plus à jour). */
  standings(ch, members, myUid, myVal) {
    const rows = members.map((m) => ({ uid: m.uid, pseudo: m.pseudo || '…',
      v: m.uid === myUid && myVal != null ? myVal : Math.max(0, Number(m.challenges && m.challenges[ch.id]) || 0) }));
    if (myUid && myVal != null && !rows.some((r) => r.uid === myUid)) rows.push({ uid: myUid, pseudo: 'Moi', v: myVal });
    rows.forEach((r) => { r.done = ch.mode === 'each' && r.v >= ch.target; });
    rows.sort((a, b) => b.v - a.v);
    const total = rows.reduce((a, r) => a + r.v, 0);
    return { rows, total, teamDone: ch.mode === 'team' && total >= ch.target };
  },
  daysLeft(ch, today) {
    today = today || K.ui.today();
    return Math.max(0, Math.round((new Date(ch.end + 'T12:00:00Z') - new Date(today + 'T12:00:00Z')) / 86400000));
  }
};
