/* ============================================================================
   Kinetiks — COMPTEUR DE RÉPÉTITIONS PAR CAMÉRA
   On pose le téléphone (corps entier visible, de profil de préférence) :
   l'appli suit les articulations et compte les répétitions complètes.
   - Détection de posture : MediaPipe Pose Landmarker (Google, licence
     Apache 2.0), modèle « lite » (~6 Mo) chargé au 1er usage, puis gardé par
     le navigateur. TOUT est calculé dans le téléphone : aucune image envoyée.
   - Principe : on mesure un angle (genou, coude) ; une répétition = passer
     sous le seuil « bas » puis revenir au-dessus du seuil « haut ».
     Une descente qui ne va pas assez bas est signalée « amplitude incomplète ».
   Fiabilité moyenne : dépend de la lumière, de l'angle et des vêtements.
   ============================================================================ */
window.K = window.K || {};

K.repcam = {
  LIB: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/+esm',
  WASM: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm',
  MODEL: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',

  /* Points MediaPipe : 11/12 épaules, 13/14 coudes, 15/16 poignets, 23/24 hanches, 25/26 genoux, 27/28 chevilles. */
  JOINTS: {
    genou: { L: [23, 25, 27], R: [24, 26, 28], label: 'genou' },
    coude: { L: [11, 13, 15], R: [12, 14, 16], label: 'coude' }
  },
  /* Mouvements : articulation suivie, sens, seuils (degrés).
     down = l'angle diminue pendant l'effort (squat, pompe) ; up = il augmente. */
  MOVES: {
    squat: { joint: 'genou', low: 110, high: 155, tip: 'Pose le téléphone à hauteur de hanche, de profil, à 2-3 m. Corps entier dans l\'image.' },
    fente: { joint: 'genou', low: 105, high: 155, both: true, tip: 'De profil, à 2-3 m. Les deux jambes visibles.' },
    pompe: { joint: 'coude', low: 105, high: 150, tip: 'Pose le téléphone au sol, de profil, à 1,5-2 m.' },
    curl: { joint: 'coude', low: 60, high: 140, tip: 'De profil ou de face, buste et bras entiers visibles.' },
    developpe: { joint: 'coude', low: 95, high: 150, overhead: true, tip: 'De face, à 2 m, bras entiers visibles au-dessus de la tête.' }
  },
  EX: {
    squat_barre: 'squat', front_squat: 'squat', goblet_squat: 'squat', squat_pdc: 'squat', squat_saute: 'squat',
    bulgare_h: 'fente', bulgare_pdc: 'fente', fentes_marchees: 'fente', fentes_pdc: 'fente', step_up: 'fente',
    pompes: 'pompe', pompes_declinees: 'pompe', pompes_serrees: 'pompe', pompes_archer: 'pompe',
    curl_h: 'curl', curl_barre: 'curl', curl_marteau: 'curl', curl_poulie: 'curl', curl_elastique: 'curl', curl_incline: 'curl',
    dm_barre: 'developpe', dm_halteres: 'developpe'
  },

  supports(exId) { return !!this.EX[exId]; },

  /* ---------- Calcul (testable sans caméra) ---------- */
  angle(a, b, c) {
    const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
    const n = Math.hypot(...v1) * Math.hypot(...v2);
    if (!n) return null;
    const cos = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / n));
    return Math.acos(cos) * 180 / Math.PI;
  },
  /* Angle de l'articulation sur le côté le mieux vu (ou le plus fléchi pour les fentes). */
  measure(lm, move) {
    const j = this.JOINTS[move.joint];
    const side = (ids) => {
      const vis = Math.min(...ids.map((k) => (lm[k] && lm[k].visibility != null ? lm[k].visibility : 1)));
      return { vis, a: vis > 0.5 ? this.angle(lm[ids[0]], lm[ids[1]], lm[ids[2]]) : null };
    };
    const L = side(j.L), R = side(j.R);
    if (L.a == null && R.a == null) return null;
    if (L.a == null) return R.a;
    if (R.a == null) return L.a;
    if (move.both) return Math.min(L.a, R.a);
    return L.vis >= R.vis ? L.a : R.a;
  },
  /* Machine à états : renvoie { reps, partial, event }. */
  newCounter(move) { return { move, phase: 'top', min: 999, reps: 0, partial: 0, hist: [] }; },
  feed(st, raw) {
    if (raw == null) return null;
    st.hist.push(raw); if (st.hist.length > 5) st.hist.shift();
    const a = st.hist.reduce((x, y) => x + y, 0) / st.hist.length; // lissage
    const m = st.move;
    let event = null;
    if (st.phase === 'top') {
      if (a < m.high - 15) { st.phase = 'going'; st.min = a; }
    } else {
      st.min = Math.min(st.min, a);
      if (a >= m.high) {
        if (st.min <= m.low) { st.reps++; event = 'rep'; } else if (st.min <= m.high - 25) { st.partial++; event = 'partial'; }
        st.phase = 'top'; st.min = 999;
      }
    }
    st.angle = a;
    return event;
  },

  /* ---------- Écran ---------- */
  async open(i, j) {
    const s = K.profiles.active().activeSession;
    const it = s && s.items[i];
    if (!it) return;
    const move = this.MOVES[this.EX[it.exId]];
    this._target = { i, j };
    this._facing = this._facing || 'user';
    this._voice = this._voice == null ? true : this._voice;
    const esc = K.ui.esc;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(it.name) + ' · série ' + (j + 1) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="cam-box"><video id="camVideo" playsinline muted></video><canvas id="camCanvas"></canvas>'
      + '<div class="cam-count" id="camCount">0</div><div class="cam-hint" id="camHint">Chargement du détecteur (~6 Mo la 1ʳᵉ fois)…</div></div>'
      + '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn-secondary" onclick="K.repcam.flip()">Caméra</button>'
      + '<button type="button" class="btn-secondary" id="camVoice" onclick="K.repcam.toggleVoice()">' + (this._voice ? 'Voix' : 'Muet') + '</button>'
      + '<button type="button" class="btn-secondary" onclick="K.repcam.reset()">↺ Zéro</button></div>'
      + '<button type="button" class="btn-primary" id="camOk" style="width:100%;margin-top:8px;" onclick="K.repcam.validate()">Valider 0 rep</button>'
      + '<p class="note">' + esc(move.tip) + ' Rien n\'est filmé ni envoyé : tout est calculé dans le téléphone. Vérifie le compte avant de valider.</p>');
    K.ui.onSheetClose(() => this.stop());
    this._st = this.newCounter(move);
    try {
      await this._load();
      await this._startCam();
    } catch (e) {
      this.stop();
      this._hint(e && e.name === 'NotAllowedError' ? 'Caméra refusée : autorise-la dans les réglages du navigateur.'
        : e && e.message === 'nocam' ? 'Caméra indisponible ici (il faut une adresse https).'
          : e && e.message === 'nogl' ? 'Ce navigateur ne permet pas l\'analyse vidéo (WebGL absent). Saisis les reps à la main.'
            : 'Détecteur indisponible (connexion ?). Tu peux saisir les reps à la main.');
    }
  },
  _hint(t) { const el = document.getElementById('camHint'); if (el) el.textContent = t; },
  async _load() {
    if (this._pose) return;
    if (!this._loading) {
      this._loading = (async () => {
        const v = await import(this.LIB);
        const files = await v.FilesetResolver.forVisionTasks(this.WASM);
        const make = (delegate) => v.PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: this.MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1
        });
        const c2 = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; c.getContext('2d').fillRect(0, 0, 1, 1); return c; };
        // Carte graphique si possible ; sinon (ou si elle plante au 1er essai) processeur.
        try {
          this._pose = await make('GPU');
          this._pose.detectForVideo(c2(), performance.now());
        } catch (e) {
          try { if (this._pose) this._pose.close(); } catch (e2) {}
          this._pose = await make('CPU');
          try { this._pose.detectForVideo(c2(), performance.now() + 1); } catch (e3) { this._pose = null; throw new Error('nogl'); }
        }
      })();
      this._loading.catch(() => { this._loading = null; });
    }
    await this._loading;
  },
  async _startCam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    this.stop(true);
    this._stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this._facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    const v = document.getElementById('camVideo');
    if (!v) { this.stop(); return; }
    v.srcObject = this._stream;
    v.classList.toggle('mirror', this._facing === 'user');
    document.getElementById('camCanvas').classList.toggle('mirror', this._facing === 'user');
    await v.play();
    this._hint('Mets-toi en place : le compteur démarre dès que tu bouges.');
    let last = -1;
    const loop = () => {
      if (!this._stream) return;
      if (v.readyState >= 2 && v.currentTime !== last) {
        last = v.currentTime;
        let r;
        try { r = this._pose.detectForVideo(v, performance.now()); } catch (e) { this.stop(); this._hint('Analyse vidéo interrompue. Saisis les reps à la main.'); return; }
        this._frame(r && r.landmarks && r.landmarks[0], v);
      }
      this._raf = requestAnimationFrame(loop);
    };
    loop();
  },
  _frame(lm, v) {
    const c = document.getElementById('camCanvas');
    if (!c) return;
    c.width = v.videoWidth; c.height = v.videoHeight;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    if (!lm) { this._hint('Personne détectée ? Recule pour que le corps entier soit visible.'); return; }
    const st = this._st;
    const j = this.JOINTS[st.move.joint];
    // Dessin des articulations suivies.
    g.strokeStyle = '#E5A00D'; g.fillStyle = '#E5A00D'; g.lineWidth = 4;
    [j.L, j.R].forEach((ids) => {
      if (ids.some((k) => (lm[k].visibility || 0) < 0.5)) return;
      g.beginPath(); ids.forEach((k, n) => { const x = lm[k].x * c.width, y = lm[k].y * c.height; n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      ids.forEach((k) => { g.beginPath(); g.arc(lm[k].x * c.width, lm[k].y * c.height, 6, 0, 7); g.fill(); });
    });
    const a = this.measure(lm, st.move);
    if (a == null) { this._hint('Articulation mal visible : tourne-toi de profil ou recule.'); return; }
    const ev = this.feed(st, a);
    this._hint('Angle du ' + j.label + ' : ' + Math.round(st.angle) + '°' + (st.partial ? ' · ' + st.partial + ' rep(s) incomplète(s)' : ''));
    if (ev) this._show(ev);
  },
  _show(ev) {
    const st = this._st;
    const n = document.getElementById('camCount');
    if (n) { n.textContent = st.reps; n.classList.remove('flash', 'warn'); void n.offsetWidth; n.classList.add(ev === 'rep' ? 'flash' : 'warn'); }
    const ok = document.getElementById('camOk');
    if (ok) ok.textContent = 'Valider ' + st.reps + ' rep' + (st.reps > 1 ? 's' : '');
    if (ev === 'rep' && navigator.vibrate) navigator.vibrate(40);
    if (this._voice && window.speechSynthesis) {
      const u = new SpeechSynthesisUtterance(ev === 'rep' ? String(st.reps) : 'plus bas');
      u.lang = 'fr-FR'; u.rate = 1.2;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
  },
  reset() { if (this._st) { this._st = this.newCounter(this._st.move); this._show(null); } },
  toggleVoice() { this._voice = !this._voice; const b = document.getElementById('camVoice'); if (b) b.textContent = this._voice ? 'Voix' : 'Muet'; },
  async flip() {
    this._facing = this._facing === 'user' ? 'environment' : 'user';
    try { if (this._pose) await this._startCam(); } catch (e) { this._hint('Impossible de changer de caméra.'); }
  },
  validate() {
    const n = this._st ? this._st.reps : 0;
    if (!n) { K.ui.toast('Aucune répétition comptée.'); return; }
    const { i, j } = this._target;
    const s = K.profiles.active().activeSession;
    const l = s && s.items[i] && s.items[i].log[j];
    if (!l) { K.ui.closeSheet(); return; }
    K.ui.closeSheet();
    l.reps = n;
    const el = document.getElementById('reps_' + i + '_' + j);
    if (el) el.value = n;
    K.db.save();
    if (!l.done) K.tabs.seance.toggle(i, j); else K.app.render();
    K.ui.toast(n + ' reps enregistrées.');
  },
  stop(keepPose) {
    cancelAnimationFrame(this._raf);
    if (this._stream) this._stream.getTracks().forEach((t) => t.stop());
    this._stream = null;
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
};
