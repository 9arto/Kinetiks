/* ============================================================================
   Kinetiks — ONGLET NUTRITION (v0.13)
   Le journal du jour en page : repères en anneaux, ajouts rapides, repas.
   Toute la logique reste dans js/food.js et js/engine/nutrition.js.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.nutrition = {
  title() { return 'Nutrition'; },
  render(p) {
    const ui = K.ui, esc = ui.esc, F = K.food;
    const d = F.day();
    const a = K.nutrition.advice(p, d, F.entries(p, d));
    const s = a.s, t = a.t;
    const n = K.nutrition.settings(p);
    // Sans objectif réglé, les repères sont une estimation par défaut : grisés, sans chiffre cible.
    const ring = (v, max, label, unit) => n.set
      ? '<div class="ring-tile" role="img" aria-label="' + label + ' : ' + v + ' sur ' + max + (unit ? ' ' + unit : '') + '">' + ui.ring(max ? v / max : 0)
        + '<div class="v num">' + v + '<small>/' + max + '</small></div><div class="l">' + label + '</div></div>'
      : '<div class="ring-tile ring-off" role="img" aria-label="' + label + ' : ' + v + (unit ? ' ' + unit : '') + ', objectif à régler">' + ui.ring(0)
        + '<div class="v num">' + v + '<small>' + (unit || ' kcal') + '</small></div><div class="l">' + label + '</div></div>';
    const f = F.data(p);
    const y = d === ui.today() ? F.yesterdayMeal(p) : null;
    const quick = (d === ui.today() ? F.savedMeals(p).map((m) => '<button type="button" class="chip" onclick="K.food.addSaved(\'' + m.id + '\')">' + K.icon('utensils') + esc(m.name.length > 24 ? m.name.slice(0, 23) + '…' : m.name) + '</button>').join('') : '')
      + (y ? '<button type="button" class="chip" onclick="K.food.likeYesterday()">' + K.icon('repeat') + esc(y.name) + ' comme hier</button>' : '')
      + f.fav.map((x, i) => '<button type="button" class="chip" onclick="K.food.addFav(' + i + ')">' + K.icon('star') + esc(x.name.length > 22 ? x.name.slice(0, 21) + '…' : x.name) + '</button>').join('');
    return ''
      + (n.set ? '' : '<div class="rationale-box"><strong>Règle ton objectif nutrition</strong> : perdre, maintenir ou prendre, poids visé, régime, allergies. Les repères s\'adaptent.'
        + '<div style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.food.openGoals()">Régler maintenant</button></div></div>')
      + '<div class="ring-row">' + ring(s.kcal, t.kcal, 'Calories', '') + ring(s.prot, t.protein, 'Protéines', 'g') + ring(s.carb, t.carbs, 'Glucides', 'g') + ring(s.fat, t.fat, 'Lipides', 'g') + '</div>'
      + (quick ? '<div class="wish-scroll" style="margin-bottom:12px;">' + quick + '</div>' : '')
      + (F._undo && F._undo.date === d ? '<button type="button" class="link-btn" onclick="K.food.undo()">' + K.icon('rotate-ccw') + 'Annuler le dernier ajout</button>' : '')
      + '<div class="card">' + F.dayHtml() + '</div>'
      + (K.suppUi ? K.suppUi.card(p, d) : '')
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.food.openGoals()">' + K.icon('target') + 'Mon objectif nutrition</button>';
  }
};
