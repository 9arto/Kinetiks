/* ============================================================================
   Kinetiks — RÉCUPÉRATION ET SANTÉ
   - K.mobility : routines de mobilité / échauffement guidées avec minuteur.
   - K.sleep    : conseil quand le sommeil est court plusieurs nuits de suite.
   - K.cardio   : zones de fréquence cardiaque et objectif de pas.
   Données Santé lues sur l'appareil uniquement (K.health), rien n'est envoyé.
   ============================================================================ */
window.K = window.K || {};

/* ---------------------------------------------------------------------------
   MOBILITÉ ET ÉCHAUFFEMENT
   s = secondes ; side = true → fait à gauche puis à droite ; ex = photo (K.exImages).
   --------------------------------------------------------------------------- */
K.mobility = {
  ROUTINES: {
    haut: { name: 'Échauffement haut du corps', kind: 'warm', moves: [
      { n: 'Cercles de bras', s: 30, wg: 'arm-circles', cue: 'Bras tendus, petits cercles puis grands cercles, vers l\'avant puis vers l\'arrière.' },
      { n: 'Chat-vache', s: 40, wg: 'cat-cow-stretch', cue: 'À quatre pattes : dos rond en expirant, dos creux en inspirant, lentement.' },
      { n: 'Rotation thoracique à quatre pattes', s: 30, side: true, cue: 'Main derrière la tête, ouvre le coude vers le plafond en suivant du regard.' },
      { n: 'Pompes scapulaires', s: 30, wg: 'scapular-push-up', cue: 'En planche bras tendus : rapproche puis écarte les omoplates sans plier les coudes.' },
      { n: 'Y-T-W allongé', s: 40, wg: 'prone-y-raise', cue: 'À plat ventre, bras en Y, puis T, puis W : pouces vers le haut, omoplates serrées.' },
      { n: 'Ouverture pectoraux au mur', s: 30, side: true, wg: 'doorway-chest-stretch', cue: 'Avant-bras contre le mur à hauteur d\'épaule, tourne doucement le buste à l\'opposé.' },
      { n: 'Planche', s: 30, ex: 'planche', cue: 'Corps aligné, fessiers et abdos serrés, respire normalement.' }
    ] },
    bas: { name: 'Échauffement bas du corps', kind: 'warm', moves: [
      { n: 'Balancier de jambe avant-arrière', s: 30, side: true, wg: 'leg-swings-stretch', cue: 'Main contre un mur, balance la jambe tendue de plus en plus haut, sans cambrer.' },
      { n: 'Balancier de jambe latéral', s: 30, side: true, wg: 'leg-swings-stretch', cue: 'Face au mur, balance la jambe devant toi de gauche à droite.' },
      { n: 'Cheville au mur', s: 30, side: true, wg: 'wall-calf-stretch', cue: 'Pied à 10 cm du mur, avance le genou vers le mur sans décoller le talon.' },
      { n: 'Pont fessier', s: 40, ex: 'pont_fessier', cue: 'Pousse dans les talons, serre les fessiers en haut 1 seconde.' },
      { n: 'Fente avec rotation', s: 40, ex: 'fentes_pdc', cue: 'En fente, tourne le buste du côté de la jambe avant. Alterne.' },
      { n: 'Squat lent au poids du corps', s: 40, ex: 'squat_pdc', cue: '3 secondes pour descendre, genoux dans l\'axe des pieds, talons au sol.' }
    ] },
    complet: { name: 'Échauffement corps entier', kind: 'warm', moves: [
      { n: 'Jumping jacks', s: 40, wg: 'jumping-jack', cue: 'Rythme tranquille pour monter le cardio, sur la pointe des pieds.' },
      { n: 'Cercles de bras', s: 30, wg: 'arm-circles', cue: 'Petits puis grands cercles, dans les deux sens.' },
      { n: 'Chat-vache', s: 30, wg: 'cat-cow-stretch', cue: 'Dos rond en expirant, dos creux en inspirant.' },
      { n: 'Fente profonde avec rotation (world\'s greatest stretch)', s: 30, side: true, wg: 'worlds-greatest-stretch', cue: 'En fente basse, main au sol, ouvre l\'autre bras vers le plafond.' },
      { n: 'Chenille (inchworm)', s: 40, wg: 'inchworm', cue: 'Mains au sol, avance en marchant sur les mains jusqu\'à la planche, puis reviens.' },
      { n: 'Squat lent au poids du corps', s: 40, ex: 'squat_pdc', cue: 'Descente contrôlée, poitrine haute.' }
    ] },
    recup: { name: 'Mobilité récupération', kind: 'recup', moves: [
      { n: 'Respiration abdominale', s: 60, cue: 'Allongé, une main sur le ventre : inspire 4 s par le nez, expire 6 s.' },
      { n: 'Posture de l\'enfant', s: 45, wg: 'childs-pose', cue: 'Fesses vers les talons, bras allongés devant, relâche les épaules.' },
      { n: 'Fléchisseurs de hanche (fente basse)', s: 40, side: true, wg: 'kneeling-hip-flexor-stretch', cue: 'Genou arrière au sol, bascule le bassin vers l\'avant sans cambrer.' },
      { n: 'Fessier (jambe en 4)', s: 40, side: true, cue: 'Sur le dos, cheville sur le genou opposé, tire la cuisse vers toi.' },
      { n: 'Ischios assis', s: 40, side: true, wg: 'seated-forward-fold-stretch', cue: 'Jambe tendue, penche-toi dos droit depuis les hanches, sans forcer.' },
      { n: 'Pectoraux au mur', s: 30, side: true, wg: 'doorway-chest-stretch', cue: 'Avant-bras contre le mur, tourne doucement le buste à l\'opposé.' },
      { n: 'Rotation du dos allongé', s: 40, side: true, cue: 'Genoux pliés qui tombent d\'un côté, épaules au sol.' },
      { n: 'Papillon (adducteurs)', s: 40, wg: 'butterfly-stretch', cue: 'Assis, plantes des pieds collées, dos droit, laisse descendre les genoux sans forcer.' }
    ] }
  },
  PAUSE: 5, // secondes de transition entre deux mouvements

  /* Liste à jouer : les mouvements « side » sont dédoublés (gauche puis droit). */
  steps(key) {
    const r = this.ROUTINES[key];
    const out = [];
    r.moves.forEach((m) => {
      if (m.side) { out.push(Object.assign({}, m, { sideLabel: 'Côté gauche' })); out.push(Object.assign({}, m, { sideLabel: 'Côté droit' })); }
      else out.push(m);
    });
    return out;
  },
  minutes(key) {
    const st = this.steps(key);
    return Math.round((st.reduce((a, m) => a + m.s, 0) + this.PAUSE * (st.length - 1)) / 60);
  },
  /* Échauffement adapté aux muscles d'une séance. */
  forDay(day) {
    const low = ['quadriceps', 'ischios', 'fessiers', 'mollets'];
    let lo = 0, hi = 0;
    (day ? day.exercises || day.items || [] : []).forEach((it) => { const ex = K.exById[it.exId]; if (ex) ex.m.forEach((m) => { if (low.includes(m)) lo++; else hi++; }); });
    if (!lo && !hi) return 'complet';
    return lo > hi * 2 ? 'bas' : hi > lo * 2 ? 'haut' : 'complet';
  },

  /* Choix d'une routine. */
  open(preferred) {
    const esc = K.ui.esc;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.icon('stretch-horizontal', 'ico-accent') + 'Mobilité</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 10px;">Guidé avec minuteur : laisse le téléphone posé, il passe au mouvement suivant tout seul.</p>'
      + Object.keys(this.ROUTINES).map((k) => {
        const r = this.ROUTINES[k];
        return '<button type="button" class="mob-pick' + (k === preferred ? ' active' : '') + '" onclick="K.mobility.start(\'' + k + '\')">'
          + '<span><b>' + esc(r.name) + '</b><br><span class="note" style="margin:0;">' + r.moves.length + ' mouvements · ' + (r.kind === 'warm' ? 'avant la séance' : 'jour de repos ou le soir') + '</span></span>'
          + '<span class="mono mob-min">' + this.minutes(k) + ' min</span></button>';
      }).join(''));
  },

  /* ---------- Lecteur ---------- */
  _s: null,
  start(key) {
    K.timer._unlockSound();
    K.tools.keepAwake(true);
    this._s = { key, list: this.steps(key), i: 0, rest: false, endAt: 0, left: 0, paused: false };
    this._go(0, false);
    K.ui.onSheetClose(() => this._stop());
  },
  _go(i, rest) {
    const s = this._s;
    s.i = i; s.rest = rest; s.paused = false;
    const dur = rest ? this.PAUSE : s.list[i].s;
    s.endAt = Date.now() + dur * 1000;
    this._render();
    clearInterval(this._tick);
    this._tick = setInterval(() => this._update(), 250);
    this._update();
  },
  _render() {
    const s = this._s;
    const esc = K.ui.esc;
    const r = this.ROUTINES[s.key];
    const m = s.list[s.i];
    const next = s.list[s.i + 1];
    const shown = s.rest ? m : m; // pendant la transition on montre déjà le mouvement à venir
    K.ui._sheetHook = null; // on remplace la fenêtre sans arrêter le lecteur
    const photo = shown.wg ? '<div class="wg wg-big" role="img" aria-label="Démonstration du mouvement">' + [1, 3].map((n) => '<i class="wg-a' + n + '" style="' + K.exImages.mask(shown.wg, n) + '"></i>').join('') + '</div>'
      : shown.ex && K.exImages.has(shown.ex) ? K.exImages.html(shown.ex).replace(/<p class="note"[\s\S]*<\/p>$/, '') : '';
    K.ui.openSheet('<div class="card-header"><div class="label-xs" style="margin:0;">' + esc(r.name) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Arrêter" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="mob-progress"><i style="width:' + Math.round(s.i / s.list.length * 100) + '%"></i></div>'
      + '<div class="note" style="margin:6px 0 0;">' + (s.i + 1) + ' / ' + s.list.length + '</div>'
      + '<div class="mob-stage">'
      +   '<div class="label-xs" style="margin:0;color:var(--accent-ink);">' + (s.rest ? 'Prépare-toi' : 'En cours') + (shown.sideLabel ? ' · ' + shown.sideLabel : '') + '</div>'
      +   '<div class="mob-name">' + esc(shown.n) + '</div>'
      +   '<div class="mob-clock mono" id="mobClock">' + shown.s + '</div>'
      +   (photo ? '<div style="max-width:260px;margin:0 auto 10px;">' + photo + '</div>' : '')
      +   '<p class="mob-cue">' + esc(shown.cue) + '</p>'
      + '</div>'
      + '<div class="mob-ctrl">'
      +   '<button type="button" class="btn-secondary" aria-label="Précédent" onclick="K.mobility.prev()"' + (s.i === 0 ? ' disabled' : '') + '>' + K.icon('skip-back') + '</button>'
      +   '<button type="button" class="btn-primary mob-play" id="mobPlay" aria-label="Pause" onclick="K.mobility.toggle()">' + K.icon(s.paused ? 'play' : 'pause') + '</button>'
      +   '<button type="button" class="btn-secondary" aria-label="Suivant" onclick="K.mobility.next()">' + K.icon('skip-forward') + '</button>'
      + '</div>'
      + (next && !s.rest ? '<p class="note" style="text-align:center;margin:10px 0 0;">Ensuite : ' + esc(next.n) + (next.sideLabel ? ' (' + next.sideLabel.toLowerCase() + ')' : '') + '</p>' : ''));
    K.ui.onSheetClose(() => this._stop());
  },
  _update() {
    const s = this._s;
    if (!s || s.paused) return;
    const left = Math.max(0, Math.ceil((s.endAt - Date.now()) / 1000));
    const el = document.getElementById('mobClock');
    if (el) el.textContent = left;
    if (left <= 3 && left > 0 && left !== s._lastTick && !s.rest) { s._lastTick = left; K.ui.haptic(); }
    if (left === 0) {
      if (s.rest) { K.timer._beep(); K.ui.haptic(); this._go(s.i, false); }
      else if (s.i + 1 < s.list.length) { K.ui.haptic(); this._go(s.i + 1, true); }
      else this._finish();
    }
  },
  toggle() {
    const s = this._s;
    if (!s) return;
    if (s.paused) { s.endAt = Date.now() + s.left * 1000; s.paused = false; }
    else { s.left = Math.max(1, Math.ceil((s.endAt - Date.now()) / 1000)); s.paused = true; }
    const b = document.getElementById('mobPlay');
    if (b) b.innerHTML = K.icon(s.paused ? 'play' : 'pause');
  },
  next() { const s = this._s; if (!s) return; if (s.i + 1 < s.list.length) this._go(s.i + 1, false); else this._finish(); },
  prev() { const s = this._s; if (s && s.i > 0) this._go(s.i - 1, false); },
  _finish() {
    const s = this._s;
    const r = this.ROUTINES[s.key];
    const p = K.profiles.active();
    clearInterval(this._tick);
    K.timer._beep();
    if (p) {
      p.mobilityLog = (p.mobilityLog || []).concat({ date: K.ui.today(), key: s.key }).slice(-3000);
      K.db.save();
    }
    this._s = null;
    K.ui.openSheet('<div class="mob-stage" style="padding-top:20px;">' + K.icon('circle-check', 'ico-xl')
      + '<div class="mob-name">' + K.ui.esc(r.name) + ' terminé</div>'
      + '<p class="note">' + (r.kind === 'warm' ? 'Tu es prêt. Commence la séance par les séries d\'échauffement du 1er exercice.' : 'Bien joué. Hydrate-toi et vise une bonne nuit.') + '</p></div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet()">Fermer</button>');
    K.tools.keepAwake(false);
  },
  _stop() {
    clearInterval(this._tick);
    this._s = null;
    const p = K.profiles.active();
    if (!(p && p.activeSession)) K.tools.keepAwake(false);
  },
  doneToday(p) { return (p.mobilityLog || []).some((x) => x.date === K.ui.today()); }
};

