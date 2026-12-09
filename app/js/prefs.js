/* ============================================================================
   Kinetiks — MES PRÉFÉRENCES D'ENTRAÎNEMENT (fenêtre « Compléter mon profil »)
   Temps disponible, douleurs (exercices à risque remplacés), exercices aimés
   ou évités. Données : p.prefs (voir K.program.normalizePrefs).
   ============================================================================ */
window.K = window.K || {};

K.prefs = {
  _draft: null,
  REPS_TXT: {
    auto: 'Selon ton objectif (par exemple 6-10 sur les principaux en prise de muscle).',
    lourd: 'Principaux 4-6, secondaires 6-8, accessoires 8-12 : plus de force, séries plus courtes.',
    moyen: 'Principaux 6-10, secondaires 8-12, accessoires 10-15 : le classique de la prise de muscle.',
    leger: 'Principaux 10-15, secondaires 12-15, accessoires 15-20 : moins dur pour les articulations, même efficacité si tu vas près de l\'échec.',
    mixte: 'Principaux 5-8, secondaires 8-12, accessoires 12-20 : lourd sur les gros mouvements, léger sur l\'isolation.'
  },

  open() {
    const p = K.profiles.active();
    this._draft = K.program.prefs(p);
    if (!this._draft.cardioAct) this._draft.cardioAct = K.perso.plannedAct(p);
    this._exOpen = false;
    this.render(true);
  },
  render(first) {
    const p = K.profiles.active();
    const d = this._draft;
    const esc = K.ui.esc;
    const chip = (on, label, js) => '<button type="button" class="chip' + (on ? ' active' : '') + '" onclick="' + js + '">' + label + '</button>';
    // Exercices du programme (sans doublon) + ceux déjà aimés/évités.
    const ids = [];
    (p.program ? p.program.days : []).forEach((day) => day.exercises.forEach((it) => { if (K.exById[it.exId] && !ids.includes(it.exId)) ids.push(it.exId); }));
    d.like.concat(d.avoid).forEach((id) => { if (K.exById[id] && !ids.includes(id)) ids.push(id); });
    const rows = ids.map((id) => {
      const ex = K.exById[id];
      const st = d.like.includes(id) ? 'like' : d.avoid.includes(id) ? 'avoid' : '';
      return '<div class="list-row"><span style="min-width:0;' + (st === 'avoid' ? 'text-decoration:line-through;color:var(--text-3);' : '') + '">' + esc(ex.n) + '</span>'
        + '<span style="display:flex;gap:4px;flex-shrink:0;">'
        + '<button type="button" class="chip' + (st === 'like' ? ' active' : '') + '" aria-label="J\'aime" onclick="K.prefs.mark(\'' + id + '\',\'like\')">Aimé</button>'
        + '<button type="button" class="chip' + (st === 'avoid' ? ' active' : '') + '" aria-label="À éviter" onclick="K.prefs.mark(\'' + id + '\',\'avoid\')">Éviter</button></span></div>';
    }).join('');
    // v0.15 : jours, type de programme, muscles prioritaires, style.
    const W = K.program.WEEKDAYS;
    const n = d.days.length || p.freq;
    const opts = K.program.splitOptions(n, d.priority);
    const cur = opts.find((o) => o.id === d.split) || opts[0];
    const seg = (key, list) => '<div class="chip-row">' + list.map(([v, l]) => chip(d[key] === v, l, 'K.prefs.set(\'' + key + '\',\'' + v + '\')')).join('') + '</div>';
    const prog = '<div class="label-xs">Mes jours d\'entraînement</div><div class="chip-row day-row">'
      + W.map((w, i) => '<button type="button" class="chip day-chip' + (d.days.includes(i) ? ' active' : '') + '" aria-pressed="' + d.days.includes(i) + '" onclick="K.prefs.toggleDay(' + i + ')">' + w.charAt(0) + w.slice(1).toLowerCase() + '</button>').join('') + '</div>'
      + '<p class="note" style="margin:0 0 12px;">' + (d.days.length === 1 ? 'Choisis au moins 2 jours.'
        : d.days.length ? d.days.length + ' séances par semaine, aux jours choisis. Les séances de jambes sont espacées au maximum.'
        : 'Aucun jour fixe : ' + p.freq + ' séances par semaine aux jours conseillés.') + '</p>'
      + '<div class="label-xs">Type de programme</div><div class="chip-row">'
      + opts.map((o) => '<button type="button" class="chip' + (cur.id === o.id ? ' active' : '') + '"' + (o.ok ? ' onclick="K.prefs.set(\'split\',\'' + o.id + '\')"' : ' disabled aria-disabled="true"') + '>' + esc(o.label) + '</button>').join('') + '</div>'
      + '<p class="note" style="margin:0 0 4px;">' + esc(cur.why) + '</p>'
      + (opts.some((o) => !o.ok) ? '<p class="note" style="margin:0 0 12px;">Pas possible avec ' + n + ' jours :<br>' + opts.filter((o) => !o.ok).map((o) => esc(o.why)).join('<br>') + '</p>' : '<div style="height:8px;"></div>')
      + '<div class="label-xs">Muscles prioritaires (2 au maximum)</div><div class="chip-row">'
      + Object.keys(K.MUSCLES).map((m) => chip(d.priority.includes(m), esc(K.MUSCLES[m]), 'K.prefs.togglePriority(\'' + m + '\')')).join('') + '</div>'
      + '<p class="note" style="margin:0 0 12px;">' + (d.priority.length ? 'Une série de plus sur leurs exercices, placés tôt dans la séance, et au moins 2 jours par semaine.' : 'Aucun : volume équilibré entre les muscles.') + '</p>'
      + '<div class="label-xs">Supersets (2 exercices enchaînés)</div>' + seg('supersets', [['auto', 'Si je manque de temps'], ['oui', 'Toujours'], ['non', 'Jamais']])
      + '<div class="label-xs" style="margin-top:10px;">Répétitions</div>' + seg('reps', [['auto', 'Selon l\'objectif'], ['lourd', 'Lourd'], ['moyen', 'Moyen'], ['leger', 'Léger'], ['mixte', 'Mélange']])
      + '<p class="note" style="margin:0 0 4px;">' + esc(this.REPS_TXT[d.reps] || '') + '</p>'
      + '<div class="label-xs" style="margin-top:10px;">Temps de repos</div>' + seg('rest', [['court', 'Courts'], ['normal', 'Normaux'], ['long', 'Longs']])
      + '<details class="pref-ex"' + (this._restOpen ? ' open' : '') + ' ontoggle="K.prefs._restOpen=this.open" style="margin-top:8px;">'
      + '<summary><span><b>Repos par type d\'exercice</b><br><span class="note" style="margin:0;">' + ['M', 'S', 'A'].map((r) => ({ M: 'principaux', S: 'secondaires', A: 'accessoires' })[r] + ' ' + (d['rest' + r] ? K.tabs.programme.fmtRest(d['rest' + r]) : 'auto')).join(', ') + '</span></span>' + K.icon('chevron-right') + '</summary>'
      + ['M', 'S', 'A'].map((r) => '<div class="label-xs" style="margin-top:8px;">' + ({ M: 'Exercices principaux', S: 'Exercices secondaires', A: 'Accessoires' })[r] + '</div><div class="chip-row">'
        + chip(!d['rest' + r], 'Auto', 'K.prefs.set(\'rest' + r + '\',0)')
        + K.program.REST_CHOICES[r].map((v) => chip(d['rest' + r] === v, K.tabs.programme.fmtRest(v), 'K.prefs.set(\'rest' + r + '\',' + v + ')')).join('') + '</div>').join('')
      + '<p class="note" style="margin:4px 0 0;">Auto = selon l\'objectif et le réglage Courts / Normaux / Longs.</p></details>'
      + '<div class="label-xs" style="margin-top:10px;">Matériel préféré</div>' + seg('tools', [['auto', 'Selon l\'objectif'], ['libre', 'Poids libres'], ['machines', 'Machines']])
      + '<p class="note" style="margin:0 0 12px;">Repos courts : −25 %, longs : +25 %. Le matériel préféré est proposé en priorité quand c\'est possible.</p>';
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes préférences</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + prog
      + '<div class="label-xs">Temps habituel par séance</div><div class="chip-row">'
      + [null].concat(K.program.MINUTES).map((m) => chip(d.minutes === m, m ? m + ' min' : 'Pas de limite', 'K.prefs.set(\'minutes\',' + (m || 0) + ')')).join('') + '</div>'
      + '<p class="note" style="margin:0 0 12px;">Échauffement compris. Si la séance est plus longue, elle est raccourcie : principaux gardés, repos un peu plus courts, secondaires en supersets ou retirés. Modifiable chaque jour.</p>'
      + '<div class="label-xs">Échauffement au démarrage</div>' + seg('warm', [['auto', 'S\'ouvre tout seul'], ['off', 'Seulement si je le demande']])
      + '<div style="height:8px;"></div>'
      + '<div class="label-xs">Douleurs ou problèmes de santé</div>'
      + K.program.painChips(d.pains, chip, (k) => 'K.prefs.togglePain(\'' + k + '\')', 'K.prefs.set(\'pains\',null)')
      + (d.pains.length ? '<div class="rationale-box" style="margin-top:0;">' + d.pains.map((k) => '<b>' + esc(K.program.PAINS[k].label) + '</b> : ' + esc(K.program.PAINS[k].tip)).join('<br>')
        + '<br><span class="note" style="margin:0;">Les exercices à risque sont remplacés. Ce n\'est pas un avis médical. Une douleur qui dure plus de 2 semaines, qui réveille la nuit ou qui augmente : médecin ou kiné.</span></div>' : '')
      + '<details class="pref-ex"' + (this._exOpen ? ' open' : '') + ' ontoggle="K.prefs._exOpen=this.open">'
      + '<summary><span><b>Exercices aimés ou à éviter</b><br><span class="note" style="margin:0;">' + d.like.length + ' aimé' + (d.like.length > 1 ? 's' : '') + ', ' + d.avoid.length + ' évité' + (d.avoid.length > 1 ? 's' : '') + '</span></span>' + K.icon('chevron-right') + '</summary>'
      + '<p class="note" style="margin:4px 0 6px;">Aimé = proposé en priorité. Éviter = jamais proposé (un équivalent le remplace).</p>'
      + '<div class="card" style="padding:4px 12px;margin-bottom:0;">' + (rows || '<p class="note">Pas encore de programme.</p>') + '</div></details>'
      + '<div id="prefCardio" style="margin:16px 0 14px;">' + K.persoUi.cardioHtml(p, d, 'K.prefs', (t) => '<div class="label-xs">' + t + '</div>') + '</div>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.prefs.save(true);K.persoUi.open()">Matériel et sport</button>'
      + '<div class="btn-row" style="margin-bottom:8px;"><button type="button" class="btn-secondary" onclick="K.prefs.save(true);K.food.openGoals()">Objectif nutrition</button>'
      + '<button type="button" class="btn-secondary" onclick="K.prefs.save(true);K.health.openImport()">Données Santé</button></div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.prefs.save()">Enregistrer</button>', { keepScroll: !first });
  },
  set(k, v) {
    if (k === 'minutes') this._draft.minutes = v || null;
    if (k === 'pains') this._draft.pains = [];
    if (k === 'split' || k === 'supersets' || k === 'rest' || k === 'tools' || k === 'warm' || k === 'reps') this._draft[k] = v;
    if (k === 'restM' || k === 'restS' || k === 'restA') this._draft[k] = v || null;
    K.ui.haptic();
    this.render();
  },
  /* v0.30.3 : cardio réglé ici. */
  setCardio(k, v) {
    if (['cardio', 'cardioAct', 'cardioMin'].includes(k)) this._draft[k] = v;
    K.ui.haptic();
    this.render();
  },
  toggleCardioDay(i) {
    const l = this._draft.cardioDays || [];
    this._draft.cardioDays = (l.includes(i) ? l.filter((x) => x !== i) : l.concat(i)).sort((a, b) => a - b);
    K.ui.haptic();
    this.render();
  },
  /* Ouvre les préférences sur le cardio (prérempli si besoin). */
  openCardio(fill) {
    this.open();
    if (fill) { Object.assign(this._draft, fill); this.render(); }
    setTimeout(() => { const el = document.getElementById('prefCardio'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 120);
  },
  toggleDay(i) {
    const l = this._draft.days;
    if (!l.includes(i) && l.length >= 6) { K.ui.toast('6 jours au maximum : garde au moins un jour de repos.'); return; }
    this._draft.days = (l.includes(i) ? l.filter((x) => x !== i) : l.concat(i)).sort((a, b) => a - b);
    // Type de programme impossible avec ce nombre de jours : retour à « Auto ».
    const n = this._draft.days.length || K.profiles.active().freq;
    const o = K.program.splitOptions(n).find((x) => x.id === this._draft.split);
    if (!o || !o.ok) this._draft.split = 'auto';
    K.ui.haptic();
    this.render();
  },
  togglePriority(m) {
    const l = this._draft.priority;
    if (!l.includes(m) && l.length >= 2) { K.ui.toast('2 muscles au maximum : retire-en un d\'abord.'); return; }
    this._draft.priority = l.includes(m) ? l.filter((x) => x !== m) : l.concat(m);
    K.ui.haptic();
    this.render();
  },
  togglePain(k) {
    const l = this._draft.pains;
    this._draft.pains = l.includes(k) ? l.filter((x) => x !== k) : l.concat(k);
    K.ui.haptic();
    this.render();
  },
  mark(id, kind) {
    const d = this._draft;
    const on = d[kind].includes(id);
    d.like = d.like.filter((x) => x !== id);
    d.avoid = d.avoid.filter((x) => x !== id);
    if (!on) d[kind].push(id);
    K.ui.haptic();
    this.render();
  },
  /* quiet = enregistre sans fermer ni régénérer (avant d'ouvrir une autre fenêtre). */
  save(quiet) {
    const p = K.profiles.active();
    const before = K.program.basis(p);
    p.prefs = K.program.normalizePrefs(Object.assign({}, this._draft, { done: true }));
    if (p.prefs.days.length) p.freq = p.prefs.days.length; // les jours choisis donnent le nombre de séances
    K.state.minutes = undefined;
    K.db.save();
    if (quiet) return;
    K.ui.closeSheet();
    if (p.program && K.program.basis(p) !== before && p.program.basis === before) {
      // Douleurs ou exercices évités changés : on met le programme à jour (confirmation si modifié à la main).
      K.tabs.programme.regenerate();
    } else K.app.render();
    K.ui.toast('Préférences enregistrées.');
  },
  skip() {
    const p = K.profiles.active();
    p.prefs = K.program.normalizePrefs(Object.assign({}, p.prefs, { done: true }));
    K.db.save();
    K.app.render();
    K.ui.toast('D\'accord. Tu les retrouves dans ton profil (rond en haut à droite).');
  },

  /* Depuis « Changer » dans le programme : ne plus proposer cet exercice (remplacé partout). */
  avoidEx(exId) {
    const p = K.profiles.active();
    const pr = K.program.prefs(p);
    pr.like = pr.like.filter((x) => x !== exId);
    if (!pr.avoid.includes(exId)) pr.avoid.push(exId);
    p.prefs = K.program.normalizePrefs(Object.assign(pr, { done: pr.done }));
    let n = 0;
    p.program.days.forEach((day) => day.exercises.forEach((it, i) => {
      if (it.exId !== exId) return;
      const alt = K.program.alternatives(p, day, i)[0];
      if (alt) { day.exercises[i] = Object.assign({ exId: alt.id, role: it.role }, K.program.scheme(p, it.role, alt)); n++; }
    }));
    p.program.basis = K.program.basis(p); // le programme tient déjà compte du changement
    p.program.customized = true;
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast(n ? 'Remplacé ' + (n > 1 ? n + ' fois' : '') + ' et ne sera plus proposé.' : 'Ne sera plus proposé (aucun équivalent avec ton matériel : retire-le si besoin).');
  },
  likeEx(exId) {
    const p = K.profiles.active();
    const pr = K.program.prefs(p);
    const on = pr.like.includes(exId);
    pr.like = on ? pr.like.filter((x) => x !== exId) : pr.like.concat(exId);
    pr.avoid = pr.avoid.filter((x) => x !== exId);
    const sync = p.program && p.program.basis === K.program.basis(p);
    p.prefs = K.program.normalizePrefs(pr);
    if (sync) p.program.basis = K.program.basis(p);
    K.db.save();
    K.ui.haptic();
    K.ui.toast(on ? 'Retiré des favoris.' : 'Noté : proposé en priorité.');
  }
};
