/* ============================================================================
   Kinetiks — FENÊTRE « COACH IA »
   Discussion avec Gemini (api/gemini.js). Les réponses sont affichées comme du
   texte (jamais exécutées) : seuls le gras et les listes sont mis en forme.
   L'IA conseille ; elle ne modifie jamais le programme toute seule : ses
   propositions de modification (bloc ```kinetiks```) sont vérifiées par
   K.tweaks puis montrées en carte « Appliquer / Refuser ».
   ============================================================================ */
window.K = window.K || {};

K.coach = {
  busy: false,
  // Étapes affichées pendant l'attente (le coach lit réellement ces données).
  THINK: ['Je relis tes dernières séances…', 'Je regarde ton programme…', 'Je tiens compte de ta forme…', 'Je prépare ma réponse…'],
  _thinkI: 0,
  _thinkT: null,
  thinkStart() {
    this.thinkStop();
    this._thinkI = 0;
    this._thinkT = setInterval(() => {
      const el = document.getElementById('coachThinkTxt');
      if (!el) return;
      this._thinkI = Math.min(this._thinkI + 1, this.THINK.length - 1);
      el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
      el.textContent = this.THINK[this._thinkI];
    }, 2200);
  },
  thinkStop() { if (this._thinkT) { clearInterval(this._thinkT); this._thinkT = null; } },

  QUICK: [
    ['Analyse ma dernière séance', 'Analyse ma dernière séance : ce qui va bien, ce qui coince, et quoi viser la prochaine fois (charges / reps).'],
    ['Je stagne, que changer ?', 'Regarde mes dernières séances : est-ce que je progresse ? Si je stagne sur certains exercices, que dois-je changer concrètement ?'],
    ['Modifier ma semaine', 'Je voudrais modifier mes séances de cette semaine. Pose-moi d\'abord 1 ou 2 questions (envie, fatigue, matériel, temps) puis propose les changements.'],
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
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>';

    if (!K.gemini.enabled()) {
      K.ui.openSheet(head
        + '<div class="card empty-state"><div class="big">' + K.icon('key-round') + '</div><div style="font-weight:700;">Il faut une clé Gemini (gratuite)</div>'
        + '<p>1. Va sur <b>aistudio.google.com</b> avec un compte Google.<br>2. « Get API key » → « Create API key ».<br>3. Colle-la dans <b>ton profil (rond en haut à droite) → Coach IA</b>.</p></div>'
        + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();switchTab(\'profil\')">Ouvrir mon profil</button>');
      return;
    }

    const msgs = p.coachLog.map((m, i) => m.role === 'user'
      ? '<div class="coach-msg me">' + esc(m.text) + '</div>'
      : '<div class="coach-msg ai">' + this.format(m.text) + '</div>' + (m.prop ? this.propCard(p, m, i) : '')).join('');
    const quick = this.QUICK.map((q, i) => '<button type="button" class="tag coach-quick" onclick="K.coach.quick(' + i + ')"' + (this.busy ? ' disabled' : '') + '>' + esc(q[0]) + '</button>').join('');

    K.ui.openSheet(head
      + '<div id="coachLog" class="coach-log">'
      +   (msgs || '<p class="note" style="text-align:center;margin:10px 0;">Pose une question sur ton entraînement, ou choisis une idée ci-dessous. Le coach voit ton profil (sans ton prénom), ton programme et tes 6 dernières séances.</p>')
      +   (this.busy ? '<div class="coach-msg ai coach-thinking" role="status" aria-live="polite">' + K.icon('sparkles', 'think-ico')
        + '<span class="think-dots" aria-hidden="true"><i></i><i></i><i></i></span><span id="coachThinkTxt" class="think-txt">' + this.THINK[this._thinkI || 0] + '</span></div>' : '')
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

  /* ---------- Carte de proposition ---------- */
  propCard(p, m, i) {
    const esc = K.ui.esc;
    const pr = m.prop;
    const lines = K.tweaks.describe(p, pr);
    const scope = pr.scope === 'week' ? 'Pour cette semaine' : 'Pour cette séance seulement';
    let foot = '';
    if (m.propState === 'pending') {
      foot = '<div class="btn-row"><button type="button" class="btn-primary" onclick="K.coach.applyProp(' + i + ')">Appliquer</button>'
        + '<button type="button" class="btn-ghost" onclick="K.coach.refuseProp(' + i + ')">Refuser</button></div>';
    } else if (m.propState === 'applied') {
      foot = '<div class="note" style="margin:0;">' + K.icon('check', 'ico-accent') + 'Appliquée. <button type="button" class="link-btn" onclick="K.coach.undoProp(' + i + ')">Annuler</button></div>';
    } else {
      foot = '<div class="note" style="margin:0;">' + (m.propState === 'refused' ? 'Refusée.' : 'Annulée : séances prévues rétablies.') + '</div>';
    }
    return '<div class="coach-prop"><div class="label-xs" style="margin:0;">Proposition du coach · ' + scope + '</div>'
      + (pr.resume ? '<div style="font-weight:600;margin-top:4px;">' + esc(pr.resume) + '</div>' : '')
      + '<ul>' + lines.map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>'
      + (pr.errors && pr.errors.length && m.propState === 'pending' ? '<p class="note" style="margin:0 0 6px;">Ignoré : ' + esc(pr.errors.join(' ; ')) + '</p>' : '')
      + foot + '</div>';
  },

  applyProp(i) {
    const p = K.profiles.active();
    const m = p.coachLog[i];
    if (!m || !m.prop || m.propState !== 'pending') return;
    if (p.activeSession) { K.ui.toast('Termine d\'abord la séance en cours.'); return; }
    // Re-vérifiée maintenant : le programme a pu changer depuis la réponse.
    const v = K.tweaks.validate(p, { portee: m.prop.scope === 'week' ? 'semaine' : 'seance', envie: m.prop.wish, resume: m.prop.resume, changes: m.prop.changes });
    if (!v.ok) { K.ui.toast('Proposition plus applicable : ' + (v.errors[0] || 'programme changé') + '.', 4500); return; }
    const before = { wish: K.tweaks.activeWish(p), edits: JSON.parse(JSON.stringify(K.tweaks.edits(p))) };
    const msg = K.tweaks.applyProposal(p, v.prop);
    m.prop.before = before;
    m.propState = 'applied';
    K.db.save();
    K.ui.haptic();
    K.ui.toast(msg || 'Proposition appliquée.', 3500);
    this.render();
    K.app.render();
  },
  refuseProp(i) {
    const p = K.profiles.active();
    const m = p.coachLog[i];
    if (!m || m.propState !== 'pending') return;
    m.propState = 'refused';
    K.db.save();
    this.render();
  },
  /* Annuler : on remet la semaine comme avant la proposition. */
  undoProp(i) {
    const p = K.profiles.active();
    const m = p.coachLog[i];
    if (!m || m.propState !== 'applied') return;
    if (p.activeSession) { K.ui.toast('Termine d\'abord la séance en cours.'); return; }
    const b = m.prop.before || { wish: null, edits: {} };
    if (K.tweaks.activeWish(p) !== b.wish) K.tweaks.setWish(p, b.wish);
    p.dayEdits = b.edits || {};
    m.propState = 'undone';
    K.db.save();
    K.ui.toast('Séances prévues rétablies.');
    this.render();
    K.app.render();
  },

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
    this.thinkStart();
    this.render();
    try {
      const answer = await K.gemini.ask(p, p.coachLog);
      const x = K.tweaks.extract(answer);
      const msg = { role: 'model', text: (x.text || 'Voici ma proposition.').slice(0, 8000), at: new Date().toISOString() };
      if (x.raw) {
        const v = K.tweaks.validate(p, x.raw);
        if (v.ok) { msg.prop = v.prop; msg.prop.errors = v.errors.slice(0, 4); msg.propState = 'pending'; }
        else msg.text += '\n\n(Proposition non applicable : ' + (v.errors.slice(0, 3).join(' ; ') || 'données illisibles') + '. Reformule ta demande.)';
      }
      p.coachLog.push(msg);
    } catch (e) {
      // La question reste affichée, mais on la retire de l'historique envoyé (sinon deux questions d'affilée).
      p.coachLog.pop();
      this._prefill = text;
      K.ui.toast(e.message || 'Erreur du coach IA.', 4500);
    }
    if (p.coachLog.length > 30) p.coachLog = p.coachLog.slice(-30);
    K.db.save();
    this.busy = false;
    this.thinkStop();
    if (document.getElementById('coachLog')) this.render(); // seulement si la fenêtre est encore ouverte
  },

  clear() {
    if (!window.confirm('Effacer la discussion avec le coach ?')) return;
    K.profiles.active().coachLog = [];
    K.db.save();
    this.render();
  }
};
