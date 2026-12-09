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
    ov.innerHTML = '<div class="rest-label">Repos</div><div class="rest-sess num" id="restSess"></div>'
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
    // v0.30.2 : temps de séance affiché pendant le repos (bandeau et grand écran).
    const el = K.tabs.seance && K.tabs.seance.elapsedText ? K.tabs.seance.elapsedText() : '';
    const ps = document.getElementById('timerSess');
    if (ps) ps.textContent = el ? 'Séance ' + el : '';
    const rs = document.getElementById('restSess');
    if (rs) rs.textContent = el ? 'Séance ' + el : '';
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
  /* v0.30.2 : son « Élan punch » (choisi par Jérémy) à la place des bips carrés jugés horribles :
     montée rapide mi–sol–si–mi en mineur, timbre synthé doux, coup sourd grave sous la dernière note
     (s'entend surtout aux écouteurs). Volume normal, pas au maximum ; un compresseur évite de saturer. */
  _out() {
    const a = this.audio;
    if (this._bus && this._bus.ctx === a) return this._bus.node;
    const c = a.createDynamicsCompressor();
    c.threshold.value = -12; c.knee.value = 10; c.ratio.value = 3; c.attack.value = 0.003; c.release.value = 0.25;
    const g = a.createGain(); g.gain.value = 0.9;
    c.connect(g).connect(a.destination);
    this._bus = { ctx: a, node: c };
    return c;
  },
  // Une note : fondamentale + 3 harmoniques, attaque nette, extinction progressive (plus courte dans les aigus).
  _note(f, at, len, vol) {
    const a = this.audio;
    if (!a) return;
    const t = a.currentTime + (at || 0), out = this._out();
    [[1, 1], [2, 0.4], [3, 0.18], [4, 0.06]].forEach(([h, v]) => {
      const o = a.createOscillator(), g = a.createGain(), L = len / Math.sqrt(h), peak = (vol || 0.3) * v;
      o.type = 'sine';
      o.frequency.value = f * h;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.003);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.001), t + L);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + L + 0.02);
    });
  },
  _beep() {
    if (!this.audio) return;
    try { [[0, 330, 0.3], [0.08, 392, 0.3], [0.16, 494, 0.3], [0.24, 659, 0.8], [0.24, 330, 0.8], [0.24, 82, 0.25]].forEach(([at, f, len]) => this._note(f, at, len, 0.2)); } catch (e) {}
  }
};

window.adjustTimer = (d) => K.timer.adjust(d);
window.stopTimer = () => K.timer.stop();
