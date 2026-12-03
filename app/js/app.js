/* ============================================================================
   Kinetiks — CHEF D'ORCHESTRE
   Démarrage, navigation entre onglets, changement de profil, Spotify,
   installation hors-ligne.
   ============================================================================ */
window.K = window.K || {};

K.state = { tab: 'today', selectedDay: null, minutes: undefined }; // null = jour du programme correspondant à aujourd'hui

K.app = {
  render() {
    const p = K.profiles.active();
    const btn = document.getElementById('headerProfileBtn');
    btn.textContent = p ? p.name : 'Profil';
    const navTab = K.state.tab === 'programme' ? 'today' : K.state.tab; // le programme s'ouvre depuis « Aujourd'hui »
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === navTab));
    const app = document.getElementById('app');
    if (!p) { app.innerHTML = ''; return; }
    const tab = K.tabs[K.state.tab] || K.tabs.today;
    try {
      app.innerHTML = tab.render(p);
      // Petite apparition au changement d'onglet seulement (pas à chaque mise à jour de l'écran).
      clearTimeout(this._animT);
      if (this._lastTab !== K.state.tab) {
        app.classList.remove('tab-enter'); void app.offsetWidth; app.classList.add('tab-enter');
        this._animT = setTimeout(() => app.classList.remove('tab-enter'), 450);
      } else app.classList.remove('tab-enter');
      this._lastTab = K.state.tab;
      if (tab.mounted) tab.mounted(p);
    } catch (e) {
      // Un onglet en erreur ne doit pas bloquer toute l'appli.
      console.error(e);
      app.innerHTML = '<div class="card error-box">Cet écran a rencontré un problème. Les autres onglets fonctionnent. (' + K.ui.esc(e.message) + ')</div>';
    }
  },

  selectDay(i) {
    K.state.selectedDay = i;
    this.render();
  }
};

window.switchTab = (tab) => {
  if (!K.tabs[tab]) return;
  if (K.state.tab !== tab) K.ui.haptic();
  K.state.tab = tab;
  K.app.render();
  window.scrollTo(0, 0);
};

window.openProfileSwitcher = () => {
  const active = K.profiles.active();
  const esc = K.ui.esc;
  const rows = K.profiles.list().map((p) =>
    '<div class="profile-row' + (active && p.id === active.id ? ' active' : '') + '">'
    + '<div class="profile-avatar">' + esc(p.name.charAt(0).toUpperCase()) + '</div>'
    + '<div style="flex:1;min-width:0;"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.name) + (p.isDemo ? ' <span class="tag tag-green">Démo</span>' : '') + '</div>'
    + '<div class="note" style="margin:0;">' + esc(K.OPTIONS.style[p.style].split(' (')[0]) + ' · ' + p.freq + ' j/sem</div></div>'
    + (active && p.id === active.id
        ? '<span class="tag tag-accent">actif</span>'
        : '<button type="button" class="btn-secondary" onclick="K.app.switchProfile(\'' + p.id + '\')">Choisir</button>')
    + '</div>'
  ).join('');
  K.ui.openSheet(''
    + '<div class="card-header"><div class="section-title" style="margin:0;">Profils</div>'
    + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
    + '<div class="card" style="padding:4px 14px;">' + (rows || '<p class="note">Aucun profil.</p>') + '</div>'
    + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();openOnboarding(true);">＋ Nouveau profil</button>');
};

K.app.switchProfile = (id) => {
  K.profiles.setActive(id);
  K.state.selectedDay = null;
  K.ui.closeSheet();
  K.app.render();
  K.ui.toast('Profil : ' + K.profiles.active().name);
};

/* Sur iPhone, ce lien ouvre l'appli Spotify si elle est installée, sinon le lecteur web. */
window.openSpotify = () => {
  window.open('https://open.spotify.com/', '_blank', 'noopener');
};

/* ----- Démarrage ----- */
(function init() {
  K.db.load();
  K.app.render();
  if (!K.profiles.active()) window.openOnboarding(false);
  setTimeout(() => K.progShare.check(), 300); // lien « programme partagé » ouvert
  window.addEventListener('hashchange', () => K.progShare.check());

  if (!K.SafeStorage.persistent) {
    setTimeout(() => K.ui.toast('Navigation privée : rien ne sera gardé après fermeture.', 6000), 600);
  }

  // Demande au navigateur de ne pas effacer les données (pris en compte surtout si l'appli est installée).
  // Club déjà utilisé sur ce téléphone : on se reconnecte en arrière-plan (pour « en séance » et le partage).
  if (K.club.settings().used) K.club.boot();

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // Mode hors-ligne : uniquement quand l'appli est servie depuis un site (pas en double-clic sur le fichier).
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // Nouvelle version installée : on recharge une fois pour l'utiliser tout de suite
    // (sauf pendant une séance, pour ne pas couper la saisie : ce sera au prochain lancement).
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const p = K.profiles.active();
      if (!hadController || reloaded || (p && p.activeSession)) return;
      reloaded = true;
      location.reload();
    });
  }
})();
