/* ============================================================================
   Kinetiks — PETITS GRAPHIQUES SVG (sans bibliothèque externe)
   Une seule série par graphique (couleur d'accent), pas de double axe.
   Toucher un point ou une barre affiche sa valeur au-dessus du graphique.
   ============================================================================ */
window.K = window.K || {};

K.charts = {
  W: 320, H: 150, PAD: { l: 34, r: 10, t: 10, b: 22 },

  _scale(vals, zeroBase) {
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (zeroBase) lo = 0;
    if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
    const pad = (hi - lo) * 0.12;
    return { lo: zeroBase ? 0 : lo - pad, hi: hi + pad };
  },

  /* Graduations « rondes » (1, 2, 2,5 ou 5 × 10^n). */
  _ticks(sc) {
    const raw = (sc.hi - sc.lo) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
    const out = [];
    for (let v = Math.ceil(sc.lo / step) * step; v <= sc.hi + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000);
    return out;
  },

  _frame(sc, fmt) {
    const { W, H, PAD } = this;
    const y = (v) => PAD.t + (H - PAD.t - PAD.b) * (1 - (v - sc.lo) / (sc.hi - sc.lo));
    let g = '';
    this._ticks(sc).forEach((v) => {
      g += '<line x1="' + PAD.l + '" x2="' + (W - PAD.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="ch-grid"/>'
        + '<text x="' + (PAD.l - 5) + '" y="' + (y(v) + 3) + '" class="ch-ax" text-anchor="end">' + K.ui.esc(fmt(v)) + '</text>';
    });
    return { y, g };
  },

  _wrap(svg, hint) {
    return '<div class="chart-wrap"><div class="chart-tip">' + K.ui.esc(hint || 'Touche un point pour voir la valeur') + '</div>'
      + '<svg viewBox="0 0 ' + this.W + ' ' + this.H + '" class="chart" role="img">' + svg + '</svg></div>';
  },

  /* Courbe : points = [{ label, v, tip }] dans l'ordre du temps. */
  line(points, opts) {
    const o = opts || {};
    if (points.length < 2) return '<p class="note">Il faut au moins 2 mesures pour tracer une courbe.</p>';
    const { W, H, PAD } = this;
    const fmt = o.fmt || ((v) => K.ui.fmtNum(v));
    const hasGoal = o.goal != null && isFinite(o.goal); // ligne d'objectif (pointillés), dans l'échelle
    const sc = this._scale(points.map((p) => p.v).concat(hasGoal ? [o.goal] : []), false);
    const { y, g } = this._frame(sc, fmt);
    const x = (i) => PAD.l + (W - PAD.l - PAD.r) * (points.length === 1 ? 0.5 : i / (points.length - 1));
    const path = points.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    const area = path + ' L' + x(points.length - 1).toFixed(1) + ' ' + (H - PAD.b) + ' L' + x(0).toFixed(1) + ' ' + (H - PAD.b) + ' Z';
    const showDots = points.length <= 24;
    let marks = '';
    points.forEach((p, i) => {
      if (showDots || i === points.length - 1) marks += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="4" class="ch-dot"/>';
      marks += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="' + Math.max(8, (W - PAD.l - PAD.r) / points.length / 2) + '" class="ch-hit" data-tip="' + K.ui.esc(p.tip) + '" onclick="K.charts.tap(this)"/>';
    });
    const labels = '<text x="' + x(0) + '" y="' + (H - 6) + '" class="ch-ax" text-anchor="start">' + K.ui.esc(points[0].label) + '</text>'
      + '<text x="' + x(points.length - 1) + '" y="' + (H - 6) + '" class="ch-ax" text-anchor="end">' + K.ui.esc(points[points.length - 1].label) + '</text>';
    const goal = hasGoal ? '<line x1="' + PAD.l + '" x2="' + (W - PAD.r) + '" y1="' + y(o.goal) + '" y2="' + y(o.goal) + '" class="ch-goal"/>' : '';
    return this._wrap(g + '<path d="' + area + '" class="ch-area"/>' + goal + '<path d="' + path + '" class="ch-line"/>' + marks + labels, o.hint);
  },

  /* Barres : bars = [{ label, v, tip }]. Axe partant de zéro. */
  bars(bars, opts) {
    const o = opts || {};
    const { W, H, PAD } = this;
    const fmt = o.fmt || ((v) => K.ui.fmtNum(v));
    const sc = this._scale(bars.map((b) => b.v).concat([1]), true);
    const { y, g } = this._frame(sc, fmt);
    const slot = (W - PAD.l - PAD.r) / bars.length;
    const bw = Math.min(26, slot - 4);
    let marks = '';
    bars.forEach((b, i) => {
      const cx = PAD.l + slot * i + slot / 2;
      const top = y(b.v), base = H - PAD.b;
      const h = Math.max(0, base - top);
      if (h > 0) {
        const r = Math.min(4, h, bw / 2);
        // Coins arrondis en haut seulement, la barre reste posée sur l'axe.
        marks += '<path class="ch-bar' + (b.muted ? ' muted' : '') + '" d="M' + (cx - bw / 2) + ' ' + base + ' V' + (top + r) + ' Q' + (cx - bw / 2) + ' ' + top + ' ' + (cx - bw / 2 + r) + ' ' + top
          + ' H' + (cx + bw / 2 - r) + ' Q' + (cx + bw / 2) + ' ' + top + ' ' + (cx + bw / 2) + ' ' + (top + r) + ' V' + base + ' Z"/>';
      }
      marks += '<rect x="' + (PAD.l + slot * i) + '" y="' + PAD.t + '" width="' + slot + '" height="' + (H - PAD.t - PAD.b) + '" class="ch-hit" data-tip="' + K.ui.esc(b.tip) + '" onclick="K.charts.tap(this)"/>';
      if (bars.length <= 10 || i % 2 === bars.length % 2) {
        marks += '<text x="' + cx + '" y="' + (H - 6) + '" class="ch-ax" text-anchor="middle">' + K.ui.esc(b.label) + '</text>';
      }
    });
    return this._wrap(g + '<line x1="' + PAD.l + '" x2="' + (W - PAD.r) + '" y1="' + (H - PAD.b) + '" y2="' + (H - PAD.b) + '" class="ch-base"/>' + marks, o.hint);
  },

  tap(el) {
    const wrap = el.closest('.chart-wrap');
    wrap.querySelectorAll('.ch-hit.on').forEach((n) => n.classList.remove('on'));
    el.classList.add('on');
    wrap.querySelector('.chart-tip').textContent = el.getAttribute('data-tip');
    wrap.querySelector('.chart-tip').classList.add('active');
  }
};
