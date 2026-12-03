/* ============================================================================
   Kinetiks — SCHÉMA DES MUSCLES (corps de face et de dos)
   Muscles principaux en couleur pleine, muscles en soutien en couleur pâle.
   Formes : js/data/body_shapes.js (MuscleMap, licence MIT).
   ============================================================================ */
window.K = window.K || {};

K.bodymap = {
  BACK: ['dos', 'ischios', 'fessiers', 'lombaires', 'triceps', 'trapezes'],
  LOWER: ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'],
  _cls(primary, secondary) {
    const P = new Set(primary || []);
    const S = new Set((secondary || []).filter((m) => !P.has(m)));
    return (m) => (P.has(m) ? 'bm-p' : S.has(m) ? 'bm-s' : 'bm-n');
  },
  _view(v, cls, stroke) {
    const B = K.BODY_MM[v];
    return B.outline.map((d) => '<path class="bm-o" d="' + d + '"/>').join('')
      + B.muscles.map(([m, d]) => '<path class="' + cls(m) + '" stroke-width="' + stroke + '" d="' + d + '"/>').join('');
  },
  /* primary / secondary : listes de clés de K.MUSCLES. */
  svg(primary, secondary, height) {
    if (!K.BODY_MM) return '';
    const cls = this._cls(primary, secondary);
    return '<svg class="bodymap" viewBox="170 40 1384 1560" style="height:' + (height || 200) + 'px" role="img" aria-label="Muscles travaillés">'
      + this._view('front', cls, 3) + '<g transform="translate(700,0)">' + this._view('back', cls, 3) + '</g>'
      + '<text x="512" y="1590" text-anchor="middle">Face</text><text x="1212" y="1590" text-anchor="middle">Dos</text></svg>';
  },
  /* Vignette : une seule vue (face ou dos) recadrée sur la zone travaillée. */
  mini(primary, secondary) {
    if (!K.BODY_MM) return '';
    const pr = primary || [];
    const back = pr.filter((m) => this.BACK.includes(m)).length > pr.filter((m) => !this.BACK.includes(m)).length;
    const nLow = pr.filter((m) => this.LOWER.includes(m)).length;
    const vb = nLow && nLow === pr.length ? '232 640 560 560' : !nLow ? '222 180 580 580' : '182 120 660 1000';
    return '<svg class="bodymap" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;" aria-hidden="true">'
      + this._view(back ? 'back' : 'front', this._cls(primary, secondary), 4) + '</svg>';
  },
  legend(primary, secondary) {
    const esc = K.ui.esc;
    const name = (l) => l.map((m) => esc(K.MUSCLES[m] || m)).join(', ');
    const sec = (secondary || []).filter((m) => !(primary || []).includes(m));
    return '<div class="bm-legend"><span><i class="bm-dot bm-p"></i>Principaux : ' + name(primary || []) + '</span>'
      + (sec.length ? '<span><i class="bm-dot bm-s"></i>En soutien : ' + name(sec) + '</span>' : '') + '</div>';
  },
  forExercise(ex, height) {
    if (!ex || !ex.m) return '';
    return '<div class="bm-wrap">' + this.svg(ex.m, ex.m2, height) + this.legend(ex.m, ex.m2) + '</div>';
  },
  /* Muscles d'une séance : principaux = muscles principaux d'au moins un exercice. */
  forIds(ids, height) {
    const P = [], S = [];
    ids.forEach((id) => { const ex = K.exById[id]; if (!ex) return;
      ex.m.forEach((m) => { if (!P.includes(m)) P.push(m); });
      (ex.m2 || []).forEach((m) => { if (!S.includes(m)) S.push(m); }); });
    return P.length ? '<div class="bm-wrap">' + this.svg(P, S, height) + this.legend(P, S) + '</div>' : '';
  }
};