/* ---------------------------------------------------------------------------
   SOMMEIL
   Repère : au moins 7 h par nuit pour un adulte (American Academy of Sleep
   Medicine et Sleep Research Society, 2015). Conseil si ≥ 3 nuits de suite < 7 h.
   --------------------------------------------------------------------------- */
K.sleep = {
  TARGET: 7,
  /* Nuits courtes consécutives se terminant aujourd'hui ou hier. */
  shortStreak(p, date) {
    const h = p.health && p.health.series && p.health.series.sleep;
    if (!h) return null;
    date = date || K.ui.today();
    let d = h[date] != null ? date : K.nutrition.addDays(date, -1);
    if (h[d] == null) return null;
    const nights = [];
    while (h[d] != null && h[d] < this.TARGET && nights.length < 14) { nights.push(h[d]); d = K.nutrition.addDays(d, -1); }
    return nights.length ? { n: nights.length, avg: nights.reduce((a, x) => a + x, 0) / nights.length, last: nights[0] } : null;
  },
  advice(p, date) {
    const st = this.shortStreak(p, date);
    if (!st || st.n < 3) return null;
    if (p.sleepTipSeen === (date || K.ui.today())) return null;
    return st;
  },
  TIPS: [
    ['Même heure de lever, même le week-end', 'c\'est le réglage le plus efficace de l\'horloge interne.'],
    ['Lumière du jour le matin, peu de lumière forte le soir', 'la lumière règle l\'endormissement ; baisse les écrans 1 h avant.'],
    ['Pas de café après 14 h', 'la caféine reste active 5 à 6 h en moyenne (plus chez certains).'],
    ['Chambre fraîche, sombre, calme', 'vers 18 °C ; masque ou bouchons si besoin.'],
    ['Pas d\'alcool pour dormir', 'il fait s\'endormir mais fragmente la 2e moitié de nuit.'],
    ['Sieste courte si besoin', '20 min maximum, avant 15 h.']
  ],
  card(p) {
    const st = this.advice(p);
    if (!st) return '';
    return '<div class="rationale-box"><strong>' + K.icon('moon', 'ico-accent') + st.n + ' nuits courtes de suite</strong> (moyenne ' + K.ui.fmtNum(st.avg, 1) + ' h, repère : 7 h ou plus).'
      + ' Le manque de sommeil baisse la force, la récupération et augmente la faim.'
      + '<ul class="sleep-tips">' + this.TIPS.slice(0, 3).map((t) => '<li><b>' + K.ui.esc(t[0]) + '</b> : ' + K.ui.esc(t[1]) + '</li>').join('') + '</ul>'
      + '<div class="btn-row" style="margin-top:6px;"><button type="button" class="btn-secondary" onclick="K.sleep.open()">Tous les conseils</button>'
      + '<button type="button" class="btn-ghost" onclick="K.sleep.dismiss()">Compris</button></div></div>';
  },
  open() {
    const p = K.profiles.active();
    const st = this.shortStreak(p);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.icon('moon', 'ico-accent') + 'Mieux dormir</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (st ? '<p class="note">' + st.n + ' nuit(s) sous 7 h, moyenne ' + K.ui.fmtNum(st.avg, 1) + ' h (données Santé).</p>' : '')
      + '<div class="card" style="padding:4px 14px;">' + this.TIPS.map((t) => '<div class="list-row" style="display:block;"><b>' + K.ui.esc(t[0]) + '</b><br><span class="note" style="margin:0;">' + K.ui.esc(t[1]) + '</span></div>').join('') + '</div>'
      + '<div class="rationale-box"><b>À l\'entraînement</b> : garde les charges mais fais 1 série de moins sur les secondaires tant que les nuits restent courtes. La forme du jour s\'adapte toute seule.</div>'
      + '<p class="note">Ronflements forts, pauses respiratoires, somnolence au volant ou insomnie plus de 3 mois : en parler à un médecin.</p>');
  },
  dismiss() { const p = K.profiles.active(); p.sleepTipSeen = K.ui.today(); K.db.save(); K.app.render(); }
};

