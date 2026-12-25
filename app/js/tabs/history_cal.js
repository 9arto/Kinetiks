/* ============================================================================
   Kinetiks — CALENDRIER DES SÉANCES (v0.37, remplace l'historique)
   Vue Mois (séances faites, prévues, cardio) et vue Année (12 mois).
   Ajouter une séance oubliée, corriger une séance faite : brouillon en mémoire,
   enregistré par K.sessions.upsert. (K.calendar = export vers l'agenda, autre chose.)
   ============================================================================ */
window.K = window.K || {};

(() => {
const pad = (n) => String(n).padStart(2, '0');
const WD = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const wdOf = (iso) => (new Date(iso + 'T12:00:00').getDay() + 6) % 7;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

K.calUi = {
  AHEAD: 2, // mois affichables après le mois en cours

  /* ---------- Calculs (testés dans tests/v037_test.js) ---------- */
  addMonth(ym, n) {
    const t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
    return Math.floor(t / 12) + '-' + pad(t % 12 + 1);
  },
  /* Jours du mois, avec les cases vides avant le 1er (semaine du lundi). */
  cells(ym) {
    const n = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
    const out = new Array(wdOf(ym + '-01')).fill(null);
    for (let d = 1; d <= n; d++) out.push(ym + '-' + pad(d));
    return out;
  },
  first(p) {
    const all = p.sessions.map((s) => s.date).concat((p.cardioLog || []).map((x) => x.date), K.ui.today()).sort();
    return all[0].slice(0, 7);
  },
  last() { return this.addMonth(K.ui.today().slice(0, 7), this.AHEAD); },
  byDate(p) {
    const m = {};
    p.sessions.forEach((s) => { (m[s.date] = m[s.date] || []).push(s); });
    return m;
  },
  /* Séance prévue ce jour-là : { i, day } ou null. Jamais dans le passé (pas de « manquée »). */
  planned(p, iso) {
    const today = K.ui.today();
    if (iso < today || !p.program || !Array.isArray(p.program.days)) return null;
    const mon = K.cycle.monday(today), cur = K.cycle.monday(iso) === mon;
    const days = (cur && K.tweaks ? K.tweaks.effective(p) : p.program).days;
    const i = days.findIndex((d) => d.weekday === wdOf(iso) && d.exercises.length);
    if (i < 0) return null;
    if (p.sessions.some((s) => s.date === iso || (cur && s.date >= mon && s.dayId === days[i].id))) return null;
    return { i, day: days[i] };
  },
  totals(list) {
    const t = { n: list.length, minutes: 0, volume: 0 };
    list.forEach((s) => { const m = K.sessions.summary(s); t.minutes += m.minutes; t.volume += m.volume; });
    return t;
  },

  /* ---------- Navigation ---------- */
  ym() { return K.state.calYm || K.ui.today().slice(0, 7); },
  view(v) { K.state.trainView = v; K.ui.haptic(); K.app.render(); window.scrollTo(0, 0); },
  open(ym) { K.state.calMode = 'm'; K.state.calYm = ym || null; K.state.calDay = null; K.state.tab = 'programme'; this.view('cal'); },
  mode(m) { K.state.calMode = m; K.ui.haptic(); K.app.render(); },
  go(n) {
    const p = K.profiles.active();
    const to = this.addMonth(this.ym(), K.state.calMode === 'y' ? n * 12 : n), lo = this.first(p), hi = this.last();
    K.state.calYm = to < lo ? lo : to > hi ? hi : to;
    K.state.calDay = null;
    K.ui.haptic();
    K.app.render();
  },
  pick(iso) { K.state.calDay = iso; K.ui.haptic(); K.app.render(); },
  seeDay(i) { K.state.trainView = 'prog'; K.app.selectDay(i); window.scrollTo(0, 0); },

  /* ---------- Affichage ---------- */
  tabs(v) {
    const b = (k, l) => '<button type="button" class="' + (v === k ? 'active' : '') + '" aria-pressed="' + (v === k) + '" onclick="K.calUi.view(\'' + k + '\')">' + l + '</button>';
    return '<div class="segmented cal-tabs" role="group" aria-label="Affichage">' + b('prog', 'Programme') + b('cal', 'Calendrier') + '</div>';
  },
  render(p) {
    const y = K.state.calMode === 'y';
    return '<div class="cal">' + (y ? this.year(p) : this.month(p)) + '</div>'
      + '<button type="button" class="btn-secondary cal-add" onclick="K.calUi.add()">' + K.icon('plus') + 'Ajouter une séance oubliée</button>';
  },
  head(title, lo, hi, what) {
    const m = K.state.calMode === 'y' ? 'y' : 'm';
    const b = (k, l) => '<button type="button" class="' + (m === k ? 'active' : '') + '" aria-pressed="' + (m === k) + '" onclick="K.calUi.mode(\'' + k + '\')">' + l + '</button>';
    const ar = (n, off, ic, l) => '<button type="button" class="cal-ar" aria-label="' + l + '"' + (off ? ' disabled' : '') + ' onclick="K.calUi.go(' + n + ')">' + K.icon(ic) + '</button>';
    return '<div class="cal-head"><h2 class="cal-title" aria-live="polite">' + title + '</h2>'
      + ar(-1, lo, 'chevron-left', what + ' d\'avant') + ar(1, hi, 'chevron-right', what + ' d\'après') + '</div>'
      + '<div class="cal-mode" role="group" aria-label="Mois ou année">' + b('m', 'Mois') + b('y', 'Année') + '</div>';
  },
  stats(t) {
    const h = Math.floor(t.minutes / 60), m = t.minutes % 60;
    const box = (v, l) => '<div><b class="num">' + v + '</b><span>' + l + '</span></div>';
    return '<div class="card cal-stats">' + box(t.n, 'séance' + (t.n > 1 ? 's' : '')) + box(h ? h + ' h' + (m ? ' ' + pad(m) : '') : m + ' min', 'de sport') + box(K.ui.fmtNum(t.volume / 1000, 1) + ' t', 'soulevées') + '</div>';
  },
  month(p) {
    const esc = K.ui.esc, today = K.ui.today(), ym = this.ym(), by = this.byDate(p);
    const cardio = new Set((p.cardioLog || []).map((x) => x.date));
    const sel = K.state.calDay && K.state.calDay.slice(0, 7) === ym ? K.state.calDay : ym === today.slice(0, 7) ? today : null;
    let hasP = false, hasC = false;
    const grid = this.cells(ym).map((iso) => {
      if (!iso) return '<span></span>';
      const ses = by[iso] || [], pr = ses.length ? null : this.planned(p, iso), c = cardio.has(iso);
      if (pr) hasP = true;
      if (c) hasC = true;
      const cls = ses.length ? ' f' : pr ? ' p' : c ? ' c' : '';
      const mark = ses.length ? K.program.abbr(ses[0].dayName) + (ses.length > 1 ? ' +' + (ses.length - 1) : '') : pr ? K.program.abbr(pr.day.name) : '';
      const lab = cap(WD[wdOf(iso)]) + ' ' + Number(iso.slice(8)) + (iso === today ? ', aujourd\'hui' : '') + (ses.length ? ' : ' + ses.map((s) => s.dayName).join(', ') : pr ? ' : prévu, ' + pr.day.name : '') + (c ? (ses.length || pr ? ', cardio' : ' : cardio') : '');
      return '<button type="button" class="cal-d' + cls + (iso === today ? ' t' : '') + (iso === sel ? ' s' : '') + '" aria-label="' + esc(lab) + '" aria-pressed="' + (iso === sel) + '" onclick="K.calUi.pick(\'' + iso + '\')">'
        + '<span class="num">' + Number(iso.slice(8)) + '</span>' + (mark ? '<em>' + esc(mark) + '</em>' : '') + (c && cls !== ' c' ? '<i></i>' : '') + '</button>';
    }).join('');
    const list = p.sessions.filter((s) => s.date.slice(0, 7) === ym);
    const leg = '<span><i class="f"></i>Faite</span>' + (hasP ? '<span><i class="p"></i>Prévue</span>' : '') + (hasC ? '<span><i class="c"></i>Cardio</span>' : '');
    return '<div class="card cal-card">' + this.head(cap(K.month.label(ym)), ym <= this.first(p), ym >= this.last(), 'Mois')
      + '<div class="cal-g cal-wd" aria-hidden="true">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => '<small>' + x + '</small>').join('') + '</div>'
      + '<div class="cal-g">' + grid + '</div><div class="cal-leg">' + leg + '</div></div>'
      + (sel ? this.dayCard(p, sel, by[sel] || []) : '')
      + (list.length ? this.stats(this.totals(list))
        + '<div class="card"><h2 class="label-xs">Séances du mois</h2>' + list.slice().reverse().map((s) => this.row(s)).join('') + '</div>' : '');
  },
  row(s) {
    const esc = K.ui.esc, sm = K.sessions.summary(s);
    return '<button type="button" class="list-row hist-row" onclick="K.tabs.seance.openDetail(\'' + s.id + '\')">'
      + '<span style="min-width:0;text-align:left;"><b>' + esc(s.dayName) + '</b>' + (s.byCoach ? ' <span class="ai-mark" title="Modifiée par le coach IA">' + K.icon('sparkles') + 'coach</span>' : '') + (s.mine ? ' <span class="tag hist-mine">Ma séance</span>' : '')
      + '<br><span class="note" style="margin:0;">' + cap(WD[wdOf(s.date)]) + ' ' + Number(s.date.slice(8)) + (sm.minutes ? ' · ' + sm.minutes + ' min' : '') + '</span></span>'
      + '<span class="num" style="text-align:right;white-space:nowrap;">' + pl(sm.sets, 'série') + '<br><span class="note" style="margin:0;">' + K.ui.fmtNum(sm.volume / 1000, 1) + ' t</span></span></button>';
  },
  dayCard(p, iso, ses) {
    const esc = K.ui.esc, today = K.ui.today();
    const date = cap(WD[wdOf(iso)]) + ' ' + Number(iso.slice(8)) + ' ' + K.month.NAMES[Number(iso.slice(5, 7)) - 1];
    const pr = ses.length ? null : this.planned(p, iso), car = K.perso.day(p, iso).list;
    let h = '<div class="card cal-day"><div class="label-xs">' + date + (iso === today ? ' · aujourd\'hui' : '') + '</div>';
    h += ses.map((s) => this.row(s)).join('');
    if (pr) h += '<div class="cal-dn">' + esc(pr.day.name) + '</div><p class="note" style="margin:0;">Prévue · ' + pl(pr.day.exercises.length, 'exercice') + '</p>'
      + '<button type="button" class="btn-secondary cal-act" onclick="K.calUi.seeDay(' + pr.i + ')">Voir le programme du jour</button>';
    h += car.map((x) => '<div class="list-row"><span>' + esc(x.name || K.perso.label(x)) + '</span><span class="num">' + x.min + ' min' + (x.km ? ' · ' + K.ui.fmtNum(x.km, 1) + ' km' : '') + '</span></div>').join('');
    if (!ses.length && !pr && !car.length) h += '<p class="note" style="margin:0;">' + (iso < today ? 'Rien de noté ce jour-là.' : 'Repos.') + '</p>';
    if (!ses.length && iso < today) h += '<button type="button" class="btn-secondary cal-act" onclick="K.calUi.add(\'' + iso + '\')">' + K.icon('plus') + 'Ajouter une séance ce jour-là</button>';
    return h + '</div>';
  },
  year(p) {
    const y = this.ym().slice(0, 4), by = this.byDate(p), now = K.ui.today().slice(0, 7), lo = this.first(p), hi = this.last();
    const cardio = new Set((p.cardioLog || []).map((x) => x.date));
    const months = K.month.NAMES.map((name, i) => {
      const ym = y + '-' + pad(i + 1), n = p.sessions.filter((s) => s.date.slice(0, 7) === ym).length, off = ym < lo || ym > hi;
      return '<button type="button" class="cal-m' + (ym === now ? ' now' : '') + '"' + (off ? ' disabled' : '') + ' aria-label="' + cap(name) + ' : ' + pl(n, 'séance') + '" onclick="K.calUi.open(\'' + ym + '\')">'
        + '<span class="cal-mt"><b>' + cap(name) + '</b><span class="num">' + (n || '') + '</span></span><span class="cal-mg">'
        + this.cells(ym).map((iso) => '<i' + (!iso ? ' class="v"' : by[iso] ? ' class="f"' : cardio.has(iso) ? ' class="c"' : '') + '></i>').join('') + '</span></button>';
    }).join('');
    const list = p.sessions.filter((s) => s.date.slice(0, 4) === y);
    return '<div class="card cal-card">' + this.head(y, y <= lo.slice(0, 4), y >= hi.slice(0, 4), 'Année') + '<div class="cal-y">' + months + '</div></div>' + this.stats(this.totals(list));
  },
  /* Dans l'écran Séance : accès au calendrier. */
  link(p) {
    const s = p.sessions[p.sessions.length - 1];
    return '<button type="button" class="card cal-link" onclick="K.calUi.open()">' + K.icon('calendar') + '<span><b>Calendrier des séances</b><span class="note" style="margin:0;">'
      + (s ? pl(p.sessions.length, 'séance') + ' · dernière le ' + K.ui.fmtDate(s.date) : 'Aucune séance pour l\'instant') + '</span></span>' + K.icon('chevron-right') + '</button>';
  },

  /* ---------- Séance oubliée, correction ---------- */
  _sheet(html, o) {
    this._in = true; K.ui.openSheet(html, o); this._in = false;
    this._guard();
  },
  /* Fenêtre fermée (glissée vers le bas) avec des changements : rien n'est perdu, on propose de reprendre. */
  _guard() {
    K.ui.onSheetClose(() => {
      const d = this._d;
      if (this._in || !d || !this._dirty) return;
      setTimeout(() => {
        if (this._d !== d) return;
        if (document.getElementById('sheetBackdrop').classList.contains('open')) { if (this._picking) this._guard(); return; } // seulement redessinée
        K.ui.toastAction('Séance pas enregistrée.', 'Reprendre', () => { this._d = d; this._dirty = true; this.edit(); }, 8000);
      }, 0);
    });
  },
  _top(t) {
    return '<div class="card-header"><div class="section-title" style="margin:0;">' + t + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>';
  },
  add(iso) {
    const p = K.profiles.active(), esc = K.ui.esc, today = K.ui.today();
    this._d = null; this._dirty = false;
    this._date = iso || (K.state.calDay && K.state.calDay <= today ? K.state.calDay : today);
    const row = (arg, name, sub) => '<button type="button" class="list-row hist-row" onclick="K.calUi.from(' + arg + ')"><span style="min-width:0;text-align:left;"><b>' + esc(name) + '</b><br><span class="note" style="margin:0;">' + sub + '</span></span>' + K.icon('chevron-right') + '</button>';
    const prog = p.program ? p.program.days.map((d, i) => (d.exercises.length ? row('\'d\',' + i, d.name, pl(d.exercises.length, 'exercice')) : '')).join('') : '';
    const mine = K.mine.list(p).map((t, i) => row('\'m\',' + i, t.name, pl(t.items.length, 'exercice'))).join('');
    this._sheet(this._top('Séance oubliée') + '<p class="note" style="margin-top:0;">Pars d\'une séance proche de celle que tu as faite, puis corrige.</p>'
      + (prog ? '<div class="label-xs" style="margin-top:16px;">Mon programme</div><div class="card" style="padding:4px 14px;">' + prog + '</div>' : '')
      + (mine ? '<div class="label-xs">Mes séances</div><div class="card" style="padding:4px 14px;">' + mine + '</div>' : '')
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.calUi.from()">' + K.icon('plus') + 'Séance vide</button>');
  },
  from(k, i) {
    const p = K.profiles.active();
    this._d = K.sessions.draftNew(p, this._date, k === 'd' ? { day: p.program.days[i] } : k === 'm' ? { mine: K.mine.list(p)[i] } : null);
    this._dirty = false;
    this.edit();
  },
  fix(id) {
    const s = K.profiles.active().sessions.find((x) => x.id === id);
    if (!s) return;
    this._d = K.sessions.draftFrom(s); this._dirty = false;
    this.edit();
  },
  edit(keep) {
    const d = this._d, esc = K.ui.esc;
    if (!d) return;
    this._picking = false;
    const v = (x) => esc(x == null ? '' : typeof x === 'number' ? K.ui.fmtNum(x) : x);
    const items = d.items.map((it, i) => {
      const u = it.unit === 's' ? 'Secondes' : 'Répétitions';
      return '<div class="card cal-ex"><div class="cal-exh"><b>' + esc(it.name) + '</b><button type="button" class="cal-x" aria-label="Retirer ' + esc(it.name) + '" onclick="K.calUi.delItem(' + i + ')">' + K.icon('trash-2') + '</button></div>'
        + (it.log.length ? '<div class="cal-set cal-seth"><span>Série</span><span>Charge (kg)</span><span>' + u + '</span><span></span></div>' : '')
        + it.log.map((l, j) => '<div class="cal-set"><span class="num">' + (j + 1) + '</span>'
          + '<input type="text" inputmode="decimal" autocomplete="off" aria-label="' + esc(it.name) + ', série ' + (j + 1) + ', charge en kg" value="' + v(l.kg) + '" oninput="K.calUi.set(' + i + ',' + j + ',\'kg\',this.value)">'
          + '<input type="text" inputmode="numeric" autocomplete="off" aria-label="' + esc(it.name) + ', série ' + (j + 1) + ', ' + u.toLowerCase() + '" value="' + v(l.reps) + '" oninput="K.calUi.set(' + i + ',' + j + ',\'reps\',this.value)">'
          + '<button type="button" class="cal-x" aria-label="Retirer la série ' + (j + 1) + '" onclick="K.calUi.delSet(' + i + ',' + j + ')">' + K.icon('x') + '</button></div>').join('')
        + (it.log.length < 20 ? '<button type="button" class="btn-link" onclick="K.calUi.addSet(' + i + ')">' + K.icon('plus') + 'Ajouter une série</button>' : '') + '</div>';
    }).join('');
    this._sheet(this._top(d.id ? 'Corriger la séance' : 'Séance oubliée')
      + '<div class="form-row"><label class="label-xs" for="cal_name">Nom</label><input id="cal_name" type="text" maxlength="60" autocomplete="off" value="' + esc(d.dayName) + '" oninput="K.calUi.put(\'dayName\',this.value)"></div>'
      + '<div class="cal-when"><div><label class="label-xs" for="cal_date">Date</label><input id="cal_date" type="date" max="' + K.ui.today() + '" value="' + esc(d.date) + '" onchange="K.calUi.put(\'date\',this.value)"></div>'
      + '<div><label class="label-xs" for="cal_time">Début</label><input id="cal_time" type="time" value="' + esc(d.time) + '" onchange="K.calUi.put(\'time\',this.value)"></div>'
      + '<div><label class="label-xs" for="cal_min">Minutes</label><input id="cal_min" type="text" inputmode="numeric" autocomplete="off" value="' + v(d.minutes) + '" oninput="K.calUi.put(\'minutes\',this.value)"></div></div>'
      + items
      + (d.items.length < 30 ? '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:10px;" onclick="K.calUi.addEx()">' + K.icon('plus') + 'Ajouter un exercice</button>' : '')
      + '<div class="error-box" id="cal_err" role="alert" style="display:none;"></div>'
      + '<button type="button" class="btn-primary btn-big" onclick="K.calUi.save()">' + K.icon('save') + 'Enregistrer</button>', { tall: true, keepScroll: !!keep });
  },
  put(k, v) { if (this._d) { this._d[k] = v; this._dirty = true; } },
  set(i, j, k, v) { const it = this._d && this._d.items[i]; if (it && it.log[j]) { it.log[j][k] = v; it.log[j].done = true; this._dirty = true; } },
  addSet(i) {
    const l = this._d.items[i].log, z = l[l.length - 1] || { kg: null, reps: null };
    l.push({ kg: z.kg, reps: z.reps, done: true }); this._dirty = true; this.edit(true);
  },
  delSet(i, j) { this._d.items[i].log.splice(j, 1); this._dirty = true; this.edit(true); },
  delItem(i) { this._d.items.splice(i, 1); this._dirty = true; this.edit(true); },
  addEx() {
    const p = K.profiles.active(), d = this._d;
    this._in = true; // on reste dans la même saisie
    K.mineUi.openPick({ items: d.items, onPick: (id) => {
      const it = K.mine.itemFor(p, id, d.items);
      if (it) { d.items.push(K.sessions._draftItem(p, it)); this._dirty = true; }
      this.edit();
    }, onClose: () => this.edit() });
    this._in = false;
    this._picking = true;
    this._guard();
  },
  save() {
    const p = K.profiles.active(), d = this._d;
    if (!d) return;
    const r = K.sessions.upsert(p, d);
    if (r.error) { const e = document.getElementById('cal_err'); e.textContent = r.error; e.style.display = 'block'; e.scrollIntoView({ block: 'center' }); return; }
    this._d = null; this._dirty = false;
    K.club.onSessionEnd(p, null); // chiffres du Club à jour, sans message publié
    K.ui.closeSheet();
    K.state.calYm = r.s.date.slice(0, 7); K.state.calDay = r.s.date;
    K.app.render();
    if (!K.db.full) K.ui.toast(d.id ? 'Séance corrigée.' : 'Séance ajoutée.');
  }
};
})();
