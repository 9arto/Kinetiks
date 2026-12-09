/* ============================================================================
   Kinetiks — ONGLET EXOS & PROFIL
   Étape 2 : modifier son profil, clé IA, sauvegarde, gestion des profils.
   Bibliothèque d'exercices : js/library.js.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.profil = {
  /* v0.17.0 : état de la sauvegarde en ligne (compte du Club). */
  cloudLine() {
    if (!K.club || !K.cloud || !K.cloud.configured()) return '';
    const b = K.club.backupState();
    const esc = K.ui.esc;
    const undo = K.backup.snapshotInfo();
    const undoBtn = undo ? '<button type="button" class="link-btn" style="min-height:44px;" onclick="K.tabs.profil.undoRestore()">Revenir aux données d\'avant la restauration (' + esc(K.club.ago(Date.parse(undo.at))) + ')</button>' : '';
    if (b.state === 'off') return '<p class="note" style="margin:0 0 10px;">Sauvegarde en ligne automatique : crée un compte gratuit dans l\'onglet Club (pas besoin de rejoindre un club). Tes données reviennent alors sur un nouveau téléphone.</p>'
      + (K.shown(K.profiles.active(), 'club') ? '' : '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:10px;" onclick="switchTab(\'club\')">' + K.icon('save') + 'Créer mon compte de sauvegarde</button>') + undoBtn;
    const txt = { ok: 'Sauvegarde en ligne ' + (b.last ? K.club.ago(b.last) : ''), old: b.last ? 'Dernière sauvegarde en ligne ' + K.club.ago(b.last) : 'Pas encore de sauvegarde en ligne', error: 'La dernière sauvegarde en ligne a échoué', paused: 'Sauvegarde en ligne automatique coupée (réglages du Club)' }[b.state];
    return '<div class="cloud-line' + (b.state === 'ok' ? '' : ' warn') + '">' + K.icon(b.state === 'ok' ? 'circle-check' : 'triangle-alert') + '<span>' + esc(txt) + '.'
      + (b.state === 'error' ? '<br><span class="note" style="margin:0;">' + esc(b.err) + '</span>' : '') + '</span></div>'
      + (b.state === 'ok' ? '' : '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:10px;" onclick="K.tabs.club.backup()">Sauvegarder en ligne maintenant</button>') + undoBtn;
  },
  undoRestore() {
    if (!window.confirm('Remettre les données telles qu\'elles étaient juste avant la restauration ? Ce qui a été noté depuis sera perdu.')) return;
    if (K.backup.undoRestore()) { K.ui.toast('Données d\'avant la restauration remises.'); K.app.render(); }
  },
  render(p) {
    const esc = K.ui.esc;
    const o = K.ui.options;
    // Libellés courts dans les listes (sinon coupés sur iPhone) ; le détail s'affiche dessous.
    const short = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v.split(' (')[0]]));
    const hint = (id, obj, v) => '<div class="note select-hint" id="' + id + '_hint">' + esc(this.detail(obj[v])) + '</div>';
    const sel = (id, key, v) => '<select id="' + id + '" onchange="K.tabs.profil.showHint(\'' + id + '\',\'' + key + '\')">' + o(short(K.OPTIONS[key]), v) + '</select>' + hint(id, K.OPTIONS[key], v);
    const field = (label, html) => '<div><label class="label-xs">' + label + '</label>' + html + '</div>';
    const keyState = p.geminiKey
      ? '<span class="quota-badge">clé enregistrée</span>'
      : '<span class="tag">aucune clé</span>';

    return ''
      + '<p class="section-sub">Tes préférences d\'entraînement, tes infos et tes sauvegardes.</p>'
      + this.prefsCard(p)
      + this.tabsCard(p)

      + '<div class="card">'
      +   '<div class="card-header"><div class="label-xs" style="margin:0;">Mon profil</div>' + (p.isDemo ? '<span class="tag tag-green">Démo</span>' : '') + '</div>'
      +   '<div id="pfErrors" class="error-box" style="display:none;"></div>'
      +   '<div class="form-row">' + field('Prénom ou pseudo', '<input id="pf_name" type="text" maxlength="30" autocomplete="off" value="' + esc(p.name) + '">') + '</div>'
      +   '<div class="grid-2 form-row">'
      +     field('Sexe', '<select id="pf_sex">' + o(K.OPTIONS.sex, p.sex) + '</select>')
      +     field('Âge', '<input id="pf_age" type="number" inputmode="numeric" value="' + p.age + '">')
      +   '</div>'
      +   '<div class="grid-3 form-row">'
      +     field('Taille (cm)', '<input id="pf_height" type="number" inputmode="numeric" value="' + p.height + '">')
      +     field('Poids (kg)', '<input id="pf_weight" type="text" inputmode="decimal" autocomplete="off" value="' + K.ui.fmtNum(p.weight) + '">')
      +     field('% Gras', '<input id="pf_bf" type="text" inputmode="decimal" autocomplete="off" placeholder="opt." value="' + (p.bf == null ? '' : K.ui.fmtNum(p.bf)) + '">')
      +   '</div>'
      +   '<div class="grid-2 form-row">'
      +     field('Niveau', sel('pf_level', 'level', p.level))
      +     field('Séances / semaine', '<select id="pf_freq">' + o(K.OPTIONS.freq, p.freq) + '</select>')
      +   '</div>'
      +   '<div class="form-row">' + field('Objectif & style', sel('pf_style', 'style', p.style)) + '</div>'
      +   '<div class="form-row">' + field('Équipement', sel('pf_equip', 'equip', p.equip)) + '</div>'
      +   '<button type="button" class="btn-primary" style="width:100%;" onclick="K.tabs.profil.save()">Enregistrer</button>'
      +   '<p class="note">Changer le poids ici ajoute une pesée datée d\'aujourd\'hui.</p>'
      + '</div>'

      + '<div class="card">'
      +   '<div class="label-xs">Apparence</div>'
      +   '<div class="segmented seg-3" id="pf_theme">' + ['auto', 'dark', 'light'].map((m) => '<button type="button" class="' + (K.theme.get() === m ? 'active' : '') + '" onclick="K.tabs.profil.setTheme(\'' + m + '\')">' + K.theme.LABELS[m] + '</button>').join('') + '</div>'
      +   '<p class="note">Auto suit le réglage du téléphone (clair le jour, sombre le soir si l\'iPhone est réglé ainsi).</p>'
      +   '<div class="label-xs" style="margin-top:12px;">Chiffres du jour (Aujourd\'hui)</div>'
      +   '<div class="segmented" id="pf_rings">' + [['detail', 'Détaillée'], ['classic', 'Classique']].map(([m, l]) => '<button type="button" class="' + (K.tabs.today.ringView(p) === m ? 'active' : '') + '" onclick="K.tabs.profil.setRings(\'' + m + '\')">' + l + '</button>').join('') + '</div>'
      +   '<p class="note">Détaillée : 4 cartes avec la courbe du poids. Classique : une ligne compacte.</p>'
      + '</div>'

      + (!K.FEATURES.coachIA ? '' : ''
      + '<div class="card">'
      +   '<div class="card-header"><div class="label-xs" style="margin:0;">Coach IA (Google Gemini)</div>' + keyState + '</div>'
      +   '<input id="pf_key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Colle ta clé API Gemini" value="' + esc(p.geminiKey) + '">'
      +   '<div class="btn-row" style="margin-top:10px;">'
      +     '<button type="button" class="btn-secondary" onclick="K.tabs.profil.saveKey()">Enregistrer la clé</button>'
      +     (p.geminiKey ? '<button type="button" class="btn-secondary" onclick="K.tabs.profil.testGemini()">Tester</button>' : '')
      +     (p.geminiKey ? '<button type="button" class="btn-danger" onclick="K.tabs.profil.clearKey()">Effacer</button>' : '')
      +   '</div>'
      +   '<div id="gmTest" class="note"></div>'
      +   '<p class="note">Clé gratuite sur aistudio.google.com (« Get API key »). Elle reste sur ce téléphone et n\'est jamais incluse dans les sauvegardes exportées.</p>'
      +   '<p class="note">Avec la clé gratuite, Google peut relire les échanges pour améliorer ses services : le coach reçoit ton profil sportif (sans prénom), ton programme, tes séances, tes repères nutrition et des moyennes Santé (pas, sommeil, FC au repos), rien d\'autre. N\'y écris pas d\'infos médicales personnelles.</p>'
      + '</div>')

      + K.persoUi.card(p)
      + (K.shown(p, 'nutrition') ? this.nutriCard(p) : '')
      + K.health.card(p)

      + (K.FEATURES.gymfit ? this.gymfitCard() : '')

      + '<div class="card">'
      +   '<div class="label-xs">Sauvegarde</div>'
      +   this.cloudLine()
      +   '<div class="btn-row">'
      +     '<button type="button" class="btn-secondary" onclick="K.backup.exportJSON()">︎ Exporter</button>'
      +     '<label class="btn-secondary" style="cursor:pointer;">︎ Importer<input type="file" accept=".json,application/json" style="display:none;" onchange="importBackupJSON(event)"></label>'
      +   '</div>'
      +   '<p class="note">Exporte régulièrement : si les données du navigateur sont effacées, c\'est ta seule copie. Garde le fichier dans Fichiers / iCloud Drive. '
      +   'Dernier export : ' + (K.db.data.lastExportAt ? K.ui.fmtDate(K.db.data.lastExportAt.slice(0, 10)) : 'jamais') + '. Les photos ne sont pas dans l\'export.</p>'
      + '</div>'

      + '<div class="card">'
      +   '<div class="label-xs">Profils sur ce téléphone</div>'
      +   '<div class="btn-row">'
      +     '<button type="button" class="btn-secondary" onclick="openProfileSwitcher()">Changer / ajouter</button>'
      +     '<button type="button" class="btn-danger" onclick="K.tabs.profil.remove()">Supprimer ce profil</button>'
      +   '</div>'
      + '</div>'

      + '<div class="card"><div class="card-header" style="margin:0;"><div><div class="label-xs" style="margin:0;">Bibliothèque d\'exercices</div>'
      +   '<div class="note" style="margin:2px 0 0;">' + K.EXERCISES.length + ' exercices en français, consignes et muscles ciblés</div></div>'
      +   '<button type="button" class="btn-secondary" onclick="K.library.open()">Ouvrir</button></div>'
      + (K.myEx ? '<div class="card-header" style="margin:12px 0 0;"><div><div class="label-xs" style="margin:0;">Mes exercices</div>'
      +   '<div class="note" style="margin:2px 0 0;">' + (K.myEx.list(p).length ? K.myEx.list(p).length + ' créé' + (K.myEx.list(p).length > 1 ? 's' : '') + ' par toi' : 'Une machine qui manque ? Crée-la') + '</div></div>'
      +   '<button type="button" class="btn-secondary" onclick="K.myExUi.manage()">Gérer</button></div>' : '') + '</div>'
      + '<p class="note" style="text-align:center;">Kinetiks · version 0.34.1</p>'
      + '<p class="note" style="text-align:center;font-size:11px;">' + K.ui.esc(K.exImages.CREDIT) + ' Schéma des muscles : MuscleMap (MIT). Photos : free-exercise-db (domaine public). Icônes : Lucide (ISC).</p>';
  },

  setRings(m) {
    const p = K.profiles.active();
    p.ringView = m === 'classic' ? 'classic' : null;
    K.db.save();
    K.ui.haptic();
    document.querySelectorAll('#pf_rings button').forEach((b, i) => b.classList.toggle('active', ['detail', 'classic'][i] === m));
  },
  setTheme(m) {
    K.theme.set(m);
    document.querySelectorAll('#pf_theme button').forEach((b, i) => b.classList.toggle('active', ['auto', 'dark', 'light'][i] === m));
  },

  /* v0.26 : onglets Nutrition et Club affichés ou non (rien n'est effacé). */
  tabsCard(p) {
    const row = (k, label, sub, aria) => {
      const on = K.shown(p, k);
      return '<div class="list-row"><span><b>' + label + '</b><br><span class="note" style="margin:0;">' + sub + '</span></span>'
        + '<button type="button" class="switch' + (on ? ' on' : '') + '" role="switch" aria-label="' + (aria || 'Afficher l\'onglet ' + label) + '" aria-checked="' + on + '" onclick="K.app.setShown(\'' + k + '\',' + !on + ')"><span></span></button></div>';
    };
    const member = !K.shown(p, 'club') && K.club && K.club.linked && K.club.linked(p);
    return '<div class="card"><div class="label-xs" style="margin:0 0 2px;">Affichage</div>'
      + row('nutrition', 'Nutrition', 'Repas, calories, protéines, eau et compléments.')
      + row('club', 'Club', 'Fil, classement et séances avec des amis.')
      + row('dayHealth', 'Pas et sommeil', 'Sur Aujourd\'hui, si tu importes tes données Santé.', 'Afficher pas et sommeil sur Aujourd\'hui')
      + '<p class="note" style="margin:8px 0 0;">Masquer n\'efface rien : tout revient quand tu le réaffiches.'
      + (member ? ' Tu restes membre de ton club et tes séances y restent partagées (réglable dans le Club).' : '') + '</p>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:10px;" onclick="K.tips.reset()">' + K.icon('lightbulb') + 'Revoir les astuces</button></div>';
  },

  prefsCard(p) {
    const pr = K.program.prefs(p);
    const esc = K.ui.esc;
    const bits = [pr.minutes ? pr.minutes + ' min par séance' : 'pas de limite de temps',
      pr.pains.length ? 'précautions : ' + pr.pains.map((k) => K.program.PAINS[k].label.toLowerCase()).join(', ') : 'aucune précaution',
      pr.like.length + ' aimé' + (pr.like.length > 1 ? 's' : '') + ', ' + pr.avoid.length + ' évité' + (pr.avoid.length > 1 ? 's' : ''), K.persoUi.cardioSummary(p)];
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Mes préférences d\'entraînement</div>'
      + '</div>'
      + '<p class="note" style="margin:0 0 10px;">' + esc(bits.join(' · ')) + '</p>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.prefs.open()">' + K.icon('sliders-horizontal') + 'Modifier mes préférences</button></div>';
  },

  nutriCard(p) {
    const N = K.nutrition;
    const n = N.settings(p);
    const t = N.targets(p);
    const esc = K.ui.esc;
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Mes objectifs nutrition</div>'
      + (n.set ? '<span class="tag tag-accent">' + esc(N.GOALS[n.goalKey].label) + '</span>' : '<span class="tag">à régler</span>') + '</div>'
      + '<p class="note" style="margin-top:0;">' + t.kcal + ' kcal · ' + t.protein + ' g de protéines / jour · ' + n.meals + ' prises'
      + (n.targetWeight ? ' · poids visé ' + K.ui.fmtNum(n.targetWeight) + ' kg' : '') + (n.diet !== 'omni' ? ' · ' + esc(N.DIETS[n.diet].split(' (')[0].toLowerCase()) : '')
      + (n.avoid.length ? ' · sans ' + esc(n.avoid.map((a) => N.AVOID[a].toLowerCase()).join(', ')) : '') + '</p>'
      + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.food.openGoals()">Régler</button>'
      + '<button type="button" class="btn-secondary" onclick="K.food.openPlan()">Mon plan</button></div>'
      + '<p class="note">Calculés à partir de ton sexe, âge, taille, poids, % de gras, entraînement et (si importés) tes pas. Mis à jour automatiquement.</p></div>';
  },

  gymfitCard() {
    const esc = K.ui.esc;
    const key = K.gymfit.getKey();
    const u = K.gymfit.usage();
    return ''
      + '<div class="card">'
      +   '<div class="card-header"><div class="label-xs" style="margin:0;">Exercices GymFit</div>'
      +     (key ? '<span class="quota-badge">' + u.used + ' / ' + u.limit + ' ce mois</span>' : '<span class="tag">aucune clé</span>') + '</div>'
      +   '<input id="gf_key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Colle ta clé GymFit (X-API-Key)" value="' + esc(key) + '">'
      +   '<div class="btn-row" style="margin-top:10px;">'
      +     '<button type="button" class="btn-secondary" onclick="K.tabs.profil.saveGfKey()">Enregistrer</button>'
      +     (key ? '<button type="button" class="btn-secondary" onclick="K.tabs.profil.testGfKey()">Tester</button>' : '')
      +     (key ? '<button type="button" class="btn-danger" onclick="K.tabs.profil.clearGfKey()">Effacer</button>' : '')
      +   '</div>'
      +   '<div id="gfStatus"></div>'
      +   '<p class="note">Ajoute aux exercices le schéma des muscles et une fiche détaillée, et permet de chercher parmi 5 800 exercices. '
      +   'Plan gratuit : 1 000 requêtes / mois, usage non commercial. Les fiches sont gardées 30 jours sur le téléphone pour économiser le quota '
      +   '(le compteur ci-dessus est une estimation). La clé reste sur cet appareil et n\'est jamais exportée. Clé gratuite sur gymfit-api.com.</p>'
      +   (key ? '<button type="button" class="btn-ghost" onclick="K.tabs.profil.clearGfCache()">Vider le cache GymFit</button>' : '')
      + '</div>';
  },

  saveGfKey() {
    const key = this.cleanKey(document.getElementById('gf_key').value);
    if (key && !/^[\w.-]{10,200}$/.test(key)) { K.ui.toast('Clé GymFit incomplète ou mal copiée : recopie-la avec le bouton Copier du site.', 5000); return; }
    K.gymfit.setKey(key);
    K.app.render();
    K.ui.toast(key ? 'Clé GymFit enregistrée. Teste-la avec « Tester ».' : 'Clé GymFit effacée.');
  },

  async testGfKey() {
    const box = document.getElementById('gfStatus');
    box.innerHTML = '<p class="note">Test en cours…</p>';
    try {
      const r = await K.gymfit.checkKey();
      // Format exact non documenté : on affiche les nombres et le plan trouvés.
      const flat = {};
      (function walk(o, pre) {
        if (!o || typeof o !== 'object') return;
        Object.keys(o).forEach((k) => {
          const v = o[k];
          if (v && typeof v === 'object') walk(v, pre + k + '.');
          else if (/plan|tier|used|remaining|limit|quota|reset/i.test(k)) flat[pre + k] = v;
        });
      })(r, '');
      const lines = Object.keys(flat).slice(0, 8).map((k) => K.ui.esc(k) + ' : <b>' + K.ui.esc(flat[k]) + '</b>').join('<br>');
      box.innerHTML = '<div class="rationale-box" style="margin:10px 0 0;"><strong>Clé valide.</strong>' + (lines ? '<br>' + lines : '') + '</div>';
    } catch (e) {
      box.innerHTML = '<div class="error-box" style="margin:10px 0 0;">' + K.ui.esc(e.message) + '</div>';
    }
  },

  clearGfKey() {
    K.gymfit.setKey('');
    K.app.render();
    K.ui.toast('Clé GymFit effacée.');
  },

  async clearGfCache() {
    if (!window.confirm('Vider le cache GymFit ? Les schémas et fiches seront retéléchargés (et recompteront dans le quota).')) return;
    await K.gymfit.clearCache();
    K.ui.toast('Cache GymFit vidé.');
  },

  save() {
    const p = K.profiles.active();
    const ids = ['name', 'sex', 'age', 'height', 'weight', 'bf', 'level', 'freq', 'style', 'equip'];
    const form = {};
    ids.forEach((k) => { form[k] = document.getElementById('pf_' + k).value; });
    const res = K.profiles.validate(form);
    ids.forEach((k) => document.getElementById('pf_' + k).classList.toggle('field-error', res.errors.some((e) => e.field === k)));
    const box = document.getElementById('pfErrors');
    if (!res.ok) {
      box.innerHTML = res.errors.map((e) => K.ui.esc(e.msg)).join('<br>');
      box.style.display = 'block';
      return;
    }
    box.style.display = 'none';
    K.profiles.update(p.id, res.values);
    // Jours fixes choisis pour un autre nombre de séances : on les retire (à choisir de nouveau).
    const pr = K.program.prefs(p);
    if (pr.days.length && pr.days.length !== p.freq) {
      p.prefs = K.program.normalizePrefs(Object.assign(pr, { days: [] }));
      K.db.save();
      K.ui.toast('Profil enregistré. Choisis tes ' + p.freq + ' jours dans Mes préférences.');
    } else K.ui.toast('Profil enregistré.');
    K.app.render();
  },

  /* Nettoie une clé collée : espaces, retours à la ligne, caractères invisibles, guillemets,
     tirets « typographiques » de l'iPhone, « GEMINI_API_KEY=… » autour. */
  cleanKey(raw) {
    let k = String(raw || '').replace(/[\s\u00A0\u200B-\u200D\u2060\uFEFF]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-');
    const m = k.match(/AIza[\w-]{30,}/);
    if (m) return m[0];
    k = k.replace(/^.*?[=:]/, (x) => (/^[A-Z_]+[=:]$/i.test(x) ? '' : x));
    return k.replace(/^["'«»“”‘’`]+|["'«»“”‘’`]+$/g, '');
  },

  /* « Salle complète (Machines / Poulies / Libres) » → « Machines / Poulies / Libres ». */
  detail(label) { const m = /\((.*)\)\s*$/.exec(label || ''); return m ? m[1] : ''; },
  showHint(id, key) {
    const el = document.getElementById(id + '_hint');
    const v = document.getElementById(id).value;
    if (el) el.textContent = this.detail(K.OPTIONS[key][v]);
  },

  saveKey() {
    const key = this.cleanKey(document.getElementById('pf_key').value);
    if (key && !/^[\w.-]{20,200}$/.test(key)) { K.ui.toast('Clé incomplète ou mal copiée. Sur aistudio.google.com, touche l\'icône Copier à côté de la clé (elle commence en général par AIza), puis colle-la ici.', 6000); return; }
    K.profiles.update(K.profiles.active().id, { geminiKey: key });
    K.ui.toast(key ? 'Clé enregistrée sur ce téléphone.' : 'Clé effacée.');
    K.app.render();
  },

  async testGemini() {
    const box = document.getElementById('gmTest');
    box.textContent = 'Test en cours…';
    try {
      const model = await K.gemini.check();
      box.innerHTML = '<span style="color:var(--green);">' + K.icon('check') + 'Clé valide.</span> Modèle utilisé : <span class="mono">' + K.ui.esc(model) + '</span>';
    } catch (e) {
      box.innerHTML = '<span style="color:var(--red);">' + K.ui.esc(e.message) + '</span>';
    }
  },

  clearKey() {
    K.profiles.update(K.profiles.active().id, { geminiKey: '' });
    K.ui.toast('Clé effacée.');
    K.app.render();
  },

  remove() {
    const p = K.profiles.active();
    if (!window.confirm('Supprimer définitivement le profil « ' + p.name + ' » et toutes ses données ?\n\nExporte une sauvegarde avant si tu veux pouvoir le récupérer.')) return;
    K.photos.removeProfile(p.id).catch(() => {});
    K.profiles.remove(p.id);
    K.ui.toast('Profil supprimé.');
    if (!K.profiles.active()) window.openOnboarding(false);
    else K.app.render();
  }
};
