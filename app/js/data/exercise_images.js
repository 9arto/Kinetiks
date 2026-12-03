/* ============================================================================
   Kinetiks — PHOTOS DES MOUVEMENTS
   Source : free-exercise-db (github.com/yuhonas/free-exercise-db), licence
   « The Unlicense » (domaine public). 2 photos par exercice (départ / arrivée),
   réduites à 420 px, rangées dans img/ex/<id>_0.jpg et <id>_1.jpg.
   Les deux photos alternent pour montrer le mouvement.
   Fichier lu aussi par sw.js (d'où « self ») pour garder les photos hors-ligne.
   Ajouter un exercice : déposer les 2 photos dans img/ex/ puis ajouter son id ici.
   ============================================================================ */
self.K_EX_IMG = [
  'ab_wheel', 'barre_front', 'box_jump', 'bulgare_h', 'bulgare_pdc', 'chest_press', 'chin_up',
  'crunch_poulie', 'curl_barre', 'curl_glisse', 'curl_h', 'curl_incline', 'curl_marteau',
  'curl_poulie', 'dc_barre', 'dc_halteres', 'dc_incline_barre', 'dc_incline_h', 'dead_bug', 'dips',
  'dips_banc', 'dm_barre', 'dm_halteres', 'ecarte_h', 'ecarte_poulie', 'elev_lat_elastique',
  'elev_lat_h', 'elev_lat_poulie', 'ext_nuque_h', 'ext_poulie', 'extension_lombaire', 'face_pull',
  'farmer', 'fentes_marchees', 'fentes_pdc', 'front_squat', 'gainage_lateral', 'goblet_squat',
  'hack_squat', 'hip_thrust', 'hspu', 'lancer_medball', 'leg_curl_allonge', 'leg_curl_assis',
  'leg_ext', 'mollets_haltere', 'mollets_machine', 'mollets_presse', 'nordic', 'oiseau_h', 'pallof',
  'pec_deck', 'pistol_assiste', 'planche', 'pompes', 'pompes_declinees', 'pompes_serrees',
  'pont_fessier', 'presse', 'pullover_h', 'releve_jambes', 'rowing_barre', 'rowing_haltere',
  'rowing_inverse', 'rowing_machine', 'sdt', 'sdt_roumain', 'sdt_roumain_h', 'shoulder_press',
  'squat_barre', 'squat_pdc', 'squat_saute', 'step_up', 'swing', 'tirage_bras_tendus',
  'tirage_horiz', 'tirage_vertical', 'tractions', 'tractions_neg'
];

if (typeof window !== 'undefined') {
  window.K = window.K || {};
  K.exImages = {
    _set: new Set(self.K_EX_IMG),
    has(id) { return this._set.has(id); },
    src(id, n) { return 'img/ex/' + id + '_' + n + '.jpg'; },
    /* Les 2 photos superposées ; la 2e apparaît et disparaît (animation CSS). */
    html(id) {
      if (!this.has(id)) return '';
      return '<div class="ex-anim" role="img" aria-label="Démonstration du mouvement">'
        + '<img src="' + this.src(id, 0) + '" alt="" loading="lazy">'
        + '<img class="ex-anim-b" src="' + this.src(id, 1) + '" alt="" loading="lazy">'
        + '</div><p class="note" style="margin:4px 0 0;">Photos : free-exercise-db (domaine public). Seul le mouvement compte : le matériel peut différer légèrement.</p>';
    },
    /* Miniature (1re photo, sinon schéma des muscles). tap = false : simple image (dans une liste à choix). */
    thumb(id, size, tap, badge) {
      const ex = K.exById[id];
      if (!ex) return '';
      const inner = this.has(id) ? '<img src="' + this.src(id, 0) + '" alt="" loading="lazy">' : K.bodymap.mini(ex.m, ex.m2);
      const b = badge != null ? '<span class="ex-thumb-badge">' + badge + '</span>' : '';
      const st = 'width:' + size + 'px;height:' + size + 'px;';
      return tap === false
        ? '<span class="ex-thumb' + (this.has(id) ? '' : ' ex-thumb-map') + '" style="' + st + '">' + inner + b + '</span>'
        : '<button type="button" class="ex-thumb' + (this.has(id) ? '' : ' ex-thumb-map') + '" style="' + st + '" aria-label="Aperçu : ' + K.ui.esc(ex.n) + '" onclick="K.exImages.open(\'' + id + '\')">' + inner + b + '</button>';
    },
    /* Bouton « Voir le mouvement » pour une carte d'exercice. */
    button(id) {
      return K.exById[id] ? '<button type="button" class="link-btn" onclick="K.exImages.open(\'' + id + '\')">' + (this.has(id) ? '▶ Voir le mouvement et les muscles' : 'Voir les muscles travaillés') + '</button>' : '';
    },
    open(id) {
      const ex = K.exById[id];
      K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.ui.esc(ex ? ex.n : '') + '</div>'
        + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">✕</button></div>'
        + this.html(id)
        + '<div class="label-xs" style="margin-top:12px;">Muscles travaillés</div>' + K.bodymap.forExercise(ex)
        + (ex && ex.cue ? '<div class="pro-cue-box" style="margin-top:12px;"><div class="label-xs" style="color:var(--accent);">Technique</div><div style="font-size:14px;">' + K.ui.esc(ex.cue) + '</div></div>' : ''));
    }
  };
}
