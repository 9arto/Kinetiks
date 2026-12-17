/* ============================================================================
   Kinetiks — ONGLET SÉANCE
   Avant : choix du jour et historique. Pendant (v0.13) : plein écran, un
   exercice à la fois (gros + / −, « Série faite »), repos en grand ; vue
   « liste » de secours. Valider une série lance le repos.
   La logique (charges proposées, records) est dans engine/sessions.js.
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.seance = {
  _clock: null,
  _pickDay: null,

  render(p) {
    if (!p.program || !p.program.days || !p.program.days.length) K.tabs.programme.ensure(p);
    return p.activeSession ? this.renderLive(p, p.activeSession) : this.renderIdle(p);
  },

  mounted(p) {
    clearInterval(this._clock);
    K.tools.keepAwake(!!p.activeSession); // écran allumé seulement pendant une séance
    if (!p.activeSession) return;
    const tick = () => {
      const el = document.getElementById('sessClock');
      if (!el || !K.profiles.active() || !K.profiles.active().activeSession) { clearInterval(this._clock); return; }
      const sec = Math.max(0, Math.floor((Date.now() - new Date(K.profiles.active().activeSession.startedAt)) / 1000));
      const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
      el.textContent = (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
    };
    tick();
    this._clock = setInterval(tick, 1000);
  },

  /* v0.30.2 : temps écoulé depuis le début de la séance (« 32:10 », « 1:05:12 »), '' sans séance. */
  elapsedText() {
    const p = K.profiles.active(), s = p && p.activeSession;
    if (!s || !s.startedAt) return '';
    const sec = Math.max(0, Math.floor((Date.now() - new Date(s.startedAt)) / 1000));
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
  },

  /* ---------- Avant la séance ---------- */
  renderIdle(p) {
    const esc = K.ui.esc;
    const prog = K.tweaks.effective(p);
    const di = this._pickDay != null && this._pickDay < prog.days.length ? this._pickDay : K.tabs.programme.dayIndex(prog);
    const day = prog.days[di];
    const opts = prog.days.map((d, i) => '<option value="' + i + '"' + (i === di ? ' selected' : '') + '>'
      + esc(K.program.WEEKDAYS[d.weekday] + ' · ' + d.name + (d.editedBy === 'coach' ? ' (coach IA)' : '')) + '</option>').join('');
    const preview = day.exercises.map((it) => {
      const sug = K.sessions.suggest(p, it);
      const name = K.sessions.info(it).name;
      return '<div class="list-row"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(name) + '</span>'
        + '<span class="mono" style="color:var(--text-2);white-space:nowrap;">' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max)
        + (sug.kg ? ' · ' + K.ui.fmtNum(sug.kg) + ' kg' + (sug.up ? ' <span style="color:var(--green);">↑</span>' : '') : '') + '</span></div>';
    }).join('');

    return ''
      + '<h1 class="section-title">Séance</h1>'
      + '<p class="section-sub">Note tes séries : l\'appli propose les charges de la prochaine fois.</p>'
      + '<div class="card">'
      +   '<label class="label-xs">Séance à faire</label>'
      +   '<select onchange="K.tabs.seance.pick(this.value)">' + opts + '</select>'
      +   (day.editedBy === 'coach' ? '<p class="note ai-note">' + K.icon('sparkles') + 'Séance modifiée par le coach IA' + (day.edited === 'once' ? ', pour cette fois.' : ', pour cette semaine.') + '</p>' : '')
      +   '<div style="margin:10px 0 12px;">' + (preview || '<p class="note">Aucun exercice ce jour-là.</p>') + '</div>'
      +   '<button type="button" class="btn-primary" style="width:100%;font-size:16px;padding:14px;"' + (day.exercises.length ? '' : ' disabled')
      +     ' onclick="K.tabs.seance.start(' + di + ')">' + K.icon('play') + 'Démarrer la séance (~' + K.tabs.today.preview(p, day, K.program.prefs(p).minutes).est + ' min)</button>'
      +   '<p class="note">↑ = charge augmentée : la dernière fois, tu as atteint le haut de la fourchette sur toutes les séries.</p>'
      + '</div>'
      + this.historyCard(p)
      + this.timerCard();
  },
  timerCard() {
    return '<div class="card"><div class="label-xs">Minuteur libre</div>'
      + '<div class="grid-4">' + [60, 90, 120, 180].map((s) => '<button type="button" class="btn-secondary" onclick="K.timer.start(' + s + ')">' + K.tabs.programme.fmtRest(s) + '</button>').join('') + '</div></div>';
  },

  historyCard(p) {
    const esc = K.ui.esc;
    const list = p.sessions.slice().reverse().slice(0, 15);
    const rows = list.map((s) => {
      const sm = K.sessions.summary(s);
      return '<button type="button" class="list-row hist-row" onclick="K.tabs.seance.openDetail(\'' + s.id + '\')">'
        + '<span style="min-width:0;text-align:left;"><b>' + esc(s.dayName) + '</b>' + (s.byCoach ? ' <span class="ai-mark" title="Modifiée par le coach IA">' + K.icon('sparkles') + 'coach</span>' : '') + (s.mine ? ' <span class="tag hist-mine">Ma séance</span>' : '') + '<br><span class="note mono" style="margin:0;">' + K.ui.fmtDate(s.date) + ' · ' + sm.minutes + ' min</span></span>'
        + '<span class="mono" style="text-align:right;white-space:nowrap;">' + sm.sets + ' série' + (sm.sets > 1 ? 's' : '') + '<br><span class="note" style="margin:0;">' + K.ui.fmtNum(sm.volume / 1000, 1) + ' t</span></span></button>';
    }).join('');
    // v0.27 : repliée par défaut (gain de place dans Entraînement), ouverte d'un toucher, état gardé pendant la visite.
    const n = p.sessions.length, last = list[0];
    const head = '<span class="hist-sum-t"><span class="label-xs" style="margin:0;">Historique</span>'
      + '<span class="note" style="margin:0;">' + n + ' séance' + (n > 1 ? 's' : '') + (last ? ' · dernière ' + K.ui.fmtDate(last.date) : '') + '</span></span>'
      + '<span class="hist-chev">' + K.icon('chevron-down') + '</span>';
    if (!rows) return '<div class="card"><div class="label-xs">Historique</div><p class="note">Aucune séance enregistrée pour l\'instant.</p></div>';
    return '<details class="card hist-fold"' + (K.state.histOpen ? ' open' : '') + ' ontoggle="K.state.histOpen=this.open">'
      + '<summary class="hist-sum" onclick="K.motion.details(event, this.parentNode)">' + head + '</summary><div class="hist-body">' + rows + '</div></details>';
  },

  pick(v) { this._pickDay = Number(v); K.app.render(); },

  /* opts : { minutes, adapt } (voir K.sessions.start). */
  start(di, opts) {
    const p = K.profiles.active();
    if (p.activeSession) return;
    if (!opts) {
      const m = K.program.prefs(p).minutes;
      if (m) opts = { minutes: m };
    }
    // v0.18.2 : séance d'un autre jour faite aujourd'hui → la semaine est réorganisée.
    const mvDay = K.tweaks.effective(p).days[di];
    let undoMove = null;
    if (mvDay && mvDay.weekday !== K.tabs.today.weekday()) {
      const prev = p.weekMove ? JSON.parse(JSON.stringify(p.weekMove)) : null;
      const r = K.tweaks.moveToday(p, mvDay.id);
      if (r) { K.ui.toast(K.tabs.today.moveText(r), 4500); undoMove = { wm: prev }; }
    }
    K.sessions.start(p, di, opts);
    this._moveUndo = undoMove && p.activeSession ? Object.assign(undoMove, { s: p.activeSession }) : null; // séance abandonnée → semaine remise
    K.state.liveIdx = null; K.state.liveSet = null; K.state.liveList = false;
    K.ui.haptic();
    K.club.onSessionStart(p);
    this._pickDay = null;
    K.state.tab = 'seance';
    K.app.render();
    window.scrollTo(0, 0);
    if (K.warmup) K.warmup.auto(p); // v0.18.0 : échauffement guidé
  },

  /* ---------- Pendant la séance (v0.13) : un exercice à la fois, plein écran ----------
     K.state.liveList = true : ancienne vue « liste » (toutes les séries). */
  renderLive(p, s) {
    return K.state.liveList ? this.renderList(p, s) : this.renderFocus(p, s);
  },
  /* Exercice affiché : choisi (K.state.liveIdx), sinon le premier qui a des séries à faire. */
  focusIdx(s) {
    const i = K.state.liveIdx;
    if (i != null && s.items[i]) return i;
    const f = s.items.findIndex((it) => it.log.some((l) => !l.done));
    return f < 0 ? s.items.length - 1 : f;
  },
  setIdx(s, it) {
    const j = K.state.liveSet;
    if (j != null && it.log[j]) return j;
    const f = it.log.findIndex((l) => !l.done);
    return f < 0 ? Math.max(0, it.log.length - 1) : f;
  },
  go(i) {
    const { s } = this._cur();
    if (!s || !s.items[i]) return;
    K.state.liveIdx = i;
    K.state.liveSet = null;
    K.ui.haptic();
    K.app.render();
  },
  pickSet(j) { K.state.liveSet = j; K.app.render(); },
  setView(list) { K.state.liveList = !!list; K.ui.closeSheet(); K.app.render(); window.scrollTo(0, 0); },

  renderFocus(p, s) {
    const esc = K.ui.esc;
    const i = this.focusIdx(s);
    const it = s.items[i];
    const j = this.setIdx(s, it);
    const l = it.log[j] || { kg: null, reps: it.min, done: false };
    const timed = it.unit === 's';
    const bw = it.k === 'pdc' || it.k === 'elastique';
    const reps = it.min === it.max ? String(it.min) : it.min + ' à ' + it.max;
    const last = K.sessions.last(p, it.exId, s.id);
    const allDone = s.items.every((x) => x.log.every((y) => y.done));
    const itemDone = it.log.length && it.log.every((y) => y.done);
    const steps = s.items.map((x, k) => {
      const d = x.log.filter((y) => y.done).length;
      const cls = x.log.length && d === x.log.length ? 'done' : k === i ? 'cur' : d ? 'part' : '';
      return '<button type="button" class="' + cls + '" aria-label="Exercice ' + (k + 1) + ' : ' + esc(x.name) + '" onclick="K.tabs.seance.go(' + k + ')"></button>';
    }).join('');
    const sets = it.log.map((y, k) => '<button type="button" class="set-chip' + (y.done ? ' done' : '') + (k === j ? ' cur' : '') + (this._just(i, k) ? ' just' : '') + '" onclick="K.tabs.seance.pickSet(' + k + ')">'
      + '<span class="sc-t">' + (y.done ? K.icon('check') : '') + 'Série ' + (k + 1) + '</span>'
      + (y.done ? '<span class="sc-r num">' + (y.kg ? K.ui.fmtNum(y.kg) + ' × ' : '') + (y.reps == null ? '' : y.reps) + (timed ? ' s' : '') + '</span>' : '') + '</button>').join('');
    const slug = K.exImages.drawing(it.exId);
    // v0.31 : dessin recadré sur le personnage (cadre utile du fichier, js/data/wg_box.js).
    const bb = slug && K.WG_BOX && K.WG_BOX[slug];
    const box = bb ? ';--bx:' + bb[0] + ';--by:' + bb[1] + ';--bw:' + (bb[2] - bb[0]) + ';--bh:' + (bb[3] - bb[1]) : '';
    // v0.31.1 : dès qu'une série de l'exercice est faite, plus de dessin (il reste dans la fiche, en touchant le nom).
    const stage = it.log.some((y) => y.done) ? '<div class="stage stage-gap" id="restSlot"></div>' : slug
      ? '<button type="button" class="stage wg wg-big' + (box ? ' wg-crop' : '') + '" aria-label="Voir le mouvement : ' + esc(it.name) + '" onclick="K.exImages.open(\'' + it.exId + '\')">' + [1, 3].map((n) => '<i class="wg-a' + n + '" style="' + K.exImages.mask(slug, n) + box + '"></i>').join('') + '</button>'
      : (K.exById[it.exId] ? '<button type="button" class="stage stage-map" aria-label="Voir les muscles : ' + esc(it.name) + '" onclick="K.exImages.open(\'' + it.exId + '\')">' + K.bodymap.mini(K.exById[it.exId].m, K.exById[it.exId].m2) + '</button>' : '<div class="stage"></div>');
    const exd = K.exById[it.exId];
    const mus = exd ? (exd.m || []).concat(exd.m2 || []).filter((m, k, a) => K.MUSCLES[m] && a.indexOf(m) === k).slice(0, 3).map((m) => '<span>' + esc(K.MUSCLES[m]) + '</span>').join('') : '';
    const workKg = (it.log.find((y) => !y.done) || it.log[0] || {}).kg;
    const warm = !it.log.some((y) => y.done) ? K.tools.warmup(it, workKg) : null;
    const lastTxt = last ? 'La dernière fois : <b class="num">' + last.sets.map((y) => (y.kg ? K.ui.fmtNum(y.kg) + ' kg × ' : '') + y.reps + (timed ? ' s' : '')).slice(0, 4).join(', ') + '</b>'
      : it.start ? 'Charge de départ d\'après ton record (' + esc(it.start) + ', −10 %). Ajuste si c\'est trop facile.'
      : it.trial ? 'Série d\'essai : commence léger, ' + it.min + ' rép. faciles, puis ajuste la charge.'
      : 'Première fois : prends une charge où il te reste ' + esc(it.rir || '1-2') + ' rép. en réserve.';
    const mainBtn = allDone
      ? '<button type="button" class="done-btn" onclick="K.tabs.seance.finish()">' + K.icon('flag') + 'Terminer la séance</button>'
      : l.done
        ? (itemDone && i < s.items.length - 1
          ? '<button type="button" class="done-btn" onclick="K.tabs.seance.go(' + this.nextIdx(s, i) + ')">Exercice suivant' + K.icon('chevron-right') + '</button>'
          : '<button type="button" class="done-btn soft" onclick="K.tabs.seance.toggle(' + i + ',' + j + ')">Série ' + (j + 1) + ' faite · Annuler</button>')
        : '<button type="button" class="done-btn" onclick="K.tabs.seance.toggle(' + i + ',' + j + ')">' + K.icon('check') + 'Série ' + (j + 1) + ' faite</button>';
    return '<div class="run">'
      + '<div class="run-top"><button type="button" class="gbtn glass" onclick="switchTab(\'today\')" aria-label="Réduire la séance">' + K.icon('chevron-down') + '</button>'
      + '<span class="num" id="sessClock">0:00</span>'
      + '<button type="button" class="gbtn glass" onclick="K.tabs.seance.openMenu(' + i + ')" aria-label="Plus d\'options">' + K.icon('ellipsis') + '</button></div>'
      + '<div class="steps" style="grid-template-columns:repeat(' + s.items.length + ',1fr)">' + steps + '</div>'
      + '<div class="ex-kicker">Exercice ' + (i + 1) + '/' + s.items.length
      + (it.ss ? ' · <span class="tag tag-accent">Superset ' + it.ss + it.ssPos + '</span>' : '') + (it.up ? ' · <span class="tag tag-green">Charge en hausse</span>' : '')
      + (it.capped ? ' · <span class="tag tag-green">Série en plus</span>' : '') + (it.cut ? ' · <span class="tag">Allégé, sport demain</span>' : '') + '</div>'
      + '<div class="ex-name">' + (K.exById[it.exId] ? '<button type="button" class="name-link" aria-label="Voir le mouvement : ' + esc(it.name) + '" onclick="K.exImages.open(\'' + it.exId + '\')">' + esc(it.name) + '</button>' : esc(it.name)) + '</div>'
      + '<div class="ex-target">' + it.log.length + ' séries de ' + reps + (timed ? ' s' : ' rép.') + ', repos ' + K.tabs.programme.fmtRest(it.rest) + ', ' + esc(it.rir) + ' en réserve</div>'
      + (mus ? '<div class="run-mus">' + mus + '</div>' : '')
      + '<div class="set-chips">' + sets + '</div>'
      + '<div class="last">' + (allDone && s.cardio ? K.persoUi.cardioBtn(s) : lastTxt + (it.capped ? '<br>Haltères au max : descente lente (3 s).' : '')) + (!allDone && warm ? '<br>Échauffement : <b class="num">' + warm.map((w) => K.ui.fmtNum(w.kg) + '×' + w.reps).join(' · ') + '</b>' : '') + '</div>'
      + stage
      + '<div class="dial dial-2">'
      + '<div class="dcard"><div class="dl">' + (bw ? 'Lest' : 'Charge') + '</div>'
      + '<label class="dial-val"><input id="kg_' + i + '_' + j + '" class="n num" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="' + (bw ? 'Lest en kg' : 'Charge en kg') + '" value="' + (l.kg == null ? '' : K.ui.fmtNum(l.kg)) + '" style="' + this._w(l.kg == null ? '' : K.ui.fmtNum(l.kg), '0') + '" oninput="K.tabs.seance._fit(this)" onchange="K.tabs.seance.setVal(' + i + ',' + j + ',\'kg\',this)"><span class="u">kg</span></label>'
      + '<div class="cmp" id="cmp_kg_' + i + '_' + j + '">' + this._cmpHtml(K.sessions.cmp(last, j, 'kg', l.kg, timed)) + '</div>'
      + '<div class="dpm"><button type="button" class="dial-btn" aria-label="Moins ' + K.ui.fmtNum(K.sessions.step(it)) + ' kg" onclick="K.tabs.seance.stepKg(' + i + ',' + j + ',-1)">' + K.icon('minus') + '</button>'
      + '<button type="button" class="dial-btn" aria-label="Plus ' + K.ui.fmtNum(K.sessions.step(it)) + ' kg" onclick="K.tabs.seance.stepKg(' + i + ',' + j + ',1)">' + K.icon('plus') + '</button></div></div>'
      + '<div class="dcard"><div class="dl">' + (timed ? 'Durée' : 'Répétitions') + '</div>'
      + '<label class="dial-val"><input id="reps_' + i + '_' + j + '" class="n num" type="text" inputmode="numeric" autocomplete="off" placeholder="' + it.min + '" aria-label="' + (timed ? 'Durée en secondes' : 'Répétitions') + '" value="' + (l.reps == null ? '' : l.reps) + '" style="' + this._w(l.reps == null ? '' : String(l.reps), String(it.min)) + '" oninput="K.tabs.seance._fit(this)" onchange="K.tabs.seance.setVal(' + i + ',' + j + ',\'reps\',this)">' + (timed ? '<span class="u">s</span>' : '') + '</label>'
      + '<div class="cmp" id="cmp_reps_' + i + '_' + j + '">' + this._cmpHtml(K.sessions.cmp(last, j, 'reps', l.reps, timed)) + '</div>'
      + '<div class="dpm"><button type="button" class="dial-btn" aria-label="' + (timed ? 'Moins 5 secondes' : 'Une répétition de moins') + '" onclick="K.tabs.seance.stepReps(' + i + ',' + j + ',-1)">' + K.icon('minus') + '</button>'
      + '<button type="button" class="dial-btn" aria-label="' + (timed ? 'Plus 5 secondes' : 'Une répétition de plus') + '" onclick="K.tabs.seance.stepReps(' + i + ',' + j + ',1)">' + K.icon('plus') + '</button></div></div>'
      + '</div>'
      // v0.31 : exercice précédent / suivant de part et d'autre du bouton principal (place gagnée pour le dessin).
      + '<div class="run-act"><button type="button" class="run-side" aria-label="Exercice précédent" onclick="K.tabs.seance.go(' + (i - 1) + ')"' + (i ? '' : ' disabled') + '>' + K.icon('chevron-left') + '</button>'
      + mainBtn
      + '<button type="button" class="run-side" aria-label="Exercice suivant" onclick="K.tabs.seance.go(' + (i + 1) + ')"' + (i < s.items.length - 1 ? '' : ' disabled') + '>' + K.icon('chevron-right') + '</button></div>'
      + '</div></div>';
  },

  /* v0.31 : largeur du chiffre (pour coller l'unité au nombre) et petit indicateur d'écart avec la dernière fois. */
  _w(v, ph) { return 'width:' + Math.max(1, String(v || ph).length) + '.15ch'; },
  _fit(el) { el.style.width = Math.max(1, String(el.value || el.placeholder).length) + '.15ch'; },
  _cmpHtml(c) { return c ? K.icon(c.up ? 'chevron-up' : 'chevron-down') + '<b class="num">' + c.n + '</b>&nbsp;' + c.txt : ''; },
  /* Met à jour l'indicateur après un changement (sans tout redessiner). */
  _cmpUpd(i, j) {
    const { p, s } = this._cur();
    if (!s) return;
    const it = s.items[i], l = it.log[j], last = K.sessions.last(p, it.exId, s.id), timed = it.unit === 's';
    ['kg', 'reps'].forEach((f) => { const el = document.getElementById('cmp_' + f + '_' + i + '_' + j); if (el) el.innerHTML = this._cmpHtml(K.sessions.cmp(last, j, f, l[f], timed)); });
    ['kg', 'reps'].forEach((f) => { const el = document.getElementById(f + '_' + i + '_' + j); if (el && el.classList.contains('n')) this._fit(el); });
  },

  /* Prochain exercice à faire après i (superset : on alterne avec le partenaire). */
  nextIdx(s, i) {
    const it = s.items[i];
    const todo = (x) => x && x.log.some((y) => !y.done);
    if (it.ss) {
      const pi = s.items.findIndex((x) => x !== it && x.ss === it.ss);
      if (pi >= 0 && todo(s.items[pi]) && (it.ssPos === 1 || !todo(it))) return pi;
      if (todo(it)) return i;
    } else if (todo(it)) return i;
    for (let k = 1; k <= s.items.length; k++) { const n = (i + k) % s.items.length; if (todo(s.items[n])) return n; }
    return i;
  },
  /* Texte « Ensuite » de l'écran de repos. */
  nextInfo() {
    const { s } = this._cur();
    if (!s) return null;
    const i = this.focusIdx(s);
    const it = s.items[i];
    const j = it.log.findIndex((y) => !y.done);
    if (j < 0) return null;
    const l = it.log[j];
    return { i, exId: it.exId, name: it.name, txt: 'Série ' + (j + 1) + ' : ' + (l.kg ? K.ui.fmtNum(l.kg) + ' kg × ' : '') + (l.reps == null ? it.min : l.reps) + (it.unit === 's' ? ' s' : '') };
  },

  stepReps(i, j, dir) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    const l = it.log[j];
    const step = it.unit === 's' ? 5 : 1;
    l.reps = Math.max(0, Math.min(999, (l.reps == null ? it.min : l.reps) + dir * step));
    const el = document.getElementById('reps_' + i + '_' + j);
    if (el) el.value = l.reps;
    this._cmpUpd(i, j);
    K.db.save();
  },

  /* Menu « … » : vue liste, musique, disques, compteur, séries, notes, terminer, abandonner. */
  openMenu(i) {
    const { s } = this._cur();
    if (!s) return;
    const esc = K.ui.esc;
    const it = s.items[i];
    // v0.34 : tout tient sur un écran (grille d'actions, sans défilement). « Voir le mouvement » retiré :
    // toucher le nom de l'exercice ouvre déjà la fiche.
    const tile = (ico, label, js, cls) => '<button type="button" class="mg' + (cls ? ' ' + cls : '') + '" onclick="' + js + '">' + K.icon(ico) + '<span>' + label + '</span></button>';
    const R = K.tabs.programme.fmtRest(it.rest);
    const tiles = [
      tile('plus', 'Une série de plus', 'K.tabs.seance.addSet(' + i + ');closeSheet()'),
      it.log.length > 1 ? tile('minus', 'Une série de moins', 'closeSheet();K.tabs.seance.removeSet(' + i + ')') : '',
      tile('timer', 'Lancer le repos', 'closeSheet();K.timer.start(' + it.rest + ')'),
      tile('clock', 'Repos ' + R, 'K.tabs.seance.openRest(' + i + ')'),
      K.exById[it.exId] ? tile('repeat', 'Remplacer', 'K.tabs.seance.openReplace(' + i + ')') : '',
      it.ss ? tile('ban', 'Séparer le superset', 'K.tabs.seance.unlinkSs(' + i + ')') : '',
      s.items.length > 1 ? tile('link', it.ss ? 'Autre partenaire' : 'Faire un superset', 'K.tabs.seance.openSs(' + i + ')') : '',
      it.k === 'barre' ? tile('weight', 'Disques', 'closeSheet();K.tabs.seance.plates(' + i + ')') : '',
      K.FEATURES.repcam && K.repcam.supports(it.exId) && it.unit !== 's' ? tile('camera', 'Compter (caméra)', 'closeSheet();K.repcam.open(' + i + ',' + Math.max(0, it.log.findIndex((x) => !x.done)) + ')') : '',
      it.log.some((y) => y.done) ? tile('rotate-ccw', 'Remettre à zéro', 'K.tabs.seance.resetItem(' + i + ')') : '',
      tile('plus', 'Ajouter un exercice', 'K.tabs.seance.openAddEx()'),
      s.items.length > 1 ? tile('grip-vertical', 'Réorganiser', 'K.tabs.seance.openOrder()') : '',
      s.items.length > 1 ? tile('x', 'Retirer l\'exercice', 'K.tabs.seance.removeItem(' + i + ')', 'red') : '',
      tile('list', 'Toute la séance', 'K.tabs.seance.setView(true)'),
      s.sportLight ? tile('rotate-ccw', 'Séance normale', 'K.persoUi.normal()') : ''
    ].filter(Boolean).join('');
    K.ui.openSheet('<div data-noscroll><div class="card-header"><div class="section-title" style="margin:0;min-width:0;">' + esc(it.name) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="menu-grid">' + tiles + '</div>'
      + '<textarea id="sessNote" class="sess-note" rows="1" maxlength="500" aria-label="Notes de séance" placeholder="Notes : sensations, douleur, sommeil…" onchange="K.tabs.seance.setNote(this.value)">' + esc(s.note) + '</textarea>'
      + '<div class="menu-end"><button type="button" class="btn-ghost red" onclick="closeSheet();K.tabs.seance.abandon()">Abandonner</button>'
      + '<button type="button" class="btn-primary" onclick="closeSheet();K.tabs.seance.finish()">Terminer la séance</button></div></div>');
  },

  /* ---------- v0.23 : changer la séance en cours (cette séance seulement, le programme ne bouge pas) ---------- */
  _sheetHead(title, sub) {
    return '<div class="card-header"><div style="min-width:0;"><div class="section-title" style="margin:0;">' + title + '</div>'
      + (sub ? '<div class="note" style="margin:2px 0 0;">' + sub + '</div>' : '') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
;
  },
  _back(i) { return '<button type="button" class="btn-ghost" style="width:100%;margin-top:8px;" onclick="K.tabs.seance.openMenu(' + i + ')">' + K.icon('chevron-left') + 'Retour</button>'; },
  _after(msg) { K.db.save(); K.ui.closeSheet(); K.app.render(); if (msg) K.ui.toast(msg); },

  /* v0.30.2 : ajouter un exercice pendant la séance (cette séance seulement, le programme ne bouge pas).
     Même choix que « Mes séances » : par muscle, recherche, exercices créés. */
  openAddEx() {
    const { s } = this._cur();
    if (!s) return;
    K.mineUi.openPick({ items: s.items, onPick: (id) => this.addEx(id), onClose: () => K.ui.closeSheet() });
  },
  addEx(exId) {
    const { p, s } = this._cur();
    const ex = K.exById[exId];
    if (!s || !ex) return;
    const sc = K.program.scheme(p, 'A', ex);
    const n = Math.max(1, Math.min(6, sc.sets || 3));
    const base = { exId, name: ex.n, k: ex.k, role: 'A', unit: sc.unit === 's' ? 's' : 'reps', sets: n, min: sc.min, max: sc.max, rest: sc.rest, rir: sc.rir, added: true };
    const sug = K.sessions.suggest(p, base);
    base.log = [];
    for (let k = 0; k < n; k++) base.log.push({ kg: sug.kg, reps: sug.reps, done: false });
    if (sug.up) base.up = true;
    if (sug.trial) base.trial = true;
    if (sug.start) base.start = sug.start;
    s.items.push(base);
    K.ui.haptic && K.ui.haptic();
    this._after(ex.n + ' ajouté en fin de séance.');
  },

  /* v0.35 : changer l'ordre des exercices en glissant (cette séance seulement, le programme ne bouge pas). */
  openOrder() {
    const { s } = this._cur();
    if (!s || s.items.length < 2) return;
    const esc = K.ui.esc, cur = this.focusIdx(s);
    const rows = s.items.map((it, i) => {
      const d = it.log.filter((y) => y.done).length, all = it.log.length > 0 && d === it.log.length;
      return '<div class="ro-row' + (all ? ' done' : '') + '" data-drag-i="' + i + '">' + K.exImages.thumb(it.exId, 44, false)
        + '<div class="ro-t"><b>' + esc(it.name) + '</b><span class="num">' + (all ? 'Terminé' : d + '/' + it.log.length + ' séries')
        + (i === cur && !all ? ' · affiché' : '') + (it.ss ? ' · superset ' + it.ss + it.ssPos : '') + '</span></div>'
        + K.drag.handle(it.name) + '</div>';
    }).join('');
    K.ui.openSheet(this._sheetHead('Réorganiser', 'Glisse la poignée pour changer l\'ordre')
      + '<div class="ro-list" data-drag="live">' + rows + '</div>'
      + '<p class="note">Pour cette séance seulement : ton programme ne change pas.</p>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:8px;" onclick="closeSheet()">Terminé</button>', { keepScroll: true });
  },
  dropItem(from, to) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[this.focusIdx(s)];
    K.drag.reorder(s.items, from, to);
    // Superset : le 1er de la paire reste celui qu'on fait en premier.
    const seen = {};
    s.items.forEach((x) => { if (x.ss) { seen[x.ss] = (seen[x.ss] || 0) + 1; x.ssPos = seen[x.ss]; } });
    // Exercice commencé : on reste dessus. Sinon on affiche le premier à faire dans le nouvel ordre.
    const d = it.log.filter((y) => y.done).length;
    K.state.liveIdx = d && d < it.log.length ? s.items.indexOf(it) : null;
    K.state.liveSet = null;
    K.db.save();
    K.app.render();
    this.openOrder();
  },

  /* Remplacer par un exercice qui travaille les mêmes muscles, avec le matériel du profil. */
  openReplace(i) {
    const { p, s } = this._cur();
    if (!s || !s.items[i]) return;
    const it = s.items[i], esc = K.ui.esc;
    const day = { exercises: s.items.map((x) => ({ exId: x.exId, role: x.role })) };
    const alts = K.program.alternatives(p, day, i, true).slice(0, 15);
    const rows = alts.map((e) => '<div class="list-row">' + K.exImages.thumb(e.id, 48, false) + '<div style="min-width:0;flex:1;"><div style="font-weight:600;">' + esc(e.n) + '</div>'
      + '<div class="note" style="margin:0;">' + e.m.map((m) => esc(K.MUSCLES[m])).join(', ') + '</div></div>'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.seance.replace(' + i + ',\'' + e.id + '\')">Choisir</button></div>').join('');
    K.ui.openSheet(this._sheetHead('Remplacer', esc(it.name) + ' · mêmes muscles, ton matériel')
      + '<div class="card" style="padding:4px 14px;">' + (rows || '<p class="note">Aucune autre option avec ton matériel.</p>') + '</div>'
      + '<p class="note">Pour cette séance seulement. Pour changer ton programme : onglet Entraînement.</p>' + this._back(i), { keepScroll: true });
  },
  replace(i, exId) {
    const { p, s } = this._cur();
    const ex = K.exById[exId], it = s && s.items[i];
    if (!ex || !it) return;
    if (it.log.some((y) => y.done) && !window.confirm('Les séries déjà faites sur ' + it.name + ' seront effacées. Remplacer ?')) return;
    const sc = K.program.scheme(p, it.role, ex);
    const n = Math.max(1, it.log.length);
    const base = { exId, name: ex.n, k: ex.k, role: it.role, unit: sc.unit === 's' ? 's' : 'reps', sets: n, min: sc.min, max: sc.max, rest: it.ss ? it.rest : sc.rest, rir: sc.rir };
    const sug = K.sessions.suggest(p, base);
    base.log = [];
    for (let k = 0; k < n; k++) base.log.push({ kg: sug.kg, reps: sug.reps, done: false });
    if (sug.up) base.up = true;
    if (sug.trial) base.trial = true;
    if (sug.start) base.start = sug.start;
    if (it.ss) { base.ss = it.ss; base.ssPos = it.ssPos; }
    if (K.learn && K.learn.noteSwap) K.learn.noteSwap(p, it.exId, exId);
    s.items[i] = base;
    K.state.liveIdx = i; K.state.liveSet = null;
    this._after('Remplacé par ' + ex.n + ' (cette séance).');
  },

  /* Temps de repos de cet exercice (cette séance). */
  RESTS: [30, 45, 60, 75, 90, 120, 150, 180, 240, 300],
  openRest(i) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it) return;
    const f = K.tabs.programme.fmtRest;
    K.ui.openSheet(this._sheetHead('Temps de repos', K.ui.esc(it.name))
      + '<div class="rest-pick">' + this.RESTS.map((r) => '<button type="button" class="chip' + (r === it.rest ? ' active' : '') + '" aria-pressed="' + (r === it.rest) + '" onclick="K.tabs.seance.setRest(' + i + ',' + r + ')">' + f(r) + '</button>').join('') + '</div>'
      + (it.ss ? '<p class="note">Superset : le même repos s\'applique aux 2 exercices.</p>' : '<p class="note">Pour cette séance seulement.</p>') + this._back(i), { keepScroll: true });
  },
  setRest(i, r) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it || !this.RESTS.includes(r)) return;
    s.items.forEach((x) => { if (x === it || (it.ss && x.ss === it.ss)) x.rest = r; });
    this._after('Repos : ' + K.tabs.programme.fmtRest(r) + '.');
  },

  /* Supersets */
  unlinkSs(i) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it || !it.ss) return;
    const tag = it.ss;
    s.items.forEach((x) => { if (x.ss === tag) { delete x.ss; delete x.ssPos; } });
    this._after('Superset séparé : repos normal après chaque série.');
  },
  openSs(i) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it) return;
    const esc = K.ui.esc;
    const rows = s.items.map((x, k) => (k === i || (it.ss && x.ss === it.ss) || x.log.every((y) => y.done)) ? ''
      : '<button type="button" class="menu-row" onclick="K.tabs.seance.linkSs(' + i + ',' + k + ')">' + K.exImages.thumb(x.exId, 36, false) + '<span>' + esc(x.name) + (x.ss ? ' <span class="note" style="margin:0;">(déjà en superset)</span>' : '') + '</span></button>').join('');
    K.ui.openSheet(this._sheetHead('Superset avec…', esc(it.name) + ' : les 2 exercices s\'enchaînent, repos après le 2e')
      + '<div class="menu-list">' + (rows || '<p class="note">Aucun autre exercice à faire dans cette séance.</p>') + '</div>' + this._back(i), { keepScroll: true });
  },
  linkSs(i, k) {
    const { s } = this._cur();
    const a = s && s.items[i], b = s && s.items[k];
    if (!a || !b || a === b) return;
    [a, b].forEach((x) => { if (x.ss) { const t = x.ss; s.items.forEach((y) => { if (y.ss === t) { delete y.ss; delete y.ssPos; } }); } });
    const used = new Set(s.items.map((x) => x.ss).filter(Boolean));
    let tag = 'A';
    for (let c = 65; c <= 72; c++) { if (!used.has(String.fromCharCode(c))) { tag = String.fromCharCode(c); break; } }
    if (used.has(tag)) return K.ui.toast('Trop de supersets dans cette séance.');
    const first = Math.min(i, k), second = Math.max(i, k);
    s.items[first].ss = s.items[second].ss = tag;
    s.items[first].ssPos = 1; s.items[second].ssPos = 2;
    s.items[first].rest = s.items[second].rest = Math.max(a.rest || 60, b.rest || 60);
    this._after('Superset : ' + s.items[first].name + ' puis ' + s.items[second].name + '.');
  },

  /* Remettre à zéro (séries non faites, valeurs gardées) ou retirer l'exercice de la séance. */
  resetItem(i) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it || !window.confirm('Remettre ' + it.name + ' à zéro ? Les séries cochées seront décochées.')) return;
    it.log.forEach((y) => { y.done = false; });
    K.state.liveIdx = i; K.state.liveSet = null;
    this._after('Exercice remis à zéro.');
  },
  removeItem(i) {
    const { s } = this._cur();
    const it = s && s.items[i];
    if (!it || s.items.length < 2) return;
    if (!window.confirm('Retirer ' + it.name + ' de cette séance ?' + (it.log.some((y) => y.done) ? ' Ses séries faites ne seront pas enregistrées.' : ''))) return;
    if (it.ss) { const t = it.ss; s.items.forEach((x) => { if (x.ss === t) { delete x.ss; delete x.ssPos; } }); }
    s.items.splice(i, 1);
    K.state.liveIdx = Math.min(i, s.items.length - 1); K.state.liveSet = null;
    this._after('Exercice retiré de la séance.');
  },

  /* Vue liste (toutes les séries d'un coup, comme avant). */
  renderList(p, s) {
    const esc = K.ui.esc;
    let total = 0, done = 0;
    s.items.forEach((it) => it.log.forEach((l) => { total++; if (l.done) done++; }));
    const pct = total ? Math.round(done / total * 100) : 0;

    let html = ''
      // v0.35.1 : retour à l'exercice dans le bandeau collé en haut (avant : « Un par un », qui partait en défilant).
      + '<div class="card live-head"><div class="lh-row">'
      +   '<button type="button" class="gbtn lh-back" aria-label="Revenir à l\'exercice" onclick="K.tabs.seance.setView(false)">' + K.icon('chevron-left') + '</button>'
      +   '<div class="lh-t"><div class="label-xs" style="margin:0;"><span class="live-dot"></span> En cours · <span class="num" id="sessClock">0:00</span></div>'
      +   '<div class="lh-n">' + esc(s.dayName) + (s.byCoach ? ' <span class="ai-mark">' + K.icon('sparkles') + 'coach</span>' : '') + '</div></div>'
      +   '<div class="note num" style="margin:0;white-space:nowrap;">' + done + '/' + total + ' séries</div></div>'
      +   '<div class="vol-track" style="height:6px;"><span class="vol-bar" style="top:0;bottom:0;width:' + pct + '%;"></span></div>'
      + '</div>';

    const notes = [];
    if (s.phase && K.cycle) notes.push('Cycle, semaine « ' + K.cycle.LABEL[s.phase] + ' » : ' + K.cycle.WHAT[s.phase]);
    if (s.adapted === 'moderate') notes.push('Version adaptée à ta forme : 1 répétition de plus en réserve, 1 série de moins sur les exercices secondaires.');
    if (s.adapted === 'easy') notes.push('Version allégée : moitié des séries, charges habituelles.');
    if (s.safety) notes.push('Séance ajustée à ton âge et à ton niveau : ' + (K.program.senior(p) ? 'pas de sauts, ' : '') + (K.program.teen(p) ? '6 répétitions au moins, ' : '') + 'pas de série jusqu\'à l\'échec.');
    if (s.fit) notes.push('Séance compressée pour ' + s.fit.minutes + ' min (~' + s.fit.after + ' min au lieu de ~' + s.fit.before + ')'
      + (s.items.some((it) => it.ss) ? ' : supersets = 2 exercices enchaînés, repos après le 2e' : '')
      + (s.fit.removed.length ? ' ; retiré : ' + esc(s.fit.removed.join(', ')) : '') + '.');
    if (s.sportLight) notes.push('Sport demain : jambes allégées (1 série de moins, 1 répétition de plus en réserve). <button type="button" class="link-btn" onclick="K.persoUi.normal()">Séance normale</button>');
    if (notes.length) html += '<div class="rationale-box">' + notes.join('<br>') + '</div>';
    html += s.items.map((it, i) => this.itemCard(p, s, it, i)).join('');
    html += '<div class="btn-pair" style="margin-bottom:14px;"><button type="button" class="btn-secondary" onclick="K.tabs.seance.openAddEx()">' + K.icon('plus') + 'Ajouter</button>'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.seance.openOrder()"' + (s.items.length > 1 ? '' : ' disabled') + '>' + K.icon('grip-vertical') + 'Réorganiser</button></div>';

    html += '<div class="card"><label class="label-xs" for="sessNote">Notes de séance</label>'
      + '<textarea id="sessNote" rows="2" maxlength="500" placeholder="Sensations, douleur, sommeil…" onchange="K.tabs.seance.setNote(this.value)">' + esc(s.note) + '</textarea></div>'
      + (s.cardio ? '<div class="chip-row" style="justify-content:center;margin-bottom:10px;">' + K.persoUi.cardioBtn(s) + '</div>' : '')
      + '<button type="button" class="btn-primary btn-big" style="margin-bottom:10px;" onclick="K.tabs.seance.finish()">Terminer et enregistrer</button>'
      + '<div style="text-align:center;margin-bottom:12px;"><button type="button" class="btn-ghost" onclick="K.tabs.seance.abandon()">Abandonner la séance</button></div>';
    return html;
  },

  itemCard(p, s, it, i) {
    const esc = K.ui.esc;
    const timed = it.unit === 's';
    const bw = it.k === 'pdc' || it.k === 'elastique';
    const reps = it.min === it.max ? String(it.min) : it.min + '-' + it.max;
    const last = K.sessions.last(p, it.exId, s.id);
    const lastTxt = last
      ? 'Dernière fois (' + K.ui.fmtDate(last.date).slice(0, 5) + ') : ' + last.sets.map((l) => (l.kg ? K.ui.fmtNum(l.kg) + '×' : '') + l.reps + (timed ? ' s' : '')).join(', ')
      : it.start ? 'Charge de départ d\'après ton record (' + it.start + ', −10 %). Ajuste si c\'est trop facile.'
      : it.trial ? 'Série d\'essai : commence léger, ' + it.min + ' rép. faciles, puis ajuste la charge.'
      : 'Première fois : choisis une charge où tu finis avec ' + (it.rir || '1-2') + ' rep(s) en réserve.';
    const allDone = it.log.length && it.log.every((l) => l.done);
    const workKg = (it.log.find((l) => !l.done) || it.log[0] || {}).kg;
    const warm = !it.log.some((l) => l.done) ? K.tools.warmup(it, workKg) : null;

    const rows = it.log.map((l, j) => ''
      + '<div class="set-row' + (l.done ? ' done' : '') + '">'
      +   '<span class="mono" style="color:var(--text-3);text-align:center;">' + (j + 1) + '</span>'
      +   '<div class="weight-stepper">'
      +     '<button type="button" aria-label="Moins" onclick="K.tabs.seance.stepKg(' + i + ',' + j + ',-1)">−</button>'
      +     '<input id="kg_' + i + '_' + j + '" type="text" inputmode="decimal" autocomplete="off" placeholder="' + (bw ? '0' : 'kg') + '" value="' + (l.kg == null ? '' : K.ui.fmtNum(l.kg)) + '" onchange="K.tabs.seance.setVal(' + i + ',' + j + ',\'kg\',this)">'
      +     '<button type="button" aria-label="Plus" onclick="K.tabs.seance.stepKg(' + i + ',' + j + ',1)">+</button>'
      +   '</div>'
      +   '<input id="reps_' + i + '_' + j + '" type="text" inputmode="numeric" autocomplete="off" style="text-align:center;padding:10px 4px;" placeholder="' + reps + '" value="' + (l.reps == null ? '' : l.reps) + '" onchange="K.tabs.seance.setVal(' + i + ',' + j + ',\'reps\',this)">'
      +   '<button type="button" class="set-check' + (l.done ? ' checked' : '') + (this._just(i, j) ? ' just' : '') + '" aria-label="Série faite" onclick="K.tabs.seance.toggle(' + i + ',' + j + ')">' + K.icon('check') + '</button>'
      + '</div>').join('');

    return ''
      + '<div class="exo-card' + (allDone ? ' exo-done' : '') + '">'
      +   '<div class="card-header" style="margin-bottom:4px;align-items:flex-start;">'
      +     K.exImages.thumb(it.exId, 60, true)
      +     '<div style="min-width:0;flex:1;"><div class="exo-name" style="margin:0 0 4px;">' + (K.exById[it.exId] ? '<button type="button" class="name-link" aria-label="Voir le mouvement : ' + esc(it.name) + '" onclick="K.exImages.open(\'' + it.exId + '\')">' + (i + 1) + '. ' + esc(it.name) + '</button>' : (i + 1) + '. ' + esc(it.name))
      +       (it.ss ? ' <span class="tag tag-accent">Superset ' + it.ss + it.ssPos + '</span>' : '') + '</div>'
      +     '<div class="scheme-line mono" style="margin:0;"><b>' + it.sets + ' × ' + reps + '</b>' + (timed ? ' s' : ' reps') + ' · repos ' + K.tabs.programme.fmtRest(it.rest) + ' · RIR ' + esc(it.rir) + '</div></div>'
      +     (it.up ? '<span class="tag tag-green" style="flex-shrink:0;">↑ charge</span>' : '')
      +   '</div>'
      +   '<div class="note" style="margin:4px 0 8px;">' + esc(lastTxt) + '</div>'
      +   K.exImages.button(it.exId)
      +   (K.FEATURES.repcam && K.repcam.supports(it.exId) && !timed && !allDone ? ' <button type="button" class="link-btn" style="margin-left:12px;" onclick="K.repcam.open(' + i + ',' + Math.max(0, it.log.findIndex((x) => !x.done)) + ')">Compter mes reps</button>' : '')
      +   (warm ? '<div class="warmup-line"><b>Échauffement</b> ' + warm.map((w) => K.ui.fmtNum(w.kg) + '×' + w.reps).join(' · ') + '</div>' : '')
      +   '<div class="set-row set-head"><span>#</span><span>' + (bw ? 'Lest (kg)' : 'Charge (kg)') + '</span><span>' + (timed ? 'Secondes' : 'Reps') + '</span><span></span></div>'
      +   rows
      +   '<div class="btn-row" style="margin-top:8px;">'
      +     '<button type="button" class="btn-ghost" onclick="K.tabs.seance.addSet(' + i + ')">' + K.icon('plus') + 'Série</button>'
      +     '<button type="button" class="btn-ghost" onclick="K.tabs.seance.removeSet(' + i + ')">' + K.icon('minus') + 'Série</button>'
      +     '<button type="button" class="btn-ghost" onclick="K.timer.start(' + it.rest + ')">' + K.tabs.programme.fmtRest(it.rest) + '</button>'
      +     (it.k === 'barre' ? '<button type="button" class="btn-ghost" onclick="K.tabs.seance.plates(' + i + ')">Disques</button>' : '')
      +   '</div>'
      + '</div>';
  },

  plates(i) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    const l = it.log.find((x) => !x.done) || it.log[it.log.length - 1];
    K.tools.openPlates(l && l.kg ? l.kg : K.tools.barKg());
  },

  _cur() {
    const p = K.profiles.active();
    return { p, s: p && p.activeSession };
  },

  setVal(i, j, field, el) {
    const { s } = this._cur();
    if (!s) return;
    const l = s.items[i].log[j];
    const raw = String(el.value).trim();
    if (raw === '') { l[field] = null; this._cmpUpd(i, j); K.db.save(); return; }
    const n = K.profiles._num(raw);
    const max = field === 'kg' ? 600 : 999;
    if (!isFinite(n) || n < 0 || n > max) {
      K.ui.toast(field === 'kg' ? 'Charge : un nombre entre 0 et 600.' : 'Répétitions : un nombre entier.');
      el.value = l[field] == null ? '' : K.ui.fmtNum(l[field]);
      return;
    }
    const old = l[field];
    l[field] = field === 'kg' ? Math.round(n * 100) / 100 : Math.round(n);
    // Une nouvelle charge est recopiée sur les séries suivantes pas encore faites qui avaient l'ancienne.
    if (field === 'kg') this._propagate(s.items[i], j, old);
    this._cmpUpd(i, j);
    K.db.save();
  },

  _propagate(it, j, old) {
    for (let k = j + 1; k < it.log.length; k++) {
      const n = it.log[k];
      if (!n.done && (n.kg === old || n.kg == null)) {
        n.kg = it.log[j].kg;
        const el = document.getElementById('kg_' + this._idx(it) + '_' + k);
        if (el) el.value = n.kg == null ? '' : K.ui.fmtNum(n.kg);
      }
    }
  },
  _idx(it) { return this._cur().s.items.indexOf(it); },

  stepKg(i, j, dir) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    const l = it.log[j];
    const old = l.kg;
    const v = Math.max(0, Math.round(((l.kg || 0) + dir * K.sessions.step(it)) * 100) / 100);
    l.kg = v;
    const el = document.getElementById('kg_' + i + '_' + j);
    if (el) el.value = K.ui.fmtNum(v);
    this._propagate(it, j, old);
    this._cmpUpd(i, j);
    K.db.save();
  },

  toggle(i, j) {
    const { p, s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    const l = it.log[j];
    // Relit les champs au cas où le changement n'a pas encore été pris en compte.
    ['kg', 'reps'].forEach((f) => {
      const el = document.getElementById(f + '_' + i + '_' + j);
      if (el && String(el.value).trim() !== '' && isFinite(K.profiles._num(el.value))) l[f] = f === 'kg' ? K.profiles._num(el.value) : Math.round(K.profiles._num(el.value));
    });
    if (!l.done && (l.reps == null || l.reps <= 0)) { K.ui.toast(it.unit === 's' ? 'Indique la durée tenue.' : 'Indique le nombre de répétitions.'); return; }
    l.done = !l.done;
    K.db.save();
    K.state.liveSet = null;
    if (l.done && !K.state.liveList) { K.state.liveIdx = this.nextIdx(s, i); }
    if (l.done) {
      K.ui.haptic();
      this._justDone = i + '_' + j;
      const pr = this.liveRecord(p, s, it, l);
      if (pr && K.motion) K.motion.celebrate('Nouveau record', it.name + ' · ' + K.ui.fmtNum(l.kg) + ' kg × ' + l.reps, '1RM estimé ' + K.ui.fmtNum(pr.e1rm) + ' kg (avant ' + K.ui.fmtNum(pr.prev) + ')');
      const isLast = i === s.items.length - 1 && it.log.every((x) => x.done);
      // Superset : après le 1er exercice de la paire, on enchaîne (15 s pour s'installer).
      const partner = it.ssPos === 1 ? s.items.find((x) => x !== it && x.ss === it.ss) : null;
      if (partner && partner.log.some((x) => !x.done)) { K.timer.start(15); K.ui.toast('Superset : enchaîne avec ' + partner.name + '.'); }
      else if (!isLast) K.timer.start(it.rest);
    }
    K.app.render();
    this._justDone = null;
  },
  /* v0.18.7 : la série qu'on vient de cocher (pour dessiner sa coche une seule fois). */
  _just(i, j) { return this._justDone === i + '_' + j; },
  /* Record battu pendant la séance : meilleur 1RM estimé que toutes les séances d'avant
     ET que les autres séries déjà faites aujourd'hui sur cet exercice. Pas de record
     la première fois qu'on fait un exercice (comme le bilan de fin de séance). */
  liveRecord(p, s, it, l) {
    if (it.unit === 's') return null;
    const S = K.sessions, e = S.e1rm(l.kg, l.reps);
    if (!e) return null;
    const before = S.records(p)[it.exId];
    if (!before || e <= before.e1rm) return null;
    let today = 0;
    s.items.forEach((x) => { if (x.exId === it.exId) x.log.forEach((y) => { if (y !== l && y.done) today = Math.max(today, S.e1rm(y.kg, y.reps)); }); });
    return e > today ? { e1rm: e, prev: Math.max(before.e1rm, today) } : null;
  },

  addSet(i) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    if (it.log.length >= 12) return;
    const prev = it.log[it.log.length - 1] || { kg: null, reps: it.min };
    it.log.push({ kg: prev.kg, reps: prev.reps, done: false });
    K.db.save();
    K.app.render();
  },

  removeSet(i) {
    const { s } = this._cur();
    if (!s) return;
    const it = s.items[i];
    if (!it.log.length) return;
    const l = it.log[it.log.length - 1];
    if (l.done && !window.confirm('Cette série est déjà validée. La retirer ?')) return;
    it.log.pop();
    K.db.save();
    K.app.render();
  },

  setNote(v) {
    const { s } = this._cur();
    if (!s) return;
    s.note = String(v).slice(0, 500);
    K.db.save();
  },

  finish() {
    const { p, s } = this._cur();
    if (!s) return;
    const n = s.items.reduce((a, it) => a + it.log.filter((l) => l.done).length, 0);
    if (!n) {
      if (window.confirm('Aucune série validée (« Série faite »). Abandonner la séance sans l\'enregistrer ?')) this._drop();
      return;
    }
    const total = s.items.reduce((a, it) => a + it.log.length, 0);
    if (n < total && !window.confirm((total - n) + ' série(s) non validée(s) ne seront pas enregistrées. Terminer quand même ?')) return;
    const saved = K.sessions.finish(p);
    K.club.onSessionEnd(p, saved);
    K.tools.keepAwake(false);
    K.timer.stop();
    K.app.render();
    if (saved) this.openSummary(saved);
  },

  abandon() {
    if (!window.confirm('Abandonner la séance ? Les séries notées seront perdues.')) return;
    this._drop();
  },
  _drop() {
    const { p } = this._cur();
    if (this._moveUndo && this._moveUndo.s === p.activeSession) p.weekMove = this._moveUndo.wm;
    this._moveUndo = null;
    p.activeSession = null;
    K.db.save();
    K.club.onSessionEnd(p, null);
    K.tools.keepAwake(false);
    K.timer.stop();
    K.app.render();
  },

  /* ---------- Bilans ---------- */
  openSummary(s) {
    const p = K.profiles.active();
    const sm = K.sessions.summary(s);
    const prs = K.sessions.newRecords(p, s);
    // v0.18.7 : les chiffres montent l'un après l'autre, puis les records apparaissent.
    const box = (v, l, to, dec, suf) => '<div class="macro-box"><div class="macro-val num" data-to="' + to + '"' + (dec ? ' data-dec="' + dec + '"' : '') + ' data-suf="' + suf + '">' + v + '</div><div class="macro-lbl">' + l + '</div></div>';
    K.ui.openSheet(''
      + ''
      + '<div class="sum-ico" style="text-align:center;margin-top:6px;">' + K.icon(prs.length ? 'trophy' : 'circle-check', 'ico-xl') + '</div>'
      + '<div class="section-title" style="text-align:center;">Séance enregistrée</div>'
      + '<div class="grid-3" style="margin:12px 0;">' + box(sm.minutes + ' min', 'durée', sm.minutes, 0, ' min') + box(sm.sets, 'séries', sm.sets, 0, '') + box(K.ui.fmtNum(sm.volume / 1000, 1) + ' t', 'volume', Math.round(sm.volume / 100) / 10, 1, ' t') + '</div>'
      + (prs.length
        ? '<div class="card"><div class="label-xs" style="color:var(--green);">Nouveaux records (1RM estimé)</div>'
          + prs.map((r, k) => '<div class="list-row pr-row k-rise" style="animation-delay:' + (0.75 + k * 0.12).toFixed(2) + 's"><span>' + K.ui.esc(r.name) + '</span><span class="pr-v"><b>' + K.ui.fmtNum(r.e1rm) + ' kg</b><small>avant ' + K.ui.fmtNum(r.prev) + '</small></span></div>').join('') + '</div>'
        : '<p class="note" style="text-align:center;">La prochaine séance proposera les charges à partir de celle-ci.</p>')
      + (K.medalsUi ? K.medalsUi.afterSession(p) : '') // v0.22 : nouvelles médailles
      + (s.cardio ? '<div class="chip-row" style="justify-content:center;margin-bottom:8px;">' + K.persoUi.cardioBtn(s) + '</div>' : '')
      + '<div class="label-xs" style="text-align:center;margin-top:4px;">Cette séance était…</div>'
      + '<div class="segmented seg-3 rate-row" role="group" aria-label="Difficulté de la séance">' + K.learn.RATINGS.map(([v, l]) => '<button type="button" class="' + (s.rating === v ? 'active' : '') + '" aria-pressed="' + (s.rating === v) + '" onclick="K.tabs.seance.rate(\'' + s.id + '\',\'' + v + '\')">' + l + '</button>').join('') + '</div>'
      + '<p class="note" style="text-align:center;margin:4px 0 12px;">Après 3 séances dures ou faciles de suite, je te propose d\'ajuster.</p>'
      + (K.gemini.enabled() ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.coach.open(K.coach.QUICK[0][1], true)">Analyser avec le coach IA</button>' : '')
      + (K.mineUi ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.mineUi.saveFrom(\'' + s.id + '\')">' + K.icon('save') + (s.mine && K.mine.get(p, s.mine) ? 'Mettre à jour ma séance' : 'Enregistrer comme ma séance') + '</button>' : '')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.story.share(\'' + s.id + '\')">' + K.icon('share') + 'Partager l\'image (story)</button>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet()">Fermer</button>');
    if (K.motion) K.motion.summary(document.querySelector('.sheet-panel'));
  },
  rate(id, v) {
    const p = K.profiles.active();
    if (!K.learn.rate(p, id, v)) return;
    K.ui.haptic();
    const s = p.sessions.find((x) => x.id === id);
    document.querySelectorAll('.rate-row button').forEach((b, i) => { const on = s.rating === K.learn.RATINGS[i][0]; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  },

  openDetail(id) {
    const p = K.profiles.active();
    const s = p.sessions.find((x) => x.id === id);
    if (!s) return;
    const esc = K.ui.esc;
    const sm = K.sessions.summary(s);
    const items = s.items.map((it) => '<div class="list-row" style="align-items:flex-start;"><span style="min-width:0;">' + esc(it.name) + '</span>'
      + '<span class="pr-v sets-v">' + it.log.map((l) => '<span>' + (l.kg ? K.ui.fmtNum(l.kg) + ' kg × ' : '') + l.reps + (it.unit === 's' ? ' s' : '') + '</span>').join('') + '</span></div>').join('');
    K.ui.openSheet(''
      + '<div class="card-header"><div><div class="section-title" style="margin:0;">' + esc(s.dayName) + '</div>'
      + '<div class="note" style="margin:2px 0 0;">' + K.ui.fmtDate(s.date) + ' · ' + sm.minutes + ' min · ' + sm.sets + ' séries · ' + K.ui.fmtNum(sm.volume / 1000, 1) + ' t</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="card" style="padding:4px 14px;">' + items + '</div>'
      + (s.note ? '<div class="rationale-box">' + esc(s.note) + '</div>' : '')
      + (K.mineUi ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.mineUi.saveFrom(\'' + s.id + '\')">' + K.icon('save') + (s.mine && K.mine.get(p, s.mine) ? 'Mettre à jour ma séance' : 'Enregistrer comme ma séance') + '</button>' : '')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.story.share(\'' + s.id + '\')">' + K.icon('share') + 'Partager l\'image (story)</button>'
      + '<button type="button" class="btn-danger" style="width:100%;" onclick="K.tabs.seance.removeSession(\'' + s.id + '\')">Supprimer cette séance</button>');
  },

  removeSession(id) {
    if (!window.confirm('Supprimer définitivement cette séance de l\'historique ?')) return;
    K.sessions.remove(K.profiles.active(), id);
    K.ui.closeSheet();
    K.app.render();
  }
};

if (K.drag) K.drag.handlers.live = (arg, from, to) => K.tabs.seance.dropItem(from, to);

/* v0.23 : sur iPhone (appli installée, iOS 26), après la saisie d'une charge le clavier se ferme
   mais la page reste décalée : une grande bande vide apparaît sous la séance. On remet la page en place. */
if (typeof document !== 'undefined') document.addEventListener('focusout', (e) => {
  if (!document.body.classList.contains('live') || !e.target || !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  setTimeout(() => { if (!document.activeElement || !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) window.scrollTo(0, 0); }, 80);
});
