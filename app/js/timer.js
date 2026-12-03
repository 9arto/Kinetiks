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

  start(seconds) {
    this.endAt = Date.now() + seconds * 1000;
    this._unlockSound();
    document.getElementById('timerPill').classList.add('visible');
    clearInterval(this.tick);
    this.tick = setInterval(() => this.update(), 250);
    this.update();
  },

  adjust(delta) {
    if (!this.endAt) return;
    this.endAt = Math.max(Date.now() + 1000, this.endAt + delta * 1000);
    this.update();
  },

  stop() {
    clearInterval(this.tick);
    this.tick = null;
    this.endAt = 0;
    document.getElementById('timerPill').classList.remove('visible');
  },

  update() {
    const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    document.getElementById('timerDisplay').textContent = mm + ':' + ss;
    if (left === 0) this.finish();
  },

  finish() {
    this.stop();
    this._beep();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]); // Android uniquement (l'iPhone ne vibre pas depuis le web)
    K.ui.toast('⏱ Repos terminé, série suivante !', 3500);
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
      [0, 0.25].forEach((offset) => {
        const osc = this.audio.createOscillator();
        const gain = this.audio.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, t + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.2);
        osc.connect(gain).connect(this.audio.destination);
        osc.start(t + offset);
        osc.stop(t + offset + 0.2);
      });
    } catch (e) {}
  }
};

window.adjustTimer = (d) => K.timer.adjust(d);
window.stopTimer = () => K.timer.stop();
