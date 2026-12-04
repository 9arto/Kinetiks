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

  /* Action à faire quand la fenêtre se ferme ou change de contenu (ex. couper la caméra). */
  onSheetClose(fn) { this._sheetHook = fn; },
  _runSheetHook() { const f = this._sheetHook; this._sheetHook = null; if (f) try { f(); } catch (e) {} },
  openSheet(html) {
    this._runSheetHook();
    document.getElementById('sheetContent').innerHTML = html;
    document.getElementById('sheetBackdrop').classList.add('open');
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
