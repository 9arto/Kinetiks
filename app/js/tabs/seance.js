/* ============================================================================
   Kinetiks — ONGLET SÉANCE
   Étape 2 : minuteur de repos utilisable. Saisie des séries : étape 4.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.seance = {
  render() {
    const btn = (s, label) => '<button type="button" class="btn-secondary" onclick="K.timer.start(' + s + ')">' + label + '</button>';
    return ''
      + '<h1 class="section-title">Séance</h1>'
      + '<p class="section-sub">Suivi en direct de tes séries.</p>'
      + '<div class="card">'
      +   '<div class="label-xs">Minuteur de repos</div>'
      +   '<p class="note" style="margin:0 0 10px;">Lance un repos : le compte à rebours reste affiché en bas, même si tu changes d\'onglet.</p>'
      +   '<div class="grid-4">' + btn(60, '1:00') + btn(90, '1:30') + btn(120, '2:00') + btn(180, '3:00') + '</div>'
      + '</div>'
      + '<div class="card empty-state">'
      +   '<div class="big">🏋️</div>'
      +   '<div style="font-weight:700;">Saisie des séries</div>'
      +   '<p>Charges, répétitions, séries validées et historique arrivent à l\'étape 4.</p>'
      +   '<div style="margin-top:10px;"><span class="step-badge">ÉTAPE 4</span></div>'
      + '</div>';
  }
};
