/* ============================================================================
   Kinetiks — CHEF D'ORCHESTRE
   Démarrage, navigation entre onglets, changement de profil, Spotify,
   installation hors-ligne.
   ============================================================================ */
window.K = window.K || {};

K.state = { tab: 'today', selectedDay: null, minutes: undefined }; // null = jour du programme correspondant à aujourd'hui

K.app = {
  /* Onglets (v0.13). « Entraînement » regroupe le programme et la séance ; le profil est derrière le rond en haut à droite. */
  NAV: [['today', 'Aujourd\'hui', 'house'], ['programme', 'Entraînement', 'dumbbell'], ['nutrition', 'Nutrition', 'utensils'], ['scanstats', 'Progrès', 'chart-line'], ['club', 'Club', 'users']],
  TITLES: { programme: 'Entraînement', seance: 'Entraînement', nutrition: 'Nutrition', scanstats: 'Progrès', club: 'Club', profil: 'Mon profil' },
  /* v0.26 : Nutrition et Club peuvent être masqués dans le profil (rien n'est effacé). */
  navList(p) { return this.NAV.filter(([id]) => !(id === 'nutrition' || id === 'club') || K.shown(p, id)); },
  nav() {
    const el = document.getElementById('bottomNav');
    if (!el) return;
    const list = this.navList(K.profiles.active());
    const key = list.map((x) => x[0]).join(',');
    if (el.dataset.k === key && el.childElementCount) return;
    el.dataset.k = key;
    el.style.gridTemplateColumns = '';
    // v0.31 : barre en verre ; la capsule (.nav-lens) glisse sous l'onglet choisi.
    el.innerHTML = '<span class="nav-lens" aria-hidden="true"></span>' + list.map(([id, label, ico]) => '<button type="button" class="nav-btn" data-tab="' + id + '" aria-label="' + label + '" title="' + label + '" onclick="switchTab(\'' + id + '\')">' + K.icon(ico) + '</button>').join('');
  },
  lens() {
    const el = document.getElementById('bottomNav');
    const L = el && el.querySelector('.nav-lens');
    if (!L) return;
    const b = el.querySelector('.nav-btn.active');
    if (!b || !b.offsetWidth) { L.style.opacity = '0'; return; }
    // v0.36.1 : place en proportion de la barre (--i, --n dans style.css) : elle suit la barre quand elle rétrécit.
    const all = [...el.querySelectorAll('.nav-btn')], i = String(all.indexOf(b));
    const moved = L.classList.contains('ready') && L.dataset.i && L.dataset.i !== i;
    L.style.opacity = '1';
    L.dataset.i = i;
    L.style.setProperty('--i', i);
    L.style.setProperty('--n', String(all.length));
    if (moved) { L.classList.add('moving'); clearTimeout(this._lt); this._lt = setTimeout(() => L.classList.remove('moving'), 220); }
    if (!L.classList.contains('ready')) requestAnimationFrame(() => L.classList.add('ready'));
  },
  header(p) {
    const t = K.state.tab;
    // v0.31.2 : grand titre comme sur la maquette (la date en petit au-dessus d'« Aujourd'hui »)
    const title = t === 'today' ? 'Aujourd\'hui' : this.TITLES[t] || 'Kinetiks';
    const small = t === 'today' ? K.tabs.today.fmtLongDate(K.ui.today()).replace(/^./, (c) => c.toUpperCase()) : '';
    const tt = document.getElementById('topTitle');
    tt.innerHTML = (small ? '<small>' + small + '</small>' : '') + '<span class="tt-big">' + title + '</span>';
    // v0.33 : hauteur de la barre en grand (la page commence juste en dessous, rien ne saute en défilant)
    if (tt.offsetHeight) document.documentElement.style.setProperty('--tb-full', (tt.offsetHeight + 24) + 'px');
    if (!this._tsc) {
      // Le grand titre suit le doigt : réduit en continu sur les 50 premiers pixels de défilement (comme sur iPhone)
      this._tsc = true;
      let last = '';
      // v0.34.2 : si Safari sait animer selon le défilement (iOS 26), c'est le CSS seul qui anime (fluide, aucun calcul ici).
      // Sinon, la variable est posée sur la barre seulement (avant : sur toute la page, recalculée à chaque image → saccades).
      const css = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
      const bar = document.querySelector('.topbar');
      this._tk = () => { if (css || !bar) return; const k = Math.max(0, Math.min(1, window.scrollY / 50)).toFixed(3); if (k !== last) { last = k; bar.style.setProperty('--tk', k); } };
      if (!css) window.addEventListener('scroll', this._tk, { passive: true });
    }
    this._tk();
    const av = document.getElementById('avatarBtn');
    av.textContent = p ? p.name.charAt(0).toUpperCase() : 'K';
    av.classList.toggle('on', t === 'profil');
    av.setAttribute('aria-label', t === 'profil' ? 'Fermer mon profil' : 'Mon profil et réglages');
  },
  setShown(k, on) {
    const p = K.profiles.active();
    if (!p) return;
    p.show = Object.assign({ nutrition: true, club: true }, p.show, { [k]: !!on });
    K.db.save();
    K.ui.haptic();
    this.render();
    K.ui.toast(k === 'dayHealth' ? (on ? 'Pas et sommeil affichés' : 'Pas et sommeil masqués : rien n\'est effacé') : k === 'nutriTips' ? (on ? 'Conseils et repères affichés' : 'Conseils et repères masqués') : (k === 'nutrition' ? 'Onglet Nutrition ' : 'Onglet Club ') + (on ? 'affiché' : 'masqué : rien n\'est effacé'));
  },
  /* v0.34 : séance en cours, l'exercice ou la série change → glissement (K.motion.vt). */
  _liveKey(p) {
    const S = K.tabs.seance, s = p && p.activeSession;
    if (!s || K.state.tab !== 'seance' || K.state.liveList || !S || !S.focusIdx || !s.items || !s.items.length) return null;
    const i = S.focusIdx(s);
    return { i, j: s.items[i] ? S.setIdx(s, s.items[i]) : 0, id: s.id };
  },
  render() {
    const p = K.profiles.active();
    const k = this._liveKey(p), o = this._lk;
    this._lk = k;
    if (k && o && k.id === o.id && (k.i !== o.i || k.j !== o.j) && K.motion && K.motion.vt) {
      const jd = K.tabs.seance._justDone;
      K.motion.vt(() => { const S = K.tabs.seance, keep = S._justDone; S._justDone = jd; this._render(); S._justDone = keep; }, k.i > o.i ? 'next' : k.i < o.i ? 'prev' : 'set');
      return;
    }
    this._render();
  },
  _render() {
    const p = K.profiles.active();
    if (K.state.tab === 'nutrition' && p && !K.shown(p, 'nutrition')) K.state.tab = 'today';
    // Séance en cours : plein écran, sans en-tête ni onglets.
    // v0.35 : AVANT l'en-tête, qui mesure le titre (encore masqué en sortant de la séance, la page remontait trop haut).
    document.body.classList.toggle('live', !!(p && p.activeSession && K.state.tab === 'seance'));
    document.body.classList.toggle('live-focus', document.body.classList.contains('live') && !K.state.liveList);
    if (K.navbar && document.body.classList.contains('live')) K.navbar.set(false);
    this.nav();
    this.header(p);
    const navTab = K.state.tab === 'seance' ? 'programme' : K.state.tab;
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === navTab));
    this.lens();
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
      if (K.motion) K.motion.counts(app); // v0.18.7 : chiffres qui défilent
      if (K.timer) K.timer.sync();
      if (K.tips) K.tips.check(p); // v0.30.3 : astuce au premier usage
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

