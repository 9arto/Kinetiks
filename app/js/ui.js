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

  openSheet(html) {
    document.getElementById('sheetContent').innerHTML = html;
    document.getElementById('sheetBackdrop').classList.add('open');
  },
  closeSheet() {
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
  fmtNum(n) {
    return String(Math.round(n * 10) / 10).replace('.', ',');
  },
  fmtKg(n) {
    return (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
  },

  /* Construit les <option> d'une liste déroulante. */
  options(map, selected) {
    return Object.keys(map).map((k) =>
      '<option value="' + K.ui.esc(k) + '"' + (String(k) === String(selected) ? ' selected' : '') + '>' + K.ui.esc(map[k]) + '</option>'
    ).join('');
  }
};

window.closeSheet = () => K.ui.closeSheet();
