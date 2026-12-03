/* ============================================================================
   Kinetiks — ONGLET AUJOURD'HUI (écran d'accueil)
   Tout ce qui compte aujourd'hui, sans chercher : forme du jour, séance du
   jour (avec « J'ai X minutes » et version adaptée à la forme), repas,
   pesée en 1 touche, conseil du jour, semaine, bilan du dimanche.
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
    if (minutes) K.sessions.fit(s, minutes);
    return { full: K.program.duration(day), est: s.fit ? s.fit.after : K.program.duration(day), fit: s.fit || null, items: s.items };
  },

  render(p) {
    const esc = K.ui.esc;
    const prog = K.tabs.programme.ensure(p);
    const d = K.ui.today();
    let html = '<h1 class="section-title">Salut ' + esc(p.name) + ' </h1>'
      + '<p class="section-sub" style="text-transform:none;">' + esc(this.fmtLongDate(d).replace(/^./, (c) => c.toUpperCase())) + (p.isDemo ? ' · <span class="tag tag-green">Démo</span>' : '') + '</p>';

    // L'essentiel d'abord (forme + séance), les suggestions ensuite.
    html += K.health.readinessCard(p);
    html += this.sessionCard(p, prog);
    html += this.banners(p, prog);
    html += K.food.card(p);
    html += this.weightCard(p);
    html += K.cardio.todayLine(p);
    html += this.weekCard(p, prog);
    html += this.tipCard(p);
    return html;
  },

  /* ---------- Bandeaux (un seul à la fois quand c'est possible) ---------- */
  banners(p, prog) {
    const esc = K.ui.esc;
    let html = '';
    html += K.sleep.card(p);
    const pr = K.program.prefs(p);
    if (!pr.done && !p.isDemo) {
      html += '<div class="rationale-box"><strong>' + K.icon('sliders-horizontal', 'ico-accent') + 'Complète ton profil (1 min)</strong> : temps disponible, douleurs éventuelles, exercices que tu aimes ou évites, objectif nutrition. Le programme et les repères s\'adaptent.'
        + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.prefs.open()">Compléter</button>'
        + '<button type="button" class="btn-ghost" onclick="K.prefs.skip()">Plus tard</button></div></div>';
    }
    const rv = K.review.due(p);
    if (rv) {
      html += '<div class="rationale-box"><strong>' + K.icon('chart-column', 'ico-accent') + 'Ton bilan de la semaine est prêt.</strong> Séances, records, poids, nutrition et 3 actions pour la semaine qui vient.'
        + '<div style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.today.openReview(\'' + rv + '\')">Voir mon bilan</button></div></div>';
    }
    const due = K.reminder.due(p);
    if (due) {
      html += '<div class="rationale-box"><strong>' + K.icon('save', 'ico-accent') + 'Pense à sauvegarder.</strong> '
        + (due.days == null ? 'Tu n\'as encore jamais exporté tes données.' : 'Dernière sauvegarde il y a ' + due.days + ' jours.')
        + ' Si Safari efface ses données, tout serait perdu.'
        + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.backup.exportJSON();K.app.render()">Exporter maintenant</button>'
        + '<button type="button" class="btn-ghost" onclick="K.reminder.later()">Plus tard</button></div></div>';
    }
    // Cycle en cours / proposé, sinon semaine allégée.
    const cyc = K.cycle.current(p);
    const cAdv = K.cycle.advice(p);
    if (cyc) {
      html += '<div class="rationale-box"><strong>' + K.icon('repeat', 'ico-accent') + 'Cycle ' + cyc.n + ' · semaine ' + cyc.week + '/' + cyc.weeks + ' : ' + esc(cyc.label) + '</strong><br>' + esc(cyc.what)
        + '<div style="margin-top:8px;"><button type="button" class="btn-ghost" onclick="K.tabs.today.stopCycle()">Arrêter le cycle</button></div></div>';
    } else if (K.deload.active(p)) {
      html += '<div class="rationale-box"><strong>' + K.icon('battery-medium', 'ico-accent') + 'Semaine allégée en cours :</strong> moitié des séries, mêmes charges, 2 répétitions de plus en réserve.'
        + '<div style="margin-top:8px;"><button type="button" class="btn-ghost" onclick="K.deload.stop(K.profiles.active());K.app.render()">Arrêter la semaine allégée</button></div></div>';
    } else if (cAdv) {
      html += this.cycleOffer(p, cAdv);
    } else {
      const dl = K.deload.advice(p);
      if (dl) {
        html += '<div class="rationale-box"><strong>' + K.icon('battery-medium', 'ico-accent') + 'Semaine allégée conseillée.</strong> ' + esc(dl.why)
          + ' Concrètement : moitié des séries, mêmes charges, sans aller près de l\'échec.'
          + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.deload.start(K.profiles.active());K.app.render()">Activer cette semaine</button>'
          + '<button type="button" class="btn-ghost" onclick="K.deload.dismiss(K.profiles.active());K.app.render()">Pas maintenant</button></div></div>';
      }
    }
    if (prog.basis !== K.program.basis(p)) {
      html += '<div class="rationale-box"><strong>Ton profil a changé</strong> (objectif, niveau, fréquence, matériel, douleurs ou exercices évités). '
        + 'Le programme correspond aux anciens réglages.'
        + '<div style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.programme.regenerate()">Mettre à jour le programme</button></div></div>';
    }
    return html;
  },

  cycleOffer(p, adv) {
    const esc = K.ui.esc;
    const st = adv.kind === 'next' ? K.deload.stalled(p) : [];
    const sw = K.cycle.swaps(p, st);
    this._swaps = sw;
    const uniq = sw.filter((x, i) => sw.findIndex((y) => y.from === x.from) === i);
    return '<div class="rationale-box"><strong>' + K.icon('repeat', 'ico-accent') + (adv.kind === 'next' ? 'Cycle terminé, on enchaîne ?' : 'Passer à des cycles de 5 semaines ?') + '</strong><br>'
      + (adv.kind === 'next'
        ? 'Nouveau cycle : 2 semaines de volume, 2 d\'intensité, 1 allégée.'
          + (uniq.length ? ' Pour relancer la progression, je change de variante : ' + uniq.map((x) => esc(x.fromName) + ' → ' + esc(x.toName)).join(', ') + '.' : '')
        : 'Semaines 1-2 volume (1 série de plus sur les exercices secondaires), 3-4 intensité (exercices principaux plus lourds), 5 allégée. La semaine allégée est prévue d\'avance au lieu d\'attendre la fatigue.')
      + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.today.startCycle(5)">Démarrer' + (uniq.length ? ' et changer' : '') + '</button>'
      + '<button type="button" class="btn-ghost" onclick="K.cycle.dismiss(K.profiles.active());K.app.render()">Pas maintenant</button></div>'
      + '<p class="note" style="margin:8px 0 0;">Effet modeste mais réel sur la force d\'après les études ; l\'essentiel reste la régularité. Tu peux arrêter à tout moment.</p></div>';
  },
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

  /* ---------- Séance du jour ---------- */
  sessionCard(p, prog) {
    const esc = K.ui.esc;
    if (p.activeSession) {
      const s = p.activeSession;
      let total = 0, done = 0;
      s.items.forEach((it) => it.log.forEach((l) => { total++; if (l.done) done++; }));
      return '<div class="card today-hero"><div class="label-xs"><span class="live-dot"></span> Séance en cours</div>'
        + '<div class="today-title">' + esc(s.dayName) + '</div><div class="note" style="margin:0 0 12px;">' + done + '/' + total + ' séries faites</div>'
        + '<button type="button" class="btn-primary btn-big" onclick="switchTab(\'seance\')">▶ Reprendre la séance</button></div>';
    }
    const di = this.todayIndex(prog);
    if (di < 0) {
      // Jour de repos : prochaine séance.
      const wd = this.weekday();
      const next = prog.days.filter((d) => d.exercises.length).map((d) => ({ d, gap: (d.weekday - wd + 7) % 7 || 7 })).sort((a, b) => a.gap - b.gap)[0];
      return '<div class="card today-hero"><div class="label-xs">Aujourd\'hui</div><div class="today-title">Jour de repos</div>'
        + '<p class="note" style="margin:2px 0 10px;">Marche, sommeil, protéines : c\'est là que tu progresses.'
        + (next ? ' Prochaine séance : <b>' + esc(K.program.WEEKDAYS[next.d.weekday].toLowerCase()) + '</b> (' + esc(next.d.name) + ').' : '') + '</p>'
        + '<button type="button" class="btn-primary" style="width:100%;margin-bottom:8px;" onclick="K.mobility.start(\'recup\')">' + K.icon('stretch-horizontal') + 'Mobilité récupération · ' + K.mobility.minutes('recup') + ' min</button>'
        + '<button type="button" class="btn-secondary" style="width:100%;" onclick="switchTab(\'seance\')">Faire une séance quand même</button></div>';
    }
    const day = prog.days[di];
    const m = this.minutes(p);
    const pv = this.preview(p, day, m);
    const r = K.health.readiness(p);
    const lvl = r && (r.level === 'moderate' || r.level === 'easy') ? r.level : null;
    const cyc = K.cycle.current(p);
    const chips = [null].concat(K.program.MINUTES).map((x) => '<button type="button" class="chip' + ((x || null) === (m || null) ? ' active' : '') + '" onclick="K.tabs.today.setMinutes(' + (x || 0) + ')">' + (x ? x + ' min' : 'Complète') + '</button>').join('');
    const list = pv.items.map((it) => '<div class="today-ex"><span>' + esc(it.name) + (it.ss ? ' <span class="tag">' + it.ss + it.ssPos + '</span>' : '') + '</span><span class="mono note" style="margin:0;">' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? ' s' : '') + '</span></div>').join('');
    const startOpts = (adapt) => JSON.stringify({ minutes: m || 0, adapt: adapt || '' }).replace(/"/g, '&quot;');
    return '<div class="card today-hero"><div class="card-header" style="margin-bottom:2px;"><div class="label-xs" style="margin:0;">Séance du jour</div>'
      + (cyc ? '<span class="tag tag-accent">' + esc(cyc.label) + '</span>' : (K.deload.active(p) ? '<span class="tag tag-accent">Allégée</span>' : '')) + '</div>'
      + '<div class="today-title">' + esc(day.name) + '</div>'
      + '<div class="note" style="margin:0 0 8px;">' + esc(day.focus) + ' · <b class="mono" style="color:var(--accent);">~' + pv.est + ' min</b>'
      + (pv.fit ? ' <span class="note">(au lieu de ~' + pv.full + ')</span>' : '') + '</div>'
      + '<div class="label-xs" style="margin-top:6px;">J\'ai…</div><div class="chip-row">' + chips + '</div>'
      + (pv.fit ? '<p class="note" style="margin:0 0 6px;">Exercices principaux gardés' + (pv.items.some((it) => it.ss) ? ', secondaires enchaînés en supersets' : '') + (pv.fit.removed.length ? ', retiré : ' + esc(pv.fit.removed.join(', ')) : '') + '.</p>' : '')
      + '<details class="why"><summary>' + pv.items.length + ' exercices</summary>' + list + '</details>'
      + '<details class="why"><summary>Muscles travaillés</summary>' + K.bodymap.forIds(pv.items.map((it) => it.exId), 170) + '</details>'
      + (function () { const wk = K.mobility.forDay(day); return '<button type="button" class="btn-secondary mob-warm" onclick="K.mobility.start(\'' + wk + '\')">' + K.icon('stretch-horizontal') + 'S\'échauffer · ' + K.mobility.minutes(wk) + ' min' + (K.mobility.doneToday(p) ? ' ' + K.icon('check', 'ico-accent') : '') + '</button>'; })()
      + (lvl
        ? '<button type="button" class="btn-primary btn-big" onclick="K.tabs.seance.start(' + di + ', JSON.parse(this.dataset.o))" data-o="' + startOpts(lvl) + '">▶ Démarrer la version adaptée à ma forme</button>'
          + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.tabs.seance.start(' + di + ', JSON.parse(this.dataset.o))" data-o="' + startOpts('') + '">Séance normale</button>'
          + '<p class="note" style="margin:6px 0 0;">' + (lvl === 'easy' ? 'Forme basse : moitié des séries, charges habituelles.' : 'Forme moyenne : 1 répétition de plus en réserve, 1 série de moins sur les secondaires.') + '</p>'
        : '<button type="button" class="btn-primary btn-big" onclick="K.tabs.seance.start(' + di + ', JSON.parse(this.dataset.o))" data-o="' + startOpts('') + '">▶ Démarrer</button>')
      + '</div>';
  },

  /* ---------- Pesée en 1 touche ---------- */
  weightCard(p) {
    const d = K.ui.today();
    const log = p.weightLog;
    const last = log[log.length - 1];
    const todayE = log.find((e) => e.date === d);
    if (todayE && !this._editW) {
      const prev = log.filter((e) => e.date < d).pop();
      const diff = prev ? Math.round((todayE.kg - prev.kg) * 10) / 10 : null;
      return '<div class="card today-row"><span>Pesé aujourd\'hui : <b class="mono">' + K.ui.fmtKg(todayE.kg) + ' kg</b>'
        + (diff != null ? ' <span class="note">(' + (diff > 0 ? '+' : '') + K.ui.fmtNum(diff, 1) + ' depuis le ' + K.ui.fmtDate(prev.date).slice(0, 5) + ')</span>' : '') + '</span>'
        + '<button type="button" class="btn-ghost" onclick="K.tabs.today.editWeight()">Modifier</button></div>';
    }
    if (this._wt == null) this._wt = last ? last.kg : p.weight;
    return '<div class="card"><div class="label-xs">' + K.icon('scale') + 'Pesée du matin</div><div class="today-weight">'
      + '<button type="button" class="btn-secondary" aria-label="Moins 100 g" onclick="K.tabs.today.stepWeight(-0.1)">−</button>'
      + '<span class="mono" id="todayWt">' + K.ui.fmtKg(this._wt) + ' kg</span>'
      + '<button type="button" class="btn-secondary" aria-label="Plus 100 g" onclick="K.tabs.today.stepWeight(0.1)">+</button>'
      + '<button type="button" class="btn-primary" onclick="K.tabs.today.saveWeight()">✓ Noter</button></div>'
      + '<p class="note" style="margin:6px 0 0;">À jeun, après les toilettes. Maintiens + ou − pour aller plus vite.</p></div>';
  },
  stepWeight(delta) {
    this._wt = Math.min(K.LIMITS.weight[1], Math.max(K.LIMITS.weight[0], Math.round((this._wt + delta) * 10) / 10));
    const el = document.getElementById('todayWt');
    if (el) el.textContent = K.ui.fmtKg(this._wt) + ' kg';
  },
  saveWeight() {
    const p = K.profiles.active();
    K.profiles.logWeight(p.id, this._wt, K.ui.today());
    this._wt = null;
    this._editW = false;
    K.ui.haptic();
    K.ui.toast('Pesée notée ✓');
    K.app.render();
  },
  editWeight() {
    const p = K.profiles.active();
    const e = p.weightLog.find((x) => x.date === K.ui.today());
    this._wt = e ? e.kg : p.weight;
    this._editW = true;
    K.app.render();
  },
  /* Appui long sur + / − : défile. */
  mounted() {
    document.querySelectorAll('.today-weight .btn-secondary').forEach((b) => {
      let t = null, iv = null;
      const delta = b.getAttribute('aria-label').startsWith('Plus') ? 0.1 : -0.1;
      const stop = () => { clearTimeout(t); clearInterval(iv); };
      b.addEventListener('pointerdown', () => { t = setTimeout(() => { iv = setInterval(() => this.stepWeight(delta), 80); }, 400); });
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
      const cls = done ? 'done' : plan ? (i < wd ? 'missed' : 'planned') : 'rest';
      return '<div class="wk-cell ' + cls + (i === wd ? ' today' : '') + '" title="' + esc(plan ? plan.name : 'Repos') + '"><span>' + K.program.WEEKDAYS[i].slice(0, 1) + '</span><i>' + (done ? '✓' : plan ? '•' : '') + '</i></div>';
    }).join('');
    const nDone = p.sessions.filter((s) => s.date >= monday).length;
    const nPlan = prog.days.filter((d) => d.exercises.length).length;
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Ma semaine</div><span class="tag">' + nDone + '/' + nPlan + ' séances</span></div>'
      + '<div class="wk-strip">' + cells + '</div>'
      + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-secondary" onclick="switchTab(\'programme\')">Mon programme</button>'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.today.openReview()">Bilan</button></div></div>';
  },

  /* ---------- Conseil du jour ---------- */
  tipCard(p) {
    const d = K.ui.today();
    const n = Math.floor(Date.UTC(...d.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 864e5);
    const pains = K.program.prefs(p).pains;
    let tip = this.TIPS[n % this.TIPS.length];
    if (pains.length && n % 3 === 0) tip = 'Douleur ' + K.program.PAINS[pains[n % pains.length]].label.toLowerCase() + ' : ' + K.program.PAINS[pains[n % pains.length]].tip;
    return '<div class="card"><div class="label-xs">Conseil du jour</div><p style="margin:0 0 10px;">' + K.ui.esc(tip) + '</p>'
      + '<button type="button" class="btn-secondary coach-btn" style="margin:0;" onclick="K.coach.open()">Demander au coach IA' + (K.gemini.enabled() ? '' : ' <span class="note" style="margin:0;">(clé à ajouter)</span>') + '</button></div>';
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
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Bilan de la semaine</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet();K.app.render()">✕</button></div>'
      + '<p class="note" style="margin-top:0;">Du ' + ui.fmtDate(r.monday).slice(0, 5) + ' au ' + ui.fmtDate(r.end).slice(0, 5)
      + (r.cycle ? ' · cycle ' + r.cycle.n + ', semaine ' + r.cycle.week + ' (' + esc(r.cycle.label) + ')' : '') + '</p>'
      + '<div class="grid-3">' + box(r.sessions + '/' + r.planned, 'séances') + box(r.sets, 'séries') + box(r.minutes + ' min', 'entraînement') + '</div>'
      + (r.records.length ? '<div class="label-xs" style="margin-top:12px;color:var(--green);">Records (1RM estimé)</div>'
        + r.records.slice(0, 5).map((x) => '<div class="list-row"><span>' + esc(x.name) + '</span><span class="mono"><b>' + ui.fmtNum(x.e1rm) + ' kg</b> <span class="note">(' + ui.fmtNum(x.prev) + ')</span></span></div>').join('') : '')
      + '<div class="label-xs" style="margin-top:12px;">Corps</div>'
      + '<div class="list-row"><span>Poids moyen</span><span class="mono">' + (r.weight ? ui.fmtKg(r.weight.avg) + ' kg' + (r.weight.delta != null ? ' (' + sign(r.weight.delta, ' kg') + ')' : '') + ' · ' + r.weight.n + ' pesée' + (r.weight.n > 1 ? 's' : '') : '—') + '</span></div>'
      + '<div class="list-row"><span>Tour de taille</span><span class="mono">' + (r.waist ? ui.fmtNum(r.waist.v) + ' cm' + (r.waist.delta != null ? ' (' + sign(r.waist.delta, ' cm') + ' en ~1 mois)' : '') : 'pas mesuré') + '</span></div>'
      + '<div class="label-xs" style="margin-top:12px;">Nutrition</div>'
      + (r.nutri ? '<div class="list-row"><span>Calories / jour</span><span class="mono">' + r.nutri.kcal + ' / ' + r.nutri.tKcal + '</span></div>'
        + '<div class="list-row"><span>Protéines / jour</span><span class="mono">' + r.nutri.prot + ' / ' + r.nutri.tProt + ' g</span></div>'
        + '<p class="note">Moyenne des ' + r.nutri.days + ' jour' + (r.nutri.days > 1 ? 's' : '') + ' notés.</p>'
        : '<p class="note">Aucun repas noté cette semaine.</p>')
      + '<div class="rationale-box" style="margin-top:12px;"><strong>3 actions pour la semaine</strong><br>' + r.actions.map((a, i) => (i + 1) + '. ' + esc(a)).join('<br>') + '</div>'
      + '<button type="button" class="btn-ghost" style="width:100%;" onclick="K.tabs.today.openReview(\'' + K.nutrition.addDays(m, -7) + '\')">← Semaine précédente</button>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:6px;" onclick="closeSheet();K.app.render()">Fermer</button>');
  }
};
