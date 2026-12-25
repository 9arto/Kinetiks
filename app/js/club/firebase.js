/* ============================================================================
   Kinetiks — CONNEXION AU SERVEUR DU CLUB (Firebase : comptes + base Firestore)
   Le reste de l'appli ne parle qu'à K.cloud (jamais à Firebase directement) :
   si un jour on change de serveur, seul ce fichier change.
   Firebase est chargé seulement quand on ouvre le Club (pas de poids inutile).

   Base de données :
   users/{uid}                     pseudo, clubs [ids], activeClub
   users/{uid}/private/backup      sauvegarde en ligne (texte JSON, sans clés)
   clubs/{id}                      name, ownerUid, members [uids], createdAt
   clubs/{id}/members/{uid}        pseudo, live, liveDay, week, stats, plan
   clubs/{id}/feed/{postId}        uid, pseudo, type, at, data, text, reactions
                                   (type « invite » : séance ensemble, réponse = réaction oui/non)
   ============================================================================ */
window.K = window.K || {};

(() => {

const V = '13.4.0';
const CDN = 'https://www.gstatic.com/firebasejs/' + V + '/';
let fb = null;      // fonctions Firebase chargées
let loading = null;

const ERR = {
  'auth/invalid-email': 'Adresse email invalide.',
  'auth/missing-password': 'Indique un mot de passe.',
  'auth/weak-password': 'Mot de passe trop court (6 caractères minimum).',
  'auth/email-already-in-use': 'Un compte existe déjà avec cet email : connecte-toi.',
  'auth/invalid-credential': 'Email ou mot de passe incorrect.',
  'auth/wrong-password': 'Email ou mot de passe incorrect.',
  'auth/user-not-found': 'Aucun compte avec cet email.',
  'auth/too-many-requests': 'Trop d\'essais : attends quelques minutes.',
  'auth/network-request-failed': 'Pas de connexion internet.',
  'auth/unauthorized-domain': 'Ce site n\'est pas autorisé dans Firebase (Authentication → Paramètres → Domaines autorisés).',
  'permission-denied': 'Accès refusé (tu n\'es pas membre de ce club, ou les règles Firebase ne sont pas installées).',
  'unavailable': 'Serveur injoignable : vérifie ta connexion.',
  'not-found': 'Introuvable.'
};
const nice = (e) => {
  const code = e && (e.code || '').replace(/^firestore\//, '');
  const err = new Error(ERR[code] || (e && e.message) || 'Erreur du Club.');
  err.code = code;
  return err;
};

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O, 1/I/L : lisible à voix haute
const newCode = () => {
  const a = new Uint32Array(8);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => ALPHA[n % ALPHA.length]).join('');
};

K.cloud = {
  user: null,     // { uid, email }
  _authCbs: [],

  configured() { return !!(K.CLOUD_CONFIG && K.CLOUD_CONFIG.apiKey && K.CLOUD_CONFIG.projectId); },
  online() { return /^https?:$/.test(location.protocol); },

  /* Charge Firebase (une seule fois). */
  async init() {
    if (fb) return fb;
    if (!this.configured()) throw new Error('Club non configuré.');
    // Le chargement n'est lancé qu'une fois ; « Réessayer » attend le même (pas de double démarrage).
    if (!loading) {
      loading = (async () => {
        const [app, auth, fs] = await Promise.all([
          import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')
        ]);
        const a = app.getApps().length ? app.getApp() : app.initializeApp(K.CLOUD_CONFIG);
        // Pas getAuth() : il charge une fenêtre cachée (connexion Google) qui fige
        // l'appli installée sur iPhone. On n'utilise que email + mot de passe.
        const au = auth.initializeAuth(a, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence, auth.inMemoryPersistence] });
        const ready = { app: a, auth: au, db: fs.getFirestore(a), A: auth, F: fs };
        auth.onAuthStateChanged(au, (u) => {
          this.user = u ? { uid: u.uid, email: u.email } : null;
          this._authCbs.forEach((cb) => { try { cb(this.user); } catch (e) { console.error(e); } });
        });
        // Attend le premier état de connexion (session mémorisée ou non).
        await new Promise((res) => { const off = auth.onAuthStateChanged(au, () => { off(); res(); }); });
        fb = ready;
        return fb;
      })().catch(() => { loading = null; throw new Error('Impossible de charger le Club (connexion internet ?).'); });
    }
    // Jamais bloqué indéfiniment sur « Connexion au Club… » : 20 s max, puis « Réessayer ».
    let t;
    const limit = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('Le serveur du Club met trop de temps à répondre. Vérifie ta connexion puis touche Réessayer.')), 20000); });
    try { return await Promise.race([loading, limit]); } finally { clearTimeout(t); }
  },

  onAuth(cb) { this._authCbs.push(cb); },

  /* ---------- Comptes ---------- */
  async signUp(email, password, pseudo) {
    await this.init();
    this._pendingPseudo = pseudo; // lu par K.club.onUser, qui passe avant l'écriture ci-dessous
    try {
      const cred = await fb.A.createUserWithEmailAndPassword(fb.auth, email, password);
      await fb.F.setDoc(fb.F.doc(fb.db, 'users', cred.user.uid), { pseudo, clubs: [], activeClub: null, createdAt: fb.F.serverTimestamp() });
    } catch (e) { throw nice(e); }
  },
  async signIn(email, password) {
    await this.init();
    try { await fb.A.signInWithEmailAndPassword(fb.auth, email, password); } catch (e) { throw nice(e); }
  },
  async resetPassword(email) {
    await this.init();
    try { await fb.A.sendPasswordResetEmail(fb.auth, email); } catch (e) { throw nice(e); }
  },
  async signOut() { await this.init(); await fb.A.signOut(fb.auth); },
  /* Supprimer son compte (v0.37). Le mot de passe est vérifié AVANT d'effacer quoi que ce soit ;
     le compte lui-même part en dernier : après une coupure, on peut recommencer. */
  async deleteAccount(password) {
    await this.init();
    const F = fb.F, u = fb.auth.currentUser;
    if (!u) throw new Error('Tu n\'es pas connecté.');
    try {
      await fb.A.reauthenticateWithCredential(u, fb.A.EmailAuthProvider.credential(u.email, password));
      const uid = u.uid, me = await F.getDoc(F.doc(fb.db, 'users', uid));
      for (const id of ((me.exists() && me.data().clubs) || [])) {
        const ref = F.doc(fb.db, 'clubs', id), c = await F.getDoc(ref);
        if (!c.exists() || !(c.data().members || []).includes(uid)) continue;
        const feed = await F.getDocs(F.collection(ref, 'feed'));
        for (const d of feed.docs) {
          if (d.data().uid === uid) await F.deleteDoc(d.ref);
          else if ((d.data().reactions || {})[uid] !== undefined) await F.updateDoc(d.ref, { ['reactions.' + uid]: F.deleteField() });
        }
        const ch = await F.getDocs(F.query(F.collection(ref, 'challenges'), F.where('createdBy', '==', uid)));
        for (const d of ch.docs) await F.deleteDoc(d.ref);
        await F.deleteDoc(F.doc(ref, 'members', uid));
        await F.updateDoc(ref, { members: F.arrayRemove(uid) });
      }
      await F.deleteDoc(F.doc(fb.db, 'users', uid, 'private', 'backup'));
      await F.deleteDoc(F.doc(fb.db, 'users', uid));
      await fb.A.deleteUser(u);
    } catch (e) { throw e && /auth\/(invalid-credential|wrong-password)/.test(e.code || '') ? new Error('Mot de passe incorrect. Rien n\'a été supprimé.') : nice(e); }
  },

  async me() {
    await this.init();
    try {
      const s = await fb.F.getDoc(fb.F.doc(fb.db, 'users', this.user.uid));
      return s.exists() ? s.data() : { pseudo: '', clubs: [], activeClub: null };
    } catch (e) { throw nice(e); }
  },
  async updateMe(patch) {
    await this.init();
    try { await fb.F.setDoc(fb.F.doc(fb.db, 'users', this.user.uid), patch, { merge: true }); } catch (e) { throw nice(e); }
  },

  /* ---------- Clubs ---------- */
  async createClub(name) {
    await this.init();
    const id = newCode();
    const uid = this.user.uid;
    try {
      await fb.F.setDoc(fb.F.doc(fb.db, 'clubs', id), { name, ownerUid: uid, members: [uid], createdAt: fb.F.serverTimestamp() });
      await fb.F.setDoc(fb.F.doc(fb.db, 'users', uid), { clubs: fb.F.arrayUnion(id), activeClub: id }, { merge: true });
    } catch (e) { throw nice(e); }
    return id;
  },
  async joinClub(code) {
    await this.init();
    const id = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const uid = this.user.uid;
    let snap;
    try { snap = await fb.F.getDoc(fb.F.doc(fb.db, 'clubs', id)); } catch (e) { throw nice(e); }
    if (!snap.exists()) throw new Error('Aucun club avec ce code. Vérifie les 8 caractères.');
    try {
      if (!snap.data().members.includes(uid)) await fb.F.updateDoc(fb.F.doc(fb.db, 'clubs', id), { members: fb.F.arrayUnion(uid) });
      await fb.F.setDoc(fb.F.doc(fb.db, 'users', uid), { clubs: fb.F.arrayUnion(id), activeClub: id }, { merge: true });
    } catch (e) { throw nice(e); }
    return id;
  },
  async leaveClub(id) {
    await this.init();
    const uid = this.user.uid;
    try {
      await fb.F.deleteDoc(fb.F.doc(fb.db, 'clubs', id, 'members', uid)); // tant qu'on est encore membre
      await fb.F.updateDoc(fb.F.doc(fb.db, 'clubs', id), { members: fb.F.arrayRemove(uid) });
      await fb.F.setDoc(fb.F.doc(fb.db, 'users', uid), { clubs: fb.F.arrayRemove(id), activeClub: null }, { merge: true });
    } catch (e) { throw nice(e); }
  },
  /* Retirer un membre (créateur seulement, vérifié par les règles) : il ne pourra pas revenir avec le code. */
  async removeMember(id, uid) {
    await this.init();
    try {
      await fb.F.deleteDoc(fb.F.doc(fb.db, 'clubs', id, 'members', uid));
      await fb.F.updateDoc(fb.F.doc(fb.db, 'clubs', id), { members: fb.F.arrayRemove(uid), banned: fb.F.arrayUnion(uid) });
    } catch (e) { throw nice(e); }
  },

  async getClub(id) {
    await this.init();
    try {
      const s = await fb.F.getDoc(fb.F.doc(fb.db, 'clubs', id));
      return s.exists() ? Object.assign({}, s.data(), { id }) : null;
    } catch (e) { throw nice(e); }
  },

  /* Écoute en direct les membres et le fil d'un club. Renvoie une fonction pour arrêter. */
  watch(id, onMembers, onFeed, onError, onChallenges, onInvites) {
    const offs = [];
    this.init().then(() => {
      const fail = (e) => onError && onError(nice(e));
      offs.push(fb.F.onSnapshot(fb.F.collection(fb.db, 'clubs', id, 'members'),
        (qs) => onMembers(qs.docs.map((d) => Object.assign({}, d.data(), { uid: d.id }) /* l'identifiant du serveur gagne toujours */)), fail));
      offs.push(fb.F.onSnapshot(fb.F.query(fb.F.collection(fb.db, 'clubs', id, 'feed'), fb.F.orderBy('at', 'desc'), fb.F.limit(30)),
        (qs) => onFeed(qs.docs.map((d) => Object.assign({}, d.data(), { id: d.id, at: d.data().at && d.data().at.toMillis ? d.data().at.toMillis() : Date.now() }))), fail));
      // Invitations à une séance (v0.21) : écoutées à part pour ne pas disparaître du fil (30 derniers messages).
      // Égalité seule, sans tri : pas d'index à créer dans Firebase.
      if (onInvites) {
        offs.push(fb.F.onSnapshot(fb.F.query(fb.F.collection(fb.db, 'clubs', id, 'feed'), fb.F.where('type', '==', 'invite'), fb.F.limit(30)),
          (qs) => onInvites(qs.docs.map((d) => Object.assign({}, d.data(), { id: d.id, at: d.data().at && d.data().at.toMillis ? d.data().at.toMillis() : Date.now() }))), fail));
      }
      if (onChallenges) {
        offs.push(fb.F.onSnapshot(fb.F.query(fb.F.collection(fb.db, 'clubs', id, 'challenges'), fb.F.orderBy('end', 'desc'), fb.F.limit(20)),
          (qs) => onChallenges(qs.docs.map((d) => Object.assign({}, d.data(), { id: d.id }))), fail));
      }
    });
    return () => offs.forEach((off) => off());
  },

  async setMember(id, patch) {
    await this.init();
    try { await fb.F.setDoc(fb.F.doc(fb.db, 'clubs', id, 'members', this.user.uid), patch, { merge: true }); } catch (e) { throw nice(e); }
  },

  async post(id, post) {
    await this.init();
    try {
      await fb.F.addDoc(fb.F.collection(fb.db, 'clubs', id, 'feed'),
        Object.assign({ reactions: {} }, post, { uid: this.user.uid, at: fb.F.serverTimestamp() }));
    } catch (e) { throw nice(e); }
  },
  async react(id, postId, emoji) {
    await this.init();
    const field = 'reactions.' + this.user.uid;
    try {
      await fb.F.updateDoc(fb.F.doc(fb.db, 'clubs', id, 'feed', postId), { [field]: emoji || fb.F.deleteField() });
    } catch (e) { throw nice(e); }
  },
  async createChallenge(id, ch) {
    await this.init();
    try { await fb.F.addDoc(fb.F.collection(fb.db, 'clubs', id, 'challenges'), Object.assign({}, ch, { createdBy: this.user.uid, createdAt: Date.now() })); } catch (e) { throw nice(e); }
  },
  async deleteChallenge(id, chId) {
    await this.init();
    try { await fb.F.deleteDoc(fb.F.doc(fb.db, 'clubs', id, 'challenges', chId)); } catch (e) { throw nice(e); }
  },
  async deletePost(id, postId) {
    await this.init();
    try { await fb.F.deleteDoc(fb.F.doc(fb.db, 'clubs', id, 'feed', postId)); } catch (e) { throw nice(e); }
  },

  /* ---------- Sauvegarde en ligne (1 Mo max par document Firestore) ----------
     v0.17 : texte compressé (gz, base64) quand le téléphone sait le faire ; anciennes sauvegardes (json) toujours lues. */
  async backupSave(json, gz) {
    await this.init();
    const body = gz ? { gz, v: 2 } : { json };
    if ((gz || json).length > 900000) throw new Error('Sauvegarde trop grosse pour le serveur (> 900 Ko) : utilise l\'export fichier.');
    try { await fb.F.setDoc(fb.F.doc(fb.db, 'users', this.user.uid, 'private', 'backup'), Object.assign(body, { at: fb.F.serverTimestamp(), size: json.length })); } catch (e) { throw nice(e); }
  },
  async backupLoad() {
    await this.init();
    let d;
    try {
      const s = await fb.F.getDoc(fb.F.doc(fb.db, 'users', this.user.uid, 'private', 'backup'));
      if (!s.exists()) return null;
      d = s.data();
    } catch (e) { throw nice(e); }
    const json = d.gz ? await K.backup.unpack(d.gz) : d.json;
    return { json, at: d.at && d.at.toMillis ? d.at.toMillis() : null, size: d.size };
  }
};
})();
