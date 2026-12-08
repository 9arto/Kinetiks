/* ============================================================================
   Kinetiks — MES EXERCICES (v0.30)
   Une personne crée un exercice qui manque (machine de sa salle…) : nom, muscles,
   matériel, répétitions ou secondes. Rangé dans son profil (p.myEx), donc sauvegardé
   et récupéré comme le reste.
   - id « perso_… », jamais réutilisé ni effacé : « Retirer » le cache seulement des
     listes, l'historique et les séances qui l'utilisent gardent son nom.
   - Le programme automatique ne le choisit jamais tout seul : il apparaît dans
     « Ajouter un exercice », « Remplacer » et la bibliothèque, toujours en premier.
   - K.exById le trouve (voir data/exercises.js), donc séance, records et stats marchent.
   ============================================================================ */
window.K = window.K || {};

K.myEx = {
  MAX: 60,
  KINDS: [['machine', 'Machine'], ['poulie', 'Poulie'], ['barre', 'Barre'], ['halteres', 'Haltères'], ['kettlebell', 'Kettlebell'], ['pdc', 'Poids du corps'], ['elastique', 'Élastique']],
  EQ: { machine: 'M', poulie: 'M', barre: 'H', halteres: 'H', kettlebell: 'H', pdc: 'P', elastique: 'P' },
  // Mouvement déduit du muscle principal : sert à « Remplacer » et au classement dans les listes.
  PATTERN: { pecs: 'h_push', dos: 'h_pull', epaules: 'v_push', trapezes: 'carry', biceps: 'biceps', triceps: 'triceps', avant_bras: 'biceps', quadriceps: 'squat', ischios: 'knee_flexion', fessiers: 'hip_iso', adducteurs: 'hip_iso', mollets: 'calves', abdos: 'core', lombaires: 'hinge' },

  isOwn(id) { return typeof id === 'string' && id.indexOf('perso_') === 0; },

  /* Nettoie ce qui est lu (sauvegarde, autre téléphone) : rien n'est retiré tant que l'id est valable. */
  clean(e) {
    if (!e || !this.isOwn(e.id) || !/^[\w-]{1,40}$/.test(e.id)) return null;
    const mus = (Array.isArray(e.m) ? e.m : []).concat(Array.isArray(e.m2) ? e.m2 : []).filter((m, i, a) => K.MUSCLES[m] && a.indexOf(m) === i).slice(0, 3);
    if (!mus.length) mus.push('pecs');
    const k = this.EQ[e.k] ? e.k : 'machine';
    return {
      id: e.id,
      n: String(e.n || '').replace(/\s+/g, ' ').trim().slice(0, 50) || 'Mon exercice',
      p: this.PATTERN[mus[0]] || 'core',
      eq: this.EQ[k], k, s: 1,
      m: [mus[0]], m2: mus.slice(1),
      u: e.u === 's' ? 's' : undefined,
      cue: String(e.cue || '').trim().slice(0, 200),
      own: true,
      hidden: !!e.hidden,
      at: typeof e.at === 'string' ? e.at.slice(0, 30) : ''
    };
  },
  normalize(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.map((e) => this.clean(e)).filter((e) => e && !seen.has(e.id) && seen.add(e.id));
  },

  all(p) { if (!p) return []; if (!Array.isArray(p.myEx)) p.myEx = []; return p.myEx; },
  list(p) { return this.all(p).filter((e) => !e.hidden); },
  forPattern(p, pattern) { return this.list(p).filter((e) => e.p === pattern); },

  /* Cherché par K.exById : dans tous les profils du téléphone (un historique peut venir d'un autre). */
  find(id) {
    if (!this.isOwn(id) || !K.db || !K.db.data || !K.db.data.profiles) return undefined;
    const ps = K.db.data.profiles;
    for (const k in ps) {
      const hit = (ps[k] && Array.isArray(ps[k].myEx) ? ps[k].myEx : []).find((e) => e && e.id === id);
      if (hit) return hit;
    }
    return undefined;
  },

  newId() { return 'perso_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

  /* Création / modification. Renvoie l'exercice, ou un message d'erreur en texte. */
  save(p, f, id) {
    const n = String(f.n || '').replace(/\s+/g, ' ').trim();
    if (n.length < 2) return 'Donne un nom à l\'exercice.';
    const mus = (f.mus || []).filter((m) => K.MUSCLES[m]);
    if (!mus.length) return 'Choisis au moins un muscle.';
    const list = this.all(p);
    const same = list.find((e) => !e.hidden && e.id !== id && e.n.toLowerCase() === n.toLowerCase());
    if (same) return 'Tu as déjà un exercice qui s\'appelle comme ça.';
    if (id) {
      const i = list.findIndex((e) => e.id === id);
      if (i < 0) return 'Exercice introuvable.';
      list[i] = this.clean(Object.assign({}, list[i], { n, m: mus.slice(0, 1), m2: mus.slice(1), k: f.k, u: f.u, cue: f.cue }));
      return list[i];
    }
    if (list.length >= this.MAX) return 'Tu as atteint ' + this.MAX + ' exercices créés.';
    const e = this.clean({ id: this.newId(), n, m: mus.slice(0, 1), m2: mus.slice(1), k: f.k, u: f.u, cue: f.cue, at: new Date().toISOString() });
    list.push(e);
    return e;
  },
  setHidden(p, id, hidden) {
    const e = this.all(p).find((x) => x.id === id);
    if (e) e.hidden = !!hidden;
    return e || null;
  }
};

/* ---------- Écrans ---------- */
K.myExUi = {
  _f: null,     // formulaire en cours { id, n, mus, k, u, cue }
  _after: null, // que faire de l'exercice créé (l'ajouter à la séance ouverte…)
  _back: null,  // revenir à la fenêtre d'avant
  _del: null,

  esc(s) { return K.ui.esc(s); },

  /* Bouton à mettre en haut des fenêtres « Ajouter un exercice ». */
  button(after, back) {
    this._pending = { after, back };
    return '<button type="button" class="btn-secondary myex-new" onclick="K.myExUi.openNew()">' + K.icon('plus') + 'Créer mon exercice</button>';
  },
  openNew() {
    const pend = this._pending || {};
    this._after = pend.after || null;
    this._back = pend.back || null;
    this.open(null);
  },

  open(id) {
    const p = K.profiles.active();
    const e = id ? K.myEx.all(p).find((x) => x.id === id) : null;
    this._f = e ? { id: e.id, n: e.n, mus: e.m.concat(e.m2), k: e.k, u: e.u === 's' ? 's' : 'reps', cue: e.cue || '' }
      : { id: null, n: '', mus: [], k: 'machine', u: 'reps', cue: '' };
    if (id) { this._after = null; this._back = () => K.myExUi.manage(); }
    this.render(true);
  },

  render(first) {
    const f = this._f, esc = this.esc;
    if (!f) return;
    const chip = (on, label, js, extra) => '<button type="button" class="chip' + (on ? ' active' : '') + '" aria-pressed="' + on + '" onclick="' + js + '">' + label + (extra || '') + '</button>';
    const mus = Object.keys(K.MUSCLES).map((m) => {
      const i = f.mus.indexOf(m);
      return chip(i >= 0, esc(K.MUSCLES[m]), 'K.myExUi.mu(\'' + m + '\')', i === 0 ? '<span class="myex-main">principal</span>' : '');
    }).join('');
    const ok = f.n.trim().length >= 2 && f.mus.length > 0;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + (f.id ? 'Modifier l\'exercice' : 'Créer mon exercice') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="K.myExUi.close()">' + K.icon('x') + '</button></div>'
      + '<label class="label-xs" for="myexN">Nom</label>'
      + '<input id="myexN" type="text" maxlength="50" autocomplete="off" placeholder="Ex. Presse Hammer Strength" value="' + esc(f.n) + '" oninput="K.myExUi.set(\'n\',this.value)">'
      + '<div class="label-xs" style="margin-top:12px;">Muscles travaillés <span class="note" style="margin:0;">· 3 au plus</span></div>'
      + '<div class="chip-row">' + mus + '</div>'
      + '<div class="label-xs">Matériel</div><div class="chip-row">'
      + K.myEx.KINDS.map(([k, l]) => chip(f.k === k, esc(l), 'K.myExUi.pick(\'k\',\'' + k + '\')')).join('') + '</div>'
      + '<div class="label-xs">Se compte en</div><div class="chip-row seg-row">'
      + chip(f.u !== 's', 'Répétitions', 'K.myExUi.pick(\'u\',\'reps\')') + chip(f.u === 's', 'Secondes', 'K.myExUi.pick(\'u\',\'s\')') + '</div>'
      + '<label class="label-xs" for="myexC">Consigne <span class="note" style="margin:0;">· facultatif</span></label>'
      + '<input id="myexC" type="text" maxlength="200" autocomplete="off" placeholder="Ex. Siège au cran 4, dos collé" value="' + esc(f.cue) + '" oninput="K.myExUi.set(\'cue\',this.value)">'
      + '<p class="note">' + (f.id ? 'Ton historique garde ses séries.' : 'Le programme automatique ne le choisit pas tout seul : tu l\'ajoutes où tu veux.') + '</p>'
      + '<button type="button" id="myexSave" class="btn-primary" style="width:100%;"' + (ok ? '' : ' disabled') + ' onclick="K.myExUi.submit()">' + (f.id ? 'Enregistrer' : (this._after ? 'Créer et ajouter' : 'Créer l\'exercice')) + '</button>',
      { keepScroll: !first });
  },
  _okBtn() {
    const f = this._f, b = document.getElementById('myexSave');
    if (b) b.disabled = !(f.n.trim().length >= 2 && f.mus.length > 0);
  },
  set(key, v) { if (!this._f) return; this._f[key] = String(v || ''); this._okBtn(); },
  pick(key, v) { if (!this._f) return; this._f[key] = v; K.ui.haptic(); this.render(); },
  mu(m) {
    const f = this._f;
    if (!f) return;
    const i = f.mus.indexOf(m);
    if (i >= 0) f.mus.splice(i, 1);
    else if (f.mus.length < 3) f.mus.push(m);
    else { K.ui.toast('3 muscles au plus : retire-en un d\'abord.'); return; }
    K.ui.haptic();
    this.render();
  },
  close() {
    const back = this._back;
    this._f = null;
    if (back) back(); else K.ui.closeSheet();
  },
  submit() {
    const p = K.profiles.active(), f = this._f;
    if (!p || !f) return;
    const r = K.myEx.save(p, f, f.id);
    if (typeof r === 'string') { K.ui.toast(r); return; }
    K.db.save();
    const after = this._after, back = this._back, edit = !!f.id;
    this._f = null;
    K.ui.haptic();
    if (after) { after(r.id); return; }
    if (back) back();
    else K.ui.closeSheet();
    K.ui.toast(edit ? 'Exercice modifié.' : r.n + ' créé.');
  },

  /* ---------- Gérer mes exercices (profil) ---------- */
  manage() {
    const p = K.profiles.active(), esc = this.esc;
    const all = K.myEx.all(p), on = all.filter((e) => !e.hidden), off = all.filter((e) => e.hidden);
    const info = (e) => K.exImages.thumb(e.id, 40, false)
      + '<span class="mn-info"><b>' + esc(e.n) + '</b><span class="note" style="margin:0;">' + esc(e.m.concat(e.m2).map((m) => K.MUSCLES[m]).join(', ')) + '</span></span>';
    // Ligne entière = modifier (place pour le nom) ; un seul bouton à droite : retirer (2 appuis).
    const row = (e) => '<div class="myex-row">'
      + (e.hidden
        ? '<span class="myex-main-btn">' + info(e) + '</span><button type="button" class="btn-secondary" onclick="K.myExUi.hide(\'' + e.id + '\',false)">Remettre</button>'
        : '<button type="button" class="myex-main-btn" aria-label="Modifier ' + esc(e.n) + '" onclick="K.myExUi.open(\'' + e.id + '\')">' + info(e) + K.icon('chevron-right') + '</button>'
          + '<button type="button" class="btn-icon' + (this._del === e.id ? ' danger' : '') + '" aria-label="' + (this._del === e.id ? 'Confirmer : retirer ' : 'Retirer ') + esc(e.n) + '" onclick="K.myExUi.hide(\'' + e.id + '\',true)">' + K.icon(this._del === e.id ? 'check' : 'trash-2') + '</button>')
      + '</div>';
    this._after = null;
    this._pending = { after: null, back: () => K.myExUi.manage() };
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes exercices</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="K.myExUi._del=null;closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Une machine de ta salle qui manque ? Crée-la : elle apparaît dans « Ajouter un exercice » et « Remplacer ».</p>'
      + '<button type="button" class="btn-primary myex-new" onclick="K.myExUi.openNew()">' + K.icon('plus') + 'Créer mon exercice</button>'
      + (on.length ? '<div class="card" style="padding:2px 14px;margin-top:12px;">' + on.map(row).join('') + '</div>' : '<p class="note" style="margin-top:12px;">Aucun exercice créé pour l\'instant.</p>')
      + (this._del ? '<p class="note">Touche encore pour retirer. Ton historique le garde.</p>' : '')
      + (off.length ? '<details class="why" style="margin-top:12px;"><summary>Retirés (' + off.length + ')</summary><div class="card" style="padding:2px 14px;margin-top:8px;">' + off.map(row).join('') + '</div></details>' : ''),
      { keepScroll: true });
  },
  hide(id, hidden) {
    const p = K.profiles.active();
    if (hidden && this._del !== id) { this._del = id; K.ui.haptic(); this.manage(); return; }
    this._del = null;
    const e = K.myEx.setHidden(p, id, hidden);
    if (!e) return;
    K.db.save();
    K.ui.haptic();
    this.manage();
    K.ui.toast(hidden ? e.n + ' retiré de tes listes.' : e.n + ' remis.');
  }
};
