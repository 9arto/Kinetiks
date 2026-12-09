/* ============================================================================
   Kinetiks — ÉCRANS DES RETOUCHES (envie de la semaine, « modifier cette séance »)
   Moteur : js/engine/tweaks.js. Rien ici ne modifie le programme de fond :
   tout s'efface seul (après la séance, ou le lundi suivant).
   ============================================================================ */
window.K = window.K || {};

K.tweaksUI = {
  /* ---------- Envie de la semaine (écran Aujourd'hui) ---------- */
  wishCard(p) {
    const esc = K.ui.esc;
    const T = K.tweaks;
    const key = T.activeWish(p);
    if (key) {
      const w = T.wish(key);
      return '<div class="card wish-on"><div class="card-header" style="margin-bottom:4px;"><div class="label-xs" style="margin:0;">Cette semaine</div><span class="tag tag-accent">Jusqu\'à dimanche</span></div>'
        + '<div style="font-weight:700;font-size:16px;">' + K.icon(w.icon, 'ico-accent') + esc(w.label) + '</div>'
        + '<p class="note" style="margin:4px 0 10px;">' + esc(w.why) + ' Ton programme habituel revient tout seul lundi.</p>'
        + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.tweaksUI.openWishes()">Changer d\'envie</button>'
        + '<button type="button" class="btn-ghost" onclick="K.tweaksUI.pickWish(\'\')">Revenir au normal</button></div></div>';
    }
    return '<div class="card"><div class="label-xs">Cette semaine, j\'ai envie de…</div>'
      + '<div class="wish-scroll">' + T.wishesFor(p).map((w) =>
        '<button type="button" class="chip" onclick="K.tweaksUI.pickWish(\'' + w.key + '\')">' + K.icon(w.icon) + esc(w.label) + '</button>').join('') + '</div></div>';
  },

  openWishes() {
    const p = K.profiles.active();
    const esc = K.ui.esc;
    const cur = K.tweaks.activeWish(p);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Envie de la semaine</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Valable jusqu\'à dimanche. Ton programme habituel n\'est pas modifié.</p>'
      + K.tweaks.wishesFor(p).map((w) => '<button type="button" class="wish-row' + (w.key === cur ? ' active' : '') + '" onclick="K.tweaksUI.pickWish(\'' + w.key + '\')">'
        + '<b>' + K.icon(w.icon, 'ico-accent') + esc(w.label) + '</b><span class="note" style="margin:2px 0 0;">' + esc(w.why) + '</span></button>').join('')
      + (cur ? '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.tweaksUI.pickWish(\'\')">Revenir au normal</button>' : ''));
  },

  pickWish(key) {
    const p = K.profiles.active();
    if (p.activeSession) { K.ui.toast('Termine d\'abord la séance en cours.'); return; }
    const nEd = Object.keys(K.tweaks.edits(p)).length;
    if (nEd && !window.confirm('Tes retouches de séance de cette semaine seront effacées. Continuer ?')) return;
    K.tweaks.setWish(p, key || null);
    K.ui.haptic();
    K.ui.closeSheet();
    K.ui.toast(key ? K.tweaks.wish(key).label + ' : séances ajustées pour cette semaine.' : 'Programme habituel rétabli.');
    K.app.render();
  },

  /* ---------- Modifier une séance (cette séance seulement) ---------- */
  /* Profil « vu par l'envie » : en semaine « Pas ma salle », on ne propose que ce matériel. */
  _p() { const p = K.profiles.active(); return K.tweaks.profileFor(p); },

  openEdit(di) {
    const p = K.profiles.active();
    const day = K.tweaks.effective(p).days[di];
    if (!day) return;
    this._d = { di, id: day.id, name: day.name, list: day.exercises.map((e) => Object.assign({}, e)), dirty: false };
    this.renderEdit();
  },

  renderEdit(sub) {
    const d = this._d;
    if (!d) return;
    const esc = K.ui.esc;
    const head = '<div class="card-header"><div><div class="section-title" style="margin:0;">Modifier la séance</div>'
      + '<div class="note" style="margin:2px 0 0;">' + esc(d.name) + ' · cette séance seulement</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>';
    if (sub) { K.ui.openSheet(head + sub); return; }
    const rows = d.list.map((it, i) => {
      const ex = K.exById[it.exId];
      const reps = it.min === it.max ? it.min : it.min + '-' + it.max;
      return '<div class="edit-row">' + (ex ? K.exImages.thumb(it.exId, 64, false) : '')
        + '<div class="edit-main"><div style="font-weight:600;">' + esc(ex ? ex.n : K.sessions.info(it).name) + '</div>'
        + '<div class="note mono" style="margin:0;">' + it.sets + ' × ' + reps + (it.unit === 's' ? ' s' : '') + '</div></div>'
        + '<button type="button" class="btn-icon-close" aria-label="Retirer" onclick="K.tweaksUI.remove(' + i + ')">' + K.icon('x') + '</button>'
        + '<div class="edit-tools">'
        +   '<button type="button" class="btn-secondary" aria-label="Une série de moins" onclick="K.tweaksUI.sets(' + i + ',-1)"' + (it.sets <= 1 ? ' disabled' : '') + '>−</button>'
        +   '<span class="mono">' + it.sets + ' séries</span>'
        +   '<button type="button" class="btn-secondary" aria-label="Une série de plus" onclick="K.tweaksUI.sets(' + i + ',1)"' + (it.sets >= 8 ? ' disabled' : '') + '>+</button>'
        +   (ex ? '<button type="button" class="btn-secondary ed-swap" onclick="K.tweaksUI.swapPick(' + i + ')">' + K.icon('repeat') + 'Changer</button>' : '')
        + '</div></div>';
    }).join('');
    const p = K.profiles.active();
    const was = K.tweaks.edits(p)[d.id];
    K.ui.openSheet(head
      + '<div class="card" style="padding:6px 12px;">' + rows + '</div>'
      + '<button type="button" class="btn-secondary" style="width:100%;margin-bottom:10px;" onclick="K.tweaksUI.addPick()">' + K.icon('plus') + 'Ajouter un exercice</button>'
      + '<button type="button" class="btn-primary btn-big" onclick="K.tweaksUI.save()"' + (d.dirty ? '' : ' disabled') + '>Valider pour cette séance</button>'
      + (was ? '<button type="button" class="btn-ghost" style="width:100%;margin-top:6px;" onclick="K.tweaksUI.reset()">Annuler mes modifications (séance prévue)</button>' : '')
      + '<p class="note">Ton programme habituel ne change pas : la prochaine fois, la séance redevient normale. Pour un changement durable : onglet Entraînement.</p>');
  },

  sets(i, delta) {
    const it = this._d.list[i];
    it.sets = Math.min(8, Math.max(1, it.sets + delta));
    this._d.dirty = true;
    this.renderEdit();
  },
  remove(i) {
    if (this._d.list.length <= 1) { K.ui.toast('Garde au moins un exercice.'); return; }
    this._d.list.splice(i, 1);
    this._d.dirty = true;
    this.renderEdit();
  },
  swapPick(i) {
    const esc = K.ui.esc;
    const d = this._d;
    const alts = K.program.alternatives(this._p(), { exercises: d.list }, i, true).slice(0, 12);
    const rows = alts.map((e) => '<div class="list-row">' + K.exImages.thumb(e.id, 44, false)
      + '<div style="min-width:0;flex:1;"><div style="font-weight:600;">' + esc(e.n) + '</div><div class="note" style="margin:0;">' + e.m.map((m) => esc(K.MUSCLES[m])).join(', ') + '</div></div>'
      + '<button type="button" class="btn-secondary" onclick="K.tweaksUI.swap(' + i + ',\'' + e.id + '\')">Choisir</button></div>').join('');
    this.renderEdit('<div class="label-xs">Remplacer ' + esc(K.exById[d.list[i].exId].n) + ' par…</div>'
      + '<div class="card" style="padding:4px 12px;">' + (rows || '<p class="note">Aucune autre option avec ton matériel.</p>') + '</div>'
      + '<button type="button" class="btn-ghost" style="width:100%;" onclick="K.tweaksUI.renderEdit()">' + K.icon('chevron-left') + 'Retour</button>');
  },
  swap(i, exId) {
    const ex = K.exById[exId];
    if (!ex) return;
    const it = this._d.list[i];
    this._d.list[i] = Object.assign({ exId, role: it.role }, K.program.scheme(this._p(), it.role, ex), { sets: it.sets });
    (this._d.swaps = this._d.swaps || []).push([it.exId, exId]);
    this._d.dirty = true;
    this.renderEdit();
  },
  addPick() {
    const esc = K.ui.esc;
    const p = this._p();
    const inDay = new Set(this._d.list.map((e) => e.exId));
    const groups = Object.keys(K.PATTERNS).map((pat) => {
      const list = K.program.candidates(pat, p, 'A', true).filter((e) => !inDay.has(e.id));
      if (!list.length) return '';
      return '<div class="label-xs" style="margin-top:12px;">' + esc(K.PATTERNS[pat]) + '</div><div class="chip-scroll" style="flex-wrap:wrap;">'
        + list.map((e) => '<button type="button" class="chip-btn" onclick="K.tweaksUI.add(\'' + e.id + '\')">' + esc(e.n) + '</button>').join('') + '</div>';
    }).join('');
    this.renderEdit('<p class="note" style="margin-top:0;">Ajouté en fin de séance.</p>' + (K.myExUi ? K.myExUi.button((id) => K.tweaksUI.add(id), () => K.tweaksUI.addPick()) : '') + groups
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:10px;" onclick="K.tweaksUI.renderEdit()">' + K.icon('chevron-left') + 'Retour</button>');
  },
  add(exId) {
    const ex = K.exById[exId];
    if (!ex || this._d.list.length >= 14) return;
    this._d.list.push(Object.assign({ exId, role: 'A' }, K.program.scheme(this._p(), 'A', ex)));
    this._d.dirty = true;
    this.renderEdit();
  },
  save() {
    const p = K.profiles.active();
    if (!K.tweaks.setEdit(p, this._d.id, this._d.list, 'once', 'user')) { K.ui.toast('Séance vide : rien n\'a été changé.'); return; }
    if (K.learn) (this._d.swaps || []).forEach(([a, b]) => { if (this._d.list.some((x) => x.exId === b)) K.learn.noteSwap(p, a, b); });
    this._d = null;
    K.ui.closeSheet();
    K.ui.haptic();
    K.ui.toast('Séance modifiée pour cette fois.');
    K.app.render();
  },
  reset(id) {
    const p = K.profiles.active();
    K.tweaks.clearEdit(p, id || this._d.id);
    this._d = null;
    K.ui.closeSheet();
    K.ui.toast('Séance prévue rétablie.');
    K.app.render();
  },

  /* Bandeau de l'onglet Programme quand la semaine en cours diffère du plan de fond. */
  programmeBanner(p) {
    const key = K.tweaks.activeWish(p);
    const n = Object.keys(K.tweaks.edits(p)).length;
    if (!key && !n) return '';
    return '<div class="rationale-box"><strong>' + K.icon('info', 'ico-accent') + 'Cette semaine est ajustée</strong> : '
      + [key ? K.ui.esc(K.tweaks.wish(key).label) : '', n ? n + ' séance(s) modifiée(s)' : ''].filter(Boolean).join(', ')
      + '. Ci-dessous : ton programme habituel, qui revient ensuite. Les séances de la semaine sont dans Aujourd\'hui.'
      + '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn-secondary" onclick="switchTab(\'today\')">Voir ma semaine</button>'
      + (key ? '<button type="button" class="btn-ghost" onclick="K.tweaksUI.pickWish(\'\')">Revenir au normal</button>' : '') + '</div></div>';
  }
};
