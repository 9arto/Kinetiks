/* ============================================================================
   Kinetiks — MES PLATS (v0.17.1)
   Plat maison = liste d'ingrédients (Ciqual, Open Food Facts, scan, Gamelle,
   saisie manuelle) + nombre de portions. Ajouté au journal en portions
   (½ à 2), comme les plats Gamelle. Les entrées déjà dans le journal ne
   changent pas si on modifie le plat ensuite.
   Données : p.food.dishes = [{ id, name, n, items: [{ name, g, kcal, prot, carb, fat }] }]
   (30 plats, 30 ingrédients chacun). Ajout seulement, inclus dans la sauvegarde.
   ============================================================================ */
window.K = window.K || {};

K.myDishes = {
  MAX: 30,
  MAX_ITEMS: 30,
  BRAND: 'Mon plat',
  G: 300, // grammes techniques d'une « portion » (jamais affichés), comme les plats Gamelle
  _d: null,

  /* ---------- Données ---------- */
  list(p) { const f = K.food.data(p); if (!Array.isArray(f.dishes)) f.dishes = []; return f.dishes; },
  find(p, id) { return this.list(p).find((d) => d.id === id) || null; },
  normalize(raw) {
    const num = (v, max) => { const n = Number(v); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
    const txt = (v) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, 60) : '');
    const seen = {};
    return (Array.isArray(raw) ? raw : []).filter((d) => d && txt(d.name)).slice(0, this.MAX).map((d) => {
      let id = typeof d.id === 'string' && /^d_[\w]{1,16}$/.test(d.id) ? d.id : 'd_' + Math.random().toString(36).slice(2, 10);
      while (seen[id]) id = 'd_' + Math.random().toString(36).slice(2, 10);
      seen[id] = 1;
      const n = Math.round(Number(d.n));
      return {
        id, name: txt(d.name), n: n >= 1 && n <= 20 ? n : 1,
        items: (Array.isArray(d.items) ? d.items : []).filter((i) => i && txt(i.name)).slice(0, this.MAX_ITEMS).map((i) => ({
          name: txt(i.name), g: num(i.g, 5000), kcal: num(i.kcal, 9000), prot: num(i.prot, 1000), carb: num(i.carb, 1000), fat: num(i.fat, 1000)
        }))
      };
    });
  },
  totals(d) {
    const t = { kcal: 0, prot: 0, carb: 0, fat: 0, g: 0 };
    (d.items || []).forEach((i) => Object.keys(t).forEach((k) => { t[k] += Number(i[k]) || 0; }));
    Object.keys(t).forEach((k) => { t[k] = Math.round(t[k] * 10) / 10; });
    return t;
  },
  /* Valeurs d'une portion. */
  portion(d) {
    const t = this.totals(d), n = d.n || 1;
    return { kcal: Math.round(t.kcal / n), prot: Math.round(t.prot / n * 10) / 10, carb: Math.round(t.carb / n * 10) / 10, fat: Math.round(t.fat / n * 10) / 10 };
  },
  /* Produit pour la fenêtre de quantité / le journal. */
  product(d) {
    const v = this.portion(d), k = 100 / this.G;
    return { code: '', name: d.name, brand: this.BRAND, unit: 'portion', serving: this.G, mine: d.id,
      per: { kcal: Math.round(v.kcal * k * 10) / 10, prot: Math.round(v.prot * k * 10) / 10, carb: Math.round(v.carb * k * 10) / 10, fat: Math.round(v.fat * k * 10) / 10, fib: null, sug: null, salt: null },
      kcal: v.kcal, prot: v.prot };
  },
  _norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe'); },
  search(p, q) {
    const words = this._norm(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
    if (!words.length) return [];
    return this.list(p).filter((d) => { const n = this._norm(d.name); return words.every((w) => n.includes(w)); });
  },
  /* Enregistre (ajout ou modification). Renvoie le plat, ou un message d'erreur (texte). */
  save(p, draft) {
    const name = String(draft.name || '').replace(/[<>]/g, '').trim().slice(0, 60);
    if (!name) return 'Donne un nom au plat.';
    if (!draft.items || !draft.items.length) return 'Ajoute au moins un ingrédient.';
    const n = Math.round(Number(draft.n));
    if (!(n >= 1 && n <= 20)) return 'Nombre de portions entre 1 et 20.';
    const l = this.list(p);
    const i = draft.id ? l.findIndex((d) => d.id === draft.id) : -1;
    if (i < 0 && l.length >= this.MAX) return 'Maximum ' + this.MAX + ' plats : supprimes-en un.';
    const d = this.normalize([{ id: draft.id || 'd_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), name, n, items: draft.items }])[0];
    if (i >= 0) l[i] = d; else l.push(d);
    return d;
  },
  remove(p, id) {
    const l = this.list(p), i = l.findIndex((d) => d.id === id);
    if (i < 0) return false;
    l.splice(i, 1);
    return true;
  },

  /* ---------- Affichage dans « Ajouter un aliment » ---------- */
  rows(list) {
    const esc = K.ui.esc;
    return list.map((d) => { const v = this.portion(d);
      return '<button type="button" class="list-row hist-row" onclick="K.myDishes.pick(\'' + d.id + '\')"><span style="min-width:0;">' + esc(d.name) + '</span>'
        + '<span class="note" style="margin:0;flex-shrink:0;text-align:right;">' + K.ui.fmtNum(v.prot) + ' g prot.<br>' + v.kcal + ' kcal</span></button>'; }).join('');
  },
  /* Bloc « Mes plats » sous la recherche (sans recherche tapée). */
  section(p) {
    const l = this.list(p);
    return '<div class="label-xs" style="margin-top:12px;">Mes plats</div>'
      + (l.length ? this.rows(l) : '<p class="note" style="margin:0 0 6px;">Ton plat maison (bolo, chili, overnight oats…) : ingrédients une fois, puis ajout en 1 geste.</p>')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:6px;" onclick="K.myDishes.openNew()">' + K.icon('plus') + 'Créer un plat</button>';
  },
  pick(id) {
    const d = this.find(K.profiles.active(), id);
    if (d) K.food.openQty(this.product(d));
  },

  /* ---------- Fenêtre « Créer / modifier un plat » ---------- */
  openNew() { K.food._pickFor = null; this._d = { id: null, name: '', n: 4, items: [] }; this.render(); },
  openEdit(id) {
    K.food._pickFor = null;
    const d = this.find(K.profiles.active(), id);
    if (!d) return;
    this._d = JSON.parse(JSON.stringify(d));
    this.render();
  },
  sync() {
    if (!this._d || typeof document === 'undefined') return;
    const a = document.getElementById('md_name'), b = document.getElementById('md_n');
    if (a) this._d.name = a.value;
    if (b) { const n = Math.round(K.profiles._num(b.value)); if (n >= 1 && n <= 20) this._d.n = n; }
  },
  render() {
    const d = this._d, esc = K.ui.esc, f = K.ui.fmtNum;
    const t = this.totals(d), v = this.portion(d);
    let h = '<div class="card-header"><div class="section-title" style="margin:0;">' + (d.id ? 'Modifier le plat' : 'Créer un plat') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="form-row"><label class="label-xs" for="md_name">Nom du plat</label><input id="md_name" type="text" maxlength="60" autocomplete="off" placeholder="Ex. Bolognaise maison" value="' + esc(d.name) + '"></div>'
      + '<div class="form-row"><label class="label-xs" for="md_n">Nombre de portions (le plat entier)</label>'
      + '<div class="qty-stepper"><button type="button" class="btn-secondary qty-btn" aria-label="Une portion de moins" onclick="K.myDishes.stepN(-1)">−</button>'
      + '<div class="qty-val"><input id="md_n" type="text" inputmode="numeric" autocomplete="off" value="' + d.n + '" oninput="K.myDishes.sync();K.myDishes.sum()"><span>portion' + (d.n > 1 ? 's' : '') + '</span></div>'
      + '<button type="button" class="btn-secondary qty-btn" aria-label="Une portion de plus" onclick="K.myDishes.stepN(1)">+</button></div></div>'
      + '<div class="label-xs" style="margin-top:6px;">Ingrédients (' + d.items.length + ')</div>'
      + (d.items.length ? d.items.map((i, k) => '<div class="list-row"><span style="min-width:0;"><b>' + esc(i.name) + '</b><br><span class="note" style="margin:0;">' + f(i.g) + ' g · ' + Math.round(i.kcal) + ' kcal · ' + f(i.prot, 1) + ' g prot.</span></span>'
        + '<button type="button" class="btn-icon-close" aria-label="Retirer ' + esc(i.name) + '" onclick="K.myDishes.removeItem(' + k + ')">' + K.icon('x') + '</button></div>').join('')
        : '<p class="note" style="margin:0 0 6px;">Ajoute ce que tu mets dans la casserole, avec les quantités crues (pâtes, viande, huile…).</p>')
      + (d.items.length < this.MAX_ITEMS ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;" onclick="K.myDishes.addItem()">' + K.icon('plus') + 'Ajouter un ingrédient</button>' : '')
      + '<div id="md_sum" class="rationale-box" style="margin-top:12px;">' + this._sumHtml(t, v, d.n) + '</div>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:12px;" onclick="K.myDishes.saveDraft()">Enregistrer le plat</button>'
      + (d.id ? '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;color:var(--red);" onclick="K.myDishes.del()">Supprimer ce plat</button>' : '');
    K.ui.openSheet(h);
  },
  _sumHtml(t, v, n) {
    if (!t.kcal && !t.g) return '<span class="note" style="margin:0;">Le total et la portion s\'affichent ici.</span>';
    return 'Plat entier : <b>' + Math.round(t.kcal) + ' kcal</b> · ' + K.ui.fmtNum(Math.round(t.prot)) + ' g protéines<br>'
      + '1 portion (sur ' + n + ') : <b>' + v.kcal + ' kcal</b> · ' + K.ui.fmtNum(v.prot, 1) + ' g prot. · ' + K.ui.fmtNum(v.carb, 1) + ' g gluc. · ' + K.ui.fmtNum(v.fat, 1) + ' g lip.';
  },
  sum() { const el = document.getElementById('md_sum'); if (el) el.innerHTML = this._sumHtml(this.totals(this._d), this.portion(this._d), this._d.n); },
  stepN(dx) { this.sync(); this._d.n = Math.max(1, Math.min(20, this._d.n + dx)); const el = document.getElementById('md_n'); if (el) el.value = this._d.n; K.ui.haptic && K.ui.haptic(); this.render(); },
  addItem() { this.sync(); K.food._pickFor = 'dish'; K.food.openAdd(1); },
  /* Appelé par la fenêtre de quantité en mode « ingrédient ». */
  receive(prod, g) {
    K.food._pickFor = null;
    if (!this._d) return;
    const v = K.food.portion(prod.per, g);
    this._d.items.push({ name: String(prod.name).slice(0, 60), g: Math.round(g * 10) / 10, kcal: v.kcal, prot: v.prot, carb: v.carb, fat: v.fat });
    this.render();
  },
  removeItem(k) { this.sync(); this._d.items.splice(k, 1); this.render(); },
  saveDraft() {
    this.sync();
    const p = K.profiles.active();
    const r = this.save(p, this._d);
    if (typeof r === 'string') { K.ui.toast(r); return; }
    K.db.save();
    this._d = null;
    K.ui.toast('Plat enregistré : ' + r.name + '.');
    K.food.openQty(this.product(r));
  },
  del() {
    const d = this._d;
    if (!d || !d.id || !window.confirm('Supprimer « ' + d.name + ' » ? Ce qui est déjà dans ton journal ne change pas.')) return;
    const p = K.profiles.active(), i = this.list(p).findIndex((x) => x.id === d.id), old = this.list(p)[i];
    this.remove(p, d.id);
    K.db.save();
    this._d = null;
    K.food.openAdd();
    if (old) K.ui.undo('Plat supprimé.', () => { K.ui.putBack(this.list(p), old, i); const b = document.getElementById('myDishesBox'); if (b) b.innerHTML = this.section(p); });
  }
};
