/* ============================================================================
   Kinetiks — FENÊTRE « MATÉRIEL ET SPORT » (v0.15.2, lot C)
   Matériel à la maison, records connus, sport ou métier physique.
   v0.30.3 : le cardio est réglé dans « Mes préférences » (cardioHtml).
   Moteur : js/engine/perso.js (K.perso). Données : p.prefs, p.cardioLog.
   ============================================================================ */
window.K = window.K || {};

K.persoUi = {
  _d: null,

  open() {
    const p = K.profiles.active();
    const pr = K.program.prefs(p);
    this._d = { gear: pr.gear ? Object.assign({}, pr.gear) : null, records: JSON.parse(JSON.stringify(pr.records)),
      sport: { days: pr.sport.days.slice(), type: pr.sport.type }, job: pr.job };
    this.render();
  },

  /* Garde ce qui est tapé dans les champs avant de redessiner la fenêtre. */
  sync() {
    if (!this._d || typeof document === 'undefined') return;
    const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
    if (this._d.gear) {
      const db = v('ps_db'), kb = v('ps_kb');
      if (db != null) this._d.gear.db = Number(db);
      if (kb != null) this._d.gear.kb = Number(kb);
    }
    Object.keys(K.perso.LIFTS).forEach((k) => {
      const kg = v('ps_kg_' + k), reps = v('ps_rp_' + k);
      if (kg == null) return;
      this._d.records[k] = { kg: K.profiles._num(kg), reps: Number(reps) };
    });
  },

  render() {
    const p = K.profiles.active();
    const d = this._d;
    const P = K.perso, esc = K.ui.esc;
    const chip = (on, label, js, aria) => '<button type="button" class="chip' + (on ? ' active' : '') + '" aria-pressed="' + !!on + '"' + (aria ? ' aria-label="' + aria + '"' : '') + ' onclick="' + js + '">' + label + '</button>';
    const title = (t, first) => '<div class="label-xs"' + (first ? '' : ' style="margin-top:16px;"') + '>' + t + '</div>';
    let h = '';

    // 1. Matériel à la maison (sauf salle complète).
    if (p.equip !== 'salle_complete') {
      h += title('Mon matériel à la maison', true)
        + '<div class="chip-row">' + chip(!d.gear, 'Comme prévu au départ', 'K.persoUi.setGear(0)') + chip(!!d.gear, 'Je précise', 'K.persoUi.setGear(1)') + '</div>';
      if (d.gear) {
        const opt = (list, cur, none) => list.map((x) => '<option value="' + x + '"' + (x === cur ? ' selected' : '') + '>' + (x ? K.ui.fmtNum(x) + ' kg' : none) + '</option>').join('');
        h += '<div class="form-grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 8px;">'
          + '<div><label class="label-xs" for="ps_db">Haltères jusqu\'à</label><select id="ps_db">' + opt(P.DB_STEPS, d.gear.db, 'Pas d\'haltères') + '</select></div>'
          + '<div><label class="label-xs" for="ps_kb">Kettlebell</label><select id="ps_kb">' + opt(P.KB_STEPS, d.gear.kb, 'Pas de kettlebell') + '</select></div></div>'
          + '<div class="chip-row">' + P.GEAR.map(([k, l]) => chip(d.gear[k], esc(l), 'K.persoUi.toggleGear(\'' + k + '\')')).join('') + '</div>'
          + '<p class="note" style="margin:0;">Les exercices sans ce matériel ne sont plus proposés. Haltères au maximum : on progresse par les répétitions, puis une série en plus et une descente lente.</p>';
      } else h += '<p class="note" style="margin:0;">Précise ton matériel pour ne recevoir que des exercices faisables chez toi (sans barre de traction, pas de tractions…).</p>';
    }

    // 2. Records connus → charges de départ (exercices à la barre : inutile sans barre à la maison).
    if (d.gear && !d.gear.barbell && p.equip !== 'salle_complete') h += '';
    else h += title('Mes records connus (facultatif)', p.equip === 'salle_complete')
      + '<p class="note" style="margin:0 0 8px;">Une série récente, par exemple 60 kg × 8. L\'appli part 10 % en dessous sur ce mouvement. Sans record : une série d\'essai légère pour trouver ta charge.</p>'
      + Object.keys(P.LIFTS).map((k) => {
        const r = d.records[k] || {};
        return '<div class="list-row" style="gap:8px;"><label for="ps_kg_' + k + '" style="min-width:0;flex:1;">' + esc(P.LIFTS[k].label) + '</label>'
          + '<span style="display:flex;align-items:center;gap:6px;flex-shrink:0;">'
          + '<input id="ps_kg_' + k + '" type="text" inputmode="decimal" autocomplete="off" placeholder="kg" style="width:72px;" value="' + (r.kg ? K.ui.fmtNum(r.kg) : '') + '">'
          + '<span aria-hidden="true">×</span>'
          + '<input id="ps_rp_' + k + '" type="text" inputmode="numeric" autocomplete="off" placeholder="reps" aria-label="Répétitions ' + esc(P.LIFTS[k].label) + '" style="width:60px;" value="' + (r.reps || '') + '"></span></div>';
      }).join('');

    // 3. Sport ou métier physique.
    const W = K.program.WEEKDAYS;
    h += title('Sport à côté')
      + '<div class="chip-row day-row">' + W.map((w, i) => chip(d.sport.days.includes(i), w.charAt(0) + w.slice(1, 3).toLowerCase(), 'K.persoUi.toggleSport(' + i + ')', w)).join('') + '</div>'
      + (d.sport.days.length ? '<div class="chip-row">' + Object.keys(P.SPORT_TYPES).map((k) => chip(d.sport.type === k, esc(P.SPORT_TYPES[k].label), 'K.persoUi.set(\'type\',\'' + k + '\')')).join('') + '</div>'
        + '<p class="note" style="margin:0;">' + esc(P.SPORT_TYPES[d.sport.type].hint) + ' '
        + (P.SPORT_TYPES[d.sport.type].legs ? 'Pas de séance de jambes la veille quand c\'est possible ; sinon, les jambes sont allégées ce jour-là (bouton « Séance normale » pour annuler).' : 'Aucun changement : le haut du corps récupère vite.') + '</p>'
        : '<p class="note" style="margin:0;">Touche les jours de match ou d\'entraînement.</p>')
      + title('Mon métier')
      + '<div class="chip-row">' + chip(d.job === 'non', 'Peu physique', 'K.persoUi.set(\'job\',\'non\')') + chip(d.job === 'physique', 'Physique (port de charges, debout)', 'K.persoUi.set(\'job\',\'physique\')') + '</div>'
      + (d.job === 'physique' ? '<p class="note" style="margin:0;">Semaine allégée proposée toutes les 5 semaines au lieu de 6, et pas de série d\'accessoire en plus.</p>' : '');

    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Matériel et sport</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + h
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:16px;" onclick="K.persoUi.save()">Enregistrer</button>');
  },

  /* v0.30.3 : réglages du cardio, affichés dans « Mes préférences » (ns = contrôleur : K.prefs). */
  cardioHtml(p, d, ns, title) {
    const P = K.perso, esc = K.ui.esc, W = K.program.WEEKDAYS;
    const chip = (on, label, js, aria) => '<button type="button" class="chip' + (on ? ' active' : '') + '" aria-pressed="' + !!on + '"' + (aria ? ' aria-label="' + aria + '"' : '') + ' onclick="' + js + '">' + label + '</button>';
    const z2 = P.zone2(p);
    const ded = d.cardio === '1' || d.cardio === '2' || d.cardio === '3';
    let h = title('Cardio')
      + '<div class="chip-row">' + chip(d.cardio === 'non', 'Non', '' + ns + '.setCardio(\'cardio\',\'non\')')
      + chip(d.cardio === 'fin', esc(P.CARDIO.fin), '' + ns + '.setCardio(\'cardio\',\'fin\')')
      + chip(ded, 'Séances de cardio', '' + ns + '.setCardio(\'cardio\',\'' + (ded ? d.cardio : '2') + '\')') + '</div>';
    if (ded) {
      // v0.28 : jours fixes (facultatif), activité et durée prévues.
      const warn = P.beforeLegs(p, d.cardioDays);
      h += '<div class="label-xs" style="margin-top:10px;">Mes jours de cardio (facultatif)</div>'
        + '<div class="chip-row day-row">' + W.map((w, i) => chip(d.cardioDays.includes(i), w.charAt(0) + w.slice(1, 3).toLowerCase(), '' + ns + '.toggleCardioDay(' + i + ')', w)).join('') + '</div>'
        + (d.cardioDays.length ? '' : '<div class="chip-row">' + ['1', '2', '3'].map((k) => chip(d.cardio === k, k + ' par semaine', '' + ns + '.setCardio(\'cardio\',\'' + k + '\')')).join('') + '</div>')
        + (warn.length ? '<p class="note cd-warn">' + K.icon('triangle-alert') + '<span>' + esc(warn.map((x) => W[x].charAt(0) + W[x].slice(1).toLowerCase()).join(', ')) + ' : veille de ta séance de jambes. Reste tranquille ce jour-là, ou choisis un autre jour.</span></p>' : '')
        + '<div class="label-xs" style="margin-top:10px;">Activité prévue</div>' + this.actGrid(d.cardioAct, ns + '.setCardio(\'cardioAct\',\'%\')')
        + '<div class="label-xs">Durée prévue</div><div class="chip-row">' + [20, 30, 45, 60].map((m) => chip(d.cardioMin === m, m + ' min', '' + ns + '.setCardio(\'cardioMin\',' + m + ')')).join('') + '</div>';
    }
    h += '<p class="note" style="margin:0;">' + (d.cardio === 'non' ? 'Conseillé pour le cœur et la perte de gras : 10 min suffisent pour commencer.'
        : 'Tranquille = zone 2' + (z2 ? ' (' + z2 + ')' : '') + ' : tu peux encore parler. Le cardio noté s\'ajoute à tes calories du jour ; il ne compte pas dans les records.') + '</p>';

    return h;
  },

  setGear(on) {
    this.sync();
    this._d.gear = on ? (this._d.gear || { db: K.profiles.active().equip === 'halteres_banc' ? 20 : 0, kb: 0, bench: K.profiles.active().equip === 'halteres_banc' }) : null;
    K.ui.haptic();
    this.render();
  },
  toggleGear(k) {
    this.sync();
    this._d.gear[k] = !this._d.gear[k];
    K.ui.haptic();
    this.render();
  },
  toggleSport(i) {
    this.sync();
    const l = this._d.sport.days;
    this._d.sport.days = (l.includes(i) ? l.filter((x) => x !== i) : l.concat(i)).sort((a, b) => a - b);
    K.ui.haptic();
    this.render();
  },
  toggleCardioDay(i) {
    this.sync();
    const l = this._d.cardioDays;
    this._d.cardioDays = (l.includes(i) ? l.filter((x) => x !== i) : l.concat(i)).sort((a, b) => a - b);
    K.ui.haptic();
    this.render();
  },
  /* Grille d'activités (icône + nom). js : action où % est remplacé par la clé. */
  actGrid(on, js) {
    const A = K.perso.CARDIO_ACTS;
    return '<div class="cd-act">' + Object.keys(A).map((k) => '<button type="button" class="' + (on === k ? 'on' : '') + '" aria-pressed="' + (on === k) + '" onclick="' + js.replace('%', k) + '">'
      + K.icon(A[k].icon) + '<span>' + K.ui.esc(A[k].label) + '</span></button>').join('') + '</div>';
  },
  set(k, v) {
    this.sync();
    if (k === 'type') this._d.sport.type = v;
    else this._d[k] = v;
    K.ui.haptic();
    this.render();
  },

  save() {
    this.sync();
    const p = K.profiles.active();
    const before = K.program.basis(p);
    // Records incomplets ou hors limites : ignorés sans bloquer (on prévient).
    const typed = Object.keys(this._d.records).filter((k) => this._d.records[k] && (this._d.records[k].kg || this._d.records[k].reps));
    p.prefs = K.program.normalizePrefs(Object.assign({}, K.program.prefs(p), this._d));
    const keptN = Object.keys(p.prefs.records).length;
    K.db.save();
    K.ui.closeSheet();
    if (p.program && K.program.basis(p) !== before && p.program.basis === before) K.tabs.programme.regenerate();
    else K.app.render();
    K.ui.toast(typed.length > keptN ? 'Enregistré. Record ignoré : il faut des kg et 1 à 12 répétitions.' : 'Enregistré.');
  },

  /* Résumé pour le profil. */
  summary(p) {
    const pr = K.program.prefs(p);
    const P = K.perso, W = K.program.WEEKDAYS;
    const bits = [];
    if (P.hasGear(p, pr)) bits.push('matériel précisé' + (pr.gear.db ? ', haltères ' + K.ui.fmtNum(pr.gear.db) + ' kg' : ''));
    const nr = Object.keys(pr.records).length;
    bits.push(nr ? nr + ' record' + (nr > 1 ? 's' : '') + ' connu' + (nr > 1 ? 's' : '') : 'aucun record');
    if (pr.sport.days.length) bits.push('sport le ' + pr.sport.days.map((d) => W[d].toLowerCase()).join(', '));
    if (pr.job === 'physique') bits.push('métier physique');
    return bits.join(' · ');
  },
  cardioSummary(p) {
    const pr = K.program.prefs(p), P = K.perso, W = K.program.WEEKDAYS;
    return 'cardio : ' + (pr.cardioDays.length && P.dedicated(p) ? pr.cardioDays.map((d) => W[d].toLowerCase()).join(', ') + ' (' + P.CARDIO_ACTS[P.plannedAct(p)].label.toLowerCase() + ' ' + pr.cardioMin + ' min)' : P.CARDIO[pr.cardio].toLowerCase());
  },
  card(p) {
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Matériel et sport</div>'
      + '<button type="button" class="btn-secondary" onclick="K.persoUi.open()">Modifier</button></div>'
      + '<p class="note" style="margin:0;">' + K.ui.esc(this.summary(p)) + '</p></div>';
  },

  /* ---------- Cardio en séances dédiées (1 ou 2 par semaine) ---------- */
  monday() {
    const t = new Date(K.ui.today() + 'T12:00:00');
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  },
  wd() { return (new Date(K.ui.today() + 'T12:00:00').getDay() + 6) % 7; },
  _skipKey(p) { return 'kinetiks_cardioSkip_' + p.id; },
  /* Jour de cardio prévu aujourd'hui, pas encore noté ni repoussé ? */
  dueToday(p) {
    const P = K.perso, d = K.ui.today();
    if (!P.isCardioDay(p, this.wd())) return false;
    if (P.day(p, d).list.length) return false;
    try { if (localStorage.getItem(this._skipKey(p)) === d) return false; } catch (e) { /* stockage indisponible */ }
    return true;
  },
  /* v0.28 : carte « jour de cardio », juste sous la carte de séance. */
  todayTop(p) {
    if (!this.dueToday(p)) return '';
    const P = K.perso, pr = K.program.prefs(p), esc = K.ui.esc;
    const act = P.plannedAct(p), A = P.CARDIO_ACTS[act], min = pr.cardioMin;
    const legs = P.legsDay(p, (this.wd() + 1) % 7), z2 = P.zone2(p);
    return '<div class="card cd-hero"><div class="cd-kick">' + K.icon('heart-pulse') + 'Jour de cardio</div>'
      + '<div class="cd-title">' + K.icon(A.icon) + esc(A.label) + ' ' + min + ' min</div>'
      + '<p class="note" style="margin:0;">Tranquille : tu peux parler en phrases.' + (legs ? ' Demain, jambes : reste tranquille.' : '') + '</p>'
      + '<div class="cd-zone">' + (z2 ? '<div><b class="num">' + esc(z2.replace(' bpm', '')) + '</b><span>battements visés</span></div>' : '')
      + '<div><b class="num">≈ ' + P.kcal(p, act, 'z2', min) + '</b><span>kcal ajoutées</span></div></div>'
      + '<button type="button" class="btn-primary btn-big" onclick="K.persoUi.doneToday()">' + K.icon('check') + 'C\'est fait</button>'
      + '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn-secondary" onclick="K.cardioUi.openPick()">' + K.icon('timer') + 'Séance guidée</button>'
      + '<button type="button" class="btn-secondary" onclick="K.persoUi.openLog()">Autre activité</button></div>'
      + '<button type="button" class="link-btn" style="width:100%;margin-top:4px;" onclick="K.persoUi.skipToday()">Pas aujourd\'hui</button></div>';
  },
  doneToday() {
    const p = K.profiles.active(), P = K.perso, pr = K.program.prefs(p), act = P.plannedAct(p);
    const e = { act, int: 'z2', min: pr.cardioMin }, before = (p.cardioLog || []).slice();
    P.logCardio(p, e);
    K.db.save();
    K.ui.haptic();
    K.app.render();
    K.cardioUi.afterLog(p, before, P.CARDIO_ACTS[act].label + ' ' + e.min + ' min noté · ≈ ' + P.kcal(p, act, 'z2', e.min) + ' kcal ajoutées.');
  },
  skipToday() {
    const p = K.profiles.active();
    try { localStorage.setItem(this._skipKey(p), K.ui.today()); } catch (e) { /* stockage indisponible */ }
    K.app.render();
    K.ui.toast('D\'accord : pas de cardio aujourd\'hui.');
  },
  /* Carte de la semaine (séances de cardio dédiées). */
  todayCard(p) {
    const P = K.perso;
    if (!P.dedicated(p) || this.dueToday(p)) return '';
    const esc = K.ui.esc, goal = P.goal(p);
    const monday = this.monday(), w = P.week(p, monday);
    const done = Math.min(w.count, goal), z2 = P.zone2(p);
    const list = (p.cardioLog || []).filter((x) => x.date >= monday).sort((a, b) => (a.date < b.date ? 1 : -1));
    const W = K.program.WEEKDAYS;
    const dayName = (d) => { const i = (new Date(d + 'T12:00:00').getDay() + 6) % 7; return W[i].charAt(0) + W[i].slice(1).toLowerCase(); };
    const rows = list.slice(0, 4).map((x) => {
      const A = P.CARDIO_ACTS[x.act] || P.CARDIO_ACTS.autre;
      return '<div class="cd-row"><span class="ic">' + K.icon(A.icon) + '</span><span class="tx"><b>' + esc(P.label(x)) + ' · ' + x.min + ' min</b>'
        + '<span>' + esc(dayName(x.date)) + (x.int ? ' · ' + P.CARDIO_INT[x.int].label.toLowerCase() : '') + (x.km ? ' · ' + K.ui.fmtNum(x.km) + ' km' : '') + '</span></span>'
        + '<span class="r num">' + P.entryKcal(p, x) + ' kcal</span></div>';
    }).join('');
    const pct = Math.min(100, Math.round(w.minutes / 150 * 100));
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('heart-pulse') + ' Cardio cette semaine</div>'
      + '<span class="tag' + (done >= goal ? ' tag-accent' : '') + '">' + done + ' / ' + goal + '</span></div>'
      + '<div class="cd-mins"><span><b class="num">' + w.minutes + '</b> min sur 150 conseillées</span></div>'
      + '<div class="cd-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>'
      + rows
      + '<p class="note" style="margin:10px 0;">' + (done >= goal ? 'Objectif de la semaine atteint. Bravo.' : 'Encore ' + (goal - done) + ' : 20 à 40 min tranquille' + (z2 ? ' (' + esc(z2) + ')' : '') + '.') + '</p>'
      + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.persoUi.openLog()">' + K.icon('plus') + 'Noter du cardio</button>'
      + '<button type="button" class="btn-secondary" onclick="K.cardioUi.openPick()">' + K.icon('timer') + 'Séance guidée</button></div></div>';
  },
  /* Fenêtre « Noter du cardio » : activité, durée, intensité, distance, jour. */
  openLog() {
    const p = K.profiles.active(), P = K.perso, pr = K.program.prefs(p);
    this._log = { act: P.plannedAct(p), min: pr.cardioMin || 30, int: 'z2', km: '', date: K.ui.today() };
    this.renderLog();
  },
  setLog(k, v) {
    const km = typeof document !== 'undefined' && document.getElementById('cd_km');
    if (km) this._log.km = km.value;
    this._log[k] = v;
    K.ui.haptic();
    this.renderLog(true);
  },
  renderLog(keep) {
    const p = K.profiles.active(), P = K.perso, L = this._log, esc = K.ui.esc;
    const chip = (on, label, js) => '<button type="button" class="chip' + (on ? ' active' : '') + '" aria-pressed="' + !!on + '" onclick="' + js + '">' + label + '</button>';
    const y = K.nutrition && K.nutrition.addDays ? K.nutrition.addDays(K.ui.today(), -1) : null;
    const z2 = P.zone2(p);
    const list = (p.cardioLog || []).map((x, i) => ({ x, i })).sort((a, b) => (a.x.date < b.x.date ? 1 : -1)).slice(0, 5);
    const health = L.act === 'marche' && K.health && K.health.avg && K.health.avg(p, 'steps', 14, 7) != null;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Noter du cardio</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">Activité</div>' + this.actGrid(L.act, 'K.persoUi.setLog(\'act\',\'%\')')
      + '<div class="label-xs">Durée</div><div class="chip-row">' + P.CARDIO_MINS.map((m) => chip(L.min === m, m + ' min', 'K.persoUi.setLog(\'min\',' + m + ')')).join('') + '</div>'
      + '<div class="label-xs" style="margin-top:10px;">Intensité</div><div class="cd-int">' + Object.keys(P.CARDIO_INT).map((k) => '<button type="button" class="' + (L.int === k ? 'on' : '') + '" aria-pressed="' + (L.int === k) + '" onclick="K.persoUi.setLog(\'int\',\'' + k + '\')"><b>' + P.CARDIO_INT[k].label + (k === 'z2' ? ' (zone 2)' : '') + '</b><span>' + P.CARDIO_INT[k].hint + (k === 'z2' && z2 ? ' · ' + esc(z2) : '') + '</span></button>').join('') + '</div>'
      + '<div class="form-row"><label class="label-xs" for="cd_km">Distance en km (facultatif)</label><input id="cd_km" type="text" inputmode="decimal" autocomplete="off" placeholder="Ex. 5,5" value="' + esc(L.km) + '"></div>'
      + (y ? '<div class="chip-row" style="margin-bottom:10px;">' + chip(L.date === K.ui.today(), 'Aujourd\'hui', 'K.persoUi.setLog(\'date\',\'' + K.ui.today() + '\')') + chip(L.date === y, 'Hier', 'K.persoUi.setLog(\'date\',\'' + y + '\')') + '</div>' : '')
      + '<div class="cd-kcal">' + K.icon('flame') + '<span>≈ <b class="num">' + P.kcal(p, L.act, L.int, L.min) + ' kcal</b> ajoutées à ta dépense ' + (L.date === K.ui.today() ? 'du jour' : 'd\'hier') + ' (Nutrition).</span></div>'
      + (health ? '<p class="note" style="margin:-4px 0 10px;">Tes pas viennent déjà de l\'appli Santé : note la marche seulement si c\'était une vraie séance (rapide ou longue).</p>' : '')
      + '<button type="button" class="btn-primary btn-big" onclick="K.persoUi.saveLog()">' + K.icon('check') + 'Enregistrer</button>'
      + (list.length ? '<div class="label-xs" style="margin-top:16px;">Dernières séances</div><div class="card" style="padding:4px 12px;">'
        + list.map(({ x, i }) => '<div class="list-row"><span>' + esc(K.ui.fmtDate ? K.ui.fmtDate(x.date) : x.date) + ' · ' + esc(P.label(x)) + ' ' + x.min + ' min</span>'
          + '<button type="button" class="btn-icon-close" aria-label="Supprimer cette séance de cardio" onclick="K.persoUi.unlog(' + i + ')">' + K.icon('trash-2') + '</button></div>').join('') + '</div>' : ''), keep ? { keepScroll: true } : undefined);
  },
  saveLog() {
    const p = K.profiles.active(), P = K.perso, L = this._log;
    const km = typeof document !== 'undefined' && document.getElementById('cd_km');
    if (km) L.km = km.value;
    const before = (p.cardioLog || []).slice();
    P.logCardio(p, { act: L.act, int: L.int, min: L.min, km: L.km }, L.date);
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.cardioUi.afterLog(p, before, P.CARDIO_ACTS[L.act].label + ' ' + L.min + ' min noté · ≈ ' + P.kcal(p, L.act, L.int, L.min) + ' kcal ajoutées.');
  },
  log(min) { // ancien appel (1 toucher = durée seule)
    const p = K.profiles.active();
    K.perso.logCardio(p, min);
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Cardio noté : ' + min + ' min.');
  },
  unlog(i) {
    const p = K.profiles.active();
    K.perso.removeCardio(p, i);
    K.db.save();
    this.renderLog(true);
  },

  /* ---------- Séance : allègement veille de sport, cardio de fin ---------- */
  normal() {
    const p = K.profiles.active();
    const s = p.activeSession;
    if (!s || !s.sportLight) return;
    K.perso.undoSportLight(s);
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Séance normale : séries remises.');
  },
  toggleCardio(sessionId) {
    const p = K.profiles.active();
    const s = (p.activeSession && p.activeSession.id === sessionId) ? p.activeSession : (p.sessions || []).find((x) => x.id === sessionId);
    if (!s || !s.cardio) return;
    s.cardio.done = !s.cardio.done;
    K.db.save();
    K.ui.haptic();
    const b = typeof document !== 'undefined' && document.getElementById('cardio_' + sessionId);
    if (b) { b.classList.toggle('active', s.cardio.done); b.setAttribute('aria-pressed', s.cardio.done); b.innerHTML = this.cardioLabel(s); }
  },
  cardioLabel(s) {
    return (s.cardio.done ? K.icon('check') + ' ' : '') + s.cardio.min + ' min de cardio' + (s.cardio.done ? ' faits' : ' en fin de séance');
  },
  cardioBtn(s) {
    if (!s || !s.cardio) return '';
    return '<button type="button" id="cardio_' + s.id + '" class="chip' + (s.cardio.done ? ' active' : '') + '" aria-pressed="' + s.cardio.done + '" onclick="K.persoUi.toggleCardio(\'' + s.id + '\')">' + this.cardioLabel(s) + '</button>';
  }
};
