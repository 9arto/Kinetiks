/* ============================================================================
   Kinetiks — STOCKAGE LOCAL
   Tout est enregistré dans le téléphone (localStorage).
   Si le navigateur l'interdit (navigation privée), on garde en mémoire
   le temps de la visite et on prévient l'utilisateur.
   ============================================================================ */
window.K = window.K || {};

K.SafeStorage = (() => {
  const mem = {};
  let ok = false;
  try {
    window.localStorage.setItem('__k_test__', '1');
    window.localStorage.removeItem('__k_test__');
    ok = true;
  } catch (e) { ok = false; }
  return {
    persistent: ok,
    getItem(k) {
      if (ok) { try { return window.localStorage.getItem(k); } catch (e) {} }
      return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
    },
    /* Renvoie true si l'écriture a réussi (false = mémoire pleine ou interdite). */
    setItem(k, v) {
      mem[k] = String(v);
      if (!ok) return false;
      try { window.localStorage.setItem(k, String(v)); return true; } catch (e) { return false; }
    },
    removeItem(k) {
      delete mem[k];
      if (ok) { try { window.localStorage.removeItem(k); } catch (e) {} }
    }
  };
})();

K.STORAGE_KEY = 'kinetiks_data';
K.SCHEMA_VERSION = 1; // à augmenter si la forme des données change (et ajouter une migration)

K.db = {
  data: null,

  emptyData() {
    return { app: 'kinetiks', schemaVersion: K.SCHEMA_VERSION, activeProfileId: null, profiles: {} };
  },

  load() {
    const raw = K.SafeStorage.getItem(K.STORAGE_KEY);
    let parsed = null;
    if (raw) {
      try { parsed = JSON.parse(raw); }
      catch (e) {
        // Données illisibles : on les met de côté au lieu de les écraser.
        K.SafeStorage.setItem(K.STORAGE_KEY + '_illisible_' + Date.now(), raw);
      }
    }
    this._migrated = false;
    this.data = this.normalize(parsed);
    if (raw && this._migrated) this.save();
    // v0.18.1 : clé du coach IA retirée → l'effacer aussi de la mémoire du téléphone (une seule fois).
    if (raw && K.FEATURES && !K.FEATURES.coachIA && /"geminiKey":"[^"]/.test(raw)) this.save();
    return this.data;
  },

  save() {
    const text = JSON.stringify(this.data);
    let ok = K.SafeStorage.setItem(K.STORAGE_KEY, text);
    if (!ok && K.SafeStorage.persistent) {
      // Mémoire pleine : on libère d'abord la copie d'avant restauration si elle est périmée (> 7 jours), puis on réessaie.
      if (K.backup && K.backup.dropExpired && K.backup.dropExpired()) ok = K.SafeStorage.setItem(K.STORAGE_KEY, text);
    }
    // v0.37 : une écriture ratée se voit toujours (bandeau), quel que soit l'écran.
    this.full = !ok && K.SafeStorage.persistent;
    if (K.storageAlert) K.storageAlert.set(this.full);
    return ok;
  },

  /* Remet n'importe quel objet en forme (données anciennes ou importées). */
  normalize(obj) {
    const out = this.emptyData();
    if (!obj || typeof obj !== 'object' || !obj.profiles || typeof obj.profiles !== 'object') return out;
    Object.keys(obj.profiles).forEach((id) => {
      const p = K.profiles.normalize(obj.profiles[id]);
      if (p) out.profiles[p.id] = p;
      // v0.20 : nouveau calcul des calories (une fois, sans rien perdre).
      if (p && K.nutrition && K.nutrition.migrate && K.nutrition.migrate(p)) this._migrated = true;
    });
    out.activeProfileId = out.profiles[obj.activeProfileId] ? obj.activeProfileId : (Object.keys(out.profiles)[0] || null);
    // Dates des dernières sauvegardes (pour le rappel d'export).
    ['lastExportAt', 'lastCloudBackupAt', 'exportReminderAt'].forEach((k) => {
      if (typeof obj[k] === 'string' && !isNaN(Date.parse(obj[k]))) out[k] = obj[k];
    });
    return out;
  }
};