/* ---------------------------------------------------------------------------
   CARDIO
   FC max estimée : 208 − 0,7 × âge (Tanaka 2001). Avec la FC au repos (Santé),
   zones par la réserve cardiaque (Karvonen), plus personnelles.
   Pas : ~7 000 pas/jour = gros bénéfice santé (Ding, Lancet Public Health 2025).
   --------------------------------------------------------------------------- */
K.cardio = {
  ZONES: [
    { z: 1, lo: 0.5, hi: 0.6, name: 'Récupération', use: 'Marche, retour au calme. Très facile.' },
    { z: 2, lo: 0.6, hi: 0.7, name: 'Endurance', use: 'On peut parler en phrases. À privilégier : la majorité du cardio, sans gêner la muscu.' },
    { z: 3, lo: 0.7, hi: 0.8, name: 'Tempo', use: 'Phrases courtes. Utile mais fatigant : avec modération.' },
    { z: 4, lo: 0.8, hi: 0.9, name: 'Seuil', use: 'Quelques mots seulement. Fractionné de 3 à 8 min.' },
    { z: 5, lo: 0.9, hi: 1.0, name: 'Maximal', use: 'Impossible de parler. Sprints de 30 s à 2 min, 1 fois par semaine maximum.' }
  ],
  STEP_GOALS: [6000, 7000, 8000, 10000, 12000],
  hrMax(p) { return Math.round(208 - 0.7 * (p.age || 30)); },
  zones(p) {
    const max = this.hrMax(p);
    const rhr = K.health.avg ? K.health.avg(p, 'rhr', 30, 5) : null;
    const f = rhr ? (x) => Math.round(rhr + x * (max - rhr)) : (x) => Math.round(x * max);
    return { max, rhr: rhr ? Math.round(rhr) : null, list: this.ZONES.map((z) => Object.assign({ from: f(z.lo), to: f(z.hi) }, z)) };
  },
  stepGoal(p) { return p.stepGoal || 7000; },
  setGoal(n) { const p = K.profiles.active(); p.stepGoal = n; K.db.save(); K.app.render(); K.ui.haptic(); },
  steps(p) {
    const s = p.health && p.health.series && p.health.series.steps;
    if (!s) return null;
    const today = K.ui.today();
    const last7 = [];
    for (let i = 0; i < 7; i++) { const d = K.nutrition.addDays(today, -i); if (s[d] != null) last7.push(s[d]); }
    if (!last7.length) return null;
    const lastDate = Object.keys(s).sort().pop();
    return { avg: Math.round(last7.reduce((a, x) => a + x, 0) / last7.length), days: last7.length, last: s[lastDate], lastDate, hit: last7.filter((x) => x >= this.stepGoal(p)).length };
  },
  card(p) {
    const z = this.zones(p);
    const st = this.steps(p);
    const goal = this.stepGoal(p);
    const pct = st ? Math.min(100, Math.round(st.avg / goal * 100)) : 0;
    return '<div class="card"><div class="label-xs">' + K.icon('heart-pulse') + 'Cardio</div>'
      + '<div class="note" style="margin:0 0 8px;">FC max estimée <b class="mono">' + z.max + ' bpm</b>'
      + (z.rhr ? ' · FC repos <b class="mono">' + z.rhr + '</b> (Santé, zones personnalisées)' : ' (d\'après ton âge ; importe ta FC au repos depuis Santé pour des zones plus justes)') + '</div>'
      + z.list.map((x) => '<div class="hr-zone hr-z' + x.z + '"><span class="hr-tag mono">Z' + x.z + '</span><span style="flex:1;min-width:0;"><b>' + x.name + '</b> <span class="mono">' + x.from + '–' + x.to + ' bpm</span><br><span class="note" style="margin:0;">' + x.use + '</span></span></div>').join('')
      + '<p class="note">Repère OMS : 150 à 300 min par semaine d\'activité modérée (zone 2-3), ou 75 à 150 min intense. Le cardio en zone 2 gêne très peu la prise de muscle.</p>'
      + '<div class="label-xs" style="margin-top:12px;">' + K.icon('footprints') + 'Pas par jour</div>'
      + (st
        ? '<div class="step-row"><span class="mono"><b>' + st.avg.toLocaleString('fr-FR') + '</b> / ' + goal.toLocaleString('fr-FR') + '</span><span class="note" style="margin:0;">moyenne ' + st.days + ' j · objectif atteint ' + st.hit + ' j</span></div>'
          + '<div class="mob-progress"><i style="width:' + pct + '%"></i></div>'
        : '<p class="note" style="margin:0 0 6px;">Importe tes pas depuis Santé (ton profil → Données Santé) pour suivre ton objectif.</p>')
      + '<div class="chip-row" style="margin-top:8px;">' + this.STEP_GOALS.map((n) => '<button type="button" class="chip' + (n === goal ? ' active' : '') + '" onclick="K.cardio.setGoal(' + n + ')">' + (n / 1000) + ' 000</button>').join('') + '</div>'
      + '<p class="note">Autour de 7 000 pas par jour, le risque de mortalité baisse d\'environ moitié par rapport à 2 000 (méta-analyse de 57 études, Lancet Public Health 2025). Au-delà, le gain continue mais plus lentement.</p>'
      + '</div>';
  },
  /* Ligne compacte pour l'écran Aujourd'hui (seulement si des pas sont importés). */
  todayLine(p) {
    const st = this.steps(p);
    if (!st) return '';
    const goal = this.stepGoal(p);
    return '<div class="card today-row"><span>' + K.icon('footprints', 'ico-accent') + ' <b class="mono">' + st.avg.toLocaleString('fr-FR') + '</b> pas/jour <span class="note">(7 j, objectif ' + goal.toLocaleString('fr-FR') + ')</span></span>'
      + '<button type="button" class="btn-ghost" onclick="K.state.statView=\'cardio\';switchTab(\'scanstats\')">Cardio</button></div>';
  }
};
