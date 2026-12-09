/* ============================================================================
   Kinetiks — PHOTOS DES MOUVEMENTS
   Source : free-exercise-db (github.com/yuhonas/free-exercise-db), licence
   « The Unlicense » (domaine public). 2 photos par exercice (départ / arrivée),
   réduites à 420 px, rangées dans img/ex/<id>_0.jpg et <id>_1.jpg.
   Les deux photos alternent pour montrer le mouvement.
   Fichier lu aussi par sw.js (d'où « self ») pour garder les photos hors-ligne.
   Ajouter un exercice : déposer les 2 photos dans img/ex/ puis ajouter son id ici.
   Les dessins animés (prioritaires sur les photos) sont dans exercise_drawings.js.
   ============================================================================ */
self.K_EX_IMG = [
  'ab_wheel', 'barre_front', 'bulgare_h', 'bulgare_pdc', 'chest_press', 'chin_up',
  'crunch_poulie', 'curl_barre', 'curl_glisse', 'curl_h', 'curl_incline', 'curl_marteau',
  'curl_poulie', 'dc_barre', 'dc_halteres', 'dc_incline_barre', 'dc_incline_h', 'dead_bug', 'dips',
  'dips_banc', 'dm_barre', 'dm_halteres', 'ecarte_h', 'ecarte_poulie', 'elev_lat_elastique',
  'elev_lat_h', 'elev_lat_poulie', 'ext_nuque_h', 'ext_poulie', 'extension_lombaire', 'face_pull',
  'farmer', 'fentes_marchees', 'fentes_pdc', 'front_squat', 'gainage_lateral', 'goblet_squat',
  'hack_squat', 'hip_thrust', 'hspu', 'lancer_medball', 'leg_curl_allonge', 'leg_curl_assis',
  'leg_ext', 'mollets_haltere', 'mollets_machine', 'mollets_presse', 'nordic', 'oiseau_h', 'pallof',
  'pec_deck', 'pistol_assiste', 'planche', 'pompes', 'pompes_declinees', 'pompes_serrees',
  'pont_fessier', 'presse', 'releve_jambes', 'rowing_barre', 'rowing_haltere',
  'rowing_inverse', 'rowing_machine', 'sdt', 'sdt_roumain', 'sdt_roumain_h', 'shoulder_press',
  'squat_barre', 'squat_pdc', 'squat_saute', 'step_up', 'swing', 'tirage_bras_tendus',
  'tirage_horiz', 'tirage_vertical', 'tractions', 'tractions_neg',
  // v0.30 : machines et poulies (free-exercise-db, domaine public)
  'rotation_externe_poulie'
];

