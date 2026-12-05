/* ============================================================================
   Kinetiks — FENÊTRE « MATÉRIEL, SPORT ET CARDIO » (v0.15.2, lot C)
   Matériel à la maison, records connus, sport ou métier physique, cardio.
   Moteur : js/engine/perso.js (K.perso). Données : p.prefs, p.cardioLog.
   ============================================================================ */
window.K = window.K || {};

K.persoUi = {
  _d: null,

  open() {
    const p = K.profiles.active();
    const pr = K.program.prefs(p);
    this._d = { gear: pr.gear ? Object.assign({}, pr.gear) : null, records: JSON.parse(JSON.stringify(pr.records)),
      sport: { days: pr.sport.days.slice(), type: pr.sport.type }, job: pr.job, cardio: pr.cardio };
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

    // 4. Cardio.
    const z2 = P.zone2(p);
    h += title('Cardio')
      + '<div class="chip-row">' + ['non', 'fin', '1', '2'].map((k) => chip(d.cardio === k, esc(P.CARDIO[k]), 'K.persoUi.set(\'cardio\',\'' + k + '\')')).join('') + '</div>'
      + '<p class="note" style="margin:0;">' + (d.cardio === 'non' ? 'Conseillé pour le cœur et la perte de gras : 10 min suffisent pour commencer.'
        : 'Zone 2' + (z2 ? ' (' + z2 + ')' : '') + ' : tu peux encore parler. ' + esc(P.cardioIdeas(p)).replace(/^./, (c) => c.toUpperCase()) + '. Ne compte pas dans les records.') + '</p>';

    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Matériel, sport et cardio</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + h
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:16px;" onclick="K.persoUi.save()">Enregistrer</button>');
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
    bits.push('cardio : ' + P.CARDIO[pr.cardio].toLowerCase());
    return bits.join(' · ');
  },
  card(p) {
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Matériel, sport et cardio</div>'
      + '<button type="button" class="btn-secondary" onclick="K.persoUi.open()">Modifier</button></div>'
      + '<p class="note" style="margin:0;">' + K.ui.esc(this.summary(p)) + '</p></div>';
  },

  /* ---------- Cardio en séances dédiées (1 ou 2 par semaine) ---------- */
  monday() {
    const t = new Date(K.ui.today() + 'T12:00:00');
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  },
  /* Carte de l'accueil (null si le cardio n'est pas en séances dédiées). */
  todayCard(p) {
    const pref = K.perso.cardioPref(p);
    if (pref !== '1' && pref !== '2') return '';
    const goal = Number(pref);
    const w = K.perso.week(p, this.monday());
    const done = Math.min(w.count, goal);
    const z2 = K.perso.zone2(p);
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('heart-pulse') + ' Cardio cette semaine</div>'
      + '<span class="tag' + (done >= goal ? ' tag-accent' : '') + '">' + done + ' / ' + goal + '</span></div>'
      + '<p class="note" style="margin:0 0 10px;">' + (done >= goal ? 'Fait. Bravo.' : '20 à 40 min en zone 2' + (z2 ? ' (' + z2 + ')' : '') + ' : ' + K.ui.esc(K.perso.cardioIdeas(p)) + '.')
      + (w.minutes ? ' ' + w.minutes + ' min cette semaine.' : '') + '</p>'
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.persoUi.openLog()">Noter une séance de cardio</button></div>';
  },
  openLog() {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const list = (p.cardioLog || []).map((x, i) => ({ x, i })).slice(-5).reverse();
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Séance de cardio</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">Durée</div><div class="chip-row">'
      + [15, 20, 30, 40, 60].map((m) => '<button type="button" class="chip" onclick="K.persoUi.log(' + m + ')">' + m + ' min</button>').join('') + '</div>'
      + '<p class="note">Un toucher = noté pour aujourd\'hui.</p>'
      + (list.length ? '<div class="label-xs" style="margin-top:12px;">Dernières séances</div><div class="card" style="padding:4px 12px;">'
        + list.map(({ x, i }) => '<div class="list-row"><span>' + esc(K.ui.fmtDate ? K.ui.fmtDate(x.date) : x.date) + ' · ' + x.min + ' min</span>'
          + '<button type="button" class="btn-icon-close" aria-label="Supprimer cette séance de cardio" onclick="K.persoUi.unlog(' + i + ')">' + K.icon('trash-2') + '</button></div>').join('') + '</div>' : ''));
  },
  log(min) {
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
    this.openLog();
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
