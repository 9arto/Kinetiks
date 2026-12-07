/* ============================================================================
   Kinetiks — ÉCHAUFFEMENT DE DÉBUT DE SÉANCE (v0.18.0)
   S'ouvre tout seul quand on démarre une séance : une courte liste en gros
   (≈ 6 min + séries montantes ≈ 2 min = les 8 min comptées dans la durée),
   choisie selon les muscles de la séance, avec un dessin animé par mouvement.
   On coche au fur et à mesure, ou on lance le minuteur guidé (K.mobility).
   « Passer » ferme sans rien faire. Réglage : prefs.warm = 'auto' | 'off'.
   ============================================================================ */
window.K = window.K || {};

K.warmup = {
  /* wg = dessin (app/img/wg/<wg>-1/3.svg) ; reps = répétitions (side = par côté) ; s = secondes. */
  CARDIO: { id: 'cardio', n: 'Cardio léger', s: 120, ico: 'heart-pulse', cue: 'Vélo, rameur, corde ou montées de genoux sur place. Tu dois pouvoir parler.' },
  POOL: {
    squat: { n: 'Squat au poids du corps', wg: 'bodyweight-squat', reps: 12, cue: 'Lentement, talons au sol, genoux dans l\'axe des pieds.' },
    pont: { n: 'Pont fessier', wg: 'glute-bridge', reps: 12, cue: 'Pousse dans les talons, serre les fessiers 1 s en haut.' },
    fente: { n: 'Fente arrière', wg: 'reverse-lunge', reps: 6, side: true, cue: 'Grand pas en arrière, genou arrière proche du sol, buste droit.' },
    cosaque: { n: 'Squat cosaque', wg: 'cossack-squat', reps: 5, side: true, cue: 'Pieds écartés, descends d\'un côté, l\'autre jambe tendue.' },
    mollets: { n: 'Montées sur pointes', wg: 'standing-calf-raise', reps: 15, cue: 'Monte haut sur les pointes, redescends doucement.' },
    pompes: { n: 'Pompes inclinées', wg: 'incline-push-up', reps: 10, cue: 'Mains sur un banc, corps gainé, sans forcer.' },
    y: { n: 'Y allongé', wg: 'prone-y-raise', reps: 10, cue: 'À plat ventre, bras en Y, pouces vers le haut, monte les bras.' },
    ange: { n: 'Ange inversé', wg: 'reverse-snow-angel', reps: 8, cue: 'À plat ventre, bras qui balaient le sol des hanches à la tête.' },
    birddog: { n: 'Bird dog', wg: 'bird-dog', reps: 6, side: true, cue: 'À quatre pattes, bras et jambe opposés tendus, dos immobile.' },
    deadbug: { n: 'Dead bug', wg: 'dead-bug', reps: 6, side: true, cue: 'Sur le dos, bas du dos collé au sol, bras et jambe opposés qui descendent.' }
  },
  PLANS: {
    bas: ['squat', 'pont', 'fente', 'mollets'],
    haut: ['pompes', 'y', 'ange', 'birddog'],
    complet: ['squat', 'pompes', 'fente', 'y']
  },

  /* Liste de l'échauffement d'un jour : cardio, 4 mouvements, séries montantes. */
  list(day) {
    const kind = K.mobility ? K.mobility.forDay(day) : 'complet';
    const moves = [this.CARDIO].concat(this.PLANS[kind].map((id) => Object.assign({ id }, this.POOL[id])));
    const first = day && (day.exercises || day.items || [])[0];
    const name = first ? (K.sessions && K.sessions.info ? K.sessions.info(first).name : first.name) : '';
    if (name) moves.push({ id: 'ramp', n: 'Séries montantes', ico: 'trending-up', ramp: name, cue: '2 ou 3 séries légères sur ' + name + ' (environ 50 %, 70 %, 85 % de la charge), indiquées sur l\'écran de l\'exercice.' });
    return { kind, moves };
  },
  dose(m) { return m.reps ? m.reps + (m.side ? ' par côté' : ' reps') : m.s ? (m.s >= 60 ? Math.round(m.s / 60) + ' min' : m.s + ' s') : '2-3 séries'; },
  /* Durée d'un mouvement pour le minuteur (≈ 2,5 s par répétition). */
  secs(m) { return m.s || Math.max(20, Math.round(m.reps * 2.5 / 5) * 5); },
  minutes(day) {
    const l = this.list(day).moves.filter((m) => !m.ramp);
    return Math.round(l.reduce((a, m) => a + this.secs(m) * (m.side ? 2 : 1), 0) / 60);
  },
  pic(m) {
    if (m.wg) return '<div class="wg wg-big warm-pic" role="img" aria-label="' + K.ui.esc(m.n) + '">'
      + [1, 3].map((n) => '<i class="wg-a' + n + '" style="' + K.exImages.mask(m.wg, n) + '"></i>').join('') + '</div>';
    return '<div class="warm-pic warm-ico">' + K.icon(m.ico || 'activity') + '</div>';
  },

  /* Ouverture automatique au démarrage d'une séance. */
  auto(p) {
    if (!p || !p.activeSession) return;
    if (K.program.prefs(p).warm === 'off') return;
    if (K.mobility && K.mobility.doneToday(p)) return; // déjà échauffé avec la mobilité guidée
    this.open();
  },
  _done: {},
  open() {
    const p = K.profiles.active(), s = p && p.activeSession;
    if (!s) return;
    const esc = K.ui.esc, w = this.list(s);
    this._done = {};
    const rows = w.moves.map((m) => '<button type="button" class="warm-row" id="wr_' + m.id + '" aria-pressed="false" onclick="K.warmup.tick(\'' + m.id + '\')">'
      + this.pic(m)
      + '<span class="warm-txt"><b>' + esc(m.n) + '</b><span class="warm-dose mono">' + esc(this.dose(m)) + '</span><span class="note">' + esc(m.cue) + '</span></span>'
      + '<span class="warm-check">' + K.icon('check') + '</span></button>').join('');
    K.ui.openSheet('<div class="card-header"><div><div class="section-title" style="margin:0;">Échauffement</div>'
      + '<div class="note" style="margin:2px 0 0;">' + (this.minutes(s) + 2) + ' min environ · touche un mouvement quand il est fait</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="btn-row" style="margin-bottom:10px;"><button type="button" class="btn-primary" onclick="K.warmup.guided()">' + K.icon('timer') + 'Minuteur guidé</button>'
      + '<button type="button" class="btn-secondary" onclick="closeSheet()">Passer</button></div>'
      + '<div class="warm-list">' + rows + '</div>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:12px;" onclick="closeSheet()">' + K.icon('play') + 'C\'est fait, je commence</button>'
      + '<button type="button" class="btn-link" style="width:100%;margin-top:4px;" onclick="K.warmup.never()">Ne plus l\'ouvrir tout seul</button>');
  },
  tick(id) {
    this._done[id] = !this._done[id];
    const el = document.getElementById('wr_' + id);
    if (el) { el.classList.toggle('done', this._done[id]); el.setAttribute('aria-pressed', this._done[id] ? 'true' : 'false'); }
    K.ui.haptic && K.ui.haptic();
  },
  /* Minuteur guidé : la même liste jouée par le lecteur de mobilité (sans les séries montantes). */
  guided() {
    const s = K.profiles.active().activeSession;
    if (!s) return;
    const moves = this.list(s).moves.filter((m) => !m.ramp).map((m) => ({ n: m.n, s: this.secs(m), side: !!m.side, wg: m.wg, cue: (m.reps ? this.dose(m) + ' · ' : '') + m.cue }));
    K.mobility.ROUTINES.seance = { name: 'Échauffement de la séance', kind: 'warm', moves };
    K.mobility.start('seance');
  },
  never() {
    const p = K.profiles.active();
    p.prefs = Object.assign({}, p.prefs, { warm: 'off' });
    K.db.save();
    K.ui.closeSheet();
    K.ui.toast('L\'échauffement ne s\'ouvrira plus tout seul. Pour le remettre : ton profil → Mes préférences.', 4500);
  }
};