/* Rond du profil : ouvre le profil ; un 2e appui le ferme et revient à l'onglet d'avant. */
window.toggleProfile = () => {
  if (K.state.tab === 'profil') {
    const back = K.app._beforeProfile;
    switchTab(back && back !== 'profil' && K.tabs[back] ? back : 'today');
  } else {
    K.app._beforeProfile = K.state.tab;
    switchTab('profil');
  }
};

window.switchTab = (tab) => {
  if (!K.tabs[tab]) return;
  if (K.state.tab !== tab) K.ui.haptic();
  if (tab === 'programme') K.state.trainView = 'prog'; // l'onglet ouvre toujours le programme (calendrier : K.calUi.open)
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
    + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
    + '<div class="card" style="padding:4px 14px;">' + (rows || '<p class="note">Aucun profil.</p>') + '</div>'
    + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();openOnboarding(true);">' + K.icon('plus') + 'Nouveau profil</button>');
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

/* ----- Mise à jour de l'appli -----
   Quand une nouvelle version est publiée, le téléphone la télécharge en arrière-plan,
   puis un bandeau « Nouvelle version » propose de l'installer d'un geste. */
K.update = {
  reg: null,
  init() {
    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller;
    let reloaded = false;
    // La nouvelle version a pris la main (après « Mettre à jour ») : on recharge une fois.
    sw.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    sw.register('sw.js').then((reg) => {
      this.reg = reg;
      if (reg.waiting && sw.controller) this.show();
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) this.show(); });
      });
      // Vérifie s'il y a du nouveau au retour dans l'appli et toutes les 30 min.
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => {});
  },
  show() {
    if (document.getElementById('updateBar') || document.getElementById('fullBar')) return;
    const p = K.profiles.active();
    const bar = document.createElement('div');
    bar.id = 'updateBar';
    bar.className = 'update-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<div class="update-ico">' + K.icon('download') + '</div>'
      + '<div class="update-txt"><b>Nouvelle version</b>'
      + (p && p.activeSession ? '<span>Ta séance en cours est gardée.</span>' : '') + '</div>'
      + '<button type="button" class="btn-primary update-btn" onclick="K.update.apply()">Installer</button>'
      + '<button type="button" class="btn-icon-close" aria-label="Plus tard" onclick="K.update.later()">' + K.icon('x') + '</button>';
    document.body.appendChild(bar);
    document.body.classList.add('has-update'); // marge en bas : le bandeau ne cache plus la fin des pages
    requestAnimationFrame(() => bar.classList.add('show'));
  },
  apply() {
    const btn = document.querySelector('#updateBar .update-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Installation…'; }
    const w = this.reg && this.reg.waiting;
    if (w) w.postMessage('SKIP_WAITING');
    else location.reload();
    setTimeout(() => location.reload(), 4000); // filet de sécurité
  },
  later() {
    const bar = document.getElementById('updateBar');
    if (bar) bar.remove(); // reviendra au prochain lancement de l'appli (ou à la version suivante)
    document.body.classList.remove('has-update');
  }
};

