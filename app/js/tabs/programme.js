/* ============================================================================
   Kinetiks — ONGLET PROGRAMME
   Affiche le programme généré par K.program (engine/program.js) et permet
   de l'adapter : remplacer, déplacer, supprimer ou ajouter un exercice.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.programme = {
  /* Récap du profil sur une seule ligne (touche = ouvrir le profil). Précautions et
     modifications à part, en petit, seulement s'il y en a. */
  summary(p, prog) {
    const esc = K.ui.esc;
    const short = (s) => String(s || '').split(' (')[0];
    const EQ = { salle_complete: 'Salle', halteres_banc: 'Haltères & banc', poids_corps: 'Poids du corps' };
    const parts = [short(K.OPTIONS.style[p.style]), p.freq + '×/sem', short(K.OPTIONS.level[p.level]), EQ[p.equip] || short(K.OPTIONS.equip[p.equip])];
    const extra = [];
    const pains = K.program.prefs(p).pains.map((k) => K.program.PAINS[k].label.toLowerCase());
    if (pains.length) extra.push('Précautions : ' + pains.join(', '));
    if (prog.customized) extra.push('modifié par toi');
    return '<button type="button" class="prog-sum" aria-label="Mes réglages : ' + esc(parts.join(', ')) + '. Modifier dans le profil" onclick="switchTab(\'profil\')">'
      + '<span class="prog-sum-txt"><b>' + esc(parts[0]) + '</b><span>' + parts.slice(1).map(esc).join('<i> · </i>') + '</span></span>'
      + K.icon('chevron-right') + '</button>'
      + (extra.length ? '<p class="note prog-sum-extra">' + esc(extra.join(' · ')) + '</p>' : '');
  },

  rename(di) {
    const p = K.profiles.active();
    const d = p.program && p.program.days[di];
    if (!d) return;
    const v = window.prompt('Nom de cette séance (vide = nom proposé) :', d.name);
    if (v === null) return;
    K.program.rename(p, di, v);
    K.db.save();
    K.ui.toast('Séance renommée.');
    K.app.render();
  },

  /* Crée le programme s'il n'existe pas encore. */
  ensure(p) {
    if (!p.program || !Array.isArray(p.program.days) || !p.program.days.length) {
      p.program = K.program.generate(p);
      K.db.save();
    }
    return p.program;
  },

  /* Jour affiché : celui choisi, sinon aujourd'hui si c'est un jour d'entraînement, sinon le premier. */
  dayIndex(prog) {
    if (K.state.selectedDay != null && K.state.selectedDay < prog.days.length) return K.state.selectedDay;
    const today = (new Date().getDay() + 6) % 7; // 0 = lundi
    const wdOf = this._wd(prog);
    const i = prog.days.findIndex((d) => wdOf(d) === today);
    return i >= 0 ? i : 0;
  },

  /* Jour de la semaine réellement suivi (séance déplacée cette semaine, v0.18.2). */
  _wd(prog) {
    const p = K.profiles.active(), eff = p && K.tweaks ? K.tweaks.effective(p) : null;
    const m = {}; if (eff && eff !== prog && eff.days) eff.days.forEach((d) => { m[d.id] = d.weekday; });
    return (d) => (m[d.id] != null ? m[d.id] : d.weekday);
  },
  fmtRest(sec) {
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  },

  /* Onglets de séance sur toute la largeur : 1 ligne jusqu'à 4, puis 3+2, 3+3, 4+3. */
  pillRows(pills) {
    const n = pills.length;
    const split = n <= 4 ? [n] : n === 5 ? [3, 2] : n === 6 ? [3, 3] : [4, n - 4];
    let i = 0;
    return '<div class="day-rows">' + split.map((c) => '<div class="day-row">' + pills.slice(i, (i += c)).join('') + '</div>').join('') + '</div>';
  },
  /* « Lun. 7 » : jour de la semaine + date de la prochaine fois (aujourd'hui compris). */
  dayLabel(weekday) {
    const NOMS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];
    const today = K.ui.today();
    const wd = (new Date(today + 'T12:00:00').getDay() + 6) % 7;
    const d = new Date(K.nutrition.addDays(today, (weekday - wd + 7) % 7) + 'T12:00:00');
    return NOMS[weekday] + ' ' + d.getDate();
  },
  render(p) {
    const esc = K.ui.esc;
    const prog = this.ensure(p);
    // v0.37 : Programme / Calendrier des séances.
    const top = K.calUi.tabs(K.state.trainView === 'cal' ? 'cal' : 'prog');
    if (K.state.trainView === 'cal') return top + K.calUi.render(p);
    const di = this.dayIndex(prog);
    const day = prog.days[di];
    const outdated = prog.basis !== K.program.basis(p);

    const wdOf = this._wd(prog);
    // v0.37 : dans l'ordre des dates affichées (la prochaine séance d'abord).
    const nowWd = (new Date().getDay() + 6) % 7, inDays = (d) => (wdOf(d) - nowWd + 7) % 7;
    const pills = prog.days.map((d, i) => ({ d, i })).sort((a, b) => inDays(a.d) - inDays(b.d)).map(({ d, i }) =>
      '<button type="button" class="day-pill day-pill-2' + (i === di ? ' active' : '') + '" onclick="K.app.selectDay(' + i + ')">'
      + '<b>' + this.dayLabel(wdOf(d)) + '</b><small>' + esc(d.name) + '</small></button>');

    let html = ''
      + top
      + this.summary(p, prog)
      + K.tweaksUI.programmeBanner(p);

    if (outdated) {
      html += '<div class="rationale-box"><strong>Ton profil a changé</strong> (objectif, niveau, fréquence ou matériel). '
        + 'Le programme ci-dessous correspond aux anciens réglages.'
        + '<div style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.programme.regenerate()">Mettre à jour le programme</button></div></div>';
    }

    const gain = outdated ? '' : this.gainText(p);
    if (gain) {
      html += '<div class="rationale-box"><strong>Un programme amélioré</strong>' + gain
        + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.programme.regenerate()">Passer au nouveau</button>'
        + '<button type="button" class="btn-secondary" onclick="K.tabs.programme.keepEngine()">Garder le mien</button></div></div>';
    }

    const dpv = K.tabs.today.preview(p, day, K.program.prefs(p).minutes); // durée réelle (temps disponible, cardio)
    html += this.pillRows(pills)
      + '<div class="card" style="padding:14px 16px;">'
      +   '<div class="card-header" style="margin-bottom:4px;"><div style="min-width:0;flex:1;"><div style="font-weight:700;font-size:17px;">' + esc(day.name)
      +   ' <button type="button" class="link-btn rename-btn" aria-label="Renommer cette séance" onclick="K.tabs.programme.rename(' + di + ')">' + K.icon('pencil') + '</button></div>'
      +   '<div class="prog-meta"><b class="num">~' + dpv.est + ' min</b> · ' + dpv.items.length + ' exercices</div>'
      +   '<div class="run-mus prog-mus">' + String(day.focus || '').split(/\s*[,·+]\s*/).filter(Boolean).slice(0, 4).map((x) => '<span>' + esc(x.replace(/^./, (c) => c.toUpperCase())) + '</span>').join('') + '</div></div>'
      +   '</div>'
      +   (dpv.fit ? '<p class="note" style="margin:6px 0 0;">Raccourcie pour tenir en ' + dpv.fit.minutes + ' min, échauffement compris (complète : ~' + dpv.full + ' min). Réglage : ton profil → Mes préférences.</p>' : '')
      +   (day.adapted ? '<p class="note" style="margin:6px 0 0;">Séance complétée avec des exercices sans risque pour tes douleurs (ton profil → Mes préférences).</p>' : '')
      +   '<details class="why"><summary>Pourquoi ce programme ?</summary>'
      +     '<p>' + esc(prog.why) + '</p><p>' + esc(K.program.STYLE_WHY[p.style]) + '</p>'
      +     '<p><b>RIR</b> = répétitions en réserve : avec « RIR 1-2 », arrête la série quand tu pourrais encore en faire 1 ou 2. '
      +     '« RIR 0 » = jusqu\'à l\'échec.</p>'
      +     '<p>Toutes les 5 à 6 semaines, ou si la fatigue s\'accumule : une semaine allégée (moitié des séries, mêmes charges).</p>'
      +   '</details>'
      +   (day.exercises.length
        ? '<button type="button" class="btn-primary" style="width:100%;margin-top:12px;" onclick="' + (p.activeSession ? 'switchTab(\'seance\')' : 'K.tabs.seance.start(' + di + ')') + '">'
          + K.icon('play') + (p.activeSession ? 'Reprendre la séance en cours' : 'Démarrer cette séance') + '</button>'
        : '')
      + '</div>';

    // v0.24 : le rappel (PPL 4 jours) est recomposé selon la semaine : on montre celui de cette semaine, sans retouche.
    const rap = day.template === 'rappel' && K.tweaks ? K.tweaks.effective(p).days.find((d) => d.id === day.id) : null;
    if (rap) {
      html += '<div class="rationale-box"><strong>Séance de rappel</strong><br>Composée à chaque fois selon ta semaine : la séance pas faite, sinon les muscles les moins travaillés.'
        + (rap.rappel ? '<br>' + esc(rap.rappel.why) : '') + '</div>';
      html += '<div class="ex-list">' + rap.exercises.map((it, i) => this.exerciseCard(p, di, it, i, rap.exercises.length, true)).join('') + '</div>';
    } else {
      // v0.27 : sans poignée, une astuce dit qu'on peut déplacer (jusqu'au 1er déplacement ou « Compris »).
      if (day.exercises.length > 1 && !this.hintSeen()) html += '<div class="drag-hint" id="dragHint">' + K.icon('grip-vertical') + '<span>Appui long sur un exercice pour le déplacer.</span><button type="button" class="link-btn" onclick="K.tabs.programme.hintDone(true)">Compris</button></div>';
      html += '<div class="ex-list" data-drag="prog" data-drag-press="1" data-arg="' + di + '">' + day.exercises.map((it, i) => this.exerciseCard(p, di, it, i, day.exercises.length)).join('') + '</div>';
      html += '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:14px;" onclick="K.tabs.programme.openAdd(' + di + ')">' + K.icon('plus') + 'Ajouter un exercice</button>';
    }

    html += (K.mineUi ? K.mineUi.card(p) : '') + (K.cardioUi ? K.cardioUi.trainCard(p) : '') + this.volumeCard(p, prog); // v0.27 : Mes séances
    html += K.tabs.seance.timerCard();

    html += '<div class="btn-stack"><div class="btn-pair"><button type="button" class="btn-secondary" aria-label="Partager le programme" onclick="K.progShare.share()">' + K.icon('share') + 'Partager</button><button type="button" class="btn-secondary" aria-label="Régénérer le programme" onclick="K.tabs.programme.regenerate(true)">' + K.icon('rotate-ccw') + 'Régénérer</button></div><button type="button" class="btn-secondary" onclick="K.calendar.open()">' + K.icon('calendar') + 'Ajouter à mon agenda</button></div>'
      + '';
    return html;
  },

  exerciseCard(p, di, it, i, count, ro) {
    const esc = K.ui.esc;
    const ex = this.exOf(it);
    if (!ex) {
      return '<div class="exo-card"><div class="error-box">Exercice inconnu (' + esc(it.exId) + ').</div>'
        + '<button type="button" class="btn-danger" onclick="K.tabs.programme.remove(' + di + ',' + i + ')">Retirer</button></div>';
    }
    const gfOn = K.gymfit.enabled();
    const roleLabel = { M: 'Principal', S: 'Secondaire', A: 'Accessoire', power: 'Explosif' }[it.role] || '';
    const roleClass = it.role === 'M' ? 'tag-accent' : it.role === 'power' ? 'tag-green' : '';
    const reps = it.min === it.max ? String(it.min) : it.min + '-' + it.max;
    const unit = it.unit === 's' ? ' s' : ' reps';
    const muscles = ex.gfGroups
      ? ex.gfGroups.slice(0, 3).map((g) => '<span class="tag">' + esc(g) + '</span>').join('') + '<span class="tag tag-green">GymFit</span>'
      : ex.m.map((m) => '<span class="tag">' + esc(K.MUSCLES[m]) + '</span>').join('');
    // v0.27 : carte dépliable. Fermée = dessin, nom, séries ; ouverte = réglages et actions.
    // Technique, échauffement et progression sont dans la fiche du mouvement. Ordre : glisser la poignée.
    const open = K.state.openEx === di + ':' + i;
    const name = esc(ex.n);
    const lead = K.exById[it.exId] ? '<span class="exf-thumb">' + K.exImages.thumb(it.exId, 68, false) + '<span class="exf-num">' + (i + 1) + '</span></span>' : '<div class="exo-num">' + (i + 1) + '</div>';
    const sch = '<b>' + it.sets + ' × ' + reps + '</b>' + (it.unit === 's' ? ' s' : '') + ' · repos ' + this.fmtRest(it.rest);
    return '<div class="exo-card exo-fold' + (open ? ' open' : '') + '" data-drag-i="' + i + '">'
      +   '<div class="exf-top">'
      +     '<button type="button" class="exf-head" aria-expanded="' + open + '" onclick="K.tabs.programme.fold(this,\'' + di + ':' + i + '\')">'
      +       lead
      +       '<span class="exf-info"><span class="exf-name">' + name + '</span><span class="exf-sch">' + sch + (it.role === 'M' ? ' <span class="exf-role">' + roleLabel + '</span>' : '') + '</span></span>'
      +     '</button>'
      +   '</div>'
      +   '<div class="exf-body">'
      +     (ro ? '<div class="scheme-line mono"><b>' + it.sets + ' × ' + reps + '</b>' + unit + ' · repos ' + this.fmtRest(it.rest) + ' · RIR ' + esc(it.rir) + '</div>'
        : '<button type="button" class="scheme-line scheme-btn mono" aria-label="Régler séries, répétitions et repos" onclick="K.tabs.programme.openTune(' + di + ',' + i + ')"><span><b>' + it.sets + ' × ' + reps + '</b>' + unit
        +   ' · repos ' + this.fmtRest(it.rest) + ' · RIR ' + esc(it.rir) + '</span>' + K.icon('pencil') + '</button>')
      +     '<div class="tag-row" style="margin-bottom:10px;"><span class="tag ' + roleClass + '">' + roleLabel + '</span>' + muscles + '</div>'
      +     '<div class="exf-bar' + (ro ? ' ro' : '') + '">'
      +       '<button type="button" class="btn-secondary" onclick="K.timer.start(' + it.rest + ')">' + K.icon('timer') + 'Repos ' + this.fmtRest(it.rest) + '</button>'
      +       (ro ? '' : '<button type="button" class="btn-secondary" onclick="K.tabs.programme.openSwap(' + di + ',' + i + ')">' + K.icon('repeat') + 'Changer</button>'
      +       '<button type="button" class="btn-secondary exf-del" aria-label="Retirer ' + name + '" onclick="K.tabs.programme.remove(' + di + ',' + i + ')">' + K.icon('trash-2') + 'Retirer</button>')
      +     '</div>'
      +     (K.exById[it.exId] ? '<button type="button" class="btn-link exf-how" onclick="K.tabs.programme.openHow(' + di + ',' + i + ',' + (ro ? 1 : 0) + ')">' + K.icon('info') + 'Technique et progression</button>' : '')
      +     (gfOn ? '<button type="button" class="link-btn" onclick="K.tabs.programme.openFiche(' + di + ',' + i + ')">Fiche détaillée GymFit</button>' : '')
      +   '</div>'
      + '</div>';
  },

  // Ouvre / ferme une carte (une seule ouverte à la fois), sans tout redessiner.
  fold(btn, key) {
    const open = K.motion.foldCard(btn.closest('.exo-fold'));
    K.state.openEx = open ? key : null;
  },

  // Fiche du mouvement + échauffement (exercice principal) + comment progresser.
  openHow(di, i, ro) {
    const p = K.profiles.active();
    let it;
    if (ro && K.tweaks) { const d = K.tweaks.effective(p).days.find((x) => x.id === this._day(di).day.id); it = d && d.exercises[i]; }
    else it = this._day(di).day.exercises[i];
    if (!it) return;
    K.exImages.open(it.exId, false, this.howHtml(p, it));
  },
  howHtml(p, it) {
    const esc = K.ui.esc;
    return (it.role === 'M' ? '<div class="pro-cue-box exd-cue"><div class="label-xs" style="color:var(--accent-ink);margin-bottom:2px;">Échauffement</div><div>2-3 séries montantes (~50 %, 70 %, 85 % de la charge) avant les séries de travail.</div></div>' : '')
      + '<details class="why exd-why"><summary>Comment progresser</summary><p>' + esc(K.program.progressionText(p, it)) + '</p></details>';
  },

  volumeCard(p, prog) {
    const vol = K.program.weeklyVolume(prog);
    const order = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos'];
    const hyper = ['hypertrophie', 'powerbuilding', 'perte_gras'].includes(p.style);
    const max = Math.max(22, ...order.map((m) => vol[m] || 0));
    const rows = order.map((m) => {
      const v = vol[m] || 0;
      const low = hyper && v < 10 && m !== 'mollets' && m !== 'abdos';
      const val = String(v).replace('.', ',');
      return '<div class="vol-row"><span class="vol-name">' + K.MUSCLES[m] + '</span>'
        + '<span class="vol-track">'
        +   (hyper ? '<span class="vol-zone" style="left:' + (10 / max * 100) + '%;width:' + (10 / max * 100) + '%;"></span>' : '')
        +   '<span class="vol-bar' + (low ? ' low' : '') + '" style="width:' + Math.min(100, v / max * 100) + '%;"></span>'
        + '</span><span class="vol-val mono">' + val + '</span></div>';
    }).join('');
    return '<div class="card"><div class="label-xs">Séries par muscle et par semaine</div>' + rows
      + '<p class="note">' + (hyper
        ? 'Zone claire = 10 à 20 séries, le repère le plus documenté pour la prise de muscle. Muscle secondaire compté pour une demi-série.'
        : 'Muscle principal = 1 série, muscle secondaire = ½ série.') + '</p></div>';
  },

  nutritionCard(p) {
    const t = K.nutrition.targets(p);
    const box = (v, l) => '<div class="macro-box"><div class="macro-val">' + v + '</div><div class="macro-lbl">' + l + '</div></div>';
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Repères nutrition / jour</div><span class="tag">' + K.ui.esc(t.goal) + '</span></div>'
      + '<div class="grid-4">' + box(t.kcal, 'kcal') + box(t.protein + ' g', 'protéines') + box(t.carbs + ' g', 'glucides') + box(t.fat + ' g', 'lipides') + '</div>'
      + '<p class="note">Estimation à ±10-15 %. Le vrai juge, c\'est ta balance : moyenne sur 2-3 semaines, puis ajuste de 100-200 kcal. '
      + 'Ce n\'est pas un avis médical.</p></div>';
  },

  /* Exercice affichable : de la base locale, ou ajouté depuis GymFit (it.gf). */
  exOf(it) {
    if (K.exById[it.exId]) return K.exById[it.exId];
    if (it.gf) return { id: it.exId, n: it.gf.name, m: [], m2: [], cue: '', k: 'gf', gfGroups: it.gf.groups || [] };
    return null;
  },

  /* Après affichage : charge les schémas de muscles GymFit des cartes visibles. */
  mounted() {
    if (!K.gymfit.enabled()) return;
    const p = K.profiles.active();
    const plates = document.querySelectorAll('.anatomy-plate[data-gf-idx]');
    let warned = false;
    plates.forEach((plate) => {
      const it = p.program.days[+plate.dataset.gfDay].exercises[+plate.dataset.gfIdx];
      if (!it) return;
      K.gymfit.match(it)
        .then((m) => K.gymfit.heatmapUrl(m.id))
        .then((url) => {
          if (!plate.isConnected) return;
          plate.querySelector('.plate-msg').remove();
          const img = document.createElement('img');
          img.alt = 'Muscles sollicités';
          img.src = url;
          plate.appendChild(img);
        })
        .catch((e) => {
          if (!plate.isConnected) return;
          const msg = plate.querySelector('.plate-msg');
          if (msg) { msg.textContent = '!'; msg.title = e.message; }
          if (!warned && e.code !== 'not_found') { warned = true; K.ui.toast(e.message, 4000); }
        });
    });
  },

  _list(v) {
    if (!v) return [];
    const arr = Array.isArray(v) ? v : [v];
    return arr.map((x) => typeof x === 'string' ? x : (x && (x.description || x.text || x.name || x.commonName)) || '').filter(Boolean);
  },

  async openFiche(di, i) {
    const esc = K.ui.esc;
    const { day } = this._day(di);
    const it = day.exercises[i];
    const ex = this.exOf(it);
    const head = '<div class="card-header"><div class="section-title" style="margin:0;">' + esc(ex ? ex.n : '') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>';
    K.ui.openSheet(head + '<p class="note">Chargement de la fiche GymFit…</p>');
    try {
      const m = await K.gymfit.match(it);
      const [d, img] = await Promise.all([K.gymfit.details(m.id), K.gymfit.heatmapUrl(m.id).catch(() => null)]);
      if (!document.getElementById('sheetBackdrop').classList.contains('open')) return;
      const muscles = (arr) => this._list((arr || []).map((x) => x && (x.commonName || x.name))).map(esc).join(', ');
      const steps = (d.instructions || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
      const listHtml = (title, items) => items.length ? '<div class="label-xs" style="margin-top:12px;">' + title + '</div><ul class="gf-list">' + items.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '';
      const info = [d.difficulty, d.equipment, d.category, d.type].filter(Boolean).map((t) => '<span class="tag">' + esc(t) + '</span>').join('');
      K.ui.openSheet(head
        + (img ? '<div class="anatomy-plate" style="height:220px;margin-bottom:12px;cursor:default;"><img src="' + img + '" alt="Muscles sollicités"></div>' : '')
        + '<div class="tag-row" style="margin-bottom:10px;">' + info + '</div>'
        + (ex && ex.cue ? '<div class="pro-cue-box"><div class="label-xs" style="color:var(--accent-ink);">Consigne Kinetiks</div><div style="font-size:13px;">' + esc(ex.cue) + '</div></div>' : '')
        + (d.targetMuscles ? '<p style="font-size:13px;margin:6px 0;"><b>Muscles ciblés :</b> ' + muscles(d.targetMuscles) + '</p>' : '')
        + (d.secondaryMuscles && d.secondaryMuscles.length ? '<p style="font-size:13px;margin:6px 0;color:var(--text-2);"><b>Secondaires :</b> ' + muscles(d.secondaryMuscles) + '</p>' : '')
        + (d.description ? '<p style="font-size:13px;color:var(--text-2);">' + esc(d.description) + '</p>' : '')
        + listHtml('Exécution', this._list(steps))
        + listHtml('Conseils', this._list(d.tips))
        + listHtml('Erreurs fréquentes', this._list(d.mistakes))
        + '<p class="note">Contenu fourni par GymFit (en anglais). Exercice GymFit : « ' + esc(d.name || m.name) + ' ».'
        + (it.gf ? '' : ' <button type="button" class="link-btn" onclick="K.tabs.programme.openMatch(' + di + ',' + i + ')">Ce n\'est pas le bon exercice ?</button>')
        + '</p>');
    } catch (e) {
      K.ui.openSheet(head + '<div class="error-box">' + esc(e.message) + '</div>');
    }
  },

  async openMatch(di, i) {
    const esc = K.ui.esc;
    const it = this._day(di).day.exercises[i];
    K.ui.openSheet('<div class="section-title">Choisir la bonne fiche</div><p class="note">Recherche…</p>');
    try {
      const list = await K.gymfit.candidatesFor(it.exId);
      this._matchList = list;
      K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Choisir la bonne fiche</div>'
        + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
        + '<div class="card" style="padding:4px 14px;">' + (list.map((r, k) =>
          '<div class="list-row"><div><div style="font-weight:600;">' + esc(r.name) + '</div><div class="note" style="margin:0;">' + esc([r.equipment, r.difficulty].filter(Boolean).join(' · ')) + '</div></div>'
          + '<button type="button" class="btn-secondary" onclick="K.tabs.programme.setMatch(' + di + ',' + i + ',' + k + ')">Choisir</button></div>').join('')
          || '<p class="note">Aucun résultat.</p>') + '</div>');
    } catch (e) {
      K.ui.openSheet('<div class="error-box">' + esc(e.message) + '</div>');
    }
  },

  setMatch(di, i, k) {
    const it = this._day(di).day.exercises[i];
    const r = this._matchList && this._matchList[k];
    if (!r) return;
    K.gymfit.setMatch(it.exId, Object.assign({}, r, { manual: true }));
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Fiche GymFit mise à jour.');
  },

  _suggestTimer: null,
  gfSuggest(q, di) {
    clearTimeout(this._suggestTimer);
    const box = document.getElementById('gfResults');
    if (!box) return;
    if (String(q).trim().length < 2) { box.innerHTML = ''; return; }
    this._suggestTimer = setTimeout(async () => {
      box.innerHTML = '<p class="note">Recherche…</p>';
      try {
        const res = await K.gymfit.suggest(String(q).trim());
        this._gfResults = (res && res.results) || [];
        box.innerHTML = this._gfResults.map((r, k) =>
          '<button type="button" class="chip-btn" style="margin:0 6px 6px 0;" onclick="K.tabs.programme.addGf(' + di + ',' + k + ')">' + K.ui.esc(r.name) + '</button>').join('')
          || '<p class="note">Aucun résultat.</p>';
      } catch (e) {
        box.innerHTML = '<div class="error-box">' + K.ui.esc(e.message) + '</div>';
      }
    }, 350);
  },

  addGf(di, k) {
    const { p, day } = this._day(di);
    const r = this._gfResults && this._gfResults[k];
    if (!r) return;
    const exId = 'gf:' + String(r.slug || r.id).slice(0, 80);
    if (day.exercises.some((e) => e.exId === exId)) { K.ui.toast('Déjà dans la séance.'); return; }
    day.exercises.push(Object.assign({ exId, role: 'A', gf: { id: r.id || r.slug, name: String(r.name || '').slice(0, 80), groups: [r.equipment, r.category].filter(Boolean) } },
      K.program.scheme(p, 'A', { u: 'reps' })));
    K.ui.closeSheet();
    this._commit(r.name + ' ajouté.');
  },

  /* ---------- Actions ---------- */
  _day(di) {
    const p = K.profiles.active();
    return { p, day: p.program.days[di] };
  },
  _commit(msg) {
    K.profiles.active().program.customized = true;
    K.db.save();
    K.app.render();
    if (msg) K.ui.toast(msg);
  },

  // Astuce du glisser : vue une fois par téléphone (clé locale, rien dans le profil).
  hintSeen() { try { return localStorage.getItem('kinetiks_dragHint') === '1'; } catch (e) { return true; } },
  hintDone(tap) {
    try { localStorage.setItem('kinetiks_dragHint', '1'); } catch (e) { /* stockage plein */ }
    const h = document.getElementById('dragHint');
    if (h && tap) K.motion.collapse(h, () => h.remove()); else if (h) h.remove();
  },
  // v0.27 : glisser pour réordonner.
  drop(di, from, to) {
    this.hintDone();
    const { day } = this._day(Number(di));
    K.drag.reorder(day.exercises, from, to);
    K.state.openEx = null;
    this._commit();
  },

  move(di, i, dir) {
    const { day } = this._day(di);
    const j = i + dir;
    if (j < 0 || j >= day.exercises.length) return;
    [day.exercises[i], day.exercises[j]] = [day.exercises[j], day.exercises[i]];
    this._commit();
  },

  remove(di, i) {
    const { day } = this._day(di);
    if (day.exercises.length <= 1) { K.ui.toast('Garde au moins un exercice.'); return; }
    const p = K.profiles.active(), old = day.exercises.splice(i, 1)[0];
    if (!old) return;
    this._commit();
    K.ui.undo('Exercice retiré.', () => {
      if (!p.program || !p.program.days.includes(day)) { K.ui.toast('Le programme a changé : annulation impossible.'); return; }
      day.exercises.splice(Math.min(i, day.exercises.length), 0, old);
      K.db.save(); K.app.render();
    });
  },

  openSwap(di, i, once) {
    const { p, day } = this._day(di);
    const cur = K.exById[day.exercises[i].exId];
    const alts = K.program.alternatives(p, day, i, true);
    const esc = K.ui.esc;
    // Portée : « cette séance seulement » (par défaut) ou « pour toujours ».
    const canOnce = !!this._onceTarget(p, di, i);
    this._swapOnce = once === undefined ? canOnce : !!once && canOnce;
    const scope = canOnce
      ? '<div class="segmented" style="margin-bottom:10px;"><button type="button" class="' + (this._swapOnce ? 'active' : '') + '" onclick="K.tabs.programme.openSwap(' + di + ',' + i + ',true)">Cette séance</button>'
        + '<button type="button" class="' + (this._swapOnce ? '' : 'active') + '" onclick="K.tabs.programme.openSwap(' + di + ',' + i + ',false)">Pour toujours</button></div>'
      : '';
    const rows = alts.map((e) =>
      '<div class="list-row">' + K.exImages.thumb(e.id, 48, false) + '<div style="min-width:0;flex:1;"><div style="font-weight:600;">' + esc(e.n) + '</div>'
      + '<div class="note" style="margin:0;">' + e.m.map((m) => esc(K.MUSCLES[m])).join(', ') + ' · ' + '●'.repeat(e.s) + '○'.repeat(3 - e.s) + '</div></div>'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.programme.swap(' + di + ',' + i + ',\'' + e.id + '\')">Choisir</button></div>'
    ).join('');
    K.ui.openSheet(''
      + '<div class="card-header"><div><div class="section-title" style="margin:0;">Remplacer</div>'
      + '<div class="note" style="margin:2px 0 0;">' + esc(cur ? cur.n : '') + ' · mêmes muscles, ton matériel</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + scope
      + '<div class="card" style="padding:4px 14px;">' + (rows || '<p class="note">' + (cur ? 'Aucune autre option avec ton matériel.' : 'Exercice ajouté depuis GymFit : retire-le puis ajoute-en un autre.') + '</p>') + '</div>'
      + '<p class="note">●●● = difficulté technique. Les plus adaptés à ton profil sont en haut.</p>'
      + (cur ? '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.prefs.likeEx(\'' + cur.id + '\')">J\'aime cet exercice</button>'
        + '<button type="button" class="btn-danger" onclick="K.prefs.avoidEx(\'' + cur.id + '\')">Ne plus me le proposer</button></div>' : ''));
  },

  /* Séance de la semaine en cours qui correspond à ce jour du programme (null si la semaine est recalculée). */
  _onceTarget(p, di, i) {
    const day = p.program.days[di];
    const ed = K.tweaks.effective(p).days.find((d) => d.id === day.id);
    const j = ed ? ed.exercises.findIndex((e) => e.exId === day.exercises[i].exId) : -1;
    return j < 0 ? null : { ed, j };
  },

  swap(di, i, exId) {
    const { p, day } = this._day(di);
    const ex = K.exById[exId];
    if (!ex) return;
    const it = day.exercises[i];
    const t = this._swapOnce !== false && this._onceTarget(p, di, i);
    this._swapOnce = null;
    if (t) {
      const list = t.ed.exercises.map((e, j) => (j === t.j ? Object.assign({ exId, role: e.role }, K.program.scheme(p, e.role, ex), { sets: e.sets }) : e));
      K.tweaks.setEdit(p, day.id, list, 'once', 'user');
      K.ui.closeSheet();
      K.app.render();
      K.ui.toast(ex.n + ' pour cette séance seulement.');
      return;
    }
    day.exercises[i] = Object.assign({ exId, role: it.role }, K.program.scheme(p, it.role, ex));
    // Si cette séance a aussi une modification ponctuelle, on y reporte le changement.
    const ed = K.tweaks.edits(p)[day.id];
    if (ed) ed.exercises.forEach((e) => { if (e.exId === it.exId) Object.assign(e, { exId }, K.program.scheme(p, e.role, ex), { sets: e.sets }); });
    K.ui.closeSheet();
    this._commit('Remplacé par ' + ex.n + '.');
  },

  openAdd(di) {
    const { p, day } = this._day(di);
    const eq = K.program.allowedEq(p);
    const inDay = new Set(day.exercises.map((e) => e.exId));
    const esc = K.ui.esc;
    const groups = Object.keys(K.PATTERNS).map((pat) => {
      const list = K.program.candidates(pat, p, 'A', true).filter((e) => K.program.eqOk(e, p, eq) && !inDay.has(e.id));
      if (!list.length) return '';
      return '<div class="label-xs" style="margin-top:12px;">' + esc(K.PATTERNS[pat]) + '</div>'
        + '<div class="chip-scroll" style="flex-wrap:wrap;">' + list.map((e) =>
          '<button type="button" class="chip-btn" onclick="K.tabs.programme.add(' + di + ',\'' + e.id + '\')">' + esc(e.n) + '</button>').join('') + '</div>';
    }).join('');
    K.ui.openSheet(''
      + '<div class="card-header"><div class="section-title" style="margin:0;">Ajouter un exercice</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Ajouté en fin de séance comme accessoire.</p>'
      + (K.myExUi ? K.myExUi.button((id) => K.tabs.programme.add(di, id), () => K.tabs.programme.openAdd(di)) : '')
      + (K.gymfit.enabled()
        ? '<div class="label-xs">Chercher parmi les 5 800 exercices GymFit (en anglais)</div>'
          + '<input type="search" autocomplete="off" placeholder="Ex. cable row, hip thrust…" oninput="K.tabs.programme.gfSuggest(this.value,' + di + ')">'
          + '<div id="gfResults" style="margin-top:8px;"></div>'
          + '<div class="label-xs" style="margin-top:14px;color:var(--accent-ink);">Ou dans la base Kinetiks (compatible avec ton matériel)</div>'
        : '')
      + groups);
  },

  add(di, exId) {
    const { p, day } = this._day(di);
    const ex = K.exById[exId];
    if (!ex) return;
    day.exercises.push(Object.assign({ exId, role: 'A' }, K.program.scheme(p, 'A', ex)));
    K.ui.closeSheet();
    this._commit(ex.n + ' ajouté.');
  },

  /* v0.19 : garder « Haut / bas » (2 séances jambes) au lieu de l'organisation « haut du corps en
     priorité » proposée : le type est fixé dans les préférences, le programme ne change pas. */
  /* v0.24 : réglage durable d'un exercice du programme (séries, répétitions, repos). */
  TUNE_REPS: { reps: [[4, 6], [5, 8], [6, 10], [8, 12], [10, 15], [12, 20], [15, 25]], s: [[15, 30], [20, 40], [30, 45], [45, 60]] },
  TUNE_REST: [30, 45, 60, 75, 90, 120, 150, 180, 240, 300],
  openTune(di, i) {
    const p = K.profiles.active();
    const it = p.program.days[di] && p.program.days[di].exercises[i];
    if (!it) return;
    this._tune = { di, i, sets: it.sets, min: it.min, max: it.max, rest: it.rest };
    this.renderTune(true);
  },
  renderTune(first) {
    const t = this._tune, p = K.profiles.active();
    const it = p.program.days[t.di].exercises[t.i];
    const ex = this.exOf(it);
    const unit = it.unit === 's' ? 's' : 'reps';
    const chip = (on, label, js, aria) => '<button type="button" class="chip' + (on ? ' active' : '') + '"' + (aria ? ' aria-label="' + aria + '"' : '') + ' onclick="' + js + '">' + label + '</button>';
    const ranges = this.TUNE_REPS[unit === 's' ? 's' : 'reps'].slice();
    if (!ranges.some((r) => r[0] === t.min && r[1] === t.max)) ranges.unshift([t.min, t.max]);
    K.ui.openSheet('<div class="card-header"><div><div class="section-title" style="margin:0;">Régler l\'exercice</div>'
      + '<p class="note" style="margin:2px 0 0;">' + K.ui.esc(ex ? ex.n : '') + '</p></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">Séries</div><div class="tune-sets">'
      + '<button type="button" class="btn-secondary" aria-label="Une série de moins"' + (t.sets <= 1 ? ' disabled' : '') + ' onclick="K.tabs.programme.tune(\'sets\',-1)">' + K.icon('minus') + '</button>'
      + '<b class="mono">' + t.sets + '</b>'
      + '<button type="button" class="btn-secondary" aria-label="Une série de plus"' + (t.sets >= 8 ? ' disabled' : '') + ' onclick="K.tabs.programme.tune(\'sets\',1)">' + K.icon('plus') + '</button></div>'
      + '<div class="label-xs">' + (unit === 's' ? 'Durée (secondes)' : 'Répétitions') + '</div><div class="chip-row">'
      + ranges.map((r) => chip(r[0] === t.min && r[1] === t.max, r[0] === r[1] ? String(r[0]) : r[0] + '-' + r[1], 'K.tabs.programme.tune(\'reps\',\'' + r[0] + '-' + r[1] + '\')')).join('') + '</div>'
      + '<div class="label-xs">Repos</div><div class="chip-row">'
      + this.TUNE_REST.map((r) => chip(r === t.rest, this.fmtRest(r), 'K.tabs.programme.tune(\'rest\',' + r + ')', 'Repos ' + this.fmtRest(r))).join('') + '</div>'
      + '<p class="note">Gardé dans ton programme pour cette séance de la semaine, jusqu\'au prochain « Régénérer ».</p>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.tabs.programme.saveTune()">Enregistrer</button>', { keepScroll: !first });
  },
  tune(k, v) {
    const t = this._tune;
    if (!t) return;
    if (k === 'sets') t.sets = Math.max(1, Math.min(8, t.sets + v));
    if (k === 'rest' && this.TUNE_REST.includes(v)) t.rest = v;
    if (k === 'reps') { const [a, b] = String(v).split('-').map(Number); if (a > 0 && b >= a && b <= 120) { t.min = a; t.max = b; } }
    K.ui.haptic();
    this.renderTune();
  },
  saveTune() {
    const t = this._tune, p = K.profiles.active();
    const it = t && p.program.days[t.di] && p.program.days[t.di].exercises[t.i];
    if (!it) return;
    Object.assign(it, { sets: t.sets, min: t.min, max: t.max, rest: t.rest });
    this._tune = null;
    K.ui.closeSheet();
    this._commit('Réglages enregistrés dans ton programme.');
  },

  /* v0.24 : texte de la carte « Programme mieux équilibré » (vide si rien à gagner). */
  /* v0.25 : améliorations du moteur pour un programme créé avant (sécurité, équilibre, plafonds, jours). */
  gainText(p) {
    const g = p.program ? K.program.upgradeGain(p) : [];
    if (!g.length) return '';
    const line = (t) => '<span style="display:block;margin-top:4px;">' + K.ui.esc(t) + '</span>';
    return g.map(line).join('') + line('Ton historique et tes charges restent.' + (p.program.customized ? ' Tes modifications du programme seraient remplacées.' : ''));
  },
  keepEngine() {
    const p = K.profiles.active();
    if (!p.program) return;
    p.program.keepEngine = K.ENGINE_VERSION;
    K.db.save();
    K.app.render();
    K.ui.toast('Programme gardé. « Régénérer le programme » donne la version améliorée quand tu veux.', 3500);
  },
  keepUpperLower() {
    const p = K.profiles.active();
    p.prefs = Object.assign({}, p.prefs, { split: 'haut_bas' });
    if (p.program) p.program.basis = K.program.basis(p);
    K.db.save();
    K.app.render();
    K.ui.toast('Programme gardé. Modifiable dans Mes préférences → Type de programme.', 3500);
  },
  /* vary = bouton « Régénérer » : autres exercices secondaires et accessoires (les principaux restent).
     Sans vary (profil changé) : on garde la variante choisie. */
  regenerate(vary) {
    const p = K.profiles.active();
    if (p.program && p.program.customized && !window.confirm('Tes modifications du programme (exercices changés, ajoutés, retirés) seront perdues. Continuer ?')) return;
    const before = p.program ? JSON.stringify(p.program.days.map((d) => d.exercises.map((e) => e.exId))) : '';
    let shift = (p.program && Number(p.program.shift)) || 0;
    let prog = K.program.generate(p, { shift: vary ? ++shift : shift });
    // Si ce décalage redonne la même semaine (peu d'options avec ce matériel), on essaie les suivants.
    for (let k = 0; vary && k < 5 && JSON.stringify(prog.days.map((d) => d.exercises.map((e) => e.exId))) === before; k++) prog = K.program.generate(p, { shift: ++shift });
    const same = vary && JSON.stringify(prog.days.map((d) => d.exercises.map((e) => e.exId))) === before;
    p.program = prog;
    K.db.save();
    K.state.selectedDay = null;
    K.app.render();
    window.scrollTo(0, 0);
    K.ui.toast(!vary ? 'Programme mis à jour.' : same ? 'Pas d\'autre exercice possible avec ton matériel : programme inchangé.' : 'Nouveaux exercices secondaires et accessoires. Les principaux restent pour suivre ta progression.', 4000);
  }
};

if (K.drag) K.drag.handlers.prog = (di, from, to) => K.tabs.programme.drop(di, from, to);
