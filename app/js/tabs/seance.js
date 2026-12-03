/* ============================================================================
   Kinetiks — ONGLET SÉANCE
   Avant : choix du jour et historique. Pendant : une ligne par série
   (charge, répétitions, ✓). Valider une série lance le minuteur de repos.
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

  /* ---------- Avant la séance ---------- */
  renderIdle(p) {
    const esc = K.ui.esc;
    const prog = p.program;
    const di = this._pickDay != null && this._pickDay < prog.days.length ? this._pickDay : K.tabs.programme.dayIndex(prog);
    const day = prog.days[di];
    const opts = prog.days.map((d, i) => '<option value="' + i + '"' + (i === di ? ' selected' : '') + '>'
      + esc(K.program.WEEKDAYS[d.weekday] + ' · ' + d.name) + '</option>').join('');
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
      +   '<div style="margin:10px 0 12px;">' + (preview || '<p class="note">Aucun exercice ce jour-là.</p>') + '</div>'
      +   '<button type="button" class="btn-primary" style="width:100%;font-size:16px;padding:14px;"' + (day.exercises.length ? '' : ' disabled')
      +     ' onclick="K.tabs.seance.start(' + di + ')">▶ Démarrer la séance (~' + K.program.duration(day) + ' min)</button>'
      +   '<p class="note">↑ = charge augmentée : la dernière fois, tu as atteint le haut de la fourchette sur toutes les séries.</p>'
      + '</div>'
      + this.historyCard(p)
      + '<div class="card">'
      +   '<div class="label-xs">Minuteur libre</div>'
      +   '<div class="grid-4">' + [60, 90, 120, 180].map((s) => '<button type="button" class="btn-secondary" onclick="K.timer.start(' + s + ')">' + K.tabs.programme.fmtRest(s) + '</button>').join('') + '</div>'
      + '</div>';
  },

  historyCard(p) {
    const esc = K.ui.esc;
    const list = p.sessions.slice().reverse().slice(0, 15);
    const rows = list.map((s) => {
      const sm = K.sessions.summary(s);
      return '<button type="button" class="list-row hist-row" onclick="K.tabs.seance.openDetail(\'' + s.id + '\')">'
        + '<span style="min-width:0;text-align:left;"><b>' + esc(s.dayName) + '</b><br><span class="note mono" style="margin:0;">' + K.ui.fmtDate(s.date) + ' · ' + sm.minutes + ' min</span></span>'
        + '<span class="mono" style="text-align:right;white-space:nowrap;">' + sm.sets + ' séries<br><span class="note" style="margin:0;">' + K.ui.fmtNum(sm.volume / 1000, 1) + ' t</span></span></button>';
    }).join('');
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Historique</div>'
      + '<span class="tag">' + p.sessions.length + ' séance' + (p.sessions.length > 1 ? 's' : '') + '</span></div>'
      + (rows || '<p class="note">Aucune séance enregistrée pour l\'instant.</p>') + '</div>';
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
    K.sessions.start(p, di, opts);
    K.ui.haptic();
    K.club.onSessionStart(p);
    this._pickDay = null;
    K.state.tab = 'seance';
    K.app.render();
    window.scrollTo(0, 0);
  },

  /* ---------- Pendant la séance ---------- */
  renderLive(p, s) {
    const esc = K.ui.esc;
    let total = 0, done = 0;
    s.items.forEach((it) => it.log.forEach((l) => { total++; if (l.done) done++; }));
    const pct = total ? Math.round(done / total * 100) : 0;

    let html = ''
      + '<div class="card live-head">'
      +   '<div class="card-header" style="margin-bottom:8px;"><div><div class="label-xs" style="margin:0;"><span class="live-dot"></span> En cours</div>'
      +   '<div style="font-weight:700;font-size:17px;margin-top:4px;">' + esc(s.dayName) + '</div></div>'
      +   '<div style="text-align:right;"><div id="sessClock" class="mono" style="font-size:22px;font-weight:700;color:var(--accent);">0:00</div>'
      +   '<div class="note mono" style="margin:0;">' + done + '/' + total + ' séries</div></div></div>'
      +   '<div class="vol-track" style="height:6px;"><span class="vol-bar" style="top:0;bottom:0;width:' + pct + '%;"></span></div>'
      + '</div>';

    const notes = [];
    if (s.phase && K.cycle) notes.push('Cycle, semaine « ' + K.cycle.LABEL[s.phase] + ' » : ' + K.cycle.WHAT[s.phase]);
    if (s.adapted === 'moderate') notes.push('Version adaptée à ta forme : 1 répétition de plus en réserve, 1 série de moins sur les exercices secondaires.');
    if (s.adapted === 'easy') notes.push('Version allégée : moitié des séries, charges habituelles.');
    if (s.fit) notes.push('Séance compressée pour ' + s.fit.minutes + ' min (~' + s.fit.after + ' min au lieu de ~' + s.fit.before + ')'
      + (s.items.some((it) => it.ss) ? ' : supersets = 2 exercices enchaînés, repos après le 2e' : '')
      + (s.fit.removed.length ? ' ; retiré : ' + esc(s.fit.removed.join(', ')) : '') + '.');
    if (notes.length) html += '<div class="rationale-box">' + notes.join('<br>') + '</div>';
    html += s.items.map((it, i) => this.itemCard(p, s, it, i)).join('');

    html += '<div class="card"><label class="label-xs" for="sessNote">Notes de séance</label>'
      + '<textarea id="sessNote" rows="2" maxlength="500" placeholder="Sensations, douleur, sommeil…" onchange="K.tabs.seance.setNote(this.value)">' + esc(s.note) + '</textarea></div>'
      + '<button type="button" class="btn-primary" style="width:100%;font-size:16px;padding:14px;margin-bottom:10px;" onclick="K.tabs.seance.finish()">✓ Terminer et enregistrer</button>'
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
      +   '<button type="button" class="set-check' + (l.done ? ' checked' : '') + '" aria-label="Série faite" onclick="K.tabs.seance.toggle(' + i + ',' + j + ')">✓</button>'
      + '</div>').join('');

    return ''
      + '<div class="exo-card' + (allDone ? ' exo-done' : '') + '">'
      +   '<div class="card-header" style="margin-bottom:4px;align-items:flex-start;">'
      +     K.exImages.thumb(it.exId, 60, true)
      +     '<div style="min-width:0;flex:1;"><div class="exo-name" style="margin:0 0 4px;">' + (i + 1) + '. ' + esc(it.name)
      +       (it.ss ? ' <span class="tag tag-accent">Superset ' + it.ss + it.ssPos + '</span>' : '') + '</div>'
      +     '<div class="scheme-line mono" style="margin:0;"><b>' + it.sets + ' × ' + reps + '</b>' + (timed ? ' s' : ' reps') + ' · repos ' + K.tabs.programme.fmtRest(it.rest) + ' · RIR ' + esc(it.rir) + '</div></div>'
      +     (it.up ? '<span class="tag tag-green" style="flex-shrink:0;">↑ charge</span>' : '')
      +   '</div>'
      +   '<div class="note" style="margin:4px 0 8px;">' + esc(lastTxt) + '</div>'
      +   K.exImages.button(it.exId)
      +   (K.repcam.supports(it.exId) && !timed && !allDone ? ' <button type="button" class="link-btn" style="margin-left:12px;" onclick="K.repcam.open(' + i + ',' + Math.max(0, it.log.findIndex((x) => !x.done)) + ')">Compter mes reps</button>' : '')
      +   (warm ? '<div class="warmup-line"><b>Échauffement</b> ' + warm.map((w) => K.ui.fmtNum(w.kg) + '×' + w.reps).join(' · ') + '</div>' : '')
      +   '<div class="set-row set-head"><span>#</span><span>' + (bw ? 'Lest (kg)' : 'Charge (kg)') + '</span><span>' + (timed ? 'Secondes' : 'Reps') + '</span><span></span></div>'
      +   rows
      +   '<div class="btn-row" style="margin-top:8px;">'
      +     '<button type="button" class="btn-ghost" onclick="K.tabs.seance.addSet(' + i + ')">＋ Série</button>'
      +     '<button type="button" class="btn-ghost" onclick="K.tabs.seance.removeSet(' + i + ')">− Série</button>'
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
    if (raw === '') { l[field] = null; K.db.save(); return; }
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
    K.db.save();
  },

  toggle(i, j) {
    const { s } = this._cur();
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
    if (l.done) {
      K.ui.haptic();
      const isLast = i === s.items.length - 1 && it.log.every((x) => x.done);
      // Superset : après le 1er exercice de la paire, on enchaîne (15 s pour s'installer).
      const partner = it.ssPos === 1 ? s.items.find((x) => x !== it && x.ss === it.ss) : null;
      if (partner && partner.log.some((x) => !x.done)) { K.timer.start(15); K.ui.toast('Superset : enchaîne avec ' + partner.name + '.'); }
      else if (!isLast) K.timer.start(it.rest);
    }
    K.app.render();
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
      if (window.confirm('Aucune série validée (bouton ✓). Abandonner la séance sans l\'enregistrer ?')) this._drop();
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
    const box = (v, l) => '<div class="macro-box"><div class="macro-val">' + v + '</div><div class="macro-lbl">' + l + '</div></div>';
    K.ui.openSheet(''
      + ''
      + '<div style="text-align:center;margin-top:6px;">' + K.icon(prs.length ? 'trophy' : 'circle-check', 'ico-xl') + '</div>'
      + '<div class="section-title" style="text-align:center;">Séance enregistrée</div>'
      + '<div class="grid-3" style="margin:12px 0;">' + box(sm.minutes + ' min', 'durée') + box(sm.sets, 'séries') + box(K.ui.fmtNum(sm.volume / 1000, 1) + ' t', 'volume') + '</div>'
      + (prs.length
        ? '<div class="card"><div class="label-xs" style="color:var(--green);">Nouveaux records (1RM estimé)</div>'
          + prs.map((r) => '<div class="list-row"><span>' + K.ui.esc(r.name) + '</span><span class="mono"><b>' + K.ui.fmtNum(r.e1rm) + ' kg</b> <span class="note">(' + K.ui.fmtNum(r.prev) + ')</span></span></div>').join('') + '</div>'
        : '<p class="note" style="text-align:center;">La prochaine séance proposera les charges à partir de celle-ci.</p>')
      + (K.gemini.enabled() ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.coach.open(K.coach.QUICK[0][1], true)">Analyser avec le coach IA</button>' : '')
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:8px;" onclick="K.story.share(\'' + s.id + '\')">' + K.icon('share') + 'Partager l\'image (story)</button>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet()">Fermer</button>');
  },

  openDetail(id) {
    const p = K.profiles.active();
    const s = p.sessions.find((x) => x.id === id);
    if (!s) return;
    const esc = K.ui.esc;
    const sm = K.sessions.summary(s);
    const items = s.items.map((it) => '<div class="list-row" style="align-items:flex-start;"><span style="min-width:0;">' + esc(it.name) + '</span>'
      + '<span class="mono" style="text-align:right;font-size:12px;">' + it.log.map((l) => (l.kg ? K.ui.fmtNum(l.kg) + ' kg × ' : '') + l.reps + (it.unit === 's' ? ' s' : '')).join('<br>') + '</span></div>').join('');
    K.ui.openSheet(''
      + '<div class="card-header"><div><div class="section-title" style="margin:0;">' + esc(s.dayName) + '</div>'
      + '<div class="note" style="margin:2px 0 0;">' + K.ui.fmtDate(s.date) + ' · ' + sm.minutes + ' min · ' + sm.sets + ' séries · ' + K.ui.fmtNum(sm.volume / 1000, 1) + ' t</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
      + '<div class="card" style="padding:4px 14px;">' + items + '</div>'
      + (s.note ? '<div class="rationale-box">' + esc(s.note) + '</div>' : '')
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
