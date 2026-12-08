/* ============================================================================
   Kinetiks — CARDIO COMPLET, INTERFACE (v0.29)
   Records (Progrès), cardio conseillé (Aujourd'hui), séances cardio perso
   (choisir, créer, modifier) et chrono guidé plein écran (maquette G3 :
   barre des blocs en haut, fond orange en phase rapide, anneau qui se vide
   à chaque phase). Moteur : js/engine/cardioplan.js (K.cardioPlan).
   ============================================================================ */
window.K = window.K || {};

K.cardioUi = {
  esc(s) { return K.ui.esc(s); },
  close() { return '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button>'; },

  /* ---------- Progrès : records cardio ---------- */
  recordsCard(p) {
    const C = K.cardioPlan, P = K.perso, list = C.records(p);
    if (!list.length) return '';
    const n = this._allRec ? 40 : 5, esc = this.esc;
    return '<div class="card"><div class="card-header" style="margin-bottom:4px;"><div class="label-xs" style="margin:0;">Records cardio</div><span class="tag">' + list.length + '</span></div>'
      + list.slice(0, n).map((r) => {
        const A = P.CARDIO_ACTS[r.act];
        return '<div class="cr-row"><span class="ic">' + K.icon(A.icon) + '</span><span class="tx"><b>' + esc(A.label) + '</b><span>' + C.KINDS[r.kind] + '</span></span>'
          + '<span class="v"><b class="num">' + esc(r.text) + '</b><span>' + esc(K.ui.fmtDate(r.date).slice(0, 5)) + '</span></span></div>';
      }).join('')
      + (list.length > 5 ? '<button type="button" class="link-btn" style="width:100%;margin-top:6px;" onclick="K.cardioUi._allRec=!K.cardioUi._allRec;K.app.render()">' + (this._allRec ? 'Voir moins' : 'Voir tout (' + list.length + ')') + '</button>' : '')
      + '<p class="note" style="margin:8px 0 0;">L\'allure compte seulement si la distance est notée.</p></div>';
  },
  /* Après un cardio noté : record battu → message. before = journal avant l'ajout. */
  afterLog(p, before, fallback) {
    const b = K.cardioPlan.beaten(before, p.cardioLog);
    if (!b.length) { if (fallback) K.ui.toast(fallback); return; }
    const r = b[0], A = K.perso.CARDIO_ACTS[r.act];
    K.ui.toast('Nouveau record : ' + A.label.toLowerCase() + ', ' + K.cardioPlan.KINDS[r.kind].toLowerCase() + ' ' + r.text + ' (avant ' + r.old + ')' + (b.length > 1 ? ' · +' + (b.length - 1) + ' autre' + (b.length > 2 ? 's' : '') : ''), 5000);
    if (K.motion && K.motion.flash) K.motion.flash();
  },

  /* ---------- Aujourd'hui : cardio conseillé ---------- */
  suggestCard(p) {
    if (!K.cardioPlan.showSuggest(p)) return '';
    const s = K.cardioPlan.suggest(p), P = K.perso, A = P.CARDIO_ACTS, W = K.program.WEEKDAYS;
    const title = s.n + ' séance' + (s.n > 1 ? 's' : '') + ' tranquille' + (s.n > 1 ? 's' : '') + ' de ' + s.min + ' min';
    return '<div class="card cs-card"><div class="cd-kick">' + K.icon('sparkles') + 'Ton cardio conseillé</div>'
      + '<div class="cs-title">' + title + '</div>'
      + '<div class="cs-why">' + s.why.map((w) => '<div>' + K.icon(w.ico) + '<span>' + w.html + '</span></div>').join('') + '</div>'
      + '<div class="cs-plan"><div><b>' + (s.days.length ? s.days.map((d) => W[d].charAt(0) + W[d].slice(1, 3).toLowerCase()).join(' · ') : s.n + ' / sem.') + '</b><span>' + s.n + ' par semaine</span></div>'
      + '<div><b>' + this.esc(A[s.act].label) + '</b><span>' + (s.alt ? 'ou ' + this.esc(A[s.alt].label.toLowerCase()) : 'tranquille') + '</span></div>'
      + '<div><b class="num">≈ ' + s.kcal + ' kcal</b><span>par séance</span></div></div>'
      + '<button type="button" class="btn-primary btn-big" onclick="K.cardioUi.applySuggest()">' + K.icon('check') + 'Mettre en place</button>'
      + '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn-secondary" onclick="K.cardioUi.editSuggest()">Modifier</button>'
      + '<button type="button" class="btn-secondary" onclick="K.cardioUi.dismissSuggest()">Non merci</button></div></div>';
  },
  applySuggest() {
    const p = K.profiles.active();
    K.cardioPlan.apply(p);
    K.db.save(); K.ui.haptic(); K.app.render();
    K.ui.toast('Cardio en place : tu le retrouves sur l\'accueil les jours prévus.');
  },
  editSuggest() {
    const p = K.profiles.active(), s = K.cardioPlan.suggest(p);
    p.cardioSugg = s.sig; K.db.save();
    K.persoUi.open();
    Object.assign(K.persoUi._d, { cardio: String(s.n), cardioDays: s.days.slice(), cardioAct: s.act, cardioMin: s.min });
    K.persoUi.render();
    K.app.render();
  },
  dismissSuggest() {
    const p = K.profiles.active();
    K.cardioPlan.dismiss(p); K.db.save(); K.app.render();
    K.ui.toast('D\'accord. Le conseil reviendra seulement si ton profil change.');
  },

  /* ---------- Entraînement : accès aux séances cardio ---------- */
  trainCard(p) {
    const C = K.cardioPlan, esc = this.esc, mine = C.mine(p);
    const rows = mine.slice(0, 3).map((t) => '<div class="list-row cp-row"><button type="button" class="mn-open" onclick="K.cardioUi.openEdit(\'' + t.id + '\')"><b>' + esc(t.name) + '</b><span class="note" style="margin:0;">' + esc(K.perso.CARDIO_ACTS[t.act].label + ' · ' + Math.round(C.total(t) / 60) + ' min') + '</span></button>'
      + '<button type="button" class="btn-secondary mn-go" onclick="K.cardioUi.startMine(\'' + t.id + '\')">' + K.icon('play') + 'Démarrer</button></div>').join('');
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('heart-pulse') + ' Cardio guidé</div>' + (mine.length ? '<span class="tag">' + mine.length + '</span>' : '') + '</div>'
      + (rows || '<p class="note" style="margin:0 0 10px;">Fractionné, zone 2 ou ta propre séance : chrono avec bips à chaque changement.</p>')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:' + (rows ? '10' : '0') + 'px;" onclick="K.cardioUi.openPick()">' + K.icon('timer') + (mine.length > 3 ? 'Toutes mes séances cardio' : 'Choisir ou créer une séance') + '</button></div>';
  },

  /* ---------- Choisir une séance cardio ---------- */
  openPick() {
    const p = K.profiles.active(), C = K.cardioPlan, esc = this.esc, mine = C.mine(p), act = K.perso.plannedAct(p);
    const row = (name, meta, go, edit) => '<div class="list-row cp-row"><button type="button" class="mn-open" onclick="' + edit + '"><b>' + esc(name) + '</b><span class="note" style="margin:0;">' + esc(meta) + '</span></button>'
      + '<button type="button" class="btn-secondary mn-go" onclick="' + go + '">' + K.icon('play') + 'Démarrer</button></div>';
    const meta = (t) => K.perso.CARDIO_ACTS[t.act].label + ' · ' + Math.round(C.total(t) / 60) + ' min · ≈ ' + C.kcal(p, t) + ' kcal';
    const models = Object.keys(C.MODELS).map((k) => { const t = C.fromModel(k, act); return row(t.name, meta(t), 'K.cardioUi.startModel(\'' + k + '\')', 'K.cardioUi.openEdit(null,\'' + k + '\')'); }).join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Séance cardio guidée</div>' + this.close() + '</div>'
      + '<p class="note" style="margin:0 0 10px;">Chrono avec bips à chaque changement : vite, lent, fin. Touche le nom pour modifier.</p>'
      + (mine.length ? '<div class="label-xs">Mes séances cardio</div><div class="card" style="padding:4px 12px;">' + mine.map((t) => row(t.name, meta(t), 'K.cardioUi.startMine(\'' + t.id + '\')', 'K.cardioUi.openEdit(\'' + t.id + '\')')).join('') + '</div>' : '')
      + '<div class="label-xs">Modèles</div><div class="card" style="padding:4px 12px;">' + models + '</div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.cardioUi.openEdit()">' + K.icon('plus') + 'Créer ma séance cardio</button>');
  },
  startModel(k) { const p = K.profiles.active(); this.start(K.cardioPlan.fromModel(k, K.perso.plannedAct(p))); },
  startMine(id) { const t = K.cardioPlan.mine(K.profiles.active()).find((x) => x.id === id); if (t) this.start(t); },

  /* ---------- Créer / modifier ---------- */
  openEdit(id, model) {
    const p = K.profiles.active(), C = K.cardioPlan;
    const t = id ? C.mine(p).find((x) => x.id === id) : null;
    this._e = t ? JSON.parse(JSON.stringify(t)) : Object.assign(C.fromModel(model || 'custom', K.perso.plannedAct(p)), model ? {} : { name: 'Ma séance cardio', blocks: [{ k: 'warm', min: 5 }, { k: 'int', n: 8, on: 30, off: 90 }, { k: 'cool', min: 5 }] });
    this.renderEdit();
  },
  _syncName() { const el = typeof document !== 'undefined' && document.getElementById('ce_name'); if (el) this._e.name = el.value; },
  renderEdit(keep) {
    const p = K.profiles.active(), C = K.cardioPlan, P = K.perso, e = this._e, esc = this.esc;
    const step = (bi, f, d, label, aria) => '<div class="ce-step"><button type="button" aria-label="Moins ' + aria + '" onclick="K.cardioUi.bump(' + bi + ',\'' + f + '\',' + (-d) + ')">−</button><b class="num">' + label + '</b><button type="button" aria-label="Plus ' + aria + '" onclick="K.cardioUi.bump(' + bi + ',\'' + f + '\',' + d + ')">+</button></div>';
    const blocks = e.blocks.map((b, i) => {
      const rm = '<button type="button" class="btn-icon-close" aria-label="Retirer ce bloc" onclick="K.cardioUi.rmBlock(' + i + ')">' + K.icon('x') + '</button>';
      if (b.k === 'int') return '<div class="ce-blk f"><div class="ce-head"><b>' + b.n + ' × fractionné</b>' + rm + '</div>'
        + '<div class="ce-line"><span>Répétitions</span>' + step(i, 'n', 1, b.n, 'de répétitions') + '</div>'
        + '<div class="ce-line"><span>Vite</span>' + step(i, 'on', b.on < 60 ? 5 : 15, C.dur(b.on), 'de temps rapide') + '</div>'
        + '<div class="ce-line"><span>Lent</span>' + step(i, 'off', b.off < 60 ? 5 : 15, C.dur(b.off), 'de temps lent') + '</div></div>';
      return '<div class="ce-blk ' + (b.k === 'warm' ? 'w' : b.k === 'cool' ? 'c' : 'n') + '"><div class="ce-head"><b>' + C.BLOCK[b.k] + '</b>' + rm + '</div>'
        + '<div class="ce-line"><span>' + (b.k === 'cont' ? (b.int === 'soutenu' ? 'Soutenu' : 'Tranquille') : 'Tranquille') + '</span>' + step(i, 'min', b.k === 'cont' ? 5 : 1, b.min + ' min', 'de minutes') + '</div>'
        + (b.k === 'cont' ? '<div class="chip-row" style="margin:6px 0 0;">' + ['z2', 'soutenu'].map((k) => '<button type="button" class="chip' + (b.int === k ? ' active' : '') + '" aria-pressed="' + (b.int === k) + '" onclick="K.cardioUi.setInt(' + i + ',\'' + k + '\')">' + (k === 'z2' ? 'Tranquille' : 'Soutenu') + '</button>').join('') + '</div>' : '')
        + '</div>';
    }).join('');
    const has = (k) => e.blocks.some((b) => b.k === k), tot = C.total(e), fast = C.fastSec(e);
    const risky = fast && (K.program.prefs(p).pains.includes('tension') || Number(p.age) >= 60);
    const saved = e.id && C.mine(p).some((x) => x.id === e.id);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + (saved ? 'Modifier ma séance cardio' : 'Ma séance cardio') + '</div>' + this.close() + '</div>'
      + '<div class="form-row"><label class="label-xs" for="ce_name">Nom</label><input id="ce_name" type="text" maxlength="40" autocomplete="off" value="' + esc(e.name) + '"></div>'
      + '<div class="label-xs">Activité</div>' + K.persoUi.actGrid(e.act, 'K.cardioUi.setAct(\'%\')')
      + '<div class="label-xs">Blocs</div>' + blocks
      + '<div class="chip-row" style="margin:4px 0 10px;">'
      + (has('warm') ? '' : '<button type="button" class="chip" onclick="K.cardioUi.addBlock(\'warm\')">+ Échauffement</button>')
      + '<button type="button" class="chip" onclick="K.cardioUi.addBlock(\'int\')">+ Fractionné</button>'
      + '<button type="button" class="chip" onclick="K.cardioUi.addBlock(\'cont\')">+ Continu</button>'
      + (has('cool') ? '' : '<button type="button" class="chip" onclick="K.cardioUi.addBlock(\'cool\')">+ Retour au calme</button>') + '</div>'
      + '<div class="ce-sum"><span>Durée <b class="num">' + Math.round(tot / 60) + ' min</b></span><span>≈ <b class="num">' + C.kcal(p, e) + ' kcal</b></span><span>Vite <b class="num">' + C.dur(fast || 0) + '</b></span></div>'
      + (risky ? '<p class="note cd-warn">' + K.icon('triangle-alert') + '<span>' + (K.program.prefs(p).pains.includes('tension') ? 'Tension artérielle signalée' : '60 ans et plus') + ' : fractionné seulement avec l\'accord de ton médecin. Sinon, reste en continu tranquille.</span></p>' : '')
      + (tot > 10800 ? '<p class="note cd-warn">' + K.icon('triangle-alert') + '<span>Plus de 3 heures : raccourcis un bloc.</span></p>' : '')
      + '<button type="button" class="btn-primary btn-big"' + (e.blocks.length && tot <= 10800 ? '' : ' disabled') + ' onclick="K.cardioUi.startEdit()">' + K.icon('play') + 'Démarrer</button>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;"' + (e.blocks.length ? '' : ' disabled') + ' onclick="K.cardioUi.saveEdit()">' + (saved ? 'Enregistrer les changements' : 'Enregistrer dans Mes séances cardio') + '</button>'
      + (saved ? '<button type="button" class="link-btn" style="width:100%;margin-top:6px;color:var(--danger, #e5484d);" onclick="K.cardioUi.removeEdit()">Supprimer cette séance</button>' : ''),
      keep ? { keepScroll: true } : undefined);
  },
  setAct(a) { this._syncName(); this._e.act = a; K.ui.haptic(); this.renderEdit(true); },
  setInt(i, v) { this._syncName(); this._e.blocks[i].int = v; K.ui.haptic(); this.renderEdit(true); },
  bump(i, f, d) {
    this._syncName();
    const b = this._e.blocks[i], lim = { n: [1, 30], on: [10, 600], off: [10, 600], min: [1, 90] }[f];
    b[f] = Math.min(lim[1], Math.max(lim[0], (Number(b[f]) || 0) + d));
    K.ui.haptic(); this.renderEdit(true);
  },
  addBlock(k) {
    this._syncName();
    const B = this._e.blocks, nb = k === 'int' ? { k, n: 6, on: 30, off: 60 } : k === 'cont' ? { k, min: 20, int: 'z2' } : { k, min: 5 };
    if (k === 'warm') B.unshift(nb);
    else if (k === 'cool' || !B.length || B[B.length - 1].k !== 'cool') B.push(nb);
    else B.splice(B.length - 1, 0, nb);
    this._e.blocks = B.slice(0, 12);
    K.ui.haptic(); this.renderEdit(true);
  },
  rmBlock(i) { this._syncName(); this._e.blocks.splice(i, 1); K.ui.haptic(); this.renderEdit(true); },
  saveEdit(silent) {
    this._syncName();
    const p = K.profiles.active(), x = K.cardioPlan.save(p, this._e);
    if (!x) return null;
    this._e = JSON.parse(JSON.stringify(x));
    K.db.save();
    if (!silent) { K.ui.closeSheet(); K.app.render(); K.ui.toast('« ' + x.name + ' » enregistrée dans Mes séances cardio.'); }
    return x;
  },
  removeEdit() {
    const p = K.profiles.active(), e = this._e;
    if (!e || !window.confirm('Supprimer « ' + e.name + ' » ? Le cardio déjà noté reste dans l\'historique.')) return;
    K.cardioPlan.remove(p, e.id); K.db.save(); K.ui.closeSheet(); K.app.render();
  },
  startEdit() { this._syncName(); const t = K.cardioPlan.normOne(this._e); if (t) this.start(t); },

  /* ---------- Chrono guidé (G3) ---------- */
  _key(p) { return 'kinetiks_cardioLive_' + p.id; },
  start(t) {
    const p = K.profiles.active();
    K.ui.closeSheet();
    if (K.timer && K.timer._unlockSound) K.timer._unlockSound();
    this.L = { t: K.cardioPlan.normOne(t), startAt: Date.now(), pausedAt: 0, pausedTotal: 0, sk: [], last: -1, beepAt: -1 };
    this.L.ph = K.cardioPlan.phases(this.L.t);
    this._store(p);
    this._open();
  },
  _store(p) { try { localStorage.setItem(this._key(p || K.profiles.active()), JSON.stringify({ t: this.L.t, startAt: this.L.startAt, pausedAt: this.L.pausedAt, pausedTotal: this.L.pausedTotal, sk: this.L.sk || [] })); } catch (e) { /* stockage indisponible */ } },
  _clear(p) { try { localStorage.removeItem(this._key(p || K.profiles.active())); } catch (e) { /* stockage indisponible */ } },
  /* Séance laissée en cours (appli fermée) : carte « Reprendre » sur l'accueil (moins de 4 h). */
  pending(p) {
    if (this.L) return null;
    try {
      const x = JSON.parse(localStorage.getItem(this._key(p)) || 'null');
      if (!x || !x.t || Date.now() - x.startAt > 4 * 3600000) return null;
      return x;
    } catch (e) { return null; }
  },
  resumeCard(p) {
    const x = this.pending(p);
    if (!x) return '';
    return '<div class="card"><div class="cd-kick">' + K.icon('timer') + 'Séance cardio en cours</div><p class="note" style="margin:4px 0 10px;">« ' + this.esc(x.t.name) + ' » a été interrompue.</p>'
      + '<div class="btn-row"><button type="button" class="btn-primary" onclick="K.cardioUi.resume()">Reprendre</button><button type="button" class="btn-secondary" onclick="K.cardioUi.abandon()">Abandonner</button></div></div>';
  },
  resume() {
    const p = K.profiles.active(), x = this.pending(p);
    if (!x) return;
    if (K.timer && K.timer._unlockSound) K.timer._unlockSound();
    this.L = Object.assign({ last: -1, beepAt: -1 }, x, { t: K.cardioPlan.normOne(x.t), sk: (Array.isArray(x.sk) ? x.sk : []).filter((z) => z && z.i >= 0 && z.s > 0).slice(0, 200) });
    this.L.ph = K.cardioPlan.phases(this.L.t);
    this._open();
  },
  abandon() { this._clear(); K.app.render(); },
  elapsed() { const L = this.L; return Math.max(0, ((L.pausedAt || Date.now()) - L.startAt - L.pausedTotal) / 1000); },
  /* Phase en cours : index, secondes restantes dans la phase. */
  where(el) {
    let acc = 0;
    const ph = this.L.ph;
    for (let i = 0; i < ph.length; i++) { if (el < acc + ph[i].sec) return { i, left: acc + ph[i].sec - el, acc }; acc += ph[i].sec; }
    return { i: ph.length, left: 0, acc };
  },
  zone(p, k, int) {
    if (!K.cardio || !K.cardio.zones) return '';
    try {
      const z = k === 'fast' ? 4 : int === 'soutenu' ? 3 : 2, l = K.cardio.zones(p).list.find((x) => x.z === z);
      return l ? l.from + '–' + l.to : '';
    } catch (e) { return ''; }
  },
  LABEL: { fast: 'VITE', slow: 'LENT', warm: 'ÉCHAUFFEMENT', cool: 'RETOUR AU CALME' },
  _open() {
    let el = document.getElementById('cgLive');
    if (!el) { el = document.createElement('div'); el.id = 'cgLive'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Séance cardio guidée'); document.body.appendChild(el); }
    const t = this.L.t, A = K.perso.CARDIO_ACTS[t.act], C = 2 * Math.PI * 112;
    const tot = K.cardioPlan.total(t);
    const segs = this.L.ph.map((x, i) => '<i data-i="' + i + '" class="' + (x.k === 'fast' ? 'f' : '') + '" style="flex:' + Math.max(1, Math.round(x.sec / tot * 400)) + '"></i>').join('');
    const names = [];
    t.blocks.forEach((b) => names.push(b.k === 'int' ? b.n + ' fractionnés' : b.k === 'warm' ? 'Échauffement' : b.k === 'cool' ? 'Calme' : 'Continu'));
    el.innerHTML = '<div class="cg-top"><span class="cg-name">' + K.icon(A.icon) + this.esc(t.name) + '</span><span class="cg-left num" id="cgLeft"></span></div>'
      + '<div class="cg-segs" id="cgSegs" role="progressbar" aria-label="Avancement de la séance" aria-valuemin="0" aria-valuemax="100">' + segs + '</div>'
      + '<div class="cg-names">' + names.slice(0, 4).map((n) => '<span>' + this.esc(n) + '</span>').join('') + '</div>'
      + '<div class="cg-mid"><div class="cg-ring"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="112" class="bg"/><circle cx="125" cy="125" r="112" class="fg" id="cgArc" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="0" transform="rotate(-90 125 125)"/></svg>'
      + '<div class="cg-in"><div class="cg-lab" id="cgLab"></div><div class="cg-big num" id="cgBig" aria-live="off"></div><div class="cg-sub" id="cgSub"></div></div></div></div>'
      + '<div class="cg-next" id="cgNext"></div>'
      + '<div class="cg-stats"><div><b class="num" id="cgBpm">–</b><span>bpm visés</span></div><div><b class="num" id="cgEl"></b><span>écoulé</span></div><div><b class="num" id="cgKcal"></b><span>kcal</span></div></div>'
      + '<div class="cg-btns"><button type="button" id="cgPause" onclick="K.cardioUi.pause()"></button>'
      + '<button type="button" onclick="K.cardioUi.skip()">' + K.icon('skip-forward') + 'Passer</button>'
      + '<button type="button" class="p" onclick="K.cardioUi.finish()">' + K.icon('flag') + 'Finir</button></div>';
    document.body.classList.add('cg-on');
    this._wake();
    if (!this._vis) { this._vis = () => { if (document.visibilityState === 'visible' && this.L) { this._wake(); this.tick(); } }; document.addEventListener('visibilitychange', this._vis); }
    clearInterval(this._iv);
    this._iv = setInterval(() => this.tick(), 250);
    this.tick();
  },
  async _wake() {
    try { if ('wakeLock' in navigator && !this._lock) { this._lock = await navigator.wakeLock.request('screen'); this._lock.addEventListener('release', () => { this._lock = null; }); } } catch (e) { this._lock = null; }
  },
  _tone(f, d) {
    const a = K.timer && K.timer.audio;
    if (!a) return;
    try {
      const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.01); g.gain.setValueAtTime(0.7, t + d - 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.01);
    } catch (e) { /* son indisponible */ }
  },
  tick() {
    const L = this.L;
    if (!L || typeof document === 'undefined') return;
    const p = K.profiles.active(), CP = K.cardioPlan, el = this.elapsed(), w = this.where(el), tot = CP.total(L.t);
    if (w.i >= L.ph.length) { this._end(true); return; }
    const x = L.ph[w.i], nx = L.ph[w.i + 1], left = Math.ceil(w.left);
    // Changement de phase : 3 bips (comme la fin du repos) ; 3-2-1 avant une phase rapide.
    if (L.last !== -1 && L.last !== w.i && !L.pausedAt) { if (K.timer && K.timer._beep) K.timer._beep(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); K.ui.haptic && K.ui.haptic(); }
    if (nx && nx.k === 'fast' && left <= 3 && left >= 1 && L.beepAt !== w.i * 10 + left && !L.pausedAt) { L.beepAt = w.i * 10 + left; this._tone(784, 0.12); }
    L.last = w.i;
    const fast = x.k === 'fast';
    const root = document.getElementById('cgLive');
    if (!root) return;
    root.classList.toggle('fast', fast);
    root.classList.toggle('paused', !!L.pausedAt);
    const lab = x.k === 'cont' ? (x.int === 'soutenu' ? 'SOUTENU' : 'TRANQUILLE') : this.LABEL[x.k];
    const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
    set('cgLab', L.pausedAt ? 'EN PAUSE' : lab);
    document.getElementById('cgLab').classList.toggle('long', lab.length > 8 && !L.pausedAt);
    set('cgBig', CP.mmss(left));
    set('cgSub', x.rep ? 'Bloc ' + x.rep + ' sur ' + x.of : CP.BLOCK[L.t.blocks[x.b].k]);
    set('cgNext', nx ? 'Ensuite : ' + (nx.k === 'fast' ? 'vite' : nx.k === 'slow' ? 'lent' : CP.BLOCK[nx.k].toLowerCase()) + ' ' + CP.dur(nx.sec) : 'Ensuite : fin de la séance');
    set('cgLeft', 'reste ' + CP.mmss(Math.max(0, Math.ceil(tot - el))));
    set('cgEl', CP.mmss(Math.floor(Math.max(0, el - this._skipped()))));
    set('cgBpm', this.zone(p, x.k, x.int) || '–');
    set('cgKcal', '≈ ' + Math.round(this._kcalNow(p, el)));
    const arc = document.getElementById('cgArc');
    if (arc) arc.setAttribute('stroke-dashoffset', (2 * Math.PI * 112 * (1 - w.left / x.sec)).toFixed(1));
    const segs = document.getElementById('cgSegs');
    if (segs) {
      segs.setAttribute('aria-valuenow', Math.round(el / tot * 100));
      if (segs._i !== w.i) { segs._i = w.i; [...segs.children].forEach((s, i) => { s.classList.toggle('d', i < w.i); s.classList.toggle('now', i === w.i); }); }
    }
    const pb = document.getElementById('cgPause');
    if (pb) { const h = L.pausedAt ? K.icon('play') + 'Reprendre' : K.icon('pause') + 'Pause'; if (pb._h !== h) { pb._h = h; pb.innerHTML = h; } }
  },
  _kcalNow(p, el) {
    const L = this.L, done = [];
    let acc = 0;
    const sk = {};
    (L.sk || []).forEach((z) => { sk[z.i] = (sk[z.i] || 0) + z.s; });
    L.ph.forEach((x, i) => { const s = Math.max(0, Math.min(x.sec, el - acc) - (sk[i] || 0)); if (s > 0) done.push(Object.assign({}, x, { sec: s })); acc += x.sec; });
    return K.cardioPlan.kcalSec(p, L.t.act, done);
  },
  pause() {
    const L = this.L;
    if (!L) return;
    if (L.pausedAt) { L.pausedTotal += Date.now() - L.pausedAt; L.pausedAt = 0; } else L.pausedAt = Date.now();
    this._store(); K.ui.haptic(); this.tick();
  },
  skip() {
    const L = this.L;
    if (!L) return;
    const w = this.where(this.elapsed());
    if (!(w.i < L.ph.length)) return;
    /* Le temps sauté ne compte ni dans la durée ni dans les kcal. */
    L.sk = (L.sk || []).concat([{ i: w.i, s: Math.round(w.left) }]);
    if (L.pausedAt) L.pausedAt -= w.left * 1000; else L.startAt -= w.left * 1000;
    this._store(); K.ui.haptic(); this.tick();
  },
  _skipped() { return (this.L && this.L.sk || []).reduce((a, z) => a + z.s, 0); },
  finish() { this._end(false); },
  _end(auto) {
    const L = this.L;
    if (!L) return;
    clearInterval(this._iv);
    const p = K.profiles.active(), el = Math.min(this.elapsed(), K.cardioPlan.total(L.t));
    if (auto && K.timer && K.timer._beep) K.timer._beep();
    try { if (this._lock) this._lock.release(); } catch (e) { /* rien */ }
    this._lock = null;
    document.body.classList.remove('cg-on');
    const node = document.getElementById('cgLive'); if (node) node.remove();
    this._clear(p);
    this._done = { t: L.t, sec: Math.max(0, el - this._skipped()), kcal: Math.round(this._kcalNow(p, el) / 10) * 10 };
    this.L = null;
    this.renderEnd();
  },
  renderEnd() {
    const d = this._done, min = Math.round(d.sec / 60), A = K.perso.CARDIO_ACTS[d.t.act], ok = min >= 5;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + (ok ? 'Séance terminée' : 'Séance arrêtée') + '</div>' + this.close() + '</div>'
      + '<div class="cs-plan"><div><b>' + this.esc(A.label) + '</b><span>' + this.esc(d.t.name) + '</span></div><div><b class="num">' + min + ' min</b><span>durée</span></div><div><b class="num">≈ ' + d.kcal + '</b><span>kcal</span></div></div>'
      + (ok ? '<div class="form-row"><label class="label-xs" for="cg_km">Distance en km (facultatif, pour les records)</label><input id="cg_km" type="text" inputmode="decimal" autocomplete="off" placeholder="Ex. 12,5"></div>'
        + '<button type="button" class="btn-primary btn-big" onclick="K.cardioUi.saveEnd()">' + K.icon('check') + 'Enregistrer</button>'
        + (K.cardioPlan.mine(K.profiles.active()).some((x) => x.id === d.t.id) ? '' : '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;" onclick="K.cardioUi.saveEnd(1)">Enregistrer et garder cette séance</button>')
        : '<p class="note">Moins de 5 minutes : rien n\'est noté.</p><button type="button" class="btn-secondary" style="width:100%;" onclick="closeSheet()">Fermer</button>'));
  },
  saveEnd(keep) {
    const d = this._done, p = K.profiles.active(), P = K.perso;
    if (!d) return;
    const km = document.getElementById('cg_km');
    const before = (p.cardioLog || []).slice();
    P.logCardio(p, { act: d.t.act, int: K.cardioPlan.intOf(d.t), min: Math.round(d.sec / 60), km: km ? km.value : '', name: d.t.name });
    if (keep) K.cardioPlan.save(p, d.t);
    this._done = null;
    K.db.save(); K.ui.closeSheet(); K.app.render();
    this.afterLog(p, before, P.CARDIO_ACTS[d.t.act].label + ' noté · ≈ ' + d.kcal + ' kcal ajoutées.');
  }
};
