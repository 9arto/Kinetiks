/* ============================================================================
   Kinetiks — ÉCRAN « EAU ET COMPLÉMENTS » (v0.16.0)
   Carte dans Nutrition (jour affiché), carte courte dans Aujourd'hui,
   fenêtre « Mes compléments » (choix + valeurs de l'étiquette).
   Moteur : js/engine/supp.js (K.supp). Données : p.supp.
   ============================================================================ */
window.K = window.K || {};

K.suppUi = {
  _d: null,

  /* Texte court sous le nom d'un complément. */
  sub(p, id, date) {
    const S = K.supp, c = S.cfg(p, id), n = S.count(p, id, date), f = K.ui.fmtNum;
    if (c.kind === 'food') return f(c.dose) + ' g, ' + f(c.prot) + ' g de protéines';
    if (c.kind === 'daily') return n ? 'Prise aujourd\'hui' : f(c.dose) + ' g, chaque jour';
    if (c.kind === 'caf') return n ? S.caffeine(p, date) + ' mg aujourd\'hui' : c.mg + ' mg par prise';
    return n ? 'Noté aujourd\'hui' : 'Pas encore noté';
  },

  water(p, date) {
    const S = K.supp, ml = S.water(p, date), goal = S.waterTarget(p, date);
    const L = (v) => K.ui.fmtNum(Math.round(v / 100) / 10, 1);
    const pct = Math.min(100, Math.round(ml / goal * 100));
    return '<div class="food-bar" style="margin-top:0;"><div class="food-bar-top"><span>' + K.icon('droplet') + ' Eau</span><span class="num"><b' + (K.motion ? K.motion.attrs(p.id + '|' + date + '|eau', Math.round(ml / 100) / 10, 1) : '') + '>' + L(ml) + '</b> / ' + L(goal) + ' L</span></div>'
      + '<div class="food-bar-track" role="img" aria-label="Eau : ' + L(ml) + ' litre sur ' + L(goal) + '"><div class="food-bar-fill supp-water" style="width:' + pct + '%"></div></div></div>'
      + '<div class="supp-water-btns">'
      + '<button type="button" class="btn-secondary" onclick="K.suppUi.addWater(250,\'' + date + '\')">+ 25 cl</button>'
      + '<button type="button" class="btn-secondary" onclick="K.suppUi.addWater(500,\'' + date + '\')">+ 50 cl</button>'
      + '<button type="button" class="btn-secondary supp-pm" aria-label="Retirer 25 cl d\'eau"' + (ml ? '' : ' disabled') + ' onclick="K.suppUi.addWater(-250,\'' + date + '\')">' + K.icon('minus') + '</button></div>';
  },

  /* Une ligne par complément choisi : + / − (ou « Prise » pour la créatine). */
  rows(p, date) {
    const S = K.supp, esc = K.ui.esc;
    return S.active(p).map((id) => {
      const c = S.cfg(p, id), n = S.count(p, id, date), name = esc(c.short || c.name);
      const right = c.kind === 'daily' || c.kind === 'take'
        ? '<button type="button" class="chip supp-chip' + (n ? ' active' : '') + '" aria-pressed="' + !!n + '" onclick="K.suppUi.toggle(\'' + id + '\',\'' + date + '\')">' + (n ? K.icon('check') + 'Noté' : 'Noter') + '</button>'
        : '<span class="supp-step"><button type="button" class="btn-secondary supp-pm" aria-label="Retirer une prise de ' + name + '"' + (n ? '' : ' disabled') + ' onclick="K.suppUi.untake(\'' + id + '\',\'' + date + '\')">' + K.icon('minus') + '</button>'
          + '<b class="num" aria-label="' + n + ' prise' + (n > 1 ? 's' : '') + '">' + n + '</b>'
          + '<button type="button" class="btn-secondary supp-pm" aria-label="Ajouter une prise de ' + name + '" onclick="K.suppUi.take(\'' + id + '\',\'' + date + '\')">' + K.icon('plus') + '</button></span>';
      return '<div class="list-row"><div style="min-width:0;"><div style="font-weight:600;">' + name + '</div><div class="note" style="margin:0;">' + esc(this.sub(p, id, date)) + '</div></div>' + right + '</div>';
    }).join('');
  },

  tips(p, date) {
    return K.supp.tips(p, date).map((t) => '<p class="note supp-tip' + (t.type === 'warn' ? ' warn' : '') + '">' + K.icon(t.type === 'warn' ? 'triangle-alert' : 'info') + K.ui.esc(t.text) + '</p>').join('');
  },

  /* Carte complète de l'onglet Nutrition. */
  card(p, date) {
    const on = K.supp.active(p).length;
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('pill') + ' Eau et compléments</div>'
      + (on ? '<button type="button" class="link-btn supp-edit" onclick="K.suppUi.open()">Modifier</button>' : '') + '</div>'
      + this.water(p, date)
      + (on ? this.fold(p, date)
        : '<button type="button" class="btn-secondary" style="width:100%;margin-top:12px;" onclick="K.suppUi.open()">' + K.icon('plus') + 'Ajouter mes compléments</button>'
          + '<p class="note">Whey, créatine, caféine… La whey compte dans tes protéines du jour.</p>')
      + '</div>';
  },

  /* v0.33 : compléments repliables (l'eau reste toujours visible) ; choix gardé dans le profil (p.suppFold). */
  fold(p, date) {
    const S = K.supp, act = S.active(p), taken = act.filter((id) => S.count(p, id, date) > 0).length, open = !p.suppFold;
    return '<button type="button" class="supp-fold' + (open ? ' open' : '') + '" aria-expanded="' + open + '" onclick="K.suppUi.toggleFold()">' + K.icon('chevron-right')
      + '<span>Compléments</span><span class="sf-n">' + taken + ' / ' + act.length + ' pris</span></button>'
      + (open ? '<div class="fold-body"><div style="margin-top:6px;">' + this.rows(p, date) + '</div>' + this.tips(p, date) + '</div>' : '');
  },
  toggleFold() {
    const p = K.profiles.active(), was = !p.suppFold;
    const go = () => { p.suppFold = was; this._done(); };
    if (K.motion && K.motion.fold) K.motion.fold('.supp-fold', was, go); else go();
  },

  /* Carte courte d'Aujourd'hui : seulement si la personne s'en sert déjà. */
  todayCard(p) {
    const S = K.supp, s = S.data(p);
    if (!S.active(p).length && !Object.keys(s.water).length) return '';
    const d = K.ui.today();
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('pill') + ' Eau et compléments</div>'
      + '<button type="button" class="link-btn supp-edit" onclick="switchTab(\'nutrition\')">Détail</button></div>'
      + this.water(p, d) + (S.active(p).length ? this.fold(p, d) : this.tips(p, d)) + '</div>';
  },

  /* ---------- Actions ---------- */
  _done(msg) { K.db.save(); K.ui.haptic && K.ui.haptic(); K.app.render(); if (msg) K.ui.toast(msg); },
  addWater(ml, date) { K.supp.addWater(K.profiles.active(), ml, date || K.ui.today()); this._done(); },
  take(id, date) {
    const p = K.profiles.active(), c = K.supp.cfg(p, id);
    K.supp.take(p, id, date || K.ui.today());
    this._done(c.kind === 'food' ? 'Ajouté au journal : ' + K.ui.fmtNum(c.prot) + ' g de protéines.' : '');
  },
  untake(id, date) { K.supp.untake(K.profiles.active(), id, date || K.ui.today()); this._done(); },
  toggle(id, date) {
    const p = K.profiles.active(), d = date || K.ui.today();
    if (K.supp.count(p, id, d)) K.supp.untake(p, id, d); else K.supp.take(p, id, d);
    this._done();
  },

  /* ---------- Fenêtre « Mes compléments » ---------- */
  open() {
    const p = K.profiles.active(), S = K.supp;
    this._d = { on: S.active(p).slice(), cfg: {} };
    S.ORDER.forEach((id) => { this._d.cfg[id] = S.cfg(p, id); });
    this.render();
  },
  FIELDS: { food: [['dose', 'Dose (g)'], ['prot', 'Protéines (g)'], ['kcal', 'Calories'], ['carb', 'Glucides (g)'], ['fat', 'Lipides (g)']], caf: [['mg', 'Caféine par prise (mg)']] },
  sync() {
    if (!this._d || typeof document === 'undefined') return;
    Object.keys(this._d.cfg).forEach((id) => (this.FIELDS[this._d.cfg[id].kind] || []).forEach(([k]) => {
      const el = document.getElementById('sp_' + id + '_' + k);
      if (el) { const v = K.profiles._num(el.value); if (v != null) this._d.cfg[id][k] = v; }
    }));
  },
  render() {
    const d = this._d, S = K.supp, esc = K.ui.esc;
    let h = '<div class="card-header"><div class="section-title" style="margin:0;">Mes compléments</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 10px;">Touche ceux que tu prends. Ils apparaissent dans Nutrition et Aujourd\'hui, à noter en un geste.</p>'
      + '<div class="chip-row">' + S.ORDER.map((id) => {
        const on = d.on.includes(id);
        return '<button type="button" class="chip' + (on ? ' active' : '') + '" aria-pressed="' + on + '" onclick="K.suppUi.flip(\'' + id + '\')">' + esc(S.CATALOG[id].name) + '</button>';
      }).join('') + '</div>';
    S.ORDER.filter((id) => d.on.includes(id)).forEach((id) => {
      const c = d.cfg[id], fields = this.FIELDS[c.kind];
      if (!fields && !c.hint) return;
      h += '<div class="label-xs" style="margin-top:14px;">' + esc(c.name) + '</div>' + (c.hint ? '<p class="note" style="margin:0 0 6px;">' + esc(c.hint) + '</p>' : '');
      if (fields) h += '<div class="supp-grid">' + fields.map(([k, l]) => '<div><label class="label-xs" for="sp_' + id + '_' + k + '">' + l + '</label>'
        + '<input id="sp_' + id + '_' + k + '" type="text" inputmode="decimal" autocomplete="off" value="' + K.ui.fmtNum(c[k]) + '"></div>').join('') + '</div>';
    });
    if (d.on.includes('creatine')) h += '<p class="note">La créatine ne demande pas de boire plus que d\'habitude : ton objectif d\'eau ne change pas.</p>';
    h += '<button type="button" class="btn-primary" style="width:100%;margin-top:16px;" onclick="K.suppUi.save()">Enregistrer</button>';
    K.ui.openSheet(h);
  },
  flip(id) {
    this.sync();
    const on = this._d.on;
    if (on.includes(id)) on.splice(on.indexOf(id), 1); else on.push(id);
    const panel = document.querySelector('#sheetBackdrop .sheet-panel'), y = panel ? panel.scrollTop : 0;
    this.render();
    if (panel) panel.scrollTop = y;
  },
  save() {
    this.sync();
    const p = K.profiles.active(), S = K.supp, d = this._d;
    S.setActive(p, d.on);
    d.on.forEach((id) => {
      const fields = this.FIELDS[d.cfg[id].kind];
      if (!fields) return;
      const vals = {};
      fields.forEach(([k]) => { if (d.cfg[id][k] !== S.CATALOG[id][k]) vals[k] = d.cfg[id][k]; });
      S.data(p).cfg[id] = {};
      S.setCfg(p, id, vals);
    });
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Enregistré.');
  }
};
