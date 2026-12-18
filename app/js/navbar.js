/* ============================================================================
   Kinetiks — v0.36 : barre du bas qui se réduit au défilement, comme dans les applis
   d'Apple sous iOS 26. v0.36.1 (choix de Jérémy) : en descendant, elle RÉTRÉCIT en gardant
   tous ses onglets (plus de rond) ; en remontant ou en haut de page, elle reprend sa taille.
   La pastille « Repos / Séance en cours » descend un peu avec elle.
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
    on = !!(on && !document.body.classList.contains('live'));
    if (on === this.min) return;
    this.min = on;
    this._run = 0;
    document.body.classList.toggle('nav-min', on);
  },
  init() {
    window.addEventListener('scroll', () => {
      this.set(this.next(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
    }, { passive: true });
  }
};

if (typeof document !== 'undefined' && document.getElementById && document.getElementById('bottomNav')) K.navbar.init();
