/* ============================================================================
   Kinetiks — CLUB : état et synchronisation (l'affichage est dans tabs/club.js)
   - Un compte Club par téléphone, lié à UN profil (celui qui partage ses séances).
   - Partage automatique (désactivable) : séance terminée + records → fil du club.
   - « En séance » : signalé au démarrage, retiré à la fin (ou après 3 h).
   - Sauvegarde en ligne automatique après chaque séance (désactivable).
   - Hors connexion : rien ne bloque l'appli, les envois échouent sans bruit.
   ============================================================================ */
window.K = window.K || {};

(() => {

const SETTINGS_KEY = 'kinetiks_club';
const LIVE_MAX = 3 * 3600000;

K.club = {
  status: 'off', // off | loading | signedOut | noClub | ready | error
  error: '',
  me: null,      // { pseudo, clubs, activeClub }
  club: null,    // { id, name, ownerUid, members }
  members: [],
  feed: [],
  challenges: [],
  clubNames: {}, // id → nom (pour changer de club)
  view: 'fil',
  draft: '',
  _unwatch: null,
  _booted: false,

  settings() {
    let s = {};
    try { s = JSON.parse(K.SafeStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch (e) {}
    return Object.assign({ share: true, autoBackup: true, linkedProfileId: null, used: false }, s);
  },
  saveSettings(patch) {
    K.SafeStorage.setItem(SETTINGS_KEY, JSON.stringify(Object.assign(this.settings(), patch)));
  },
  linked(p) { return !!p && this.settings().linkedProfileId === p.id; },
  linkedProfile() { const id = this.settings().linkedProfileId; return id && K.db.data.profiles[id] ? K.db.data.profiles[id] : null; },

  usable() { return K.cloud.configured() && K.cloud.online(); },

  /* ---------- Lien d'invitation : …/Kinetiks/#club=CODE ----------
     Le code est gardé jusqu'à ce qu'on ait rejoint le club (création du profil
     puis du compte Club entre les deux). */
  INVITE_KEY: 'kinetiks_club_invite',
  inviteLink(id) { return location.origin + location.pathname + '#club=' + id; },
  pendingInvite() { const c = K.SafeStorage.getItem(this.INVITE_KEY); return /^[A-Z0-9]{8}$/.test(c || '') ? c : null; },
  clearInvite() { K.SafeStorage.removeItem(this.INVITE_KEY); },
  checkInvite() {
    const m = /^#club=([A-Za-z0-9]{8})$/.exec(location.hash || '');
    if (m) {
      K.SafeStorage.setItem(this.INVITE_KEY, m[1].toUpperCase());
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    const code = this.pendingInvite();
    if (!code || !K.profiles.active() || !this.usable()) return;
    if (this.me && (this.me.clubs || []).includes(code)) { this.clearInvite(); return; }
    if (K.state.tab !== 'club') { switchTab('club'); K.ui.toast('Invitation à un club : il ne reste qu\'à le rejoindre.', 4000); }
    else this.refresh();
  },

  /* Démarre le Club (à l'ouverture de l'onglet, ou au lancement si déjà utilisé). */
  boot() {
    if (this._booted || !this.usable()) return;
    this._booted = true;
    this.set('loading');
    this._gotAuth = false;
    if (!this._listening) { this._listening = true; K.cloud.onAuth((u) => { this._gotAuth = true; this.onUser(u); }); }
    // Si Firebase était déjà prêt (« Réessayer »), le signal de connexion ne revient pas : on relance soi-même.
    K.cloud.init().then(() => { if (!this._gotAuth) this.onUser(K.cloud.user); })
      .catch((e) => this.set('error', e.message));
  },

  set(status, error) {
    this.status = status;
    this.error = error || '';
    this.refresh();
  },

  /* Redessine l'onglet Club s'il est affiché (sans perdre un texte en cours de saisie). */
  refresh() {
    if (K.state.tab !== 'club') return;
    const el = document.getElementById('clubPost');
    if (el) this.draft = el.value;
    K.app.render();
  },

  async onUser(u) {
    this.stop();
    if (!u) { this.me = null; this.club = null; this.set('signedOut'); return; }
    this.saveSettings({ used: true });
    if (!this.settings().linkedProfileId && K.profiles.active()) this.saveSettings({ linkedProfileId: K.profiles.active().id });
    try {
      this.me = await K.cloud.me();
      if (!this.me.pseudo && K.cloud._pendingPseudo) this.me.pseudo = K.cloud._pendingPseudo;
      const ids = this.me.clubs || [];
      const id = ids.includes(this.me.activeClub) ? this.me.activeClub : ids[0];
      if (!id) { this.set('noClub'); return; }
      await this.open(id);
    } catch (e) { this.set('error', e.message); }
  },

  async open(id) {
    this.stop();
    const club = await K.cloud.getClub(id);
    if (!club || !club.members.includes(K.cloud.user.uid)) {
      // Club supprimé ou on en a été retiré : on nettoie.
      this.me.clubs = (this.me.clubs || []).filter((x) => x !== id);
      await K.cloud.updateMe({ clubs: this.me.clubs, activeClub: null }).catch(() => {});
      if (this.me.clubs.length) return this.open(this.me.clubs[0]);
      this.set('noClub');
      return;
    }
    this.club = club;
    this.clubNames[id] = club.name;
    this.members = [];
    this.feed = [];
    this.challenges = [];
    if (this.me.activeClub !== id) { this.me.activeClub = id; K.cloud.updateMe({ activeClub: id }).catch(() => {}); }
    this._unwatch = K.cloud.watch(id,
      (m) => { this.members = m; this.refresh(); },
      (f) => { this.feed = f; this.refresh(); },
      (e) => {
        if (e.code === 'permission-denied' && !this._reopening) { this._reopening = true; this.onUser(K.cloud.user).finally(() => { this._reopening = false; }); return; }
        this.set('error', e.message);
      },
      (list) => {
        const before = this.challenges.map((c) => c.id).join();
        this.challenges = list.map((c) => K.challenges.normalize(c)).filter(Boolean);
        this.refresh();
        if (this.challenges.map((c) => c.id).join() !== before) this.pushStats().catch(() => {}); // nouveau défi : on envoie sa progression
      });
    this.status = 'ready';
    await this.pushStats().catch(() => {});
    this.refresh();
  },

  stop() {
    if (this._unwatch) { this._unwatch(); this._unwatch = null; }
  },

  /* ---------- Données envoyées au club ---------- */
  weekKey() { return K.tabs.scanstats.monday(K.ui.today()); },

  statsOf(p) {
    const w = K.tabs.scanstats.weeks(p, 1)[0];
    return { sessions: w.count, volume: Math.round(w.volume), sets: w.sets, streak: K.tabs.scanstats.streak(p), freq: p.freq };
  },

  async pushStats() {
    const p = this.linkedProfile();
    if (this.status !== 'ready' || !p) return;
    const patch = { pseudo: this.me.pseudo, week: this.weekKey(), stats: this.statsOf(p), updatedAt: Date.now() };
    const ch = {};
    K.challenges.tracked(this.challenges).forEach((c) => { ch[c.id] = K.challenges.value(p, c); });
    patch.challenges = ch; // progression sur les défis en cours (nombres seulement)
    const live = p.activeSession && Date.now() - new Date(p.activeSession.startedAt) < LIVE_MAX;
    patch.live = live ? new Date(p.activeSession.startedAt).getTime() : null;
    patch.liveDay = live ? p.activeSession.dayName : '';
    await K.cloud.setMember(this.club.id, patch);
  },

  /* Appelé par l'onglet Séance. Ne bloque jamais (erreurs ignorées). */
  onSessionStart(p) {
    if (this.status !== 'ready' || !this.linked(p)) return;
    this.pushStats().catch(() => {});
  },

  onSessionEnd(p, saved) {
    if (!this.linked(p)) return;
    if (saved && this.settings().autoBackup && K.cloud.user) this.backupNow(true).catch(() => {});
    if (this.status !== 'ready') return;
    this.pushStats().catch(() => {});
    if (saved && this.settings().share) {
      const sm = K.sessions.summary(saved);
      const prs = K.sessions.newRecords(p, saved).slice(0, 5)
        .map((r) => ({ name: r.name, kg: r.kg, reps: r.reps, e1rm: r.e1rm }));
      K.cloud.post(this.club.id, {
        pseudo: this.me.pseudo, type: 'session',
        data: { dayName: saved.dayName, minutes: sm.minutes, sets: sm.sets, volume: sm.volume, prs }
      }).catch(() => {});
    }
  },

  /* ---------- Sauvegarde en ligne ---------- */
  backupJSON() {
    const data = JSON.parse(JSON.stringify(K.db.data));
    Object.values(data.profiles).forEach((p) => { delete p.geminiKey; delete p.coachLog; delete p.health; }); // Santé : jamais en ligne
    data.exportedAt = new Date().toISOString();
    return JSON.stringify(data);
  },
  async backupNow(silent) {
    await K.cloud.backupSave(this.backupJSON());
    K.db.data.lastCloudBackupAt = new Date().toISOString();
    K.db.save();
    if (!silent) K.ui.toast('Sauvegarde en ligne faite.');
  },
  async restore() {
    const b = await K.cloud.backupLoad();
    if (!b) { K.ui.toast('Aucune sauvegarde en ligne pour ce compte.'); return; }
    const when = b.at ? new Date(b.at).toLocaleString('fr-FR') : 'date inconnue';
    if (!window.confirm('Restaurer la sauvegarde en ligne du ' + when + ' ?\nLes profils du fichier remplaceront ceux du même nom sur ce téléphone.')) return;
    const n = K.backup.importText(b.json);
    if (n) { K.ui.toast(n + ' profil(s) restauré(s).'); K.app.render(); }
  }
};
})();
