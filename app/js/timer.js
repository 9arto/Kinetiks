/* ============================================================================
   Kinetiks — MINUTEUR DE REPOS (bandeau flottant en bas de l'écran)
   Il se base sur l'heure de fin, donc il reste juste même si le téléphone
   se met en veille pendant le repos.
   ============================================================================ */
window.K = window.K || {};

K.timer = {
  endAt: 0,
  tick: null,
  audio: null,

  total: 0,

  /* Pendant la séance plein écran : grand écran de repos (anneau, +30 s, Passer, série suivante).
     Ailleurs (vue liste, minuteur libre) : petit bandeau en bas. */
  big() { return document.body.classList.contains('live') && !K.state.liveList && !this.mini; },
  /* v0.23 : réduire le grand écran de repos pour revenir aux exercices (le chrono continue dans le bandeau). */
  mini: false,
  minimize(i) { this.mini = true; if (i != null && K.tabs.seance) { K.state.liveIdx = i; K.state.liveSet = null; K.app.render(); } this.sync(); },
  expand() { if (!this.endAt) return; this.mini = false; this.sync(); },

  start(seconds) {
    this.endAt = Date.now() + seconds * 1000;
    this.total = seconds;
    this.mini = false;
    this._unlockSound();
    if (this.big()) this._showRest(); else document.getElementById('timerPill').classList.add('visible');
    clearInterval(this.tick);
    this.tick = setInterval(() => this.update(), 250);
    this.update();
  },

  adjust(delta) {
    if (!this.endAt) return;
    this.endAt = Math.max(Date.now() + 1000, this.endAt + delta * 1000);
    this.total = Math.max(this.total, Math.ceil((this.endAt - Date.now()) / 1000));
    this.update();
  },

  stop() {
    clearInterval(this.tick);
    this.tick = null;
    this.endAt = 0;
    this.mini = false;
    document.getElementById('timerPill').classList.remove('visible');
    const ov = document.getElementById('restOverlay');
    if (ov) ov.hidden = true;
  },

  _showRest() {
    let ov = document.getElementById('restOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'restOverlay';
      ov.className = 'rest-ov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-label', 'Repos');
      document.body.appendChild(ov);
    }
    const n = K.tabs.seance.nextInfo();
    const slug = n && K.exImages.drawing(n.exId);
    const C = 2 * Math.PI * 112;
    ov.innerHTML = '<div class="rest-label">Repos</div>'
      + '<div class="rest-ring"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="112" fill="none" stroke="var(--surface-3)" stroke-width="12"/>'
      + '<circle id="restArc" cx="125" cy="125" r="112" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="0" transform="rotate(-90 125 125)"/></svg>'
      + '<div class="t num" id="restT" aria-live="off">0:00</div></div>'
      + '<div class="rest-actions"><button type="button" onclick="K.timer.adjust(-15)">−15 s</button><button type="button" onclick="K.timer.adjust(30)">+30 s</button><button type="button" class="primary" onclick="K.timer.skip()">Passer</button></div>'
      + (n ? '<button type="button" class="rest-next" aria-label="Voir ' + K.ui.esc(n.name) + ' (le repos continue)" onclick="K.timer.minimize(' + n.i + ')">' + (slug ? '<span class="ex-thumb wg" style="width:52px;height:52px;"><i style="' + K.exImages.mask(slug, 1) + '"></i></span>' : '')
        + '<div><small>Ensuite · ' + K.ui.esc(n.name) + '</small><b class="num">' + K.ui.esc(n.txt) + '</b></div>' + K.icon('chevron-right') + '</button>' : '')
      + '<button type="button" class="rest-mini" onclick="K.timer.minimize()">' + K.icon('list') + 'Voir les exercices (le repos continue)</button>';
    ov.hidden = false;
  },
  skip() { this.stop(); K.ui.haptic(); },
  /* Après un changement d'écran : grand écran de repos ou petit bandeau selon le contexte. */
  sync() {
    if (!this.endAt) return;
    const ov = document.getElementById('restOverlay');
    if (this.big()) { document.getElementById('timerPill').classList.remove('visible'); if (!ov || ov.hidden) this._showRest(); }
    else { if (ov) ov.hidden = true; document.getElementById('timerPill').classList.add('visible'); }
    this.update();
  },

  update() {
    const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    document.getElementById('timerDisplay').textContent = mm + ':' + ss;
    const t = document.getElementById('restT');
    if (t && !document.getElementById('restOverlay').hidden) {
      t.textContent = Math.floor(left / 60) + ':' + ss;
      const arc = document.getElementById('restArc');
      const C = 2 * Math.PI * 112;
      // v0.18.7 : l'anneau se vide en continu (au 1/4 de seconde, lissé en CSS) ; les 3 dernières secondes pulsent.
      const ms = Math.max(0, this.endAt - Date.now());
      if (arc) arc.setAttribute('stroke-dashoffset', (C * (1 - ms / 1000 / Math.max(1, this.total))).toFixed(1));
      const ring = t.parentElement;
      if (ring) ring.classList.toggle('ending', left > 0 && left <= 3);
    }
    if (left === 0) this.finish();
  },

  finish() {
    this.stop();
    this._beep();
    if (K.motion) K.motion.flash();
    K.ui.haptic && K.ui.haptic();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]); // Android uniquement (l'iPhone ne vibre pas depuis le web)
    K.ui.toast('Repos terminé, série suivante !', 3500);
  },

  /* Sur iPhone, le son n'est autorisé qu'après un appui : on prépare le son au démarrage. */
  _unlockSound() {
    try {
      if (!this.audio) this.audio = new (window.AudioContext || window.webkitAudioContext)();
      if (this.audio.state === 'suspended') this.audio.resume();
    } catch (e) { this.audio = null; }
  },
  _beep() {
    if (!this.audio) return;
    try {
      const t = this.audio.currentTime;
      // v0.23 : plus fort (3 bips, volume au maximum, onde carrée plus perçante, dernier bip plus aigu).
      [[0, 988], [0.3, 988], [0.6, 1319]].forEach(([offset, f]) => {
        const osc = this.audio.createOscillator();
        const gain = this.audio.createGain();
        osc.type = 'square';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, t + offset);
        gain.gain.exponentialRampToValueAtTime(0.9, t + offset + 0.01);
        gain.gain.setValueAtTime(0.9, t + offset + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.26);
        osc.connect(gain).connect(this.audio.destination);
        osc.start(t + offset);
        osc.stop(t + offset + 0.27);
      });
    } catch (e) {}
  }
};

window.adjustTimer = (d) => K.timer.adjust(d);
window.stopTimer = () => K.timer.stop();
