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

  /* Ajoute les profils du fichier. Un profil déjà présent (même identifiant) est remplacé,
     mais garde sa clé IA. Renvoie le nombre de profils importés. */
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