/* ----- Mémoire pleine (v0.37) : bandeau qui reste tant que rien ne s'enregistre ----- */
K.storageAlert = {
  set(full) {
    if (typeof document === 'undefined' || !document.body) return;
    const old = document.getElementById('fullBar');
    if (!full) { if (old) { old.remove(); document.body.classList.remove('has-update'); } return; }
    if (old) return;
    if (K.update) K.update.later(); // un seul bandeau à la fois : celui-ci est plus urgent
    const bar = document.createElement('div');
    bar.id = 'fullBar';
    bar.className = 'update-bar full-bar';
    bar.setAttribute('role', 'alert');
    bar.innerHTML = '<div class="update-ico">' + K.icon('triangle-alert') + '</div>'
      + '<div class="update-txt"><b>Rien ne s\'enregistre</b><span>Mémoire pleine. Exporte avant de fermer l\'appli.</span></div>'
      + '<button type="button" class="btn-primary update-btn" onclick="K.backup.exportJSON()">Exporter</button>';
    document.body.appendChild(bar);
    document.body.classList.add('has-update');
    requestAnimationFrame(() => bar.classList.add('show'));
  }
};

/* ----- Démarrage ----- */
(function init() {
  K.db.load();
  K.app.render();
  if (!K.profiles.active()) window.openOnboarding(false);
  setTimeout(() => K.progShare.check(), 300); // lien « programme partagé » ouvert
  setTimeout(() => K.club.checkInvite(), 350); // lien d'invitation au Club
  window.addEventListener('hashchange', () => { K.progShare.check(); K.club.checkInvite(); });
  // v0.18.8 : retour dans l'appli → l'écran Aujourd'hui se remet à jour (nouveau jour, pas à mettre à jour).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || K.state.tab !== 'today') return;
    const sh = document.getElementById('sheetBackdrop');
    if (sh && sh.classList.contains('open')) return;
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    K.app.render();
  });

  if (!K.SafeStorage.persistent) {
    setTimeout(() => K.ui.toast('Navigation privée : rien ne sera gardé après fermeture.', 6000), 600);
  }

  // Demande au navigateur de ne pas effacer les données (pris en compte surtout si l'appli est installée).
  // Club déjà utilisé sur ce téléphone : on se reconnecte en arrière-plan (pour « en séance » et le partage).
  if (K.club.settings().used) K.club.boot();

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // Mode hors-ligne : uniquement quand l'appli est servie depuis un site (pas en double-clic sur le fichier).
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) K.update.init();
})();
