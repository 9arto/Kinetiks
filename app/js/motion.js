/* ============================================================================
   Kinetiks — PETITES ANIMATIONS (v0.18.7)
   Deux familles seulement :
   1. Réponse à un geste : chiffres qui défilent jusqu'à leur nouvelle valeur
      (et l'anneau qui va avec), série cochée qui se dessine, repos qui pulse.
   2. Moments de victoire, rares : bandeau « Nouveau record », « Objectif
      atteint », fin de séance qui se construit, semaine complète.
   Tout est coupé si l'iPhone demande « Réduire les animations ».
   Rien n'est enregistré dans les données du profil (mémoire de l'écran et,
   pour « déjà fêté », une petite clé locale).
   ============================================================================ */
window.K = window.K || {};

K.motion = {
  reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
  /* v0.34 : transition glissée entre deux états de l'écran (exercice suivant, série suivante,
     étape d'une fenêtre). dir = 'next' | 'prev' | 'set' | 'sheet' (règles CSS ::view-transition).
     Sans l'API (vieux iOS) ou avec « Réduire les animations » : mise à jour directe. */
  vt(fn, dir) {
    // Pas de glissement si quelque chose recouvre l'écran (fenêtre, accueil, célébration) : les éléments
    // qui glissent passeraient par-dessus le temps de l'animation.
    const over = document.querySelector('#sheetBackdrop.open, .onboarding.open, .k-win, .rest-sheet');
    if (!document.startViewTransition || this.reduced() || document.hidden || over) { fn(); return; }
    const root = document.documentElement;
    root.dataset.vt = dir || 'next';
    let t;
    try { t = document.startViewTransition(fn); } catch (e) { delete root.dataset.vt; fn(); return; }
    const end = () => { if (this._vt === t) { delete root.dataset.vt; this._vt = null; } };
    this._vt = t;
    t.finished.then(end, end);
  },

  /* ---------- Chiffres qui défilent ----------
     <b data-count="clé" data-v="12.5" data-dec="1" data-suf=" g">12,5 g</b>
     Animé seulement quand la valeur de la même clé change (pas au premier affichage). */
  _vals: {},
  fmt(x, dec, suf) { return (dec ? K.ui.fmtNum(x, dec) : Math.round(x).toLocaleString('fr-FR')) + (suf || ''); },
  countUp(el, from, to, dec, suf, ms, delay) {
    const run = () => {
      const t0 = performance.now(), d = ms || 600;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3);
        el.textContent = k >= 1 ? el.dataset.final || this.fmt(to, dec, suf) : this.fmt(from + (to - from) * e, dec, suf);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    el.dataset.final = el.textContent;
    el.textContent = this.fmt(from, dec, suf);
    if (delay) setTimeout(run, delay); else run();
  },
  counts(root) {
    const off = this.reduced();
    (root || document).querySelectorAll('[data-count]').forEach((el) => {
      const k = el.dataset.count, v = Number(el.dataset.v), dec = Number(el.dataset.dec || 0);
      const prev = this._vals[k];
      this._vals[k] = v;
      // L'anneau associé (même conteneur [data-ringbox]) suit le chiffre.
      const box = el.closest('[data-ringbox]'), arc = box && box.querySelector('circle[stroke-dashoffset]');
      const rk = k + '#r', to = arc ? arc.getAttribute('stroke-dashoffset') : null, from = this._vals[rk];
      this._vals[rk] = to;
      if (off || prev == null || !isFinite(prev) || !isFinite(v) || prev === v) return;
      this.countUp(el, prev, v, dec, el.dataset.suf || '');
      if (arc && from != null && from !== to) {
        arc.style.transition = 'none';
        arc.setAttribute('stroke-dashoffset', from);
        arc.getBoundingClientRect();
        arc.style.transition = 'stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)';
        arc.setAttribute('stroke-dashoffset', to);
      }
    });
  },
  /* Attributs à poser sur un chiffre animé. */
  attrs(key, v, dec, suf) {
    return ' data-count="' + K.ui.esc(key) + '" data-v="' + v + '"' + (dec ? ' data-dec="' + dec + '"' : '') + (suf ? ' data-suf="' + K.ui.esc(suf) + '"' : '');
  },

  /* ---------- « Déjà fêté » (une seule fois par record, objectif, semaine) ---------- */
  once(key) {
    const k = 'kinetiks_fete_' + key;
    try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); } catch (e) { if (this['_' + k]) return false; this['_' + k] = 1; }
    return true;
  },

  /* ---------- Bandeau de victoire (record, objectif) ----------
     Glisse depuis le haut, au-dessus de tout (même l'écran de repos), 4 s, toucher = fermer. */
  celebrate(title, line, sub, art) { // art : dessin à la place de la coupe (écusson de médaille)
    const esc = K.ui.esc;
    let el = document.getElementById('kWin');
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'kWin';
    el.className = 'k-win';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="k-win-ico' + (art ? ' k-win-art' : '') + '">' + (art || K.icon('trophy'))
      + (this.reduced() ? '' : '<span class="k-burst" aria-hidden="true">' + '<i></i>'.repeat(8) + '</span>') + '</span>'
      + '<span class="k-win-txt"><small>' + esc(title) + '</small><b>' + esc(line) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>';
    el.onclick = () => this._hideWin(el);
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    K.ui.haptic && K.ui.haptic();
    clearTimeout(this._winT);
    this._winT = setTimeout(() => this._hideWin(el), 4200);
  },
  _hideWin(el) {
    if (!el || !el.isConnected) return;
    el.classList.remove('in');
    setTimeout(() => el.remove(), this.reduced() ? 0 : 350);
  },

  /* ---------- Fin du repos : éclair orange discret ---------- */
  flash() {
    if (this.reduced()) return;
    const f = document.createElement('div');
    f.className = 'k-flash';
    f.setAttribute('aria-hidden', 'true');
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 700);
  },

  /* ---------- v0.27 : déplier, replier, reflet (réponse à un geste, 0,2 s) ---------- */
  _ease: 'cubic-bezier(.2,.8,.2,1)',
  _box(el) { const cs = getComputedStyle(el); return { h: el.offsetHeight + 'px', pt: cs.paddingTop, pb: cs.paddingBottom, mt: cs.marginTop, mb: cs.marginBottom }; },
  // L'élément vient d'apparaître : il se déroule de 0 à sa hauteur.
  expand(el) {
    if (!el || this.reduced() || !el.animate) return;
    const b = this._box(el);
    el.style.overflow = 'hidden';
    const a = el.animate([{ height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 },
      { height: b.h, paddingTop: b.pt, paddingBottom: b.pb, marginTop: b.mt, marginBottom: b.mb, opacity: 1 }], { duration: 220, easing: this._ease });
    a.onfinish = a.oncancel = () => { el.style.overflow = ''; };
  },
  // L'élément se replie jusqu'à 0, puis done() (qui le cache ou le retire).
  collapse(el, done) {
    if (!el || this.reduced() || !el.animate) { if (done) done(); return; }
    const b = this._box(el);
    el.style.overflow = 'hidden';
    const a = el.animate([{ height: b.h, paddingTop: b.pt, paddingBottom: b.pb, marginTop: b.mt, marginBottom: b.mb, opacity: 1 },
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }], { duration: 180, easing: this._ease, fill: 'forwards' });
    // Filet : si l'animation ne finit pas (page en arrière-plan), l'état final arrive quand même.
    let fin = false;
    const end = () => { if (fin) return; fin = true; if (done) done(); a.cancel(); el.style.overflow = ''; };
    a.onfinish = end; setTimeout(end, 400);
  },
  // Carte dépliable : une seule ouverte par liste ; les autres se replient en même temps.
  foldCard(card, onOpen) {
    if (!card) return false;
    const open = !card.classList.contains('open');
    const scope = card.parentNode || document;
    scope.querySelectorAll(':scope > .exo-fold.open').forEach((c) => {
      const b = c.querySelector('.exf-head');
      if (b) b.setAttribute('aria-expanded', 'false');
      this.collapse(c.querySelector('.exf-body'), () => c.classList.remove('open'));
    });
    if (open) {
      card.classList.add('open');
      const b = card.querySelector('.exf-head');
      if (b) b.setAttribute('aria-expanded', 'true');
      this.expand(card.querySelector('.exf-body'));
      if (onOpen) onOpen();
    }
    return open;
  },
  // <details> qui se déroule (historique) : onclick="K.motion.details(event, this.parentNode)" sur le <summary>.
  details(e, d) {
    const body = d && d.querySelector(':scope > div');
    if (!body || this.reduced() || !body.animate) return;
    e.preventDefault();
    if (d.open) this.collapse(body, () => { d.open = false; });
    else { d.open = true; this.expand(body); }
  },
  // Reflet orange bref sur ce qui vient d'être ajouté ou enregistré.
  glow(el, scroll) {
    if (!el) return;
    if (scroll && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: this.reduced() ? 'auto' : 'smooth' });
    if (this.reduced()) return;
    el.classList.remove('k-glow'); void el.offsetWidth; el.classList.add('k-glow');
    setTimeout(() => el.classList.remove('k-glow'), 1000);
  },
  fadeIn(el) {
    if (!el || this.reduced()) return;
    el.classList.remove('k-fade'); void el.offsetWidth; el.classList.add('k-fade');
  },

  /* ---------- v0.34 : un seul déroulé pour tout ce qui se replie ---------- */
  collapseAll(els, done) {
    els = els.filter(Boolean);
    if (!els.length || this.reduced()) { if (done) done(); return; }
    let n = els.length, fin = false;
    const one = () => { if (--n <= 0 && !fin) { fin = true; if (done) done(); } };
    els.forEach((el) => this.collapse(el, one));
  },
  expandAll(els) { els.filter(Boolean).forEach((el) => this.expand(el)); },
  // Bloc repliable redessiné par l'appli : bodySel = sélecteur du contenu à dérouler, juste après l'en-tête.
  // wasOpen : on replie d'abord en douceur, puis redraw() ; sinon redraw() puis on déroule le nouveau contenu.
  fold(headSel, wasOpen, redraw) {
    const scope = () => document.getElementById('sheetBackdrop').classList.contains('open') ? document.getElementById('sheetContent') : document.getElementById('app');
    const body = () => { const h = scope().querySelector(headSel); const b = h && h.nextElementSibling; return b && b.classList.contains('fold-body') ? b : null; };
    if (wasOpen) { this.collapseAll([body()], redraw); return; }
    redraw();
    this.expandAll([body()]);
  },
  // Tous les <details> de l'appli : ouverture et fermeture déroulées (au lieu d'un saut).
  initDetails() {
    document.addEventListener('click', (e) => {
      const sum = e.target.closest && e.target.closest('summary');
      const det = sum && sum.parentElement;
      if (!det || det.tagName !== 'DETAILS' || this.reduced()) return;
      const kids = () => Array.from(det.children).filter((c) => c !== sum);
      if (det.open) {
        e.preventDefault();
        this.collapseAll(kids(), () => { det.open = false; });
      } else setTimeout(() => this.expandAll(kids()), 0);
    }, true);
  },

  /* ---------- Fin de séance : les chiffres montent l'un après l'autre ---------- */
  summary(root) {
    if (!root || this.reduced()) return;
    root.querySelectorAll('[data-to]').forEach((el, i) => {
      this.countUp(el, 0, Number(el.dataset.to), Number(el.dataset.dec || 0), el.dataset.suf || '', 700, 120 + i * 160);
    });
  }
};
if (typeof document !== 'undefined' && document.addEventListener) K.motion.initDetails();
