/* ============================================================================
   Kinetiks — ACCUEIL GUIDÉ (8 écrans courts) + MODE DÉMO
   1 Prénom · 2 Objectif et niveau · 3 Corps · 4 Poids visé · 5 Onglets utiles
   (Nutrition, Club) · 6 Matériel, jours et temps · 7 Douleurs et appli Santé
   · 8 Ton appli (les onglets en une ligne chacun). v0.30.3 : régime, aliments
   évités et repas par jour passent dans « Complète ton profil ».
   Les réponses restent en mémoire si on revient en arrière.
   ============================================================================ */
window.K = window.K || {};

K.ob = {
  STEPS: 8,
  DEFAULTS: { name: '', sex: 'M', age: '28', height: '178', weight: '80', bf: '', level: 'intermediaire', freq: '4', style: 'hypertrophie', equip: 'salle_complete',
    goal: 'auto', targetWeight: '', diet: 'omni', avoid: [], meals: 4, minutes: null, pains: [], health: false, days: [0, 1, 3, 4], nutri: true, club: true },
  STYLE_ICON: { hypertrophie: 'biceps-flexed', powerbuilding: 'dumbbell', force: 'weight', heavyduty: 'flame', perte_gras: 'zap', calisthenie: 'person-standing', athletique: 'footprints', longevite: 'leaf' },
  EQUIP_ICON: { salle_complete: 'building-2', halteres_banc: 'house', poids_corps: 'trees' },
  step: 1,
  v: null,
  canCancel: false,
  errors: [],

  el(id) { return document.getElementById(id); },

  /* v0.17.0 : nouveau téléphone → connexion au compte (celui du Club) → restauration de la sauvegarde en ligne. */
  cloudForm(err) {
    this.el('obWizard').innerHTML = '<h2 class="section-title" style="margin:4px 0 4px;">Récupérer mes données</h2>'
      + '<p class="section-sub" style="text-transform:none;">Connecte-toi avec le compte créé dans l\'onglet Club. Ta dernière sauvegarde en ligne revient sur ce téléphone (sans les photos ni les données Santé, restées sur l\'ancien).</p>'
      + (err ? '<div class="error-box">' + K.ui.esc(err) + '</div>' : '')
      + '<div class="form-row"><label class="label-xs" for="obEmail">Email</label><input id="obEmail" type="email" autocomplete="email" autocapitalize="off" spellcheck="false"></div>'
      + '<div class="form-row"><label class="label-xs" for="obPass">Mot de passe</label><input id="obPass" type="password" autocomplete="current-password"></div>'
      + '<button type="button" class="btn-primary" style="width:100%;" id="obCloudGo" onclick="K.ob.cloudRestore()">Récupérer mes données</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:8px;" onclick="K.ob.cloudReset()">Mot de passe oublié</button>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;" onclick="K.ob.render()">' + K.icon('chevron-left') + 'Retour</button>';
  },
  async cloudRestore() {
    const email = (this.el('obEmail').value || '').trim(), pass = this.el('obPass').value || '';
    if (!email || !pass) { K.ui.toast('Email et mot de passe, s\'il te plaît.'); return; }
    const btn = this.el('obCloudGo');
    if (btn) { btn.disabled = true; btn.textContent = 'Connexion…'; }
    try {
      await K.cloud.signIn(email, pass);
      const b = await K.cloud.backupLoad();
      if (!b) { this.cloudForm('Connecté, mais ce compte n\'a pas encore de sauvegarde en ligne. Crée ton profil, puis sauvegarde depuis l\'ancien téléphone.'); return; }
      const n = K.backup.importText(b.json);
      if (!n) { this.cloudForm(); return; }
      K.club.saveSettings({ used: true, linkedProfileId: K.db.data.activeProfileId });
      K.club.boot();
      window.closeOnboarding(true);
      K.app.render();
      K.ui.toast(n + ' profil(s) récupéré(s)' + (b.at ? ' (sauvegarde du ' + new Date(b.at).toLocaleDateString('fr-FR') + ')' : '') + '.', 4000);
    } catch (e) { this.cloudForm(e.message); }
  },
  async cloudReset() {
    const email = (this.el('obEmail').value || '').trim();
    if (!email) { K.ui.toast('Tape d\'abord ton email.'); return; }
    try { await K.cloud.resetPassword(email); K.ui.toast('Email envoyé pour changer le mot de passe.', 4000); } catch (e) { K.ui.toast(e.message, 4000); }
  },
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
  /* Mes jours : le nombre de jours choisis donne le nombre de séances (2 à 6). */
  toggleDay(i) {
    this.collect();
    const l = this.v.days;
    if (!l.includes(i) && l.length >= 6) { K.ui.toast('6 jours au maximum : garde au moins un jour de repos.'); return; }
    this.v.days = (l.includes(i) ? l.filter((x) => x !== i) : l.concat(i)).sort((a, b) => a - b);
    if (this.v.days.length >= 2) this.v.freq = String(this.v.days.length);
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
    if (this.step === 6 && v.days.length < 2) errs.push({ field: 'days', msg: 'Choisis au moins 2 jours d\'entraînement.' });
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
        title = 'Ce qui t\'intéresse';
        sub = 'Un onglet qui ne te sert pas est masqué. Rien n\'est effacé : tout se réactive dans ton profil.';
        body = '<div class="label-xs">Suivre ce que je mange</div><div class="chip-row">' + chip(v.nutri, 'Oui', 'K.ob.set(\'nutri\',true)') + chip(!v.nutri, 'Non, pas besoin', 'K.ob.set(\'nutri\',false)') + '</div>'
          + '<p class="note" style="margin:4px 0 0;">' + (v.nutri ? 'Onglet Nutrition : repas, calories, protéines, eau.' : 'Onglet Nutrition masqué. Ton programme et ta pesée ne changent pas.') + '</p>'
          + '<div class="label-xs" style="margin-top:14px;">M\'entraîner avec des amis</div><div class="chip-row">' + chip(v.club, 'Oui', 'K.ob.set(\'club\',true)') + chip(!v.club, 'Non, pas besoin', 'K.ob.set(\'club\',false)') + '</div>'
          + '<p class="note" style="margin:4px 0 0;">' + (v.club ? 'Onglet Club : fil, classement, séances ensemble.' : 'Onglet Club masqué.') + '</p>';
        break;
      case 6:
        title = 'Matériel et temps';
        body = Object.keys(K.OPTIONS.equip).map((k) => {
          const [t, s] = K.OPTIONS.equip[k].split(' (');
          return opt(v.equip === k, this.EQUIP_ICON[k], t, s ? s.replace(/\)$/, '') : '', 'K.ob.set(\'equip\',\'' + k + '\')');
        }).join('')
          + '<div class="label-xs" style="margin-top:12px;">Mes jours d\'entraînement</div><div class="chip-row day-row">' + K.program.WEEKDAYS.map((w, i) => chip(v.days.includes(i), w.charAt(0) + w.slice(1).toLowerCase(), 'K.ob.toggleDay(' + i + ')')).join('') + '</div>'
          + '<p class="note" style="margin:0;">' + (v.days.length >= 2 ? v.days.length + ' séances par semaine. Modifiable ensuite dans Mes préférences.' : 'Choisis au moins 2 jours.') + '</p>'
          + '<div class="label-xs" style="margin-top:10px;">Temps par séance</div><div class="chip-row">' + [null].concat(K.program.MINUTES).map((m) => chip(v.minutes === m, m ? m + ' min' : 'Pas de limite', 'K.ob.set(\'minutes\',' + (m || null) + ')')).join('') + '</div>'
          + '<p class="note">Si une séance dépasse ton temps, elle est compressée : exercices principaux gardés, les autres enchaînés en supersets.</p>';
        break;
      case 7:
        title = 'Douleurs ou problèmes de santé ?';
        sub = 'Scoliose, hernie, tension… Les exercices à risque seront remplacés par des équivalents plus doux.';
        body = K.program.painChips(v.pains, chip, (k) => 'K.ob.toggle(\'pains\',\'' + k + '\')', 'K.ob.set(\'pains\',[])')
          + (v.pains.length ? '<p class="note">Précaution, pas un diagnostic : une douleur qui dure plus de 2 semaines ou qui augmente se montre à un médecin ou un kiné.</p>' : '')
          + '<label class="ob-check"><input type="checkbox" id="ob_health"' + (v.health ? ' checked' : '') + ' onchange="K.ob.v.health=this.checked"> <span><b>Importer mes données Santé (iPhone)</b><br><span class="note" style="margin:0;">Poids, pas, sommeil, cœur : repères plus justes et « forme du jour ». Restent sur le téléphone.</span></span></label>';
        break;
      case 8: {
        title = 'Ton appli';
        sub = 'Tes onglets, en bas de l\'écran.';
        const row = (ico, t, s) => '<div class="ob-tab"><span class="ob-icon">' + K.icon(ico) + '</span><span><b>' + t + '</b><br><span class="note" style="margin:0;">' + s + '</span></span></div>';
        body = row('sun', 'Aujourd\'hui', 'Ta séance du jour, ta semaine et tes chiffres.')
          + row('dumbbell', 'Entraînement', 'Ton programme, tes séances perso et le cardio.')
          + (v.nutri ? row('utensils', 'Nutrition', 'Tes repas, calories et protéines.') : '')
          + row('chart-line', 'Progrès', 'Poids, records, mensurations et médailles.')
          + (v.club ? row('users', 'Club', 'Tes amis, le classement et les séances ensemble.') : '')
          + row('user', 'Le rond en haut à droite', 'Ton profil et tous les réglages.')
          + '<p class="note">Une petite astuce s\'affichera la première fois que tu ouvres chaque écran.</p>';
        break;
      }
    }
    const pct = Math.round(this.step / this.STEPS * 100);
    this.el('obWizard').innerHTML = '<div class="ob-progress"><span style="width:' + pct + '%"></span></div>'
      + '<div class="label-xs" style="margin-top:8px;">Étape ' + this.step + ' / ' + this.STEPS + '</div>'
      + '<div class="ob-step' + (moved ? ' ob-enter' : '') + '"><h2 class="section-title" style="margin:4px 0 4px;">' + title + '</h2>'
      + (sub ? '<p class="section-sub" style="text-transform:none;">' + sub + '</p>' : '')
      + (this.errors.length ? '<div class="error-box">' + this.errors.map((e) => esc(e.msg)).join('<br>') + '</div>' : '')
      + body + '</div>'
      + '<div class="btn-row ob-nav">' + (this.step > 1 ? '<button type="button" class="btn-secondary" onclick="K.ob.back()">' + K.icon('chevron-left') + 'Retour</button>' : '')
      + '<button type="button" class="btn-primary" onclick="K.ob.next()">' + (this.step === this.STEPS ? 'C\'est parti' : 'Continuer') + '</button></div>'
      + (this.step === 1 ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:14px;" onclick="startQuickDemo()">Essayer avec un profil démo</button>'
        + '<div style="text-align:center;margin-top:8px;"><label class="btn-ghost" style="display:inline-block;cursor:pointer;">Importer une sauvegarde JSON'
        + '<input type="file" accept=".json,application/json" style="display:none;" onchange="importBackupJSON(event)"></label></div>'
        + (K.cloud && K.cloud.configured() && K.cloud.online() ? '<div style="text-align:center;"><button type="button" class="btn-ghost" onclick="K.ob.cloudForm()">J\'ai déjà un compte : récupérer ma sauvegarde en ligne</button></div>' : '') : '')
      + (this.canCancel ? '<div style="text-align:center;margin-top:12px;"><button type="button" class="btn-ghost" onclick="closeOnboarding()">Annuler</button></div>' : '');
    if (moved) this.el('onboarding').scrollTop = 0;
    if (this.step === 1 && !moved) { const n = this.el('ob_name'); if (n && !v.name) setTimeout(() => n.focus(), 50); }
  },

  finish() {
    const v = this.v;
    const res = K.profiles.validate(v);
    if (!res.ok) { this.errors = res.errors; this.step = res.errors.some((e) => e.field === 'name') ? 1 : 3; this.render(true); return; }
    const p = K.profiles.create(res.values);
    p.show = { nutrition: v.nutri !== false, club: v.club !== false };
    p.setup = K.setup.normalize({ askDiet: v.nutri !== false }); // v0.30.3 : régime, aliments évités, repas → « Complète ton profil »
    p.nutri = K.nutrition.normalize({ set: true, goal: v.goal, targetWeight: v.targetWeight, diet: v.diet, avoid: v.avoid, meals: v.meals });
    // v0.15.2 : cardio de fin de séance proposé d'office pour la perte de gras et la longévité (modifiable dans le profil).
    p.prefs = K.program.normalizePrefs({ minutes: v.minutes, pains: v.pains, days: v.days, done: true, cardio: v.style === 'perte_gras' || v.style === 'longevite' ? 'fin' : 'non' });
    p.program = K.program.generate(p);
    K.db.save();
    window.closeOnboarding(true);
    K.state.tab = 'today';
    K.state.selectedDay = null;
    K.state.minutes = undefined;
    K.app.render();
    setTimeout(() => K.progShare.check(), 400);
    setTimeout(() => K.club.checkInvite(), 900);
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
