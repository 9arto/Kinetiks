/* ============================================================================
   Kinetiks — v0.36 : barre du bas qui se réduit au défilement, comme dans les applis
   d'Apple sous iOS 26. En descendant, elle devient un rond (icône de l'onglet ouvert) ;
   en remontant, en haut de page ou en touchant le rond, elle se rouvre.
   La pastille « Repos / Séance en cours » descend alors à côté du rond.
   Tout passe par la classe body.nav-min (dessin dans style.css). Rien n'est stocké.
   ============================================================================ */
window.K = window.K || {};

K.navbar = {
  TOP: 40, DOWN: 24, UP: 16, // px : zone du haut toujours ouverte, course pour réduire, course pour rouvrir
  min: false, _y: 0, _run: 0,

  /* Décision seule (testée sans navigateur) : y = position, max = bas de page. Rend true (réduite) ou false. */
  next(y, max) {
    const d = y - this._y;
    this._y = y;
    if (y <= this.TOP) { this._run = 0; return false; }
    if (y >= max - 1) { this._run = 0; return this.min; } // rebond élastique du bas de page : on ne change rien
    if (!d) return this.min;
    this._run = (d > 0) === (this._run > 0) ? this._run + d : d;
    if (this._run > this.DOWN) return true;
    if (this._run < -this.UP) return false;
    return this.min;
  },
  set(on) {
    const el = document.getElementById('bottomNav');
    const act = el && el.querySelector('.nav-btn.active');
    on = !!(on && act && !document.body.classList.contains('live')); // profil ouvert : aucun onglet choisi, la barre reste entière
    if (on === this.min) return;
    this.min = on;
    this._run = 0;
    document.body.classList.toggle('nav-min', on);
    el.querySelectorAll('.nav-btn').forEach((b) => b.setAttribute('aria-label', on && b === act ? 'Afficher les onglets' : b.title));
  },
  init() {
    window.addEventListener('scroll', () => {
      this.set(this.next(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    }, { passive: true });
    // Le rond rouvre la barre sans changer d'écran ni remonter la page.
    document.getElementById('bottomNav').addEventListener('click', (e) => {
      if (!this.min) return;
      e.stopPropagation(); e.preventDefault();
      K.ui.haptic();
      this.set(false);
    }, true);
  }
};

if (typeof document !== 'undefined' && document.getElementById && document.getElementById('bottomNav')) K.navbar.init();
