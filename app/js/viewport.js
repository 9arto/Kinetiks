/* ============================================================================
   Kinetiks — v0.30.2 : contournement d'un bug d'iOS 26 (appli installée).
   Après la fermeture du clavier, iOS garde parfois une fenêtre plus courte que l'écran
   (ex. 744 px au lieu de 812) : tout ce qui est collé en bas remonte et une bande vide
   apparaît (WebKit bug 297779, forums Apple 799216 / 800125). L'écran de séance se tasse
   alors (« affichage compacté »).
   Ici : en appli installée, sans clavier ouvert, si la fenêtre est nettement plus courte
   que l'écran (classe vp-fix, variable --vp-gap).
   v0.35 : avant, on étirait l'écran de séance jusqu'en bas, mais iOS ne DESSINE rien sous sa fenêtre
   trop courte : le bouton « Série faite » était coupé. Maintenant tout reste dans la partie dessinée,
   et la marge du bas (inutile, la bande vide suffit) est rendue au contenu.
   Rien n'est stocké ; sans le bug, rien ne change.
   ============================================================================ */
window.K = window.K || {};

K.viewport = {
  gap: 0,
  standalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  },
  typing() {
    const a = document.activeElement;
    return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
  },
  // Hauteur réelle de l'écran dans le sens actuel (l'appli installée occupe tout l'écran).
  screenH() {
    const s = window.screen || {};
    const big = Math.max(s.width || 0, s.height || 0), small = Math.min(s.width || 0, s.height || 0);
    return window.innerWidth > window.innerHeight ? small : big;
  },
  check() {
    const root = document.documentElement;
    let gap = 0;
    if (this.standalone() && !this.typing()) {
      const H = this.screenH(), h = window.innerHeight;
      // Écart crédible seulement (bande du bug : quelques dizaines à ~300 px).
      if (H && H - h > 20 && H - h < 400) gap = H - h;
      // v0.34.1 : seulement l'écran de séance (fait pour tenir sur un écran). Ailleurs, un bouton qui
      // disparaît en redessinant l'écran déclenche aussi « focusout » : la page remontait en haut.
      if (window.scrollY && document.body.classList.contains('live')) window.scrollTo(0, 0);
    }
    // Une tentative par fermeture du clavier : remettre l'écran en page aide parfois iOS à retrouver sa hauteur.
    if (gap && !this._kick) {
      this._kick = true;
      const run = document.querySelector('body.live .run');
      if (run) { run.style.display = 'none'; void document.body.offsetHeight; run.style.display = ''; this.later(); }
    }
    if (!gap) this._kick = false;
    if (gap === this.gap) return;
    this.gap = gap;
    root.classList.toggle('vp-fix', gap > 0);
    root.style.setProperty('--vp-gap', gap + 'px');
  },
  later() { clearTimeout(this._t); this._t = setTimeout(() => this.check(), 350); }
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const v = K.viewport;
  ['resize', 'orientationchange', 'pageshow', 'focus'].forEach((e) => window.addEventListener(e, () => v.later()));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => v.later());
  document.addEventListener('focusout', () => { v._kick = false; v.later(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) v.later(); });
  v.later();
}
