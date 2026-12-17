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

  /* v0.31 : le repos démarre en petit (pastille en verre : anneau, temps, Passer) ;
     toucher la pastille ouvre la grande feuille (anneau, −15 s / +15 s, série suivante). */
  big() { return !this.mini; },
  /* Réduire la feuille pour revenir aux exercices (le chrono continue dans la pastille). */
  mini: true,
  minimize(i) { this.mini = true; if (i != null && K.tabs.seance) { K.state.liveIdx = i; K.state.liveSet = null; K.app.render(); } this.sync(); },
  expand() { if (!this.endAt) return; this.mini = false; this.sync(); },

  /* v0.35 : séance réduite (on regarde un autre onglet) → la pastille dit « Séance en cours »,
     avec le repos s'il tourne ; la toucher ramène dans la séance. */
  away() {
    const p = K.profiles.active(), s = p && p.activeSession;
    return s && K.state.tab !== 'seance' ? s : null;
  },
  openPill() { if (this.away()) window.switchTab('seance'); else this.expand(); },
  _set(id, txt) { const el = document.getElementById(id); if (el && el.textContent !== txt) el.textContent = txt; },
  _ring(f) { const a = document.getElementById('pillArc'); if (a) a.setAttribute('stroke-dashoffset', (135.1 * (1 - f)).toFixed(1)); },
  pill() {
    const s = this.away(), el = document.getElementById('timerPill');
    const open = el.querySelector('.pill-open');
    el.classList.toggle('ses', !!s);
    if (!s) {
      clearInterval(this._sesT); this._sesT = null;
      this._set('pillLab', 'Repos'); this._set('timerSess', '');
      open.setAttribute('aria-label', 'Repos : ouvrir le chrono');
      if (!this.endAt) el.classList.remove('visible');
      return;
    }
    const time = K.tabs.seance.elapsedText();
    this._set('pillLab', 'Séance en cours');
    this._set('timerSess', time ? ' · ' + time : '');
    open.setAttribute('aria-label', 'Séance en cours : revenir dans la séance');
    if (!this.endAt) {
      // Sans repos : nom de la séance, anneau = séries faites.
      let n = 0, d = 0;
      s.items.forEach((it) => it.log.forEach((l) => { n++; if (l.done) d++; }));
      this._set('timerDisplay', s.dayName || 'Séance');
      this._ring(n ? d / n : 0);
    }
    el.classList.add('visible');
    if (!this._sesT) this._sesT = setInterval(() => this.pill(), 1000);
  },

  start(seconds) {
    this.endAt = Date.now() + seconds * 1000;
    this.total = seconds;
    this.mini = true;
    this._last = null;
    this._unlockSound();
    const ov = document.getElementById('restOverlay');
    if (ov) ov.hidden = true;
    const slot = this._slot();
    if (slot) slot.innerHTML = ''; // repart d'une carte neuve (ex. +15 après « Go ! »)
    clearInterval(this.tick);
    this.tick = setInterval(() => this.update(), 250);
    this.sync(); // pastille, ou carte dans la séance (v0.32)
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
    this.mini = true;
    document.getElementById('timerPill').classList.remove('visible');
    const ov = document.getElementById('restOverlay');
    if (ov) ov.hidden = true;
    const slot = this._slot();
    if (slot) slot.innerHTML = '';
    this.pill(); // séance réduite : la pastille reste, sans le repos
  },

  /* v0.32 : pendant la séance, sur l'exercice dont une série est faite, le repos prend la place
     du dessin (carte comme Charge / Répétitions, barre qui se vide) ; ailleurs il reste en pastille. */
  _slot() { return document.getElementById('restSlot'); },
  _fmt(n) { return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); },
  _nextTxt() {
    const n = K.tabs.seance && K.tabs.seance.nextInfo ? K.tabs.seance.nextInfo() : null;
    return n ? n.txt.replace(' : ', ' · ') : '';
  },
  _card(slot) {
    slot.innerHTML = '<div class="rest-card" id="restCard" role="timer" aria-label="Repos">'
      + '<div class="rc-l" id="rcL">Repos</div><div class="rc-t num" id="rcT">0:00</div><div class="rc-s" id="rcS"></div>'
      + '<div class="rc-bar"><i id="rcBar"></i></div>'
      + '<div class="rc-btns"><button type="button" class="num" onclick="K.timer.adjust(-15)" aria-label="15 secondes de moins">−15</button>'
      + '<button type="button" class="num" onclick="K.timer.adjust(15)" aria-label="15 secondes de plus">+15</button>'
      + '<button type="button" class="primary" onclick="K.timer.skip()">Passer</button></div></div>';
  },
  /* Fin du repos : la carte devient orange « Go ! » jusqu'au prochain geste. */
  _go(slot) {
    const nx = this._nextTxt();
    slot.innerHTML = '<div class="rest-card go" role="status">'
      + '<div class="rc-l">Repos terminé</div><div class="rc-go">Go !</div>' + (nx ? '<div class="rc-n num">' + K.ui.esc(nx) + '</div>' : '')
      + '<div class="rc-btns"><button type="button" class="num" onclick="K.timer.start(15)" aria-label="15 secondes de repos en plus">+15</button>'
      + '<button type="button" class="primary" onclick="K.timer.closeGo()">C\'est parti</button></div></div>';
  },
  closeGo() { const slot = this._slot(); if (slot) slot.innerHTML = ''; K.ui.haptic && K.ui.haptic(); },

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
    const C = 2 * Math.PI * 112;
    ov.innerHTML = '<div class="rest-dim" aria-label="Réduire le repos" onclick="K.timer.minimize()"></div>'
      + '<div class="rest-sheet glass"><div class="rs-grab"></div>'
      + '<div class="rs-top"><button type="button" class="gbtn glass" aria-label="Réduire le repos (le chrono continue)" onclick="K.timer.minimize()">' + K.icon('chevron-down') + '</button>'
      + '<div><b>Repos</b><div class="rest-sess num" id="restSess"></div></div><span></span></div>'
      + '<div class="rest-ring"><svg viewBox="0 0 250 250" aria-hidden="true"><circle cx="125" cy="125" r="112" fill="none" stroke="var(--surface-3)" stroke-width="12"/>'
      + '<circle id="restArc" cx="125" cy="125" r="112" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="0" transform="rotate(-90 125 125)"/></svg>'
      + '<div class="c"><div class="t num" id="restT" aria-live="off">0:00</div><div class="s">sur <span class="num" id="restTot"></span></div></div></div>'
      + '<div class="rest-actions"><button type="button" class="num" onclick="K.timer.adjust(-15)">−15 s</button><button type="button" class="num" onclick="K.timer.adjust(15)">+15 s</button></div>'
      + (n ? '<div class="rest-next">Ensuite : <b>' + K.ui.esc(n.name) + '</b><br><span class="num">' + K.ui.esc(n.txt) + '</span></div>' : '')
      + '<button type="button" class="done-btn rest-skip" onclick="K.timer.skip()">' + K.icon('skip-forward') + 'Passer le repos</button></div>';
    ov.hidden = false;
  },
  skip() { this.stop(); K.ui.haptic(); },
  /* Après un changement d'écran : grand écran de repos ou petit bandeau selon le contexte. */
  sync() {
    this.pill();
    if (!this.endAt) return;
    const ov = document.getElementById('restOverlay'), slot = this._slot(), pill = document.getElementById('timerPill');
    if (this.big()) { pill.classList.remove('visible'); if (!ov || ov.hidden) this._showRest(); }
    else if (slot) { if (ov) ov.hidden = true; pill.classList.remove('visible'); if (!document.getElementById('restCard')) this._card(slot); }
    else { if (ov) ov.hidden = true; pill.classList.add('visible'); }
    this.update();
  },

  update() {
    const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    const ss = String(left % 60).padStart(2, '0');
    this._set('timerDisplay', (this.away() ? 'Repos ' : '') + Math.floor(left / 60) + ':' + ss);
    const ms = Math.max(0, this.endAt - Date.now()), frac = ms / 1000 / Math.max(1, this.total);
    this._ring(frac);
    // v0.30.2 : temps de séance affiché pendant le repos (bandeau et grand écran).
    const el = K.tabs.seance && K.tabs.seance.elapsedText ? K.tabs.seance.elapsedText() : '';
    const rs = document.getElementById('restSess');
    if (rs) rs.textContent = el ? 'Séance ' + el : '';
    const t = document.getElementById('restT');
    if (t && !document.getElementById('restOverlay').hidden) {
      t.textContent = Math.floor(left / 60) + ':' + ss;
      const tot = document.getElementById('restTot');
      if (tot) tot.textContent = Math.floor(this.total / 60) + ':' + String(this.total % 60).padStart(2, '0');
      const arc = document.getElementById('restArc');
      const C = 2 * Math.PI * 112;
      // v0.18.7 : l'anneau se vide en continu (au 1/4 de seconde, lissé en CSS) ; les 3 dernières secondes pulsent.
      if (arc) arc.setAttribute('stroke-dashoffset', (C * (1 - frac)).toFixed(1));
      const ring = t.closest('.rest-ring');
      if (ring) ring.classList.toggle('ending', left > 0 && left <= 3);
    }
    const rc = document.getElementById('restCard');
    if (rc) {
      const end = left > 0 && left <= 3;
      document.getElementById('rcT').textContent = Math.floor(left / 60) + ':' + ss;
      document.getElementById('rcL').textContent = end ? 'Prépare-toi' : 'Repos';
      document.getElementById('rcS').textContent = end ? this._nextTxt() : 'sur ' + this._fmt(this.total);
      document.getElementById('rcBar').style.width = (frac * 100).toFixed(1) + '%';
      rc.classList.toggle('ending', end);
      // Battement : la carte « bat » une fois par seconde pendant les 3 dernières secondes.
      if (end && this._last !== left) { rc.classList.remove('beat'); void rc.offsetWidth; rc.classList.add('beat'); }
    }
    // v0.32 : décompte sonore « montée » (si, ré, mi) à 3, 2, 1, puis le son final.
    if (left > 0 && left <= 3 && this._last !== left && this._last != null) this._tick(left);
    this._last = left;
    if (left === 0) this.finish();
  },

  finish() {
    const slot = this._slot(), inCard = !!(slot && document.getElementById('restCard'));
    this.stop();
    this._beep();
    K.ui.haptic && K.ui.haptic();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]); // Android uniquement (l'iPhone ne vibre pas depuis le web)
    if (inCard) { this._go(slot); return; } // v0.32 : carte orange « Go ! » à la place du chrono
    if (K.motion) K.motion.flash();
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
  /* v0.32 : décompte « montée » (choisi par Jérémy) : 3 notes courtes qui montent vers le son final. */
  _tick(left) {
    if (!this.audio) return;
    try { this._note({ 3: 247, 2: 294, 1: 330 }[left], 0, left === 1 ? 0.18 : 0.16, left === 1 ? 0.1 : 0.09); } catch (e) {}
  },
  _beep() {
    if (!this.audio) return;
    try { [[0, 330, 0.3], [0.08, 392, 0.3], [0.16, 494, 0.3], [0.24, 659, 0.8], [0.24, 330, 0.8], [0.24, 82, 0.25]].forEach(([at, f, len]) => this._note(f, at, len, 0.2)); } catch (e) {}
  }
};

window.adjustTimer = (d) => K.timer.adjust(d);
window.stopTimer = () => K.timer.stop();
