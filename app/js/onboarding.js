/* ============================================================================
   Kinetiks — ACCUEIL GUIDÉ (7 écrans courts) + MODE DÉMO
   1 Prénom · 2 Objectif et niveau · 3 Corps · 4 Poids visé · 5 Alimentation
   · 6 Matériel, jours et temps · 7 Douleurs et appli Santé.
   Les réponses restent en mémoire si on revient en arrière.
   ============================================================================ */
window.K = window.K || {};

K.ob = {
  STEPS: 7,
  DEFAULTS: { name: '', sex: 'M', age: '28', height: '178', weight: '80', bf: '', level: 'intermediaire', freq: '4', style: 'hypertrophie', equip: 'salle_complete',
    goal: 'auto', targetWeight: '', diet: 'omni', avoid: [], meals: 4, minutes: null, pains: [], health: false },
  STYLE_ICON: { hypertrophie: 'biceps-flexed', powerbuilding: 'dumbbell', force: 'weight', heavyduty: 'flame', perte_gras: 'zap', calisthenie: 'person-standing', athletique: 'footprints', longevite: 'leaf' },
  EQUIP_ICON: { salle_complete: 'building-2', halteres_banc: 'house', poids_corps: 'trees' },
  step: 1,
  v: null,
  canCancel: false,
  errors: [],

  el(id) { return document.getElementById(id); },
  /* Lit les champs visibles de l'écran en cours. */
  collect() {
    ['name', 'age', 'height', 'weight', 'bf', 'targetWeight'].forEach((k) => { const e = this.el('ob_' + k); if (e) this.v[k] = e.value; });
  },
  set(k, val) {
    this.collect();
    this.v[k] = val;
    K.ui.haptic();
    this.render();
  },
  toggle(k, val) {
    this.collect();
    const l = this.v[k];
    this.v[k] = l.includes(val) ? l.filter((x) => x !== val) : l.concat(val);
    if (k === 'pains' && val === '') this.v.pains = [];
    K.ui.haptic();
    this.render();
  },
  /* Erreurs de l'écran en cours (null si tout va bien). */
  check() {
    const v = this.v;
    const res = K.profiles.validate(v);
    const fields = { 1: ['name'], 3: ['age', 'height', 'weight', 'bf'] }[this.step] || [];
    const errs = res.errors.filter((e) => fields.includes(e.field));
    if (this.step === 4 && String(v.targetWeight).trim() !== '') {
      const n = K.profiles._num(v.targetWeight);
      if (!isFinite(n) || n < 35 || n > 250) errs.push({ field: 'targetWeight', msg: 'Poids visé : entre 35 et 250 kg, ou laisse vide.' });
    }
    return errs;
  },
  next() {
    this.collect();
    this.errors = this.check();
    if (this.errors.length) { this.render(); return; }
    if (this.step === this.STEPS) { this.finish(); return; }
    this.step++;
    K.ui.haptic();
    this.render(true);
  },
  back() {
    this.collect();
    this.errors = [];
    if (this.step > 1) this.step--;
    this.render(true);
  },

  render(moved) {
    const v = this.v;
    const esc = K.ui.esc;
    const N = K.nutrition;
    const chip = (on, label, js) => '<button type="button" class="chip' + (on ? ' active' : '') + '" onclick="' + js + '">' + label + '</button>';
    const opt = (on, icon, title, sub, js) => '<button type="button" class="ob-option' + (on ? ' active' : '') + '" onclick="' + js + '">' + (icon ? '<span class="ob-icon">' + K.icon(icon) + '</span>' : '') + '<span><b>' + esc(title) + '</b>' + (sub ? '<br><span class="note" style="margin:0;">' + esc(sub) + '</span>' : '') + '</span></button>';
    const field = (k, label, mode, ph) => '<div><label class="label-xs" for="ob_' + k + '">' + label + '</label><input id="ob_' + k + '" type="text" inputmode="' + mode + '" autocomplete="off" value="' + esc(v[k]) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (this.errors.some((e) => e.field === k) ? ' class="field-error"' : '') + '></div>';
    let title = '', sub = '', body = '';
    switch (this.step) {
      case 1:
        title = 'Comment tu t\'appelles ?';
        sub = 'Ton coach de musculation : programme, séances, repas et suivi. Tes données restent sur ce téléphone.';
        body = '<div class="form-row"><input id="ob_name" type="text" maxlength="30" autocomplete="off" placeholder="Prénom ou pseudo" value="' + esc(v.name) + '"' + (this.errors.length ? ' class="field-error"' : '') + ' onkeydown="if(event.key===\'Enter\')K.ob.next()"></div>'
          + '<p class="note">7 petites questions, 1 minute. Tout reste modifiable ensuite.</p>';
        break;
      case 2:
        title = 'Ton objectif';
        body = Object.keys(K.OPTIONS.style).map((k) => {
          const [t, s] = K.OPTIONS.style[k].split(' (');
          return opt(v.style === k, this.STYLE_ICON[k], t, s ? s.replace(/\)$/, '') : '', 'K.ob.set(\'style\',\'' + k + '\')');
        }).join('')
          + '<div class="label-xs" style="margin-top:12px;">Ton niveau</div><div class="chip-row">'
          + Object.keys(K.OPTIONS.level).map((k) => chip(v.level === k, esc(K.OPTIONS.level[k]), 'K.ob.set(\'level\',\'' + k + '\')')).join('') + '</div>';
        break;
      case 3:
        title = 'Ton corps';
        sub = 'Pour calculer tes besoins (calories, protéines) et suivre tes progrès.';
        body = '<div class="chip-row">' + chip(v.sex === 'M', 'Homme', 'K.ob.set(\'sex\',\'M\')') + chip(v.sex === 'F', 'Femme', 'K.ob.set(\'sex\',\'F\')') + '</div>'
          + '<div class="grid-2 form-row">' + field('age', 'Âge', 'numeric') + field('height', 'Taille (cm)', 'numeric') + '</div>'
          + '<div class="grid-2 form-row">' + field('weight', 'Poids (kg)', 'decimal') + field('bf', '% de gras (si connu)', 'decimal', 'facultatif') + '</div>'
          + '<p class="note">Pas de % de gras ? Laisse vide : tu pourras l\'estimer plus tard avec un mètre ruban (Stats).</p>';
        break;
      case 4: {
        title = 'Où veux-tu aller ?';
        const auto = { hypertrophie: 'prise', powerbuilding: 'prise', heavyduty: 'prise', force: 'maintien', perte_gras: 'perte', calisthenie: 'recompo', athletique: 'maintien', longevite: 'maintien' }[v.style] || 'maintien';
        body = opt(v.goal === 'auto', 'sparkles', 'Selon mon objectif sportif', N.GOALS[auto].label, 'K.ob.set(\'goal\',\'auto\')')
          + Object.keys(N.GOALS).map((k) => opt(v.goal === k, { perte: 'trending-down', recompo: 'refresh-cw', maintien: 'scale', prise: 'trending-up' }[k], N.GOALS[k].label, '', 'K.ob.set(\'goal\',\'' + k + '\')')).join('')
          + '<div class="form-row" style="margin-top:10px;">' + field('targetWeight', 'Poids visé (kg, facultatif)', 'decimal', 'ex. 75') + '</div>'
          + '<p class="note">Rythme conseillé : perte ~0,5 kg/semaine, prise ~0,25 kg/semaine. Plus vite, on perd du muscle ou on prend surtout du gras.</p>';
        break;
      }
      case 5:
        title = 'Ce que tu manges';
        sub = 'Pour une journée type et des conseils qui te ressemblent.';
        body = '<div class="label-xs">Régime</div><div class="chip-row">' + Object.keys(N.DIETS).map((k) => chip(v.diet === k, esc(N.DIETS[k].split(' (')[0]), 'K.ob.set(\'diet\',\'' + k + '\')')).join('') + '</div>'
          + '<div class="label-xs" style="margin-top:10px;">J\'évite (allergie, intolérance, goût)</div><div class="chip-row">' + Object.keys(N.AVOID).map((k) => chip(v.avoid.includes(k), esc(N.AVOID[k]), 'K.ob.toggle(\'avoid\',\'' + k + '\')')).join('') + '</div>'
          + '<div class="label-xs" style="margin-top:10px;">Repas par jour</div><div class="chip-row">' + [3, 4, 5].map((n) => chip(v.meals === n, n + ' repas', 'K.ob.set(\'meals\',' + n + ')')).join('') + '</div>';
        break;
      case 6:
        title = 'Matériel et temps';
        body = Object.keys(K.OPTIONS.equip).map((k) => {
          const [t, s] = K.OPTIONS.equip[k].split(' (');
          return opt(v.equip === k, this.EQUIP_ICON[k], t, s ? s.replace(/\)$/, '') : '', 'K.ob.set(\'equip\',\'' + k + '\')');
        }).join('')
          + '<div class="label-xs" style="margin-top:12px;">Séances par semaine</div><div class="chip-row">' + [2, 3, 4, 5, 6].map((n) => chip(String(v.freq) === String(n), n + ' jours', 'K.ob.set(\'freq\',\'' + n + '\')')).join('') + '</div>'
          + '<div class="label-xs" style="margin-top:10px;">Temps par séance</div><div class="chip-row">' + [null].concat(K.program.MINUTES).map((m) => chip(v.minutes === m, m ? m + ' min' : 'Pas de limite', 'K.ob.set(\'minutes\',' + (m || null) + ')')).join('') + '</div>'
          + '<p class="note">Si une séance dépasse ton temps, elle est compressée : exercices principaux gardés, les autres enchaînés en supersets.</p>';
        break;
      case 7:
        title = 'Des douleurs ?';
        sub = 'Les exercices à risque pour ces zones seront remplacés par des équivalents plus doux.';
        body = '<div class="chip-row">' + chip(!v.pains.length, 'Aucune', 'K.ob.set(\'pains\',[])') + Object.keys(K.program.PAINS).map((k) => chip(v.pains.includes(k), esc(K.program.PAINS[k].label), 'K.ob.toggle(\'pains\',\'' + k + '\')')).join('') + '</div>'
          + (v.pains.length ? '<p class="note">Précaution, pas un diagnostic : une douleur qui dure plus de 2 semaines ou qui augmente se montre à un médecin ou un kiné.</p>' : '')
          + '<label class="ob-check"><input type="checkbox" id="ob_health"' + (v.health ? ' checked' : '') + ' onchange="K.ob.v.health=this.checked"> <span><b>Importer mes données Santé (iPhone)</b><br><span class="note" style="margin:0;">Poids, pas, sommeil, cœur : repères plus justes et « forme du jour ». Restent sur le téléphone.</span></span></label>';
        break;
    }
    const pct = Math.round(this.step / this.STEPS * 100);
    this.el('obWizard').innerHTML = '<div class="ob-progress"><span style="width:' + pct + '%"></span></div>'
      + '<div class="label-xs" style="margin-top:8px;">Étape ' + this.step + ' / ' + this.STEPS + '</div>'
      + '<div class="ob-step' + (moved ? ' ob-enter' : '') + '"><h2 class="section-title" style="margin:4px 0 4px;">' + title + '</h2>'
      + (sub ? '<p class="section-sub" style="text-transform:none;">' + sub + '</p>' : '')
      + (this.errors.length ? '<div class="error-box">' + this.errors.map((e) => esc(e.msg)).join('<br>') + '</div>' : '')
      + body + '</div>'
      + '<div class="btn-row ob-nav">' + (this.step > 1 ? '<button type="button" class="btn-secondary" onclick="K.ob.back()">← Retour</button>' : '')
      + '<button type="button" class="btn-primary" onclick="K.ob.next()">' + (this.step === this.STEPS ? 'Créer mon profil ✓' : 'Continuer →') + '</button></div>'
      + (this.step === 1 ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:14px;" onclick="startQuickDemo()">Essayer avec un profil démo</button>'
        + '<div style="text-align:center;margin-top:8px;"><label class="btn-ghost" style="display:inline-block;cursor:pointer;">Importer une sauvegarde JSON'
        + '<input type="file" accept=".json,application/json" style="display:none;" onchange="importBackupJSON(event)"></label></div>' : '')
      + (this.canCancel ? '<div style="text-align:center;margin-top:12px;"><button type="button" class="btn-ghost" onclick="closeOnboarding()">Annuler</button></div>' : '');
    if (moved) this.el('onboarding').scrollTop = 0;
    if (this.step === 1 && !moved) { const n = this.el('ob_name'); if (n && !v.name) setTimeout(() => n.focus(), 50); }
  },

  finish() {
    const v = this.v;
    const res = K.profiles.validate(v);
    if (!res.ok) { this.errors = res.errors; this.step = res.errors.some((e) => e.field === 'name') ? 1 : 3; this.render(true); return; }
    const p = K.profiles.create(res.values);
    p.nutri = K.nutrition.normalize({ set: true, goal: v.goal, targetWeight: v.targetWeight, diet: v.diet, avoid: v.avoid, meals: v.meals });
    p.prefs = K.program.normalizePrefs({ minutes: v.minutes, pains: v.pains, done: true });
    p.program = K.program.generate(p);
    K.db.save();
    window.closeOnboarding(true);
    K.state.tab = 'today';
    K.state.selectedDay = null;
    K.state.minutes = undefined;
    K.app.render();
    setTimeout(() => K.progShare.check(), 400);
    window.scrollTo(0, 0);
    K.ui.toast('Profil créé. Bienvenue ' + p.name + ' !');
    if (v.health) K.health.openImport();
  }
};

