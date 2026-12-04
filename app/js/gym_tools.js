/* ============================================================================
   Kinetiks — OUTILS DE SÉANCE
   - Écran allumé pendant la séance (API « Wake Lock », iPhone iOS 16.4+ ;
     sans effet ailleurs, sans erreur).
   - Calcul des disques à mettre de chaque côté de la barre.
   - Séries d'échauffement calculées depuis la charge de travail.
   ============================================================================ */
window.K = window.K || {};

K.tools = {
  /* ---------- Écran allumé ---------- */
  _lock: null,
  async keepAwake(on) {
    try {
      if (on && !this._lock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        this._lock = await navigator.wakeLock.request('screen');
        this._lock.addEventListener('release', () => { this._lock = null; });
      } else if (!on && this._lock) {
        await this._lock.release();
        this._lock = null;
      }
    } catch (e) { this._lock = null; } // refusé (batterie faible…) : pas grave
  },

  /* ---------- Disques ---------- */
  PLATES: [25, 20, 15, 10, 5, 2.5, 1.25],
  barKg() { const v = Number(K.SafeStorage.getItem('kinetiks_bar')); return [20, 15, 10].includes(v) ? v : 20; },

  /* Disques par côté pour une charge totale. Renvoie { plates, rest, side }. */
  plates(total, bar) {
    let side = Math.max(0, (total - bar) / 2);
    const out = [];
    this.PLATES.forEach((pl) => {
      while (side >= pl - 1e-9) { out.push(pl); side = Math.round((side - pl) * 1000) / 1000; }
    });
    return { plates: out, rest: Math.round(side * 2 * 100) / 100, side: Math.max(0, (total - bar) / 2) };
  },

  openPlates(kg) {
    const bar = this.barKg();
    const esc = K.ui.esc;
    const total = Number(kg) || bar;
    const r = this.plates(total, bar);
    const h = { 25: 64, 20: 60, 15: 54, 10: 46, 5: 36, 2.5: 28, 1.25: 22 };
    const visual = r.plates.map((pl) => '<span class="plate plate-' + String(pl).replace('.', '_') + '" style="height:' + h[pl] + 'px;">' + K.ui.fmtNum(pl) + '</span>').join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Disques pour ' + K.ui.fmtNum(total) + ' kg</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="segmented seg-3" style="margin-bottom:12px;">' + [20, 15, 10].map((b) =>
        '<button type="button" class="' + (b === bar ? 'active' : '') + '" onclick="K.tools.setBar(' + b + ',' + total + ')">Barre ' + b + ' kg</button>').join('') + '</div>'
      + (total < bar ? '<div class="error-box">Charge inférieure au poids de la barre.</div>'
        : '<div class="bar-visual"><span class="bar-sleeve"></span>' + (visual || '<span class="note">barre seule</span>') + '</div>'
          + '<div class="rationale-box" style="margin-top:12px;"><strong>De chaque côté : </strong>' + (r.plates.length ? esc(r.plates.map((x) => K.ui.fmtNum(x)).join(' + ')) + ' = ' + K.ui.fmtNum(r.side - r.rest / 2) + ' kg' : 'rien') + '</div>'
          + (r.rest > 0 ? '<p class="note" style="color:var(--red);">Impossible exactement avec des disques standard : il manque ' + K.ui.fmtNum(r.rest) + ' kg. Arrondis la charge.</p>' : ''))
      + '<p class="note">Disques supposés : 25, 20, 15, 10, 5, 2,5 et 1,25 kg. Pense aux colliers de serrage.</p>');
  },
  setBar(b, total) { K.SafeStorage.setItem('kinetiks_bar', String(b)); this.openPlates(total); },

  /* ---------- Échauffement ---------- */
  /* Séries montantes avant un exercice principal (charges arrondies à 2,5 kg). */
  warmup(it, kg) {
    if (!kg || it.role !== 'M' || it.unit === 's') return null;
    const r25 = (x) => Math.round(x / 2.5) * 2.5;
    if (it.k === 'barre') {
      const bar = this.barKg();
      if (kg <= bar + 10) return null;
      const sets = [{ kg: bar, reps: 10 }];
      [[0.5, 5], [0.7, 3], [0.85, 1]].forEach(([pct, reps]) => {
        const w = r25(kg * pct);
        if (w > sets[sets.length - 1].kg && w < kg) sets.push({ kg: w, reps });
      });
      return sets;
    }
    if (kg < 10) return null;
    const step = it.k === 'halteres' || it.k === 'kettlebell' ? 2 : 2.5;
    const round = (x) => Math.round(x / step) * step;
    return [[0.5, 8], [0.75, 4]].map(([pct, reps]) => ({ kg: round(kg * pct), reps })).filter((s) => s.kg > 0 && s.kg < kg);
  }
};

/* Le verrou d'écran saute quand on quitte l'appli : on le reprend au retour pendant une séance. */
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  const p = K.profiles && K.profiles.active && K.profiles.active();
  if (document.visibilityState === 'visible' && p && p.activeSession) K.tools.keepAwake(true);
});
