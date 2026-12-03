/* ============================================================================
   Kinetiks — ONGLET SCAN & STATS
   Étape 2 : repères du profil et suivi du poids. Graphiques : étape 5.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.scanstats = {
  render(p) {
    const ui = K.ui;
    const m = K.profiles.metrics(p);
    const log = p.weightLog;
    const first = log.length ? log[0].kg : p.weight;
    const diff = Math.round((p.weight - first) * 10) / 10;
    const diffTxt = (diff > 0 ? '+' : '') + ui.fmtKg(diff) + ' kg';
    const kpi = (label, val, sub) =>
      '<div class="kpi-box"><div class="label-xs" style="margin:0;">' + label + '</div><div class="kpi-val">' + val + '</div><div class="note" style="margin:0;">' + sub + '</div></div>';

    const rows = log.slice().reverse().slice(0, 12).map((e) =>
      '<div class="list-row"><span class="mono">' + ui.fmtDate(e.date) + '</span>'
      + '<span style="display:flex;align-items:center;gap:10px;"><b class="mono">' + ui.fmtKg(e.kg) + ' kg</b>'
      + '<button type="button" class="btn-icon-close" aria-label="Supprimer" onclick="K.tabs.scanstats.removeWeight(\'' + e.date + '\')">✕</button></span></div>'
    ).join('');

    return ''
      + '<h1 class="section-title">Scan & Stats</h1>'
      + '<p class="section-sub">Ton évolution, mesure après mesure.</p>'
      + '<div class="kpi-grid">'
      +   kpi('Poids actuel', ui.fmtKg(p.weight) + ' kg', log.length + ' pesée(s)')
      +   kpi('Depuis le début', diffTxt, log.length ? 'depuis le ' + ui.fmtDate(log[0].date) : '')
      +   kpi('IMC', String(m.bmi).replace('.', ','), 'repère grossier, ignore la masse musculaire')
      +   kpi('Métabolisme de base', m.bmr + ' kcal', 'au repos, estimation')
      + '</div>'
      + '<div class="card">'
      +   '<div class="label-xs">Nouvelle pesée</div>'
      +   '<div class="grid-2" style="margin-bottom:10px;">'
      +     '<input id="wDate" type="date" value="' + ui.today() + '" max="' + ui.today() + '">'
      +     '<input id="wKg" type="text" inputmode="decimal" autocomplete="off" placeholder="Poids (kg)">'
      +   '</div>'
      +   '<button type="button" class="btn-primary" style="width:100%;" onclick="K.tabs.scanstats.addWeight()">Enregistrer la pesée</button>'
      +   '<p class="note">Conseil : pèse-toi le matin à jeun, dans les mêmes conditions.</p>'
      + '</div>'
      + '<div class="card"><div class="label-xs">Historique</div>' + (rows || '<p class="note">Aucune pesée.</p>') + '</div>'
      + '<div class="card empty-state"><div class="big">📈</div><div style="font-weight:700;">Graphiques, records et volume</div>'
      +   '<p>Courbes et statistiques d\'entraînement arrivent à l\'étape 5.</p><div style="margin-top:10px;"><span class="step-badge">ÉTAPE 5</span></div></div>';
  },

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