if (typeof window !== 'undefined') {
  window.K = window.K || {};
  K.exImages = {
    _set: new Set(self.K_EX_IMG),
    /* Photo réelle disponible (free-exercise-db). */
    hasPhoto(id) { return this._set.has(id); },
    /* Dessin animé disponible (Workout Guide). */
    drawing(id) { return (K.DRAWINGS && K.DRAWINGS[id]) || null; },
    /* Quelque chose à montrer pour le mouvement (dessin ou photo). */
    has(id) { return !!this.drawing(id) || this._set.has(id); },
    src(id, n) { return 'img/ex/' + id + '_' + n + '.jpg'; },
    wg(slug, n) { return 'img/wg/' + slug + '-' + n + '.svg'; },
    /* Style du masque en ligne (l'adresse est lue depuis la page, pas depuis la feuille de style). */
    mask(slug, n) { const u = 'url(\'' + this.wg(slug, n) + '\')'; return '-webkit-mask-image:' + u + ';mask-image:' + u; },
    CREDIT: 'Dessins : Workout Guide (Bryl Lim, d\'après Everkinetic), licence CC BY-SA 4.0.',
    /* Les 2 photos superposées ; la 2e apparaît et disparaît (animation CSS). */
    photos(id) {
      if (!this._set.has(id)) return '';
      return '<div class="ex-anim" role="img" aria-label="Photos du mouvement">'
        + '<img src="' + this.src(id, 0) + '" alt="" loading="lazy">'
        + '<img class="ex-anim-b" src="' + this.src(id, 1) + '" alt="" loading="lazy">'
        + '</div><p class="note" style="margin:4px 0 0;">Photos : free-exercise-db (domaine public). Le matériel peut différer légèrement.</p>';
    },
    /* Démonstration : début et fin du mouvement en alternance (la pose du milieu, au trait différent, n'est pas utilisée), sinon les photos. */
    html(id) {
      const slug = this.drawing(id);
      if (!slug) return this.photos(id);
      return '<div class="wg wg-big" role="img" aria-label="Démonstration du mouvement">'
        + [1, 3].map((n) => '<i class="wg-a' + n + '" style="' + this.mask(slug, n) + '"></i>').join('')
        + '</div><p class="note" style="margin:4px 0 0;">' + this.CREDIT + '</p>';
    },
    /* Miniature (dessin, sinon schéma des muscles). tap = false : simple image (dans une liste à choix). */
    thumb(id, size, tap, badge) {
      const ex = K.exById[id];
      if (!ex) return '';
      const slug = this.drawing(id);
      const inner = slug ? '<i style="' + this.mask(slug, 1) + '"></i>' : K.bodymap.mini(ex.m, ex.m2);
      const cls = 'ex-thumb ' + (slug ? 'wg' : 'ex-thumb-map');
      const b = badge != null ? '<span class="ex-thumb-badge">' + badge + '</span>' : '';
      const st = 'width:' + size + 'px;height:' + size + 'px;';
      return tap === false
        ? '<span class="' + cls + '" style="' + st + '">' + inner + b + '</span>'
        : '<button type="button" class="' + cls + '" style="' + st + '" aria-label="Aperçu : ' + K.ui.esc(ex.n) + '" onclick="K.exImages.open(\'' + id + '\')">' + inner + b + '</button>';
    },
    /* Bouton « Voir le mouvement » pour une carte d'exercice. */
    button(id) {
      return K.exById[id] ? '<button type="button" class="link-btn" onclick="K.exImages.open(\'' + id + '\')">' + (this.has(id) ? K.icon('play') + 'Voir le mouvement et les muscles' : 'Voir les muscles travaillés') + '</button>' : '';
    },
    /* Fiche : dessin animé, photos (repliées), schéma des muscles, consigne. */
    detail(id) {
      const ex = K.exById[id];
      const drawn = !!this.drawing(id);
      return this.html(id)
        + (drawn && this._set.has(id) ? '<details class="why" style="margin-top:8px;"><summary>Voir en photos</summary>' + this.photos(id) + '</details>' : '')
        + '<div class="label-xs" style="margin-top:12px;">Muscles travaillés</div>' + K.bodymap.forExercise(ex, 260)
        + (ex && ex.cue ? '<div class="pro-cue-box" style="margin-top:12px;"><div class="label-xs" style="color:var(--accent-ink);">Technique</div><div style="font-size:14px;">' + K.ui.esc(ex.cue) + '</div></div>' : '');
    },
    /* Fiche exercice : tout sur un écran, sans défilement (dessin + schéma se partagent la hauteur). */
    // extra (v0.27) : HTML ajouté sous la technique (échauffement, progression) ; true = garder celui déjà affiché.
    open(id, photos, extra) {
      const ex = K.exById[id];
      if (!ex) return;
      this._extra = extra === true ? (this._extra && this._extra.id === id ? this._extra : null) : (extra ? { id, html: extra } : null);
      const esc = K.ui.esc;
      const slug = this.drawing(id);
      const showPhotos = (photos || !slug) && this._set.has(id);
      const demo = showPhotos
        ? '<div class="ex-anim" role="img" aria-label="Photos du mouvement"><img src="' + this.src(id, 0) + '" alt=""><img class="ex-anim-b" src="' + this.src(id, 1) + '" alt=""></div>'
        : slug ? '<div class="wg wg-big" role="img" aria-label="Démonstration du mouvement">' + [1, 3].map((n) => '<i class="wg-a' + n + '" style="' + this.mask(slug, n) + '"></i>').join('') + '</div>' : '';
      const credit = showPhotos ? 'Photos : free-exercise-db (domaine public)' : slug ? 'Dessin : Workout Guide (CC BY-SA 4.0)' : '';
      const toggle = slug && this._set.has(id)
        ? '<button type="button" class="link-btn" onclick="K.exImages.open(\'' + id + '\',' + (showPhotos ? 'false' : 'true') + ',true)">' + (showPhotos ? 'Voir le dessin' : 'Voir en photos') + '</button>' : '';
      K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(ex.n) + '</div>'
        + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
        + (demo ? '<div class="exd-demo">' + demo + '</div><div class="exd-bar"><span>' + credit + '</span>' + toggle + '</div>' : '')
        + '<div class="exd-map">' + K.bodymap.svg(ex.m, ex.m2, 200) + '</div>' + K.bodymap.legend(ex.m, ex.m2)
        + (ex.cue ? '<div class="pro-cue-box exd-cue"><div class="label-xs" style="color:var(--accent-ink);margin-bottom:2px;">Technique</div><div>' + esc(ex.cue) + '</div></div>' : '')
        + (this._extra ? this._extra.html : ''),
        { fit: true });
    }
  };
}