/* canCancel : vrai quand on ajoute un profil alors qu'il en existe déjà un. */
window.openOnboarding = (canCancel) => {
  K.ob.v = JSON.parse(JSON.stringify(K.ob.DEFAULTS));
  K.ob.step = 1;
  K.ob.errors = [];
  K.ob.canCancel = !!canCancel;
  document.getElementById('onboarding').classList.add('open');
  K.ob.render(true);
};

window.closeOnboarding = (force) => {
  if (!force && !K.profiles.active()) return; // impossible de fermer sans aucun profil
  document.getElementById('onboarding').classList.remove('open');
};

/* Mode démo : un profil d'exemple avec 8 semaines de pesées. */
window.startQuickDemo = () => {
  const existing = K.profiles.list().find((p) => p.isDemo);
  if (existing) {
    K.profiles.setActive(existing.id);
  } else {
    const log = [];
    const start = new Date();
    for (let w = 8; w >= 0; w--) {
      const d = new Date(start.getTime() - w * 7 * 86400000);
      const pad = (n) => String(n).padStart(2, '0');
      // perte douce et réaliste : ~0,3 kg/semaine avec de petites variations
      const kg = 82.4 - (8 - w) * 0.3 + (w % 3 === 0 ? 0.2 : -0.1);
      log.push({ date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), kg: Math.round(kg * 10) / 10 });
    }
    K.profiles.create({
      name: 'Démo', sex: 'M', age: 28, height: 178, weight: log[log.length - 1].kg, bf: 18,
      level: 'intermediaire', freq: 4, style: 'powerbuilding', equip: 'salle_complete'
    }, { isDemo: true, weightLog: log });
    const demo = K.profiles.active();
    demo.prefs = K.program.normalizePrefs({ done: true });
    demo.program = K.program.generate(demo);
    K.sessions.demoHistory(demo, 6);
  }
  window.closeOnboarding(true);
  K.state.tab = 'today';
  K.state.selectedDay = null;
  K.app.render();
  K.ui.toast('Mode démo : profil d\'exemple chargé.');
};
