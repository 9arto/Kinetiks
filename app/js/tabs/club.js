/* ============================================================================
   Kinetiks — ONGLET CLUB (reporté en fin de projet, décision du 03/12/2026)
   Le partage entre amis nécessite un serveur en ligne et des comptes.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.club = {
  render() {
    return ''
      + '<h1 class="section-title">Club</h1>'
      + '<p class="section-sub">S\'entraîner entre potes.</p>'
      + '<div class="card empty-state">'
      +   '<div class="big">🤝</div>'
      +   '<div style="font-weight:700;">Bientôt</div>'
      +   '<p>Planning partagé, amis à la salle et fil d\'actu demandent un petit serveur en ligne. Cette partie viendra une fois le reste de l\'appli bien rodé.</p>'
      +   '<div style="margin-top:10px;"><span class="step-badge">DERNIÈRE ÉTAPE</span></div>'
      + '</div>';
  }
};
