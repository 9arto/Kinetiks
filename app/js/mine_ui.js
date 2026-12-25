/* ============================================================================
   Kinetiks — ÉCRANS DE « MES SÉANCES » (v0.27)
   Moteur : js/engine/mine.js. Créer / modifier une séance, la lancer (à la place
   de la séance du jour ou en plus), l'enregistrer depuis une séance faite.
   Le programme n'est jamais modifié.
   ============================================================================ */
window.K = window.K || {};

K.mineUi = {
  _ed: null,   // séance en cours d'édition : { id, name, items }
  _ti: null,   // exercice en cours de réglage (index)

  esc(s) { return K.ui.esc(s); },
  exName(id) { return (K.exById[id] || {}).n || id; },
  line(it) {
    const reps = it.min === it.max ? String(it.min) : it.min + '-' + it.max;
    return it.sets + ' × ' + reps + (it.unit === 's' ? ' s' : '') + ' · repos ' + K.tabs.programme.fmtRest(it.rest);
  },
  meta(t) { return t.items.length + ' exercice' + (t.items.length > 1 ? 's' : '') + ' · ~' + K.mine.minutes(t) + ' min'; },
  close() { return '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button>'; },

  /* ---------- Carte de l'onglet Entraînement ---------- */
  card(p) {
    const esc = this.esc, list = K.mine.list(p);
    const rows = list.map((t) => '<div class="list-row mn-line" data-mid="' + t.id + '">'
      + '<button type="button" class="mn-open" onclick="K.mineUi.open(\'' + t.id + '\')"><b>' + esc(t.name) + '</b><span class="note" style="margin:0;">' + esc(this.meta(t)) + '</span></button>'
      + '<button type="button" class="btn-secondary mn-go" onclick="K.mineUi.openStart(\'' + t.id + '\')">' + K.icon('play') + 'Démarrer</button></div>').join('');
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Mes séances</div>' + (list.length ? '<span class="tag">' + list.length + '</span>' : '') + '</div>'
      + (rows || '<p class="note" style="margin:0 0 10px;">Crée une séance à ton goût : elle se lance n\'importe quel jour, à la place de la séance du jour ou en plus. Ton programme ne change pas.</p>')
      + (list.length < K.mine.MAX ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:' + (rows ? '10' : '0') + 'px;" onclick="K.mineUi.open()">' + K.icon('plus') + 'Créer une séance</button>' : '')
      + '</div>';
  },

  /* ---------- Section de « Quelle séance aujourd'hui ? » (Aujourd'hui) ---------- */
  swapSection(p) {
    const esc = this.esc, list = K.mine.list(p);
    return '<div class="label-xs" style="margin-top:14px;">Mes séances</div>'
      + list.map((t) => '<button type="button" class="mob-pick" onclick="K.mineUi.openStart(\'' + t.id + '\')"><span><b>' + esc(t.name) + '</b><br><span class="note" style="margin:0;">' + t.items.length + ' exercices</span></span>'
        + '<span class="mono mob-min">~' + K.mine.minutes(t) + ' min</span></button>').join('')
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.mineUi.open()">' + K.icon('plus') + 'Créer une séance</button>';
  },

  /* ---------- Lancer une séance ---------- */
  todayDay(p) {
    const prog = K.tweaks.effective(p), di = K.tabs.today.todayIndex(prog);
    if (di < 0) return null;
    const day = prog.days[di], d = K.ui.today();
    return p.sessions.some((s) => s.date === d && s.dayId === day.id) ? null : day;
  },
  openStart(id) {
    const p = K.profiles.active(), t = K.mine.get(p, id), esc = this.esc;
    if (!t) return;
    if (p.activeSession) { K.ui.closeSheet(); K.ui.toast('Termine d\'abord la séance en cours.'); return; }
    const day = this.todayDay(p);
    const miss = day ? K.mine.missing(t, day) : [];
    const warn = K.mine.warnings(p, t);
    K.ui.openSheet('<div class="card-header"><div><div class="section-title" style="margin:0;">' + esc(t.name) + '</div>'
      + '<div class="note" style="margin:2px 0 0;">' + esc(this.meta(t)) + '</div></div>' + this.close() + '</div>'
      + '<div class="card" style="padding:4px 14px;">' + t.items.map((it) => '<div class="list-row"><span style="min-width:0;">' + esc(this.exName(it.exId)) + '</span><span class="mono" style="white-space:nowrap;font-size:13px;">' + it.sets + ' × ' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? ' s' : '') + '</span></div>').join('') + '</div>'
      + (warn.length ? '<p class="note mn-warn">' + K.icon('triangle-alert') + 'Déconseillé pour toi : ' + esc(warn.join(', ')) + '. Gardé parce que tu l\'as choisi.</p>' : '')
      + (day
        ? '<button type="button" class="btn-primary btn-big" style="margin-bottom:8px;" onclick="K.mineUi.start(\'' + t.id + '\',\'' + esc(day.id) + '\')">' + K.icon('play') + 'À la place de « ' + esc(day.name) + ' »</button>'
          + (miss.length ? '<p class="note" style="margin:0 0 10px;">Pas travaillé cette semaine dans ce cas : ' + esc(miss.join(', ').toLowerCase()) + '.</p>' : '<p class="note" style="margin:0 0 10px;">Elle compte comme ta séance du jour.</p>')
          + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.mineUi.start(\'' + t.id + '\')">En plus de ma séance du jour</button>'
        : '<button type="button" class="btn-primary btn-big" style="margin-bottom:8px;" onclick="K.mineUi.start(\'' + t.id + '\')">' + K.icon('play') + 'Démarrer</button>')
      + '<button type="button" class="btn-ghost mn-edit" style="width:100%;" onclick="K.mineUi.open(\'' + t.id + '\')">' + K.icon('pencil') + 'Modifier cette séance</button>');
  },
  start(id, replaceId) {
    const p = K.profiles.active(), t = K.mine.get(p, id);
    if (!t || p.activeSession) return;
    K.sessions.start(p, -1, { mine: t, replace: replaceId || null });
    const S = K.tabs.seance;
    S._moveUndo = null; S._pickDay = null;
    K.state.liveIdx = null; K.state.liveSet = null; K.state.liveList = false;
    K.ui.haptic();
    K.ui.closeSheet();
    K.club.onSessionStart(p);
    K.state.tab = 'seance';
    K.app.render();
    window.scrollTo(0, 0);
    if (K.warmup) K.warmup.auto(p);
  },

  /* ---------- Créer / modifier ---------- */
  open(id) {
    const p = K.profiles.active();
    const t = id ? K.mine.get(p, id) : null;
    this._ed = t ? { id: t.id, name: t.name, items: JSON.parse(JSON.stringify(t.items)) } : { id: null, name: '', items: [] };
    this._open = null;
    this.render();
  },
  /* Depuis une séance faite (bilan ou historique) : la séance perso d'origine est mise à jour, sinon une nouvelle est créée. */
  saveFrom(sid) {
    const p = K.profiles.active(), s = p.sessions.find((x) => x.id === sid);
    if (!s) return;
    const t = K.mine.fromSession(s);
    if (!t.items.length) { K.ui.toast('Aucun exercice fait dans cette séance.'); return; }
    const src = s.mine && K.mine.get(p, s.mine);
    this._ed = { id: src ? src.id : null, name: src ? src.name : t.name, items: t.items };
    this.render();
  },
  render(keep) {
    const e = this._ed, esc = this.esc, p = K.profiles.active();
    if (!e) return;
    const warn = K.mine.warnings(p, e);
    const rows = e.items.map((it, i) => this.rowHtml(it, i)).join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + (e.id ? 'Modifier ma séance' : 'Nouvelle séance') + '</div>' + this.close() + '</div>'
      + '<div class="form-row"><label class="label-xs" for="mn_name">Nom</label><input id="mn_name" type="text" maxlength="40" autocomplete="off" placeholder="Ex. Bras et épaules" value="' + esc(e.name) + '" oninput="K.mineUi._ed.name=this.value"></div>'
      + '<div class="label-xs">Exercices</div>'
      + (rows ? '<div class="ex-list mn-list" data-drag="mine">' + rows + '</div>' : '<p class="note">Ajoute tes exercices : séries, répétitions et repos sont réglés pour ton profil, modifiables d\'un toucher.</p>')
      + (warn.length ? '<p class="note mn-warn">' + K.icon('triangle-alert') + 'Déconseillé pour toi (douleur, exercice évité ou âge) : ' + esc(warn.join(', ')) + '. Tu peux le garder.</p>' : '')
      + (e.items.length < K.mine.MAX_ITEMS ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:10px;" onclick="K.mineUi.openPick(null)">' + K.icon('plus') + 'Ajouter un exercice</button>' : '')
      + (e.items.length ? '<p class="note" style="margin:0 0 10px;">~' + K.mine.minutes(e) + ' min, échauffement compris.</p>' : '')
      + '<button type="button" class="btn-primary btn-big" onclick="K.mineUi.save()">' + K.icon('save') + 'Enregistrer</button>'
      + (e.id ? '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-secondary" onclick="K.mineUi.dup(\'' + e.id + '\')">' + K.icon('copy') + 'Dupliquer</button>'
        + '<button type="button" class="btn-danger" onclick="K.mineUi.del(\'' + e.id + '\')">' + K.icon('trash-2') + 'Supprimer</button></div>' : ''), { keepScroll: !!keep });
    if (this._flash != null && K.motion && document.querySelector) { K.motion.glow(document.querySelector('.mn-list > [data-drag-i="' + this._flash + '"]'), true); this._flash = null; }
  },
  save() {
    const e = this._ed, p = K.profiles.active();
    if (!e) return;
    const name = String(e.name || '').trim();
    if (!name) { K.ui.toast('Donne un nom à ta séance.'); const n = document.getElementById('mn_name'); if (n) n.focus(); return; }
    if (!e.items.length) { K.ui.toast('Ajoute au moins un exercice.'); return; }
    const t = K.mine.save(p, { id: e.id, name, items: e.items });
    if (!t) { K.ui.toast('Limite atteinte : ' + K.mine.MAX + ' séances enregistrées.'); return; }
    K.db.save();
    this._ed = null;
    K.ui.closeSheet();
    K.app.render();
    if (K.motion && document.querySelector) K.motion.glow(document.querySelector('.mn-line[data-mid="' + t.id + '"]'), true);
    K.ui.toast('« ' + t.name + ' » enregistrée dans Mes séances.');
  },
  del(id) {
    const p = K.profiles.active(), t = K.mine.get(p, id);
    if (!t || !window.confirm('Supprimer « ' + t.name + ' » de Mes séances ? Les séances déjà faites restent dans l\'historique.')) return;
    const i = p.mine.indexOf(t);
    K.mine.remove(p, id);
    K.db.save();
    this._ed = null;
    K.ui.closeSheet();
    K.app.render();
    K.ui.undo('Séance supprimée.', () => K.ui.putBack(p.mine, t, i));
  },
  dup(id) {
    const p = K.profiles.active(), t = K.mine.duplicate(p, id);
    if (!t) { K.ui.toast('Limite atteinte : ' + K.mine.MAX + ' séances enregistrées.'); return; }
    K.db.save();
    K.app.render();
    this.open(t.id);
    K.ui.toast('Copie créée : modifie-la à ton goût.');
  },

  /* ---------- Choisir un exercice (v0.27 : par muscle d'un toucher) ---------- */
  PICK_MUSCLES: ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'abdos', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'trapezes', 'avant_bras', 'lombaires', 'adducteurs'],
  /* v0.30.2 : le même choix d'exercices sert aussi pendant une séance en cours
     (target = { items: [...], onPick(id), onClose() }). Sans target : éditeur de « Mes séances ». */
  _pickItems() { return this._tgt ? this._tgt.items : this._ed.items; },
  closePick() { if (this._tgt) { this._tgt.onClose(); this._tgt = null; } else this.render(); },
  openPick(target) {
    if (target) this._tgt = target; else if (target === null) this._tgt = null;
    const p = K.profiles.active(), e = { items: this._pickItems() }, esc = this.esc;
    const eq = K.program.allowedEq(p), inList = new Set(e.items.map((it) => it.exId));
    // Rang de chaque exercice adapté (matériel, profil, douleurs) : sert au tri par muscle.
    this._rank = {};
    let r = 0;
    this._groups = Object.keys(K.PATTERNS).map((pat) => {
      const list = K.program.candidates(pat, p, 'A', true).filter((x) => K.program.eqOk(x, p, eq));
      list.forEach((x) => { this._rank[x.id] = r++; });
      const show = list.filter((x) => !inList.has(x.id));
      if (!show.length) return '';
      return '<div class="label-xs" style="margin-top:12px;">' + esc(K.PATTERNS[pat]) + '</div><div class="chip-scroll" style="flex-wrap:wrap;">'
        + show.map((x) => '<button type="button" class="chip-btn" onclick="K.mineUi.pick(\'' + x.id + '\')">' + esc(x.n) + '</button>').join('') + '</div>';
    }).join('');
    this._mu = this._mu || null;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Ajouter un exercice</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="K.mineUi.closePick()">' + K.icon('x') + '</button></div>'
      + (K.myExUi ? K.myExUi.button((id) => K.mineUi.pick(id), () => K.mineUi.openPick()) : '')
      + '<div class="label-xs">Muscle</div><div class="mn-mus" id="mnMus">' + this.musChips() + '</div>'
      + '<div class="form-row mn-search">' + K.icon('search') + '<input id="mn_q" type="search" autocomplete="off" aria-label="Chercher un exercice" placeholder="Chercher (ex. rowing, curl)" oninput="K.mineUi.filter(this.value)"></div>'
      + '<div id="mnRes">' + this.results('') + '</div>');
  },
  musChips() {
    const esc = this.esc;
    return ['', ...this.PICK_MUSCLES].map((m) => '<button type="button" class="chip' + ((this._mu || '') === m ? ' active' : '') + '" aria-pressed="' + ((this._mu || '') === m) + '" onclick="K.mineUi.setMu(\'' + m + '\')">' + esc(m ? K.MUSCLES[m] : 'Tous') + '</button>').join('');
  },
  setMu(m) {
    this._mu = m || null;
    const box = document.getElementById('mnMus');
    if (box) box.innerHTML = this.musChips();
    const q = document.getElementById('mn_q');
    this.filter(q ? q.value : '');
    if (K.motion) K.motion.fadeIn(document.getElementById('mnRes'));
    K.ui.haptic();
  },
  _plain(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); },
  // Ligne d'exercice avec dessin : nom + muscles, « déconseillé » ou « autre matériel » si besoin.
  pickRow(x, why) {
    const esc = this.esc, mus = (x.m || []).concat(x.m2 || []).map((m) => K.MUSCLES[m] || m);
    return '<button type="button" class="mn-row" onclick="K.mineUi.pick(\'' + x.id + '\')" aria-label="Ajouter ' + esc(x.n) + '">'
      + K.exImages.thumb(x.id, 40, false) + '<span class="mn-info"><b>' + esc(x.n) + '</b><span class="note" style="margin:0;">' + esc(why || mus.slice(0, 3).join(', ')) + '</span></span>' + K.icon('plus') + '</button>';
  },
  results(q) {
    const w = this._plain(q).trim(), mu = this._mu;
    if (!mu && w.length < 2) return '<p class="note" style="margin:10px 0 0;">Touche un muscle, ou parcours les exercices classés pour ton matériel et ton profil.</p>' + this._groups;
    const p = K.profiles.active(), no = K.program.blocked(p), inList = new Set(this._pickItems().map((it) => it.exId)), rank = this._rank || {};
    const words = w.length >= 2 ? w.split(/\s+/) : [];
    const hits = (K.myEx ? K.myEx.list(p) : []).concat(K.EXERCISES).filter((x) => !inList.has(x.id)
      && (!mu || (x.m || []).includes(mu) || (x.m2 || []).includes(mu))
      && words.every((t) => this._plain(x.n + ' ' + (K.PATTERNS[x.p] || '') + ' ' + (x.m || []).map((m) => K.MUSCLES[m]).join(' ')).includes(t)));
    const main = (x) => !mu || (x.m || []).includes(mu);
    const ok = hits.filter((x) => x.id in rank && !no.has(x.id));
    // Muscle n° 1 de l'exercice d'abord (ex. Épaules : développé militaire avant développé incliné).
    const lead = (x) => (mu && (x.m || [])[0] === mu ? 0 : 1);
    const sort = (l) => l.sort((a, b) => (main(b) - main(a)) || (lead(a) - lead(b)) || ((rank[a.id] ?? 1e4) - (rank[b.id] ?? 1e4)));
    const first = sort(ok.filter(main)), also = sort(ok.filter((x) => !main(x)));
    const other = hits.filter((x) => !(x.id in rank) || no.has(x.id));
    if (!hits.length) return '<p class="note" style="margin-top:12px;">Aucun exercice trouvé.</p>';
    const block = (title, l, f) => l.length ? '<div class="label-xs" style="margin-top:12px;">' + title + '</div><div class="card" style="padding:2px 14px;">' + l.slice(0, 40).map(f).join('') + '</div>' : '';
    return block(mu ? 'Pour toi' : 'Résultats', first, (x) => this.pickRow(x))
      + block('Travaillent aussi ce muscle', also, (x) => this.pickRow(x))
      + block('Autre matériel ou déconseillé', other, (x) => this.pickRow(x, no.has(x.id) ? 'Déconseillé pour toi' : 'Autre matériel'));
  },
  filter(q) {
    const box = document.getElementById('mnRes');
    if (box) box.innerHTML = this.results(q);
  },
  pick(exId) {
    if (this._tgt) { const t = this._tgt; this._tgt = null; t.onPick(exId); return; }
    const p = K.profiles.active(), e = this._ed;
    const it = K.mine.itemFor(p, exId, e.items);
    if (!it) return;
    e.items.push(it);
    K.ui.haptic();
    this._flash = e.items.length - 1;
    this.render();
    K.ui.toast(this.exName(exId) + ' ajouté.');
  },

  /* ---------- Exercice de l'éditeur : ligne dépliable (réglages sur place), poignée pour glisser ---------- */
  rowHtml(it, i) {
    const esc = this.esc, open = this._open === i, name = esc(this.exName(it.exId));
    return '<div class="exo-card exo-fold' + (open ? ' open' : '') + '" data-drag-i="' + i + '">'
      + '<div class="exf-top"><button type="button" class="exf-head" aria-expanded="' + open + '" onclick="K.mineUi.fold(' + i + ')">'
      + '<span class="exf-thumb">' + K.exImages.thumb(it.exId, 68, false) + '<span class="exf-num">' + (i + 1) + '</span></span>'
      + '<span class="exf-info"><span class="exf-name">' + name + '</span><span class="exf-sch"><b>' + it.sets + ' × ' + (it.min === it.max ? it.min : it.min + '-' + it.max) + '</b>' + (it.unit === 's' ? ' s' : '') + ' · repos ' + K.tabs.programme.fmtRest(it.rest) + '</span></span>'
      + K.icon('chevron-down') + '</button>' + K.drag.handle(this.exName(it.exId)) + '</div>'
      + '<div class="exf-body">' + this.tuneHtml(it, i) + '</div>'
      + '</div>';
  },
  tuneHtml(it, i) {
    const PR = K.tabs.programme;
    const chip = (on, label, js, aria) => '<button type="button" class="chip' + (on ? ' active' : '') + '"' + (aria ? ' aria-label="' + aria + '"' : '') + ' onclick="' + js + '">' + label + '</button>';
    const ranges = PR.TUNE_REPS[it.unit === 's' ? 's' : 'reps'].slice();
    if (!ranges.some((r) => r[0] === it.min && r[1] === it.max)) ranges.unshift([it.min, it.max]);
    return '<div class="label-xs">Séries</div><div class="tune-sets">'
      + '<button type="button" class="btn-secondary" aria-label="Une série de moins"' + (it.sets <= 1 ? ' disabled' : '') + ' onclick="K.mineUi.tune(' + i + ',\'sets\',-1)">' + K.icon('minus') + '</button>'
      + '<b class="mono">' + it.sets + '</b>'
      + '<button type="button" class="btn-secondary" aria-label="Une série de plus"' + (it.sets >= 10 ? ' disabled' : '') + ' onclick="K.mineUi.tune(' + i + ',\'sets\',1)">' + K.icon('plus') + '</button></div>'
      + '<div class="label-xs">' + (it.unit === 's' ? 'Durée (secondes)' : 'Répétitions') + '</div><div class="chip-row">'
      + ranges.map((r) => chip(r[0] === it.min && r[1] === it.max, r[0] === r[1] ? String(r[0]) : r[0] + '-' + r[1], 'K.mineUi.tune(' + i + ',\'reps\',\'' + r[0] + '-' + r[1] + '\')')).join('') + '</div>'
      + '<div class="label-xs">Repos</div><div class="chip-row">'
      + PR.TUNE_REST.map((r) => chip(r === it.rest, PR.fmtRest(r), 'K.mineUi.tune(' + i + ',\'rest\',' + r + ')', 'Repos ' + PR.fmtRest(r))).join('') + '</div>'
      + '<div class="exf-bar mn-bar"><button type="button" class="btn-secondary" onclick="K.mineUi.showMove(' + i + ')">' + K.icon('info') + 'Technique</button>'
      + '<button type="button" class="btn-secondary exf-del" aria-label="Retirer ' + this.esc(this.exName(it.exId)) + '" onclick="K.mineUi.dropItem(' + i + ')">' + K.icon('trash-2') + 'Retirer</button></div>';
  },
  // Fiche du mouvement depuis l'éditeur : en la fermant, on revient à la séance en cours de création.
  showMove(i) {
    const it = this._ed && this._ed.items[i];
    if (!it) return;
    K.exImages.open(it.exId, false, '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;flex:none;" onclick="K.mineUi.render(true)">Retour à ma séance</button>');
    const back = () => setTimeout(() => {
      const bd = document.getElementById('sheetBackdrop');
      if (!bd.classList.contains('open')) this.render(true);
      else if (document.querySelector('#sheetContent .exd-map')) K.ui.onSheetClose(back); // photos / dessin : toujours la fiche
    }, 260);
    K.ui.onSheetClose(back);
  },
  fold(i) {
    const card = K.motion && document.querySelector && document.querySelector('.mn-list > [data-drag-i="' + i + '"]');
    if (!card) { this._open = this._open === i ? null : i; this.render(true); return; }
    this._open = K.motion.foldCard(card) ? i : null;
  },
  openTune(i) { this._open = i; this.render(true); },
  tune(i, k, v) {
    const it = this._ed && this._ed.items[i];
    if (!it) return;
    if (k === 'sets') it.sets = Math.max(1, Math.min(10, it.sets + v));
    if (k === 'rest' && K.tabs.programme.TUNE_REST.includes(v)) it.rest = v;
    if (k === 'reps') { const [a, b] = String(v).split('-').map(Number); if (a > 0 && b >= a && b <= 600) { it.min = a; it.max = b; } }
    K.ui.haptic();
    this.render(true);
  },
  // Glisser pour réordonner (poignée) : l'exercice ouvert reste ouvert.
  drop(from, to) {
    const l = this._ed && this._ed.items;
    if (!l) return;
    const openId = this._open != null && l[this._open] ? l[this._open] : null;
    K.drag.reorder(l, from, to);
    this._open = openId ? l.indexOf(openId) : null;
    this.render(true);
  },
  dropItem(i) {
    const go = () => { this._ed.items.splice(i, 1); this._open = null; this.render(true); };
    const card = K.motion && document.querySelector && document.querySelector('.mn-list > [data-drag-i="' + i + '"]');
    if (card) K.motion.collapse(card, go); else go();
  }
};

if (K.drag) K.drag.handlers.mine = (arg, from, to) => K.mineUi.drop(from, to);
