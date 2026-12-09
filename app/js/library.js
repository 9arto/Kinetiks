/* ============================================================================
   Kinetiks — BIBLIOTHÈQUE D'EXERCICES (base locale de 90 exercices)
   Recherche par nom, filtre par muscle, fiche avec consigne et record perso.
   ============================================================================ */
window.K = window.K || {};

K.library = {
  q: '',
  muscle: '',
  EQ: { H: 'Haltères / barre / banc', M: 'Machine ou poulie', P: 'Poids du corps / élastique' },
  KIND: { barre: 'Barre', halteres: 'Haltères', machine: 'Machine', poulie: 'Poulie', pdc: 'Poids du corps', elastique: 'Élastique', kettlebell: 'Kettlebell' },
  LEVEL: ['', 'Facile', 'Technique moyenne', 'Technique exigeante', 'Très technique'],

  norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); },

  list() {
    const q = this.norm(this.q.trim());
    return (K.myEx ? K.myEx.list(K.profiles.active()) : []).concat(K.EXERCISES).filter((ex) => (!this.muscle || ex.m.includes(this.muscle) || ex.m2.includes(this.muscle))
      && (!q || this.norm(ex.n + ' ' + (K.PATTERNS[ex.p] || '')).includes(q)))
      .sort((a, b) => (this.muscle ? (b.m.includes(this.muscle) - a.m.includes(this.muscle)) : 0) || a.n.localeCompare(b.n, 'fr'));
  },

  open() {
    const esc = K.ui.esc;
    const chips = [''].concat(Object.keys(K.MUSCLES)).map((m) =>
      '<button type="button" class="day-pill' + (m === this.muscle ? ' active' : '') + '" style="flex:0 0 auto;padding:6px 12px;" onclick="K.library.setMuscle(\'' + m + '\')">'
      + esc(m ? K.MUSCLES[m] : 'Tous') + '</button>').join('');
    K.ui.openSheet(''
      + '<div class="card-header"><div class="section-title" style="margin:0;">Exercices</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<input id="libQ" type="search" autocomplete="off" placeholder="Rechercher (ex. squat, curl…)" value="' + esc(this.q) + '" oninput="K.library.search(this.value)">'
      + '<div class="coach-quick-row" style="margin-top:10px;">' + chips + '</div>'
      + '<div id="libList"></div>');
    this.fill();
  },

  fill() {
    const esc = K.ui.esc;
    const items = this.list();
    const el = document.getElementById('libList');
    if (!el) return;
    el.innerHTML = '<p class="note" style="margin:0 0 6px;">' + items.length + ' exercice(s)</p>'
      + items.map((ex) => '<button type="button" class="list-row hist-row" onclick="K.library.detail(\'' + ex.id + '\')">'
        + K.exImages.thumb(ex.id, 48, false) + '<span style="min-width:0;flex:1;"><b>' + esc(ex.n) + '</b><br><span class="note" style="margin:0;">' + esc(ex.m.map((m) => K.MUSCLES[m]).join(', ')) + '</span></span>'
        + '<span class="tag" style="flex-shrink:0;">' + esc(this.KIND[ex.k] || '') + '</span></button>').join('');
  },

  search(v) { this.q = String(v).slice(0, 40); this.fill(); },
  setMuscle(m) { this.muscle = m; this.open(); },

  detail(id) {
    const ex = K.exById[id];
    if (!ex) return;
    const esc = K.ui.esc;
    const p = K.profiles.active();
    const rec = p ? K.sessions.records(p)[id] : null;
    const inProg = p && p.program ? p.program.days.filter((d) => d.exercises.some((it) => it.exId === id)).map((d) => K.program.WEEKDAYS[d.weekday]) : [];
    K.ui.openSheet(''
      + '<div class="card-header"><button type="button" class="btn-ghost" onclick="K.library.open()">' + K.icon('chevron-left') + 'Liste</button>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="section-title">' + esc(ex.n) + '</div>'
      + (K.exImages.has(id) ? '<div style="margin-bottom:12px;">' + K.exImages.html(id)
        + (K.exImages.drawing(id) && K.exImages.hasPhoto(id) ? '<details class="why" style="margin-top:8px;"><summary>Voir en photos</summary>' + K.exImages.photos(id) + '</details>' : '') + '</div>' : '')
      + K.bodymap.forExercise(ex, 260)
      + '<div class="tag-row" style="margin-bottom:12px;">'
      +   ex.m.map((m) => '<span class="tag tag-accent">' + esc(K.MUSCLES[m]) + '</span>').join('')
      +   ex.m2.map((m) => '<span class="tag">' + esc(K.MUSCLES[m]) + '</span>').join('')
      + '</div>'
      + '<div class="pro-cue-box"><div class="label-xs" style="color:var(--accent-ink);">Technique</div><div style="font-size:14px;">' + esc(ex.cue || '—') + '</div></div>'
      + '<div class="card" style="padding:4px 14px;">'
      +   '<div class="list-row"><span class="note" style="margin:0;">Mouvement</span><span>' + esc(K.PATTERNS[ex.p] || ex.p) + '</span></div>'
      +   '<div class="list-row"><span class="note" style="margin:0;">Matériel</span><span>' + esc(this.KIND[ex.k] || '') + '</span></div>'
      +   '<div class="list-row"><span class="note" style="margin:0;">Difficulté</span><span>' + esc(this.LEVEL[ex.s] || '') + '</span></div>'
      +   '<div class="list-row"><span class="note" style="margin:0;">Dans ton programme</span><span>' + esc(inProg.length ? inProg.join(', ') : 'non') + '</span></div>'
      +   (rec ? '<div class="list-row"><span class="note" style="margin:0;">Ton record</span><span class="mono"><b>' + K.ui.fmtNum(rec.kg) + ' × ' + rec.reps + '</b> (≈ ' + K.ui.fmtNum(rec.e1rm) + ' kg)</span></div>' : '')
      + '</div>'
      + '<p class="note">Légende : muscles en orange = travaillés en priorité, en gris = en soutien. Pour remplacer un exercice de ton programme, utilise « Changer » sur sa carte.</p>');
  }
};
