/* ============================================================================
   Kinetiks — ONGLET NUTRITION (v0.13)
   Le journal du jour en page : repères en anneaux, ajouts rapides, repas.
   Toute la logique reste dans js/food.js et js/engine/nutrition.js.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.nutrition = {
  title() { return 'Nutrition'; },

  /* ---------- Carte du haut (v0.18.6) : calories restantes par repas + 3 barres ---------- */
  SHORT: { 'Petit-déjeuner': 'Petit-déj', 'Collation matin': 'Coll. matin' },
  OPAC: [1, 0.78, 0.58, 0.44, 0.32],
  _meals(p, d) {
    const F = K.food, list = F.entries(p, d), names = K.nutrition.MEALS[K.nutrition.settings(p).meals].map((m) => m[0]);
    return names.map((name, i) => ({ name, i, kcal: Math.round(list.filter((e) => Math.min(e.meal || 0, names.length - 1) === i).reduce((x, e) => x + (Number(e.kcal) || 0), 0)) }));
  },
  _tip(a) {
    const s = a.s, t = a.t, remK = t.kcal - s.kcal, remP = t.protein - s.prot;
    if (!s.kcal) return 'Rien de noté. Objectif du jour : <b>' + t.kcal + ' kcal</b> dont <b>' + t.protein + ' g</b> de protéines.';
    if (s.kcal > t.kcal * 1.1) return '<b>Objectif dépassé de ' + (s.kcal - t.kcal) + ' kcal.</b> Pas de panique : c\'est la moyenne de la semaine qui compte.';
    if (remK > 80 && remP <= 0) return '<b>Protéines atteintes.</b> Il reste environ ' + remK + ' kcal : plutôt féculents et légumes, peu de matières grasses.';
    if (remK > 80) return 'Il te manque <b>' + remP + ' g de protéines</b> : viande, poisson, œufs, skyr ou légumineuses au prochain repas.';
    if (remP > 0) return '<b>Calories dans la cible</b>, protéines un peu courtes (' + s.prot + ' / ' + t.protein + ' g) : pense-y demain au petit-déjeuner.';
    return '<b>Journée dans la cible.</b> Calories et protéines au rendez-vous.';
  },
  summary(p, d, a, n) {
    const esc = K.ui.esc, fmt = (v) => Math.round(v).toLocaleString('fr-FR'), s = a.s, t = a.t;
    if (!n.set) {
      return '<div class="card np"><div class="np-top"><span class="t">' + (d === K.ui.today() ? 'Aujourd\'hui' : esc(K.ui.fmtDate(d))) + '</span></div>'
        + '<div class="nz-tot">' + [[fmt(s.kcal), 'kcal'], [s.prot + ' g', 'protéines'], [s.carb + ' g', 'glucides'], [s.fat + ' g', 'lipides']].map((x) => '<span><b class="num">' + x[0] + '</b>' + x[1] + '</span>').join('') + '</div>'
        + '<p class="note" style="margin:0 0 10px;">Règle ton objectif (perdre, maintenir ou prendre) pour voir ce qu\'il te reste à manger et quand c\'est atteint.</p>'
        + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.food.openGoals()">Régler mon objectif</button></div>';
    }
    const meals = this._meals(p, d);
    const S = 148, W = 11, R = (S - W) / 2, C = 2 * Math.PI * R, GAP = 4;
    const over = s.kcal > t.kcal, total = Math.max(t.kcal, s.kcal) || 1;
    let start = 0;
    const arcs = meals.filter((m) => m.kcal > 0).map((m) => {
      const len = C * m.kcal / total, dash = Math.max(0.5, len - (meals.filter((x) => x.kcal > 0).length > 1 ? GAP : 0));
      const el = '<circle class="np-arc" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke="' + (over ? 'var(--red)' : 'var(--m-kcal)') + '" stroke-opacity="' + this.OPAC[m.i] + '" stroke-width="' + W + '" stroke-dasharray="' + dash.toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-start).toFixed(1) + '"/>';
      start += len; return el;
    }).join('');
    const ring = '<svg width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '" aria-hidden="true"><circle cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke="var(--surface-3)" stroke-width="' + W + '"/>' + arcs + '</svg>';
    const rem = t.kcal - s.kcal;
    const bar = (key, name, v, max, main) => {
      const done = v >= max && v <= max * 1.1, big = v > max * 1.1, w = Math.min(v, max * 1.25) / (max * 1.25) * 100;
      const sub = done ? 'objectif atteint' : big ? '+' + (v - max) + ' g au-dessus' : 'reste ' + (max - v) + ' g';
      return '<div class="mb' + (main ? ' main' : '') + '"><div class="mb-top"><span class="mb-n">' + name + (done ? '<span class="mb-ok" style="color:var(--m-' + key + ')">' + K.icon('check') + '</span>' : '') + '</span>'
        + '<span class="mb-v"><b class="num">' + v + '</b> / ' + max + ' g</span></div>'
        + '<div class="mb-tr"><i class="np-bar" style="width:' + w.toFixed(1) + '%;background:' + (big ? 'var(--red)' : 'var(--m-' + key + ')') + '"></i><u style="left:calc(80% - 1px)"></u></div>'
        + '<div class="mb-s' + (big ? ' over' : '') + '">' + sub + '</div></div>';
    };
    const shown = meals.length <= 4 ? meals : meals.filter((m) => m.kcal > 0);
    return '<div class="card np" id="npCard" data-kcal="' + s.kcal + '"><div class="np-top"><span class="t">' + (d === K.ui.today() ? 'Aujourd\'hui' : esc(K.ui.fmtDate(d))) + '</span>'
      + (t.training === true ? '<span class="np-chip">Jour d\'entraînement · +150 kcal</span>' : '')
      + (t.cardio ? '<span class="np-chip np-cardio">' + K.icon('heart-pulse') + 'Cardio · +' + t.cardio + ' kcal</span>' : '') + '</div>'
      + '<button type="button" class="np-main" onclick="K.tabs.nutrition.openDetail()" aria-label="Détail par repas : ' + s.kcal + ' sur ' + t.kcal + ' kilocalories, protéines ' + s.prot + ' sur ' + t.protein + ' grammes">'
      + '<span class="np-ring">' + ring + '<span class="np-in"><span class="big num' + (rem < 0 ? ' over' : '') + '" id="npBig" data-v="' + Math.abs(rem) + '">' + fmt(Math.abs(rem)) + '</span><span class="lbl">' + (rem < 0 ? 'kcal au-dessus' : 'kcal restantes') + '</span><span class="sub num">' + fmt(s.kcal) + ' / ' + fmt(t.kcal) + '</span></span></span>'
      + '<span class="np-bars">' + bar('prot', 'Protéines', s.prot, t.protein, true) + bar('carb', 'Glucides', s.carb, t.carbs) + bar('fat', 'Lipides', s.fat, t.fat) + '</span></button>'
      + (shown.length ? '<div class="np-meals" style="grid-template-columns:repeat(' + Math.max(shown.length, 3) + ',minmax(0,1fr))">' + shown.map((m) => '<div class="np-meal' + (m.kcal ? '' : ' empty') + '"><b class="num"><i style="opacity:' + (m.kcal ? this.OPAC[m.i] : 0.25) + '"></i>' + (m.kcal ? m.kcal : '—') + '</b>' + esc(this.SHORT[m.name] || m.name) + '</div>').join('') + '</div>' : '')
      + '<div class="np-tip">' + K.icon('lightbulb') + '<span>' + this._tip(a) + '</span></div></div>';
  },

  /* Remplissage animé seulement quand les chiffres changent (ajout, retrait), jamais à la simple ouverture. */
  _last: null,
  animate() {
    const card = document.getElementById('npCard');
    if (!card) { this._last = null; return; }
    const key = K.profiles.active().id + '|' + K.food.day(), kcal = Number(card.dataset.kcal);
    const prev = this._last && this._last.key === key ? this._last : null;
    this._last = { key, kcal, big: Number((document.getElementById('npBig') || {}).dataset ? document.getElementById('npBig').dataset.v : 0) };
    if (!prev || prev.kcal === kcal) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    card.classList.add('np-anim');
    card.querySelectorAll('.np-arc').forEach((c) => { const v = c.getAttribute('stroke-dasharray'); c.style.strokeDasharray = '0 ' + v.split(' ')[1]; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.strokeDasharray = v.replace(' ', 'px ') + 'px'; })); });
    card.querySelectorAll('.np-bar').forEach((b) => { const w = b.style.width; b.style.width = '0%'; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.width = w; })); });
    const big = document.getElementById('npBig'), to = Number(big.dataset.v), from = prev.big, t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); big.textContent = Math.round(from + (to - from) * e).toLocaleString('fr-FR'); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  },

  /* Détail par repas : calories et macros de chaque repas, avec les repères. */
  openDetail() {
    const p = K.profiles.active(), F = K.food, esc = K.ui.esc, d = F.day();
    const list = F.entries(p, d), mt = K.nutrition.mealTargets(p, d);
    const rows = mt.map((m, i) => {
      const tt = F.totals(list.filter((e) => Math.min(e.meal || 0, mt.length - 1) === i));
      return '<div class="list-row"><span style="min-width:0;"><b>' + esc(m.name) + '</b><br><span class="note" style="margin:0;">' + tt.prot + ' g prot. · ' + tt.carb + ' g gluc. · ' + tt.fat + ' g lip.</span></span>'
        + '<span class="mono" style="white-space:nowrap;"><b>' + tt.kcal + '</b> / ' + m.kcal + ' kcal</span></div>';
    }).join('');
    const tot = F.totals(list), t = K.nutrition.targets(p, d);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Repas de ' + (d === K.ui.today() ? 'la journée' : esc(K.ui.fmtDate(d))) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + rows
      + '<div class="list-row"><span><b>Total</b></span><span class="mono"><b>' + tot.kcal + '</b> / ' + t.kcal + ' kcal</span></div>'
      + '<p class="note">Repères par repas calculés sur ton objectif du jour. Ce qui compte, c\'est la journée et la moyenne de la semaine, pas chaque repas.</p>');
  },

  render(p) {
    const ui = K.ui, esc = ui.esc, F = K.food;
    setTimeout(() => this.animate(), 0);
    const d = F.day();
    const a = K.nutrition.advice(p, d, F.entries(p, d));
    const n = K.nutrition.settings(p);
    const f = F.data(p);
    const y = d === ui.today() ? F.yesterdayMeal(p) : null;
    const quick = (d === ui.today() ? F.savedMeals(p).map((m) => '<button type="button" class="chip" onclick="K.food.addSaved(\'' + m.id + '\')">' + K.icon('utensils') + esc(m.name.length > 24 ? m.name.slice(0, 23) + '…' : m.name) + '</button>').join('') : '')
      + (y ? '<button type="button" class="chip" onclick="K.food.likeYesterday()">' + K.icon('repeat') + esc(y.name) + ' comme hier</button>' : '')
      + f.fav.map((x, i) => '<button type="button" class="chip" onclick="K.food.addFav(' + i + ')">' + K.icon('star') + esc(x.name.length > 22 ? x.name.slice(0, 21) + '…' : x.name) + '</button>').join('')
      + (d === ui.today() && F.savedMeals(p).length ? '<button type="button" class="chip" onclick="K.food.openSaved(null)">' + K.icon('pencil') + 'Gérer mes repas</button>' : '');
    return ''
      + this.summary(p, d, a, n)
      + (quick ? '<div class="wish-scroll" style="margin-bottom:12px;">' + quick + '</div>' : '')
      + (F._undo && F._undo.date === d ? '<button type="button" class="link-btn" onclick="K.food.undo()">' + K.icon('rotate-ccw') + 'Annuler le dernier ajout</button>' : '')
      + '<div class="card">' + F.dayHtml() + '</div>'
      + (K.suppUi ? K.suppUi.card(p, d) : '')
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.food.openGoals()">' + K.icon('target') + 'Mon objectif nutrition</button>';
  }
};
