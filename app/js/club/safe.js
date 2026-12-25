/* ============================================================================
   Kinetiks — FILTRE DES DONNÉES DU CLUB (v0.37)
   Tout ce qui vient du serveur a été écrit par quelqu'un d'autre : on le remet
   en forme AVANT de l'afficher. Un identifiant sert dans les boutons
   (onclick="…('ID')") : K.ui.esc() ne suffit pas à cet endroit (le navigateur
   décode &#39; avant de lire le code), donc un identifiant étrange est écarté.
   ============================================================================ */
window.K = window.K || {};

(() => {
const ID = /^[\w-]{1,128}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
/* Objet de nombres (stats, défis), avec au plus un niveau en dessous (mois). */
const nums = (o, deep) => {
  const out = {};
  if (isObj(o)) Object.keys(o).slice(0, 60).forEach((k) => {
    if (!ID.test(k) || k === '__proto__') return;
    const v = o[k];
    if (typeof v === 'number' && isFinite(v)) out[k] = v;
    else if (typeof v === 'string' && /^[\d-]{1,10}$/.test(v)) out[k] = v; // ex. mois « 2026-12 »
    else if (deep && isObj(v)) out[k] = nums(v, false);
  });
  return out;
};

K.clubSafe = {
  id(v) { return typeof v === 'string' && ID.test(v); },

  members(list) {
    return (Array.isArray(list) ? list : []).filter((m) => isObj(m) && this.id(m.uid)).map((m) => Object.assign({}, m, {
      pseudo: text(m.pseudo, 40), liveDay: text(m.liveDay, 80),
      live: typeof m.live === 'number' && isFinite(m.live) ? m.live : null,
      stats: isObj(m.stats) ? nums(m.stats, true) : null,
      challenges: nums(m.challenges, false),
      plan: isObj(m.plan) && Array.isArray(m.plan.slots)
        ? { week: text(m.plan.week, 10), slots: m.plan.slots.filter((s) => typeof s === 'string' && /^[0-6]-[0-2]$/.test(s)).slice(0, 21) } : null
    }));
  },

  posts(list) {
    return (Array.isArray(list) ? list : []).filter((f) => isObj(f) && this.id(f.id) && this.id(f.uid)).map((f) => {
      const reactions = {};
      if (isObj(f.reactions)) Object.keys(f.reactions).forEach((u) => {
        const v = f.reactions[u];
        if (this.id(u) && u !== '__proto__' && typeof v === 'string' && v.length <= 16) reactions[u] = v;
      });
      return Object.assign({}, f, {
        pseudo: text(f.pseudo, 40), type: text(f.type, 20), text: text(f.text, 400),
        data: isObj(f.data) ? f.data : {}, reactions,
        at: typeof f.at === 'number' && isFinite(f.at) ? f.at : Date.now()
      });
    });
  },

  challenges(list) {
    return (Array.isArray(list) ? list : []).filter((c) => isObj(c) && this.id(c.id)).map((c) => K.challenges.normalize(c)).filter(Boolean);
  }
};
})();
