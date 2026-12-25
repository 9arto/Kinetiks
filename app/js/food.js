/* ============================================================================
   Kinetiks — JOURNAL ALIMENTAIRE + CONSEILS NUTRITION
   - Recherche d'abord dans la table Ciqual (ANSES, hors-ligne, 3 337 aliments
     de base), puis dans Open Food Facts (produits du commerce, code-barres).
   - Chaque aliment est rangé dans un repas ; le total est comparé aux repères
     de K.nutrition (calculés depuis tout le profil).
   - Conseils : ce qu'il reste à manger (en grammes concrets), alertes fibres /
     sucres / sel, alternatives si on dépasse (Ciqual + Open Food Facts mieux
     notés au Nutri-Score), journée type avec les quantités.
   Données : p.food = { days: { 'AAAA-MM-JJ': [aliments] }, hist: { 'AAAA-MM-JJ':
   { n, kcal, prot, carb, fat, fib, sug, salt } }, recent: [produits] }.
   Détail des aliments : 60 jours ; ensuite le total du jour passe dans hist,
   gardé sans limite (v0.38). Seuls le code-barres ou le mot recherché partent vers
   Open Food Facts (base collaborative : valeurs parfois incomplètes).
   Lecteur de code-barres : celui du navigateur s'il existe (Android/Chrome),
   sinon la bibliothèque libre « barcode-detector » (MIT) chargée au 1er usage.
   ============================================================================ */
window.K = window.K || {};

