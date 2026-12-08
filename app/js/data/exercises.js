/* ============================================================================
   Kinetiks — BASE D'EXERCICES (français)
   Champs :
     id   identifiant stable (ne jamais le changer : il est enregistré dans les programmes)
     n    nom affiché
     p    mouvement (pattern) : voir K.PATTERNS
     eq   matériel minimum : P = poids du corps / barre de traction / élastique,
                             H = haltères, barre, banc,  M = machines et poulies
     k    type : barre, halteres, kettlebell, machine (dont Smith), poulie, pdc, elastique
     rare true si le matériel est peu courant en salle (trap bar, landmine…) : proposé en dernier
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
  abdos: 'Abdos', lombaires: 'Lombaires', trapezes: 'Trapèzes', avant_bras: 'Avant-bras', adducteurs: 'Adducteurs'
};

K.PATTERNS = {
  squat: 'Squat', lunge: 'Unilatéral jambes', hinge: 'Charnière hanche', knee_flexion: 'Flexion genou',
  knee_ext: 'Extension genou', calves: 'Mollets', h_push: 'Poussée horizontale', chest_iso: 'Isolation pecs',
  v_push: 'Poussée verticale', h_pull: 'Tirage horizontal', v_pull: 'Tirage vertical',
  lat_delt: 'Épaules latérales', rear_delt: 'Arrière d\'épaule', biceps: 'Biceps', triceps: 'Triceps',
  core: 'Gainage / abdos', power: 'Explosivité', carry: 'Portés', hip_iso: 'Isolation hanche'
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
  { id: 'pont_fessier', lim: true, n: 'Pont fessier', p: 'hinge', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Allongé genoux pliés, pieds à plat, pousse dans les talons et serre les fessiers en haut 1 seconde.' },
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
  { id: 'swing', n: 'Swing haltère', p: 'power', eq: 'H', k: 'halteres', s: 2, m: ['fessiers', 'ischios'], m2: ['lombaires', 'abdos'], cue: 'Mouvement de hanches (pas un squat) : claque les fesses vers l\'avant, les bras suivent.' },
  { id: 'lancer_medball', n: 'Lancer de médecine-ball au mur', p: 'power', eq: 'M', k: 'machine', s: 1, m: ['abdos', 'pecs'], m2: ['epaules'], cue: 'Lance fort et vite, chaque répétition à 100 % de vitesse.' },

  // --- Portés
  { id: 'farmer', n: 'Marche du fermier', p: 'carry', eq: 'H', k: 'halteres', s: 1, u: 's', m: ['avant_bras', 'trapezes', 'abdos'], m2: [], cue: 'Haltères lourds, épaules basses, marche à petits pas en restant bien droit.' },

  // ===== v0.11 : 135 exercices ajoutés (salle classique : Smith, kettlebell, landmine, machines, poulies, élastiques) =====
  // --- squat
  { id: 'squat_smith', n: 'Squat à la Smith machine', p: 'squat', eq: 'M', k: 'machine', s: 1, m: ['quadriceps', 'fessiers'], m2: ['abdos'], cue: 'Pieds un peu en avant de la barre, descends en gardant le dos contre la trajectoire, genoux dans l\'axe des pieds.' },
  { id: 'belt_squat', n: 'Belt squat (squat ceinture)', p: 'squat', eq: 'M', k: 'machine', s: 1, rare: true, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Ceinture à la taille, buste droit, descends profond : les jambes travaillent sans charger le dos.' },
  { id: 'squat_landmine', n: 'Squat landmine', p: 'squat', eq: 'M', k: 'barre', s: 1, rare: true, m: ['quadriceps', 'fessiers'], m2: ['abdos'], cue: 'Bout de la barre tenu contre la poitrine, buste droit, descends entre tes jambes et pousse dans les talons.' },
  { id: 'goblet_talons', n: 'Goblet squat talons surélevés', p: 'squat', eq: 'H', k: 'halteres', s: 1, m: ['quadriceps'], m2: ['fessiers'], cue: 'Talons sur une cale de 2-3 cm, haltère contre la poitrine, genoux loin vers l\'avant : les quadriceps prennent tout.' },
  { id: 'squat_sumo_h', n: 'Squat sumo haltère', p: 'squat', eq: 'H', k: 'halteres', s: 1, m: ['quadriceps', 'fessiers'], m2: ['adducteurs'], cue: 'Pieds larges, pointes ouvertes, haltère tenu bras tendus entre les jambes, genoux poussés vers l\'extérieur.' },
  { id: 'squat_elastique', n: 'Squat élastique', p: 'squat', eq: 'P', k: 'elastique', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Élastique sous les pieds et sur les épaules, descends contrôlé, pousse fort en haut là où il tire le plus.' },
  { id: 'chaise', n: 'Chaise contre le mur', p: 'squat', eq: 'P', k: 'pdc', s: 1, u: 's', lim: true, m: ['quadriceps'], m2: [], cue: 'Dos collé au mur, cuisses parallèles au sol, genoux au-dessus des chevilles. Respire, tiens.' },
  // --- lunge
  { id: 'fentes_arriere', n: 'Fentes arrière haltères', p: 'lunge', eq: 'H', k: 'halteres', s: 1, m: ['quadriceps', 'fessiers'], m2: ['ischios'], cue: 'Grand pas en arrière, genou arrière frôle le sol, pousse dans le talon de la jambe avant pour remonter.' },
  { id: 'split_squat', n: 'Split squat', p: 'lunge', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pieds décalés et fixes, descends à la verticale jusqu\'à frôler le sol avec le genou arrière.' },
  { id: 'split_squat_sureleve', n: 'Split squat pied avant surélevé', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pied avant sur une cale, descends plus bas qu\'à plat : amplitude maximale pour les fessiers et quadriceps.' },
  { id: 'fentes_deficit', n: 'Fentes arrière en déficit', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['fessiers', 'quadriceps'], m2: ['ischios'], cue: 'Pied avant sur une marche basse, pas en arrière, descends le plus bas possible en gardant le buste stable.' },
  { id: 'fentes_croisees', n: 'Fentes croisées haltères', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['fessiers', 'quadriceps'], m2: ['adducteurs'], cue: 'Pied arrière croisé derrière l\'autre en diagonale, hanches de face, descends lentement.' },
  { id: 'fentes_laterales', n: 'Fentes latérales haltère', p: 'lunge', eq: 'H', k: 'halteres', s: 2, m: ['quadriceps', 'adducteurs'], m2: ['fessiers'], cue: 'Grand pas sur le côté, fesses en arrière sur la jambe pliée, l\'autre jambe reste tendue.' },
  { id: 'squat_cosaque', n: 'Squat cosaque', p: 'lunge', eq: 'P', k: 'pdc', s: 2, m: ['quadriceps', 'adducteurs'], m2: ['fessiers'], cue: 'Pieds très écartés, bascule sur une jambe en descendant bas, l\'autre tendue pointe vers le haut.' },
  { id: 'split_squat_smith', n: 'Split squat à la Smith', p: 'lunge', eq: 'M', k: 'machine', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Barre sur les épaules, pieds décalés, descends à la verticale, genou arrière vers le sol.' },
  { id: 'bulgare_smith', n: 'Squat bulgare à la Smith', p: 'lunge', eq: 'M', k: 'machine', s: 2, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Pied arrière sur le banc, barre guidée sur les épaules, descends jusqu\'à ce que la cuisse avant soit parallèle.' },
  { id: 'fentes_smith', n: 'Fentes arrière à la Smith', p: 'lunge', eq: 'M', k: 'machine', s: 1, m: ['fessiers', 'quadriceps'], m2: [], cue: 'Barre guidée sur les épaules, recule une jambe, descends et remonte en poussant dans le talon avant.' },
  { id: 'step_down', n: 'Descente contrôlée sur step', p: 'lunge', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps'], m2: ['fessiers'], cue: 'Debout sur une marche, descends très lentement l\'autre talon vers le sol, genou bien dans l\'axe.' },
  { id: 'squat_box_1jambe', n: 'Squat sur une jambe vers un banc', p: 'lunge', eq: 'P', k: 'pdc', s: 2, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Sur une jambe face à un banc, assieds-toi lentement et relève-toi sans t\'aider de l\'autre jambe.' },
  { id: 'pistol', n: 'Pistol squat', p: 'lunge', eq: 'P', k: 'pdc', s: 3, m: ['quadriceps', 'fessiers'], m2: ['abdos'], cue: 'Sur une jambe, l\'autre tendue devant, descends tout en bas en gardant le talon au sol.' },
  { id: 'squat_crevette', n: 'Shrimp squat', p: 'lunge', eq: 'P', k: 'pdc', s: 3, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Sur une jambe, l\'autre pliée tenue derrière, descends jusqu\'à poser le genou arrière au sol.' },
  // --- hinge
  { id: 'sdt_trap_bar', n: 'Soulevé de terre trap bar', p: 'hinge', eq: 'M', k: 'barre', s: 2, rare: true, m: ['fessiers', 'quadriceps', 'ischios'], m2: ['lombaires', 'trapezes'], cue: 'Au centre de la barre hexagonale, poignées sur les côtés, pousse le sol avec les jambes, dos neutre.' },
  { id: 'sdt_sumo', n: 'Soulevé de terre sumo', p: 'hinge', eq: 'H', k: 'barre', s: 3, m: ['fessiers', 'ischios', 'adducteurs'], m2: ['lombaires', 'quadriceps'], cue: 'Pieds très larges, mains entre les jambes, hanches près de la barre, pousse les genoux dehors et le sol vers le bas.' },
  { id: 'sdt_sumo_h', n: 'Soulevé de terre sumo haltère', p: 'hinge', eq: 'H', k: 'halteres', s: 1, m: ['fessiers', 'ischios'], m2: ['adducteurs'], cue: 'Pieds larges, haltère tenu verticalement entre les jambes, dos plat, monte en poussant les hanches vers l\'avant.' },
  { id: 'rack_pull', n: 'Rack pull (soulevé partiel)', p: 'hinge', eq: 'H', k: 'barre', s: 2, m: ['lombaires', 'fessiers', 'trapezes'], m2: ['ischios', 'avant_bras'], cue: 'Barre posée aux genoux dans la cage, dos plat, verrouille les hanches en haut sans te pencher en arrière.' },
  { id: 'good_morning', n: 'Good morning', p: 'hinge', eq: 'H', k: 'barre', s: 3, m: ['ischios', 'lombaires'], m2: ['fessiers'], cue: 'Barre sur le haut du dos, genoux légèrement pliés, fesses en arrière jusqu\'à sentir les ischios, dos neutre. Charge légère.' },
  { id: 'sdt_roumain_kb', n: 'Soulevé de terre roumain kettlebell', p: 'hinge', eq: 'M', k: 'kettlebell', s: 1, m: ['ischios', 'fessiers'], m2: ['lombaires'], cue: 'Kettlebell devant les cuisses, recule les fesses en gardant le dos plat, remonte en serrant les fessiers.' },
  { id: 'sdt_roumain_landmine', n: 'Soulevé de terre roumain landmine', p: 'hinge', eq: 'M', k: 'barre', s: 1, rare: true, m: ['ischios', 'fessiers'], m2: ['lombaires'], cue: 'Bout de la barre tenu à deux mains, recule les fesses, la barre glisse le long des jambes.' },
  { id: 'sdt_roumain_smith', n: 'Soulevé de terre roumain à la Smith', p: 'hinge', eq: 'M', k: 'machine', s: 1, m: ['ischios', 'fessiers'], m2: ['lombaires'], cue: 'Barre guidée en main, fesses en arrière, dos plat, descends jusqu\'aux tibias puis remonte.' },
  { id: 'pull_through', n: 'Pull-through à la poulie', p: 'hinge', eq: 'M', k: 'poulie', s: 1, m: ['fessiers', 'ischios'], m2: [], cue: 'Dos à la poulie basse, corde entre les jambes, fesses en arrière puis claque les hanches vers l\'avant.' },
  { id: 'pont_fessier_barre', n: 'Pont fessier barre', p: 'hinge', eq: 'H', k: 'barre', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Au sol, barre sur les hanches (avec mousse), pousse les talons et serre les fessiers 1 s en haut.' },
  { id: 'hip_thrust_h', n: 'Hip thrust haltère', p: 'hinge', eq: 'H', k: 'halteres', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Haut du dos sur le banc, haltère sur les hanches, monte jusqu\'à l\'alignement genoux-hanches-épaules.' },
  { id: 'hip_thrust_smith', n: 'Hip thrust à la Smith', p: 'hinge', eq: 'M', k: 'machine', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Haut du dos sur le banc, barre guidée sur les hanches, menton rentré, serre 1 s en haut.' },
  { id: 'hip_thrust_elastique', n: 'Hip thrust élastique', p: 'hinge', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Élastique tendu sur les hanches et bloqué au sol, monte vite et tiens la contraction en haut.' },
  { id: 'pont_1jambe', n: 'Pont fessier sur une jambe', p: 'hinge', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Au sol sur une jambe, l\'autre tendue, pousse dans le talon et garde le bassin bien horizontal.' },
  { id: 'extension_fessiers', n: 'Extension au banc à 45° (fessiers)', p: 'hinge', eq: 'M', k: 'machine', s: 1, m: ['fessiers'], m2: ['ischios', 'lombaires'], cue: 'Au banc à 45°, dos légèrement arrondi, pointes ouvertes : remonte en serrant les fessiers, pas en creusant.' },
  { id: 'reverse_hyper', n: 'Reverse hyperextension', p: 'hinge', eq: 'M', k: 'machine', s: 2, rare: true, m: ['fessiers', 'lombaires'], m2: ['ischios'], cue: 'Buste allongé sur la machine, jambes pendantes, monte-les jusqu\'à l\'horizontale avec les fessiers.' },
  { id: 'superman', n: 'Superman', p: 'hinge', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['lombaires'], m2: ['fessiers'], cue: 'Allongé sur le ventre, décolle bras et jambes de quelques centimètres, tiens 2 s, regard vers le sol.' },
  // --- hip_iso
  { id: 'abduction_machine', n: 'Abduction à la machine', p: 'hip_iso', eq: 'M', k: 'machine', s: 1, m: ['fessiers'], m2: [], cue: 'Écarte les jambes contre les coussins, buste légèrement penché en avant, contrôle le retour.' },
  { id: 'adduction_machine', n: 'Adduction à la machine', p: 'hip_iso', eq: 'M', k: 'machine', s: 1, m: ['adducteurs'], m2: [], cue: 'Serre les jambes contre les coussins, sans à-coups, retour lent jusqu\'à l\'étirement confortable.' },
  { id: 'abduction_poulie', n: 'Abduction debout à la poulie', p: 'hip_iso', eq: 'M', k: 'poulie', s: 1, m: ['fessiers'], m2: [], cue: 'Câble à la cheville, jambe tendue, écarte-la sur le côté sans pencher le buste.' },
  { id: 'kickback_machine', n: 'Kickback fessiers à la machine', p: 'hip_iso', eq: 'M', k: 'machine', s: 1, rare: true, m: ['fessiers'], m2: ['ischios'], cue: 'Buste stable, pousse la jambe vers l\'arrière avec le talon, serre le fessier en fin de mouvement.' },
  { id: 'marche_laterale', n: 'Marche latérale élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Élastique au-dessus des genoux, demi-squat, petits pas sur le côté sans laisser les genoux rentrer.' },
  { id: 'copenhague', n: 'Planche de Copenhague', p: 'hip_iso', eq: 'P', k: 'pdc', s: 2, u: 's', m: ['adducteurs'], m2: ['abdos'], cue: 'En gainage latéral, jambe du dessus posée sur un banc, soulève les hanches et tiens.' },
  // --- knee_flexion
  { id: 'leg_curl_swissball', n: 'Leg curl sur swiss ball', p: 'knee_flexion', eq: 'M', k: 'pdc', s: 1, m: ['ischios'], m2: ['fessiers'], cue: 'Allongé, talons sur le ballon, hanches levées, ramène le ballon vers les fesses puis repousse lentement.' },
  // --- knee_ext
  { id: 'sissy_squat', n: 'Sissy squat', p: 'knee_ext', eq: 'P', k: 'pdc', s: 3, m: ['quadriceps'], m2: [], cue: 'Tiens-toi à un support, monte sur les pointes, genoux vers l\'avant, buste et cuisses alignés en descendant.' },
  // --- calves
  { id: 'mollets_assis', n: 'Mollets assis à la machine', p: 'calves', eq: 'M', k: 'machine', s: 1, m: ['mollets'], m2: [], cue: 'Genoux sous les coussins, descends le talon au plus bas, pause 1 s, monte au maximum.' },
  { id: 'mollets_donkey', n: 'Mollets donkey', p: 'calves', eq: 'M', k: 'machine', s: 1, rare: true, m: ['mollets'], m2: [], cue: 'Buste penché à 90°, pointes sur la cale, grande amplitude : étirement en bas, pause en haut.' },
  // --- h_push
  { id: 'dc_smith', n: 'Développé couché à la Smith', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Barre au-dessus du bas des pecs, omoplates serrées, descends contrôlé jusqu\'à la poitrine.' },
  { id: 'dc_decline_barre', n: 'Développé décliné barre', p: 'h_push', eq: 'H', k: 'barre', s: 2, m: ['pecs'], m2: ['triceps'], cue: 'Banc décliné, pieds calés, barre au bas des pecs, coudes à 45°. Un partenaire pour la sortie de barre.' },
  { id: 'dc_decline_h', n: 'Développé décliné haltères', p: 'h_push', eq: 'H', k: 'halteres', s: 2, m: ['pecs'], m2: ['triceps'], cue: 'Banc décliné, haltères au bas des pecs, pousse en rapprochant légèrement les haltères en haut.' },
  { id: 'dc_serre', n: 'Développé couché prise serrée', p: 'h_push', eq: 'H', k: 'barre', s: 2, m: ['triceps', 'pecs'], m2: ['epaules'], cue: 'Mains à largeur d\'épaules, coudes près du corps, barre au bas des pecs : les triceps poussent.' },
  { id: 'pompes_inclinees', n: 'Pompes inclinées (mains surélevées)', p: 'h_push', eq: 'P', k: 'pdc', s: 1, m: ['pecs'], m2: ['triceps'], cue: 'Mains sur un banc ou une barre, corps gainé en ligne droite, poitrine jusqu\'au support.' },
  { id: 'pompes_genoux', n: 'Pompes sur les genoux', p: 'h_push', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['pecs'], m2: ['triceps'], cue: 'Sur les genoux, hanches alignées avec le dos, descends la poitrine près du sol.' },
  { id: 'pompes_larges', n: 'Pompes prise large', p: 'h_push', eq: 'P', k: 'pdc', s: 1, m: ['pecs'], m2: ['epaules'], cue: 'Mains plus larges que les épaules, descends lentement la poitrine vers le sol, corps gainé.' },
  { id: 'pompes_lestees', n: 'Pompes lestées', p: 'h_push', eq: 'P', k: 'pdc', s: 2, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Disque ou sac lesté sur le haut du dos, mêmes règles qu\'une pompe stricte.' },
  { id: 'dips_lestes', n: 'Dips lestés', p: 'h_push', eq: 'P', k: 'pdc', s: 3, m: ['pecs', 'triceps'], m2: ['epaules'], cue: 'Lest à la ceinture, épaules basses, descends jusqu\'à 90° aux coudes, pas plus si l\'épaule tire.' },
  { id: 'dips_assistes', n: 'Dips assistés (machine ou élastique)', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs', 'triceps'], m2: ['epaules'], cue: 'Genoux sur le support de la machine (ou élastique), buste légèrement penché, épaules basses.' },
  { id: 'pompes_typewriter', n: 'Pompes typewriter', p: 'h_push', eq: 'P', k: 'pdc', s: 3, m: ['pecs'], m2: ['triceps'], cue: 'Mains très larges, descends vers une main puis glisse vers l\'autre en restant en bas.' },
  // --- chest_iso
  { id: 'ecarte_incline_poulie', n: 'Écarté incliné à la poulie', p: 'chest_iso', eq: 'M', k: 'poulie', s: 1, m: ['pecs'], m2: ['epaules'], cue: 'Poulies basses, banc incliné, bras légèrement fléchis, ramène les mains au-dessus du haut des pecs.' },
  // --- v_push
  { id: 'arnold_press', n: 'Développé Arnold', p: 'v_push', eq: 'H', k: 'halteres', s: 2, m: ['epaules'], m2: ['triceps'], cue: 'Haltères devant le visage paumes vers toi, tourne les paumes vers l\'avant en poussant au-dessus de la tête.' },
  { id: 'dm_halteres_debout', n: 'Développé militaire haltères debout', p: 'v_push', eq: 'H', k: 'halteres', s: 2, m: ['epaules'], m2: ['triceps', 'abdos'], cue: 'Debout, fesses et ventre serrés, pousse les haltères au-dessus de la tête sans cambrer.' },
  { id: 'push_press', n: 'Push press', p: 'v_push', eq: 'H', k: 'barre', s: 3, m: ['epaules', 'triceps'], m2: ['quadriceps'], cue: 'Petite flexion des jambes, impulsion, et termine la poussée avec les bras, barre au-dessus de la tête.' },
  { id: 'landmine_press', n: 'Développé landmine', p: 'v_push', eq: 'M', k: 'barre', s: 1, rare: true, m: ['epaules', 'pecs'], m2: ['triceps'], cue: 'Bout de la barre à l\'épaule, pousse vers le haut et l\'avant en diagonale. Doux pour les épaules.' },
  { id: 'pike_pieds_sureleves', n: 'Pike push-up pieds surélevés', p: 'v_push', eq: 'P', k: 'pdc', s: 2, m: ['epaules'], m2: ['triceps'], cue: 'Pieds sur un banc, hanches hautes, tête descend entre les mains vers le sol.' },
  { id: 'hspu_libre', n: 'Pompes en équilibre', p: 'v_push', eq: 'P', k: 'pdc', s: 3, m: ['epaules', 'triceps'], m2: ['abdos'], cue: 'En équilibre sur les mains (contre un mur au début), descends la tête au sol et repousse.' },
  { id: 'elev_front_h', n: 'Élévations frontales haltères', p: 'v_push', eq: 'H', k: 'halteres', s: 1, lim: true, m: ['epaules'], m2: [], cue: 'Bras presque tendus, monte les haltères devant toi jusqu\'aux yeux, sans élan.' },
  { id: 'elev_front_poulie', n: 'Élévations frontales à la poulie', p: 'v_push', eq: 'M', k: 'poulie', s: 1, lim: true, m: ['epaules'], m2: [], cue: 'Dos à la poulie basse, câble entre les jambes, monte le bras tendu jusqu\'à hauteur des yeux.' },
  { id: 'elev_front_disque', n: 'Élévation frontale avec disque', p: 'v_push', eq: 'H', k: 'barre', s: 1, lim: true, m: ['epaules'], m2: [], cue: 'Disque tenu à deux mains, bras presque tendus, monte jusqu\'aux yeux et redescends lentement.' },
  // --- h_pull
  { id: 'rowing_pendlay', n: 'Rowing Pendlay', p: 'h_pull', eq: 'H', k: 'barre', s: 3, m: ['dos'], m2: ['lombaires', 'biceps'], cue: 'Buste parallèle au sol, barre repart du sol à chaque rep, tire explosif vers le bas des pecs.' },
  { id: 'rowing_t_bar', n: 'Rowing T-bar', p: 'h_pull', eq: 'M', k: 'barre', s: 2, rare: true, m: ['dos'], m2: ['biceps', 'lombaires'], cue: 'Buste penché à 45°, dos plat, tire la poignée vers le ventre en serrant les omoplates.' },
  { id: 'rowing_appui', n: 'Rowing buste appuyé sur banc incliné', p: 'h_pull', eq: 'H', k: 'halteres', s: 1, m: ['dos'], m2: ['biceps', 'epaules'], cue: 'Ventre sur un banc incliné, tire les haltères vers les hanches : zéro triche, zéro charge sur le dos.' },
  { id: 'rowing_meadows', n: 'Rowing Meadows (landmine un bras)', p: 'h_pull', eq: 'M', k: 'barre', s: 2, rare: true, m: ['dos'], m2: ['biceps'], cue: 'De côté par rapport à la barre landmine, une main sur le bout, tire le coude haut et en arrière.' },
  { id: 'rowing_poulie_1bras', n: 'Rowing un bras à la poulie', p: 'h_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Assis ou debout, tire la poignée vers la hanche, laisse l\'épaule avancer à l\'étirement.' },
  { id: 'rowing_2_halteres', n: 'Rowing penché deux haltères', p: 'h_pull', eq: 'H', k: 'halteres', s: 2, m: ['dos'], m2: ['biceps', 'lombaires'], cue: 'Buste penché, dos plat, tire les deux haltères vers les hanches, coudes près du corps.' },
  { id: 'rowing_serviette', n: 'Rowing avec serviette (porte)', p: 'h_pull', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['dos'], m2: ['biceps'], cue: 'Serviette passée autour d\'une poignée de porte fermée, penche-toi en arrière, tire-toi vers la porte.' },
  // --- v_pull
  { id: 'tractions_neutres', n: 'Tractions prise neutre', p: 'v_pull', eq: 'P', k: 'pdc', s: 2, m: ['dos'], m2: ['biceps'], cue: 'Paumes face à face, pars bras tendus, monte la poitrine vers la barre, épaules basses.' },
  { id: 'tirage_vertical_large', n: 'Tirage vertical prise large', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Prise large, tire la barre vers le haut des pecs en sortant la poitrine, coudes vers le bas.' },
  { id: 'tirage_vertical_serre', n: 'Tirage vertical prise serrée', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Poignée serrée, tire vers le haut de la poitrine, coudes le long du corps.' },
  { id: 'tractions_assistees', n: 'Tractions assistées (machine ou élastique)', p: 'v_pull', eq: 'M', k: 'machine', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Genoux sur le support (ou pied dans l\'élastique), même mouvement qu\'une traction stricte.' },
  { id: 'chin_up_assistees', n: 'Tractions supination assistées', p: 'v_pull', eq: 'M', k: 'machine', s: 1, m: ['dos', 'biceps'], m2: [], cue: 'Paumes vers toi, assistance de la machine ou d\'un élastique, menton au-dessus de la barre.' },
  { id: 'tractions_lestees', n: 'Tractions lestées', p: 'v_pull', eq: 'P', k: 'pdc', s: 3, m: ['dos'], m2: ['biceps', 'avant_bras'], cue: 'Lest à la ceinture, amplitude complète : bras tendus en bas, menton au-dessus en haut.' },
  { id: 'chin_up_lestees', n: 'Tractions supination lestées', p: 'v_pull', eq: 'P', k: 'pdc', s: 3, m: ['dos', 'biceps'], m2: ['avant_bras'], cue: 'Paumes vers toi, lest à la ceinture, monte jusqu\'à la poitrine sans balancer.' },
  { id: 'tirage_elastique', n: 'Tirage vertical élastique', p: 'v_pull', eq: 'P', k: 'elastique', s: 1, lim: true, m: ['dos'], m2: ['biceps'], cue: 'Élastique accroché en hauteur, tire vers la poitrine en serrant les omoplates.' },
  { id: 'tractions_commando', n: 'Tractions commando', p: 'v_pull', eq: 'P', k: 'pdc', s: 3, m: ['dos', 'biceps'], m2: ['abdos'], cue: 'Mains l\'une devant l\'autre sur la barre, monte la tête d\'un côté puis de l\'autre.' },
  { id: 'tractions_scapulaires', n: 'Tractions scapulaires', p: 'v_pull', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['dos', 'trapezes'], m2: [], cue: 'Suspendu bras tendus, abaisse et serre les omoplates pour monter de quelques centimètres.' },
  // --- lat_delt
  { id: 'elev_lat_machine', n: 'Élévations latérales à la machine', p: 'lat_delt', eq: 'M', k: 'machine', s: 1, m: ['epaules'], m2: [], cue: 'Coudes contre les coussins, monte jusqu\'à l\'horizontale, descends lentement.' },
  { id: 'tirage_menton', n: 'Rowing menton (prise large)', p: 'lat_delt', eq: 'H', k: 'barre', s: 2, m: ['epaules', 'trapezes'], m2: ['biceps'], cue: 'Prise large, tire la barre jusqu\'au bas de la poitrine, pas plus haut, coudes au-dessus des mains.' },
  // --- rear_delt
  { id: 'oiseau_incline', n: 'Oiseau buste appuyé', p: 'rear_delt', eq: 'H', k: 'halteres', s: 1, m: ['epaules'], m2: ['dos'], cue: 'Ventre sur un banc incliné, bras légèrement fléchis, ouvre les bras sur les côtés, pouces vers le bas.' },
  { id: 'oiseau_poulie', n: 'Oiseau à la poulie', p: 'rear_delt', eq: 'M', k: 'poulie', s: 1, m: ['epaules'], m2: ['dos'], cue: 'Câbles croisés à hauteur d\'épaules, ouvre les bras en arrière sans tirer avec le dos.' },
  { id: 'pec_deck_inverse', n: 'Pec deck inversé', p: 'rear_delt', eq: 'M', k: 'machine', s: 1, m: ['epaules'], m2: ['dos', 'trapezes'], cue: 'Face à la machine, bras tendus, ouvre vers l\'arrière en gardant les épaules basses.' },
  { id: 'pull_apart', n: 'Écartés élastique (pull-apart)', p: 'rear_delt', eq: 'P', k: 'elastique', s: 1, m: ['epaules'], m2: ['trapezes'], cue: 'Élastique tenu bras tendus devant toi, écarte jusqu\'à la poitrine en serrant les omoplates.' },
  { id: 't_raise', n: 'Élévations en T allongé', p: 'rear_delt', eq: 'P', k: 'pdc', s: 1, m: ['epaules', 'trapezes'], m2: [], cue: 'Allongé sur le ventre, bras en croix, décolle les bras en serrant les omoplates, pouces vers le haut.' },
  { id: 'ange_inverse', n: 'Ange des neiges inversé', p: 'rear_delt', eq: 'P', k: 'pdc', s: 1, m: ['epaules', 'trapezes'], m2: ['lombaires'], cue: 'Allongé sur le ventre, bras décollés, fais un grand arc des hanches jusqu\'au-dessus de la tête.' },
  // --- carry
  { id: 'shrug_barre', n: 'Shrug barre', p: 'carry', eq: 'H', k: 'barre', s: 1, m: ['trapezes'], m2: ['avant_bras'], cue: 'Barre en main bras tendus, monte les épaules vers les oreilles, pause 1 s, sans rouler.' },
  { id: 'shrug_h', n: 'Shrug haltères', p: 'carry', eq: 'H', k: 'halteres', s: 1, m: ['trapezes'], m2: ['avant_bras'], cue: 'Haltères le long du corps, monte les épaules droit vers les oreilles, redescends lentement.' },
  // --- biceps
  { id: 'curl_pupitre', n: 'Curl au pupitre', p: 'biceps', eq: 'M', k: 'machine', s: 1, m: ['biceps'], m2: [], cue: 'Arrière des bras collé au pupitre, descends presque bras tendus, monte sans décoller les coudes.' },
  { id: 'curl_concentration', n: 'Curl concentration', p: 'biceps', eq: 'H', k: 'halteres', s: 1, m: ['biceps'], m2: [], cue: 'Assis, coude calé contre l\'intérieur de la cuisse, monte lentement et serre en haut.' },
  { id: 'spider_curl', n: 'Spider curl', p: 'biceps', eq: 'H', k: 'halteres', s: 1, m: ['biceps'], m2: [], cue: 'Ventre sur un banc incliné, bras pendants, curl sans bouger les coudes.' },
  { id: 'drag_curl', n: 'Drag curl barre', p: 'biceps', eq: 'H', k: 'barre', s: 2, m: ['biceps'], m2: ['avant_bras'], cue: 'Barre qui glisse le long du ventre, coudes qui reculent, monte jusqu\'au bas des pecs.' },
  { id: 'curl_inverse', n: 'Curl prise inversée', p: 'biceps', eq: 'H', k: 'barre', s: 1, m: ['avant_bras', 'biceps'], m2: [], cue: 'Paumes vers le bas, coudes fixes, monte la barre : les avant-bras travaillent fort.' },
  { id: 'curl_marteau_corde', n: 'Curl marteau à la corde', p: 'biceps', eq: 'M', k: 'poulie', s: 1, m: ['biceps', 'avant_bras'], m2: [], cue: 'Corde à la poulie basse, pouces vers le haut, monte en gardant les coudes collés.' },
  { id: 'curl_poignets', n: 'Flexion des poignets', p: 'biceps', eq: 'H', k: 'halteres', s: 1, lim: true, m: ['avant_bras'], m2: [], cue: 'Avant-bras posés sur les cuisses, paumes vers le haut, enroule les poignets.' },
  { id: 'extension_poignets', n: 'Extension des poignets', p: 'biceps', eq: 'H', k: 'halteres', s: 1, lim: true, m: ['avant_bras'], m2: [], cue: 'Avant-bras posés, paumes vers le bas, relève le dos de la main, charge légère.' },
  // --- triceps
  { id: 'ext_corde', n: 'Extension triceps à la corde', p: 'triceps', eq: 'M', k: 'poulie', s: 1, m: ['triceps'], m2: [], cue: 'Coudes collés au corps, tends les bras et écarte la corde en bas.' },
  { id: 'kickback_triceps', n: 'Kickback triceps haltère', p: 'triceps', eq: 'H', k: 'halteres', s: 1, m: ['triceps'], m2: [], cue: 'Buste penché, coude collé au corps et haut, tends le bras vers l\'arrière.' },
  { id: 'ext_nuque_1bras', n: 'Extension triceps un bras haltère', p: 'triceps', eq: 'H', k: 'halteres', s: 1, m: ['triceps'], m2: [], cue: 'Haltère tenu derrière la tête, coude pointé vers le haut, tends le bras sans bouger le coude.' },
  { id: 'barre_front_h', n: 'Barre au front haltères', p: 'triceps', eq: 'H', k: 'halteres', s: 1, m: ['triceps'], m2: [], cue: 'Allongé, haltères au-dessus du front, plie les coudes en gardant les bras fixes, paumes face à face.' },
  { id: 'kickback_poulie', n: 'Kickback triceps à la poulie', p: 'triceps', eq: 'M', k: 'poulie', s: 1, m: ['triceps'], m2: [], cue: 'Poulie basse, buste penché, coude fixe près du corps, tends le bras vers l\'arrière.' },
  // --- core
  { id: 'crunch', n: 'Crunch au sol', p: 'core', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['abdos'], m2: [], cue: 'Bas du dos au sol, enroule le haut du dos en rapprochant les côtes du bassin, sans tirer sur la nuque.' },
  { id: 'crunch_inverse', n: 'Crunch inversé', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Allongé, genoux pliés, enroule le bassin pour décoller les fesses, redescends lentement.' },
  { id: 'crunch_velo', n: 'Crunch vélo', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Coude vers le genou opposé en tendant l\'autre jambe, alterne lentement, bas du dos plaqué.' },
  { id: 'crunch_leste', n: 'Crunch lesté', p: 'core', eq: 'H', k: 'halteres', s: 1, m: ['abdos'], m2: [], cue: 'Disque tenu sur la poitrine, même enroulement qu\'un crunch, lentement.' },
  { id: 'sit_up_decline', n: 'Sit-up sur banc décliné', p: 'core', eq: 'M', k: 'machine', s: 2, m: ['abdos'], m2: [], cue: 'Pieds calés sur le banc décliné, remonte en enroulant le dos, redescends contrôlé.' },
  { id: 'releve_genoux', n: 'Relevés de genoux suspendu', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: ['avant_bras'], cue: 'Suspendu à la barre, monte les genoux vers la poitrine en enroulant le bassin, sans balancer.' },
  { id: 'releve_genoux_chaise', n: 'Relevés de genoux à la chaise romaine', p: 'core', eq: 'M', k: 'machine', s: 1, m: ['abdos'], m2: [], cue: 'Dos contre le dossier, avant-bras sur les appuis, monte les genoux en enroulant le bassin.' },
  { id: 'releve_jambes_sol', n: 'Relevés de jambes au sol', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Allongé, mains sous les fesses, monte les jambes tendues, bas du dos collé au sol.' },
  { id: 'v_up', n: 'V-up', p: 'core', eq: 'P', k: 'pdc', s: 2, m: ['abdos'], m2: [], cue: 'Allongé bras derrière la tête, monte bras et jambes tendus en même temps pour toucher tes pieds.' },
  { id: 'hollow_hold', n: 'Hollow hold', p: 'core', eq: 'P', k: 'pdc', s: 2, u: 's', m: ['abdos'], m2: [], cue: 'Bas du dos plaqué au sol, bras et jambes tendus décollés : forme une banane, tiens.' },
  { id: 'russian_twist', n: 'Russian twist', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Assis buste incliné, pieds au sol ou décollés, tourne les épaules d\'un côté à l\'autre.' },
  { id: 'woodchop_poulie', n: 'Bûcheron à la poulie', p: 'core', eq: 'M', k: 'poulie', s: 1, m: ['abdos'], m2: ['epaules'], cue: 'Câble en hauteur, tire en diagonale vers la hanche opposée en tournant le buste, bras tendus.' },
  { id: 'pallof_genou', n: 'Pallof press à genou', p: 'core', eq: 'M', k: 'poulie', s: 1, m: ['abdos'], m2: [], cue: 'Un genou au sol, de profil à la poulie, pousse la poignée devant toi et résiste à la rotation.' },
  { id: 'gainage_lateral_dynamique', n: 'Gainage latéral avec descente de hanche', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'En gainage latéral, descends la hanche près du sol puis remonte haut.' },
  { id: 'planche_touches', n: 'Planche touches d\'épaules', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: ['epaules'], cue: 'En planche bras tendus, touche l\'épaule opposée sans que les hanches bougent.' },
  { id: 'bird_dog', n: 'Bird dog', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos', 'lombaires'], m2: ['fessiers'], cue: 'À quatre pattes, tends le bras et la jambe opposés, dos immobile, tiens 2 s.' },
  { id: 'mountain_climber', n: 'Mountain climbers', p: 'core', eq: 'P', k: 'pdc', s: 1, u: 's', m: ['abdos'], m2: ['epaules'], cue: 'En planche bras tendus, ramène les genoux vers la poitrine en alternance, rythme régulier.' },
  { id: 'dragon_flag', n: 'Dragon flag', p: 'core', eq: 'P', k: 'pdc', s: 3, m: ['abdos'], m2: ['lombaires'], cue: 'Allongé sur le banc, tiens-le derrière la tête, monte le corps gainé et redescends très lentement.' },
  { id: 'l_sit', n: 'L-sit', p: 'core', eq: 'P', k: 'pdc', s: 3, u: 's', m: ['abdos'], m2: ['triceps'], cue: 'Sur deux appuis ou au sol, bras tendus, décolle les fesses et tiens les jambes tendues à l\'horizontale.' },
  { id: 'flexion_laterale', n: 'Flexion latérale haltère', p: 'core', eq: 'H', k: 'halteres', s: 1, m: ['abdos'], m2: [], cue: 'Haltère d\'un côté, penche-toi sur le côté puis remonte avec les abdos de l\'autre côté.' },
  { id: 'planche_ours', n: 'Planche de l\'ours', p: 'core', eq: 'P', k: 'pdc', s: 1, u: 's', m: ['abdos'], m2: ['epaules'], cue: 'À quatre pattes, genoux décollés de 2 cm, dos plat, tiens sans bouger.' },
  // --- power
  { id: 'pompes_explosives', n: 'Pompes explosives', p: 'power', eq: 'P', k: 'pdc', s: 2, m: ['pecs', 'triceps'], m2: ['epaules'], cue: 'Descends contrôlé puis pousse si fort que les mains décollent, réception souple.' },
  { id: 'bonds_patineur', n: 'Bonds du patineur', p: 'power', eq: 'P', k: 'pdc', s: 1, m: ['fessiers', 'quadriceps'], m2: ['mollets'], cue: 'Bond latéral d\'une jambe sur l\'autre, réception stable 1 s avant de repartir.' },
  { id: 'burpee', n: 'Burpees', p: 'power', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'pecs'], m2: ['abdos'], cue: 'Accroupi, pieds en arrière en planche, pompe, retour pieds sous toi, saut bras en l\'air.' },
  { id: 'battle_ropes', n: 'Battle ropes', p: 'power', eq: 'M', k: 'machine', s: 1, u: 's', rare: true, m: ['epaules', 'abdos'], m2: ['avant_bras'], cue: 'Demi-squat, alterne les vagues avec les bras le plus vite possible, gaine le ventre.' },
  { id: 'swing_kb', n: 'Swing kettlebell', p: 'power', eq: 'M', k: 'kettlebell', s: 2, m: ['fessiers', 'ischios'], m2: ['lombaires', 'abdos'], cue: 'Kettlebell entre les jambes, claque les hanches vers l\'avant, elle monte à hauteur de poitrine. Dos plat.' },
  // ===== v0.30 : machines de grande salle (Fitness Park, Basic-Fit, On Air…). Ajoutées en fin de liste :
  // à score égal, le moteur garde les exercices déjà connus ; les plus rares passent en dernier (rare). =====
  { id: 'dc_incline_machine', n: 'Développé incliné à la machine', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Poignées à hauteur du haut des pecs, omoplates serrées contre le dossier, pousse sans décoller les épaules.' },
  { id: 'dc_incline_smith', n: 'Développé incliné à la Smith', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Banc à 30°, barre guidée vers le haut des pecs, coudes à environ 45° du buste.' },
  { id: 'dm_smith', n: 'Développé militaire à la Smith', p: 'v_push', eq: 'M', k: 'machine', s: 1, m: ['epaules'], m2: ['triceps'], cue: 'Assis dos calé, barre guidée devant le visage jusqu\'au menton, pousse droit au-dessus de la tête.' },
  { id: 'dips_machine', n: 'Dips assis à la machine', p: 'triceps', eq: 'M', k: 'machine', s: 1, m: ['triceps'], m2: ['pecs'], cue: 'Assis, poignées le long du corps, pousse vers le bas jusqu\'aux bras tendus, coudes serrés, retour lent.' },
  { id: 'ext_triceps_machine', n: 'Extension triceps à la machine', p: 'triceps', eq: 'M', k: 'machine', s: 1, m: ['triceps'], m2: [], cue: 'Coudes posés sur l\'appui et alignés avec l\'axe de la machine, tends les bras sans bouger les coudes.' },
  { id: 'rowing_tbar_appuye', n: 'Rowing T-bar poitrine appuyée', p: 'h_pull', eq: 'M', k: 'machine', s: 1, m: ['dos'], m2: ['biceps', 'trapezes'], cue: 'Poitrine sur le support, tire les poignées vers le bas du ventre, sans décoller du support.' },
  { id: 'tirage_haut_machine', n: 'Tirage haut à la machine (high row)', p: 'v_pull', eq: 'M', k: 'machine', s: 1, m: ['dos'], m2: ['biceps', 'epaules'], cue: 'Cuisses calées, tire les poignées vers le bas et l\'arrière en descendant les épaules, coudes près du corps.' },
  { id: 'tirage_vertical_machine', n: 'Tirage vertical à la machine', p: 'v_pull', eq: 'M', k: 'machine', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Cuisses calées, tire les poignées jusqu\'au haut de la poitrine, buste droit, remontée lente bras tendus.' },
  { id: 'shrug_machine', n: 'Shrugs à la machine', p: 'carry', eq: 'M', k: 'machine', s: 1, m: ['trapezes'], m2: ['avant_bras'], cue: 'Bras tendus, monte les épaules droit vers les oreilles, pause 1 s en haut, sans rouler les épaules.' },
  { id: 'presse_horizontale', n: 'Presse horizontale assise', p: 'squat', eq: 'M', k: 'machine', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Dos et bassin collés au siège, pieds largeur de hanches, ne verrouille pas les genoux en fin de poussée.' },
  { id: 'pendulum_squat', n: 'Pendulum squat', p: 'squat', eq: 'M', k: 'machine', s: 1, rare: true, m: ['quadriceps'], m2: ['fessiers'], cue: 'Épaules sous les appuis, descends profond en gardant le dos plaqué, remonte sans verrouiller les genoux.' },
  { id: 'v_squat', n: 'V-squat à la machine', p: 'squat', eq: 'M', k: 'machine', s: 1, rare: true, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Épaules sous les appuis, pieds au milieu de la plateforme, descends hanches en arrière, dos plaqué.' },
  { id: 'hip_thrust_machine', n: 'Hip thrust à la machine', p: 'hinge', eq: 'M', k: 'machine', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Haut du dos contre le dossier, ceinture sur les hanches, pousse avec les talons et serre les fessiers 1 s en haut.' },
  { id: 'leg_curl_debout', n: 'Leg curl debout (une jambe)', p: 'knee_flexion', eq: 'M', k: 'machine', s: 1, m: ['ischios'], m2: [], cue: 'Cuisse contre l\'appui, ramène le talon vers la fesse sans bouger le bassin, retour lent.' },
  { id: 'crunch_machine', n: 'Crunch à la machine', p: 'core', eq: 'M', k: 'machine', s: 1, m: ['abdos'], m2: [], cue: 'Enroule le buste en rapprochant les côtes du bassin, les bras ne tirent pas, pause 1 s en bas.' },
  // ===== v0.30 (2e lot) : machines et poulies courantes, avec photos (free-exercise-db, domaine public) ou dessins. =====
  { id: 'dc_decline_machine', n: 'Développé décliné à la machine', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['pecs'], m2: ['triceps'], cue: 'Dos calé, poignées à hauteur du bas des pecs, pousse vers le bas et l\'avant sans décoller les épaules.' },
  { id: 'dc_serre_smith', n: 'Développé couché prise serrée à la Smith', p: 'h_push', eq: 'M', k: 'machine', s: 1, m: ['triceps', 'pecs'], m2: ['epaules'], cue: 'Mains à largeur d\'épaules, coudes près du corps, barre guidée vers le bas des pecs.' },
  { id: 'dc_poulie_debout', n: 'Développé debout à la poulie', p: 'h_push', eq: 'M', k: 'poulie', s: 1, lim: true, m: ['pecs'], m2: ['epaules', 'triceps', 'abdos'], cue: 'Dos aux poulies, un pied en avant, pousse les poignées devant toi en les rapprochant, ventre gainé.' },
  { id: 'ecarte_poulie_basse', n: 'Écarté poulie basse (de bas en haut)', p: 'chest_iso', eq: 'M', k: 'poulie', s: 1, m: ['pecs'], m2: ['epaules'], cue: 'Poulies en bas, coudes légèrement fléchis, monte les mains vers le haut de la poitrine en arc de cercle.' },
  { id: 'tirage_vertical_supination', n: 'Tirage vertical prise inversée', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Paumes vers toi, mains à largeur d\'épaules, tire la barre jusqu\'au haut de la poitrine, coudes vers les hanches.' },
  { id: 'tirage_vertical_1bras', n: 'Tirage vertical un bras à la poulie', p: 'v_pull', eq: 'M', k: 'poulie', s: 1, m: ['dos'], m2: ['biceps'], cue: 'Une poignée, bras tendu en haut, tire le coude vers la hanche sans tourner le buste.' },
  { id: 'rowing_smith', n: 'Rowing buste penché à la Smith', p: 'h_pull', eq: 'M', k: 'machine', s: 2, m: ['dos'], m2: ['biceps', 'lombaires'], cue: 'Buste penché dos plat, barre guidée tirée vers le bas du ventre, omoplates serrées en haut.' },
  { id: 'tirage_menton_poulie', n: 'Rowing menton à la poulie', p: 'lat_delt', eq: 'M', k: 'poulie', s: 1, m: ['epaules', 'trapezes'], m2: ['biceps'], cue: 'Barre de la poulie basse, prise large, monte les coudes jusqu\'à la poitrine, pas plus haut.' },
  { id: 'rotation_externe_poulie', n: 'Rotation externe à la poulie', p: 'rear_delt', eq: 'M', k: 'poulie', s: 1, lim: true, m: ['epaules'], m2: [], cue: 'Coude collé au corps et plié à 90°, tourne l\'avant-bras vers l\'extérieur, lentement, charge légère.' },
  { id: 'shrug_smith', n: 'Shrugs à la Smith', p: 'carry', eq: 'M', k: 'machine', s: 1, m: ['trapezes'], m2: ['avant_bras'], cue: 'Barre guidée bras tendus, monte les épaules droit vers les oreilles, pause 1 s en haut.' },
  { id: 'curl_poulie_haute', n: 'Curl allongé à la poulie haute', p: 'biceps', eq: 'M', k: 'poulie', s: 1, m: ['biceps'], m2: [], cue: 'Allongé sur un banc sous la poulie haute, bras tendus vers le haut, plie les coudes vers le front sans bouger les bras.' },
  { id: 'ext_nuque_corde', n: 'Extension triceps à la corde au-dessus de la tête', p: 'triceps', eq: 'M', k: 'poulie', s: 1, m: ['triceps'], m2: [], cue: 'Dos à la poulie basse, corde tenue derrière la tête, coudes fixes pointés vers le haut, tends les bras au-dessus de la tête.' },
  { id: 'ext_poulie_inverse', n: 'Extension triceps prise inversée à la poulie', p: 'triceps', eq: 'M', k: 'poulie', s: 1, m: ['triceps'], m2: ['avant_bras'], cue: 'Paumes vers le haut, coudes collés au corps, tends les bras vers le bas, retour lent.' },
  { id: 'presse_1jambe', n: 'Presse à cuisses une jambe', p: 'lunge', eq: 'M', k: 'machine', s: 1, m: ['quadriceps', 'fessiers'], m2: [], cue: 'Un pied au milieu de la plateforme, bassin collé au siège, descends sans que le bas du dos décolle.' },
  { id: 'leg_ext_1jambe', n: 'Leg extension une jambe', p: 'knee_ext', eq: 'M', k: 'machine', s: 1, m: ['quadriceps'], m2: [], cue: 'Une jambe à la fois, pause 1 s jambe tendue, redescends en 2-3 s.' },
  { id: 'ghd_raise', n: 'Glute-ham raise (GHD)', p: 'knee_flexion', eq: 'M', k: 'machine', s: 3, rare: true, m: ['ischios'], m2: ['fessiers', 'mollets'], cue: 'Chevilles calées, genoux sur le coussin, descends le buste droit puis remonte en tirant avec les ischios.' },
  { id: 'mollets_smith', n: 'Mollets debout à la Smith', p: 'calves', eq: 'M', k: 'machine', s: 1, m: ['mollets'], m2: [], cue: 'Pointes sur une cale, barre guidée sur les épaules, étirement 1 s en bas, monte haut sur les pointes.' },
  { id: 'adduction_poulie', n: 'Adduction debout à la poulie', p: 'hip_iso', eq: 'M', k: 'poulie', s: 1, m: ['adducteurs'], m2: [], cue: 'Sangle à la cheville côté poulie basse, ramène la jambe devant l\'autre, buste droit, retour lent.' },
  { id: 'kickback_fessiers_poulie', n: 'Kickback fessiers à la poulie', p: 'hip_iso', eq: 'M', k: 'poulie', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Sangle à la cheville, poulie basse, pousse la jambe vers l\'arrière sans cambrer le bas du dos.' },
  { id: 'flexion_laterale_poulie', n: 'Flexion latérale à la poulie', p: 'core', eq: 'M', k: 'poulie', s: 1, m: ['abdos'], m2: [], cue: 'De profil à la poulie basse, poignée dans une main, penche-toi côté poulie puis redresse-toi avec les abdos de l\'autre côté.' }
,
  // v0.30 (3e lot) : exercices dont le dessin existe déjà (Workout Guide)
  { id: 'suspension_barre', n: 'Suspension à la barre', p: 'v_pull', eq: 'P', k: 'pdc', s: 1, u: 's', lim: true, m: ['avant_bras', 'dos'], m2: ['epaules'], cue: 'Suspendu bras tendus à la barre, épaules actives (pas collées aux oreilles), respire calmement et tiens.' },
  { id: 'pompes_mur', n: 'Pompes contre un mur', p: 'h_push', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['pecs'], m2: ['triceps', 'epaules'], cue: 'Mains sur le mur à hauteur d\'épaules, corps droit, approche la poitrine du mur puis repousse.' },
  { id: 'pompes_hindoues', n: 'Pompes hindoues', p: 'h_push', eq: 'P', k: 'pdc', s: 2, m: ['pecs', 'epaules'], m2: ['triceps'], cue: 'Départ fesses en haut, plonge la poitrine près du sol en avançant, finis bras tendus buste relevé, puis reviens.' },
  { id: 'pompes_touche_epaule', n: 'Pompes avec touche d\'épaule', p: 'h_push', eq: 'P', k: 'pdc', s: 2, m: ['pecs'], m2: ['triceps', 'abdos'], cue: 'Une pompe, puis touche l\'épaule opposée d\'une main sans tourner le bassin, alterne.' },
  { id: 'tractions_lsit', n: 'Tractions en L-sit', p: 'v_pull', eq: 'P', k: 'pdc', s: 3, m: ['dos'], m2: ['abdos', 'biceps'], cue: 'Jambes tendues devant toi à l\'horizontale, garde-les en place pendant toute la traction.' },
  { id: 'tractions_serviette', n: 'Tractions à la serviette', p: 'v_pull', eq: 'P', k: 'pdc', s: 3, m: ['dos', 'avant_bras'], m2: ['biceps'], cue: 'Deux serviettes passées sur la barre, serre fort et tire le menton entre les mains.' },
  { id: 'russian_twist_leste', n: 'Russian twist lesté', p: 'core', eq: 'H', k: 'halteres', s: 2, m: ['abdos'], m2: [], cue: 'Assis buste incliné, haltère ou disque tenu près du ventre, tourne les épaules d\'un côté à l\'autre sans arrondir le dos.' },
  { id: 'hollow_rock', n: 'Hollow rock', p: 'core', eq: 'P', k: 'pdc', s: 2, m: ['abdos'], m2: [], cue: 'En position creuse, bas du dos collé au sol, bascule d\'avant en arrière comme un bateau sans casser la forme.' },
  { id: 'battements_jambes', n: 'Battements de jambes', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Allongé, bas du dos plaqué au sol, jambes tendues décollées, petits battements haut-bas rapides.' },
  { id: 'touches_talons', n: 'Touches de talons', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: [], cue: 'Allongé genoux pliés, épaules décollées, touche un talon puis l\'autre en te penchant sur le côté.' },
  { id: 'planche_jack', n: 'Planche jack', p: 'core', eq: 'P', k: 'pdc', s: 1, m: ['abdos'], m2: ['epaules', 'fessiers'], cue: 'En planche bras tendus, écarte et resserre les pieds en sautant, bassin stable.' },
  { id: 'marche_ours', n: 'Marche de l\'ours', p: 'core', eq: 'P', k: 'pdc', s: 2, u: 's', m: ['abdos', 'epaules'], m2: ['quadriceps'], cue: 'À quatre pattes genoux décollés de quelques centimètres, avance main et pied opposés, dos plat.' },
  { id: 'wall_walk', n: 'Wall walk (montée au mur)', p: 'v_push', eq: 'P', k: 'pdc', s: 3, m: ['epaules'], m2: ['triceps', 'abdos'], cue: 'Départ en pompe pieds au mur, monte les pieds et avance les mains vers le mur, ventre gainé, redescends contrôlé.' },
  { id: 'fentes_laterales_pdc', n: 'Fentes latérales poids du corps', p: 'lunge', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps', 'adducteurs'], m2: ['fessiers'], cue: 'Grand pas sur le côté, fesses en arrière sur la jambe pliée, l\'autre jambe tendue, talon au sol.' },
  { id: 'fentes_croisees_pdc', n: 'Fentes croisées poids du corps', p: 'lunge', eq: 'P', k: 'pdc', s: 1, m: ['fessiers', 'quadriceps'], m2: ['adducteurs'], cue: 'Recule une jambe en diagonale derrière l\'autre, descends le genou arrière, buste droit.' },
  { id: 'pont_fessier_marche', n: 'Pont fessier en marche', p: 'hinge', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: ['ischios', 'abdos'], cue: 'En pont, bassin haut et immobile, lève un genou puis l\'autre sans que les hanches tombent.' },
  { id: 'pont_fessier_h', n: 'Pont fessier haltère', p: 'hinge', eq: 'H', k: 'halteres', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Allongé au sol, haltère sur les hanches, pousse sur les talons et serre les fessiers en haut.' },
  { id: 'frog_pump', n: 'Frog pump', p: 'hinge', eq: 'P', k: 'pdc', s: 1, lim: true, m: ['fessiers'], m2: [], cue: 'Plantes des pieds collées, genoux ouverts, monte le bassin vite et serre les fessiers en haut.' },
  { id: 'clamshell', n: 'Clamshell (ouverture de hanche)', p: 'hip_iso', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: [], cue: 'Allongé sur le côté genoux pliés, pieds collés, ouvre le genou du dessus sans basculer le bassin.' },
  { id: 'fire_hydrant', n: 'Fire hydrant (hanche à quatre pattes)', p: 'hip_iso', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: [], cue: 'À quatre pattes, monte le genou plié sur le côté jusqu\'à la hauteur de la hanche, dos immobile.' },
  { id: 'donkey_kick', n: 'Donkey kick (kickback au sol)', p: 'hip_iso', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'À quatre pattes, pousse un pied vers le plafond genou plié, sans cambrer le bas du dos.' },
  { id: 'abduction_allonge', n: 'Abduction allongé sur le côté', p: 'hip_iso', eq: 'P', k: 'pdc', s: 1, m: ['fessiers'], m2: [], cue: 'Allongé sur le côté, jambe du dessus tendue, monte-la légèrement en arrière, pointe du pied vers l\'avant.' },
  { id: 'pont_fessier_elastique', n: 'Pont fessier élastique', p: 'hinge', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Élastique au-dessus des genoux, pousse les genoux vers l\'extérieur et monte le bassin.' },
  { id: 'kickback_elastique', n: 'Kickback fessiers élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'Élastique à la cheville accroché devant toi, pousse la jambe vers l\'arrière, buste immobile.' },
  { id: 'monster_walk', n: 'Monster walk élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Élastique au-dessus des genoux, demi-squat, avance à petits pas en diagonale, genoux vers l\'extérieur.' },
  { id: 'abduction_assise_elastique', n: 'Abduction assise élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Assis au bord d\'une chaise, élastique au-dessus des genoux, écarte les genoux et reviens lentement.' },
  { id: 'bucheron_elastique', n: 'Bûcheron élastique', p: 'core', eq: 'P', k: 'elastique', s: 1, m: ['abdos'], m2: ['epaules'], cue: 'Élastique accroché en hauteur, tire en diagonale vers la hanche opposée en tournant le buste, bras presque tendus.' },
  { id: 'pallof_hold_poulie', n: 'Pallof hold à la poulie', p: 'core', eq: 'M', k: 'poulie', s: 1, u: 's', m: ['abdos'], m2: [], cue: 'De profil à la poulie, poignée bras tendus devant la poitrine, résiste à la rotation sans bouger.' },
  { id: 'burpee_sans_pompe', n: 'Burpees sans pompe', p: 'power', eq: 'P', k: 'pdc', s: 1, m: ['quadriceps'], m2: ['abdos', 'pecs'], cue: 'Accroupi, mains au sol, pieds en arrière en planche, retour pieds sous toi puis relève-toi ou saute.' }
,
  // v0.30 (4e lot) : derniers dessins utilisables
  { id: 'pompes_scapulaires', n: 'Pompes scapulaires', p: 'h_push', eq: 'P', k: 'pdc', s: 1, lim: true, rare: true, m: ['epaules'], m2: ['pecs'], cue: 'En planche bras tendus, laisse la poitrine descendre entre les omoplates puis pousse le sol pour les écarter, sans plier les coudes.' },
  { id: 'ext_allonge_1haltere', n: 'Extension triceps allongé, un haltère à deux mains', p: 'triceps', eq: 'H', k: 'halteres', s: 1, m: ['triceps'], m2: [], cue: 'Allongé sur le banc, haltère tenu à deux mains au-dessus du front, plie seulement les coudes puis tends.' },
  { id: 'abduction_debout_elastique', n: 'Abduction debout élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Élastique aux chevilles, debout sur une jambe, écarte l\'autre sur le côté sans pencher le buste.' },
  { id: 'fire_hydrant_elastique', n: 'Fire hydrant élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'À quatre pattes, élastique au-dessus des genoux, monte le genou plié sur le côté, dos immobile.' },
  { id: 'donkey_kick_elastique', n: 'Donkey kick élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: ['ischios'], cue: 'À quatre pattes, élastique autour du pied et des mains, pousse le pied vers le plafond sans cambrer.' },
  { id: 'clamshell_elastique', n: 'Clamshell élastique', p: 'hip_iso', eq: 'P', k: 'elastique', s: 1, m: ['fessiers'], m2: [], cue: 'Allongé sur le côté, élastique au-dessus des genoux, pieds collés, ouvre le genou du dessus sans basculer.' },
  { id: 'frog_pump_elastique', n: 'Frog pump élastique', p: 'hinge', eq: 'P', k: 'elastique', s: 1, lim: true, m: ['fessiers'], m2: [], cue: 'Élastique au-dessus des genoux, plantes des pieds collées, monte le bassin et pousse les genoux vers l\'extérieur.' },
  { id: 'dead_bug_elastique', n: 'Dead bug élastique', p: 'core', eq: 'P', k: 'elastique', s: 2, m: ['abdos'], m2: [], cue: 'Élastique accroché derrière toi, bras tendus vers le haut, descends jambe et bras opposés, bas du dos collé.' },
  { id: 'avion_hanche', n: 'Avion de hanche', p: 'hip_iso', eq: 'P', k: 'pdc', s: 2, m: ['fessiers'], m2: ['abdos'], cue: 'Sur une jambe buste penché, main au mur si besoin, ouvre puis referme le bassin en tournant sur la hanche d\'appui.' },
  { id: 'leg_curl_sangles', n: 'Leg curl aux sangles de suspension', p: 'knee_flexion', eq: 'P', k: 'pdc', s: 2, rare: true, m: ['ischios'], m2: ['fessiers'], cue: 'Allongé, talons dans les sangles, monte le bassin et ramène les talons vers les fesses, bassin haut.' }
];

K.exById = {};
K.EXERCISES.forEach((e) => { K.exById[e.id] = e; });
// v0.30 : les exercices créés (« perso_… », K.myEx) sont trouvés aussi, sans être dans K.EXERCISES
// (le programme automatique ne les choisit donc jamais tout seul).
if (typeof Proxy === 'function') {
  K.exById = new Proxy(K.exById, {
    get(t, id) { return id in t ? t[id] : (K.myEx && typeof id === 'string' ? K.myEx.find(id) : undefined); },
    has(t, id) { return id in t || !!(K.myEx && typeof id === 'string' && K.myEx.find(id)); }
  });
}
