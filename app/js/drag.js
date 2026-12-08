/* ============================================================================
   Kinetiks — GLISSER POUR RÉORGANISER (v0.27)
   Une liste : <div data-drag="nom" data-arg="…"> dont les éléments portent
   data-drag-i="index" et contiennent un bouton .drag-handle (poignée).
   On appuie sur la poignée et on glisse : l'élément suit le doigt, les autres
   se décalent ; au lâcher, K.drag.handlers[nom](arg, de, vers) range la liste.
   Fonctionne au doigt (iPhone) et à la souris. La poignée ne fait pas défiler
   la page ni fermer la fenêtre du bas (.no-swipe).
   ============================================================================ */
window.K = window.K || {};

K.drag = {
  handlers: {},
  _s: null,

  start(item, y, id, capture) {
    const list = item && item.parentNode;
    if (!item || !list || !list.dataset.drag) return false;
    const items = [...list.children].filter((el) => el.hasAttribute('data-drag-i'));
    if (items.length < 2) return false;
    const from = items.indexOf(item);
    const rects = items.map((el) => el.getBoundingClientRect());
    const gap = items.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 8;
    const scroller = item.closest('.sheet-panel') || null;
    this._s = { id, list, items, item, from, to: from, rects, h: rects[from].height + gap, y0: y, dy: 0, scroller, sc0: this._scroll(scroller), raf: 0, lastY: y };
    if (capture && id != null) try { capture.setPointerCapture(id); } catch (err) { /* ancien navigateur */ }
    item.classList.remove('pressing');
    item.classList.add('dragging');
    item.style.transform = 'scale(1.03)';
    list.classList.add('drag-on');
    items.forEach((el) => { if (el !== item) el.style.transition = 'transform .15s ease'; });
    if (K.ui && K.ui.haptic) K.ui.haptic();
    this._loop();
    return true;
  },
  _scroll(sc) { return sc ? sc.scrollTop : window.scrollY; },
  // Défilement automatique près du haut ou du bas de l'écran (liste plus longue que l'écran).
  _loop() {
    const s = this._s;
    if (!s) return;
    const top = s.scroller ? s.scroller.getBoundingClientRect().top : 0;
    const bottom = s.scroller ? s.scroller.getBoundingClientRect().bottom : window.innerHeight;
    const zone = 70;
    let v = 0;
    if (s.lastY < top + zone) v = -Math.ceil((top + zone - s.lastY) / 6);
    else if (s.lastY > bottom - zone - 60) v = Math.ceil((s.lastY - (bottom - zone - 60)) / 6);
    if (v) { if (s.scroller) s.scroller.scrollTop += v; else window.scrollBy(0, v); this._place(); }
    s.raf = requestAnimationFrame(() => this._loop());
  },
  move(e) {
    const s = this._s;
    if (!s || e.pointerId !== s.id) return;
    e.preventDefault();
    s.lastY = e.clientY;
    this._place();
  },
  _place() {
    const s = this._s;
    const ds = this._scroll(s.scroller) - s.sc0;
    s.dy = s.lastY - s.y0 + ds;
    s.item.style.transform = 'translateY(' + s.dy + 'px) scale(1.03)';
    // Nouvelle place : d'après le centre de l'élément tiré.
    const r = s.rects[s.from];
    const mid = r.top + r.height / 2 + s.dy;
    // Place = nombre d'autres éléments dont le centre est au-dessus.
    let to = 0;
    s.rects.forEach((q, k) => { if (k !== s.from && mid > q.top + q.height / 2) to++; });
    s.to = to;
    s.items.forEach((el, k) => {
      if (k === s.from) return;
      let off = 0;
      if (s.from < to && k > s.from && k <= to) off = -s.h;
      if (s.from > to && k >= to && k < s.from) off = s.h;
      el.style.transform = off ? 'translateY(' + off + 'px)' : '';
    });
  },
  end(e, id) {
    const s = this._s;
    if (!s || (id !== undefined ? s.id !== id : (e && e.pointerId !== s.id))) return;
    this._noClick = Date.now(); // le toucher qui finit le glisser n'ouvre pas la carte
    cancelAnimationFrame(s.raf);
    this._s = null;
    const r0 = s.item.getBoundingClientRect(), name = s.list.dataset.drag, arg = s.list.dataset.arg;
    s.items.forEach((el) => { el.style.transform = ''; el.style.transition = ''; });
    s.item.classList.remove('dragging');
    s.list.classList.remove('drag-on');
    if (s.to !== s.from) {
      const fn = this.handlers[name];
      if (fn) fn(arg, s.from, s.to);
      if (K.ui && K.ui.haptic) K.ui.haptic();
    }
    this._settle(name, arg, s.to, r0);
  },
  // L'élément lâché se pose en douceur à sa place (la liste a pu être redessinée).
  _settle(name, arg, i, r0) {
    if (K.motion && K.motion.reduced()) return;
    const list = document.querySelector('[data-drag="' + name + '"]' + (arg != null ? '[data-arg="' + arg + '"]' : ''));
    const el = list && list.querySelector(':scope > [data-drag-i="' + i + '"]');
    if (!el || !el.animate) return;
    const dy = r0.top - el.getBoundingClientRect().top;
    el.animate([{ transform: 'translateY(' + dy + 'px) scale(1.03)', boxShadow: '0 10px 28px rgba(0,0,0,.35)' }, { transform: 'none', boxShadow: '0 0 0 rgba(0,0,0,0)' }],
      { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  },
  // Range un tableau : l'élément « from » passe à la place « to ».
  reorder(arr, from, to) {
    if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return arr;
    const [x] = arr.splice(from, 1);
    arr.splice(to, 0, x);
    return arr;
  },
  // Poignée : bouton à 44 × 44 (aussi touchable au doigt).
  handle(label) {
    return '<button type="button" class="drag-handle no-swipe" aria-label="' + K.ui.esc(label) + ' : appuyer et glisser pour déplacer">' + K.icon('grip-vertical') + '</button>';
  },
};

if (typeof document !== 'undefined' && document.addEventListener) {
  // 1) Poignée (éditeur de séance) : on glisse tout de suite.
  // 2) Liste « data-drag-press » (Entraînement) : sans poignée. Au doigt, appui long (0,35 s) sur le haut
  //    de la carte puis glisser ; un toucher simple ouvre la carte, un glissement rapide fait défiler.
  //    À la souris : appuyer et déplacer.
  const P = { t: 0, item: null, x: 0, y: 0, id: null };
  const pressItem = (t) => {
    const top = t.closest && t.closest('.exf-top');
    const item = top && top.closest('[data-drag-i]');
    return item && item.parentNode && item.parentNode.dataset.dragPress ? item : null;
  };
  const cancel = () => { clearTimeout(P.t); if (P.item) P.item.classList.remove('pressing'); P.item = null; };
  document.addEventListener('pointerdown', (e) => {
    const h = e.target.closest && e.target.closest('.drag-handle');
    if (h && (e.button === 0 || e.pointerType !== 'mouse')) {
      const item = h.closest('[data-drag-i]');
      if (K.drag.start(item, e.clientY, e.pointerId, h)) e.preventDefault();
      return;
    }
    if (e.pointerType === 'mouse' && e.button === 0) {
      const item = pressItem(e.target);
      if (item) { P.item = item; P.x = e.clientX; P.y = e.clientY; P.id = e.pointerId; }
    }
  });
  document.addEventListener('pointermove', (e) => {
    if (P.item && e.pointerId === P.id && !K.drag._s && Math.abs(e.clientY - P.y) > 6) {
      const item = P.item; cancel();
      K.drag.start(item, P.y, e.pointerId, item);
    }
    K.drag.move(e);
  }, { passive: false });
  document.addEventListener('pointerup', (e) => { cancel(); K.drag.end(e); });
  document.addEventListener('pointercancel', (e) => { cancel(); if (K.drag._s && K.drag._s.id !== 'touch') K.drag.end(e); });
  // Doigt : appui long.
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { cancel(); return; }
    const item = pressItem(e.target);
    if (!item) return;
    const t = e.touches[0];
    cancel();
    P.item = item; P.x = t.clientX; P.y = t.clientY;
    item.classList.add('pressing'); // la carte s'enfonce un peu : l'appui long est en cours
    P.t = setTimeout(() => { if (P.item) { const it = P.item; P.item = null; K.drag.start(it, P.y, 'touch'); } }, 350);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const s = K.drag._s;
    if (s) {
      e.preventDefault(); // pas de défilement pendant qu'on déplace
      if (s.id === 'touch') { s.lastY = e.touches[0].clientY; K.drag._place(); }
      return;
    }
    if (P.item) { const t = e.touches[0]; if (Math.abs(t.clientY - P.y) > 8 || Math.abs(t.clientX - P.x) > 8) cancel(); }
  }, { passive: false });
  const tEnd = () => { cancel(); if (K.drag._s && K.drag._s.id === 'touch') K.drag.end(null, 'touch'); };
  document.addEventListener('touchend', tEnd);
  document.addEventListener('touchcancel', tEnd);
  // Après un glisser, le « clic » qui suit n'ouvre pas la carte.
  document.addEventListener('click', (e) => {
    if (K.drag._noClick && Date.now() - K.drag._noClick < 400) { e.stopPropagation(); e.preventDefault(); K.drag._noClick = 0; }
  }, true);
  // Appui long : pas de menu « copier » ni de sélection de texte sur iPhone.
  document.addEventListener('contextmenu', (e) => { if (pressItem(e.target)) e.preventDefault(); });
}