K.food = {
  API: 'https://world.openfoodfacts.org/api/v2/product/',
  OFF_SEARCH: 'https://world.openfoodfacts.org/api/v2/search',
  SEARCH: 'https://search.openfoodfacts.org/search',
  FIELDS: 'code,product_name,product_name_fr,brands,nutriments,serving_quantity,categories_tags,nutriscore_grade',
  BARCODE_LIB: 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/es/ponyfill.js/+esm',
  KEEP_DAYS: 60,
  MAX_MEALS: 12,
  NUTR: ['kcal', 'prot', 'carb', 'fat', 'fib', 'sug', 'salt'],
  _day: null,      // jour affiché (par défaut aujourd'hui)
  _prod: null,     // produit en cours d'ajout
  _stream: null,
  _scanTimer: null,

  /* ---------- Données ---------- */
  data(p) { if (!p.food) p.food = { days: {}, recent: [], fav: [] }; if (!p.food.fav) p.food.fav = []; return p.food; },
  day() { return this._day || K.ui.today(); },
  entries(p, date) { return this.data(p).days[date || this.day()] || []; },
  totals(list) {
    const t = { kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0, sug: 0, salt: 0 };
    list.forEach((e) => { this.NUTR.forEach((k) => { t[k] += Number(e[k]) || 0; }); });
    Object.keys(t).forEach((k) => { t[k] = k === 'salt' ? Math.round(t[k] * 10) / 10 : Math.round(t[k]); });
    return t;
  },
  /* Total d'un jour (v0.38) : aliments encore détaillés + total gardé des jours anciens. n = nombre d'aliments. */
  archived(p, date) { return (this.data(p).hist || {})[date] || null; },
  dayTotals(p, date) {
    const list = this.entries(p, date), t = this.totals(list), h = this.archived(p, date);
    t.n = list.length;
    if (h) { this.NUTR.forEach((k) => { const v = t[k] + (Number(h[k]) || 0); t[k] = k === 'salt' ? Math.round(v * 10) / 10 : Math.round(v); }); t.n += h.n || 0; }
    return t;
  },
  /* Valeurs d'une portion à partir des valeurs pour 100 g (null = inconnu). */
  portion(per, g) {
    const o = {};
    this.NUTR.forEach((k) => {
      const v = per[k];
      o[k] = v == null || v === '' || !isFinite(Number(v)) ? (['fib', 'sug', 'salt'].includes(k) ? null : 0) : Math.round(Number(v) * g / 100 * 10) / 10;
    });
    return o;
  },
  /* Repas proposé selon l'heure. */
  mealNow(p) {
    const n = K.nutrition.settings(p).meals;
    const h = new Date().getHours();
    const map = { 3: [10, 16], 4: [10, 15, 18], 5: [9, 11, 15, 18] }[n];
    let i = 0;
    while (i < map.length && h >= map[i]) i++;
    return i;
  },
  add(p, prod, g, date, meal) {
    const f = this.data(p);
    const d = date || this.day();
    const e = Object.assign({ id: 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: prod.name.slice(0, 60), g, meal: meal == null ? this.mealNow(p) : meal, code: prod.code || '', grp: prod.grp || '', cat: prod.cat || '' }, this.portion(prod.per, g));
    (f.days[d] = f.days[d] || []).push(e);
    // Récents : sans doublon, 20 maximum.
    const key = prod.code || prod.name;
    f.recent = [Object.assign({}, prod, { lastG: g })].concat(f.recent.filter((r) => (r.code || r.name) !== key)).slice(0, 20);
    this.prune(p, d);
    K.db.save();
    return e;
  },
  remove(id) {
    const p = K.profiles.active();
    const f = this.data(p);
    const d = this.day();
    f.days[d] = (f.days[d] || []).filter((e) => e.id !== id);
    if (!f.days[d].length) delete f.days[d];
    K.db.save();
    this.openDay();
  },
  /* Jours de plus de 60 jours : le détail s'en va, le total est ajouté à hist (jamais écrasé).
     Le jour qu'on vient de modifier (keep) et celui qu'on peut encore annuler gardent leur détail. */
  prune(p, keep) {
    const f = this.data(p);
    const min = K.nutrition.addDays(K.ui.today(), -this.KEEP_DAYS);
    Object.keys(f.days).filter((d) => d < min && d !== keep && !(this._undo && this._undo.date === d)).forEach((d) => {
      const t = this.dayTotals(p, d);
      if (t.n) (f.hist = f.hist || {})[d] = t;
      delete f.days[d];
    });
  },
  /* Retire une portion d'un total gardé (complément décoché sur un jour ancien). */
  unarchive(p, date, per) {
    const h = this.archived(p, date);
    if (!h) return;
    this.NUTR.forEach((k) => { const v = Number(per[k]) || 0; h[k] = Math.max(0, Math.round((h[k] - (k === 'salt' ? v : Math.round(v))) * 10) / 10); });
    h.n -= 1;
    if (h.n <= 0) delete this.data(p).hist[date];
  },

  /* Nettoyage à l'import / au chargement. */
  normalize(raw) {
    const num = (v, max) => { const n = Number(v); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
    const opt = (v, max) => (v == null || v === '' ? null : num(v, max));
    const per = (o) => ({ kcal: num(o && o.kcal, 900), prot: num(o && o.prot, 100), carb: num(o && o.carb, 100), fat: num(o && o.fat, 100), fib: opt(o && o.fib, 100), sug: opt(o && o.sug, 100), salt: opt(o && o.salt, 100) });
    const str = (v, n, re) => (typeof v === 'string' && (!re || re.test(v)) ? v.slice(0, n) : '');
    const out = { days: {}, recent: [], fav: [] };
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw.days || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(raw.days[d])).forEach((d) => {
      const l = raw.days[d].filter((e) => e && typeof e.name === 'string').slice(0, 80).map((e) => ({
        id: typeof e.id === 'string' && /^[\w-]{1,20}$/.test(e.id.slice(0, 20)) ? e.id.slice(0, 20) : 'f_' + Math.random().toString(36).slice(2, 8),
        name: e.name.slice(0, 60), g: num(e.g, 5000), meal: Number.isInteger(e.meal) && e.meal >= 0 && e.meal < 5 ? e.meal : 0,
        code: str(e.code, 16, /^c?\d{1,14}$/), grp: str(e.grp, 6, /^\d+$/), cat: str(e.cat, 80, /^[a-z]{2}:[\w-]+$/),
        kcal: num(e.kcal, 9000), prot: num(e.prot, 1000), carb: num(e.carb, 1000), fat: num(e.fat, 1000),
        fib: opt(e.fib, 1000), sug: opt(e.sug, 1000), salt: opt(e.salt, 100)
      }));
      if (l.length) out.days[d] = l;
    });
    // Totaux des jours anciens (v0.38) : date plausible et nombres positifs, sans limite de durée.
    const hist = {}, tot = (v, max) => { const n = Number(v); return isFinite(n) && n > 0 ? Math.min(max, Math.round(n * 10) / 10) : 0; };
    Object.keys(raw.hist && typeof raw.hist === 'object' ? raw.hist : {}).filter((d) => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)).forEach((d) => {
      const h = raw.hist[d];
      if (!h || typeof h !== 'object') return;
      const o = {};
      this.NUTR.forEach((k) => { o[k] = tot(h[k], k === 'kcal' ? 99999 : 9999); });
      o.n = Math.round(tot(h.n, 999)) || (o.kcal ? 1 : 0);
      if (o.n) hist[d] = o;
    });
    if (Object.keys(hist).length) out.hist = hist;
    const prods = (a, max) => (Array.isArray(a) ? a : []).filter((r) => r && typeof r.name === 'string').slice(0, max).map((r) => ({
      code: str(r.code, 16, /^c?\d{1,14}$/), name: r.name.slice(0, 60), brand: String(r.brand || '').slice(0, 40),
      grp: str(r.grp, 6, /^\d+$/), cat: str(r.cat, 80, /^[a-z]{2}:[\w-]+$/), ns: str(r.ns, 1, /^[a-e]$/),
      per: per(r.per), serving: num(r.serving, 2000) || null, lastG: num(r.lastG, 5000) || null,
      unit: typeof r.unit === 'string' && r.unit.length <= 24 && !/[<>]/.test(r.unit) ? r.unit : null
    }));
    out.recent = prods(raw.recent, 20);
    out.fav = prods(raw.fav, 15);
    if (Array.isArray(raw.dishes) && raw.dishes.length && K.myDishes) out.dishes = K.myDishes.normalize(raw.dishes); // Mes plats (v0.17.1)
    // Repas enregistrés (v0.18.3) : [{ id, name, meal, items: [{ prod, g }] }]
    if (Array.isArray(raw.meals) && raw.meals.length) {
      out.meals = raw.meals.filter((m) => m && typeof m.name === 'string' && Array.isArray(m.items)).slice(0, this.MAX_MEALS).map((m) => ({
        id: typeof m.id === 'string' && /^m_\w{1,16}$/.test(m.id) ? m.id : 'm_' + Math.random().toString(36).slice(2, 10),
        name: m.name.replace(/[<>]/g, '').slice(0, 40) || 'Mon repas',
        meal: Number.isInteger(m.meal) && m.meal >= 0 && m.meal < 5 ? m.meal : 0,
        items: prods(m.items.filter((x) => x && x.prod).map((x) => x.prod), 20).map((prod, i) => ({ prod, g: num(m.items.filter((x) => x && x.prod)[i].g, 5000) || 100 }))
      })).filter((m) => m.items.length);
    }
    return out;
  },

  /* ---------- Open Food Facts ---------- */
  _fromOff(code, p) {
    const n = p.nutriments || {};
    const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n.energy_100g != null ? Math.round(n.energy_100g / 4.184 * 10) / 10 : null); // kJ → kcal
    const brand = Array.isArray(p.brands) ? p.brands.join(', ') : (p.brands || '');
    const cats = Array.isArray(p.categories_tags) ? p.categories_tags.filter((c) => /^[a-z]{2}:[\w-]+$/.test(c)) : [];
    return {
      code: String(code || p.code || '').replace(/\D/g, ''),
      name: String(p.product_name_fr || p.product_name || 'Produit sans nom').trim().slice(0, 60),
      brand: brand.replace(/(^|, )xx:/g, '$1').slice(0, 40),
      per: { kcal: kcal, prot: n.proteins_100g, carb: n.carbohydrates_100g, fat: n.fat_100g, fib: n.fiber_100g, sug: n.sugars_100g, salt: n.salt_100g },
      serving: Number(p.serving_quantity) || null,
      unit: Number(p.serving_quantity) > 0 ? 'portion' : null,
      cat: cats.length ? cats[cats.length - 1].slice(0, 80) : '',
      ns: /^[a-e]$/.test(p.nutriscore_grade || '') ? p.nutriscore_grade : '',
      complete: kcal != null && n.proteins_100g != null
    };
  },
  async lookup(code) {
    let res;
    try {
      res = await fetch(this.API + encodeURIComponent(code) + '.json?lc=fr&fields=' + this.FIELDS);
    } catch (e) { throw new Error('Pas de connexion : impossible d\'interroger Open Food Facts.'); }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Open Food Facts ne répond pas (' + res.status + '). Réessaie plus tard.');
    const d = await res.json();
    return d.status === 1 && d.product ? this._fromOff(code, d.product) : null;
  },
  async search(q) {
    let res;
    try {
      res = await fetch(this.SEARCH + '?q=' + encodeURIComponent(q) + '&langs=fr&page_size=15&sort_by=-unique_scans_n&fields=code,product_name,product_name_fr,brands');
    } catch (e) { throw new Error('Pas de connexion : recherche impossible.'); }
    if (!res.ok) throw new Error('Recherche indisponible (' + res.status + '). Réessaie plus tard.');
    const d = await res.json();
    // La recherche donne nom + code ; les valeurs sont lues ensuite sur la fiche du produit (plus complète).
    return (d.hits || []).filter((h) => /^\d{6,14}$/.test(h.code || '')).map((h) => this._fromOff(h.code, h));
  },
  /* Produits de la même catégorie, mieux notés au Nutri-Score que l'actuel (A d'abord), vendus en France.
     Renvoie { list, failed } : failed = Open Food Facts n'a pas répondu. */
  async betterOff(cat, ns) {
    const grades = ['a', 'b', 'c', 'd'].filter((g) => !ns || g < ns).slice(0, 3);
    let failed = 0;
    for (const g of grades) {
      try {
        const res = await fetch(this.OFF_SEARCH + '?categories_tags=' + encodeURIComponent(cat) + '&nutrition_grades_tags=' + g + '&countries_tags=en:france&sort_by=unique_scans_n&page_size=4&fields=' + this.FIELDS);
        if (!res.ok) { failed++; continue; }
        const d = await res.json();
        const l = (d.products || []).map((x) => this._fromOff(x.code, x)).filter((x) => x.complete && x.name !== 'Produit sans nom');
        if (l.length) return { list: l, failed: false };
      } catch (e) { failed++; /* réponse invalide ou hors-ligne : note suivante */ }
    }
    return { list: [], failed: failed === grades.length };
  },

  /* ---------- Carte de l'onglet Programme ---------- */
  card(p) {
    const ui = K.ui;
    const esc = ui.esc;
    const d = ui.today();
    const today = this.entries(p, d);
    const a = K.nutrition.advice(p, d, today);
    const t = a.t, s = a.s;
    const bar = (v, max, label, unit) => {
      const pct = Math.min(100, Math.round(v / max * 100));
      const left = max - v;
      return '<div class="food-bar"><div class="food-bar-top"><span>' + label + '</span><span class="mono"><b>' + v + '</b> / ' + max + ' ' + unit
        + (left > 0 ? ' <span class="note" style="margin:0;">· reste ' + left + '</span>' : '') + '</span></div>'
        + '<div class="food-bar-track"><div class="food-bar-fill' + (v > max * 1.1 ? ' over' : '') + '" style="width:' + pct + '%"></div></div></div>';
    };
    const n = K.nutrition.settings(p);
    const f = this.data(p);
    const y = this.yesterdayMeal(p);
    const quick = (y ? '<button type="button" class="chip" onclick="K.food.likeYesterday()">↺ ' + esc(y.name) + ' comme hier</button>' : '')
      + f.fav.map((x, i) => '<button type="button" class="chip" onclick="K.food.addFav(' + i + ')">' + K.icon('star') + esc(x.name.length > 22 ? x.name.slice(0, 21) + '…' : x.name) + '</button>').join('');
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Mon assiette aujourd\'hui</div>'
      + '<button type="button" class="btn-secondary" onclick="K.food.openAdd()">' + K.icon('plus') + 'Repas</button></div>'
      + (n.set ? '' : '<div class="rationale-box" style="margin:0 0 10px;"><strong>Règle ton objectif nutrition</strong> (perdre, maintenir, prendre, poids visé, régime, allergies) pour des repères vraiment adaptés.'
        + '<div style="margin-top:8px;"><button type="button" class="btn-primary" onclick="K.food.openGoals()">Régler maintenant</button></div></div>')
      + bar(s.kcal, t.kcal, 'Calories' + (t.training ? ' · jour d\'entraînement' : ''), 'kcal') + bar(s.prot, t.protein, 'Protéines', 'g')
      + (quick ? '<div class="chip-row">' + quick + '</div>' : (today.length ? '' : '<p class="note" style="margin:6px 0;">Astuce : touche l\'étoile dans le journal pour créer tes favoris, ajoutés ensuite en 1 touche.</p>'))
      + (this._undo && this._undo.date === d ? '<button type="button" class="link-btn" onclick="K.food.undo()">↶ Annuler le dernier ajout</button>' : '')
      + (today.length ? '<p class="note" style="margin:6px 0;">' + esc(a.tips[0].text) + '</p>' : '')
      + '<div class="btn-row" style="margin-top:6px;">'
      + '<button type="button" class="btn-secondary" onclick="K.food.openDay(\'' + d + '\')">Journal' + (today.length ? ' (' + today.length + ')' : '') + '</button>'
      + '<button type="button" class="btn-secondary" onclick="K.food.openPlan()">Journée type</button></div>'
      + '</div>';
  },

  /* ---------- Journal d'un jour ---------- */
  /* Dans l'onglet Nutrition, le journal EST la page : on la redessine au lieu d'ouvrir une fenêtre. */
  openDay(date, keep) {
    if (date) this._day = date;
    if (K.state.tab === 'nutrition' && !keep) { K.ui.closeSheet(); K.app.render(); return; }
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Journal du ' + K.ui.esc(K.ui.fmtDate(this.day())) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>' + this.dayHtml(), { keepScroll: !!keep });
  },
  /* Repas du jour repliables (v0.29.1) : ouvert par défaut s'il contient des aliments. */
  _fold: {},
  // v0.33 : repas repliés par défaut (on déplie si on veut le détail)
  isOpen(i, has) { const v = this._fold[this.day() + '|' + i]; return v == null ? false : v; },
  toggleMeal(i, has) {
    const was = this.isOpen(i, has);
    K.ui.haptic && K.ui.haptic();
    const go = () => { this._fold[this.day() + '|' + i] = !was; this._redraw(); };
    if (K.motion && K.motion.fold) K.motion.fold('.meal-head[data-mi="' + i + '"]', was, go); else go();
  },
  foldAll(open) {
    const p = K.profiles.active(), n = K.nutrition.mealTargets(p, this.day()).length;
    const go = () => { for (let i = 0; i < n; i++) this._fold[this.day() + '|' + i] = !!open; this._redraw(); };
    const M = K.motion, scope = () => document.getElementById('sheetBackdrop').classList.contains('open') ? document.getElementById('sheetContent') : document.getElementById('app');
    const bodies = () => Array.from(scope().querySelectorAll('.meal-head + .fold-body'));
    if (!M || !M.collapseAll) { go(); return; }
    if (!open) { M.collapseAll(bodies(), go); return; }
    const key = (b) => b.previousElementSibling && b.previousElementSibling.dataset.mi;
    const before = new Set(bodies().map(key)); go(); M.expandAll(bodies().filter((b) => !before.has(key(b))));
  },
  _redraw() { if (K.state.tab === 'nutrition' && !document.getElementById('sheetBackdrop').classList.contains('open')) K.app.render(); else this.openDay(null, true); },
  dayHtml() {
    const p = K.profiles.active();
    const ui = K.ui;
    const esc = ui.esc;
    const d = this.day();
    const list = this.entries(p, d);
    const a = K.nutrition.advice(p, d, list);
    const s = a.s, t = a.t;
    const meals = K.nutrition.mealTargets(p, d);
    const goalSet = !!K.nutrition.settings(p).set; // sans objectif réglé : pas de cible par repas
    // 7 derniers jours : calories
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(K.nutrition.addDays(ui.today(), -i));
    const bars = days.map((x) => { const tt = this.totals(this.entries(p, x)); return { label: ui.fmtDate(x).slice(0, 5), v: tt.kcal, tip: ui.fmtDate(x) + ' : ' + tt.kcal + ' kcal, ' + tt.prot + ' g prot.' }; });
    const logged = days.filter((x) => this.entries(p, x).length);
    const avgK = logged.length ? logged.reduce((acc, x) => acc + this.totals(this.entries(p, x)).kcal, 0) / logged.length : 0;
    const avgP = logged.length ? logged.reduce((acc, x) => acc + this.totals(this.entries(p, x)).prot, 0) / logged.length : 0;
    const row = (e) => '<div class="list-row"><span style="min-width:0;"><b>' + esc(e.name) + '</b><br><span class="note" style="margin:0;">' + esc(this.qtyLabel(e)) + ' · ' + Math.round(e.kcal) + ' kcal · ' + ui.fmtNum(e.prot, 1) + ' g prot.</span></span>'
      + '<span style="display:flex;gap:4px;flex-shrink:0;"><button type="button" class="btn-ghost food-act" title="Favori" aria-label="Favori" onclick="K.food.toggleFav(\'' + e.id + '\')">' + (this.isFav(p, e) ? K.icon('star', 'ico-fill') : K.icon('star')) + '</button>' + (e.kcal >= 120 ? '<button type="button" class="btn-ghost food-act" title="Alternatives" aria-label="Alternatives" onclick="K.food.openSwaps(\'' + e.id + '\')">⇄</button>' : '')
      + '<button type="button" class="btn-icon-close" aria-label="Supprimer" onclick="K.food.remove(\'' + e.id + '\')">' + K.icon('x') + '</button></span></div>';
    const byMeal = meals.map((m, i) => {
      const l = list.filter((e) => Math.min(e.meal || 0, meals.length - 1) === i);
      const tt = this.totals(l);
      const open = this.isOpen(i, l.length > 0);
      return '<button type="button" class="meal-head' + (open ? ' open' : '') + '" data-mi="' + i + '" aria-expanded="' + open + '" onclick="K.food.toggleMeal(' + i + ',' + (l.length > 0) + ')">' + K.icon('chevron-right') + '<span>' + esc(m.name) + (l.length && !open ? ' <span class="meal-n">· ' + l.length + ' aliment' + (l.length > 1 ? 's' : '') + '</span>' : '') + '</span><span class="mono">' + tt.kcal + (goalSet ? ' / ' + m.kcal : '') + ' kcal</span></button>'
        + (open ? '<div class="fold-body">' + (l.length ? l.map(row).join('') + '<button type="button" class="link-btn save-meal" onclick="K.food.openSaveMeal(' + i + ')">' + K.icon('save') + 'Enregistrer ce repas</button>' : '<p class="note" style="margin:2px 0 4px 26px;">Rien de noté.</p>') + '</div>' : '');
    }).join('');
    const old = this.archived(p, d); // jour ancien : seul le total est gardé
    const anyOpen = meals.some((m, i) => this.isOpen(i, list.some((e) => Math.min(e.meal || 0, meals.length - 1) === i)));
    return '<div class="day-nav"><button type="button" class="btn-icon-close" aria-label="Jour précédent" onclick="K.food.shiftDay(-1)">' + K.icon('chevron-left') + '</button>'
      + '<b>' + (d === ui.today() ? 'Aujourd\'hui' : esc(ui.fmtDate(d))) + '</b>'
      + '<button type="button" class="btn-icon-close" aria-label="Jour suivant"' + (d >= ui.today() ? ' disabled' : '') + ' onclick="K.food.shiftDay(1)">' + K.icon('chevron-right') + '</button></div>'
      + (K.state.tab === 'nutrition' ? '' : '<div class="grid-4" style="margin-bottom:10px;">'
      + [[s.kcal, 'kcal', t.kcal], [s.prot + ' g', 'prot.', t.protein], [s.carb + ' g', 'gluc.', t.carbs], [s.fat + ' g', 'lip.', t.fat]].map((x) =>
        '<div class="macro-box"><div class="macro-val">' + x[0] + '</div><div class="macro-lbl">' + x[1] + ' / ' + x[2] + '</div></div>').join('') + '</div>')
      + (() => { // v0.33 : conseils et repères regroupés dans un volet replié, pour qui veut les lire.
        if (this.TIPS_OFF) return ''; // v0.34.1 : « Conseils et repères » retirés de l'appli (code gardé : TIPS_OFF = false pour les remettre)
        const tips = K.state.tab === 'nutrition' ? a.tips.filter((x) => !x.k) : a.tips;
        const items = tips.map((x) => '<p>' + esc(x.text) + '</p>');
        if (a.heavy.length) items.push('<p><strong>Ce qui pèse le plus :</strong> ' + a.heavy.map((e) => esc(e.name) + ' (' + Math.round(e.kcal) + ' kcal) <button type="button" class="link-btn" style="display:inline;padding:0;min-height:0;" onclick="K.food.openSwaps(\'' + e.id + '\')">alternatives</button>').join(' · ') + '</p>');
        if (logged.length) items.push('<p>Moyenne des jours notés sur 7 jours : ' + Math.round(avgK) + ' kcal et ' + Math.round(avgP) + ' g de protéines (repères : ' + t.kcal + ' kcal, ' + t.protein + ' g). C\'est cette moyenne qui compte, pas un jour isolé.</p>');
        items.push('<p>Pas besoin de tout noter toute la vie : 1 à 2 semaines suffisent pour savoir où tu en es. Valeurs Ciqual (ANSES) ou Open Food Facts (base collaborative) : vérifie l\'étiquette en cas de doute.</p>');
        // v0.34.1 : la pastille compte les conseils pas encore lus ; ouvrir le volet les marque lus.
        const keys = tips.map((x) => x.text).concat(a.heavy.map((e) => 'lourd:' + e.name));
        this._tipKeys = keys;
        const seen = (p.tipsRead && p.tipsRead.list) || [];
        const n = keys.filter((k) => seen.indexOf(k) < 0).length;
        return '<details class="nutri-tips"' + (this._tipsOpen ? ' open' : '') + ' ontoggle="K.food.tipsToggle(this)"><summary>' + K.icon('lightbulb') + '<span>Conseils et repères</span>' + (n ? '<b class="nt-n">' + n + '</b>' : '') + K.icon('chevron-down') + '</summary><div class="nt-body">' + items.join('') + '</div></details>';
      })()
      + this.ideaHtml(p, d, list)
      + (old ? '<p class="note" style="margin:4px 0 0;">' + (list.length ? 'Total du jour gardé, avec ce que tu viens d\'ajouter.' : 'Le détail des repas est gardé ' + this.KEEP_DAYS + ' jours. Pour ce jour, il reste le total : ' + s.kcal.toLocaleString('fr-FR') + ' kcal et ' + ui.fmtNum(s.prot) + ' g de protéines.') + '</p>' : '')
      + (old && !list.length ? '' : '<div class="meal-fold"><button type="button" class="link-btn" onclick="K.food.foldAll(' + !anyOpen + ')">' + K.icon(anyOpen ? 'chevron-up' : 'chevron-down') + (anyOpen ? 'Tout replier' : 'Tout déplier') + '</button></div>' + byMeal)
      + (K.state.tab === 'nutrition' ? '' : '<button type="button" class="btn-primary" style="width:100%;margin-top:12px;" onclick="K.food.openAdd()">' + K.icon('plus') + 'Ajouter un aliment</button>') // v0.33 : dans l'onglet, juste sous les cercles
      + (K.state.tab === 'nutrition' ? '' : '<button type="button" class="btn-secondary" style="width:100%;margin-top:6px;" onclick="K.food.openPlan()">Mon plan et ma journée type</button>'
      + '<div class="label-xs" style="margin-top:16px;">Calories sur 7 jours</div>' + K.charts.bars(bars, { fmt: (v) => String(Math.round(v)) }));
  },
  /* v0.33 : dans l'onglet Nutrition, les 7 jours vont en bas de page (pas liés au jour affiché). */
  weekHtml(p) {
    const ui = K.ui, days = [];
    for (let i = 6; i >= 0; i--) days.push(K.nutrition.addDays(ui.today(), -i));
    const bars = days.map((x) => { const tt = this.totals(this.entries(p, x)); return { label: ui.fmtDate(x).slice(0, 5), v: tt.kcal, tip: ui.fmtDate(x) + ' : ' + tt.kcal + ' kcal, ' + tt.prot + ' g prot.' }; });
    return '<div class="label-xs" style="margin-top:0;">Calories sur 7 jours</div>' + (bars.some((b) => b.v > 0) ? K.charts.bars(bars, { fmt: (v) => String(Math.round(v)) }) : '<p class="note" style="margin:6px 0 0;">Rien de noté ces 7 derniers jours.</p>') + this.monthsHtml(p);
  },
  /* Moyenne par mois (v0.38), jours notés seulement, sans aujourd'hui (journée pas finie). 12 mois au plus, dès 2 mois notés. */
  months(p) {
    const f = this.data(p), today = K.ui.today(), by = {};
    new Set(Object.keys(f.days).concat(Object.keys(f.hist || {}))).forEach((d) => {
      if (d >= today) return;
      const t = this.dayTotals(p, d);
      if (!t.n) return;
      const m = by[d.slice(0, 7)] = by[d.slice(0, 7)] || { days: 0, kcal: 0, prot: 0 };
      m.days++; m.kcal += t.kcal; m.prot += t.prot;
    });
    return Object.keys(by).sort().slice(-12).map((k) => ({ month: k, days: by[k].days, kcal: Math.round(by[k].kcal / by[k].days), prot: Math.round(by[k].prot / by[k].days) }));
  },
  monthsHtml(p) {
    const l = this.months(p);
    if (l.length < 2) return '';
    const bars = l.map((m) => { const lb = m.month.slice(5) + '/' + m.month.slice(2, 4); return { label: lb, v: m.kcal, tip: lb + ' : ' + m.kcal + ' kcal et ' + m.prot + ' g prot. par jour (' + m.days + ' jour' + (m.days > 1 ? 's notés)' : ' noté)') }; });
    return '<div class="label-xs" style="margin-top:16px;">Calories par jour, moyenne du mois</div>' + K.charts.bars(bars, { fmt: (v) => String(Math.round(v)), hint: 'Touche une barre pour voir la valeur' });
  },
  /* Idée pour le prochain repas (v0.29.1) : à partir de 14 h, repliable, « Une autre idée ». */
  TIPS_OFF: true,
  _ideaShift: 0,
  /* v0.34.1 : volet « Conseils et repères » ouvert = conseils lus (on garde les 60 derniers lus). */
  tipsToggle(el) {
    this._tipsOpen = el.open;
    if (!el.open) return;
    const p = K.profiles.active();
    if (!p) return;
    const seen = (p.tipsRead && p.tipsRead.list) || [];
    const add = (this._tipKeys || []).filter((k) => seen.indexOf(k) < 0);
    const b = el.querySelector('.nt-n');
    if (b) b.remove();
    if (!add.length) return;
    p.tipsRead = { list: seen.concat(add).slice(-60) };
    K.db.save();
  },
  _ideaOpen: false,
  ideaHtml(p, d, list) {
    const x = K.nutrition.idea(p, d, list, new Date(), this._ideaShift), esc = K.ui.esc;
    this._idea = x;
    if (!x) return '';
    const title = x.late ? 'Idée pour finir la journée' : 'Idée pour ' + (/Dîner/.test(x.name) ? 'ton dîner' : 'ta ' + x.name.toLowerCase());
    return '<details class="idea-box"' + (this._ideaOpen ? ' open' : '') + ' ontoggle="K.food._ideaOpen=this.open">'
      + '<summary>' + K.icon('chevron-right') + '<span><b>' + esc(title) + '</b><span class="note">≈ ' + x.total.kcal + ' kcal · ' + x.total.prot + ' g de protéines</span></span></summary>'
      + x.items.map((it) => '<div class="list-row"><span style="min-width:0;">' + esc(it.name) + '<br><span class="note" style="margin:0;">' + esc(it.text) + '</span></span><span class="mono" style="white-space:nowrap;">' + it.kcal + ' kcal</span></div>').join('')
      + '<p class="note">D\'après ce qu\'il te reste (' + x.remK + ' kcal, ' + x.remP + ' g de protéines)' + (x.next ? ', en gardant de la place pour le ' + esc(x.next.toLowerCase()) : '') + (x.habit ? ', avec des aliments que tu manges souvent' : '') + '.</p>'
      + '<div class="btn-row"><button type="button" class="btn-primary" onclick="K.food.addIdea()">' + K.icon('plus') + 'Ajouter</button>'
      + '<button type="button" class="btn-secondary" onclick="K.food.otherIdea()">' + K.icon('refresh-cw') + 'Une autre idée</button></div></details>';
  },
  otherIdea() { this._ideaShift++; this._ideaOpen = true; K.ui.haptic && K.ui.haptic(); this._redraw(); },
  addIdea() {
    const x = this._idea;
    if (!x) return;
    const list = x.items.map((it) => ({ prod: K.foods.product(it.code), g: it.g, meal: x.meal })).filter((y) => y.prod);
    if (!list.length) return;
    this._ideaShift = 0; this._ideaOpen = false;
    this._addMany(list, x.name + ' (' + list.length + ' aliment' + (list.length > 1 ? 's' : '') + ')');
  },
  /* « 2 œufs » si la quantité tombe sur des unités, sinon « 110 g ». */
  qtyLabel(e) {
    const prod = this._prodOf(e);
    let unit = prod.unit, serving = prod.serving;
    if (!unit && /^c\d+$/.test(e.code || '')) { const c = K.foods.product(e.code.slice(1)); if (c) { unit = c.unit; serving = c.serving; } }
    return K.foods.count(e.g, serving, unit) || K.ui.fmtNum(e.g) + ' g';
  },
  shiftDay(n) { this._day = K.nutrition.addDays(this.day(), n); if (this._day > K.ui.today()) this._day = K.ui.today(); this.openDay(); },
  quickAdd(code, g) {
    const prod = K.foods.product(code);
    if (!prod) return;
    const p = K.profiles.active();
    this.add(p, prod, g);
    K.ui.toast('Ajouté : ' + prod.name + ' (' + (K.foods.count(g, prod.serving, prod.unit) || g + ' g') + ').');
    this.openDay();
    K.app.render();
  },

  /* ---------- Repas en 1 geste : favoris, « comme hier », journée type ---------- */
  _key(x) { return x.code || x.name; },
  /* Produit (valeurs pour 100 g) reconstitué à partir d'une ligne du journal. */
  _prodOf(e) {
    const p = K.profiles.active();
    const rec = this.data(p).recent.find((r) => this._key(r) === this._key(e));
    if (rec) return rec;
    if (e.code && K.foods.product(e.code)) return K.foods.product(e.code);
    const per = {};
    this.NUTR.forEach((k) => { per[k] = e[k] == null || !e.g ? (['fib', 'sug', 'salt'].includes(k) ? null : 0) : Math.round(e[k] / e.g * 1000) / 10; });
    return { code: e.code || '', name: e.name, grp: e.grp || '', cat: e.cat || '', per };
  },
  isFav(p, x) { return this.data(p).fav.some((f) => this._key(f) === this._key(x)); },
  toggleFav(id) {
    const p = K.profiles.active();
    const e = this.entries(p).find((x) => x.id === id);
    if (!e) return;
    const f = this.data(p);
    if (this.isFav(p, e)) { f.fav = f.fav.filter((x) => this._key(x) !== this._key(e)); K.ui.toast('Retiré des favoris.'); }
    else {
      if (f.fav.length >= 15) { K.ui.toast('15 favoris maximum : retire-en un d\'abord.'); return; }
      f.fav.push(Object.assign({}, this._prodOf(e), { lastG: e.g }));
      K.ui.toast('Ajouté aux favoris : 1 touche depuis l\'écran Aujourd\'hui.');
    }
    K.db.save();
    K.ui.haptic();
    this.openDay();
    K.app.render();
  },
  /* Ajoute des aliments au journal d'aujourd'hui, avec annulation possible. */
  _addMany(list, label, date) {
    const p = K.profiles.active();
    const d = date || K.ui.today();
    const ids = list.map((x) => this.add(p, x.prod, x.g, d, x.meal).id);
    this._undo = { date: d, ids };
    K.ui.haptic();
    K.app.render();
    K.ui.toast(label + ' · touche « Annuler » sur l\'écran Aujourd\'hui si erreur.', 3500);
  },
  undo() {
    const u = this._undo;
    if (!u) return;
    const f = this.data(K.profiles.active());
    f.days[u.date] = (f.days[u.date] || []).filter((e) => !u.ids.includes(e.id));
    if (!f.days[u.date].length) delete f.days[u.date];
    this._undo = null;
    K.db.save();
    K.app.render();
    K.ui.toast('Annulé.');
  },
  addFav(i) {
    const p = K.profiles.active();
    const x = this.data(p).fav[i];
    if (!x) return;
    this._addMany([{ prod: x, g: x.lastG || x.serving || 100, meal: this.mealNow(p) }], x.name + ' (' + (K.foods.count(x.lastG || x.serving, x.serving, x.unit) || K.ui.fmtNum(x.lastG || x.serving || 100) + ' g') + ')');
  },
  /* ---------- Repas enregistrés (v0.18.3) : un repas habituel ajouté en 1 toucher ---------- */
  savedMeals(p) { const f = this.data(p); if (!Array.isArray(f.meals)) f.meals = []; return f.meals; },
  _mealName(p, i) { const l = K.nutrition.MEALS[K.nutrition.settings(p).meals]; return l[Math.min(i, l.length - 1)][0]; },
  /* Ouvre la fenêtre pour nommer le repas (aliments du repas i du jour affiché). */
  openSaveMeal(i) {
    const p = K.profiles.active(), esc = K.ui.esc;
    const n = K.nutrition.MEALS[K.nutrition.settings(p).meals].length;
    const list = this.entries(p).filter((e) => Math.min(e.meal || 0, n - 1) === i);
    if (!list.length) return;
    this._saveMeal = { meal: i, list };
    const t = this.totals(list);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Enregistrer ce repas</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 8px;">Tu pourras l\'ajouter ensuite en 1 toucher, avec les mêmes quantités.</p>'
      + list.map((e) => '<div class="list-row"><span style="min-width:0;">' + esc(e.name) + '</span><span class="mono" style="white-space:nowrap;">' + esc(this.qtyLabel(e)) + '</span></div>').join('')
      + '<p class="note">' + t.kcal + ' kcal · ' + t.prot + ' g de protéines</p>'
      + '<label class="label-xs" for="mealName">Nom</label>'
      + '<input id="mealName" type="text" maxlength="40" value="' + esc(this._mealName(p, i) + ' habituel') + '">'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:12px;" onclick="K.food.saveMeal()">' + K.icon('save') + 'Enregistrer</button>');
  },
  saveMeal(typed) {
    const p = K.profiles.active(), x = this._saveMeal;
    if (!x) return;
    if (typed == null) { const el = document.getElementById('mealName'); typed = el ? el.value : ''; }
    const name = String(typed || '').replace(/[<>]/g, '').trim().slice(0, 40) || this._mealName(p, x.meal);
    const l = this.savedMeals(p);
    if (l.length >= this.MAX_MEALS) { K.ui.toast(this.MAX_MEALS + ' repas enregistrés au maximum : supprime-en un (Ajouter un aliment).'); return; }
    const nm = (this.normalize({ meals: [{ id: 'm_' + Date.now().toString(36), name, meal: x.meal, items: x.list.map((e) => ({ prod: this._prodOf(e), g: e.g })) }] }).meals || [])[0];
    if (!nm) return;
    l.push(nm);
    K.db.save();
    this._saveMeal = null;
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('« ' + name + ' » enregistré : il est dans les raccourcis de Nutrition.', 3500);
  },
  addSaved(id) {
    const p = K.profiles.active(), m = this.savedMeals(p).find((x) => x.id === id);
    if (!m) return;
    K.ui.closeSheet();
    const n = K.nutrition.MEALS[K.nutrition.settings(p).meals].length;
    this._addMany(m.items.map((x) => ({ prod: x.prod, g: x.g, meal: Math.min(m.meal, n - 1) })), m.name + ' (' + m.items.length + ' aliment' + (m.items.length > 1 ? 's' : '') + ')', this.day());
  },
  /* Gérer les repas enregistrés (v0.29.1) : renommer, changer de repas, retirer un aliment, supprimer. */
  openSaved(openId) {
    const p = K.profiles.active(), esc = K.ui.esc, l = this.savedMeals(p), names = K.nutrition.MEALS[K.nutrition.settings(p).meals].map((m) => m[0]);
    if (openId !== undefined) { this._savedOpen = openId; this._delAsk = null; }
    const body = l.length ? l.map((m) => {
      const t = this.totals(m.items.map((x) => this.portion(x.prod.per, x.g))), open = this._savedOpen === m.id;
      return '<div class="sm-item' + (open ? ' open' : '') + '"><button type="button" class="meal-head' + (open ? ' open' : '') + '" aria-expanded="' + open + '" onclick="K.food.openSaved(' + (open ? 'null' : '\'' + m.id + '\'') + ')">' + K.icon('chevron-right') + '<span>' + esc(m.name) + ' <span class="meal-n">· ' + m.items.length + ' aliment' + (m.items.length > 1 ? 's' : '') + '</span></span><span class="mono">' + t.kcal + ' kcal</span></button>'
        + (open ? '<div class="sm-body"><label class="label-xs" for="sm_name">Nom</label><input id="sm_name" type="text" maxlength="40" autocomplete="off" value="' + esc(m.name) + '" onchange="K.food.renameSaved(\'' + m.id + '\',this.value)">'
          + '<div class="label-xs" style="margin-top:10px;">Ajouté dans</div><div class="sm-slots" style="grid-template-columns:repeat(' + (names.length === 5 ? 3 : names.length) + ',minmax(0,1fr))">' + names.map((n, i) => '<button type="button" class="chip' + (Math.min(m.meal, names.length - 1) === i ? ' active' : '') + '"' + (names.length === 5 && i === 4 ? ' style="grid-column:span 2"' : '') + ' aria-pressed="' + (Math.min(m.meal, names.length - 1) === i) + '" onclick="K.food.slotSaved(\'' + m.id + '\',' + i + ')">' + esc((K.tabs.nutrition.SHORT || {})[n] || n) + '</button>').join('') + '</div>'
          + '<div class="label-xs" style="margin-top:10px;">Aliments</div>'
          + m.items.map((x, j) => '<div class="list-row"><span style="min-width:0;">' + esc(x.prod.name) + '<br><span class="note" style="margin:0;">' + esc(K.foods.count(x.g, x.prod.serving, x.prod.unit) || K.ui.fmtNum(x.g) + ' g') + ' · ' + Math.round(this.portion(x.prod.per, x.g).kcal) + ' kcal</span></span>'
            + (m.items.length > 1 ? '<button type="button" class="btn-icon-close" aria-label="Retirer ' + esc(x.prod.name) + '" onclick="K.food.dropSavedItem(\'' + m.id + '\',' + j + ')">' + K.icon('x') + '</button>' : '') + '</div>').join('')
          + '<div class="btn-row" style="margin-top:12px;"><button type="button" class="btn-primary" onclick="K.food.addSaved(\'' + m.id + '\')">' + K.icon('plus') + 'Ajouter aujourd\'hui</button>'
          + (this._delAsk === m.id ? '<button type="button" class="btn-secondary danger" onclick="K.food.removeSaved(\'' + m.id + '\',1)">' + K.icon('trash-2') + 'Confirmer</button>' : '<button type="button" class="btn-secondary" onclick="K.food._delAsk=\'' + m.id + '\';K.food.openSaved()">' + K.icon('trash-2') + 'Supprimer</button>') + '</div></div>' : '') + '</div>';
    }).join('') : '<p class="note">Aucun repas enregistré. Dans le journal, sous un repas noté, touche « Enregistrer ce repas » pour l\'ajouter ensuite en 1 toucher.</p>';
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes repas enregistrés</div><button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>' + body, { keepScroll: openId === undefined });
  },
  _savedById(id) { return this.savedMeals(K.profiles.active()).find((x) => x.id === id); },
  renameSaved(id, v) { const m = this._savedById(id), name = String(v || '').replace(/[<>]/g, '').trim().slice(0, 40); if (!m || !name) return; m.name = name; K.db.save(); K.app.render(); this.openSaved(); },
  slotSaved(id, i) { const m = this._savedById(id); if (!m) return; m.meal = i; K.db.save(); this.openSaved(); },
  dropSavedItem(id, j) { const m = this._savedById(id); if (!m || m.items.length < 2) return; const x = m.items.splice(j, 1)[0]; K.db.save(); K.app.render(); this.openSaved(); K.ui.toast(x.prod.name.split(',')[0] + ' retiré de « ' + m.name + ' ».'); },
  removeSaved(id, fromManager) {
    const p = K.profiles.active(), l = this.savedMeals(p), i = l.findIndex((x) => x.id === id);
    if (i < 0) return;
    const m = l.splice(i, 1)[0];
    K.db.save();
    if (fromManager) { this._savedOpen = null; K.app.render(); this.openSaved(); } else this.openAdd();
    K.ui.toast('« ' + m.name + ' » retiré des repas enregistrés (ton journal ne change pas).', 3500);
  },
  savedSection(p) {
    const l = this.savedMeals(p), esc = K.ui.esc;
    if (!l.length) return '';
    return '<div class="label-xs" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;"><span>Mes repas enregistrés</span><button type="button" class="link-btn" onclick="K.food.openSaved(null)">' + K.icon('pencil') + 'Gérer</button></div>' + l.map((m) => {
      const t = this.totals(m.items.map((x) => this.portion(x.prod.per, x.g)));
      return '<div class="list-row"><button type="button" class="hist-row saved-meal" onclick="K.food.addSaved(\'' + m.id + '\')"><span style="min-width:0;"><b>' + esc(m.name) + '</b><br><span class="note" style="margin:0;">'
        + esc(m.items.map((x) => x.prod.name.split(',')[0]).join(', ').slice(0, 70)) + '</span></span><span class="note" style="margin:0;flex-shrink:0;">' + t.kcal + ' kcal</span></button>'
        + '<button type="button" class="btn-icon-close" aria-label="Supprimer ' + esc(m.name) + '" onclick="K.food.removeSaved(\'' + m.id + '\')">' + K.icon('x') + '</button></div>';
    }).join('');
  },
  /* Repas « comme hier » : le même repas noté la veille (repas en cours selon l'heure). */
  yesterdayMeal(p) {
    const meal = this.mealNow(p);
    const y = K.nutrition.addDays(K.ui.today(), -1);
    const n = K.nutrition.MEALS[K.nutrition.settings(p).meals].length;
    const list = this.entries(p, y).filter((e) => Math.min(e.meal || 0, n - 1) === meal);
    const done = this.entries(p, K.ui.today()).some((e) => Math.min(e.meal || 0, n - 1) === meal);
    return list.length && !done ? { meal, name: K.nutrition.MEALS[K.nutrition.settings(p).meals][meal][0], list } : null;
  },
  likeYesterday() {
    const p = K.profiles.active();
    const y = this.yesterdayMeal(p);
    if (!y) return;
    this._addMany(y.list.map((e) => ({ prod: this._prodOf(e), g: e.g, meal: y.meal })), y.name + ' comme hier (' + y.list.length + ' aliment' + (y.list.length > 1 ? 's' : '') + ')');
  },
  /* Copie un repas (ou toute la journée type) dans le journal d'aujourd'hui. */
  copyPlan(mealIdx) {
    const p = K.profiles.active();
    const plan = this._plan || [];
    const meals = mealIdx == null ? plan.map((m, i) => i) : [mealIdx];
    const list = [];
    meals.forEach((i) => (plan[i] ? plan[i].items : []).forEach((it) => { const prod = K.foods.product(it.code); if (prod) list.push({ prod, g: it.g, meal: i }); }));
    if (!list.length) return;
    closeSheet();
    this._addMany(list, mealIdx == null ? 'Journée type notée' : plan[mealIdx].name + ' noté');
  },

  /* ---------- Alternatives ---------- */
  async openSwaps(id) {
    const p = K.profiles.active();
    const e = this.entries(p).find((x) => x.id === id);
    if (!e) return;
    const esc = K.ui.esc;
    const rec = this.data(p).recent.find((r) => r.code && r.code === e.code);
    const per = rec ? rec.per : { kcal: e.g ? e.kcal / e.g * 100 : 0, prot: e.g ? e.prot / e.g * 100 : 0 };
    const sw = K.foods.swapsFor({ name: e.name, grp: e.grp, per }, p);
    const item = (x) => '<div class="list-row"><span style="min-width:0;"><b>' + esc(x.name) + '</b>' + (x.brand && x.brand !== 'Ciqual' ? ' <span class="note" style="margin:0;">' + esc(x.brand) + '</span>' : '')
      + (x.ns ? ' <span class="tag">Nutri-Score ' + x.ns.toUpperCase() + '</span>' : '')
      + '<br><span class="note" style="margin:0;">' + Math.round(x.per.kcal) + ' kcal · ' + K.ui.fmtNum(x.per.prot || 0, 1) + ' g prot. pour 100 g</span></span></div>';
    const head = '<div class="card-header"><div class="section-title" style="margin:0;">Alternatives</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Pour : <b>' + esc(e.name) + '</b> (' + Math.round(e.kcal) + ' kcal, ' + Math.round(per.kcal) + ' kcal/100 g)</p>';
    const base = head + (sw.why ? '<div class="rationale-box">' + esc(sw.why) + '</div>' : '')
      + (sw.items.length ? '<div class="label-xs">Aliments de base (Ciqual)</div>' + sw.items.map(item).join('') : '')
      + '<p class="note">Autre option toujours valable : garder l\'aliment et réduire la portion de moitié (−' + Math.round(e.kcal / 2) + ' kcal).</p>';
    K.ui.openSheet(base + (e.cat ? '<div id="offAlt"><p class="note">Recherche de produits mieux notés…</p></div>' : '')
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openDay()">← Retour au journal</button>');
    if (e.cat) {
      const r = await this.betterOff(e.cat, rec && rec.ns);
      const box = document.getElementById('offAlt');
      if (box) box.innerHTML = r.list.length ? '<div class="label-xs">Même rayon, meilleur Nutri-Score (Open Food Facts)</div>' + r.list.map(item).join('')
        : '<p class="note">' + (r.failed ? 'Open Food Facts ne répond pas pour l\'instant : réessaie plus tard.' : 'Pas de produit mieux noté trouvé dans ce rayon.') + '</p>';
    }
  },

  /* ---------- Ajouter ---------- */
  /* keep = garder le mode « ingrédient d'un plat » (retours internes). */
  openAdd(keep) {
    if (!keep) this._pickFor = null;
    const pick = this._pickFor === 'dish';
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const rec = this.data(p).recent.filter((r) => !pick || r.brand !== 'Mon plat');
    this._rec = rec;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + (pick ? 'Ingrédient du plat' : 'Ajouter un aliment') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (pick ? '<button type="button" class="btn-ghost" style="width:100%;margin-bottom:8px;" onclick="K.food._pickFor=null;K.myDishes.render()">' + K.icon('chevron-left') + 'Retour au plat</button>'
        : this.day() !== K.ui.today() ? '<p class="note">Ajout au ' + esc(K.ui.fmtDate(this.day())) + '.</p>' : '')
      + '<button type="button" class="btn-primary" style="width:100%;margin-bottom:10px;" onclick="K.food.openScan()">Scanner un code-barres</button>'
      + '<div class="btn-row" style="margin-bottom:10px;"><input id="foodQ" type="search" placeholder="Rechercher (ex. poulet, riz, skyr)" autocomplete="off" oninput="K.food.localSearch()" onkeydown="if(event.key===\'Enter\')K.food.localSearch()">'
      + '</div>'
      + '<div id="foodResults"></div>'
      + (!pick ? this.savedSection(p) : '')
      + (!pick && K.myDishes ? '<div id="myDishesBox">' + K.myDishes.section(p) + '</div>' : '')
      + (rec.length ? '<div class="label-xs" style="margin-top:12px;">Récents</div>' + rec.map((r, i) =>
        '<button type="button" class="list-row hist-row" onclick="K.food.pickRecent(' + i + ')"><span style="min-width:0;"><b>' + esc(r.name) + '</b>'
        + (r.brand ? '<br><span class="note" style="margin:0;">' + esc(r.brand) + '</span>' : '') + '</span><span class="note" style="margin:0;flex-shrink:0;">' + (K.foods.isDish(r) && r.serving ? Math.round(r.per.kcal * r.serving / 100) + ' kcal/portion' : Math.round(r.per.kcal) + ' kcal/100 g') + '</span></button>').join('') : '')
      + '<button type="button" class="link-btn" style="margin-top:12px;" onclick="K.food.openManual()">Saisie manuelle (' + (pick ? 'valeurs de l\'étiquette' : 'restaurant, étiquette') + ')</button>');
  },
  pickRecent(i) {
    const p = K.profiles.active(), r = (this._rec || this.data(p).recent)[i];
    if (!r) return;
    // Mon plat : valeurs à jour (le plat a pu être modifié depuis).
    if (r.brand === 'Mon plat' && K.myDishes) { const d = K.myDishes.list(p).find((x) => x.name === r.name); if (d) { this.openQty(K.myDishes.product(d)); return; } }
    this.openQty(r);
  },
  pickDish(i) { const r = (this._dishes || [])[i]; if (r) this.openQty(r); },
  pickCiqual(code) { const prod = K.foods.product(code); if (prod) this.openQty(prod); },

  /* Recherche instantanée dans Ciqual (hors-ligne) + bouton pour les produits du commerce. */
  localSearch(moreDishes) {
    const el = document.getElementById('foodResults');
    const q = (document.getElementById('foodQ').value || '').trim().slice(0, 60);
    if (!el) return;
    if (/^\d{8,14}$/.test(q)) { el.innerHTML = '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.food.byCode(\'' + q + '\')">Chercher le code-barres ' + q + '</button>'; return; }
    if (q.length < 2) { el.innerHTML = ''; const box = document.getElementById('myDishesBox'); if (box) box.hidden = false; return; }
    const esc = K.ui.esc;
    const l = K.foods.search(q, 12);
    const all = K.foods.dishes ? K.foods.dishes(q, 400) : [];
    const dl = this._dishes = moreDishes ? all : all.slice(0, 3);
    const pick = this._pickFor === 'dish';
    const mine = !pick && K.myDishes ? K.myDishes.search(K.profiles.active(), q) : [];
    const box = document.getElementById('myDishesBox');
    if (box) box.hidden = true;
    el.innerHTML = (mine.length ? '<div class="label-xs">Mes plats</div>' + K.myDishes.rows(mine) + '<div style="height:10px;"></div>' : '')
      + (dl.length ? '<div class="label-xs">Plats Gamelle &amp; Panier</div>' + dl.map((r, i) => '<button type="button" class="list-row hist-row" onclick="K.food.pickDish(' + i + ')"><span style="min-width:0;">' + esc(r.name) + '</span>'
      + '<span class="note" style="margin:0;flex-shrink:0;text-align:right;">' + r.prot + ' g prot.<br>' + Math.round(r.kcal) + ' kcal</span></button>').join('')
      + (all.length > dl.length ? '<button type="button" class="link-btn" style="min-height:44px;" onclick="K.food.localSearch(1)">Voir les ' + all.length + ' plats</button>' : '') + '<div style="height:10px;"></div>' : '')
      + (l.length ? '<div class="label-xs">Aliments de base (Ciqual)</div>' + l.map((r) => '<button type="button" class="list-row hist-row" onclick="K.food.pickCiqual(' + r.code.slice(1) + ')"><span style="min-width:0;">' + esc(r.name) + '</span>'
      + '<span class="note" style="margin:0;flex-shrink:0;">' + Math.round(r.per.kcal) + ' kcal</span></button>').join('') : '<p class="note">Rien dans la table Ciqual.</p>')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;" onclick="K.food.doSearch()">Produits du commerce (Open Food Facts)</button><div id="offResults"></div>';
  },

  async doSearch() {
    const el = document.getElementById('offResults') || document.getElementById('foodResults');
    const q = (document.getElementById('foodQ').value || '').trim().slice(0, 60);
    if (q.length < 2) { K.ui.toast('Tape au moins 2 lettres.'); return; }
    if (/^\d{8,14}$/.test(q)) { this.byCode(q); return; } // code-barres tapé à la main
    el.innerHTML = '<p class="note">Recherche…</p>';
    try {
      const l = await this.search(q);
      this._results = l;
      const esc = K.ui.esc;
      el.innerHTML = l.length ? l.map((r) => '<button type="button" class="list-row hist-row" onclick="K.food.byCode(\'' + r.code + '\')"><span style="min-width:0;"><b>' + esc(r.name) + '</b>'
        + (r.brand ? '<br><span class="note" style="margin:0;">' + esc(r.brand) + '</span>' : '') + '</span><span class="note" style="margin:0;flex-shrink:0;">›</span></button>').join('')
        : '<p class="note">Aucun produit trouvé. Essaie un autre mot, ou la saisie manuelle.</p>';
    } catch (e) { el.innerHTML = '<div class="error-box">' + K.ui.esc(e.message) + '</div>'; }
  },

  async byCode(code) {
    K.ui.openSheet('<p class="note">Recherche du produit ' + K.ui.esc(code) + '…</p>');
    try {
      const prod = await this.lookup(code);
      if (!prod) { this.openManual('Produit ' + code + ' inconnu d\'Open Food Facts. Tu peux le saisir à la main (valeurs sur l\'étiquette, pour 100 g).', code); return; }
      if (!prod.complete) { this.openManual('Valeurs incomplètes pour « ' + prod.name + ' ». Complète-les depuis l\'étiquette (pour 100 g).', code, prod); return; }
      this.openQty(prod);
    } catch (e) { K.ui.openSheet('<div class="error-box">' + K.ui.esc(e.message) + '</div><button type="button" class="btn-secondary" onclick="K.food.openAdd(1)">' + K.icon('chevron-left') + 'Retour</button>'); }
  },

  openQty(prod) {
    // Aliment Ciqual : unité à jour depuis la table (les anciens récents n'en avaient pas).
    if (/^c\d+$/.test(prod.code || '') && !prod.unit) { const c = K.foods.product(prod.code.slice(1)); if (c && c.unit) prod = Object.assign({}, prod, { unit: c.unit, serving: c.serving }); }
    this._prod = prod;
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const g = prod.lastG || prod.serving || 100;
    const hasUnit = !!(prod.unit && prod.serving);
    const dish = K.foods.isDish && K.foods.isDish(prod); // plat Gamelle ou Mon plat : en portions seulement
    const pick = this._pickFor === 'dish'; // ingrédient d'un de mes plats
    // À l'unité par défaut, sauf si la dernière fois la quantité était pesée (pas un nombre de demi-unités).
    this._dish = dish;
    this._mode = dish ? 'n' : !pick && hasUnit && (!prod.lastG || K.foods.count(prod.lastG, prod.serving, prod.unit)) ? 'n' : 'g';
    const n0 = hasUnit ? Math.max(0.5, Math.round(g / prod.serving * 2) / 2) : 1;
    const quick = [prod.serving, 50, 100, 150, 200].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 4);
    const meals = K.nutrition.MEALS[K.nutrition.settings(p).meals];
    const cur = this.day() === K.ui.today() ? this.mealNow(p) : 0;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(prod.name) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (prod.brand ? '<p class="note" style="margin-top:0;">' + esc(prod.brand) + (prod.ns ? ' · Nutri-Score ' + prod.ns.toUpperCase() : '') + '</p>' : '')
      + (hasUnit ? '<div id="qtyN"' + (this._mode === 'n' ? '' : ' hidden') + '>'
        + '<div class="qty-stepper"><button type="button" class="btn-secondary qty-btn" aria-label="Moins" onclick="K.food.stepN(-1)">−</button>'
        + '<div class="qty-val"><input id="foodN" type="text" inputmode="decimal" autocomplete="off" value="' + K.ui.fmtNum(n0) + '" oninput="K.food.preview()"><span id="foodUnit">' + esc(K.foods.plural(prod.unit, n0)) + '</span></div>'
        + '<button type="button" class="btn-secondary qty-btn" aria-label="Plus" onclick="K.food.stepN(1)">+</button></div>'
        + '<div class="btn-row qty-chips">' + (dish ? [0.5, 1, 1.5, 2] : [0.5, 1, 2, 3, 4]).map((q) => '<button type="button" class="btn-secondary" onclick="K.food.setN(' + q + ')">' + (q === 0.5 ? '½' : K.ui.fmtNum(q)) + '</button>').join('') + '</div>'
        + (dish ? '<p class="note" style="margin:4px 0 10px;">' + (prod.mine ? 'Portion de ton plat, calculée à partir de ses ingrédients.' : 'Portion de la recette Gamelle. Valeurs estimées à partir des ingrédients : un ordre de grandeur.') + '</p></div>' : '<p class="note" style="margin:4px 0 10px;">1 ' + esc(prod.unit) + ' ≈ ' + K.ui.fmtNum(prod.serving) + ' g · <button type="button" class="link-btn" style="display:inline;padding:0;" onclick="K.food.setMode(\'g\')">peser en grammes</button></p></div>') : '')
      + '<div id="qtyG"' + (this._mode === 'g' ? '' : ' hidden') + '>'
      + '<div class="form-row"><label class="label-xs">Quantité (g ou ml)</label><input id="foodG" type="text" inputmode="decimal" autocomplete="off" value="' + g + '" oninput="K.food.preview()"></div>'
      + '<div class="btn-row" style="margin-bottom:10px;">' + quick.map((q) => '<button type="button" class="btn-secondary" onclick="document.getElementById(\'foodG\').value=' + q + ';K.food.preview()">' + q + '</button>').join('') + '</div>'
      + (hasUnit ? '<p class="note" style="margin:-4px 0 10px;"><button type="button" class="link-btn" style="display:inline;padding:0;" onclick="K.food.setMode(\'n\')">compter à l\'unité (' + esc(prod.unit) + ')</button></p>' : '')
      + '</div>'
      + (pick ? '' : '<div class="form-row"><label class="label-xs" for="foodMeal">Repas</label><select id="foodMeal">' + meals.map((m, i) => '<option value="' + i + '"' + (i === cur ? ' selected' : '') + '>' + esc(m[0]) + '</option>').join('') + '</select></div>')
      + '<div id="foodPrev" class="rationale-box"></div>'
      + (dish ? '' : '<p class="note">Pour 100 g : ' + Math.round(prod.per.kcal) + ' kcal · ' + K.ui.fmtNum(prod.per.prot || 0, 1) + ' g prot. · ' + K.ui.fmtNum(prod.per.carb || 0, 1) + ' g gluc. · ' + K.ui.fmtNum(prod.per.fat || 0, 1) + ' g lip.'
      + (prod.per.fib != null ? ' · ' + K.ui.fmtNum(prod.per.fib, 1) + ' g fibres' : '') + '</p>')
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:4px;" onclick="K.food.confirmAdd()">' + (pick ? 'Ajouter au plat' : 'Ajouter au journal') + '</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd(1)">' + K.icon('chevron-left') + 'Autre aliment</button>'
      + (prod.mine && !pick ? '<button type="button" class="btn-ghost" style="width:100%;margin-top:2px;" onclick="K.myDishes.openEdit(\'' + prod.mine + '\')">' + K.icon('pencil') + 'Modifier ce plat</button>' : ''));
    this.preview();
  },
  _n() { const el = document.getElementById('foodN'); const n = el ? K.profiles._num(el.value.replace('½', '0.5')) : NaN; return isFinite(n) && n > 0 && n <= 50 ? n : null; },
  setN(n) {
    const el = document.getElementById('foodN');
    if (!el) return;
    n = Math.max(0.5, Math.min(50, Math.round(n * 2) / 2));
    el.value = K.ui.fmtNum(n);
    K.ui.haptic();
    this.preview();
  },
  stepN(d) { const n = this._n() || 1; this.setN(d < 0 && n <= 1 ? 0.5 : (n === 0.5 && d > 0 ? 1 : n + d)); },
  setMode(m) {
    const prod = this._prod;
    const g = this._g();
    this._mode = m;
    if (m === 'g' && g) document.getElementById('foodG').value = K.ui.fmtNum(Math.round(g * 10) / 10);
    if (m === 'n' && g) document.getElementById('foodN').value = K.ui.fmtNum(Math.max(0.5, Math.round(g / prod.serving * 2) / 2));
    document.getElementById('qtyN').hidden = m !== 'n';
    document.getElementById('qtyG').hidden = m !== 'g';
    this.preview();
  },
  _g() {
    if (this._mode === 'n') { const n = this._n(); return n ? n * this._prod.serving : null; }
    const n = K.profiles._num(document.getElementById('foodG').value);
    return isFinite(n) && n > 0 && n <= 5000 ? n : null;
  },
  preview() {
    const el = document.getElementById('foodPrev');
    const g = this._g();
    if (!el) return;
    const u = document.getElementById('foodUnit');
    if (u && this._mode === 'n') u.textContent = K.foods.plural(this._prod.unit, this._n() || 1);
    if (!g) { el.textContent = this._mode === 'n' ? 'Nombre entre ½ et 50.' : 'Quantité entre 1 et 5000 g.'; return; }
    const v = this.portion(this._prod.per, g);
    const p = K.profiles.active();
    const t = K.nutrition.targets(p, this.day());
    const left = t.kcal - this.totals(this.entries(p)).kcal;
    el.innerHTML = '<strong>' + Math.round(v.kcal) + ' kcal</strong>' + (this._mode === 'n' && !this._dish ? ' <span class="note" style="margin:0;">(' + K.ui.fmtNum(Math.round(g)) + ' g)</span>' : '')
      + ' · ' + K.ui.fmtNum(v.prot, 1) + ' g protéines · ' + K.ui.fmtNum(v.carb, 1) + ' g glucides · ' + K.ui.fmtNum(v.fat, 1) + ' g lipides'
      + (this._pickFor === 'dish' ? '' : (t.protein ? '<br>Protéines : ' + Math.round(v.prot / t.protein * 100) + ' % de ton objectif du jour (' + t.protein + ' g).' : '')
      + '<br><span class="note" style="margin:0;">' + (left - v.kcal >= 0 ? 'Il restera ' + Math.round(left - v.kcal) + ' kcal aujourd\'hui.' : 'Dépasse l\'objectif du jour de ' + Math.round(v.kcal - left) + ' kcal.') + '</span>');
  },
  confirmAdd() {
    let g = this._g();
    if (g && this._dish) g = Math.max(0.5, Math.round(g / this._prod.serving * 2) / 2) * this._prod.serving;
    if (!g) { K.ui.toast('Quantité invalide.'); return; }
    if (this._pickFor === 'dish' && K.myDishes) { K.myDishes.receive(this._prod, Math.round(g * 10) / 10); return; }
    const p = K.profiles.active();
    const sel = document.getElementById('foodMeal');
    this.add(p, this._prod, Math.round(g * 10) / 10, null, sel ? Number(sel.value) : null);
    K.ui.toast('Ajouté : ' + this._prod.name + '.');
    this.openDay();
    K.app.render();
  },

  openManual(msg, code, prod) {
    const esc = K.ui.esc;
    const v = (k) => (prod && prod.per[k] != null ? K.ui.fmtNum(prod.per[k], 1) : '');
    this._manualCode = code || '';
    this._manualProd = prod || null;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Saisie manuelle</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (msg ? '<p class="note">' + esc(msg) + '</p>' : '<p class="note">Valeurs pour 100 g (étiquette), ou mets 100 g de quantité et les valeurs de ton plat entier.</p>')
      + '<div class="form-row"><label class="label-xs">Nom</label><input id="fm_name" type="text" maxlength="60" autocomplete="off" value="' + esc(prod ? prod.name : '') + '"></div>'
      + '<div class="grid-2 form-row">'
      + [['kcal', 'Calories (kcal)'], ['prot', 'Protéines (g)'], ['carb', 'Glucides (g)'], ['fat', 'Lipides (g)'], ['fib', 'Fibres (g, opt.)'], ['salt', 'Sel (g, opt.)']].map((x) =>
        '<div><label class="label-xs">' + x[1] + ' /100 g</label><input id="fm_' + x[0] + '" type="text" inputmode="decimal" autocomplete="off" value="' + v(x[0]) + '"></div>').join('')
      + '</div><button type="button" class="btn-primary" style="width:100%;" onclick="K.food.saveManual()">Continuer</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd(1)">' + K.icon('chevron-left') + 'Retour</button>');
  },
  saveManual() {
    const name = (document.getElementById('fm_name').value || '').trim();
    const get = (k, max, optional) => { const raw = (document.getElementById('fm_' + k).value || '').trim(); if (optional && !raw) return undefined; const n = K.profiles._num(raw || '0'); return isFinite(n) && n >= 0 && n <= max ? n : null; };
    const per = { kcal: get('kcal', 900), prot: get('prot', 100), carb: get('carb', 100), fat: get('fat', 100) };
    const fib = get('fib', 100, true), salt = get('salt', 100, true);
    if (!name) { K.ui.toast('Donne un nom.'); return; }
    if (Object.values(per).some((x) => x == null) || !per.kcal || fib === null || salt === null) { K.ui.toast('Calories obligatoires ; valeurs pour 100 g.'); return; }
    if (fib !== undefined) per.fib = fib;
    if (salt !== undefined) per.salt = salt;
    const old = this._manualProd;
    this.openQty({ code: this._manualCode, name: name.slice(0, 60), brand: old ? old.brand : '', cat: old ? old.cat : '', per, serving: old ? old.serving : null });
  },

  /* ---------- Objectifs nutrition (réglages) ---------- */
  openGoals() {
    const p = K.profiles.active();
    const N = K.nutrition;
    const n = N.normalize(p.nutri);
    const esc = K.ui.esc;
    const o = K.ui.options;
    const auto = N.settings(Object.assign({}, p, { nutri: Object.assign({}, n, { goal: 'auto' }) })).goalKey;
    const goals = Object.assign({ auto: 'Automatique (' + N.GOALS[auto].label.toLowerCase() + ')' }, Object.fromEntries(Object.keys(N.GOALS).map((k) => [k, N.GOALS[k].label])));
    const rates = { '': 'Recommandé', 0.25: '0,25 kg / semaine (doux)', 0.5: '0,5 kg / semaine', 0.75: '0,75 kg / semaine', 1: '1 kg / semaine (rapide)' };
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes objectifs nutrition</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="form-row"><label class="label-xs">Objectif</label><select id="ng_goal">' + o(goals, n.goal) + '</select></div>'
      + '<div class="form-row"><label class="label-xs">Rythme</label><select id="ng_rate">' + o(rates, n.rate == null ? '' : n.rate) + '</select></div>'
      + '<div class="form-row"><label class="label-xs">Poids visé (kg, facultatif)</label><input id="ng_target" type="text" inputmode="decimal" autocomplete="off" value="' + (n.targetWeight ? K.ui.fmtNum(n.targetWeight) : '') + '"></div>'
      + '<div class="form-row"><label class="label-xs">Repas par jour</label><select id="ng_meals">' + o({ 3: '3 repas', 4: '3 repas + collation', 5: '3 repas + 2 collations' }, n.meals) + '</select></div>'
      + '<div class="form-row"><label class="label-xs">Régime</label><select id="ng_diet">' + o(N.DIETS, n.diet) + '</select></div>'
      + '<div class="label-xs">J\'évite (allergie, intolérance, goût)</div><div class="tag-row" style="margin-bottom:12px;">'
      + Object.keys(N.AVOID).map((k) => '<label class="tag" style="cursor:pointer;"><input type="checkbox" class="ng_avoid" value="' + k + '"' + (n.avoid.includes(k) ? ' checked' : '') + '> ' + esc(N.AVOID[k]) + '</label>').join('') + '</div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.food.saveGoals()">Enregistrer</button>'
      + '<p class="note">Le rythme ne s\'applique qu\'à « perdre » ou « prendre ». Perte : 0,5 à 1 % du poids par semaine préserve le muscle. Prise : 0,25 à 0,5 kg/mois chez un pratiquant confirmé, jusqu\'à 1 kg/mois pour un débutant.</p>'
      + (n.adjust ? '<p class="note">Ajustement manuel en cours : ' + (n.adjust > 0 ? '+' : '') + n.adjust + ' kcal. <button type="button" class="link-btn" style="display:inline;padding:0;" onclick="K.food.resetAdjust()">Remettre à zéro</button></p>' : ''));
  },
  saveGoals() {
    const p = K.profiles.active();
    const val = (id) => document.getElementById(id).value;
    const tw = val('ng_target').trim();
    const twn = K.profiles._num(tw);
    if (tw && !(isFinite(twn) && twn >= 35 && twn <= 250)) { K.ui.toast('Poids visé : entre 35 et 250 kg, ou laisse vide.'); return; }
    const old = K.nutrition.normalize(p.nutri);
    p.nutri = K.nutrition.normalize({
      set: true, goal: val('ng_goal'), rate: val('ng_rate'), targetWeight: tw ? twn : null, meals: val('ng_meals'), diet: val('ng_diet'),
      avoid: Array.from(document.querySelectorAll('.ng_avoid:checked')).map((x) => x.value), adjust: old.adjust, adjustAt: old.adjustAt
    });
    K.db.save();
    K.ui.toast('Objectifs enregistrés : repères recalculés.');
    this.openPlan();
    K.app.render();
  },
  resetAdjust() {
    const p = K.profiles.active();
    const n = K.nutrition.normalize(p.nutri);
    n.adjust = 0; n.adjustAt = null; p.nutri = n;
    K.db.save();
    this.openGoals();
    K.app.render();
  },
  /* v0.20 : carte « calories recalculées » vue (et détail ouvert si demandé). */
  ackRecalc(open) {
    const p = K.profiles.active();
    if (K.nutrition.ackRecalc(p)) K.db.save();
    K.app.render();
    if (open) this.openPlan();
  },
  applyAdjust(kcal) {
    const p = K.profiles.active();
    K.nutrition.applyAdjust(p, kcal);
    K.db.save();
    K.ui.toast('Objectif ajusté de ' + (kcal > 0 ? '+' : '') + kcal + ' kcal.');
    this.openPlan();
    K.app.render();
  },

  /* ---------- Mon plan : repères expliqués, répartition, journée type ---------- */
  openPlan(seedShift) {
    const p = K.profiles.active();
    const N = K.nutrition;
    const ui = K.ui;
    const esc = ui.esc;
    this._seed = seedShift ? (this._seed || 0) + 1 : 0;
    const t = N.targets(p);
    const tTrain = N.targets(p, ui.today());
    const n = N.settings(p);
    const ad = N.adaptive(p);
    const eta = N.eta(p);
    const plan = N.plan(p, ui.today(), (Date.now() / 864e5 | 0) + this._seed);
    this._plan = plan;
    const box = (v, l) => '<div class="macro-box"><div class="macro-val">' + v + '</div><div class="macro-lbl">' + l + '</div></div>';
    const dayTot = plan.reduce((a, m) => ({ kcal: a.kcal + m.total.kcal, prot: a.prot + m.total.prot }), { kcal: 0, prot: 0 });
    let etaTxt = '';
    if (eta && eta.reached) etaTxt = 'Poids visé atteint Passe en « maintenir » pour stabiliser.';
    else if (eta && eta.wrongWay) etaTxt = 'Ton poids visé (' + ui.fmtNum(n.targetWeight) + ' kg) ne va pas dans le sens de l\'objectif choisi : vérifie tes réglages.';
    else if (eta) etaTxt = 'Poids visé ' + ui.fmtNum(n.targetWeight) + ' kg : vers le ' + ui.fmtDate(eta.date) + ' (≈ ' + eta.weeks + ' semaines, d\'après ta ' + eta.src + '). Estimation : ça ralentit souvent en fin de parcours.';
    let adTxt = '';
    if (ad) {
      adTxt = 'Ta balance (28 derniers jours) : ' + (ad.trend > 0 ? '+' : '') + ui.fmtNum(ad.trend) + ' kg/semaine, prévu ' + (ad.expected > 0 ? '+' : '') + ui.fmtNum(ad.expected) + '. '
        + (ad.ok ? 'C\'est dans les clous ' : ad.suggest ? 'Écart significatif : je propose d\'ajuster de ' + (ad.suggest > 0 ? '+' : '') + ad.suggest + ' kcal/jour.'
          + '<div style="margin-top:8px;"><button type="button" class="btn-primary" onclick="K.food.applyAdjust(' + ad.suggest + ')">Appliquer ' + (ad.suggest > 0 ? '+' : '') + ad.suggest + ' kcal</button></div>'
          : 'Écart, mais le dernier ajustement date de moins de 14 jours : attends encore un peu.');
    } else adTxt = 'Pèse-toi 3-4 fois par semaine (le matin, à jeun) pendant 2 semaines : l\'appli ajustera ensuite tes calories d\'après la tendance réelle.';
    ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mon plan nutrition</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="card-header" style="margin-bottom:8px;"><span class="tag tag-accent">' + esc(t.goal) + '</span><button type="button" class="btn-secondary" onclick="K.food.openGoals()">Modifier</button></div>'
      + '<div class="grid-4">' + box(t.kcal, 'kcal / jour') + box(t.protein + ' g', 'protéines') + box(t.carbs + ' g', 'glucides') + box(t.fat + ' g', 'lipides') + '</div>'
      + '<div class="grid-3" style="margin-top:6px;">' + box(t.fiber + ' g', 'fibres min.') + box('&lt; 5 g', 'sel') + box(ui.fmtNum(t.water, 1) + ' L', 'eau') + '</div>'
      + '<details class="why" style="margin-top:10px;"><summary>D\'où viennent ces chiffres ?</summary>'
      + (t.simple
        ? '<p><b>Calcul simple</b> : peu de données mesurées, donc moins d\'hypothèses. Pour l\'affiner (2 suffisent) : ' + esc(t.miss.join(', ')) + '.</p>'
        : '<p><b>Calcul affiné</b> grâce à : ' + esc(t.have.join(', ')) + '.</p>')
      + '<p>1. Métabolisme de base : <b>' + t.bmr + ' kcal</b>, formule ' + esc(t.bmrMethod) + '.</p>'
      + '<p>2. Dépense du jour ≈ <b>' + t.tdee + ' kcal</b> (×' + ui.fmtNum(t.pal, 2) + ') : ' + esc(t.palSrc) + '.</p>'
      + '<p>3. Objectif : ' + (t.delta ? (t.delta > 0 ? '+' : '') + t.delta + ' kcal/jour pour ' + (t.delta > 0 ? '+' : '−') + ui.fmtNum(t.rate) + ' kg/semaine, soit ' + ui.fmtNum(Math.round(t.rate / p.weight * 1000) / 10) + ' % de ton poids (1 kg ≈ 7 700 kcal)' : 'pas d\'écart') + (t.adjust ? ', ajustement d\'après ta balance ' + (t.adjust > 0 ? '+' : '') + t.adjust + ' kcal' : '') + '.</p>'
      + '<p>4. Protéines : ' + esc(t.protTxt) + '. Lipides : au moins 0,8 g/kg et 25 % des calories. Glucides : le reste (carburant de l\'entraînement).</p>'
      + '<p>Jours d\'entraînement : +150 kcal en glucides ; jours de repos un peu moins, même moyenne sur la semaine.</p>'
      + t.notes.map((x) => '<p>' + esc(x) + '</p>').join('')
      + '<p>Estimation à ±10-15 % : c\'est la balance qui tranche. Ce n\'est pas un avis médical (grossesse, diabète, troubles alimentaires : voir un professionnel).</p></details>'
      + '<div class="rationale-box"><strong>Suivi</strong><br>' + adTxt + (etaTxt ? '<br><br>' + etaTxt : '') + '</div>'
      + '<div class="label-xs" style="margin-top:14px;">Journée type pour aujourd\'hui' + (tTrain.training ? ' (entraînement)' : ' (repos)') + ' · ' + dayTot.kcal + ' kcal · ' + dayTot.prot + ' g prot.</div>'
      + plan.map((m, i) => '<div class="card" style="padding:10px 12px;margin-bottom:8px;"><div class="card-header" style="margin-bottom:4px;"><b>' + esc(m.name) + '</b><span class="note mono" style="margin:0;">' + m.total.kcal + ' kcal · ' + m.total.prot + ' g prot.</span></div>'
        + m.items.map((it) => '<div class="note" style="margin:2px 0;">• ' + esc(it.name) + ' : <b>' + esc(it.text) + '</b></div>').join('')
        + '<button type="button" class="link-btn" style="margin-top:4px;" onclick="K.food.copyPlan(' + i + ')">' + K.icon('check') + 'J\'ai mangé ça (noter dans mon journal)</button></div>').join('')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.food.copyPlan()">' + K.icon('check') + 'Noter toute la journée type</button>'
      + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.food.openPlan(true)">' + K.icon('repeat') + 'Autre proposition</button>'
      + (K.FEATURES.coachIA ? '<button type="button" class="btn-secondary" onclick="closeSheet();K.coach.open(K.food.coachQuestion(), true)">Menu par le coach</button>' : '') + '</div>'
      + '<p class="note">Aliments de base de la table Ciqual (ANSES), filtrés selon ton régime et ce que tu évites. Poids des aliments cuits, sauf flocons d\'avoine. Assaisonnement : herbes, épices, citron à volonté.</p>');
  },
  coachQuestion() {
    const p = K.profiles.active();
    const t = K.nutrition.targets(p, K.nutrition.addDays(K.ui.today(), 1));
    const n = K.nutrition.settings(p);
    return 'Compose mes repas de demain (' + (t.training ? 'jour d\'entraînement' : 'jour de repos') + ') : ' + t.kcal + ' kcal, ' + t.protein + ' g de protéines, ' + t.carbs + ' g de glucides, ' + t.fat + ' g de lipides, en ' + n.meals + ' prises'
      + (n.diet !== 'omni' ? ', régime ' + K.nutrition.DIETS[n.diet].toLowerCase() : '') + (n.avoid.length ? ', sans ' + n.avoid.map((a) => K.nutrition.AVOID[a].toLowerCase()).join(', ') : '')
      + '. Donne les quantités en grammes, des plats simples à préparer, et une liste de courses.';
  },

  /* ---------- Scanner ---------- */
  async _detector() {
    const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
    if ('BarcodeDetector' in window) {
      try {
        const ok = await window.BarcodeDetector.getSupportedFormats();
        if (ok.includes('ean_13')) return new window.BarcodeDetector({ formats });
      } catch (e) {}
    }
    if (!this._lib) this._lib = import(this.BARCODE_LIB);
    const m = await this._lib;
    return new m.BarcodeDetector({ formats });
  },

  async openScan() {
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Scanner</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="scan-box"><video id="scanVideo" playsinline muted></video><div class="scan-aim"></div></div>'
      + '<p id="scanMsg" class="note">Démarrage de la caméra…</p>'
      + '<label class="btn-secondary" style="display:block;text-align:center;margin-top:8px;">Prendre une photo du code à la place<input type="file" accept="image/*" capture="environment" style="display:none;" onchange="K.food.scanPhoto(this)"></label>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd(1)">' + K.icon('chevron-left') + 'Retour</button>');
    K.ui.onSheetClose(() => this.stopCam());
    const msg = (t) => { const el = document.getElementById('scanMsg'); if (el) el.textContent = t; };
    try {
      const det = await this._detector();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
      this._stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
      const v = document.getElementById('scanVideo');
      if (!v) { this.stopCam(); return; }
      v.srcObject = this._stream;
      await v.play();
      msg('Vise le code-barres, bien à plat et éclairé.');
      const loop = async () => {
        if (!this._stream) return;
        try {
          const r = await det.detect(v);
          if (r && r.length && /^\d{8,14}$/.test(r[0].rawValue)) {
            const code = r[0].rawValue;
            this.stopCam();
            if (navigator.vibrate) navigator.vibrate(60);
            this.byCode(code);
            return;
          }
        } catch (e) {}
        this._scanTimer = setTimeout(loop, 250);
      };
      loop();
    } catch (e) {
      this.stopCam();
      msg(e && e.name === 'NotAllowedError'
        ? 'Caméra refusée. Autorise-la dans les réglages du navigateur, ou prends une photo du code ci-dessous.'
        : e && e.message === 'nocam' ? 'Caméra indisponible ici (il faut une adresse https). Prends une photo du code, ou tape-le dans la recherche.'
          : 'Lecteur indisponible (connexion ?). Tape le code dans la recherche, ou utilise la saisie manuelle.');
    }
  },
  async scanPhoto(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const msg = document.getElementById('scanMsg');
    if (msg) msg.textContent = 'Lecture de la photo…';
    try {
      const det = await this._detector();
      const bmp = await createImageBitmap(file);
      const r = await det.detect(bmp);
      if (r && r.length && /^\d{8,14}$/.test(r[0].rawValue)) { this.stopCam(); this.byCode(r[0].rawValue); return; }
      if (msg) msg.textContent = 'Aucun code-barres lu. Reprends la photo plus près, bien nette.';
    } catch (e) { if (msg) msg.textContent = 'Lecture impossible. Tape le code dans la recherche.'; }
  },
  stopCam() {
    clearTimeout(this._scanTimer);
    if (this._stream) this._stream.getTracks().forEach((t) => t.stop());
    this._stream = null;
  }
};
