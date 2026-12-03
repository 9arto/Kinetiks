/* ============================================================================
   Kinetiks — JOURNAL ALIMENTAIRE (Open Food Facts, gratuit, sans clé)
   - Scanner le code-barres (caméra) ou rechercher un produit, choisir la
     quantité, l'ajouter au journal du jour.
   - Saisie manuelle possible (plat maison, restaurant).
   - Total du jour comparé aux repères (K.nutrition.targets).
   Données : p.food = { days: { 'AAAA-MM-JJ': [aliments] }, recent: [produits] },
   60 jours gardés. Seuls le code-barres ou le mot recherché partent vers
   Open Food Facts (base collaborative : valeurs parfois incomplètes).
   Lecteur de code-barres : celui du navigateur s'il existe (Android/Chrome),
   sinon la bibliothèque libre « barcode-detector » (MIT) chargée au 1er usage
   (nécessaire sur iPhone, Safari n'en a pas).
   ============================================================================ */
window.K = window.K || {};

K.food = {
  API: 'https://world.openfoodfacts.org/api/v2/product/',
  SEARCH: 'https://search.openfoodfacts.org/search',
  BARCODE_LIB: 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/es/ponyfill.js/+esm',
  KEEP_DAYS: 60,
  _day: null,      // jour affiché (par défaut aujourd'hui)
  _prod: null,     // produit en cours d'ajout
  _stream: null,
  _scanTimer: null,

  /* ---------- Données ---------- */
  data(p) { if (!p.food) p.food = { days: {}, recent: [] }; return p.food; },
  day() { return this._day || K.ui.today(); },
  entries(p, date) { return this.data(p).days[date || this.day()] || []; },
  totals(list) {
    const t = { kcal: 0, prot: 0, carb: 0, fat: 0 };
    list.forEach((e) => { t.kcal += e.kcal; t.prot += e.prot; t.carb += e.carb; t.fat += e.fat; });
    Object.keys(t).forEach((k) => { t[k] = Math.round(t[k]); });
    return t;
  },
  /* Valeurs d'une portion à partir des valeurs pour 100 g. */
  portion(per, g) {
    const r = (v) => Math.round((Number(v) || 0) * g / 100 * 10) / 10;
    return { kcal: r(per.kcal), prot: r(per.prot), carb: r(per.carb), fat: r(per.fat) };
  },
  add(p, prod, g, date) {
    const f = this.data(p);
    const d = date || this.day();
    const e = Object.assign({ id: 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: prod.name.slice(0, 60), g }, this.portion(prod.per, g));
    (f.days[d] = f.days[d] || []).push(e);
    // Récents : sans doublon, 20 maximum.
    const key = prod.code || prod.name;
    f.recent = [Object.assign({}, prod, { lastG: g })].concat(f.recent.filter((r) => (r.code || r.name) !== key)).slice(0, 20);
    this.prune(p);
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
  prune(p) {
    const f = this.data(p);
    const min = K.tabs.scanstats.addDays(K.ui.today(), -this.KEEP_DAYS);
    Object.keys(f.days).forEach((d) => { if (d < min) delete f.days[d]; });
  },

  /* Nettoyage à l'import / au chargement. */
  normalize(raw) {
    const num = (v, max) => { const n = Number(v); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
    const per = (o) => ({ kcal: num(o && o.kcal, 900), prot: num(o && o.prot, 100), carb: num(o && o.carb, 100), fat: num(o && o.fat, 100) });
    const out = { days: {}, recent: [] };
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw.days || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(raw.days[d])).forEach((d) => {
      const l = raw.days[d].filter((e) => e && typeof e.name === 'string').slice(0, 60).map((e) => ({
        id: typeof e.id === 'string' ? e.id.slice(0, 20) : 'f_' + Math.random().toString(36).slice(2, 8),
        name: e.name.slice(0, 60), g: num(e.g, 5000),
        kcal: num(e.kcal, 9000), prot: num(e.prot, 1000), carb: num(e.carb, 1000), fat: num(e.fat, 1000)
      }));
      if (l.length) out.days[d] = l;
    });
    out.recent = (Array.isArray(raw.recent) ? raw.recent : []).filter((r) => r && typeof r.name === 'string').slice(0, 20).map((r) => ({
      code: /^\d{6,14}$/.test(r.code || '') ? r.code : '', name: r.name.slice(0, 60), brand: String(r.brand || '').slice(0, 40),
      per: per(r.per), serving: num(r.serving, 2000) || null, lastG: num(r.lastG, 5000) || null
    }));
    return out;
  },

  /* ---------- Open Food Facts ---------- */
  _fromOff(code, p) {
    const n = p.nutriments || {};
    const kcal = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : (n.energy_100g != null ? Math.round(n.energy_100g / 4.184 * 10) / 10 : null); // kJ → kcal
    const brand = Array.isArray(p.brands) ? p.brands.join(', ') : (p.brands || '');
    return {
      code: String(code || p.code || ''),
      name: String(p.product_name_fr || p.product_name || 'Produit sans nom').trim().slice(0, 60),
      brand: brand.replace(/(^|, )xx:/g, '$1').slice(0, 40),
      per: { kcal: kcal, prot: n.proteins_100g, carb: n.carbohydrates_100g, fat: n.fat_100g },
      serving: Number(p.serving_quantity) || null,
      complete: kcal != null && n.proteins_100g != null
    };
  },
  async lookup(code) {
    let res;
    try {
      res = await fetch(this.API + encodeURIComponent(code) + '.json?lc=fr&fields=code,product_name,product_name_fr,brands,nutriments,serving_quantity');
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

  /* ---------- Carte de l'onglet Programme ---------- */
  card(p) {
    const ui = K.ui;
    const t = K.nutrition.targets(p);
    const today = this.entries(p, ui.today());
    const s = this.totals(today);
    const bar = (v, max, label, unit) => {
      const pct = Math.min(100, Math.round(v / max * 100));
      return '<div class="food-bar"><div class="food-bar-top"><span>' + label + '</span><span class="mono"><b>' + v + '</b> / ' + max + ' ' + unit + '</span></div>'
        + '<div class="food-bar-track"><div class="food-bar-fill' + (v > max * 1.1 ? ' over' : '') + '" style="width:' + pct + '%"></div></div></div>';
    };
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Mon assiette aujourd\'hui</div>'
      + '<button type="button" class="btn-secondary" onclick="K.food.openAdd()">＋ Aliment</button></div>'
      + bar(s.kcal, t.kcal, 'Calories', 'kcal') + bar(s.prot, t.protein, 'Protéines', 'g')
      + '<button type="button" class="link-btn" onclick="K.food.openDay(\'' + ui.today() + '\')">'
      + (today.length ? '📋 Voir le journal (' + today.length + ' aliment' + (today.length > 1 ? 's' : '') + ')' : '📋 Journal et historique') + '</button>'
      + '</div>';
  },

  /* ---------- Journal d'un jour ---------- */
  openDay(date) {
    if (date) this._day = date;
    const p = K.profiles.active();
    const ui = K.ui;
    const esc = ui.esc;
    const d = this.day();
    const list = this.entries(p, d);
    const s = this.totals(list);
    const t = K.nutrition.targets(p);
    const ss = K.tabs.scanstats;
    // 7 derniers jours : calories
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(ss.addDays(ui.today(), -i));
    const bars = days.map((x) => { const tt = this.totals(this.entries(p, x)); return { label: ui.fmtDate(x).slice(0, 5), v: tt.kcal, tip: ui.fmtDate(x) + ' : ' + tt.kcal + ' kcal, ' + tt.prot + ' g prot.' }; });
    const logged = days.filter((x) => this.entries(p, x).length);
    const avg = logged.length ? logged.reduce((a, x) => a + this.totals(this.entries(p, x)).prot, 0) / logged.length : 0;
    ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Journal du ' + esc(ui.fmtDate(d)) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + '<div class="btn-row" style="margin-bottom:10px;"><button type="button" class="btn-secondary" onclick="K.food.shiftDay(-1)">← Veille</button>'
      + '<button type="button" class="btn-secondary"' + (d >= ui.today() ? ' disabled' : '') + ' onclick="K.food.shiftDay(1)">Lendemain →</button></div>'
      + '<div class="grid-4" style="margin-bottom:10px;">'
      + [[s.kcal, 'kcal', t.kcal], [s.prot + ' g', 'prot.', t.protein], [s.carb + ' g', 'gluc.', t.carbs], [s.fat + ' g', 'lip.', t.fat]].map((x) =>
        '<div class="macro-box"><div class="macro-val">' + x[0] + '</div><div class="macro-lbl">' + x[1] + ' / ' + x[2] + '</div></div>').join('') + '</div>'
      + (list.length ? list.map((e) => '<div class="list-row"><span style="min-width:0;"><b>' + esc(e.name) + '</b><br><span class="note" style="margin:0;">' + ui.fmtNum(e.g) + ' g · ' + Math.round(e.kcal) + ' kcal · ' + ui.fmtNum(e.prot, 1) + ' g prot.</span></span>'
        + '<button type="button" class="btn-icon-close" aria-label="Supprimer" onclick="K.food.remove(\'' + e.id + '\')">✕</button></div>').join('')
        : '<p class="note">Rien de noté ce jour-là.</p>')
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:10px;" onclick="K.food.openAdd()">＋ Ajouter un aliment</button>'
      + '<div class="label-xs" style="margin-top:16px;">Calories sur 7 jours</div>'
      + K.charts.bars(bars, { fmt: (v) => String(Math.round(v)) })
      + (logged.length ? '<p class="note">Protéines : ' + Math.round(avg) + ' g en moyenne les jours notés (repère : ' + t.protein + ' g).</p>' : '')
      + '<p class="note">Pas besoin de tout noter toute la vie : 1 à 2 semaines suffisent pour savoir où tu en es. Valeurs Open Food Facts (base collaborative) : vérifie l\'étiquette en cas de doute.</p>');
  },
  shiftDay(n) { this._day = K.tabs.scanstats.addDays(this.day(), n); if (this._day > K.ui.today()) this._day = K.ui.today(); this.openDay(); },

  /* ---------- Ajouter ---------- */
  openAdd() {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const rec = this.data(p).recent;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Ajouter un aliment</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + (this.day() !== K.ui.today() ? '<p class="note">Ajout au ' + esc(K.ui.fmtDate(this.day())) + '.</p>' : '')
      + '<button type="button" class="btn-primary" style="width:100%;margin-bottom:10px;" onclick="K.food.openScan()">📷 Scanner un code-barres</button>'
      + '<div class="btn-row" style="margin-bottom:10px;"><input id="foodQ" type="search" placeholder="Rechercher (ex. skyr, riz basmati)" autocomplete="off" onkeydown="if(event.key===\'Enter\')K.food.doSearch()">'
      + '<button type="button" class="btn-secondary" onclick="K.food.doSearch()">🔎</button></div>'
      + '<div id="foodResults"></div>'
      + (rec.length ? '<div class="label-xs" style="margin-top:12px;">Récents</div>' + rec.map((r, i) =>
        '<button type="button" class="list-row hist-row" onclick="K.food.pickRecent(' + i + ')"><span style="min-width:0;"><b>' + esc(r.name) + '</b>'
        + (r.brand ? '<br><span class="note" style="margin:0;">' + esc(r.brand) + '</span>' : '') + '</span><span class="note" style="margin:0;flex-shrink:0;">' + Math.round(r.per.kcal) + ' kcal/100 g</span></button>').join('') : '')
      + '<button type="button" class="link-btn" style="margin-top:12px;" onclick="K.food.openManual()">✏️ Saisie manuelle (plat maison, restaurant)</button>');
  },
  pickRecent(i) { const r = this.data(K.profiles.active()).recent[i]; if (r) this.openQty(r); },

  async doSearch() {
    const el = document.getElementById('foodResults');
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
    } catch (e) { K.ui.openSheet('<div class="error-box">' + K.ui.esc(e.message) + '</div><button type="button" class="btn-secondary" onclick="K.food.openAdd()">← Retour</button>'); }
  },

  openQty(prod) {
    this._prod = prod;
    const esc = K.ui.esc;
    const g = prod.lastG || prod.serving || 100;
    const quick = [prod.serving, 50, 100, 150, 200].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 4);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(prod.name) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + (prod.brand ? '<p class="note" style="margin-top:0;">' + esc(prod.brand) + '</p>' : '')
      + '<p class="note">Pour 100 g : ' + Math.round(prod.per.kcal) + ' kcal · ' + K.ui.fmtNum(prod.per.prot || 0, 1) + ' g prot. · ' + K.ui.fmtNum(prod.per.carb || 0, 1) + ' g gluc. · ' + K.ui.fmtNum(prod.per.fat || 0, 1) + ' g lip.</p>'
      + '<div class="form-row"><label class="label-xs">Quantité (g ou ml)</label><input id="foodG" type="text" inputmode="decimal" autocomplete="off" value="' + g + '" oninput="K.food.preview()"></div>'
      + '<div class="btn-row" style="margin-bottom:10px;">' + quick.map((q) => '<button type="button" class="btn-secondary" onclick="document.getElementById(\'foodG\').value=' + q + ';K.food.preview()">' + q + (q === prod.serving ? ' (portion)' : '') + '</button>').join('') + '</div>'
      + '<div id="foodPrev" class="rationale-box"></div>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:10px;" onclick="K.food.confirmAdd()">Ajouter au journal</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd()">← Autre aliment</button>');
    this.preview();
  },
  _g() { const n = K.profiles._num(document.getElementById('foodG').value); return isFinite(n) && n > 0 && n <= 5000 ? n : null; },
  preview() {
    const el = document.getElementById('foodPrev');
    const g = this._g();
    if (!el) return;
    if (!g) { el.textContent = 'Quantité entre 1 et 5000 g.'; return; }
    const v = this.portion(this._prod.per, g);
    el.innerHTML = '<strong>' + Math.round(v.kcal) + ' kcal</strong> · ' + K.ui.fmtNum(v.prot, 1) + ' g protéines · ' + K.ui.fmtNum(v.carb, 1) + ' g glucides · ' + K.ui.fmtNum(v.fat, 1) + ' g lipides';
  },
  confirmAdd() {
    const g = this._g();
    if (!g) { K.ui.toast('Quantité invalide.'); return; }
    const p = K.profiles.active();
    this.add(p, this._prod, Math.round(g * 10) / 10);
    K.ui.toast('Ajouté : ' + this._prod.name + '.');
    this.openDay();
    K.app.render();
  },

  openManual(msg, code, prod) {
    const esc = K.ui.esc;
    const v = (k) => (prod && prod.per[k] != null ? K.ui.fmtNum(prod.per[k], 1) : '');
    this._manualCode = code || '';
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Saisie manuelle</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + (msg ? '<p class="note">' + esc(msg) + '</p>' : '<p class="note">Valeurs pour 100 g (étiquette), ou mets 100 g de quantité et les valeurs de ton plat entier.</p>')
      + '<div class="form-row"><label class="label-xs">Nom</label><input id="fm_name" type="text" maxlength="60" autocomplete="off" value="' + esc(prod ? prod.name : '') + '"></div>'
      + '<div class="grid-2 form-row">'
      + [['kcal', 'Calories (kcal)'], ['prot', 'Protéines (g)'], ['carb', 'Glucides (g)'], ['fat', 'Lipides (g)']].map((x) =>
        '<div><label class="label-xs">' + x[1] + ' /100 g</label><input id="fm_' + x[0] + '" type="text" inputmode="decimal" autocomplete="off" value="' + v(x[0]) + '"></div>').join('')
      + '</div><button type="button" class="btn-primary" style="width:100%;" onclick="K.food.saveManual()">Continuer</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd()">← Retour</button>');
  },
  saveManual() {
    const name = (document.getElementById('fm_name').value || '').trim();
    const get = (k, max) => { const n = K.profiles._num(document.getElementById('fm_' + k).value || '0'); return isFinite(n) && n >= 0 && n <= max ? n : null; };
    const per = { kcal: get('kcal', 900), prot: get('prot', 100), carb: get('carb', 100), fat: get('fat', 100) };
    if (!name) { K.ui.toast('Donne un nom.'); return; }
    if (Object.values(per).some((x) => x == null) || !per.kcal) { K.ui.toast('Calories obligatoires ; valeurs pour 100 g.'); return; }
    this.openQty({ code: this._manualCode, name: name.slice(0, 60), brand: '', per, serving: null });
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
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + '<div class="scan-box"><video id="scanVideo" playsinline muted></video><div class="scan-aim"></div></div>'
      + '<p id="scanMsg" class="note">Démarrage de la caméra…</p>'
      + '<label class="btn-secondary" style="display:block;text-align:center;margin-top:8px;">📸 Prendre une photo du code à la place<input type="file" accept="image/*" capture="environment" style="display:none;" onchange="K.food.scanPhoto(this)"></label>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.food.openAdd()">← Retour</button>');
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
