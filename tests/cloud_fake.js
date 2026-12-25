// Faux serveur Club (même interface que K.cloud) pour tester l'onglet Club sans Firebase.
// À charger APRÈS l'appli dans le navigateur. Données partagées en mémoire (window.__FAKE).
(function () {
  const S = window.__FAKE = window.__FAKE || { users: {}, accounts: {}, clubs: {}, members: {}, feed: {}, challenges: {}, backups: {}, n: 0 };
  const watchers = [];
  const notify = () => setTimeout(() => watchers.forEach((w) => w()), 0);
  const tick = () => new Promise((r) => setTimeout(r, 30));
  const need = () => { if (!K.cloud.user) { const e = new Error('Accès refusé'); e.code = 'permission-denied'; throw e; } };
  const member = (id) => { need(); if (!S.clubs[id] || !S.clubs[id].members.includes(K.cloud.user.uid)) { const e = new Error('Accès refusé (tu n\'es pas membre de ce club, ou les règles Firebase ne sont pas installées).'); e.code = 'permission-denied'; throw e; } };
  K.CLOUD_CONFIG = { apiKey: 'fake', projectId: 'fake' };
  Object.assign(K.cloud, {
    user: null, _authCbs: [],
    async init() { if (!this._f) { this._f = 1; setTimeout(() => this._emit(), 0); } return true; },
    _emit() { this._authCbs.forEach((cb) => cb(this.user)); },
    async signUp(email, pw, pseudo) {
      await tick();
      if (S.accounts[email]) throw new Error('Un compte existe déjà avec cet email : connecte-toi.');
      const uid = 'u' + (++S.n); S.accounts[email] = { uid, pw }; S.users[uid] = { pseudo, clubs: [], activeClub: null };
      this.user = { uid, email }; this._emit();
    },
    async signIn(email, pw) {
      await tick();
      const a = S.accounts[email];
      if (!a || a.pw !== pw) throw new Error('Email ou mot de passe incorrect.');
      this.user = { uid: a.uid, email }; this._emit();
    },
    async resetPassword() { await tick(); },
    async signOut() { this.user = null; this._emit(); },
    async deleteAccount(pw) {
      need(); await tick(); const uid = this.user.uid, email = Object.keys(S.accounts).find((k) => S.accounts[k].uid === uid);
      if (S.accounts[email].pw !== pw) throw new Error('Mot de passe incorrect. Rien n\'a été supprimé.');
      for (const id of S.users[uid].clubs) {
        if (!S.clubs[id] || !S.clubs[id].members.includes(uid)) continue;
        S.feed[id] = S.feed[id].filter((x) => x.uid !== uid); S.feed[id].forEach((x) => { delete (x.reactions || {})[uid]; });
        S.challenges[id] = (S.challenges[id] || []).filter((x) => x.createdBy !== uid);
        delete S.members[id][uid]; S.clubs[id].members = S.clubs[id].members.filter((x) => x !== uid);
      }
      delete S.backups[uid]; delete S.users[uid]; delete S.accounts[email]; this.user = null; notify(); this._emit();
    },
    async me() { need(); return JSON.parse(JSON.stringify(S.users[this.user.uid])); },
    async updateMe(patch) { need(); Object.assign(S.users[this.user.uid], patch); },
    async createClub(name) {
      need(); await tick(); const id = 'TEST' + String(++S.n).padStart(4, '2').slice(-4).replace(/[01]/g, '2');
      S.clubs[id] = { name, ownerUid: this.user.uid, members: [this.user.uid] }; S.members[id] = {}; S.feed[id] = [];
      const u = S.users[this.user.uid]; u.clubs = Array.from(new Set(u.clubs.concat(id))); u.activeClub = id; return id;
    },
    async joinClub(code) {
      need(); await tick(); const id = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!S.clubs[id]) throw new Error('Aucun club avec ce code. Vérifie les 8 caractères.');
      if ((S.clubs[id].banned || []).includes(this.user.uid)) { const e = new Error('Accès refusé'); e.code = 'permission-denied'; throw e; }
      if (!S.clubs[id].members.includes(this.user.uid)) S.clubs[id].members.push(this.user.uid);
      const u = S.users[this.user.uid]; u.clubs = Array.from(new Set(u.clubs.concat(id))); u.activeClub = id; notify(); return id;
    },
    async leaveClub(id) {
      member(id); delete S.members[id][this.user.uid];
      S.clubs[id].members = S.clubs[id].members.filter((x) => x !== this.user.uid);
      const u = S.users[this.user.uid]; u.clubs = u.clubs.filter((x) => x !== id); u.activeClub = null; notify();
    },
    async removeMember(id, uid) {
      member(id); if (S.clubs[id].ownerUid !== this.user.uid || uid === this.user.uid) { const e = new Error('Accès refusé'); e.code = 'permission-denied'; throw e; }
      delete S.members[id][uid]; S.clubs[id].members = S.clubs[id].members.filter((x) => x !== uid);
      S.clubs[id].banned = (S.clubs[id].banned || []).concat(uid); notify();
    },
    async getClub(id) { need(); return S.clubs[id] ? JSON.parse(JSON.stringify(Object.assign({}, S.clubs[id], { id }))) : null; },
    watch(id, onM, onF, onE, onC, onI) {
      const w = () => {
        try { member(id); } catch (e) { onE && onE(e); return; }
        if (onI) onI(S.feed[id].filter((f) => f.type === 'invite').map((f) => JSON.parse(JSON.stringify(f))));
        if (onC) onC((S.challenges[id] || []).map((c) => JSON.parse(JSON.stringify(c))));
        onM(Object.keys(S.members[id]).map((uid) => Object.assign({}, JSON.parse(JSON.stringify(S.members[id][uid])), { uid })));
        onF(S.feed[id].slice().sort((a, b) => b.at - a.at).slice(0, 30).map((f) => JSON.parse(JSON.stringify(f))));
      };
      watchers.push(w); w();
      return () => { const i = watchers.indexOf(w); if (i >= 0) watchers.splice(i, 1); };
    },
    async setMember(id, patch) { member(id); S.members[id][this.user.uid] = Object.assign(S.members[id][this.user.uid] || {}, JSON.parse(JSON.stringify(patch))); notify(); },
    async post(id, post) { member(id); S.feed[id].push(Object.assign({ reactions: {} }, JSON.parse(JSON.stringify(post)), { id: 'f' + (++S.n), uid: this.user.uid, at: Date.now() })); notify(); },
    async react(id, postId, emoji) { member(id); const f = S.feed[id].find((x) => x.id === postId); if (emoji) f.reactions[this.user.uid] = emoji; else delete f.reactions[this.user.uid]; notify(); },
    async createChallenge(id, ch) { member(id); (S.challenges[id] = S.challenges[id] || []).push(Object.assign(JSON.parse(JSON.stringify(ch)), { id: 'c' + (++S.n), createdBy: this.user.uid, createdAt: Date.now() })); notify(); },
    async deleteChallenge(id, chId) { member(id); const c = (S.challenges[id] || []).find((x) => x.id === chId); if (!c || c.createdBy !== this.user.uid) throw new Error('Accès refusé'); S.challenges[id] = S.challenges[id].filter((x) => x !== c); notify(); },
    async deletePost(id, postId) { member(id); const f = S.feed[id].find((x) => x.id === postId); if (f.uid !== this.user.uid) throw new Error('Accès refusé'); S.feed[id] = S.feed[id].filter((x) => x.id !== postId); notify(); },
    async backupSave(json, gz) { need(); if ((gz || json).length > 900000) throw new Error('trop gros'); S.backups[this.user.uid] = gz ? { gz, at: Date.now(), size: json.length } : { json, at: Date.now(), size: json.length }; },
    async backupLoad() { need(); const b = S.backups[this.user.uid]; if (!b) return null; return { json: b.gz ? await K.backup.unpack(b.gz) : b.json, at: b.at, size: b.size }; }
  });
})();
