/* ============================================================================
   Kinetiks — « COMPLÈTE TON PROFIL » (v0.18.5)
   Petit guide sur l'écran Aujourd'hui, une étape à la fois, jamais bloquant :
   préférences, nutrition, matériel, mensurations, objectif, sauvegarde en
   ligne, appli Santé. Une étape est faite quand l'info existe, ou dès qu'on
   l'a ouverte (on ne la repropose pas), ou si on la passe. × = masqué 7 jours.
   Vaut aussi pour les profils déjà créés à qui il manque des infos.
   Données : p.setup = { done: { clé: 1 }, hideUntil: 'AAAA-MM-JJ' | null }
   ============================================================================ */
window.K = window.K || {};

K.setup = {
  HIDE_DAYS: 7,
  STEPS: [
    { key: 'prefs', ico: 'calendar', t: 'Tes jours et ton temps par séance', why: 'Les séances tombent les jours où tu peux venir, et tiennent dans ton temps.',
      ok: (p) => !!K.program.prefs(p).done, go: () => K.prefs.open() },
    { key: 'nutri', hide: (p) => !K.shown(p, 'nutrition'), ico: 'utensils', t: 'Ton objectif nutrition', why: 'Calories et protéines adaptées : perdre, maintenir ou prendre.',
      ok: (p) => !!K.nutrition.settings(p).set, go: () => K.food.openGoals() },
    { key: 'diet', hide: (p) => !K.shown(p, 'nutrition') || !K.setup.data(p).askDiet, ico: 'utensils', t: 'Tes habitudes alimentaires', why: 'Régime, aliments évités, repas par jour : des idées de repas qui te ressemblent.',
      ok: () => false, go: () => K.food.openGoals() },
    { key: 'gear', ico: 'dumbbell', t: 'Ton matériel et tes records', why: 'Des exercices faisables là où tu t\'entraînes et des charges de départ justes.',
      ok: (p) => { const r = K.program.prefs(p); return !!(r.gear || (r.records && Object.keys(r.records).length)); }, go: () => K.persoUi.open() },
    { key: 'body', ico: 'scale', t: 'Tes mensurations', why: 'Tour de taille, bras, cuisses : plus parlant que le poids seul.',
      ok: (p) => (p.measures || []).length > 0, go: () => K.body.openForm() },
    { key: 'goal', ico: 'target', t: 'Un objectif chiffré', why: 'Un poids ou une charge à viser, avec une date estimée.',
      ok: (p) => (p.goals || []).length > 0, go: (p) => K.goalsUi.openNew(p.sessions && p.sessions.length ? 'lift' : 'weight') },
    { key: 'cloud', ico: 'save', t: 'La sauvegarde en ligne', why: 'Tes données gardées même si tu changes de téléphone (compte du Club).',
      ok: (p) => !!(K.club && K.club.linked(p)), go: () => switchTab('club') },
    { key: 'health', ico: 'heart-pulse', t: 'L\'appli Santé de l\'iPhone', why: 'Pas, sommeil et fréquence cardiaque pour adapter les séances.',
      ok: (p) => !!(p.health && p.health.importedAt), go: () => K.health.openImport() }
  ],

  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const keys = this.STEPS.map((s) => s.key);
    const done = {};
    if (r.done && typeof r.done === 'object') keys.forEach((k) => { if (r.done[k]) done[k] = 1; });
    const out = { done, hideUntil: /^\d{4}-\d{2}-\d{2}$/.test(r.hideUntil || '') ? r.hideUntil : null };
    if (r.askDiet) out.askDiet = 1; // v0.30.3 : profils créés sans la question du régime à l'accueil
    return out;
  },
  data(p) { if (!p.setup || typeof p.setup !== 'object') p.setup = this.normalize(null); if (!p.setup.done) p.setup.done = {}; return p.setup; },
  isDone(p, s) { if (s.hide && s.hide(p)) return true; try { return !!this.data(p).done[s.key] || !!s.ok(p); } catch (e) { return !!this.data(p).done[s.key]; } },
  /* Étapes restantes (dans l'ordre) et nombre faites. */
  state(p) {
    const steps = this.STEPS.filter((s) => !(s.hide && s.hide(p))); // v0.26 : étapes d'un onglet masqué non comptées
    const left = steps.filter((s) => !this.isDone(p, s));
    return { left, done: steps.length - left.length, total: steps.length };
  },
  visible(p, today) {
    if (!p || p.isDemo) return false;
    const d = this.data(p);
    if (d.hideUntil && d.hideUntil > (today || K.ui.today())) return false;
    return this.state(p).left.length > 0;
  },

  card(p) {
    if (!this.visible(p)) return '';
    const st = this.state(p), s = st.left[0], esc = K.ui.esc;
    return '<div class="card setup-card"><div class="card-header" style="margin-bottom:6px;"><div><div class="label-xs" style="margin:0;">Complète ton profil</div>'
      + '<div class="note" style="margin:2px 0 0;">' + st.done + ' sur ' + st.total + ' · une étape à la fois</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Masquer pour 7 jours" onclick="K.setup.later()">' + K.icon('x') + '</button></div>'
      + '<div class="setup-bar" role="img" aria-label="' + st.done + ' étapes sur ' + st.total + '"><i style="width:' + Math.round(st.done / st.total * 100) + '%"></i></div>'
      + '<button type="button" class="setup-step" onclick="K.setup.go(\'' + s.key + '\')"><span class="setup-ico">' + K.icon(s.ico) + '</span>'
      + '<span class="setup-txt"><b>' + esc(s.t) + '</b><span class="note" style="margin:0;">' + esc(s.why) + '</span></span>' + K.icon('chevron-right') + '</button>'
      + '<button type="button" class="btn-link setup-skip" onclick="K.setup.skip(\'' + s.key + '\')">Passer cette étape</button></div>';
  },
  _mark(key) { const p = K.profiles.active(); this.data(p).done[key] = 1; K.db.save(); return p; },
  go(key) {
    const s = this.STEPS.find((x) => x.key === key);
    if (!s) return;
    const p = this._mark(key);
    K.app.render();
    s.go(p);
  },
  skip(key) { this._mark(key); K.app.render(); },
  later() {
    const p = K.profiles.active();
    this.data(p).hideUntil = K.nutrition.addDays(K.ui.today(), this.HIDE_DAYS);
    K.db.save();
    K.app.render();
    K.ui.toast('Masqué pour 7 jours. Tout se règle aussi dans ton profil.', 3500);
  }
};
