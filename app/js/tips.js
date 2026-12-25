/* ============================================================================
   Kinetiks — ASTUCES AU PREMIER USAGE (v0.30.3)
   Une carte en tête d'écran la première fois qu'on l'ouvre, puis plus jamais.
   v0.37 : dans la page (elle ne recouvre plus rien) ; en séance, bulle flottante.
   Rien ne bloque : on peut continuer sans la fermer.
   « Revoir les astuces » dans le profil les remet à zéro.
   Données : p.tips = { seen: { clé: 1 }, off: true|undefined }
   ============================================================================ */
window.K = window.K || {};

K.tips = {
  LIST: {
    today: ['sun', 'Ce que tu as à faire aujourd\'hui : séance ou repos, ta semaine, tes chiffres. Sur la carte de séance, « Ajuster » adapte le temps et la forme.'],
    programme: ['dumbbell', 'Ta semaine d\'entraînement. Touche le nom d\'un exercice pour voir le mouvement, et « Mes séances » pour créer les tiennes.'],
    nutrition: ['utensils', 'Note tes repas ici. L\'objectif du jour tient compte de tes séances et de ton cardio.'],
    scanstats: ['chart-line', 'Trois vues : Force, Corps et Cardio. Pèse-toi 1 à 2 fois par semaine, à jeun : c\'est la tendance qui compte.'],
    club: ['users', 'Le fil de tes amis, le classement du mois et les séances ensemble. Ton poids n\'est jamais partagé.'],
    profil: ['user', 'Tout se règle ici : jours, temps, matériel, douleurs, onglets affichés et thème.'],
    live: ['play', 'Règle la charge et les répétitions, puis touche « Série faite » : le repos démarre seul. Le bouton … en haut à droite ajoute ou remplace un exercice.']
  },

  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const seen = {};
    if (r.seen && typeof r.seen === 'object') Object.keys(this.LIST).forEach((k) => { if (r.seen[k]) seen[k] = 1; });
    return r.off ? { seen, off: true } : { seen };
  },
  data(p) { if (!p.tips || typeof p.tips !== 'object' || !p.tips.seen) p.tips = this.normalize(p.tips); return p.tips; },

  /* Écran en cours → clé d'astuce (null si aucune). */
  keyFor(p) {
    const t = K.state.tab;
    if (t === 'seance') return p.activeSession && document.body.classList.contains('live-focus') ? 'live' : null;
    if ((t === 'nutrition' || t === 'club') && !K.shown(p, t)) return null;
    return this.LIST[t] ? t : null;
  },

  /* Appelé après chaque affichage d'écran. */
  check(p) {
    clearTimeout(this._t);
    if (!p || typeof document === 'undefined') return;
    const key = this.keyFor(p);
    const cur = document.getElementById('tipBubble');
    const id = p.id + '|' + key;
    if (this._cur && this._cur !== id) this._cur = null;
    if (cur && cur.dataset.k !== key) cur.remove();
    if (!key) return;
    if (key === 'live') { this._t = setTimeout(() => this.show(p, key), 700); return; }
    // L'écran vient d'être redessiné : la carte en cours est remise à sa place.
    if (this._cur === id) { if (!cur) this.build(key); } else this.show(p, key);
  },

  blocked() {
    const q = (s) => document.querySelector(s);
    return !!(q('#sheetBackdrop.open') || q('#onboarding.open') || (q('#restOverlay') && !q('#restOverlay').hidden) || q('#tipBubble'));
  },

  show(p, key) {
    if (K.profiles.active() !== p || this.keyFor(p) !== key) return;
    const d = this.data(p);
    if (d.off || d.seen[key]) return;
    if (this.blocked()) { this._t = setTimeout(() => this.show(p, key), 1500); return; }
    this._cur = p.id + '|' + key;
    d.seen[key] = 1; // vue une fois = vue : on ne la repropose pas
    K.db.save();
    this.build(key);
  },

  build(key) {
    const [ico, txt] = this.LIST[key];
    const el = document.createElement('div');
    el.id = 'tipBubble';
    el.className = 'tip-bubble' + (key === 'live' ? ' top' : ' inline');
    el.dataset.k = key;
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="tip-ico">' + K.icon(ico) + '</span>'
      + '<div class="tip-body"><p>' + K.ui.esc(txt).replace(/ ([:;?!»])/g, '\u00a0$1') + '</p>'
      + '<div class="tip-actions"><button type="button" class="btn-link" onclick="K.tips.stop()">Ne plus afficher</button>'
      + '<button type="button" class="btn-primary tip-ok" onclick="K.tips.hide()">OK</button></div></div>';
    if (key !== 'live') { document.getElementById('app').prepend(el); return; }
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
  },

  hide() { this._cur = null; const el = document.getElementById('tipBubble'); if (el) el.remove(); },
  stop() {
    const p = K.profiles.active();
    if (p) { this.data(p).off = true; K.db.save(); }
    this.hide();
    K.ui.toast('Astuces masquées. Tu peux les revoir depuis ton profil.', 3000);
  },
  reset() {
    const p = K.profiles.active();
    if (!p) return;
    p.tips = { seen: { profil: 1 } };
    K.db.save();
    K.ui.toast('Les astuces reviendront à l\'ouverture de chaque écran.', 3000);
  }
};
