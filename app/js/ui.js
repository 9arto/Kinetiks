/* ============================================================================
   Kinetiks — OUTILS D'AFFICHAGE (messages, panneau du bas, dates)
   ============================================================================ */
window.K = window.K || {};

K.ui = {
  /* Protège l'affichage : un nom comme "<script>" s'affiche tel quel, sans s'exécuter. */
  esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  _toastTimer: null,
  toast(msg, ms) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), ms || 2600);
  },

  /* v0.37 : message avec un bouton (« Annuler » après une suppression), 6 secondes. */
  toastAction(msg, label, fn, ms) {
    this.toast(msg, ms || 6000);
    const el = document.getElementById('toast');
    if (!el || !el.appendChild || !document.createElement) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-btn'; b.textContent = label;
    b.onclick = () => { clearTimeout(this._toastTimer); el.classList.remove('show'); fn(); };
    el.appendChild(b);
  },
  undo(msg, fn) { this.toastAction(msg, 'Annuler', fn); },
  /* Remet un élément supprimé à sa place dans sa liste (une seule fois). */
  putBack(list, item, i) {
    if (!list.some((x) => x.id === item.id)) list.splice(Math.min(i, list.length), 0, item);
    K.db.save(); K.app.render();
  },

  /* Action à faire quand la fenêtre se ferme ou change de contenu (ex. couper la caméra). */
  onSheetClose(fn) { this._sheetHook = fn; },
  _runSheetHook() { const f = this._sheetHook; this._sheetHook = null; if (f) try { f(); } catch (e) {} },
  openSheet(html, opts) {
    this._runSheetHook();
    const panel = document.querySelector('#sheetBackdrop .sheet-panel');
    const keep = opts && opts.keepScroll && panel ? panel.scrollTop : 0; // même fenêtre redessinée : on reste au même endroit
    const bd = document.getElementById('sheetBackdrop');
    const put = () => {
      document.getElementById('sheetContent').innerHTML = html;
      if (panel) { panel.classList.toggle('sheet-fit', !!(opts && opts.fit)); panel.classList.toggle('sheet-tall', !!(opts && opts.tall)); panel.scrollTop = keep; }
      bd.classList.add('open');
    };
    // v0.34 : fenêtre déjà ouverte et nouvel écran (pas un simple redessin) → la hauteur suit en douceur
    // et le nouveau contenu arrive en fondu glissé. Mise à jour immédiate (le code qui suit trouve ses champs).
    const swap = bd.classList.contains('open') && !(opts && opts.keepScroll) && panel && panel.animate && !(K.motion && K.motion.reduced());
    const h0 = swap ? panel.offsetHeight : 0;
    put();
    if (swap) {
      const h1 = panel.offsetHeight, ease = 'cubic-bezier(.2,.8,.2,1)';
      if (Math.abs(h1 - h0) > 2) panel.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 320, easing: ease });
      const c = document.getElementById('sheetContent');
      c.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: ease });
    }
  },
  closeSheet() {
    this._runSheetHook();
    document.getElementById('sheetBackdrop').classList.remove('open');
    document.getElementById('sheetContent').innerHTML = '';
  },

  /* Date du jour au format AAAA-MM-JJ (heure locale du téléphone). */
  today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  },
  fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  },
  /* Nombre avec virgule, sans zéro inutile : 76.4 → « 76,4 », 80 → « 80 ». */
  /* digits : décimales max (2 par défaut : 61,25 kg reste 61,25 ; 1 pour les tonnes). */
  fmtNum(n, digits) {
    const f = Math.pow(10, digits == null ? 2 : digits);
    return String(Math.round(n * f) / f).replace('.', ',');
  },
  fmtKg(n) {
    return (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
  },

  /* Petite vibration de confirmation. Android : API vibrate. iPhone (iOS 18+) :
     Safari n'a pas cette API, mais un interrupteur (« switch ») coché donne un
     retour haptique ; sans effet sur les versions plus anciennes. */
  haptic() {
    try {
      if (navigator.vibrate) { navigator.vibrate(12); return; }
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      label.style.display = 'none';
      label.appendChild(input);
      document.head.appendChild(label);
      label.click();
      label.remove();
    } catch (e) {}
  },

  /* Construit les <option> d'une liste déroulante. */
  /* Anneau de progression (0 à 1). Coché quand l'objectif est atteint. */
  ring(frac, size) {
    const f = Math.max(0, Math.min(1, frac || 0)), z = size || 54, r = z / 2 - 5, c = 2 * Math.PI * r, m = z / 2;
    return '<svg class="ring-svg" width="' + z + '" height="' + z + '" viewBox="0 0 ' + z + ' ' + z + '" aria-hidden="true">'
      + '<circle cx="' + m + '" cy="' + m + '" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="6"/>'
      + (f > 0 ? '<circle cx="' + m + '" cy="' + m + '" r="' + r + '" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(1) + '" transform="rotate(-90 ' + m + ' ' + m + ')"/>' : '')
      + (f >= 1 ? '<path d="M' + (m - 7) + ' ' + (m + 0.5) + 'l4.5 4.5 9-9" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '')
      + '</svg>';
  },
  options(map, selected) {
    return Object.keys(map).map((k) =>
      '<option value="' + K.ui.esc(k) + '"' + (String(k) === String(selected) ? ' selected' : '') + '>' + K.ui.esc(map[k]) + '</option>'
    ).join('');
  }
};

window.closeSheet = () => K.ui.closeSheet();

/* ---------- Fenêtre du bas : glisser vers le bas pour fermer ----------
   Depuis la petite barre du haut, ou n'importe où si la fenêtre est déjà
   tout en haut de son défilement. Les curseurs (range) et la carte de
   saisie ne déclenchent rien. */
(() => {
  const setup = () => {
    const back = document.getElementById('sheetBackdrop');
    const panel = back && back.querySelector('.sheet-panel');
    if (!panel) return;
    let y0 = 0, t0 = 0, dy = 0, armed = false, drag = false, fromHandle = false;
    const reset = (anim) => {
      panel.style.transition = anim ? 'transform .2s ease' : '';
      panel.style.transform = '';
      back.style.backgroundColor = '';
      if (anim) setTimeout(() => { panel.style.transition = ''; }, 220);
    };
    panel.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { armed = false; return; }
      const t = e.target;
      if (t.closest && t.closest('input[type=range], canvas, video, .no-swipe')) { armed = false; return; }
      y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; drag = false; armed = true;
      fromHandle = y0 - panel.getBoundingClientRect().top < 36;
    }, { passive: true });
    panel.addEventListener('touchmove', (e) => {
      if (!armed) return;
      dy = e.touches[0].clientY - y0;
      if (!drag) {
        if (dy < -4) { armed = false; return; }        // on remonte : défilement normal
        if (dy < 8) return;
        if (!fromHandle && panel.scrollTop > 0) { armed = false; return; } // la fenêtre défile d'abord
        drag = true;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // range le clavier
      }
      e.preventDefault();
      const d = Math.max(0, dy);
      panel.style.transform = 'translateY(' + d + 'px)';
      back.style.backgroundColor = 'rgba(0,0,0,' + Math.max(0.15, 0.6 - d / 800).toFixed(2) + ')';
    }, { passive: false });
    const end = () => {
      if (!armed) return;
      armed = false;
      if (!drag) return;
      const speed = dy / Math.max(1, Date.now() - t0); // px/ms
      if (dy > Math.min(140, panel.offsetHeight * 0.3) || (dy > 50 && speed > 0.6)) {
        panel.style.transition = 'transform .18s ease-in';
        panel.style.transform = 'translateY(100%)';
        setTimeout(() => { K.ui.closeSheet(); reset(false); }, 170);
      } else reset(true);
    };
    panel.addEventListener('touchend', end);
    panel.addEventListener('touchcancel', end);
  };
  if (typeof document === 'undefined') return; // tests node
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
