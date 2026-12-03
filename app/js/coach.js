/* ============================================================================
   Kinetiks — FENÊTRE « COACH IA »
   Discussion avec Gemini (api/gemini.js). Les réponses sont affichées comme du
   texte (jamais exécutées) : seuls le gras et les listes sont mis en forme.
   L'IA conseille ; elle ne modifie jamais le programme toute seule.
   ============================================================================ */
window.K = window.K || {};

K.coach = {
  busy: false,

  QUICK: [
    ['Analyse ma dernière séance', 'Analyse ma dernière séance : ce qui va bien, ce qui coince, et quoi viser la prochaine fois (charges / reps).'],
    ['Je stagne, que changer ?', 'Regarde mes dernières séances : est-ce que je progresse ? Si je stagne sur certains exercices, que dois-je changer concrètement ?'],
    ['Adapter la séance du jour', 'Je dois adapter ma séance d\'aujourd\'hui (matériel occupé, fatigue ou petite gêne). Propose-moi une version ajustée en gardant le même objectif.'],
    ['Conseils nutrition', 'Avec mes repères nutrition, donne-moi une journée type simple à suivre pour mon objectif.']
  ],

  /* Texte de l'IA → HTML sûr (échappé d'abord, puis gras et listes). */
  format(text) {
    const esc = K.ui.esc;
    const lines = String(text).split(/\r?\n/);
    let html = '', inList = false;
    lines.forEach((ln) => {
      const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(ln);
      let body = esc(m ? m[1] : ln).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s*/, '');
      if (m) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += '<li>' + body + '</li>';
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        if (body.trim()) html += '<p>' + body + '</p>';
      }
    });
    if (inList) html += '</ul>';
    return html;
  },

  /* autoSend : envoie directement la question (ex. « Analyse ma dernière séance »). */
  open(question, autoSend) {
    const p = K.profiles.active();
    if (!p) return;
    this._prefill = autoSend ? '' : (question || '');
    this.render();
    if (question && autoSend && K.gemini.enabled()) this.send(question);
  },

  render() {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const head = '<div class="card-header"><div class="section-title" style="margin:0;">Coach IA</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>';

    if (!K.gemini.enabled()) {
      K.ui.openSheet(head
        + '<div class="card empty-state"><div class="big">' + K.icon('key-round') + '</div><div style="font-weight:700;">Il faut une clé Gemini (gratuite)</div>'
        + '<p>1. Va sur <b>aistudio.google.com</b> avec un compte Google.<br>2. « Get API key » → « Create API key ».<br>3. Colle-la dans <b>Exos & Profil → Coach IA</b>.</p></div>'
        + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();switchTab(\'profil\')">Aller dans Exos & Profil</button>');
      return;
    }

    const msgs = p.coachLog.map((m) => m.role === 'user'
      ? '<div class="coach-msg me">' + esc(m.text) + '</div>'
      : '<div class="coach-msg ai">' + this.format(m.text) + '</div>').join('');
    const quick = this.QUICK.map((q, i) => '<button type="button" class="tag coach-quick" onclick="K.coach.quick(' + i + ')"' + (this.busy ? ' disabled' : '') + '>' + esc(q[0]) + '</button>').join('');

    K.ui.openSheet(head
      + '<div id="coachLog" class="coach-log">'
      +   (msgs || '<p class="note" style="text-align:center;margin:10px 0;">Pose une question sur ton entraînement, ou choisis une idée ci-dessous. Le coach voit ton profil (sans ton prénom), ton programme et tes 6 dernières séances.</p>')
      +   (this.busy ? '<div class="coach-msg ai"><span class="coach-dots">Le coach réfléchit…</span></div>' : '')
      + '</div>'
      + '<div class="coach-quick-row">' + quick + '</div>'
      + '<div class="coach-input">'
      +   '<textarea id="coachText" rows="2" maxlength="1000" placeholder="Ta question…">' + esc(this._prefill || '') + '</textarea>'
      +   '<button type="button" class="btn-primary" onclick="K.coach.sendInput()"' + (this.busy ? ' disabled' : '') + '>Envoyer</button>'
      + '</div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">'
      +   '<span class="note" style="margin:0;">Conseils indicatifs, pas un avis médical.</span>'
      +   (p.coachLog.length ? '<button type="button" class="btn-ghost" onclick="K.coach.clear()">Effacer</button>' : '')
      + '</div>');
    this._prefill = '';
    const log = document.getElementById('coachLog');
    if (log) log.scrollTop = log.scrollHeight;
  },

  quick(i) { this.send(this.QUICK[i][1]); },

  sendInput() {
    const el = document.getElementById('coachText');
    const t = el ? el.value.trim() : '';
    if (!t) { K.ui.toast('Écris ta question.'); return; }
    this.send(t);
  },

  async send(text) {
    if (this.busy) return;
    const p = K.profiles.active();
    p.coachLog.push({ role: 'user', text: String(text).slice(0, 1000), at: new Date().toISOString() });
    K.db.save();
    this.busy = true;
    this.render();
    try {
      const answer = await K.gemini.ask(p, p.coachLog);
      p.coachLog.push({ role: 'model', text: answer.slice(0, 8000), at: new Date().toISOString() });
    } catch (e) {
      // La question reste affichée, mais on la retire de l'historique envoyé (sinon deux questions d'affilée).
      p.coachLog.pop();
      this._prefill = text;
      K.ui.toast(e.message || 'Erreur du coach IA.', 4500);
    }
    if (p.coachLog.length > 30) p.coachLog = p.coachLog.slice(-30);
    K.db.save();
    this.busy = false;
    if (document.getElementById('coachLog')) this.render(); // seulement si la fenêtre est encore ouverte
  },

  clear() {
    if (!window.confirm('Effacer la discussion avec le coach ?')) return;
    K.profiles.active().coachLog = [];
    K.db.save();
    this.render();
  }
};
