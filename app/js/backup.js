/* ============================================================================
   Kinetiks — SAUVEGARDE (export / import d'un fichier JSON)
   La clé IA (Gemini) n'est JAMAIS mise dans le fichier exporté,
   pour qu'on puisse l'envoyer à quelqu'un sans risque.
   ============================================================================ */
window.K = window.K || {};

K.backup = {
  exportJSON() {
    const data = JSON.parse(JSON.stringify(K.db.data));
    Object.values(data.profiles).forEach((p) => { delete p.geminiKey; });
    data.exportedAt = new Date().toISOString();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kinetiks-sauvegarde-' + K.ui.today() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    K.db.data.lastExportAt = new Date().toISOString();
    K.db.save();
    K.ui.toast('Sauvegarde exportée (sans la clé IA ni les photos).');
  },

  /* ---------- Sauvegarde en ligne compressée (v0.17.0) ----------
     gzip (CompressionStream, iOS 16.4+) puis base64 : 5 à 10 fois plus petit.
     Sans CompressionStream : null (on envoie alors le texte tel quel). */
  canPack() { return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'; },
  async pack(text) {
    if (!this.canPack()) return null;
    const buf = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  },
  async unpack(b64) {
    if (!this.canPack()) throw new Error('Ce téléphone est trop ancien pour lire cette sauvegarde (iOS 16.4 minimum).');
    const bin = atob(b64);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  },

  /* Copie locale des données juste avant une restauration, pour pouvoir revenir en arrière (7 jours). */
  BEFORE_KEY: 'kinetiks_before_restore',
  snapshot() {
    try { K.SafeStorage.setItem(this.BEFORE_KEY, JSON.stringify({ at: new Date().toISOString(), data: K.db.data })); return true; } catch (e) { return false; }
  },
  snapshotInfo() {
    try {
      const s = JSON.parse(K.SafeStorage.getItem(this.BEFORE_KEY) || 'null');
      if (!s || !s.at || Date.now() - Date.parse(s.at) > 7 * 86400000) return null;
      return { at: s.at, n: Object.keys((s.data && s.data.profiles) || {}).length };
    } catch (e) { return null; }
  },
  undoRestore() {
    let s = null;
    try { s = JSON.parse(K.SafeStorage.getItem(this.BEFORE_KEY) || 'null'); } catch (e) {}
    if (!s || !s.data) return false;
    K.db.data = K.db.normalize(s.data);
    K.db.save();
    K.SafeStorage.removeItem(this.BEFORE_KEY);
    return true;
  },

  /* Ajoute les profils du fichier. Un profil déjà présent (même identifiant) est remplacé,
     mais garde sa clé IA. Renvoie le nombre de profils importés. */
  /* Séances venant d'une autre appli (ex. GymDay, via tools/gymday_to_kinetiks.py) :
     AJOUTÉES à l'historique du profil ouvert. Rien n'est remplacé ni supprimé ;
     une séance déjà présente (même identifiant) n'est pas ajoutée deux fois. */
  mergeSessions(parsed) {
    const p = K.profiles.active();
    if (!p) throw new Error('Crée ou ouvre d\'abord ton profil, puis importe le fichier.');
    const list = (Array.isArray(parsed.sessions) ? parsed.sessions : []).slice(0, 2000)
      .map((s) => K.sessions.normalize(s, false)).filter(Boolean);
    const have = new Set(p.sessions.map((s) => s.id));
    const add = list.filter((s) => !have.has(s.id));
    add.forEach((s) => s.items.forEach((it) => { if (K.exById[it.exId]) it.name = K.exById[it.exId].n; })); // nom Kinetiks pour les exercices reliés
    const src = String(parsed.source || 'une autre appli').slice(0, 30);
    if (!add.length) { K.ui.toast(list.length ? 'Ces séances ' + src + ' sont déjà dans ton historique.' : 'Aucune séance trouvée dans ce fichier.', 4000); return 0; }
    const dates = add.map((s) => s.date).sort();
    if (!window.confirm('Ajouter ' + add.length + ' séances ' + src + ' (du ' + K.ui.fmtDate(dates[0]) + ' au ' + K.ui.fmtDate(dates[dates.length - 1]) + ') à l\'historique de « ' + p.name + ' » ?\nTes séances, ton programme et tes réglages ne changent pas.')) return 0;
    p.sessions = p.sessions.concat(add).sort((a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt));
    K.db.save();
    return add.length;
  },

  importText(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error('Ce fichier n\'est pas une sauvegarde lisible.'); }
    if (!parsed || parsed.app !== 'kinetiks') throw new Error('Ce fichier n\'est pas une sauvegarde Kinetiks.');
    const incoming = K.db.normalize(parsed);
    const ids = Object.keys(incoming.profiles);
    if (!ids.length) throw new Error('La sauvegarde ne contient aucun profil.');

    const existing = ids.filter((id) => K.db.data.profiles[id]);
    if (existing.length && !window.confirm(existing.length + ' profil(s) existent déjà et seront remplacés par ceux du fichier. Continuer ?')) {
      return 0;
    }
    if (Object.keys(K.db.data.profiles).length) this.snapshot(); // retour en arrière possible
    ids.forEach((id) => {
      const old = K.db.data.profiles[id];
      const p = incoming.profiles[id];
      if (old && !p.geminiKey) p.geminiKey = old.geminiKey;
      K.db.data.profiles[id] = p;
    });
    K.db.data.activeProfileId = incoming.activeProfileId || ids[0];
    K.db.save();
    return ids.length;
  }
};

/* Appelé par les boutons « Importer une sauvegarde JSON ». */
window.importBackupJSON = (event) => {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = ''; // permet de réimporter le même fichier
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { K.ui.toast('Fichier trop gros (5 Mo maximum).'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      let parsed = null;
      try { parsed = JSON.parse(String(reader.result)); } catch (e) {}
      if (parsed && parsed.app === 'kinetiks-sessions') {
        const added = K.backup.mergeSessions(parsed);
        if (added) { K.ui.toast(added + ' séances ajoutées à ton historique.', 4000); K.app.render(); }
        return;
      }
      const n = K.backup.importText(String(reader.result));
      if (!n) return;
      K.ui.toast(n + ' profil(s) importé(s).');
      window.closeOnboarding(true);
      K.app.render();
    } catch (e) {
      K.ui.toast(e.message, 4000);
    }
  };
  reader.onerror = () => K.ui.toast('Impossible de lire le fichier.');
  reader.readAsText(file);
};
