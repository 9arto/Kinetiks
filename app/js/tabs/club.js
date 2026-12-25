/* ============================================================================
   Kinetiks — ONGLET CLUB (affichage). Logique : js/club/club.js.
   Écrans : non configuré → connexion → créer/rejoindre → club (fil, planning,
   classement) + réglages. Tout texte venant des autres passe par esc().
   ============================================================================ */
window.K = window.K || {};
K.tabs = K.tabs || {};

K.tabs.club = {
  authMode: 'signup',
  SLOTS: ['Matin', 'Midi', 'Soir'],
  DAYS: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  EMOJIS: ['👊', '🔥', '💪'],

  render(p) {
    const c = K.club;
    const head = '';
    if (!K.cloud.configured()) return head + this.notConfigured();
    if (!K.cloud.online()) return head + this.box('globe', 'Club disponible en ligne', 'Le Club fonctionne quand l\'appli est ouverte depuis son adresse internet (ou installée sur l\'écran d\'accueil), pas depuis un fichier ouvert en double-clic.');
    c.boot();
    if (c.status === 'loading') return head + this.box('', 'Connexion au Club…', '');
    if (c.status === 'error') return head + this.box('triangle-alert', 'Le Club ne répond pas', K.ui.esc(c.error))
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.tabs.club.retry()">Réessayer</button>';
    if (c.status === 'signedOut') return head + this.authForm();
    if (c.status === 'noClub') return head + this.noClub();
    if (c.status === 'ready') return this.clubView(p);
    return head;
  },

  /* Pastille d'un membre : initiales sur une couleur propre à chacun (stable, tirée de son identifiant). */
  avatar(uid, pseudo, extra) {
    const name = (pseudo || '').trim();
    const words = name.split(/\s+/).filter(Boolean);
    const ini = words.length > 1 ? words[0].charAt(0) + words[1].charAt(0) : name.slice(0, 2);
    // Couleur selon l'ordre d'arrivée dans le club : 10 premiers membres tous différents.
    const HUES = [12, 210, 150, 280, 330, 100, 240, 40, 180, 0];
    let i = ((K.club.club && K.club.club.members) || []).indexOf(uid);
    if (i < 0) { i = 0; for (const ch of String(uid || name)) i = (i * 31 + ch.charCodeAt(0)) >>> 0; }
    const hue = HUES[i % HUES.length];
    return '<div class="club-av" style="background:hsl(' + hue + ' 50% 30%);">'
      + (ini ? K.ui.esc(ini.charAt(0).toUpperCase() + ini.slice(1).toLowerCase()) : K.icon('user'))
      + (extra || '') + '</div>';
  },
  /* Nom à afficher : le pseudo actuel du membre (suit les changements), sinon celui du message. */
  nameOf(uid, pseudo) { return this.realName(uid, pseudo) || 'Membre'; },
  realName(uid, pseudo) {
    const m = (K.club.members || []).find((x) => x.uid === uid);
    return (m && m.pseudo) || pseudo || (uid === (K.cloud.user || {}).uid && K.club.me && K.club.me.pseudo) || '';
  },

  box(icon, title, text) {
    return '<div class="card empty-state">' + (icon ? '<div class="big">' + K.icon(icon) + '</div>' : '') + '<div style="font-weight:700;">' + title + '</div>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
  },

  notConfigured() {
    return this.box('users', 'Le Club n\'est pas encore activé',
      'Fil d\'activité, planning de la semaine, classement et « en séance » en direct. Il faut d\'abord créer le serveur gratuit (Firebase) une seule fois : voir le guide <b>docs/CLUB_FIREBASE.md</b>. Ensuite, chaque ami crée son compte ici.');
  },

  retry() { K.club._booted = false; K.club.boot(); },

  /* ---------- Connexion ---------- */
  authForm() {
    const up = this.authMode === 'signup';
    const inv = K.club.pendingInvite();
    return (inv ? '<div class="rationale-box">' + K.icon('users', 'ico-accent') + '<strong>Tu es invité dans un club.</strong> Crée ton compte (ou connecte-toi) : il ne restera qu\'à toucher « Rejoindre ».</div>' : '')
      + '<div class="card">'
      + '<div class="segmented" style="margin-bottom:12px;">'
      +   '<button type="button" class="' + (up ? 'active' : '') + '" onclick="K.tabs.club.mode(\'signup\')">Créer un compte</button>'
      +   '<button type="button" class="' + (up ? '' : 'active') + '" onclick="K.tabs.club.mode(\'signin\')">Se connecter</button>'
      + '</div>'
      + '<div id="clubErr" class="error-box" style="display:none;"></div>'
      + (up ? '<div class="form-row"><label class="label-xs">Pseudo (visible par le club)</label><input id="cPseudo" type="text" maxlength="20" autocomplete="nickname" value="' + K.ui.esc((K.profiles.active() || {}).name || '') + '"></div>' : '')
      + '<div class="form-row"><label class="label-xs">Email</label><input id="cEmail" type="email" autocomplete="email" autocapitalize="off" spellcheck="false"></div>'
      + '<div class="form-row"><label class="label-xs">Mot de passe' + (up ? ' (6 caractères min.)' : '') + '</label><input id="cPass" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '"></div>'
      + '<button type="button" id="cGo" class="btn-primary" style="width:100%;" onclick="K.tabs.club.submitAuth()">' + (up ? 'Créer mon compte' : 'Se connecter') + '</button>'
      + (up ? '' : '<div style="text-align:center;margin-top:10px;"><button type="button" class="link-btn" onclick="K.tabs.club.forgot()">Mot de passe oublié ?</button></div>')
      + '<p class="note">Ton email sert seulement à te connecter : les autres membres ne voient que ton pseudo. Tes séances ne sont partagées que si tu le laisses activé (réglable).</p>'
      + '</div>';
  },

  mode(m) { this.authMode = m; K.app.render(); },

  _err(msg) {
    const b = document.getElementById('clubErr');
    if (!b) { K.ui.toast(msg, 4000); return; }
    b.textContent = msg; b.style.display = msg ? 'block' : 'none';
  },

  async submitAuth() {
    const email = document.getElementById('cEmail').value.trim();
    const pass = document.getElementById('cPass').value;
    const up = this.authMode === 'signup';
    const pseudoEl = document.getElementById('cPseudo');
    const pseudo = pseudoEl ? pseudoEl.value.trim().slice(0, 20) : '';
    if (up && !pseudo) { this._err('Choisis un pseudo.'); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { this._err('Adresse email invalide.'); return; }
    if (up && pass.length < 6) { this._err('Mot de passe : 6 caractères minimum.'); return; }
    const btn = document.getElementById('cGo');
    btn.disabled = true; btn.textContent = 'Un instant…';
    try {
      if (up) await K.cloud.signUp(email, pass, pseudo);
      else await K.cloud.signIn(email, pass);
      // La suite (chargement du club) est faite par K.club.onUser.
    } catch (e) {
      this._err(e.message);
      btn.disabled = false; btn.textContent = up ? 'Créer mon compte' : 'Se connecter';
    }
  },

  async forgot() {
    const email = document.getElementById('cEmail').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { this._err('Écris d\'abord ton email au-dessus.'); return; }
    try { await K.cloud.resetPassword(email); K.ui.toast('Email de réinitialisation envoyé (regarde aussi les spams).', 4500); }
    catch (e) { this._err(e.message); }
  },

  /* ---------- Créer / rejoindre ---------- */
  noClub() {
    const pseudo = K.club.me && K.club.me.pseudo ? K.ui.esc(K.club.me.pseudo) : '';
    const inv = K.club.pendingInvite();
    if (inv) {
      return '<div class="card invite-card"><div class="label-xs">Invitation</div>'
        + '<div style="font-weight:700;font-size:17px;margin:2px 0 4px;">Rejoindre le club</div>'
        + '<div class="invite-code mono" style="margin:8px 0;">' + K.ui.esc(inv) + '</div>'
        + '<div id="clubErr" class="error-box" style="display:none;"></div>'
        + '<button type="button" class="btn-primary btn-big" style="width:100%;" onclick="K.tabs.club.joinCode(\'' + inv + '\')">Rejoindre</button>'
        + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.club.clearInvite();K.app.render()">Ignorer cette invitation</button></div>'
        + this.accountCard();
    }
    return '<div class="card"><div class="label-xs">Bienvenue ' + pseudo + ' </div>'
      + '<div id="clubErr" class="error-box" style="display:none;"></div>'
      + '<label class="label-xs" style="margin-top:6px;">Rejoindre avec un code</label>'
      + '<div class="coach-input"><input id="cCode" type="text" maxlength="9" autocapitalize="characters" autocomplete="off" placeholder="Ex. K7PX3QMA" style="text-transform:uppercase;letter-spacing:.1em;font-family:var(--mono);">'
      + '<button type="button" class="btn-primary" onclick="K.tabs.club.join()">Rejoindre</button></div>'
      + '<p class="note">Le code (8 caractères) est donné par un membre du club : bouton « Inviter ».</p>'
      + '</div>'
      + '<div class="card"><label class="label-xs">Ou créer un club</label>'
      + '<div class="coach-input"><input id="cName" type="text" maxlength="40" placeholder="Nom du club (ex. Team Fitness Park)">'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.club.create()">Créer</button></div></div>'
      + this.accountCard();
  },

  async join() {
    const code = document.getElementById('cCode').value.trim();
    if (code.replace(/[^A-Za-z0-9]/g, '').length !== 8) { this._err('Le code fait 8 caractères.'); return; }
    return this.joinCode(code);
  },

  async joinCode(code) {
    try {
      const id = await K.cloud.joinClub(code);
      K.club.me.clubs = Array.from(new Set((K.club.me.clubs || []).concat(id)));
      K.club.clearInvite();
      await K.club.open(id);
      K.ui.toast('Bienvenue dans le club !');
    } catch (e) {
      if (e.code === 'permission-denied') { K.club.clearInvite(); this._err('Impossible de rejoindre ce club : le créateur t\'en a peut-être retiré, ou il est plein (50 membres). Demande-lui directement.'); return; }
      this._err(e.message);
    }
  },

  async create() {
    const name = document.getElementById('cName').value.trim().slice(0, 40);
    if (!name) { this._err('Donne un nom au club.'); return; }
    try {
      const id = await K.cloud.createClub(name);
      K.club.me.clubs = Array.from(new Set((K.club.me.clubs || []).concat(id)));
      await K.club.open(id);
      this.invite();
    } catch (e) { this._err(e.message); }
  },

  /* ---------- Le club ---------- */
  clubView(p) {
    const c = K.club;
    const esc = K.ui.esc;
    const uid = K.cloud.user.uid;
    const now = Date.now();
    const live = c.members.filter((m) => m.live && now - m.live < 3 * 3600000);
    const others = (c.me.clubs || []).filter((id) => id !== c.club.id);
    const inv = K.club.pendingInvite();
    if (inv && (c.me.clubs || []).includes(inv)) K.club.clearInvite();
    const invCard = inv && !(c.me.clubs || []).includes(inv)
      ? '<div class="rationale-box"><strong>Invitation à un autre club</strong> (code <span class="mono">' + esc(inv) + '</span>).'
        + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.tabs.club.joinCode(\'' + inv + '\')">Rejoindre</button>'
        + '<button type="button" class="btn-ghost" onclick="K.club.clearInvite();K.app.render()">Ignorer</button></div></div>'
      : '';

    let html = invCard + '<div class="card-header" style="margin-bottom:4px;"><div style="min-width:0;"><h1 class="section-title" style="margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(c.club.name) + '</h1>'
      + '<div class="note" style="margin:2px 0 0;">' + c.club.members.length + ' membre(s)' + (live.length ? ' · <span style="color:var(--green);">' + live.length + ' en séance</span>' : '') + '</div></div>'
      + '<button type="button" class="btn-secondary" onclick="K.tabs.club.invite()">' + K.icon('plus') + 'Inviter</button></div>';

    // Bandeau des membres (point vert = en séance)
    html += '<div class="member-strip">' + c.members.slice().sort((a, b) => (b.live || 0) - (a.live || 0)).map((m) => {
      const isLive = m.live && now - m.live < 3 * 3600000;
      return '<div class="member-chip' + (m.uid === uid ? ' me' : '') + '" title="' + esc(this.nameOf(m.uid, m.pseudo)) + '">'
        + this.avatar(m.uid, this.realName(m.uid, m.pseudo), isLive ? '<span class="live-dot member-live"></span>' : '')
        + '<div class="member-name">' + esc(this.nameOf(m.uid, m.pseudo)) + '</div>'
        + (isLive ? '<div class="member-sub">' + esc(m.liveDay || 'en séance') + '</div>' : '') + '</div>';
    }).join('') + '</div>';

    html += '<div class="segmented seg-4" style="margin-bottom:14px;">'
      + [['fil', 'Fil'], ['defis', 'Défis'], ['planning', 'Planning'], ['classement', 'Classement']].map(([k, l]) =>
        '<button type="button" class="' + (c.view === k ? 'active' : '') + '" onclick="K.tabs.club.show(\'' + k + '\')">' + l + '</button>').join('')
      + '</div>';

    if (c.view === 'defis') html += this.challengesView(p);
    else if (c.view === 'planning') html += this.planning();
    else if (c.view === 'classement') html += this.ranking();
    else html += this.feedView();

    html += this.settingsCard(p, others);
    return html;
  },

  show(v) { K.club.view = v; K.app.render(); },

  ago(ms) {
    const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 60) return 'à l\'instant';
    if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h';
    const d = Math.floor(s / 86400);
    return d === 1 ? 'hier' : 'il y a ' + d + ' j';
  },

  feedView() {
    const c = K.club;
    const esc = K.ui.esc;
    const uid = K.cloud.user.uid;
    let html = '<div class="card"><div class="coach-input"><textarea id="clubPost" rows="1" maxlength="280" placeholder="Un message…">' + esc(c.draft) + '</textarea>'
      + '<button type="button" class="btn-primary" onclick="K.tabs.club.postText()">Publier</button></div>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-top:10px;" onclick="K.togetherUi.open()">' + K.icon('users') + 'Faire une séance avec un ami</button></div>';
    if (c.feed.length) html += '<p class="note" style="margin:-4px 2px 10px;">Touche un message pour réagir.</p>';
    if (!c.feed.length) return html + this.box('megaphone', 'Rien pour l\'instant', 'Les séances terminées des membres apparaîtront ici automatiquement.');
    html += c.feed.map((f) => {
      const d = f.data || {};
      let body = '';
      if (f.type === 'medal' && K.medalsUi) {
        body = K.medalsUi.feedBody(f);
      } else if (f.type === 'invite') {
        body = K.togetherUi.feedBody(f);
      } else if (f.type === 'session') {
        body = '<div>a terminé <b>' + esc(d.dayName) + '</b></div>'
          + '<div class="mono note" style="margin:3px 0 0;">' + esc(d.minutes) + ' min · ' + esc(d.sets) + ' séries · ' + K.ui.fmtNum((Number(d.volume) || 0) / 1000, 1) + ' t</div>'
          + (Array.isArray(d.prs) && d.prs.length ? '<div class="feed-prs">' + d.prs.map((r) => '' + esc(r.name) + ' <b class="mono">' + K.ui.fmtNum(Number(r.kg) || 0) + ' × ' + esc(r.reps) + '</b>').join('<br>') + '</div>' : '');
      } else if (f.type === 'goal') {
        body = d.kind === 'lift'
          ? '<div>' + K.icon('trophy', 'ico-accent') + ' a atteint son objectif : <b class="mono">' + K.ui.fmtNum(Number(d.kg) || 0) + ' kg × ' + (Math.round(Number(d.reps)) || 1) + '</b> · ' + esc(d.name) + '</div>'
          : '<div>' + K.icon('trophy', 'ico-accent') + ' a atteint son objectif de poids</div>';
      } else if (f.type === 'month') {
        const ym = /^\d{4}-\d{2}$/.test(d.month || '') ? d.month : '', mins = Number(d.minutes) || 0;
        body = '<div>' + K.icon('calendar', 'ico-accent') + ' a publié son bilan' + (ym && K.month ? ' de <b>' + esc(K.month.label(ym)) + '</b>' : ' du mois') + '</div>'
          + '<div class="mono note" style="margin:3px 0 0;">' + (Number(d.sessions) || 0) + ' séances · ' + (Number(d.weeks) || 0) + ' sem. actives · ' + Math.floor(mins / 60) + ' h ' + String(mins % 60).padStart(2, '0') + ' · ' + K.ui.fmtNum((Number(d.volume) || 0) / 1000, 1) + ' t'
          + (Number(d.goals) ? ' · ' + Number(d.goals) + ' objectif' + (Number(d.goals) > 1 ? 's' : '') : '') + '</div>'
          + (Array.isArray(d.prs) && d.prs.length ? '<div class="feed-prs">' + d.prs.slice(0, 3).map((r) => esc(r.name) + ' <b class="mono">' + K.ui.fmtNum(Number(r.kg) || 0) + ' × ' + (Math.round(Number(r.reps)) || 0) + '</b>').join('<br>') + '</div>' : '');
      } else {
        body = '<div style="white-space:pre-wrap;">' + esc(f.text) + '</div>';
      }
      const reactions = f.reactions || {};
      const counts = {};
      Object.values(reactions).forEach((e) => { counts[e] = (counts[e] || 0) + 1; });
      const mine = reactions[uid];
      // v0.22.1 : réactions cachées ; un toucher sur le message ouvre la barre (un 2e la referme).
      const canReact = f.type !== 'invite', open = canReact && c.openPost === f.id, id = esc(f.id);
      const shown = this.EMOJIS.filter((e) => counts[e]);
      const sum = shown.length ? '<button type="button" class="react-sum" aria-expanded="' + open + '" aria-label="Réactions : ' + shown.map((e) => counts[e] + ' ' + e).join(', ') + (mine ? ', dont la tienne' : '') + '. Toucher pour réagir" onclick="K.tabs.club.togglePost(\'' + id + '\')">'
        + shown.map((e) => '<span' + (mine === e ? ' class="on"' : '') + '>' + e + ' <span class="mono">' + counts[e] + '</span></span>').join('') + '</button>' : '';
      const react = '<div class="react-bar">' + this.EMOJIS.map((e) => '<button type="button" class="react-btn' + (mine === e ? ' on' : '') + '" aria-pressed="' + (mine === e) + '" onclick="K.tabs.club.react(\'' + id + '\',\'' + e + '\')">' + e + '</button>').join('') + '</div>';
      return '<div class="card feed-item' + (canReact ? ' fi-tap' : '') + (open ? ' open' : '') + '" data-post="' + id + '"' + (canReact ? ' onclick="K.tabs.club.tapPost(event, \'' + id + '\')"' : '') + '><div class="card-header" style="margin-bottom:6px;align-items:flex-start;">'
        + '<div style="display:flex;gap:10px;align-items:center;min-width:0;">' + this.avatar(f.uid, this.realName(f.uid, f.pseudo))
        + '<div style="min-width:0;"><b>' + esc(this.nameOf(f.uid, f.pseudo)) + '</b><div class="note" style="margin:0;">' + this.ago(f.at) + '</div></div></div>'
        + (f.uid === uid ? '<button type="button" class="btn-icon-close" aria-label="Supprimer" onclick="K.tabs.club.delPost(\'' + esc(f.id) + '\')">' + K.icon('x') + '</button>' : '')
        + '</div>' + body + (canReact ? sum + react : '') + '</div>';
    }).join('');
    return html;
  },

  async postText() {
    const el = document.getElementById('clubPost');
    const text = el.value.trim().slice(0, 280);
    if (!text) return;
    try {
      await K.cloud.post(K.club.club.id, { pseudo: K.club.me.pseudo, type: 'text', text });
      K.club.draft = '';
      el.value = '';
    } catch (e) { K.ui.toast(e.message, 4000); }
  },

  /* Toucher un message : ouvre / ferme sa barre de réactions (sans tout redessiner). */
  tapPost(ev, postId) {
    if (ev && ev.target && ev.target.closest('button, a, input, textarea, select, label')) return;
    this.togglePost(postId);
  },
  togglePost(postId) {
    const c = K.club;
    c.openPost = c.openPost === postId ? null : postId;
    document.querySelectorAll('.feed-item[data-post]').forEach((el) => {
      const on = el.getAttribute('data-post') === c.openPost;
      el.classList.toggle('open', on);
      const s = el.querySelector('.react-sum');
      if (s) s.setAttribute('aria-expanded', String(on));
    });
  },

  async react(postId, emoji) {
    const post = K.club.feed.find((f) => f.id === postId);
    const mine = post && post.reactions ? post.reactions[K.cloud.user.uid] : null;
    this.togglePost(null); // on referme la barre une fois la réaction choisie
    try { await K.cloud.react(K.club.club.id, postId, mine === emoji ? null : emoji); }
    catch (e) { K.ui.toast(e.message, 4000); }
  },

  async delPost(postId) {
    if (!window.confirm('Supprimer ce message du fil ?')) return;
    try { await K.cloud.deletePost(K.club.club.id, postId); } catch (e) { K.ui.toast(e.message, 4000); }
  },

  /* ---------- Planning de la semaine ---------- */
  planning() {
    const c = K.club;
    const esc = K.ui.esc;
    const uid = K.cloud.user.uid;
    const wk = c.weekKey();
    const plans = c.members.filter((m) => m.plan && m.plan.week === wk);
    const mineM = plans.find((m) => m.uid === uid);
    const mine = new Set(mineM ? mineM.plan.slots : []);
    const today = (new Date().getDay() + 6) % 7;
    // v0.34.3 : une ligne par jour et trois capsules (Matin, Midi, Soir) à la taille du doigt, au lieu de 7 colonnes étroites
    const DAYS_S = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];
    let grid = '<div class="cp-grid">';
    for (let d = 0; d < 7; d++) {
      grid += '<div class="cp-row' + (d === today ? ' today' : '') + '"><span class="cp-day">' + DAYS_S[d] + '</span>';
      this.SLOTS.forEach((s, si) => {
        const key = d + '-' + si;
        const who = plans.filter((m) => m.uid !== uid && (m.plan.slots || []).includes(key));
        grid += '<button type="button" class="chip cp-slot' + (mine.has(key) ? ' active' : '') + '" aria-pressed="' + mine.has(key) + '" aria-label="' + ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][d] + ' ' + s.toLowerCase() + (who.length ? ', ' + who.length + ' ami' + (who.length > 1 ? 's' : '') : '') + '" onclick="K.tabs.club.toggleSlot(\'' + key + '\')">' + s
          + (who.length ? '<span class="cp-n">' + who.length + '</span>' : '') + '</button>';
      });
      grid += '</div>';
    }
    grid += '</div>';
    // Qui vient quand (en clair)
    const lines = [];
    const DAYN = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    for (let d = 0; d < 7; d++) this.SLOTS.forEach((s, si) => {
      const who = plans.filter((m) => (m.plan.slots || []).includes(d + '-' + si)).map((m) => m.uid === uid ? 'toi' : m.pseudo);
      if (who.length) lines.push('<div class="list-row"><span>' + DAYN[d] + ' ' + s.toLowerCase() + '</span><span style="text-align:right;">' + who.map(esc).join(', ') + '</span></div>');
    });
    return '<div class="card"><div class="label-xs">Semaine du ' + K.ui.fmtDate(wk).slice(0, 5) + ' : coche quand tu y vas</div>' + grid
      + '<p class="note">Les créneaux repartent à zéro chaque lundi.</p></div>'
      + '<div class="card"><div class="label-xs">Qui vient quand</div>' + (lines.join('') || '<p class="note">Personne n\'a encore coché de créneau.</p>') + '</div>';
  },

  async toggleSlot(key) {
    const c = K.club;
    const uid = K.cloud.user.uid;
    const wk = c.weekKey();
    const m = c.members.find((x) => x.uid === uid);
    const slots = new Set(m && m.plan && m.plan.week === wk ? m.plan.slots : []);
    if (slots.has(key)) slots.delete(key); else slots.add(key);
    try { await K.cloud.setMember(c.club.id, { pseudo: c.me.pseudo, plan: { week: wk, slots: Array.from(slots) } }); }
    catch (e) { K.ui.toast(e.message, 4000); }
  },

  /* ---------- Classement ---------- */
  ranking() {
    const c = K.club;
    const esc = K.ui.esc;
    const uid = K.cloud.user.uid;
    const wk = c.weekKey();
    const now = Date.now();
    const rows = c.members.map((m) => {
      const st = m.week === wk && m.stats ? m.stats : { sessions: 0, volume: 0, sets: 0, streak: m.stats ? m.stats.streak : 0, freq: m.stats ? m.stats.freq : 0 };
      return { m, st };
    }).sort((a, b) => (b.st.sessions - a.st.sessions) || (b.st.volume - a.st.volume));
    const tw = K.medalsUi ? K.medalsUi.winnersMap() : {};
    // v0.34.3 : classement redessiné (rang en pastille, couleur du membre, barre des séances prévues, score à droite)
    const row = (r, i) => {
      const n = Number(r.st.sessions) || 0, f = Number(r.st.freq) || 0, streak = Number(r.st.streak) || 0, vol = (Number(r.st.volume) || 0) / 1000;
      const sub = [streak ? streak + ' sem. d\'affilée' : '', vol ? K.ui.fmtNum(vol, 1) + ' t' : ''].filter(Boolean).join(' · ') || 'Pas encore de séance';
      const pct = f ? Math.min(100, Math.round(n / f * 100)) : (n ? 100 : 0);
      const name = this.nameOf(r.m.uid, r.m.pseudo);
      return '<div class="rk-row' + (r.m.uid === uid ? ' me' : '') + (n ? '' : ' zero') + '">'
        + '<span class="rk-pos' + (n && i === 0 ? ' p1' : '') + '"' + (n ? ' aria-label="' + (i + 1) + 'e"' : ' aria-hidden="true"') + '>' + (n ? i + 1 : '') + '</span>'
        + this.avatar(r.m.uid, this.realName(r.m.uid, r.m.pseudo))
        + '<div class="rk-mid"><div class="rk-name"><b>' + esc(name) + '</b>' + (tw[r.m.uid] ? '<span class="tr-mark" role="img" aria-label="Trophée : ' + esc(tw[r.m.uid].join(', ')) + '">' + K.icon('trophy') + '</span>' : '') + (r.m.live && now - r.m.live < 3 * 3600000 ? '<span class="live-dot"></span>' : '') + '</div>'
        + '<div class="rk-bar"><i style="width:' + pct + '%"></i></div>'
        + '<div class="rk-sub">' + sub + '</div></div>'
        + '<div class="rk-val"><b>' + n + '</b>' + (f ? '<span>/' + f + '</span>' : '') + '<small>séance' + (n > 1 || f > 1 ? 's' : '') + '</small></div></div>';
    };
    return (K.medalsUi ? K.medalsUi.trophiesBlock() : '') + '<div class="card"><div class="label-xs">Semaine du ' + K.ui.fmtDate(wk).slice(0, 5) + '</div>'
      + '<div class="rk-list">' + rows.map(row).join('') + '</div>'
      + '<p class="note" style="margin-top:10px;">Classé par séances puis par volume. Chacun progresse à son niveau : la régularité compte plus que les tonnes.</p></div>';
  },

  /* ---------- Défis ---------- */
  challengesView() {
    const c = K.club;
    const esc = K.ui.esc;
    const CH = K.challenges;
    const uid = K.cloud.user.uid;
    const lp = c.linkedProfile();
    const card = (ch, ended) => {
      const myVal = lp ? CH.value(lp, ch) : null;
      const st = CH.standings(ch, c.members, uid, myVal);
      const M = CH.METRICS[ch.metric];
      const left = CH.daysLeft(ch);
      let body;
      if (ch.mode === 'team') {
        const pct = Math.min(100, Math.round(st.total / ch.target * 100));
        body = '<div class="step-row"><span class="mono"><b>' + M.fmt(st.total) + '</b> / ' + M.fmt(ch.target) + ' ' + M.label + '</span><span class="note" style="margin:0;">' + pct + ' %</span></div>'
          + '<div class="mob-progress"><i style="width:' + pct + '%"></i></div>'
          + '<div style="margin-top:8px;">' + st.rows.filter((r) => r.v > 0).map((r) => '<div class="ch-row"><span>' + esc(r.pseudo) + '</span><span class="mono">' + M.fmt(r.v) + '</span></div>').join('') + '</div>';
      } else {
        body = st.rows.map((r, i) => {
          const pct = Math.min(100, Math.round(r.v / ch.target * 100));
          return '<div class="ch-member' + (r.uid === uid ? ' me' : '') + '"><div class="ch-row"><span><span class="mono rank-num">' + (r.v ? i + 1 : '–') + '</span>' + esc(r.pseudo)
            + (r.done ? ' ' + K.icon('circle-check', 'ico-accent') : '') + '</span><span class="mono"><b>' + M.fmt(r.v) + '</b> / ' + M.fmt(ch.target) + '</span></div>'
            + '<div class="mob-progress"><i style="width:' + pct + '%"></i></div></div>';
        }).join('');
      }
      const result = ended ? (ch.mode === 'team' ? (st.teamDone ? 'Objectif atteint ensemble' : 'Objectif non atteint') : st.rows.filter((r) => r.done).length + ' membre(s) ont réussi') : '';
      return '<div class="card"><div class="card-header" style="margin-bottom:6px;align-items:flex-start;"><div style="min-width:0;"><div style="font-weight:800;">' + K.icon(ch.mode === 'team' ? 'users' : 'flag', 'ico-accent') + esc(ch.title) + '</div>'
        + '<div class="note" style="margin:2px 0 0;">' + K.ui.fmtDate(ch.start).slice(0, 5) + ' → ' + K.ui.fmtDate(ch.end).slice(0, 5) + ' · '
        + (ended ? esc(result) : left === 0 ? 'dernier jour' : left + ' jour' + (left > 1 ? 's' : '') + ' restant' + (left > 1 ? 's' : '')) + (ch.mode === 'team' ? ' · défi collectif' : '') + '</div></div>'
        + (ch.createdBy === uid ? '<button type="button" class="btn-icon-close" aria-label="Supprimer le défi" onclick="K.tabs.club.delChallenge(\'' + esc(ch.id) + '\')">' + K.icon('x') + '</button>' : '') + '</div>'
        + body + '</div>';
    };
    const act = CH.active(c.challenges);
    const old = CH.ended(c.challenges);
    return '<button type="button" class="btn-primary" style="width:100%;margin-bottom:12px;" onclick="K.tabs.club.newChallenge()">' + K.icon('trophy') + 'Lancer un défi</button>'
      + (act.length ? act.map((ch) => card(ch, false)).join('') : '<div class="card empty-state"><div class="big">' + K.icon('flag') + '</div><div style="font-weight:700;">Aucun défi en cours</div><p>Lance un défi au club : séances du mois, de la semaine, ou volume cumulé à plusieurs.</p></div>')
      + (old.length ? '<div class="label-xs" style="margin-top:14px;">Défis terminés</div>' + old.map((ch) => card(ch, true)).join('') : '')
      + (lp ? '' : '<p class="note">Choisis le profil partagé dans les réglages du Club pour que tes séances comptent.</p>')
      + '<p class="note">Seul le nombre de séances ou le volume est partagé, jamais le poids, la nutrition ou les données Santé.</p>';
  },
  newChallenge() {
    const esc = K.ui.esc;
    const T = K.challenges.templates(K.club.linkedProfile() || K.profiles.active());
    this._tpl = T;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.icon('trophy', 'ico-accent') + 'Nouveau défi</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + T.map((t, i) => '<div class="card" style="padding:12px 14px;"><div style="font-weight:700;margin-bottom:8px;" id="chT' + i + '">' + esc(t.title(t.target)) + '</div>'
        + '<div class="ch-new"><label class="label-xs" style="margin:0;" for="chV' + i + '">Objectif ' + (t.mode === 'team' ? '(tonnes, tout le club)' : '(séances, chacun)') + '</label>'
        + '<input id="chV' + i + '" type="text" inputmode="numeric" value="' + (t.metric === 'volume' ? t.target / 1000 : t.target) + '" oninput="K.tabs.club.tplTitle(' + i + ')">'
        + '<button type="button" class="btn-secondary" onclick="K.tabs.club.createChallenge(' + i + ')">Lancer</button></div></div>').join('')
      + '<p class="note">Chacun voit sa progression et celle des autres. Les séances comptent à partir du premier jour de la période.</p>');
  },
  _tplTarget(i) {
    const t = this._tpl[i];
    const v = Number(String(document.getElementById('chV' + i).value).replace(',', '.'));
    if (!isFinite(v) || v <= 0) return null;
    return t.metric === 'volume' ? Math.round(Math.min(v, 10000) * 1000) : Math.round(Math.min(v, 100));
  },
  tplTitle(i) { const n = this._tplTarget(i); const el = document.getElementById('chT' + i); if (el && n) el.textContent = this._tpl[i].title(n); },
  async createChallenge(i) {
    const t = this._tpl[i];
    const target = this._tplTarget(i);
    if (!target) { K.ui.toast('Indique un objectif.'); return; }
    try {
      await K.cloud.createChallenge(K.club.club.id, { title: t.title(target), metric: t.metric, mode: t.mode, target, start: t.period.start, end: t.period.end });
      K.ui.closeSheet();
      K.club.view = 'defis';
      K.ui.toast('Défi lancé.');
      if (K.club.settings().share) K.cloud.post(K.club.club.id, { pseudo: K.club.me.pseudo, type: 'text', text: 'Nouveau défi : ' + t.title(target) }).catch(() => {});
      K.app.render();
    } catch (e) { this._err(e.message); }
  },
  async delChallenge(id) {
    if (!window.confirm('Supprimer ce défi pour tout le club ?')) return;
    try { await K.cloud.deleteChallenge(K.club.club.id, id); } catch (e) { this._err(e.message); }
  },

  /* ---------- Réglages ---------- */
  accountCard() {
    return '<div class="card"><div class="label-xs">Compte</div><div class="note" style="margin:0 0 10px;">' + K.ui.esc(K.cloud.user ? K.cloud.user.email : '') + '</div>'
      + '<button type="button" class="btn-ghost" style="width:100%;" onclick="K.tabs.club.signOut()">Se déconnecter</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;color:var(--red);" onclick="K.tabs.club.askDelete()">Supprimer mon compte</button></div>';
  },

  settingsCard(p, others) {
    const s = K.club.settings();
    const esc = K.ui.esc;
    const linked = K.club.linkedProfile();
    const last = K.db.data.lastCloudBackupAt;
    const sw = (on, fn, label) => '<button type="button" class="switch' + (on ? ' on' : '') + '" role="switch" aria-label="' + label + '" aria-checked="' + on + '" onclick="' + fn + '"><span></span></button>';
    // Replié par défaut ; reste ouvert si on l'a ouvert (le fil se redessine souvent).
    return '<details class="card club-settings"' + (this._setOpen ? ' open' : '') + ' ontoggle="K.tabs.club._setOpen=this.open">'
      + '<summary><span>' + K.icon('sliders-horizontal') + 'Mes réglages du Club</span>' + K.icon('chevron-right', 'fold-chev') + '</summary>'
      + '<div class="list-row"><span>Mon pseudo</span><span>' + esc((K.club.me && K.club.me.pseudo) || '—')
      +   ' <button type="button" class="link-btn" style="padding:0 0 0 6px;" onclick="K.tabs.club.rename()">changer</button></span></div>'
      + '<div class="list-row"><span>Partager mes séances dans le fil</span>' + sw(s.share, 'K.tabs.club.toggle(\'share\')', 'Partager mes séances dans le fil') + '</div>'
      + '<div class="list-row"><span>Sauvegarde en ligne automatique</span>' + sw(s.autoBackup, 'K.tabs.club.toggle(\'autoBackup\')', 'Sauvegarde en ligne automatique') + '</div>'
      + '<div class="list-row"><span>Profil partagé</span><span>' + (linked ? esc(linked.name) : '—')
      +   (p && (!linked || linked.id !== p.id) ? ' <button type="button" class="link-btn" style="padding:0 0 0 6px;" onclick="K.tabs.club.link()">utiliser « ' + esc(p.name) + ' »</button>' : '') + '</span></div>'
      + '<div class="btn-row" style="margin-top:10px;">'
      +   '<button type="button" class="btn-secondary" onclick="K.tabs.club.backup()">' + K.icon('upload') + 'Sauvegarder</button>'
      +   '<button type="button" class="btn-secondary" onclick="K.tabs.club.restore()">Restaurer</button>'
      + '</div>'
      + '<p class="note">Dernière sauvegarde en ligne : ' + (last ? new Date(last).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'jamais') + '. Faite après chaque séance et quand tu quittes l\'appli (au plus 1 fois par heure). Privée (visible par toi seul), sans les clés IA, les données Santé ni les photos.</p>'
      + (K.club.club && K.cloud.user && K.club.club.ownerUid === K.cloud.user.uid && K.club.members.length > 1
        ? '<label class="label-xs" style="margin-top:12px;">Membres (tu as créé ce club)</label>'
          + K.club.members.filter((m) => m.uid !== K.cloud.user.uid).map((m) => '<div class="list-row"><span style="display:flex;align-items:center;gap:8px;min-width:0;">'
            + this.avatar(m.uid, this.realName(m.uid, m.pseudo)) + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(this.nameOf(m.uid, m.pseudo)) + '</span></span>'
            + '<button type="button" class="btn-ghost" style="color:var(--red);" onclick="K.tabs.club.kick(\'' + esc(m.uid) + '\')">Retirer</button></div>').join('')
        : '')
      + (others.length ? '<label class="label-xs" style="margin-top:10px;">Mes autres clubs</label>' + others.map((id) => '<button type="button" class="btn-ghost" style="width:100%;margin-bottom:6px;" onclick="K.club.open(\'' + esc(id) + '\')">Aller à « ' + esc(K.club.clubNames[id] || id) + ' »</button>').join('') : '')
      + '<div class="btn-row" style="margin-top:10px;">'
      +   '<button type="button" class="btn-ghost" onclick="K.tabs.club.another()">' + K.icon('plus') + 'Autre club</button>'
      +   '<button type="button" class="btn-ghost" onclick="K.tabs.club.leave()">Quitter ce club</button>'
      +   '<button type="button" class="btn-ghost" onclick="K.tabs.club.signOut()">Déconnexion</button>'
      + '</div><button type="button" class="btn-ghost" style="width:100%;margin-top:8px;color:var(--red);" onclick="K.tabs.club.askDelete()">Supprimer mon compte</button></details>';
  },

  async rename() {
    const cur = (K.club.me && K.club.me.pseudo) || '';
    const v = window.prompt('Ton pseudo (visible par le club) :', cur);
    if (v === null) return;
    const pseudo = v.trim().slice(0, 20);
    if (!pseudo) { K.ui.toast('Le pseudo ne peut pas être vide.'); return; }
    if (pseudo === cur) return;
    try {
      await K.cloud.updateMe({ pseudo });
      K.club.me.pseudo = pseudo;
      await K.club.pushStats();
      K.ui.toast('Pseudo changé.');
      K.app.render();
    } catch (e) { K.ui.toast(e.message, 4000); }
  },

  toggle(k) { const s = K.club.settings(); K.club.saveSettings({ [k]: !s[k] }); K.app.render(); },
  link() { K.club.saveSettings({ linkedProfileId: K.profiles.active().id }); K.club.pushStats().catch(() => {}); K.app.render(); },
  another() { K.club.stop(); K.club.set('noClub'); },

  async invite() {
    const c = K.club.club;
    const text = 'Rejoins mon club « ' + c.name + ' » sur Kinetiks : ' + K.club.inviteLink(c.id) + '\n(code si besoin : ' + c.id + ')';
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch (e) {}
    // Sans partage natif : on affiche le code en grand pour le dicter ou le recopier.
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Inviter des amis</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 6px;">Donne ce code : ils le saisissent dans l\'onglet Club, après avoir créé leur compte.</p>'
      + '<div class="invite-code mono">' + K.ui.esc(c.id) + '</div>'
      + '<p class="note" style="text-align:center;">' + (copied ? 'Invitation copiée, colle-la dans un message.' : 'Recopie le code dans un message.') + '</p>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet()">OK</button>');
  },

  async kick(uid) {
    const c = K.club.club;
    const name = this.nameOf(uid, '');
    if (!window.confirm('Retirer ' + name + ' du club « ' + c.name + ' » ? Ses messages restent dans le fil, et il ne pourra plus revenir avec le code.')) return;
    try {
      await K.cloud.removeMember(c.id, uid);
      K.club.club.members = K.club.club.members.filter((x) => x !== uid);
      K.ui.toast(name + ' a été retiré du club.');
      K.app.render();
    } catch (e) { K.ui.toast(e.code === 'permission-denied' ? 'Refusé par le serveur : recolle les règles Firebase (fichier firebase/firestore.rules), puis réessaie.' : e.message, 5000); }
  },

  async leave() {
    const c = K.club.club;
    if (!window.confirm('Quitter « ' + c.name + ' » ? Tes messages restent dans le fil ; tu pourras revenir avec le code.')) return;
    try {
      await K.cloud.leaveClub(c.id);
      K.club.me.clubs = (K.club.me.clubs || []).filter((x) => x !== c.id);
      K.club.stop();
      if (K.club.me.clubs.length) await K.club.open(K.club.me.clubs[0]); else K.club.set('noClub');
    } catch (e) { K.ui.toast(e.message, 4000); }
  },

  async signOut() {
    if (!window.confirm('Se déconnecter du Club sur ce téléphone ? (Tes données d\'entraînement restent sur le téléphone.)')) return;
    K.club.stop();
    await K.cloud.signOut().catch(() => {});
  },

  /* ---------- Supprimer le compte (v0.37) ---------- */
  askDelete() {
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Supprimer mon compte</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;"><b>Effacé pour toujours :</b> ton compte, ta sauvegarde en ligne, ta fiche, tes messages, tes réactions et tes défis, dans tous tes clubs.</p>'
      + '<p class="note"><b>Gardé :</b> tout ce qui est sur ce téléphone (programme, séances, nutrition, photos). Sans sauvegarde en ligne, pense à exporter tes données depuis le Profil.</p>'
      + '<div id="delErr" class="error-box" style="display:none;"></div>'
      + '<div class="form-row" style="margin-top:16px;"><label class="label-xs" for="delPass">Ton mot de passe, pour confirmer</label><input id="delPass" type="password" autocomplete="current-password"></div>'
      + '<button type="button" id="delGo" class="btn-danger" style="width:100%;" onclick="K.tabs.club.doDelete()">Supprimer définitivement</button>', { fit: true });
  },
  async doDelete() {
    const pass = document.getElementById('delPass'), btn = document.getElementById('delGo'), err = document.getElementById('delErr');
    const say = (m) => { if (err) { err.textContent = m; err.style.display = m ? 'block' : 'none'; } };
    if (!pass.value) { say('Indique ton mot de passe.'); return; }
    say(''); btn.disabled = true; btn.textContent = 'Suppression…';
    try {
      await K.club.deleteAccount(pass.value);
      K.ui.closeSheet();
      K.ui.toast('Compte supprimé. Tes données restent sur ce téléphone.', 5000);
    } catch (e) {
      if (!document.getElementById('delErr')) K.ui.toast(e.message, 5000);
      say(e.message); btn.disabled = false; btn.textContent = 'Supprimer définitivement';
    }
  },

  async backup() {
    try { await K.club.backupNow(false); K.app.render(); } catch (e) { K.ui.toast(e.message, 4000); }
  },
  async restore() {
    try { await K.club.restore(); } catch (e) { K.ui.toast(e.message, 4000); }
  }
};
