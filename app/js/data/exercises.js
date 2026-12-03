/* ============================================================================
   Kinetiks — BASE D'EXERCICES (français)
   Champs :
     id   identifiant stable (ne jamais le changer : il est enregistré dans les programmes)
     n    nom affiché
     p    mouvement (pattern) : voir K.PATTERNS
     eq   matériel minimum : P = poids du corps / barre de traction / élastique,
                             H = haltères, barre, banc,  M = machines et poulies
     k    type : barre, halteres, machine, poulie, pdc, elastique
     s    difficulté technique 1 (simple) à 3 (exigeant)
     m    muscles principaux,  m2 muscles secondaires
     u    unité : 'reps' (par défaut) ou 's' (secondes, pour le gainage…)
     lim  true si la charge est vite limitée (déconseillé comme exercice principal hors débutant)
     cue  consigne technique courte
   Pour ajouter un exercice : copier une ligne, changer l'id et les champs.
   ============================================================================ */
window.K = window.K || {};

K.MUSCLES = {
  pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  quadriceps: 'Quadriceps', ischios: 'Ischios', fessiers: 'Fessiers', mollets: 'Mollets',
  abdos: 'Abdos', lombaires: 'Lombaires', trapezes: 'Trapèzes', avant_bras: 'Avant-bras'
};

K.PATTERNS = {
  squat: 'Squat', lunge: 'Unilatéral jambes', hinge: 'Charnière hanche', knee_flexion: 'Flexion genou',
  knee_ext: 'Extension genou', calves: 'Mollets', h_push: 'Poussée horizontale', chest_iso: 'Isolation pecs',
  v_push: 'Poussée verticale', h_pull: 'Tirage horizontal', v_pull: 'Tirage vertical',
  lat_delt: 'Épaules latérales', rear_delt: 'Arrière d\'épaule', biceps: 'Biceps', triceps: 'Triceps',
  core: 'Gainage / abdos', power: 'Explosivité', carry: 'Portés'
};

