/* ============================================================================
   Kinetiks — MES PRÉFÉRENCES D'ENTRAÎNEMENT (fenêtre « Compléter mon profil »)
   Temps disponible, douleurs (exercices à risque remplacés), exercices aimés
   ou évités. Données : p.prefs (voir K.program.normalizePrefs).
   ============================================================================ */
window.K = window.K || {};

K.prefs = {
  _draft: null,

  open() {
    const p = K.profiles.active();
    this._draft = K.program.prefs(p);
    this.render();
  },
  render() {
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
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes préférences</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + '<div class="label-xs">Temps habituel par séance</div><div class="chip-row">'
      + [null].concat(K.program.MINUTES).map((m) => chip(d.minutes === m, m ? m + ' min' : 'Pas de limite', 'K.prefs.set(\'minutes\',' + (m || 0) + ')')).join('') + '</div>'
      + '<p class="note" style="margin:0 0 12px;">Si une séance dure plus longtemps, elle est compressée : principaux gardés, secondaires en supersets. Modifiable chaque jour.</p>'
      + '<div class="label-xs">Douleurs ou zones fragiles</div><div class="chip-row">'
      + chip(!d.pains.length, 'Aucune', 'K.prefs.set(\'pains\',null)')
      + Object.keys(K.program.PAINS).map((k) => chip(d.pains.includes(k), K.program.PAINS[k].label, 'K.prefs.togglePain(\'' + k + '\')')).join('') + '</div>'
      + (d.pains.length ? '<div class="rationale-box" style="margin-top:0;">' + d.pains.map((k) => '<b>' + esc(K.program.PAINS[k].label) + '</b> : ' + esc(K.program.PAINS[k].tip)).join('<br>')
        + '<br><span class="note" style="margin:0;">Les exercices à risque pour ces zones sont remplacés. Une douleur qui dure plus de 2 semaines, qui réveille la nuit ou qui augmente : médecin ou kiné.</span></div>' : '')
      + '<div class="label-xs" style="margin-top:10px;">Exercices aimés ou à éviter</div>'
      + '<div class="card" style="padding:4px 12px;">' + (rows || '<p class="note">Pas encore de programme.</p>') + '</div>'
      + '<p class="note" style="margin-top:0;">Aimé = proposé en priorité. Éviter = jamais proposé (un équivalent le remplace).</p>'
      + '<div class="btn-row" style="margin-bottom:8px;"><button type="button" class="btn-secondary" onclick="K.prefs.save(true);K.food.openGoals()">Objectif nutrition</button>'
      + '<button type="button" class="btn-secondary" onclick="K.prefs.save(true);K.health.openImport()">Données Santé</button></div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.prefs.save()">Enregistrer</button>');
  },
  set(k, v) {
    if (k === 'minutes') this._draft.minutes = v || null;
    if (k === 'pains') this._draft.pains = [];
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
    K.ui.toast('D\'accord. Tu les retrouves dans Exos & Profil.');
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
