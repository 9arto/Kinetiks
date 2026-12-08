/* ============================================================================
   Kinetiks — ONGLET SCAN & STATS
   Entraînement (régularité, volume, séries par muscle, records, progression)
   puis corps (poids, IMC, métabolisme). Graphiques : js/charts.js.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.scanstats = {
  _ex: null, // exercice choisi pour la courbe de progression

  /* Lundi de la semaine d'une date AAAA-MM-JJ. */
  monday(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - (dt.getDay() + 6) % 7);
    const pad = (n) => String(n).padStart(2, '0');
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  },
  addDays(iso, n) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + n);
    const pad = (x) => String(x).padStart(2, '0');
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  },

  /* 8 dernières semaines : { week, count, volume, sets }. */
  weeks(p, n) {
    const cur = this.monday(K.ui.today());
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push({ week: this.addDays(cur, -7 * i), count: 0, volume: 0, sets: 0 });
    const idx = {};
    out.forEach((w, i) => { idx[w.week] = i; });
    p.sessions.forEach((s) => {
      const i = idx[this.monday(s.date)];
      if (i == null) return;
      const sm = K.sessions.summary(s);
      out[i].count++; out[i].volume += sm.volume; out[i].sets += sm.sets;
    });
    return out;
  },

  /* Semaines d'affilée (jusqu'à cette semaine ou la précédente) avec au moins une séance. */
  streak(p) {
    const set = new Set(p.sessions.map((s) => this.monday(s.date)));
    let w = this.monday(K.ui.today());
    if (!set.has(w)) w = this.addDays(w, -7);
    let n = 0;
    while (set.has(w)) { n++; w = this.addDays(w, -7); }
    return n;
  },

  /* Séries par muscle sur les 7 derniers jours (plus parlant qu'une semaine calendaire entamée). */
  musclesThisWeek(p) {
    const from = this.addDays(K.ui.today(), -6);
    const vol = {};
    p.sessions.filter((s) => s.date >= from).forEach((s) => s.items.forEach((it) => {
      const ex = K.exById[it.exId];
      if (!ex) return;
      const n = it.log.filter((l) => l.done).length;
      ex.m.forEach((m) => { vol[m] = (vol[m] || 0) + n; });
      ex.m2.forEach((m) => { vol[m] = (vol[m] || 0) + n * 0.5; });
    }));
    return vol;
  },

  /* Meilleur 1RM estimé de chaque séance pour un exercice. */
  progression(p, exId) {
    const pts = [];
    p.sessions.forEach((s) => {
      const it = s.items.find((x) => x.exId === exId);
      if (!it) return;
      let best = null;
      it.log.forEach((l) => {
        const e = K.sessions.e1rm(l.kg, l.reps);
        if (e && (!best || e > best.e)) best = { e, kg: l.kg, reps: l.reps };
      });
      if (best) pts.push({ label: K.ui.fmtDate(s.date).slice(0, 5), v: best.e, tip: K.ui.fmtDate(s.date) + ' : ' + K.ui.fmtNum(best.kg) + ' kg × ' + best.reps + ' → 1RM estimé ' + K.ui.fmtNum(best.e) + ' kg' });
    });
    return pts;
  },

  render(p) {
    const ui = K.ui;
    const esc = ui.esc;
    const kpi = (label, val, sub) =>
      '<div class="kpi-box"><div class="label-xs" style="margin:0;">' + label + '</div><div class="kpi-val">' + val + '</div><div class="note" style="margin:0;">' + sub + '</div></div>';

    const weeks = this.weeks(p, 8);
    const thisWeek = weeks[weeks.length - 1];
    const recs = K.sessions.records(p);
    const recList = Object.keys(recs).map((id) => Object.assign({ id }, recs[id])).sort((a, b) => b.e1rm - a.e1rm);

    let html = ''
      + '<p class="section-sub">Ton évolution, séance après séance.</p>'
      + '<div class="kpi-grid">'
      +   kpi('Cette semaine', thisWeek.count + ' / ' + p.freq, 'séances faites / prévues')
      +   kpi('Régularité', this.streak(p) + ' sem.', 'd\'affilée avec au moins 1 séance')
      +   kpi('Volume semaine', ui.fmtNum(thisWeek.volume / 1000, 1) + ' t', thisWeek.sets + ' séries validées')
      +   kpi('Séances', String(p.sessions.length), 'enregistrées au total')
      + '</div>';
    if (K.goalsUi) html += K.goalsUi.card(p); // objectifs chiffrés (v0.17.2)
    if (K.medalsUi) html += K.medalsUi.card(p); // médailles (v0.22)
    if (K.monthUi && p.sessions.length) html += '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:12px;" onclick="K.monthUi.open()">' + K.icon('calendar') + 'Bilan du mois</button>';

    if (!p.sessions.length) {
      html += '<div class="card empty-state"><div class="big">' + K.icon('chart-line') + '</div><div style="font-weight:700;">Pas encore de séance</div>'
        + '<p>Lance ta première séance depuis l\'écran Aujourd\'hui : volume, records et courbes de progression apparaîtront ici.</p>'
        + '<button type="button" class="btn-primary" style="margin-top:12px;" onclick="switchTab(\'seance\')">Aller à Séance</button></div>';
    } else {
      // Volume hebdomadaire
      html += '<div class="card"><div class="label-xs">Volume par semaine (tonnes soulevées)</div>'
        + K.charts.bars(weeks.map((w) => ({
          label: ui.fmtDate(w.week).slice(0, 5), v: Math.round(w.volume / 100) / 10,
          tip: 'Semaine du ' + ui.fmtDate(w.week).slice(0, 5) + ' : ' + ui.fmtNum(w.volume / 1000, 1) + ' t · ' + w.count + ' séance(s) · ' + w.sets + ' séries'
        })), { fmt: (v) => ui.fmtNum(v), hint: 'Touche une barre pour le détail' })
        + '<p class="note">Volume = charge × répétitions additionnées. Il doit monter doucement sur plusieurs semaines, pas forcément chaque semaine.</p></div>';

      // Séries par muscle cette semaine
      const vol = this.musclesThisWeek(p);
      const order = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos'];
      const max = Math.max(22, ...order.map((m) => vol[m] || 0));
      html += '<div class="card"><div class="label-xs">Séries par muscle (7 derniers jours)</div>'
        + order.map((m) => {
          const v = vol[m] || 0;
          return '<div class="vol-row"><span class="vol-name">' + K.MUSCLES[m] + '</span><span class="vol-track">'
            + '<span class="vol-zone" style="left:' + (10 / max * 100) + '%;width:' + (10 / max * 100) + '%;"></span>'
            + '<span class="vol-bar" style="width:' + Math.min(100, v / max * 100) + '%;"></span></span>'
            + '<span class="vol-val mono">' + ui.fmtNum(v) + '</span></div>';
        }).join('')
        + '<p class="note">Zone verte : 10 à 20 séries par muscle et par semaine, la fourchette la plus étudiée pour la prise de muscle (Schoenfeld 2017). Muscle secondaire = ½ série.</p></div>';

      // Progression par exercice
      if (recList.length) {
        const sel = this._ex && recs[this._ex] ? this._ex : recList[0].id;
        const pts = this.progression(p, sel);
        const opts = recList.map((r) => '<option value="' + esc(r.id) + '"' + (r.id === sel ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('');
        const first = pts[0], last = pts[pts.length - 1];
        const gain = pts.length >= 2 ? Math.round((last.v - first.v) / first.v * 1000) / 10 : null;
        html += '<div class="card"><div class="label-xs">Progression : force estimée (1RM)</div>'
          + '<select style="margin-bottom:10px;" onchange="K.tabs.scanstats.pickEx(this.value)">' + opts + '</select>'
          + K.charts.line(pts, { fmt: (v) => K.ui.fmtNum(v) })
          + (gain != null ? '<p class="note"><b style="color:var(--text);">' + (gain >= 0 ? '+' : '') + ui.fmtNum(gain) + ' %</b> depuis le ' + esc(first.label) + '. ' : '<p class="note">')
          + '1RM estimé = charge que tu pourrais soulever une seule fois, calculée depuis tes séries (formule d\'Epley). Ne cherche pas à le tester réellement.</p></div>';

        const nRec = this._allRec ? 30 : 5;
        html += '<div class="card"><div class="card-header" style="margin-bottom:4px;"><div class="label-xs" style="margin:0;">Records (meilleure série)</div>'
          + '<span class="tag">' + recList.length + '</span></div>'
          + recList.slice(0, nRec).map((r) => '<div class="list-row"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(r.name) + '</span>'
            + '<span class="mono" style="white-space:nowrap;text-align:right;"><b>' + ui.fmtNum(r.kg) + ' × ' + r.reps + '</b><br><span class="note" style="margin:0;">≈ ' + ui.fmtNum(r.e1rm) + ' kg · ' + ui.fmtDate(r.date).slice(0, 5) + '</span></span></div>').join('')
          + (recList.length > 5 ? '<button type="button" class="link-btn" style="width:100%;margin-top:6px;" onclick="K.tabs.scanstats._allRec=!K.tabs.scanstats._allRec;K.app.render()">'
            + (this._allRec ? 'Voir moins' : 'Voir tout (' + recList.length + ')') + '</button>' : '')
          + '</div>';
      }
    }

    if (K.cardioUi) html += K.cardioUi.recordsCard(p); // v0.29
    html += K.cardio.card(p);
    html += this.bodySection(p);
    return html;
  },

  bodySection(p) {
    const ui = K.ui;
    const m = K.profiles.metrics(p);
    const log = p.weightLog;
    const first = log.length ? log[0].kg : p.weight;
    const diff = Math.round((p.weight - first) * 10) / 10;
    // Tendance sur 4 semaines (kg/semaine), plus parlante que la pesée du jour.
    const cutoff = this.addDays(K.ui.today(), -28);
    const recent = log.filter((e) => e.date >= cutoff);
    let trend = '';
    if (recent.length >= 2) {
      const a = recent[0], b = recent[recent.length - 1];
      const days = (new Date(b.date) - new Date(a.date)) / 86400000;
      if (days >= 7) {
        const perWeek = Math.round((b.kg - a.kg) / days * 7 * 100) / 100;
        trend = (perWeek > 0 ? '+' : '') + ui.fmtNum(perWeek) + ' kg/sem sur 4 sem.';
      }
    }
    const kpi = (label, val, sub) =>
      '<div class="kpi-box"><div class="label-xs" style="margin:0;">' + label + '</div><div class="kpi-val">' + val + '</div><div class="note" style="margin:0;">' + sub + '</div></div>';
    const rows = log.slice().reverse().slice(0, 12).map((e) =>
      '<div class="list-row"><span class="mono">' + ui.fmtDate(e.date) + '</span>'
      + '<span style="display:flex;align-items:center;gap:10px;"><b class="mono">' + ui.fmtKg(e.kg) + ' kg</b>'
      + '<button type="button" class="btn-icon-close" aria-label="Supprimer" onclick="K.tabs.scanstats.removeWeight(\'' + e.date + '\')">' + K.icon('x') + '</button></span></div>'
    ).join('');

    return ''
      + '<h2 class="section-title" style="margin-top:22px;">Corps</h2>'
      + '<div class="kpi-grid">'
      +   kpi('Poids actuel', ui.fmtKg(p.weight) + ' kg', trend || log.length + ' pesée(s)')
      +   kpi('Depuis le début', (diff > 0 ? '+' : '') + ui.fmtKg(diff) + ' kg', log.length ? 'depuis le ' + ui.fmtDate(log[0].date) : '')
      +   kpi('IMC', String(m.bmi).replace('.', ','), 'repère grossier, ignore la masse musculaire')
      +   kpi('Métabolisme de base', m.bmr + ' kcal', 'au repos, estimation')
      + '</div>'
      + '<div class="card"><div class="label-xs">Courbe de poids</div>'
      +   K.charts.line(log.map((e) => ({ label: ui.fmtDate(e.date).slice(0, 5), v: e.kg, tip: ui.fmtDate(e.date) + ' : ' + ui.fmtKg(e.kg) + ' kg' })), { fmt: (v) => K.ui.fmtNum(v) })
      +   '<p class="note">Le poids varie de ±1 kg d\'un jour à l\'autre (eau, sel, repas) : regarde la tendance sur plusieurs semaines.</p>'
      + '</div>'
      + K.body.measuresCard(p)
      + K.body.photosCard()
      + '<div class="card">'
      +   '<div class="label-xs">Nouvelle pesée</div>'
      +   '<div class="grid-2" style="margin-bottom:10px;">'
      +     '<input id="wDate" type="date" value="' + ui.today() + '" max="' + ui.today() + '">'
      +     '<input id="wKg" type="text" inputmode="decimal" autocomplete="off" placeholder="Poids (kg)">'
      +   '</div>'
      +   '<button type="button" class="btn-primary" style="width:100%;" onclick="K.tabs.scanstats.addWeight()">Enregistrer la pesée</button>'
      +   '<p class="note">Conseil : pèse-toi le matin à jeun, dans les mêmes conditions.</p>'
      + '</div>'
      + '<div class="card"><details class="why"><summary>Historique des pesées (' + log.length + ')</summary>' + (rows || '<p class="note">Aucune pesée.</p>') + '</details></div>';
  },

  mounted(p) { K.body.mountPhotos(p); },

  pickEx(id) { this._ex = id; K.app.render(); },

  addWeight() {
    const p = K.profiles.active();
    const date = document.getElementById('wDate').value;
    const kg = K.profiles._num(document.getElementById('wKg').value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > K.ui.today()) { K.ui.toast('Date invalide.'); return; }
    if (!isFinite(kg) || kg < K.LIMITS.weight[0] || kg > K.LIMITS.weight[1]) { K.ui.toast('Poids : entre 35 et 250 kg.'); return; }
    K.profiles.logWeight(p.id, kg, date);
    K.ui.toast('Pesée enregistrée.');
    K.app.render();
  },

  removeWeight(date) {
    const p = K.profiles.active();
    if (p.weightLog.length <= 1) { K.ui.toast('Garde au moins une pesée.'); return; }
    if (!window.confirm('Supprimer la pesée du ' + K.ui.fmtDate(date) + ' ?')) return;
    K.profiles.removeWeight(p.id, date);
    K.app.render();
  }
};