K.EXERCISES = [
  // --- Squat
  { id: 'squat_barre', n: 'Squat barre', p: 'squat', eq: 'H', k: 'barre', s: 3, m: ['quadriceps', 'fessiers'], m2: ['lombaires', 'abdos'], cue: 'Pieds largeur d\'épaules, gaine le ventre, descends hanches en arrière et en bas, genoux dans l\'axe des pieds.' },
  { id: 'front_squat', n: 'Squat avant barre', p: 'squat', eq: 'H', k: 'barre', s: 3, m: ['quadriceps'], m2: ['fessiers', 'abdos'], cue: 'Coudes hauts, buste droit : la barre repose sur l\'avant des épaules.' },
  { id: 'goblet_squat', lim: true, n: 'Goblet squat haltère', p: 'squat', eq: 'H', k: 'halteres', s: 1, m: ['quadriceps', 'fessiers'], m2: ['abdos'], cue: 'Haltère contre la poitrine, coudes entre les genoux en bas, talons au sol.' },
  { id: 'hack_squat', n: 'Hack squat', p: 'squat', eq: 'M', k: 'machine', s: 1, m: ['quadriceps'], m2: ['fessiers'], cue: 'Dos plaqué, descends jusqu\'à ce que les cuisses dépassent la parallèle si la mobilité le permet.' },
  { id: 'presse', n: 'Presse à cuisses', p: 'squat', eq: 'M', k: 'machine', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Bas du dos collé au dossier, ne verrouille pas les genoux en haut.' },
  { id: 'squat_pdc', lim: true, n: 'Squat poids du corps', p: 'squat', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Descente lente sur 3 s, pause en bas, remontée dynamique.' },
  { id: 'pistol_assiste', n: 'Pistol squat assisté', p: 'squat', eq: 'P', k: 'pdc', s: 3, m: ['quadriceps', 'fessiers'], m2: ['abdos'], cue: 'Tiens un poteau ou une sangle, jambe libre tendue devant, contrôle la descente.' },

  // --- Unilatéral jambes
  { id: 'bulgare_h', n: 'Split squat bulgare haltères', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pied arrière sur le banc, descends à la verticale, genou avant au-dessus du pied.' },
  { id: 'bulgare_pdc', n: 'Split squat bulgare', p: 'lunge', eq: 'P', k: 'pdc', s: 2, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pied arrière sur un banc ou une chaise, buste légèrement penché pour plus de fessiers.' },
  { id: 'fentes_marchees', n: 'Fentes marchées haltères', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['quadriceps', 'fessiers'], m2: ['ischios'], cue: 'Grands pas, genou arrière frôle le sol, buste droit.' },
  { id: 'fentes_pdc', n: 'Fentes alternées', p: 'lunge', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pas en avant, les deux genoux à 90° en bas, pousse sur le talon avant pour revenir.' },
  { id: 'step_up', n: 'Montée sur banc haltères', p: 'lunge', eq: 'H', k: 'halteres', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Monte en poussant uniquement sur la jambe du haut, sans t\'aider de celle du bas.' },

  // --- Charnière de hanche
  { id: 'sdt', n: 'Soulevé de terre', p: 'hinge', eq: 'H', k: 'barre', s: 3, m: ['ischios', 'fessiers', 'lombaires'], m2: ['dos', 'trapezes', 'avant_bras'], cue: 'Barre contre les tibias, dos neutre, pousse le sol avec les jambes puis verrouille les hanches.' },
  { id: 'sdt_roumain', n: 'Soulevé de terre roumain barre', p: 'hinge', eq: 'H', k: 'barre', s: 2, m: ['ischios', 'fessiers'], m2: ['lombaires'], cue: 'Genoux légèrement fléchis, recule les fesses, barre glisse le long des cuisses, dos plat.' },
  { id: 'sdt_roumain_h', n: 'Soulevé de terre roumain haltères', p: 'hinge', eq: 'H', k: 'halteres', s: 2, m: ['ischios', 'fessiers'], m2: ['lombaires'], cue: 'Haltères contre les cuisses, descends jusqu\'à l\'étirement des ischios sans arrondir le dos.' },
  { id: 'hip_thrust', n: 'Hip thrust barre', p: 'hinge', eq: 'H', k: 'barre', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Haut du dos sur le banc, menton rentré, serre les fessiers 1 s en haut.' },
  { id: 'extension_lombaire', n: 'Extension au banc à 45°', p: 'hinge', eq: 'M', k: 'machine', s: 1, m: ['fessiers', 'lombaires'], m2: ['ischios'], cue: 'Plie aux hanches, remonte jusqu\'à l\'alignement du corps, pas au-delà.' },
  { id: 'pont_fessier', lim: true, n: 'Pont fessier unilatéral', p: 'hinge', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Une jambe tendue en l\'air, pousse sur le talon au sol, bassin bien aligné en haut.' },
  { id: 'rdl_1jambe', n: 'Soulevé de terre sur une jambe', p: 'hinge', eq: 'P', k: 'pdc', s: 2, m: ['ischios', 'fessiers'], m2: ['abdos'], cue: 'Le buste et la jambe arrière basculent ensemble comme une planche, hanches de face.' },

  // --- Flexion du genou
  { id: 'leg_curl_assis', n: 'Leg curl assis', p: 'knee_flexion', eq: 'M', k: 'machine', s: 1, m: ['ischios'], m2: [], cue: 'Buste penché vers l\'avant pour étirer davantage les ischios, retour lent.' },
  { id: 'leg_curl_allonge', n: 'Leg curl allongé', p: 'knee_flexion', eq: 'M', k: 'machine', s: 1, m: ['ischios'], m2: [], cue: 'Hanches plaquées sur le banc, ne décolle pas le bassin.' },
  { id: 'leg_curl_haltere', n: 'Leg curl haltère allongé', p: 'knee_flexion', eq: 'H', k: 'halteres', s: 2, m: ['ischios'], m2: [], cue: 'Haltère serré entre les pieds, mouvement lent et contrôlé.' },
  { id: 'curl_glisse', n: 'Leg curl glissé au sol', p: 'knee_flexion', eq: 'P', k: 'pdc', s: 2, m: ['ischios'], m2: ['fessiers'], cue: 'Talons sur une serviette, bassin levé, ramène les talons vers les fesses.' },
  { id: 'nordic', n: 'Nordic curl', p: 'knee_flexion', eq: 'P', k: 'pdc', s: 3, m: ['ischios'], m2: [], cue: 'Chevilles bloquées, descends le plus lentement possible, aide-toi des mains pour remonter.' },

  // --- Extension du genou
  { id: 'leg_ext', n: 'Leg extension', p: 'knee_ext', eq: 'M', k: 'machine', s: 1, m: ['quadriceps'], m2: [], cue: 'Pause 1 s jambes tendues, redescends en 2-3 s.' },

  // --- Mollets
  { id: 'mollets_machine', n: 'Mollets debout à la machine', p: 'calves', eq: 'M', k: 'machine', s: 1, m: ['mollets'], m2: [], cue: 'Amplitude complète : étirement 1 s en bas, montée sur la pointe en haut.' },
  { id: 'mollets_presse', n: 'Mollets à la presse', p: 'calves', eq: 'M', k: 'machine', s: 1, m: ['mollets'], m2: [], cue: 'Genoux tendus, pousse avec la pointe des pieds, descente lente.' },
  { id: 'mollets_haltere', n: 'Mollets unilatéral haltère', p: 'calves', eq: 'H', k: 'halteres', s: 1, m: ['mollets'], m2: [], cue: 'Sur une marche, une main en appui, pause en bas pour éviter le rebond.' },
  { id: 'mollets_pdc', n: 'Mollets sur une marche', p: 'calves', eq: 'P', k: 'pdc', s: 1, m: ['mollets'], m2: [], cue: 'Talons dans le vide, monte haut, descends bas ; passe sur une jambe quand c\'est facile.' },

  // --- Poussée horizontale
  { id: 'dc_barre', n: 'Développé couché barre', p: 'h_push', eq: 'H', k: 'barre', s: 2, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Omoplates serrées, pieds ancrés, barre au bas des pecs, coudes à ~45° du buste.' },
  { id: 'dc_halteres', n: 'Développé couché haltères', p: 'h_push', eq: 'H', k: 'halteres', s: 1, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Descends les haltères jusqu\'à l\'étirement des pecs, remonte en rapprochant les coudes.' },
  { id: 'dc_incline_h', n: 'Développé incliné haltères', p: 'h_push', eq: 'H', k: 'halteres', s: 1, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Banc à 30°, pas plus : au-delà ce sont surtout les épaules qui travaillent.' },
  { id: 'dc_incline_barre', n: 'Développé incliné barre', p: 'h_push', eq: 'H', k: 'barre', s: 2, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Barre vers le haut des pecs, omoplates serrées contre le banc.' },
  { id: 'chest_press', n: 'Chest press machine', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Poignées à hauteur du milieu des pecs, ne décolle pas les épaules du dossier.' },
  { id: 'pompes', n: 'Pompes', p: 'h_push', eq: 'P', k: 'pdc', s: 1, m: ['pecs'], m2: ['triceps', 'epaules', 'abdos'], cue: 'Corps gainé en planche, poitrine jusqu\'au sol, coudes à ~45°.' },
  { id: 'pompes_declinees', n: 'Pompes pieds surélevés', p: 'h_push', eq: 'P', k: 'pdc', s: 2, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Pieds sur un banc : plus de charge sur le haut des pecs et les épaules.' },
  { id: 'dips', n: 'Dips aux barres parallèles', p: 'h_push', eq: 'P', k: 'pdc', s: 2, m: ['pecs', 'triceps'], m2: ['epaules'], cue: 'Buste légèrement penché, descends jusqu\'à épaules au niveau des coudes, sans douleur.' },
  { id: 'pompes_archer', n: 'Pompes archer', p: 'h_push', eq: 'P', k: 'pdc', s: 3, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Mains très écartées, descends d\'un côté en gardant l\'autre bras tendu.' },

  // --- Isolation pectoraux
  { id: 'ecarte_poulie', n: 'Écarté à la poulie', p: 'chest_iso', eq: 'M', k: 'poulie', s: 1, m: ['pecs'], m2: [], cue: 'Coudes légèrement fléchis et fixes, ferme les bras comme pour serrer un arbre.' },
  { id: 'pec_deck', n: 'Pec deck', p: 'chest_iso', eq: 'M', k: 'machine', s: 1, m: ['pecs'], m2: [], cue: 'Poitrine sortie, contrôle le retour pour bien étirer les pecs.' },
  { id: 'ecarte_h', n: 'Écarté couché haltères', p: 'chest_iso', eq: 'H', k: 'halteres', s: 1, m: ['pecs'], m2: [], cue: 'Descends en arc de cercle jusqu\'à l\'étirement, pas plus bas que les épaules.' },

  // --- Poussée verticale
  { id: 'dm_barre', n: 'Développé militaire debout', p: 'v_push', eq: 'H', k: 'barre', s: 2, m: ['epaules'], m2: ['triceps', 'abdos'], cue: 'Fessiers et abdos serrés, la tête recule pour laisser passer la barre puis revient dessous.' },
  { id: 'dm_halteres', n: 'Développé épaules haltères assis', p: 'v_push', eq: 'H', k: 'halteres', s: 1, m: ['epaules'], m2: ['triceps'], cue: 'Dossier presque vertical, descends les haltères à hauteur du menton.' },
  { id: 'shoulder_press', n: 'Shoulder press machine', p: 'v_push', eq: 'M', k: 'machine', s: 1, m: ['epaules'], m2: ['triceps'], cue: 'Règle le siège pour que les poignées partent à hauteur des épaules.' },
  { id: 'pike_pushup', n: 'Pompes piquées (pike)', p: 'v_push', eq: 'P', k: 'pdc', s: 2, m: ['epaules'], m2: ['triceps'], cue: 'Fesses hautes en V inversé, la tête descend devant les mains.' },
  { id: 'hspu', n: 'Pompes en équilibre contre un mur', p: 'v_push', eq: 'P', k: 'pdc', s: 3, m: ['epaules'], m2: ['triceps', 'trapezes'], cue: 'Mains à 15-20 cm du mur, tête qui descend vers un coussin, corps gainé.' },

  // --- Tirage horizontal
  { id: 'rowing_barre', n: 'Rowing barre buste penché', p: 'h_pull', eq: 'H', k: 'barre', s: 2, m: ['dos'], m2: ['biceps', 'lombaires', 'epaules'], cue: 'Buste à ~45°, dos plat, tire la barre vers le nombril en serrant les omoplates.' },
  { id: 'rowing_haltere', n: 'Rowing haltère unilatéral', p: 'h_pull', eq: 'H', k: 'halteres', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Une main et un genou sur le banc, tire le coude vers la hanche.' },
  { id: 'tirage_horiz', n: 'Tirage horizontal à la poulie', p: 'h_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Buste fixe, tire vers le ventre, laisse les épaules avancer au retour pour étirer.' },
  { id: 'rowing_machine', n: 'Rowing poitrine appuyée (machine)', p: 'h_pull', eq: 'M', k: 'machine', s: 1, m: ['dos'], m2: ['biceps', 'epaules'], cue: 'Poitrine collée au support : zéro triche, tout le travail pour le dos.' },
  { id: 'rowing_inverse', n: 'Rowing inversé', p: 'h_pull', eq: 'P', k: 'pdc', s: 1, m: ['dos'], m2: ['biceps', 'epaules'], cue: 'Sous une barre basse ou des anneaux, corps droit, tire la poitrine vers la barre.' },
  { id: 'rowing_elastique', n: 'Rowing élastique', p: 'h_pull', eq: 'P', k: 'elastique', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Élastique fixé devant toi, tire les coudes en arrière, pause 1 s.' },

  // --- Tirage vertical
  { id: 'tractions', n: 'Tractions pronation', p: 'v_pull', eq: 'P', k: 'pdc', s: 2, m: ['dos'], m2: ['biceps'], cue: 'Pars bras tendus, tire les coudes vers les poches, menton au-dessus de la barre.' },
  { id: 'chin_up', n: 'Tractions supination', p: 'v_pull', eq: 'P', k: 'pdc', s: 2, m: ['dos', 'biceps'], m2: [], cue: 'Paumes vers toi, poitrine vers la barre, descente contrôlée.' },
  { id: 'tractions_neg', n: 'Tractions négatives', p: 'v_pull', eq: 'P', k: 'pdc', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Monte en sautant, puis descends le plus lentement possible (4-5 s).' },
  { id: 'tirage_vertical', n: 'Tirage vertical à la poulie', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Tire la barre vers le haut de la poitrine, buste légèrement incliné en arrière.' },
  { id: 'tirage_bras_tendus', n: 'Tirage bras tendus à la poulie', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: [], cue: 'Bras presque tendus, ramène la barre vers les cuisses en contractant le dos.' },
  { id: 'pullover_h', lim: true, n: 'Pullover haltère', p: 'v_pull', eq: 'H', k: 'halteres', s: 1, m: ['dos', 'pecs'], m2: [], cue: 'Allongé sur le banc, coudes légèrement fléchis, descends l\'haltère derrière la tête.' },

  // --- Épaules latérales
  { id: 'elev_lat_h', n: 'Élévations latérales haltères', p: 'lat_delt', eq: 'H', k: 'halteres', s: 1, m: ['epaules'], m2: [], cue: 'Monte les coudes, pas les mains, jusqu\'à hauteur d\'épaules. Charge légère, pas d\'élan.' },
  { id: 'elev_lat_poulie', n: 'Élévations latérales à la poulie', p: 'lat_delt', eq: 'M', k: 'poulie', s: 1, m: ['epaules'], m2: [], cue: 'Poulie basse, câble derrière ou devant toi, tension constante.' },
  { id: 'elev_lat_elastique', n: 'Élévations latérales élastique', p: 'lat_delt', eq: 'P', k: 'elastique', s: 1, m: ['epaules'], m2: [], cue: 'Pied sur l\'élastique, monte lentement, pause en haut.' },

  // --- Arrière d'épaule
  { id: 'face_pull', n: 'Face pull à la poulie', p: 'rear_delt', eq: 'M', k: 'poulie', s: 1, m: ['epaules', 'trapezes'], m2: ['dos'], cue: 'Corde à hauteur des yeux, tire vers le front en écartant les mains.' },
  { id: 'oiseau_h', n: 'Oiseau haltères', p: 'rear_delt', eq: 'H', k: 'halteres', s: 1, m: ['epaules'], m2: ['dos'], cue: 'Buste penché, bras légèrement fléchis, écarte en arc de cercle sans élan.' },
  { id: 'face_pull_elastique', n: 'Face pull élastique', p: 'rear_delt', eq: 'P', k: 'elastique', s: 1, m: ['epaules', 'trapezes'], m2: [], cue: 'Élastique à hauteur du visage, tire vers le front, coudes hauts.' },
  { id: 'ytw', n: 'Y-T-W allongé au sol', p: 'rear_delt', eq: 'P', k: 'pdc', s: 1, m: ['epaules', 'trapezes'], m2: [], cue: 'À plat ventre, lève les bras en Y, puis T, puis W, en serrant les omoplates.' },

  // --- Biceps
  { id: 'curl_h', n: 'Curl haltères', p: 'biceps', eq: 'H', k: 'halteres', s: 1, m: ['biceps'], m2: ['avant_bras'], cue: 'Coudes fixes le long du corps, tourne les paumes vers le haut en montant.' },
  { id: 'curl_barre', n: 'Curl barre EZ', p: 'biceps', eq: 'H', k: 'barre', s: 1, m: ['biceps'], m2: ['avant_bras'], cue: 'Pas de balancier : si le dos bouge, la charge est trop lourde.' },
  { id: 'curl_incline', n: 'Curl incliné haltères', p: 'biceps', eq: 'H', k: 'halteres', s: 1, m: ['biceps'], m2: [], cue: 'Banc à 45°, bras pendants derrière le buste : étirement maximal du biceps.' },
  { id: 'curl_marteau', n: 'Curl marteau', p: 'biceps', eq: 'H', k: 'halteres', s: 1, m: ['biceps', 'avant_bras'], m2: [], cue: 'Prise neutre (pouces en haut), monte sans bouger les coudes.' },
  { id: 'curl_poulie', n: 'Curl à la poulie basse', p: 'biceps', eq: 'M', k: 'poulie', s: 1, m: ['biceps'], m2: [], cue: 'Tension continue, serre en haut 1 s.' },
  { id: 'curl_elastique', n: 'Curl élastique', p: 'biceps', eq: 'P', k: 'elastique', s: 1, m: ['biceps'], m2: [], cue: 'Pieds sur l\'élastique, coudes fixes, descente lente.' },

  // --- Triceps
  { id: 'ext_poulie', n: 'Extension triceps à la poulie haute', p: 'triceps', eq: 'M', k: 'poulie', s: 1, m: ['triceps'], m2: [], cue: 'Coudes collés au corps, tends complètement les bras en bas.' },
  { id: 'barre_front', n: 'Barre au front', p: 'triceps', eq: 'H', k: 'barre', s: 2, m: ['triceps'], m2: [], cue: 'Descends la barre vers le front ou derrière la tête, coudes qui ne s\'écartent pas.' },
  { id: 'ext_nuque_h', n: 'Extension nuque haltère', p: 'triceps', eq: 'H', k: 'halteres', s: 1, m: ['triceps'], m2: [], cue: 'Haltère tenu à deux mains derrière la tête, coudes pointés vers le plafond.' },
  { id: 'dips_banc', n: 'Dips entre deux bancs', p: 'triceps', eq: 'P', k: 'pdc', s: 1, m: ['triceps'], m2: ['pecs'], cue: 'Mains sur le bord d\'un banc, dos près du banc, coudes vers l\'arrière.' },
  { id: 'pompes_serrees', n: 'Pompes serrées', p: 'triceps', eq: 'P', k: 'pdc', s: 2, m: ['triceps'], m2: ['pecs'], cue: 'Mains sous les épaules, coudes qui frôlent les côtes.' },
  { id: 'ext_elastique', n: 'Extension triceps élastique', p: 'triceps', eq: 'P', k: 'elastique', s: 1, m: ['triceps'], m2: [], cue: 'Élastique accroché en hauteur, coudes fixes, tends les bras.' },

  // --- Gainage / abdos
  { id: 'planche', n: 'Gainage planche', p: 'core', eq: 'P', k: 'pdc', s: 1, u: 's', m: ['abdos'], m2: ['epaules'], cue: 'Sur les avant-bras, fesses serrées, ventre rentré : ligne droite de la tête aux pieds.' },
  { id: 'gainage_lateral', n: 'Gainage latéral', p: 'core', eq: 'P', k: 'pdc', s: 1, u: 's', m: ['abdos'], m2: [], cue: 'Sur un avant-bras, hanches hautes, corps aligné. Fais les deux côtés.' },
  { id: 'dead_bug', n: 'Dead bug', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Bas du dos collé au sol, tends bras et jambe opposés lentement.' },
  { id: 'pallof', n: 'Pallof press', p: 'core', eq: 'P', k: 'elastique', s: 1, m: ['abdos'], m2: [], cue: 'Élastique ou poulie sur le côté, pousse les mains devant toi sans laisser le buste tourner.' },
  { id: 'releve_jambes', n: 'Relevés de jambes suspendu', p: 'core', eq: 'P', k: 'pdc', s: 2, m: ['abdos'], m2: [], cue: 'Suspendu à la barre, enroule le bassin, sans balancer.' },
  { id: 'crunch_poulie', n: 'Crunch à la poulie', p: 'core', eq: 'M', k: 'poulie', s: 1, m: ['abdos'], m2: [], cue: 'À genoux, enroule la colonne en rapprochant les côtes du bassin.' },
  { id: 'ab_wheel', n: 'Roue abdominale', p: 'core', eq: 'H', k: 'pdc', s: 3, m: ['abdos'], m2: ['dos'], cue: 'À genoux, avance tant que le bas du dos ne se creuse pas.' },

  // --- Explosivité
  { id: 'squat_saute', n: 'Squat sauté', p: 'power', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'fessiers'], m2: ['mollets'], cue: 'Saute le plus haut possible, réception souple et silencieuse, repars après une pause.' },
  { id: 'box_jump', n: 'Saut sur box', p: 'power', eq: 'P', k: 'pdc', s: 2, m: ['quadriceps', 'fessiers'], m2: ['mollets'], cue: 'Saute sur la box, redescends en marchant (pas en sautant) pour protéger les tendons.' },
  { id: 'broad_jump', n: 'Saut en longueur sans élan', p: 'power', eq: 'P', k: 'pdc', s: 2, m: ['fessiers', 'quadriceps'], m2: ['ischios'], cue: 'Balance les bras, saute loin, tiens la réception 2 s.' },
  { id: 'swing', n: 'Swing kettlebell / haltère', p: 'power', eq: 'H', k: 'halteres', s: 2, m: ['fessiers', 'ischios'], m2: ['lombaires', 'abdos'], cue: 'Mouvement de hanches (pas un squat) : claque les fesses vers l\'avant, les bras suivent.' },
  { id: 'lancer_medball', n: 'Lancer de médecine-ball au mur', p: 'power', eq: 'M', k: 'machine', s: 1, m: ['abdos', 'pecs'], m2: ['epaules'], cue: 'Lance fort et vite, chaque répétition à 100 % de vitesse.' },

  // --- Portés
  { id: 'farmer', n: 'Marche du fermier', p: 'carry', eq: 'H', k: 'halteres', s: 1, u: 's', m: ['avant_bras', 'trapezes', 'abdos'], m2: [], cue: 'Haltères lourds, épaules basses, marche à petits pas en restant bien droit.' }
];

K.exById = {};
K.EXERCISES.forEach((e) => { K.exById[e.id] = e; });
