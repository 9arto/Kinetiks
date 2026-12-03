/* ============================================================================
   Kinetiks — SCHÉMA DES MUSCLES (corps de face et de dos)
   Muscles principaux en couleur pleine, muscles en soutien en couleur pâle.
   Formes : js/data/body_shapes.js (react-body-highlighter, licence MIT).
   ============================================================================ */
window.K = window.K || {};

K.bodymap = {
  /* primary / secondary : listes de clés de K.MUSCLES. */
  svg(primary, secondary, height) {
    const B = K.BODY_SHAPES;
    if (!B) return '';
    const P = new Set(primary || []);
    const S = new Set((secondary || []).filter((m) => !P.has(m)));
    const fig = (list, dx) => '<g transform="translate(' + dx + ',0)">' + list.map(([m, pts]) =>
      '<polygon class="' + (P.has(m) ? 'bm-p' : S.has(m) ? 'bm-s' : m ? 'bm-n' : 'bm-o') + '" points="' + pts + '"/>').join('') + '</g>';
    return '<svg class="bodymap" viewBox="0 0 210 212" style="height:' + (height || 200) + 'px" role="img" aria-label="Muscles travaillés">'
      + fig(B.front, 0) + fig(B.back, 110)
      + '<text x="50" y="210" text-anchor="middle">Face</text><text x="160" y="210" text-anchor="middle">Dos</text></svg>';
  },
  /* Vignette : une seule vue (face ou dos) recadrée sur la zone travaillée. */
  mini(primary, secondary) {
    const B = K.BODY_SHAPES;
    if (!B) return '';
    const P = new Set(primary || []);
    const S = new Set((secondary || []).filter((m) => !P.has(m)));
    const backSet = ['dos', 'ischios', 'fessiers', 'lombaires', 'triceps', 'trapezes'];
    const pr = primary || [];
    const back = pr.filter((m) => backSet.includes(m)).length > pr.filter((m) => !backSet.includes(m)).length;
    const lower = ['quadriceps', 'ischios', 'fessiers', 'mollets'];
    const nLow = pr.filter((m) => lower.includes(m)).length;
    const vb = nLow && nLow === pr.length ? '5 95 90 90' : !nLow ? '5 18 90 90' : '0 10 100 180';
    return '<svg class="bodymap" viewBox="' + vb + '" style="width:100%;height:100%;" aria-hidden="true">'
      + (back ? B.back : B.front).map(([m, pts]) => '<polygon class="' + (P.has(m) ? 'bm-p' : S.has(m) ? 'bm-s' : m ? 'bm-n' : 'bm-o') + '" points="' + pts + '"/>').join('') + '</svg>';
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
