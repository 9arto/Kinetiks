/* ============================================================================
   Kinetiks — ONGLET AUJOURD'HUI (écran d'accueil, v0.13)
   1. grande carte de la séance du jour (Démarrer / Ajuster : temps, forme,
      exercices, envie de la semaine, échauffement, coach) ;
   2. anneaux du jour : pesée, protéines, pas, sommeil ;
   3. un seul conseil à la fois (« Plus tard » passe au suivant) ;
   4. la semaine.
   Le programme détaillé de la semaine reste dans K.tabs.programme.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.today = {
  /* Conseils du jour (tournent chaque jour). Sources : recommandations
     générales (ANSES, OMS, ACSM), pas d'avis médical. */
  TIPS: [
    'Le muscle se construit entre les séances : vise 7 à 9 h de sommeil.',
    'Progression = +1 répétition ou +2,5 kg quand tu atteins le haut de la fourchette. Pas besoin de plus.',
    'Répartis tes protéines sur 3 à 5 repas (20 à 40 g chacun) plutôt qu\'en un seul.',
    'Les jours de repos, marche : 7 000 à 10 000 pas aident la récupération et l\'appétit.',
    'Une pesée isolée varie de ±1 kg (eau, sel, digestion). Regarde la moyenne de la semaine.',
    'Échauffe-toi avec 2-3 séries montantes sur le 1er exercice : c\'est plus utile que 10 min de vélo.',
    'Bois régulièrement : environ 35 ml par kg de poids, plus quand il fait chaud ou que tu transpires.',
    'Mieux vaut 30 minutes faites que 90 minutes prévues et sautées : utilise « J\'ai X minutes ».',
    'Douleur articulaire vive = stop sur l\'exercice. Courbature diffuse = normal, ça passe en 2-3 jours.',
    'Fruits et légumes à chaque repas : fibres, vitamines, et la faim est mieux contrôlée.',
    'Note tes séances : sans chiffres, impossible de savoir si tu progresses vraiment.',
    'La régularité sur des mois compte plus que n\'importe quel programme « parfait ».'
  ],

  fmtLongDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return days[dt.getDay()] + ' ' + d + ' ' + months[m - 1];
  },
  weekday() { return (new Date().getDay() + 6) % 7; },
  todayIndex(prog) { return prog.days.findIndex((d) => d.weekday === this.weekday() && d.exercises.length); },

  /* Temps disponible choisi pour aujourd'hui (null = séance complète). */
  minutes(p) {
    if (K.state.minutes !== undefined) return K.state.minutes;
    return K.program.prefs(p).minutes;
  },
  setMinutes(m) { K.state.minutes = m || null; K.ui.haptic(); K.app.render(); },

  /* Durée estimée d'un jour, après compression éventuelle (simulation, rien n'est enregistré). */
  preview(p, day, minutes) {
    const items = day.exercises.map((it) => ({ exId: it.exId, name: K.sessions.info(it).name, role: it.role, unit: it.unit, sets: it.sets, min: it.min, max: it.max, rest: it.rest, rir: it.rir, log: [] }));
    const s = { items };
    const cardio = K.perso && K.perso.cardioPref(p) === 'fin' ? 10 : 0; // cardio de fin compté dans la durée
    if (cardio) s.cardio = { min: cardio };
    const ss = K.program.prefs(p).supersets;
    if (minutes) K.sessions.fit(s, minutes, ss === 'non', K.learn ? K.learn.pace(p) : 1);
    if (ss === 'oui') K.sessions.pairSupersets(s);
    const full = K.program.duration(day) + cardio;
    return { full, est: s.fit ? s.fit.after : ss === 'oui' ? K.program.duration(s) + cardio : full, fit: s.fit || null, items: s.items };
  },

  render(p) {
    K.tabs.programme.ensure(p);
    if (K.together) K.together.sync(p); // séances d'amis acceptées dont la semaine est arrivée
    const prog = K.tweaks.effective(p); // semaine réellement suivie (envie, séances modifiées)
    return this.hero(p, prog) + (K.cardioUi ? K.cardioUi.resumeCard(p) : '') + (K.persoUi && K.persoUi.todayTop ? K.persoUi.todayTop(p) : '') + this.weekCard(p, prog) + this.rings(p) + (K.setup ? K.setup.card(p) : '') + this.nudge(p, prog) /* v0.27 : eau et compléments seulement dans Nutrition */ + (K.cardioUi ? K.cardioUi.suggestCard(p) : '') + (K.persoUi ? K.persoUi.todayCard(p) : '');
  },

  /* ---------- Un seul conseil à la fois ("Plus tard" passe au suivant) ---------- */
  nudges(p, prog) {
    const esc = K.ui.esc;
    const list = [];
    const add = (key, ico, title, text, actions, own) => list.push({ key, ico, title, text, actions, own });
    const gc = K.goalsUi ? K.goalsUi.congrats(p) : null;
    if (gc && K.motion && K.motion.once('objectif_' + gc.id)) setTimeout(() => K.motion.celebrate('Objectif atteint', gc.text.split(' : ')[0], 'Bravo, c\'est noté dans tes progrès.'), 400);
    if (gc) add('goal', 'trophy', gc.title, esc(gc.text), [['Super', 'K.goalsUi.seen(\'' + gc.id + '\')', 1]]
      .concat(K.monthUi && K.monthUi.canClub(p) ? [['Partager au Club', 'K.monthUi.shareGoal(\'' + gc.id + '\')']] : []));
    if (K.medalsUi) { K.medalsUi.nudge(p, add); K.medalsUi.trophyNudge(p, add); } // v0.22 : médailles, trophées du Club
    const mo = K.month ? K.month.due(p) : null; // bilan du mois, du 1er au 7
    if (mo) add('month', 'calendar', 'Ton bilan de ' + K.month.NAMES[Number(mo.slice(5, 7)) - 1] + ' est prêt', 'Séances, temps, tonnage, records et objectifs du mois, avec une image à partager.',
      [['Voir mon bilan', 'K.monthUi.open(\'' + mo + '\')', 1], ['Pas maintenant', 'K.monthUi.dismiss(\'' + mo + '\')']], true);
    const st = K.sleep.advice(p);
    if (st) add('sleep', 'moon', st.n + ' nuits courtes de suite', 'Moyenne ' + K.ui.fmtNum(st.avg, 1) + ' h (repère : 7 h ou plus). Le manque de sommeil baisse la force et la récupération.',
      [['Conseils sommeil', 'K.sleep.open()', 1], ['Compris', 'K.sleep.dismiss()']], true);
    // v0.21 : invitations à une séance ensemble (la plus proche d'abord).
    const inv = K.togetherUi && K.club && K.shown(p, 'club') ? K.club.pendingInvites(p)[0] : null;
    if (inv) add('invite', 'users', esc(K.togetherUi.name(inv)) + ' t\'invite à une séance', '<b>' + esc(inv.dayName) + '</b>, ' + esc(K.together.when(inv)) + (inv.note ? ' · « ' + esc(inv.note) + ' »' : '') + '. Chacun avec ses propres charges.',
      [['J\'y vais', 'K.togetherUi.reply(\'' + esc(inv.id) + '\',1)', 1], ['Voir la séance', 'K.togetherUi.view(\'' + esc(inv.id) + '\')'], ['Pas dispo', 'K.togetherUi.reply(\'' + esc(inv.id) + '\',0)']], true);
    const rc = p.nutri && p.nutri.recalc;
    if (rc && K.shown(p, 'nutrition')) add('recalc', 'utensils', 'Tes calories ont été recalculées', 'Calcul plus précis pour qui fait de la musculation : <b>' + rc.from.toLocaleString('fr-FR') + ' → ' + rc.to.toLocaleString('fr-FR') + ' kcal</b> par jour en moyenne (formule pour sportifs, pas comptés au plus près, séances réellement faites).',
      [['Voir le détail', 'K.food.ackRecalc(true)', 1], ['Compris', 'K.food.ackRecalc()']]);
    if (prog.basis + '|hp' === K.program.basis(p)) add('basis', 'refresh-cw', 'Un programme mieux adapté à tes priorités', 'Avec ' + K.program.prefs(p).priority.map((m) => K.MUSCLES[m].toLowerCase()).join(' et ') + ' en priorité : 1 séance de jambes au lieu de 2, et le haut du corps 2 fois par semaine. Ton programme actuel reste tant que tu ne changes pas.', [['Passer au nouveau programme', 'K.tabs.programme.regenerate()', 1], ['Garder 2 séances jambes', 'K.tabs.programme.keepUpperLower()']]);
    else if (prog.basis !== K.program.basis(p)) add('basis', 'refresh-cw', 'Ton profil a changé', 'Le programme correspond encore à tes anciens réglages.', [['Mettre à jour le programme', 'K.tabs.programme.regenerate()', 1]]);
    else if (K.tabs.programme.gainText(p)) add('balance', 'target', 'Un programme amélioré', K.tabs.programme.gainText(p), [['Passer au nouveau', 'K.tabs.programme.regenerate()', 1], ['Garder le mien', 'K.tabs.programme.keepEngine()']]);
    if (!K.health.readiness(p) && this.todayIndex(prog) >= 0 && !p.activeSession)
      add('feel', 'activity', 'Comment tu te sens ?', 'La séance s\'adapte à ta forme du jour.', [['En forme', 'K.health.setFeel(1)', 1], ['Moyen', 'K.health.setFeel(2)', 1], ['Fatigué', 'K.health.setFeel(3)', 1]]);
    const pr = K.program.prefs(p);
    if (!K.setup && !pr.done && !p.isDemo) add('prefs', 'sliders-horizontal', 'Complète ton profil (1 min)', 'Temps disponible, douleurs, exercices aimés ou évités, objectif nutrition : tout s\'adapte.', [['Compléter', 'K.prefs.open()', 1], ['Plus tard', 'K.prefs.skip()']], true);
    const rv = K.review.due(p);
    if (rv) add('review', 'chart-column', 'Ton bilan de la semaine est prêt', 'Séances, records, poids, nutrition et 3 actions pour la semaine qui vient.', [['Voir mon bilan', 'K.tabs.today.openReview(\'' + rv + '\')', 1]]);
    const cb = K.club && K.cloud && K.cloud.configured() ? K.club.backupState() : null;
    if (cb && (cb.state === 'error' || (cb.state === 'old' && p.sessions.length >= 3)))
      add('cloud', 'triangle-alert', cb.state === 'error' ? 'Sauvegarde en ligne en échec' : 'Sauvegarde en ligne ancienne',
        (cb.last ? 'Dernière sauvegarde réussie ' + K.club.ago(cb.last) + '.' : 'Aucune sauvegarde en ligne réussie pour l\'instant.') + ' Vérifie ta connexion, puis relance.',
        [['Sauvegarder maintenant', 'K.tabs.club.backup()', 1]]);
    const due = K.reminder.due(p);
    if (due) add('backup', 'save', 'Pense à sauvegarder', (due.days == null ? 'Tu n\'as encore jamais exporté tes données.' : 'Dernière sauvegarde il y a ' + due.days + ' jours.') + ' Si Safari efface ses données, tout serait perdu.',
      [['Exporter maintenant', 'K.backup.exportJSON();K.app.render()', 1], ['Plus tard', 'K.reminder.later()']], true);
    if (!K.cycle.current(p) && !K.deload.active(p)) {
      const cAdv = K.cycle.advice(p);
      if (cAdv) {
        const sw = K.cycle.swaps(p, cAdv.kind === 'next' ? K.deload.stalled(p) : []);
        this._swaps = sw;
        const uniq = sw.filter((x, i) => sw.findIndex((y) => y.from === x.from) === i);
        add('cycle', 'repeat', cAdv.kind === 'next' ? 'Cycle terminé, on enchaîne ?' : 'Passer à des cycles de 5 semaines ?',
          (cAdv.kind === 'next' ? 'Nouveau cycle : 2 semaines de volume, 2 d\'intensité, 1 allégée.' + (uniq.length ? ' Variantes changées : ' + uniq.map((x) => esc(x.fromName) + ' → ' + esc(x.toName)).join(', ') + '.' : '')
            : 'Semaines 1-2 volume, 3-4 intensité, 5 allégée, prévue d\'avance. Effet modeste mais réel sur la force.'),
          [['Démarrer' + (uniq.length ? ' et changer' : ''), 'K.tabs.today.startCycle(5)', 1], ['Pas maintenant', 'K.cycle.dismiss(K.profiles.active());K.app.render()']], true);
      } else {
        const dl = K.deload.advice(p);
        if (dl) add('deload', 'battery-medium', 'Semaine allégée conseillée', esc(dl.why) + ' Moitié des séries, mêmes charges, sans aller près de l\'échec.',
          [['Activer cette semaine', 'K.deload.start(K.profiles.active());K.app.render()', 1], ['Pas maintenant', 'K.deload.dismiss(K.profiles.active());K.app.render()']], true);
      }
    }
    if (K.learn) K.learn.suggestions(p).forEach((sg) => add(sg.key, sg.ico, sg.title, sg.text, sg.actions, true));
    add('tip', 'lightbulb', 'Conseil du jour', esc(this.tip(p)), K.FEATURES.coachIA ? [['Demander au coach IA', 'K.coach.open()', 1]] : []);
    return list;
  },
  nudge(p, prog) {
    const all = this.nudges(p, prog);
    const skip = K.state.nudgeSkip || (K.state.nudgeSkip = []);
    let left = all.filter((n) => !skip.includes(n.key));
    if (!left.length) { K.state.nudgeSkip = []; left = all; }
    const n = left[0];
    const more = left.length - 1;
    const btns = n.actions.map((a) => '<button type="button"' + (a[2] ? ' class="primary"' : '') + ' onclick="' + a[1] + '">' + a[0] + '</button>').join('')
      + (more > 0 && !n.own ? '<button type="button" onclick="K.tabs.today.later(\'' + n.key + '\')">Plus tard</button>' : '')
      + (more > 0 && n.own ? '<button type="button" class="nudge-next" aria-label="Conseil suivant" onclick="K.tabs.today.later(\'' + n.key + '\')">' + K.icon('chevron-right') + '</button>' : '');
    return '<div class="nudge">' + K.icon(n.ico, 'nudge-ico') + '<div class="nudge-body"><div class="nudge-top"><b>' + n.title + '</b>'
      + (more > 0 ? '<span class="nudge-count">' + (all.length - left.length + 1) + '/' + all.length + '</span>' : '') + '</div>'
      + '<p>' + n.text + '</p><div class="nudge-row">' + btns + '</div></div></div>';
  },
  later(key) { (K.state.nudgeSkip = K.state.nudgeSkip || []).push(key); K.app.render(); },

  startCycle(weeks) {
    const p = K.profiles.active();
    if (this._swaps && this._swaps.length) K.cycle.applySwaps(p, this._swaps);
    this._swaps = null;
    K.cycle.start(p, weeks);
    K.ui.haptic();
    K.ui.toast('Cycle démarré : semaine 1, volume.');
    K.app.render();
  },
  stopCycle() {
    if (!window.confirm('Arrêter le cycle en cours ? Les séances redeviennent normales.')) return;
    K.cycle.stop(K.profiles.active());
    K.app.render();
  },

  /* ---------- Séance du jour (grande carte) ---------- */
  /* Version adaptée à la forme : proposée d'office si la forme est moyenne ou basse ; K.state.adapt = 'off' pour la séance normale. */
  adaptLevel(p) {
    const r = K.health.readiness(p);
    const lvl = r && (r.level === 'moderate' || r.level === 'easy') ? r.level : null;
    return lvl && K.state.adapt !== 'off' ? lvl : null;
  },
  figure(ids) {
    const id = ids.find((x) => K.exImages.drawing(x));
    return id ? '<i class="hero-figure" aria-hidden="true" style="' + K.exImages.mask(K.exImages.drawing(id), 1) + '"></i>' : '';
  },
  MONTHS: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  dateParts(iso) { const d = new Date(iso + 'T12:00:00'); return { day: d.getDate(), month: this.MONTHS[d.getMonth()] }; },
  /* Prochaine séance prévue après aujourd'hui : jour, date, « Demain » si c'est demain. */
  nextSession(prog) {
    const wd = this.weekday();
    const n = prog.days.filter((d) => d.exercises.length).map((d) => ({ d, gap: (d.weekday - wd + 7) % 7 || 7 })).sort((a, b) => a.gap - b.gap)[0];
    if (!n) return null;
    const dp = this.dateParts(K.nutrition.addDays(K.ui.today(), n.gap));
    return { d: n.d, when: n.gap === 1 ? 'Demain' : K.program.WEEKDAYS[n.d.weekday], date: dp.day + ' ' + dp.month };
  },
  hero(p, prog) {
    const esc = K.ui.esc;
    const demo = p.isDemo ? '<span class="tag tag-green">Démo</span>' : '';
    if (p.activeSession) {
      const s = p.activeSession;
      let total = 0, done = 0;
      s.items.forEach((it) => it.log.forEach((l) => { total++; if (l.done) done++; }));
      return '<div class="hero">' + this.figure(s.items.map((it) => it.exId))
        + '<div class="hero-kicker"><span><span class="live-dot"></span> Séance en cours</span>' + demo + '</div>'
        + '<div class="hero-title">' + esc(s.dayName) + '</div><div class="hero-meta"><b class="num">' + done + '/' + total + '</b> séries faites</div>'
        + '<div class="hero-actions one"><button type="button" class="btn-go" onclick="switchTab(\'seance\')">' + K.icon('play') + 'Reprendre</button></div></div>';
    }
    const di = this.todayIndex(prog);
    if (di < 0) {
      // Jour de repos : la mobilité en action principale, la prochaine séance dans son propre bloc.
      const n = this.nextSession(prog);
      const pv = n ? this.preview(p, n.d, null) : null;
      return '<div class="hero"><div class="hero-kicker"><span>Aujourd\'hui</span>' + demo + '</div><div class="hero-title rest-title">Jour de repos</div>'
        + '<div class="hero-meta">Récupère : marche, dors bien.</div>'
        + (n ? '<div class="next-box"><div><div class="nb-k">Prochaine séance</div><div class="nb-n">' + esc(n.d.name) + '</div>'
          + '<div class="nb-m">' + pv.items.length + ' exercices, ~' + pv.est + ' min</div></div>'
          + '<div class="nb-d">' + n.when + '<small>' + n.date + '</small></div></div>' : '')
        + '<div class="hero-actions one rest-go"><button type="button" class="btn-go" onclick="K.mobility.start(\'recup\')">' + K.icon('stretch-horizontal') + 'Mobilité guidée <span class="btn-sub">' + K.mobility.minutes('recup') + ' min</span></button>'
        + '<button type="button" class="btn-link" onclick="K.tabs.today.openSwap()">Faire une séance quand même</button></div></div>';
    }
    const day = prog.days[di];
    const m = this.minutes(p);
    const pv = this.preview(p, day, m);
    const lvl = this.adaptLevel(p);
    const cyc = K.cycle.current(p);
    const wish = K.tweaks.activeWish(p);
    const tag = day.edited ? (day.editedBy === 'coach' ? '' : day.editedBy === 'ami' ? 'Avec ' + (day.with || 'un ami') : 'Modifiée') : cyc ? cyc.label : K.deload.active(p) ? 'Allégée' : wish ? K.tweaks.wish(wish).label : '';
    const pills = String(day.focus || '').split(/\s*[,·+]\s*/).filter(Boolean).slice(0, 4).map((x) => '<span class="pill">' + esc(x.replace(/^./, (c) => c.toUpperCase())) + '</span>').join('');
    const opts = JSON.stringify({ minutes: m || 0, adapt: lvl || '' }).replace(/"/g, '&quot;');
    return '<div class="hero">' + this.figure(pv.items.map((it) => it.exId))
      + '<div class="hero-kicker"><span>Séance du jour</span>' + demo + '</div>'
      + '<div class="hero-title">' + esc(day.name) + '</div>'
      + '<div class="hero-meta"><b class="num">~' + pv.est + ' min</b>, ' + pv.items.length + ' exercices</div>'
      + '<div class="hero-muscles">' + (day.editedBy === 'coach' ? '<span class="pill pill-ai">' + K.icon('sparkles') + 'Coach IA</span>' : '') + (tag ? '<span class="pill pill-on">' + esc(tag) + '</span>' : '') + pills + '</div>'
      + (lvl ? '<p class="hero-note">' + K.icon('battery-medium') + (lvl === 'easy' ? 'Forme basse : séance allégée' : 'Forme moyenne : séance adaptée') + '</p>' : '')
      + '<div class="hero-actions"><button type="button" class="btn-go" onclick="K.tabs.seance.start(' + di + ', JSON.parse(this.dataset.o))" data-o="' + opts + '">' + K.icon('play') + 'Démarrer</button>'
      + '<button type="button" class="btn-soft" onclick="K.tabs.today.openAdjust()">' + K.icon('sliders-horizontal') + 'Ajuster</button></div>'
      + '<button type="button" class="btn-link hero-swap" onclick="K.tabs.today.openSwap()">' + (day.movedFrom != null ? 'Séance de ' + this.DAYNAMES[day.movedFrom] + ' · changer' : 'Faire une autre séance') + '</button></div>';
  },

  /* ---------- v0.18.2 : faire la séance d'un autre jour aujourd'hui ---------- */
  DAYNAMES: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  moveText(r) {
    const W = this.DAYNAMES;
    if (r.day.movedFrom != null && r.day.movedFrom === this.weekday()) return r.day.name + ' revient aujourd\'hui, comme prévu' + (r.displaced ? ' ; ' + r.displaced.name + ' repasse ' + W[r.to] : '') + '.';
    return 'Séance de ' + W[r.from] + ' faite aujourd\'hui' + (r.displaced ? ' ; ' + r.displaced.name + ' passe ' + W[r.to] : '') + '.';
  },
  openSwap() {
    const p = K.profiles.active(), esc = K.ui.esc, W = K.program.WEEKDAYS;
    const prog = K.tweaks.effective(p), wd = this.weekday();
    const mon = K.tweaks.monday();
    const done = new Set(p.sessions.filter((s) => s.date >= mon).map((s) => s.dayId));
    const rows = prog.days.map((d, i) => ({ d, i })).filter((x) => x.d.exercises.length).sort((a, b) => a.d.weekday - b.d.weekday).map(({ d }) => {
      const isToday = d.weekday === wd, isDone = done.has(d.id);
      const pv = this.preview(p, d, this.minutes(p));
      return '<button type="button" class="mob-pick' + (isToday ? ' active' : '') + '"' + (isToday || isDone ? ' disabled aria-disabled="true"' : ' onclick="K.tabs.today.swap(\'' + esc(d.id) + '\')"') + '>'
        + '<span><b>' + esc(d.name) + '</b><br><span class="note" style="margin:0;">' + esc(W[d.weekday]) + (d.movedFrom != null ? ' (prévue ' + this.DAYNAMES[d.movedFrom] + ')' : '') + ' · ' + pv.items.length + ' exercices</span></span>'
        + '<span class="mono mob-min">' + (isDone ? 'faite' : isToday ? 'aujourd\'hui' : '~' + pv.est + ' min') + '</span></button>';
    }).join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Quelle séance aujourd\'hui ?</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 10px;">La séance choisie passe à aujourd\'hui ; celle prévue aujourd\'hui prend sa place plus tard dans la semaine. Lundi, tout revient au programme normal.</p>'
      + rows
      + (K.mineUi ? K.mineUi.swapSection(p) : '') // v0.27 : Mes séances
      + (K.tweaks.moves(p) ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:10px;" onclick="K.tabs.today.unswap()">Remettre la semaine prévue</button>' : ''));
  },
  swap(id) {
    const p = K.profiles.active();
    const r = K.tweaks.moveToday(p, id);
    K.ui.closeSheet();
    K.app.render();
    if (r) K.ui.toast(this.moveText(r), 4500);
  },
  unswap() { K.tweaks.clearMoves(K.profiles.active()); K.ui.closeSheet(); K.app.render(); K.ui.toast('Semaine remise comme prévu.'); },

  /* ---------- Feuille « Ajuster » : tout ce qui règle la séance du jour ---------- */
  openAdjust() {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const prog = K.tweaks.effective(p);
    const di = this.todayIndex(prog);
    if (di < 0 || p.activeSession) { K.ui.closeSheet(); return; }
    const day = prog.days[di];
    const m = this.minutes(p);
    const pv = this.preview(p, day, m);
    const r = K.health.readiness(p);
    const rawLvl = r && (r.level === 'moderate' || r.level === 'easy') ? r.level : null;
    const feel = r && r.feel;
    const chip = (on, label, js) => '<button type="button" class="chip' + (on ? ' active' : '') + '" onclick="' + js + '">' + label + '</button>';
    const minutes = [null].concat(K.program.MINUTES).map((x) => chip((x || null) === (m || null), x ? x + ' min' : 'Complète', 'K.tabs.today.adj(\'min\',' + (x || 0) + ')')).join('');
    const list = pv.items.map((it) => '<div class="today-ex"><span>' + esc(it.name) + (it.ss ? ' <span class="tag">' + it.ss + it.ssPos + '</span>' : '') + '</span><span class="num note" style="margin:0;">' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? ' s' : '') + '</span></div>').join('');
    const cyc = K.cycle.current(p);
    const wk = K.mobility.forDay(day);
    K.ui.openSheet('<div class="card-header"><div><div class="section-title" style="margin:0;">Ajuster la séance</div><div class="note" style="margin:2px 0 0;">' + esc(day.name) + ' · ~' + pv.est + ' min</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">J\'ai…</div><div class="chip-row">' + minutes + '</div>'
      + (pv.fit ? '<p class="note" style="margin:0 0 6px;">Exercices principaux gardés' + (pv.items.some((it) => it.ss) ? ', secondaires enchaînés en supersets' : '') + (pv.fit.removed.length ? ', retiré : ' + esc(pv.fit.removed.join(', ')) : '') + '.</p>' : '')
      + '<div class="label-xs" style="margin-top:14px;">Forme du jour</div><div class="chip-row">'
      + chip(feel === 1, 'En forme', 'K.tabs.today.adj(\'feel\',1)') + chip(feel === 2, 'Moyen', 'K.tabs.today.adj(\'feel\',2)') + chip(feel === 3, 'Fatigué', 'K.tabs.today.adj(\'feel\',3)') + '</div>'
      + (r ? '<p class="note" style="margin:0 0 6px;">' + esc(r.reasons.join(' · ')) + (r.auto ? ' (Santé, comparé à ta moyenne sur 30 jours).' : '') + '</p>' : '')
      + (rawLvl ? '<div class="chip-row">' + chip(K.state.adapt !== 'off', 'Version adaptée', 'K.tabs.today.adj(\'adapt\',\'\')') + chip(K.state.adapt === 'off', 'Séance normale', 'K.tabs.today.adj(\'adapt\',\'off\')') + '</div>'
        + '<p class="note" style="margin:0 0 6px;">' + (rawLvl === 'easy' ? 'Adaptée : moitié des séries, charges habituelles.' : 'Adaptée : 1 répétition de plus en réserve, 1 série de moins sur les secondaires.') + '</p>' : '')
      + '<div class="label-xs" style="margin-top:14px;">Exercices</div>'
      + '<div class="card" style="padding:4px 14px;margin-bottom:8px;">' + list + '</div>'
      + (day.edited ? '<p class="note" style="margin:0 0 8px;">' + (day.editedBy === 'coach' ? 'Modifiée avec le coach IA' : day.editedBy === 'ami' ? 'Séance proposée par ' + esc(day.with || 'un ami') : 'Modifiée par toi') + (day.edited === 'once' ? ', pour cette fois seulement.' : ', pour cette semaine.') + ' <button type="button" class="link-btn" onclick="K.tweaksUI.reset(\'' + esc(day.id) + '\')">Rétablir la séance prévue</button></p>' : '')
      + '<div class="adj-grid">'
      + '<button type="button" class="btn-secondary" onclick="K.tweaksUI.openEdit(' + di + ')">' + K.icon('repeat') + 'Modifier</button>'
      + (K.shown(p, 'club') ? '<button type="button" class="btn-secondary" onclick="closeSheet();K.togetherUi.open(\'' + esc(day.id) + '\')">' + K.icon('users') + 'Avec un ami</button>' : '')
      + '<button type="button" class="btn-secondary" onclick="K.mobility.start(\'' + wk + '\')">' + K.icon('stretch-horizontal') + 'Échauffement' + (K.mobility.doneToday(p) ? ' ' + K.icon('check', 'ico-accent') : '') + '</button>'
      + (K.FEATURES.coachIA ? '<button type="button" class="btn-secondary" onclick="K.coach.open()">' + K.icon('sparkles') + 'Coach IA</button>' : '')
      + '<button type="button" class="btn-secondary" onclick="K.tabs.today.adj(\'muscles\')">' + K.icon('accessibility') + 'Muscles</button></div>'
      + '<div id="adjMuscles" hidden>' + K.bodymap.forIds(pv.items.map((it) => it.exId), 170) + '</div>'
      + '<div style="margin-top:14px;">' + K.tweaksUI.wishCard(p) + '</div>'
      + (cyc ? '<div class="rationale-box"><strong>Cycle ' + cyc.n + ' · semaine ' + cyc.week + '/' + cyc.weeks + ' : ' + esc(cyc.label) + '</strong><br>' + esc(cyc.what)
        + '<div style="margin-top:8px;"><button type="button" class="btn-ghost" onclick="K.tabs.today.stopCycle()">Arrêter le cycle</button></div></div>'
        : K.deload.active(p) ? '<div class="rationale-box"><strong>Semaine allégée en cours</strong> : moitié des séries, mêmes charges.<div style="margin-top:8px;"><button type="button" class="btn-ghost" onclick="K.deload.stop(K.profiles.active());closeSheet();K.app.render()">Arrêter la semaine allégée</button></div></div>' : '')
      + '<button type="button" class="btn-primary btn-big" style="margin-top:6px;" onclick="closeSheet()">OK</button>');
  },
  adj(what, v) {
    if (what === 'muscles') { const el = document.getElementById('adjMuscles'); if (el) el.hidden = !el.hidden; return; }
    if (what === 'min') { K.state.minutes = v || null; }
    if (what === 'adapt') { K.state.adapt = v || null; }
    if (what === 'feel') { const p = K.profiles.active(); K.health.data(p).feel[K.ui.today()] = v; K.db.save(); K.state.adapt = null; }
    K.ui.haptic();
    K.app.render();
    this.openAdjust();
  },

  /* ---------- Anneaux du jour : pesée, protéines, pas, sommeil ---------- */
  /* ---------- Mes chiffres du jour (v0.18.8) : poids, protéines, pas, sommeil ----------
     Deux vues au choix (profil → Apparence) : « détaillée » (grille 2 × 2, courbe du poids)
     ou « classique » (une ligne, chiffre dans l'anneau). Une couleur par donnée. */
  ringData(p) {
    const d = K.ui.today(), ui = K.ui, A = [];
    // Poids : pesée du jour + écart sur ~7 jours, vert s'il va dans le sens de l'objectif.
    const log = p.weightLog || [], w = log.find((e) => e.date === d), last = log[log.length - 1];
    let trend = null;
    if (w) {
      const from = log.filter((e) => e.date < d && e.date >= K.nutrition.addDays(d, -8));
      if (from.length) {
        const diff = Math.round((w.kg - from[0].kg) * 10) / 10, days = Math.round((Date.parse(d) - Date.parse(from[0].date)) / 864e5);
        let gk = 'maintien'; try { gk = K.nutrition.settings(p).goalKey; } catch (e) { /* pas d'objectif */ }
        const good = gk === 'perte' ? diff < 0 : gk === 'prise' ? diff > 0 : Math.abs(diff) <= 0.3;
        trend = { txt: (diff > 0 ? '+' : diff < 0 ? '−' : '') + ui.fmtNum(Math.abs(diff), 1) + ' kg en ' + days + ' j', short: (diff > 0 ? '+' : diff < 0 ? '−' : '') + ui.fmtNum(Math.abs(diff), 1) + ' en ' + days + ' j', good };
      }
    }
    A.push({ k: 'kg', l: 'Poids', col: 'var(--d-kg)', js: 'K.tabs.today.openWeight()',
      v: w ? ui.fmtNum(w.kg, 1) : null, n: w ? w.kg : null, dec: 1, u: 'kg', frac: w ? 1 : 0,
      sub: trend ? trend.txt : w ? 'pesée du jour' : last ? 'dernière : ' + ui.fmtNum(last.kg, 1) + ' kg' : 'pesée du matin', ssub: trend ? trend.short : w ? 'du jour' : 'Noter', good: trend && trend.good,
      spark: w ? log.filter((e) => e.date >= K.nutrition.addDays(d, -13)).map((e) => e.kg) : null,
      empty: { ico: 'plus', t: 'Noter' }, aria: w ? 'Pesée du jour : ' + ui.fmtNum(w.kg, 1) + ' kilos. Modifier' : 'Noter ma pesée' });
    // Protéines (seulement si l'onglet Nutrition est affiché)
    if (K.shown(p, 'nutrition')) {
    let prot = 0, tProt = 0;
    try { prot = K.food.totals(K.food.entries(p, d)).prot; tProt = K.nutrition.targets(p, d).protein; } catch (e) { /* objectifs absents */ }
    A.push({ k: 'prot', l: 'Protéines', col: 'var(--d-prot)', js: 'switchTab(\'nutrition\')', v: String(prot), n: prot, u: 'g', frac: tProt ? prot / tProt : 0,
      done: tProt && prot >= tProt, sub: tProt ? (prot >= tProt ? 'objectif atteint' : 'sur ' + tProt + ' g') : 'objectif à régler', ssub: tProt ? (prot >= tProt ? 'atteint' : 'sur ' + tProt) : '', good: tProt && prot >= tProt,
      aria: 'Protéines : ' + prot + ' sur ' + tProt + ' grammes' });
    }
    // v0.33 : pas et sommeil masqués par défaut (import Santé rarement quotidien) ; réaffichables dans le profil.
    if (!K.shown(p, 'dayHealth')) return A;
    // Pas : ceux d'aujourd'hui seulement ; sinon « Mettre à jour » (raccourci Santé en 1 toucher).
    const goal = K.cardio.stepGoal(p), sd = p.health && p.health.series && p.health.series.steps, sv = sd && sd[d] != null ? sd[d] : null;
    const at0 = p.health && p.health.importedAt ? new Date(p.health.importedAt) : null;
    const at = at0 && !isNaN(at0) && at0.getFullYear() + '-' + String(at0.getMonth() + 1).padStart(2, '0') + '-' + String(at0.getDate()).padStart(2, '0') === d ? at0 : null;
    const prev = sd && sd[K.nutrition.addDays(d, -1)];
    A.push({ k: 'pas', l: 'Pas', col: 'var(--d-pas)', js: 'K.health.quickUpdate()', v: sv != null ? Math.round(sv).toLocaleString('fr-FR') : null, n: sv, u: '', frac: sv ? sv / goal : 0,
      cv: sv != null ? (sv >= 1000 ? ui.fmtNum(sv / 1000, 1) + ' k' : String(Math.round(sv))) : null, cu: 'pas',
      done: sv >= goal, sub: sv != null ? (sv >= goal ? 'objectif atteint' : 'sur ' + goal.toLocaleString('fr-FR')) + (at ? ' · ' + at.getHours() + ' h ' + String(at.getMinutes()).padStart(2, '0') : '') : prev != null ? 'hier ' + Math.round(prev).toLocaleString('fr-FR') : 'depuis Santé',
      ssub: sv != null ? (sv >= goal ? 'atteint' : 'sur ' + (goal / 1000) + ' k') : 'Santé', good: sv >= goal,
      empty: { ico: 'refresh-cw', t: 'Mettre à jour' }, aria: sv != null ? 'Pas : ' + Math.round(sv) + ' sur ' + goal + '. Mettre à jour depuis Santé' : 'Mettre à jour mes pas depuis Santé' });
    // Sommeil (nuit dernière, import Santé)
    const sl = K.health.latest(p, 'sleep', 2), T = K.sleep.TARGET;
    A.push({ k: 'som', l: 'Sommeil', col: 'var(--d-som)', js: sl ? 'K.sleep.open()' : 'K.health.openImport()', v: sl ? ui.fmtNum(sl.v, 1) : null, n: sl ? sl.v : null, dec: 1, u: 'h', frac: sl ? sl.v / T : 0,
      done: sl && sl.v >= T, sub: sl ? (sl.v >= T ? T + ' h : atteint' : 'objectif ' + T + ' h') : 'depuis Santé', ssub: sl ? (sl.v >= T ? 'atteint' : 'sur ' + T + ' h') : 'Santé', good: sl && sl.v >= T,
      empty: { ico: 'refresh-cw', t: 'Importer' }, aria: sl ? 'Sommeil : ' + ui.fmtNum(sl.v, 1) + ' heures' : 'Importer mon sommeil depuis Santé' });
    return A;
  },
  /* Anneau coloré (même principe que K.ui.ring, couleur au choix, coche quand c'est atteint). */
  _ring(z, w, frac, col, check) {
    const f = Math.max(0, Math.min(1, frac || 0)), r = (z - w) / 2, c = 2 * Math.PI * r, m = z / 2;
    return '<svg width="' + z + '" height="' + z + '" viewBox="0 0 ' + z + ' ' + z + '" aria-hidden="true"><circle cx="' + m + '" cy="' + m + '" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="' + w + '"/>'
      + (f > 0 ? '<circle cx="' + m + '" cy="' + m + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(1) + '" transform="rotate(-90 ' + m + ' ' + m + ')"/>' : '')
      + (check ? '<path d="M' + (m - 6) + ' ' + (m + 0.5) + 'l4 4 8-8" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</svg>';
  },
  _spark(vals, col) {
    if (!vals || vals.length < 3) return '';
    const W = 64, H = 34, mn = Math.min(...vals), mx = Math.max(...vals), sx = W / (vals.length - 1);
    const pts = vals.map((v, i) => [Math.round(i * sx * 10) / 10, Math.round((4 + (H - 8) * (1 - (v - mn) / (mx - mn || 1))) * 10) / 10]);
    const l = pts[pts.length - 1];
    return '<svg class="gt-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.map((q) => q.join(',')).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + l[0] + '" cy="' + l[1] + '" r="3.2" fill="' + col + '"/></svg>';
  },
  ringView(p) { return p.ringView === 'classic' ? 'classic' : 'detail'; },
  rings(p) {
    const d = K.ui.today(), esc = K.ui.esc, M = K.motion;
    const ck = (x) => x.n != null && M ? M.attrs(p.id + '|' + d + '|' + x.k, x.n, x.dec, '') : '';
    const A = this.ringData(p);
    if (this.ringView(p) === 'classic') {
      return '<div class="r4' + (A.length < 4 ? ' n' + A.length : '') + '">' + A.map((x) => '<button type="button" class="rt" data-ringbox aria-label="' + esc(x.aria) + '" onclick="' + x.js + '"><span class="rt-r">' + this._ring(64, 6, x.frac, x.col)
        + '<span class="rt-in">' + (x.v == null ? '<span class="rt-plus">' + K.icon(x.empty ? x.empty.ico : 'plus') + '</span>' : '<b class="num"' + (x.cv ? '' : ck(x)) + '>' + esc(x.cv || x.v) + '</b>' + (x.cu || x.u ? '<small>' + esc(x.cu || x.u) + '</small>' : '')) + '</span></span>'
        + '<span class="rt-l">' + x.l + '</span>' + (x.ssub ? '<span class="rt-s' + (x.good ? ' good' : '') + '">' + esc(x.ssub) + '</span>' : '') + '</button>').join('') + '</div>';
    }
    return '<div class="g4' + (A.length === 3 ? ' n3' : '') + '">' + A.map((x) => {
      const right = x.v == null ? '' : x.spark ? this._spark(x.spark, x.col) : '<span class="gt-r">' + this._ring(46, 6, x.frac, x.col, x.done) + '</span>';
      return '<button type="button" class="gt' + (x.v == null ? ' empty' : '') + (x.v != null && x.spark && x.spark.length >= 3 ? ' sp' : '') + '" data-ringbox aria-label="' + esc(x.aria) + '" onclick="' + x.js + '"><span class="gt-l"><i style="background:' + x.col + '"></i>' + x.l + '</span>'
        + (x.v == null ? '<span class="gt-v">' + K.icon(x.empty.ico) + x.empty.t + '</span>' : '<span class="gt-v"><span class="num"' + ck(x) + '>' + esc(x.v) + '</span>' + (x.u ? '<small>' + x.u + '</small>' : '') + '</span>')
        + right + '<span class="gt-s' + (x.good ? ' good' : '') + '">' + esc(x.sub) + '</span></button>';
    }).join('') + '</div>';
  },

  /* ---------- Pesée (feuille, + / − avec appui long) ---------- */
  openWeight() {
    const p = K.profiles.active();
    const log = p.weightLog;
    const todayE = log.find((e) => e.date === K.ui.today());
    const last = log[log.length - 1];
    this._wt = todayE ? todayE.kg : last ? last.kg : p.weight;
    const prev = log.filter((e) => e.date < K.ui.today()).pop();
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Pesée du matin</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="weigh">'
      + '<button type="button" class="dial-btn" aria-label="Moins 100 g" data-d="-0.1" onclick="K.tabs.today.stepWeight(-0.1)">' + K.icon('minus') + '</button>'
      + '<div><span class="num weigh-v" id="todayWt">' + K.ui.fmtKg(this._wt) + '</span><span class="weigh-u">kg</span></div>'
      + '<button type="button" class="dial-btn" aria-label="Plus 100 g" data-d="0.1" onclick="K.tabs.today.stepWeight(0.1)">' + K.icon('plus') + '</button></div>'
      + (prev ? '<p class="note" style="text-align:center;margin:0 0 14px;">Précédente : ' + K.ui.fmtKg(prev.kg) + ' kg le ' + K.ui.fmtDate(prev.date).slice(0, 5) + '</p>' : '')
      + '<button type="button" class="btn-primary btn-big" onclick="K.tabs.today.saveWeight()">' + (todayE ? 'Mettre à jour' : 'Noter') + '</button>'
      + '<p class="note">À jeun, après les toilettes. Maintiens + ou − pour aller plus vite. Une pesée isolée varie de ±1 kg : regarde la moyenne.</p>');
    this.holdButtons('.weigh .dial-btn', (b) => this.stepWeight(Number(b.dataset.d)));
  },
  stepWeight(delta) {
    this._wt = Math.min(K.LIMITS.weight[1], Math.max(K.LIMITS.weight[0], Math.round((this._wt + delta) * 10) / 10));
    const el = document.getElementById('todayWt');
    if (el) el.textContent = K.ui.fmtKg(this._wt);
  },
  saveWeight() {
    const p = K.profiles.active();
    K.profiles.logWeight(p.id, this._wt, K.ui.today());
    this._wt = null;
    K.ui.haptic();
    K.ui.closeSheet();
    K.ui.toast('Pesée notée');
    K.app.render();
  },
  /* Appui long sur un bouton : répète l'action. */
  holdButtons(sel, fn) {
    document.querySelectorAll(sel).forEach((b) => {
      let t = null, iv = null;
      const stop = () => { clearTimeout(t); clearInterval(iv); };
      b.addEventListener('pointerdown', () => { t = setTimeout(() => { iv = setInterval(() => fn(b), 80); }, 400); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
    });
  },

  /* ---------- Semaine ---------- */
  weekCard(p, prog) {
    const esc = K.ui.esc;
    const monday = K.cycle.monday(K.ui.today());
    const wd = this.weekday();
    const doneDays = new Set(p.sessions.filter((s) => s.date >= monday).map((s) => s.date));
    const cells = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const date = K.nutrition.addDays(monday, i);
      const plan = prog.days.find((d) => d.weekday === i && d.exercises.length);
      const done = doneDays.has(date);
      const cls = done ? 'done' : plan ? (i < wd ? 'missed' : 'planned') : 'off';
      // v0.28 : cœur sous les jours de cardio (prévu ou noté ; plein si fait).
      const cDone = K.perso && K.perso.day ? K.perso.day(p, date).list.length > 0 : false;
      const cPlan = K.perso && K.perso.isCardioDay ? K.perso.isCardioDay(p, i) : false;
      const heart = cDone || cPlan ? '<span class="wd-cardio' + (cDone ? ' on' : '') + '" title="' + (cDone ? 'Cardio fait' : 'Cardio prévu') + '">' + K.icon('heart-pulse') + '</span>' : '';
      return '<div class="wd ' + cls + (i === wd ? ' today' : '') + (plan && plan.editedBy === 'coach' && !done ? ' ai' : '') + '" style="--i:' + i + '" title="' + esc(plan ? plan.name + (plan.editedBy === 'coach' ? ' (modifiée par le coach IA)' : '') : 'Repos') + '"><span class="wd-l">' + K.program.WEEKDAYS[i].slice(0, 1) + '</span><span class="wd-n num">' + this.dateParts(date).day + '</span>'
        + '<i>' + (done ? K.icon('check') : plan ? esc(K.program.abbr(plan.name)) : '') + '</i>' + heart + '</div>';
    }).join('');
    const nDone = p.sessions.filter((s) => s.date >= monday).length;
    const nPlan = prog.days.filter((d) => d.exercises.length).length;
    const a = this.dateParts(monday), b = this.dateParts(K.nutrition.addDays(monday, 6));
    const range = a.month === b.month ? a.day + ' au ' + b.day + ' ' + b.month : a.day + ' ' + a.month + ' au ' + b.day + ' ' + b.month;
    // v0.18.7 : semaine complète = badge ; la 1re fois, les pastilles se remplissent une à une.
    const full = nPlan > 0 && nDone >= nPlan;
    const fete = full && K.motion && K.motion.once('semaine_' + p.id + '_' + monday) && !K.motion.reduced();
    return '<div class="week-card' + (fete ? ' wk-anim' : '') + '"><div class="week-head"><span>Ma semaine <b class="num">' + nDone + '/' + nPlan + '</b>'
      + (full ? '<span class="wk-full">' + K.icon('check') + 'Complète</span>' : '<span class="week-range">' + range + '</span>') + '</span>'
      + '<button type="button" class="link-btn" onclick="K.tabs.today.openReview()">Bilan</button></div>'
      + '<div class="week-strip">' + cells + '</div></div>';
  },

  /* ---------- Conseil du jour ---------- */
  tip(p) {
    const d = K.ui.today();
    const n = Math.floor(Date.UTC(...d.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 864e5);
    const pains = K.program.prefs(p).pains;
    let tip = this.TIPS[n % this.TIPS.length];
    if (pains.length && n % 3 === 0) tip = K.program.PAINS[pains[n % pains.length]].label + ' : ' + K.program.PAINS[pains[n % pains.length]].tip;
    return tip;
  },

  /* ---------- Bilan de la semaine ---------- */
  openReview(monday) {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const ui = K.ui;
    const m = monday || K.review.weekFor();
    const r = K.review.build(p, m);
    p.reviewSeen = K.review.weekFor();
    K.db.save();
    const box = (v, l) => '<div class="macro-box"><div class="macro-val">' + v + '</div><div class="macro-lbl">' + l + '</div></div>';
    const sign = (v, u) => (v > 0 ? '+' : '') + ui.fmtNum(v, 1) + (u || '');
    // Petit écran : 2 records au lieu de 3 pour que tout tienne sans défiler.
    const nRec = window.innerHeight < 740 ? 2 : 3;
    // Seulement les mesures notées cette semaine (pas de cases vides « — »).
    const meas = [];
    if (r.weight) meas.push(box(ui.fmtKg(r.weight.avg) + ' kg', 'poids moyen' + (r.weight.delta != null ? ' (' + sign(r.weight.delta, ' kg') + ')' : ' · ' + r.weight.n + ' pesée' + (r.weight.n > 1 ? 's' : ''))));
    if (r.waist) meas.push(box(ui.fmtNum(r.waist.v) + ' cm', 'tour de taille' + (r.waist.delta != null ? ' (' + sign(r.waist.delta, ' cm') + ')' : '')));
    if (r.nutri) meas.push(box(r.nutri.kcal + ' / ' + r.nutri.tKcal, 'kcal / jour (' + r.nutri.days + ' j notés)'), box(r.nutri.prot + ' / ' + r.nutri.tProt + ' g', 'protéines / jour'));
    const missing = [!r.weight && 'poids', !r.waist && 'tour de taille', !r.nutri && 'repas'].filter(Boolean);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Bilan de la semaine</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet();K.app.render()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Du ' + ui.fmtDate(r.monday).slice(0, 5) + ' au ' + ui.fmtDate(r.end).slice(0, 5)
      + (r.cycle ? ' · cycle ' + r.cycle.n + ', semaine ' + r.cycle.week + ' (' + esc(r.cycle.label) + ')' : '') + '</p>'
      + '<div class="grid-3">' + box(r.sessions + '/' + r.planned, 'séances') + box(r.sets, 'séries') + box(r.minutes + ' min', 'entraînement') + '</div>'
      + (r.records.length ? '<div class="label-xs" style="margin:10px 0 2px;color:var(--green);">Records (1RM estimé)</div>'
        + r.records.slice(0, nRec).map((x) => '<div class="rv-rec"><span>' + esc(x.name) + '</span><span class="mono"><b>' + ui.fmtNum(x.e1rm) + ' kg</b> <span class="note" style="margin:0;">(' + ui.fmtNum(x.prev) + ')</span></span></div>').join('')
        + (r.records.length > nRec ? '<div class="note" style="margin:2px 0 0;">+ ' + (r.records.length - nRec) + ' autre' + (r.records.length > nRec + 1 ? 's' : '') + ' (onglet Progrès)</div>' : '') : '')
      + (meas.length ? '<div class="rv-grid" style="margin-top:10px;">' + meas.join('') + '</div>' : '')
      + (missing.length ? '<div class="note" style="margin:6px 0 0;">Non noté cette semaine : ' + missing.join(', ') + '.</div>' : '')
      + '<div class="rationale-box rv-actions"><strong>3 actions pour la semaine</strong>' + r.actions.map((a, i) => '<div>' + (i + 1) + '. ' + esc(a) + '</div>').join('') + '</div>'
      + '<div class="rv-btns"><button type="button" class="btn-secondary" onclick="K.tabs.today.openReview(\'' + K.nutrition.addDays(m, -7) + '\')">' + K.icon('chevron-left') + 'Semaine préc.</button>'
      + '<button type="button" class="btn-primary" onclick="closeSheet();K.app.render()">Fermer</button></div>', { tall: true });
  }
};
