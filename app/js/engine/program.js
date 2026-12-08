/* ============================================================================
   Kinetiks — MOTEUR DE PROGRAMME (100 % règles, sans IA)
   Entrée : profil (style, niveau, fréquence, équipement).
   Sortie : programme de la semaine (jours → exercices → séries/reps/repos).
   Même profil = même programme, toujours.

   Repères scientifiques utilisés (niveau de preuve entre parenthèses) :
   - Fréquence ≥ 2×/semaine par muscle au moins aussi efficace que 1×
     (méta-analyse Schoenfeld 2016).
   - ~10 séries ou plus par muscle et par semaine pour l'hypertrophie, gains
     décroissants au-delà de ~20 (méta-analyses Schoenfeld 2017, Pelland 2024).
   - Charges lourdes (1-6 reps) pour la force maximale ; pour l'hypertrophie,
     large plage de 6 à 30 reps si proche de l'échec (Schoenfeld 2017, 2021).
   - Rester à 1-3 reps de l'échec (RIR) suffit pour la plupart des séries
     (méta-analyses Refalo 2023, Robinson 2024).
   - Repos de 2 min ou plus sur les gros mouvements (Singer 2024).
   ============================================================================ */
window.K = window.K || {};

(() => { // isolé : les constantes ci-dessous ne débordent pas sur les autres fichiers


K.ENGINE_VERSION = 4; // v0.24 : séries par muscle équilibrées (voir balance) ; v0.25 : âge, plafonds, rapports entre muscles, placement ; v0.30.1 : ordre des exercices (orderDay)

/* Mouvements poly-articulaires (plusieurs articulations, gros muscles) : placés avant l'isolation. */
const MULTI_PAT = ['squat', 'lunge', 'hinge', 'h_push', 'v_push', 'h_pull', 'v_pull'];

/* ---------- Modèles de séances : liste d'emplacements {mouvement, rôle, variante}
   Rôles : M = principal, S = secondaire, A = accessoire, power = explosif. */
const DAY_TEMPLATES = {
  full_a: { name: 'Cuisses & pecs', focus: 'Squat, poussée horizontale, tirage', slots: [
    ['squat', 'M', 0], ['h_push', 'M', 0], ['h_pull', 'S', 0], ['hinge', 'S', 1], ['lat_delt', 'A', 0], ['core', 'A', 0]] },
  full_b: { name: 'Fessiers & dos', focus: 'Charnière, tirage vertical, poussée', slots: [
    ['hinge', 'M', 0], ['v_pull', 'M', 0], ['h_push', 'S', 1], ['lunge', 'S', 0], ['biceps', 'A', 0], ['triceps', 'A', 0]] },
  full_c: { name: 'Jambes & épaules', focus: 'Jambes, tirage, épaules', slots: [
    ['squat', 'M', 1], ['h_pull', 'M', 1], ['v_push', 'S', 0], ['knee_flexion', 'A', 0], ['rear_delt', 'A', 0], ['core', 'A', 1]] },
  upper_a: { name: 'Pecs & dos', focus: 'Pecs, dos, épaules, bras', slots: [
    ['h_push', 'M', 0], ['h_pull', 'M', 0], ['v_push', 'S', 0], ['v_pull', 'S', 0], ['lat_delt', 'A', 0], ['biceps', 'A', 0], ['triceps', 'A', 0]] },
  upper_b: { name: 'Dos & épaules', focus: 'Dos, pecs inclinés, épaules, bras', slots: [
    ['v_pull', 'M', 0], ['h_push', 'S', 1], ['h_pull', 'S', 1], ['chest_iso', 'A', 0], ['lat_delt', 'A', 1], ['rear_delt', 'A', 0], ['triceps', 'A', 1], ['biceps', 'A', 1]] },
  lower_a: { name: 'Quadriceps', focus: 'Quadriceps dominant', slots: [
    ['squat', 'M', 0], ['hinge', 'S', 1], ['knee_ext', 'A', 0], ['knee_flexion', 'A', 0], ['calves', 'A', 0], ['core', 'A', 0]] },
  lower_b: { name: 'Fessiers & ischios', focus: 'Ischios et fessiers dominant', slots: [
    ['hinge', 'M', 0], ['squat', 'S', 1], ['lunge', 'S', 0], ['knee_flexion', 'A', 1], ['hip_iso', 'A', 0], ['calves', 'A', 1], ['core', 'A', 1]] },
  push: { name: 'Pecs & épaules', focus: 'Pecs, épaules, triceps', slots: [
    ['h_push', 'M', 0], ['v_push', 'S', 0], ['h_push', 'S', 1], ['chest_iso', 'A', 0], ['lat_delt', 'A', 0], ['triceps', 'A', 0]] },
  pull: { name: 'Dos & biceps', focus: 'Dos, arrière d\'épaule, biceps', slots: [
    ['v_pull', 'M', 0], ['h_pull', 'S', 0], ['h_pull', 'S', 1], ['rear_delt', 'A', 0], ['biceps', 'A', 0], ['biceps', 'A', 1]] },
  legs: { name: 'Jambes complètes', focus: 'Quadriceps, ischios, fessiers, mollets', slots: [
    ['squat', 'M', 0], ['hinge', 'S', 1], ['lunge', 'S', 0], ['knee_flexion', 'A', 0], ['calves', 'A', 0], ['core', 'A', 0]] },
  // v0.24 : contenu calculé (K.program.rappelFor) : séance manquée de la semaine, sinon muscles en retard.
  rappel: { name: 'Rappel', focus: 'Ce qui manque à ta semaine', slots: [] }
};

/* Anciens noms (avant v0.13.7) → modèle : pour renommer les programmes déjà créés. */
const OLD_NAMES = {"Full body A": "full_a", "Full body B": "full_b", "Full body C": "full_c", "Haut du corps A": "upper_a", "Haut du corps B": "upper_b", "Bas du corps A": "lower_a", "Bas du corps B": "lower_b", "Poussée": "push", "Tirage": "pull", "Jambes": "legs"};

/* Organisation de la semaine selon la fréquence. */
const SPLITS = {
  2: { days: ['full_a', 'full_b'], why: '2 séances full body : chaque muscle est travaillé 2 fois par semaine, le minimum conseillé pour progresser.' },
  3: { days: ['full_a', 'full_b', 'full_c'], why: '3 full body : chaque muscle 3 fois par semaine avec peu de séances. Très efficace, surtout les premières années.' },
  4: { days: ['upper_a', 'lower_a', 'upper_b', 'lower_b'], why: 'Haut / Bas du corps × 2 : chaque muscle 2 fois par semaine, avec un bon temps de récupération entre les séances.' },
  5: { days: ['upper_a', 'lower_a', 'push', 'pull', 'legs'], why: 'Haut / Bas puis Poussée / Tirage / Jambes : chaque muscle 2 fois par semaine avec un volume élevé.' },
  6: { days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], why: 'Poussée / Tirage / Jambes × 2 : gros volume. Demande un bon sommeil et une alimentation suffisante pour récupérer.' }
};

/* Type de programme choisi (prefs.split) : séances possibles selon le nombre de jours.
   « auto » = SPLITS ci-dessus. Une combinaison absente est grisée, avec la raison. */
const HP_TXT = 'pecs, dos, épaules et bras 2 fois par semaine, jambes en 1 séance complète. Les jambes progressent moins vite qu\'avec 2 séances.';
const HP_AUTO = 'Auto, avec tes priorités en haut du corps : ' + HP_TXT;
const SPLIT_TYPES = {
  full: { label: 'Corps entier', days: {
    2: ['full_a', 'full_b'], 3: ['full_a', 'full_b', 'full_c'], 4: ['full_a', 'full_b', 'full_c', 'full_a'] },
    why: 'Corps entier : chaque séance travaille tout le corps, chaque muscle revient plusieurs fois par semaine.',
    no: 'Au-delà de 4 jours, le corps entier chaque jour laisse trop peu de récupération.' },
  haut_bas: { label: 'Haut / bas', days: {
    2: ['upper_a', 'lower_a'], 4: ['upper_a', 'lower_a', 'upper_b', 'lower_b'], 6: ['upper_a', 'lower_a', 'upper_b', 'lower_b', 'upper_a', 'lower_a'] },
    why: 'Haut / bas du corps en alternance : bonne récupération entre deux séances du même muscle.',
    no: 'Haut / bas demande un nombre pair de jours (2, 4 ou 6).' },
  haut_plus: { label: 'Haut du corps en priorité', days: {
    4: ['upper_a', 'legs', 'push', 'pull'] },
    why: 'Haut du corps en priorité : ' + HP_TXT,
    no: 'Haut du corps en priorité se fait sur 4 jours.' },
  ppl: { label: 'Poussée / tirage / jambes', days: {
    3: ['push', 'pull', 'legs'], 4: ['legs', 'push', 'pull', 'rappel'], /* v0.25 : jambes en début de semaine, le rappel peut les retravailler */ 5: ['push', 'pull', 'legs', 'upper_a', 'lower_a'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] },
    why: 'Poussée / tirage / jambes : séances ciblées et volume élevé par muscle.',
    no: 'Poussée / tirage / jambes se fait sur 3 à 6 jours.' }
};
const SPLIT_NOTE = { 'haut_bas|2': ' Avec 2 jours, chaque muscle n\'est travaillé qu\'une fois par semaine : moins efficace que le corps entier.',
  'ppl|3': ' Avec 3 jours, chaque muscle n\'est travaillé qu\'une fois par semaine : moins efficace que le corps entier.',
  'ppl|4': ' Le 4e jour est un rappel : la séance manquée de la semaine, sinon les muscles en retard.',
  'ppl|5': ' Puis une séance haut du corps et une séance bas du corps : chaque muscle 2 fois par semaine.' };

/* Jours conseillés dans la semaine (0 = lundi). */
const WEEKDAYS = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'];
const DAY_PLACEMENT = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const LEG_TPL = /^(full|lower|legs)/;
/* Muscles du haut du corps : si toutes les priorités en font partie, « Auto » sur 4 jours
   passe à « Haut du corps en priorité » (1 séance jambes au lieu de 2). */
const UPPER = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'trapezes', 'avant_bras'];

/* Repos : multiplicateur selon la préférence. Matériel préféré : bonus de score. */
const REST_MULT = { court: 0.75, normal: 1, long: 1.25 };

/* v0.24 : équilibrage des séries par muscle et par semaine (muscle secondaire = ½ série).
   Repères : ~10 séries ou plus par muscle, gains décroissants au-delà de ~20
   (Schoenfeld 2017, Pelland 2024). Seulement pour les objectifs « muscle ». */
const BAL_STYLES = ['hypertrophie', 'powerbuilding', 'perte_gras', 'calisthenie'];
const BAL_MUSCLES = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers'];
const VOL_MIN = { debutant: 8, intermediaire: 10, avance: 12 };
const VOL_MAX = { debutant: 20, intermediaire: 20, avance: 22 };
const LOWER = ['quadriceps', 'ischios', 'fessiers', 'mollets', 'adducteurs'];

/* v0.25 : règles « carrées » (audit du moteur sur 17 000 profils, docs/AUDIT_MOTEUR.md).
   - 60 ans et plus : pas de sauts ni de réceptions (le travail de puissance reste, sans impact :
     lancer de médecine-ball, swing). Au moins 1 répétition en réserve (2 sur les principaux).
   - Moins de 18 ans : au moins 6 répétitions sur les exercices chargés, au moins 1 répétition en réserve
     (2 sur les principaux). Repères : NSCA, position sur l'entraînement des jeunes (2009, mise à jour 2016).
   - Débutant : jamais à l'échec (RIR 1 au minimum, même en Heavy Duty).
   - Plafonds : 12 séries d'un muscle par séance, 28 séries par séance, 24 séries d'un muscle prioritaire
     par semaine (au-delà, gains incertains et récupération difficile : Pelland 2024, Remmert 2023).
   - Rapports entre muscles (usage des coachs, preuves faibles) : au moins autant de tirage que de poussée
     (0,9), ischios au moins à 60 % des quadriceps.
   - Gainage au moins une fois par semaine. */
const IMPACT = ['squat_saute', 'box_jump', 'broad_jump', 'pompes_explosives', 'bonds_patineur', 'burpee'];
const DAY_CAP = 12, DAY_CAP_PRI = 14, SESSION_CAP = 28, PRI_MAX = 24;
const RATIOS = [['dos', 'pecs', 0.9, 0.7], ['ischios', 'quadriceps', 0.6, 0.5]];
const LEG_PAT = /^(squat|lunge|hinge|knee_flexion|knee_ext|hip_iso|calves)$/;

/* v0.24 : répétitions choisies (p.prefs.reps) par rôle [min, max]. 'auto' = selon l'objectif. */
const REPS = {
  lourd: { M: [4, 6], S: [6, 8], A: [8, 12] },
  moyen: { M: [6, 10], S: [8, 12], A: [10, 15] },
  leger: { M: [10, 15], S: [12, 15], A: [15, 20] },
  mixte: { M: [5, 8], S: [8, 12], A: [12, 20] }
};
/* Repos réglable par type d'exercice (secondes). */
const REST_CHOICES = { M: [90, 120, 150, 180, 210, 240, 300], S: [60, 90, 120, 150, 180], A: [30, 45, 60, 75, 90, 120] };
const PREF_VALUES = { split: ['auto', 'full', 'haut_bas', 'haut_plus', 'ppl'], supersets: ['auto', 'oui', 'non'], rest: ['court', 'normal', 'long'], tools: ['auto', 'libre', 'machines'], reps: ['auto', 'lourd', 'moyen', 'leger', 'mixte'] };

/* Si aucun exercice n'existe pour un mouvement avec ce matériel, on se rabat sur un mouvement proche. */
const FALLBACK = {
  knee_ext: ['lunge', 'squat'], knee_flexion: ['hinge'], hinge: ['knee_flexion', 'hip_iso'], chest_iso: ['h_push'], v_pull: ['h_pull'],
  rear_delt: ['h_pull'], carry: ['core'], power: ['squat'], calves: [], lat_delt: ['v_push'], hip_iso: ['hinge']
};

/* Séries × répétitions selon l'objectif. [séries, repsMin, repsMax, repos (s), RIR] */
const SCHEMES = {
  hypertrophie:  { M: [4, 6, 10, 150, '1-2'], S: [3, 8, 12, 120, '1-2'], A: [3, 10, 15, 75, '0-1'], power: [3, 3, 5, 120, '3+'] },
  powerbuilding: { M: [4, 3, 6, 180, '2'],    S: [3, 6, 10, 120, '1-2'], A: [3, 10, 15, 75, '1'],   power: [3, 3, 5, 120, '3+'] },
  force:         { M: [5, 5, 5, 210, '2'],    S: [3, 5, 8, 150, '2'],    A: [2, 8, 12, 90, '2'],    power: [3, 3, 5, 120, '3+'] },
  heavyduty:     { M: [2, 6, 10, 180, '0'],   S: [1, 8, 12, 150, '0'],   A: [1, 10, 15, 120, '0'],  power: [2, 3, 5, 120, '3+'] },
  perte_gras:    { M: [3, 8, 12, 90, '2'],    S: [3, 10, 15, 75, '1-2'], A: [2, 12, 20, 45, '1'],   power: [3, 5, 8, 60, '3+'] },
  calisthenie:   { M: [4, 5, 10, 120, '1-2'], S: [3, 8, 15, 90, '1-2'],  A: [3, 10, 20, 60, '1'],   power: [3, 3, 6, 90, '3+'] },
  athletique:    { M: [4, 3, 6, 180, '2'],    S: [3, 6, 10, 120, '2'],   A: [2, 10, 12, 75, '1-2'], power: [4, 3, 5, 120, '3+'] },
  longevite:     { M: [3, 8, 12, 120, '2-3'], S: [3, 10, 12, 90, '2-3'], A: [2, 12, 15, 60, '2'],   power: [2, 3, 5, 90, '3+'] }
};

/* Durées pour les exercices en secondes (gainage, portés). */
const TIMED = { M: [30, 45], S: [30, 45], A: [20, 40], power: [20, 30] };

const STYLE_WHY = {
  hypertrophie: 'Objectif volume musculaire : 6 à 15 répétitions, proche de l\'échec, assez de séries par muscle. La charge augmente dès que tu dépasses le haut de la fourchette.',
  powerbuilding: 'Force + muscle : les mouvements principaux en charges lourdes (3-6 reps), le reste en volume pour l\'hypertrophie.',
  force: 'Force pure : 5 séries de 5 sur les gros mouvements, repos longs, technique avant tout. Les accessoires servent à renforcer les points faibles.',
  heavyduty: 'Haute intensité, volume bas : peu de séries, mais chacune menée jusqu\'à l\'échec avec une technique parfaite. Les machines sont privilégiées car plus sûres à l\'échec.',
  perte_gras: 'Perte de gras : garder des charges sérieuses pour conserver le muscle, repos plus courts pour la densité. C\'est surtout l\'alimentation qui fait baisser le gras.',
  calisthenie: 'Poids du corps : progression par variantes plus difficiles (pompes → pompes déclinées → archer…) plutôt que par ajout de charge.',
  athletique: 'Explosivité : les sauts se font en début de séance, frais, à vitesse maximale et sans aller à l\'échec. Ensuite force sur les gros mouvements.',
  longevite: 'Santé et articulations : amplitude complète, charges modérées, 2 à 3 répétitions en réserve, mouvements stables, travail du gainage et du haut du dos.'
};

/* Douleurs : exercices écartés par précaution (charge forte sur l'articulation,
   amplitude extrême ou appui sur la zone). Ce n'est pas un diagnostic : une
   douleur qui dure plus de 2 semaines ou qui augmente se montre à un médecin
   ou un kiné. */
const PAINS = {
  // Zones douloureuses
  nuque: { group: 'zone', label: 'Cou / nuque', risky: ['squat_barre', 'hspu', 'pike_pushup', 'dm_barre', 'squat_smith', 'good_morning', 'shrug_barre', 'push_press', 'hspu_libre', 'pike_pieds_sureleves', 'split_squat_smith', 'bulgare_smith', 'fentes_smith', 'dragon_flag'],
    tip: 'Tête dans l\'axe du dos, pas de barre posée sur la nuque (goblet squat, presse, haltères à la place), pas de position tête en bas.' },
  epaule: { group: 'zone', label: 'Épaule', risky: ['dm_barre', 'dm_halteres', 'shoulder_press', 'hspu', 'pike_pushup', 'dips', 'dips_banc', 'dc_barre', 'dc_incline_barre', 'ecarte_h', 'pompes_archer', 'ext_nuque_h', 'barre_front', 'dc_smith', 'dc_decline_barre', 'dips_lestes', 'dips_assistes', 'pompes_typewriter', 'arnold_press', 'dm_halteres_debout', 'push_press', 'pike_pieds_sureleves', 'hspu_libre', 'tirage_menton', 'barre_front_h', 'ext_nuque_1bras', 'tractions_commando', 'tractions_lestees', 'pompes_explosives', 'burpee', 'battle_ropes'],
    tip: 'Prise neutre (paumes face à face), machines guidées, amplitude sans douleur. Évite de pousser au-dessus de la tête.' },
  coude: { group: 'zone', label: 'Coude', risky: ['barre_front', 'ext_nuque_h', 'dips', 'dips_banc', 'pompes_serrees', 'curl_barre', 'chin_up', 'pompes_archer', 'dips_lestes', 'dips_assistes', 'barre_front_h', 'ext_nuque_1bras', 'dc_serre', 'chin_up_lestees', 'drag_curl', 'curl_inverse', 'spider_curl'],
    tip: 'Poulies et haltères plutôt que barre droite, tempo contrôlé, pas de verrouillage brutal des bras.' },
  poignet: { group: 'zone', label: 'Poignet', risky: ['front_squat', 'pompes', 'pompes_declinees', 'pompes_archer', 'pompes_serrees', 'pike_pushup', 'hspu', 'curl_barre', 'dips_banc', 'ab_wheel', 'pompes_inclinees', 'pompes_genoux', 'pompes_larges', 'pompes_lestees', 'pompes_typewriter', 'pompes_explosives', 'pike_pieds_sureleves', 'hspu_libre', 'dc_serre', 'curl_inverse', 'curl_poignets', 'extension_poignets', 'planche_touches', 'mountain_climber', 'burpee', 'l_sit', 'push_press', 'squat_landmine'],
    tip: 'Poignets dans l\'axe de l\'avant-bras ; pour les pompes, poignées ou haltères au sol.' },
  dos: { group: 'zone', label: 'Bas du dos', risky: ['sdt', 'squat_barre', 'front_squat', 'rowing_barre', 'sdt_roumain', 'dm_barre', 'swing', 'box_jump', 'squat_saute', 'releve_jambes', 'ab_wheel', 'farmer', 'sdt_trap_bar', 'sdt_sumo', 'sdt_sumo_h', 'rack_pull', 'good_morning', 'sdt_roumain_kb', 'sdt_roumain_landmine', 'sdt_roumain_smith', 'rowing_pendlay', 'rowing_t_bar', 'rowing_2_halteres', 'dm_halteres_debout', 'push_press', 'swing_kb', 'reverse_hyper', 'superman', 'releve_genoux', 'releve_jambes_sol', 'v_up', 'dragon_flag', 'sit_up_decline', 'russian_twist', 'burpee', 'bonds_patineur'],
    tip: 'Exercices avec appui (machine, banc), gainage, charges raisonnables. Le mouvement doux aide souvent plus que le repos complet.' },
  hanche: { group: 'zone', label: 'Hanche', risky: ['pistol_assiste', 'bulgare_h', 'bulgare_pdc', 'fentes_marchees', 'fentes_pdc', 'squat_saute', 'box_jump', 'broad_jump', 'front_squat', 'squat_cosaque', 'fentes_laterales', 'fentes_croisees', 'fentes_deficit', 'split_squat_sureleve', 'pistol', 'squat_crevette', 'bulgare_smith', 'sissy_squat', 'bonds_patineur', 'burpee', 'copenhague'],
    tip: 'Amplitude sans douleur (squat moins profond si besoin), pas de sauts. Pont fessier, presse et leg curl restent en général bien tolérés.' },
  genou: { group: 'zone', label: 'Genou', risky: ['pistol_assiste', 'fentes_marchees', 'fentes_pdc', 'bulgare_h', 'bulgare_pdc', 'squat_saute', 'box_jump', 'broad_jump', 'leg_ext', 'hack_squat', 'front_squat', 'nordic', 'pistol', 'squat_crevette', 'sissy_squat', 'squat_cosaque', 'fentes_deficit', 'fentes_croisees', 'split_squat_sureleve', 'bulgare_smith', 'step_down', 'squat_box_1jambe', 'goblet_talons', 'chaise', 'bonds_patineur', 'burpee'],
    tip: 'Amplitude sans douleur, pas de sauts. Les exercices de hanche (hip thrust, leg curl) restent possibles.' },
  cheville: { group: 'zone', label: 'Cheville / Achille', risky: ['squat_saute', 'box_jump', 'broad_jump', 'fentes_marchees', 'pistol_assiste', 'bonds_patineur', 'burpee', 'pistol', 'squat_crevette', 'sissy_squat', 'fentes_deficit', 'squat_cosaque'],
    tip: 'Pas de sauts ni de réceptions. Les montées sur pointes lentes et contrôlées sont souvent utiles pour le tendon d\'Achille : à doser avec un kiné.' },
  // Problèmes de santé
  scoliose: { group: 'cond', label: 'Scoliose', risky: ['sdt', 'squat_barre', 'front_squat', 'dm_barre', 'rowing_barre', 'sdt_trap_bar', 'sdt_sumo', 'rack_pull', 'good_morning', 'rowing_pendlay', 'push_press', 'squat_smith'],
    tip: 'Le renforcement est utile (dos, fessiers, gainage). Par précaution, les charges lourdes sur barre qui compriment la colonne sont remplacées par des versions avec appui (presse, machines, haltères) ; le travail sur un côté à la fois aide à équilibrer. Avis d\'un kiné formé à la scoliose si la courbe est importante, douloureuse ou évolue.' },
  hernie: { group: 'cond', label: 'Hernie discale / sciatique', risky: ['sdt', 'sdt_roumain', 'sdt_roumain_h', 'rdl_1jambe', 'squat_barre', 'front_squat', 'hack_squat', 'presse', 'rowing_barre', 'dm_barre', 'swing', 'box_jump', 'squat_saute', 'broad_jump', 'releve_jambes', 'crunch_poulie', 'ab_wheel', 'extension_lombaire', 'farmer', 'sdt_trap_bar', 'sdt_sumo', 'sdt_sumo_h', 'rack_pull', 'good_morning', 'sdt_roumain_kb', 'sdt_roumain_landmine', 'sdt_roumain_smith', 'rowing_pendlay', 'rowing_t_bar', 'rowing_2_halteres', 'squat_smith', 'belt_squat', 'push_press', 'swing_kb', 'reverse_hyper', 'superman', 'extension_fessiers', 'releve_genoux', 'releve_jambes_sol', 'v_up', 'dragon_flag', 'sit_up_decline', 'crunch', 'crunch_leste', 'crunch_velo', 'russian_twist', 'burpee', 'bonds_patineur'],
    tip: 'Dos neutre, gainage sans flexion (planche, dead bug, Pallof), machines avec appui, marche. Stoppe un exercice si la douleur descend dans la jambe. Urgences si perte de force dans une jambe, engourdissement du bassin ou trouble pour uriner.' },
  hernie_abdo: { group: 'cond', label: 'Hernie abdominale / inguinale', risky: ['sdt', 'squat_barre', 'front_squat', 'presse', 'hack_squat', 'dm_barre', 'ab_wheel', 'releve_jambes', 'crunch_poulie', 'farmer', 'sdt_trap_bar', 'sdt_sumo', 'rack_pull', 'good_morning', 'squat_smith', 'belt_squat', 'push_press', 'releve_genoux', 'releve_jambes_sol', 'v_up', 'dragon_flag', 'sit_up_decline', 'crunch', 'crunch_leste', 'l_sit', 'hollow_hold'],
    tip: 'Souffle pendant l\'effort (pas de blocage de la respiration), charges modérées, pas d\'exercices qui poussent sur le ventre. Après une opération : délai indiqué par le chirurgien.' },
  tension: { group: 'cond', label: 'Tension artérielle élevée', risky: ['hspu', 'pike_pushup', 'hspu_libre', 'pike_pieds_sureleves', 'dragon_flag'],
    tip: 'La musculation aide à faire baisser la tension. Garde 2-3 répétitions en réserve, expire pendant l\'effort, pas de blocage respiratoire ni de tête en bas. Tension non contrôlée : avis du médecin avant de reprendre.' },
  osteoporose: { group: 'cond', label: 'Ostéoporose', risky: ['crunch_poulie', 'releve_jambes', 'ab_wheel', 'crunch', 'crunch_inverse', 'crunch_velo', 'crunch_leste', 'sit_up_decline', 'releve_genoux', 'releve_jambes_sol', 'v_up', 'russian_twist', 'dragon_flag', 'good_morning', 'woodchop_poulie', 'flexion_laterale', 'bonds_patineur', 'burpee'],
    tip: 'Les charges progressives renforcent les os : c\'est conseillé. Évite d\'enrouler le dos sous charge (crunchs, relevés de jambes) et les torsions ; gainage dos droit à la place. Progression encadrée au début.' }
};
const PAIN_GROUPS = [['zone', 'Douleurs'], ['cond', 'Problèmes de santé']];
const MINUTES = [30, 45, 60, 75, 90];

K.program = {
  WEEKDAYS, DAY_PLACEMENT, STYLE_WHY, PAINS, PAIN_GROUPS, MINUTES, REPS, REST_CHOICES, BAL_MUSCLES,
  /* Pastilles de choix des douleurs, rangées par groupe. chip(actif, texte, action) fourni par l'écran. */
  painChips(selected, chip, toggle, none) {
    return '<div class="chip-row">' + chip(!selected.length, 'Aucune', none) + '</div>'
      + PAIN_GROUPS.map((g) => '<div class="label-xs" style="margin:6px 0 4px;">' + g[1] + '</div><div class="chip-row">'
        + Object.keys(PAINS).filter((k) => PAINS[k].group === g[0]).map((k) => chip(selected.includes(k), K.ui.esc(PAINS[k].label), toggle(k))).join('') + '</div>').join('');
  },

  /* Préférences d'entraînement du profil (temps, douleurs, exercices aimés/évités). */
  normalizePrefs(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)) : []).filter((x, i, l) => l.indexOf(x) === i).slice(0, 40);
    const like = ids(r.like);
    const muscles = (K.MUSCLES && typeof K.MUSCLES === 'object') ? K.MUSCLES : {};
    const days = (Array.isArray(r.days) ? r.days : []).map(Number).filter((d, i, l) => Number.isInteger(d) && d >= 0 && d <= 6 && l.indexOf(d) === i).sort((a, b) => a - b);
    const pick = (k) => (PREF_VALUES[k].includes(r[k]) ? r[k] : PREF_VALUES[k][k === 'rest' ? 1 : 0]);
    return {
      minutes: MINUTES.includes(Number(r.minutes)) ? Number(r.minutes) : null,
      pains: (Array.isArray(r.pains) ? r.pains : []).filter((x, i, l) => PAINS[x] && l.indexOf(x) === i),
      like,
      avoid: ids(r.avoid).filter((x) => !like.includes(x)),
      // v0.15 : muscles prioritaires (2 max), jours fixes (2 à 6), type de programme, style.
      priority: (Array.isArray(r.priority) ? r.priority : []).filter((x, i, l) => Object.prototype.hasOwnProperty.call(muscles, x) && l.indexOf(x) === i).slice(0, 2),
      days: days.length >= 2 && days.length <= 6 ? days : [],
      split: pick('split'),
      supersets: pick('supersets'),
      rest: pick('rest'),
      tools: pick('tools'),
      // v0.24 : répétitions et repos par type d'exercice (null = auto).
      reps: pick('reps'),
      restM: REST_CHOICES.M.includes(Number(r.restM)) ? Number(r.restM) : null,
      restS: REST_CHOICES.S.includes(Number(r.restS)) ? Number(r.restS) : null,
      restA: REST_CHOICES.A.includes(Number(r.restA)) ? Number(r.restA) : null,
      done: !!r.done,
      warm: r.warm === 'off' ? 'off' : 'auto', // v0.18.0 : échauffement ouvert au démarrage
      // v0.15.2 (lot C) : matériel maison, records connus, sport, métier, cardio (vides par défaut).
      ...(K.perso ? K.perso.normalize(r) : {})
    };
  },

  /* Types de programme possibles pour un nombre de jours : [{id, label, ok, why}]. */
  splitOptions(freq, priority) {
    freq = Number(freq);
    const hp = freq === 4 && Array.isArray(priority) && priority.length > 0 && priority.every((m) => UPPER.includes(m));
    return [{ id: 'auto', label: 'Auto', ok: true, why: hp ? HP_AUTO : (SPLITS[freq] || SPLITS[4]).why }].concat(Object.keys(SPLIT_TYPES).map((id) => {
      const t = SPLIT_TYPES[id];
      const ok = !!t.days[freq];
      return { id, label: t.label, ok, why: ok ? t.why + (SPLIT_NOTE[id + '|' + freq] || '') : t.no };
    }));
  },
  /* Modèles de séance et explication pour ce profil (type choisi s'il est possible, sinon auto). */
  upperAuto(p) {
    const pr = this.prefs(p);
    return pr.split === 'auto' && Number(p.freq) === 4 && pr.priority.length > 0 && pr.priority.every((m) => UPPER.includes(m));
  },
  splitFor(p) {
    const pr = this.prefs(p);
    const t = SPLIT_TYPES[this.upperAuto(p) ? 'haut_plus' : pr.split];
    if (t && t.days[p.freq]) return { days: t.days[p.freq], why: this.upperAuto(p) ? HP_AUTO : t.why + (SPLIT_NOTE[pr.split + '|' + p.freq] || '') };
    return SPLITS[p.freq] || SPLITS[4];
  },

  /* Jours de la semaine des séances. Jours fixes choisis : on répartit les séances
     pour espacer au maximum les séances de jambes (et éviter deux fois le même
     modèle à la suite). Sinon : placement conseillé habituel. */
  placeDays(templates, chosen, sport) {
    const n = templates.length;
    sport = Array.isArray(sport) ? sport : [];
    const fixed = Array.isArray(chosen) && chosen.length === n;
    // Sans jours choisis ni sport « jambes » : placement conseillé habituel (inchangé).
    if (!fixed && !sport.length) return { order: templates.map((_, i) => i), weekdays: (DAY_PLACEMENT[n] || DAY_PLACEMENT[4]).slice(0, n) };
    const fam = (t) => (LEG_TPL.test(t) ? 'legs' : t.replace(/_[ab]$/, ''));
    const cost = (perm) => {
      let c = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const gap = (chosen[j] - chosen[i] + 7) % 7 || 7;
        const a = templates[perm[i]], b = templates[perm[j]];
        if (gap === 1) {
          if (LEG_TPL.test(a) && LEG_TPL.test(b)) c += 10;
          else if (fam(a) === fam(b)) c += 4;
          else if (/^upper/.test(a) && /^(push|pull)$/.test(b) || /^upper/.test(b) && /^(push|pull)$/.test(a)) c += 3;
          else if (!LEG_TPL.test(a) && !LEG_TPL.test(b)) c += 1;
        } else if (gap === 2 && LEG_TPL.test(a) && LEG_TPL.test(b)) c += 2;
        // v0.24 : le rappel se place en fin de semaine (il complète ce qui manque).
        if (i === n - 1 && templates.includes('rappel') && templates[perm[i]] !== 'rappel') c += 20;
        // v0.25 : rappel collé à la séance jambes = rappel sans jambes (jambes 1 seule fois dans la semaine).
        if (gap === 1 && (a === 'rappel' && LEG_TPL.test(b) || b === 'rappel' && LEG_TPL.test(a))) c += 6;
        // Sport « jambes » le lendemain d'une séance de jambes (ou le jour même) : à éviter.
        if (sport.length && LEG_TPL.test(templates[perm[i]])) {
          if (sport.includes((chosen[i] + 1) % 7)) c += 8;
          if (sport.includes(chosen[i])) c += 3;
        }
      }
      return c;
    };
    let best = null, bestCost = Infinity;
    const perm = [], usedIdx = new Array(n).fill(false);
    const walk = () => {
      if (perm.length === n) { const c = cost(perm); if (c < bestCost) { bestCost = c; best = perm.slice(); } return; }
      for (let i = 0; i < n; i++) {
        if (usedIdx[i]) continue;
        // Deux modèles identiques : un seul ordre suffit (le 1er avant le 2e).
        if (templates.slice(0, i).some((t, k) => t === templates[i] && !usedIdx[k])) continue;
        usedIdx[i] = true; perm.push(i); walk(); perm.pop(); usedIdx[i] = false;
      }
    };
    if (fixed) { walk(); return { order: best, weekdays: chosen.slice() }; }
    // Sport « jambes » sans jours fixes (v0.25) : on essaie toutes les semaines possibles sans les jours
    // de sport et on garde celle qui évite le mieux les jambes la veille du sport et les jours collés.
    const def = (DAY_PLACEMENT[n] || DAY_PLACEMENT[4]).slice(0, n);
    const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !sport.includes(d));
    const sets = [];
    const comb = (start, acc) => { if (acc.length === n) { sets.push(acc.slice()); return; } for (let i = start; i < free.length; i++) comb(i + 1, acc.concat(free[i])); };
    if (free.length >= n) comb(0, []); else sets.push(def);
    let pick = null, pickCost = Infinity;
    sets.forEach((cand) => {
      chosen = cand; best = null; bestCost = Infinity; walk();
      const gaps = cand.map((d, i) => ((cand[(i + 1) % n] - d + 7) % 7) || 7);
      const total = bestCost + gaps.filter((g) => g === 1).length * 1.5 + (cand.join() === def.join() ? 0 : 0.5);
      if (total < pickCost) { pickCost = total; pick = { order: best, weekdays: cand.slice() }; }
    });
    return pick;
  },
  /* n jours parmi ceux proposés, le plus espacés possible (premier jour fixé au plus tôt). */
  spread(free, n) {
    let best = free.slice(0, n), bestGap = -1;
    const pick = (start, acc) => {
      if (acc.length === n) {
        const gaps = acc.map((d, i) => ((acc[(i + 1) % n] - d + 7) % 7) || 7);
        const g = Math.min(...gaps) * 10 - Math.max(...gaps);
        if (g > bestGap) { bestGap = g; best = acc.slice(); }
        return;
      }
      for (let i = start; i < free.length; i++) pick(i + 1, acc.concat(free[i]));
    };
    pick(0, []);
    return best;
  },
  prefs(p) { return this.normalizePrefs(p && p.prefs); },
  /* Exercices écartés pour ce profil (douleurs + évités). */
  blocked(p) {
    const pr = this.prefs(p);
    const set = new Set(pr.avoid);
    pr.pains.forEach((k) => PAINS[k].risky.forEach((id) => set.add(id)));
    if (this.senior(p)) IMPACT.forEach((id) => set.add(id)); // v0.25
    return set;
  },
  /* v0.25 : tranches d'âge qui changent les règles. */
  senior(p) { return !!p && Number(p.age) >= 60; },
  teen(p) { return !!p && Number(p.age) > 0 && Number(p.age) < 18; },
  /* Répétitions minimum sur un exercice chargé (cycles, phase intensité). */
  repFloor(p) { return this.teen(p) ? 6 : 3; },
  /* RIR au moins n : « 0 » → « 1 », « 0-1 » → « 1 », « 1-2 » → « 2 » (n = 2). « 3+ » ne bouge pas. */
  rirAtLeast(rir, n) {
    const r = String(rir == null ? '' : rir);
    if (!/^\d+(-\d+)?$/.test(r)) return r;
    const [a, b] = r.split('-').map(Number);
    const lo = Math.max(a, n), hi = Math.max(b == null ? lo : b, lo);
    return lo === hi ? String(lo) : lo + '-' + hi;
  },
  /* Règles de sécurité sur un exercice (programme ou séance) : modifie it, renvoie true si changé. */
  safeItem(p, it) {
    const before = [it.min, it.max, it.rir].join();
    const main = it.role === 'M';
    if (p.level === 'debutant' || this.teen(p) || this.senior(p)) it.rir = this.rirAtLeast(it.rir, (this.teen(p) || this.senior(p)) && main ? 2 : 1);
    if (this.teen(p) && it.unit !== 's' && it.role !== 'power' && it.min < 6) {
      const w = Math.max(2, it.max - it.min);
      it.min = 6; it.max = Math.max(it.max, 6 + w);
    }
    return before !== [it.min, it.max, it.rir].join();
  },

  /* Signature des réglages : si elle change, le programme n'est plus à jour.
     Douleurs et exercices évités/aimés n'y entrent que s'il y en a : les
     programmes existants ne sont pas marqués « à mettre à jour » sans raison. */
  basis(p) {
    const b = [p.style, p.level, p.freq, p.equip].join('|');
    const pr = this.prefs(p);
    const extra = [pr.pains.slice().sort().join(','), pr.avoid.slice().sort().join(','), pr.like.slice().sort().join(',')];
    let out = extra.some(Boolean) ? b + '|' + extra.join('|') : b;
    // v0.15 : seulement les réglages qui ne sont pas « auto » (signature inchangée sinon).
    const v15 = [pr.priority.slice().sort().join(','), pr.days.length === Number(p.freq) ? pr.days.join(',') : '',
      pr.split !== 'auto' ? pr.split : '', pr.rest !== 'normal' ? pr.rest : '', pr.tools !== 'auto' ? pr.tools : ''];
    if (v15.some(Boolean)) out += '|v15:' + v15.join('|');
    // v0.19 : Auto + priorités du haut du corps sur 4 jours = autre organisation.
    if (this.upperAuto(p)) out += '|hp';
    // v0.24 : répétitions / repos par type (rien si réglés sur auto).
    if (pr.reps !== 'auto' || pr.restM || pr.restS || pr.restA) out += '|v24:' + [pr.reps, pr.restM || '', pr.restS || '', pr.restA || ''].join(',');
    // v0.15.2 : matériel, sport « jambes », métier physique (rien si non réglé).
    const c = K.perso ? K.perso.basis(p, pr) : '';
    if (c) out += '|c:' + c;
    return out;
  },

  allowedEq(p) {
    if (p.style === 'calisthenie') return ['P'];
    // Matériel précisé à la maison : il fait foi (poids du corps + haltères/barre, kettlebell si coché).
    if (K.perso && K.perso.hasGear(p)) return ['P', 'H'];
    if (p.equip === 'poids_corps') return ['P'];
    if (p.equip === 'halteres_banc') return ['P', 'H'];
    return ['P', 'H', 'M'];
  },

  /* L'exercice est-il possible avec le matériel du profil ? (type de salle + matériel précisé à la maison) */
  eqOk(ex, p, eq) {
    if (ex && ex.own) return true; // exercice créé par la personne : elle a le matériel
    eq = eq || this.allowedEq(p);
    if (!K.perso || !K.perso.hasGear(p)) return eq.includes(ex.eq);
    const kb = ex.k === 'kettlebell' && p.style !== 'calisthenie';
    return (eq.includes(ex.eq) || kb) && K.perso.gearOk(ex, p);
  },

  /* Note un exercice pour ce profil et ce rôle. Plus c'est haut, mieux c'est. */
  score(ex, p, role) {
    let s = 0;
    const main = role === 'M' || role === 'power';
    const free = ex.k === 'barre' || ex.k === 'halteres' || ex.k === 'kettlebell';
    const machine = ex.k === 'machine' || ex.k === 'poulie';
    switch (p.style) {
      case 'force': case 'powerbuilding':
        if (main && ex.k === 'barre') s += 4;
        if (main && ex.k === 'halteres') s += 1;
        if (!main && machine) s += 1;
        break;
      case 'athletique':
        if (main && ex.k === 'barre') s += 3;
        if (free) s += 1;
        break;
      case 'hypertrophie':
        if (main && free) s += 1;
        if (!main && machine) s += 2;
        if (ex.k === 'pdc' && p.equip === 'salle_complete' && ex.p !== 'v_pull' && ex.p !== 'core') s -= 1;
        break;
      case 'heavyduty':
        if (machine) s += 3;
        if (ex.k === 'barre') s -= 1;
        break;
      case 'perte_gras':
        if (free) s += 1;
        if (!main && machine) s += 1;
        break;
      case 'calisthenie':
        if (ex.k === 'pdc') s += 2;
        break;
      case 'longevite':
        if (ex.s >= 3) s -= 5;
        if (ex.k === 'barre') s -= 1;
        if (ex.k === 'halteres' || ex.k === 'kettlebell' || machine) s += 1;
        break;
    }
    if (ex.rare) s -= 1.5; // matériel peu courant (trap bar, landmine…) : seulement si rien d'équivalent
    if (main && ex.lim && p.level !== 'debutant' && p.style !== 'calisthenie') s -= 2;
    if (p.level === 'debutant') { s -= (ex.s === 3 ? 4 : ex.s === 2 ? 1 : 0); if (machine) s += 1; }
    if (p.level === 'intermediaire' && ex.s === 3) s -= 1;
    if (p.level === 'avance' && main && ex.s >= 2) s += 0.5;
    if (p.prefs && Array.isArray(p.prefs.like) && p.prefs.like.includes(ex.id)) s += 3;
    // Matériel préféré (réglage) : léger bonus, le style garde la main.
    const tools = p.prefs && p.prefs.tools;
    if (tools === 'libre' && free) s += main ? 1 : 1.5;
    if (tools === 'machines' && machine) s += main ? 1 : 1.5;
    return s;
  },

  /* Exercices possibles pour un mouvement, triés du plus adapté au moins adapté. */
  candidates(pattern, p, role, withOwn) {
    const eq = this.allowedEq(p);
    const no = this.blocked(p);
    const list = K.EXERCISES
      .map((ex, i) => ({ ex, i }))
      .filter((o) => o.ex.p === pattern && this.eqOk(o.ex, p, eq) && !no.has(o.ex.id))
      // Débutant : jamais d'exercice très technique (pistol, sissy squat…) ; on se rabat sur un mouvement proche.
      .filter((o) => p.level !== 'debutant' || o.ex.s < 3);
    list.sort((a, b) => (this.score(b.ex, p, role) - this.score(a.ex, p, role)) || (a.i - b.i));
    // v0.30 : listes à choisir soi-même : ses exercices créés d'abord. Jamais dans le choix automatique.
    const own = withOwn && K.myEx ? K.myEx.forPattern(p, pattern).filter((e) => !no.has(e.id)) : [];
    return own.concat(list.map((o) => o.ex));
  },

  scheme(p, role, ex) {
    const base = (SCHEMES[p.style] || SCHEMES.hypertrophie)[role];
    let [sets, min, max, rest, rir] = base;
    if (p.style !== 'heavyduty') {
      if (p.level === 'debutant' && (role === 'M' || role === 'S')) sets = Math.max(2, sets - 1);
      // Métier physique : pas de série d'accessoire en plus (la récupération est déjà entamée au travail).
      if (p.level === 'avance' && role === 'A' && !(K.perso && this.prefs(p).job === 'physique')) sets += 1;
    }
    if (p.level === 'debutant' && rir !== '0' && rir !== '3+') rir = rir.split('-').map((n) => Number(n) + 1).join('-');
    const unit = ex.u === 's' ? 's' : 'reps';
    if (unit === 's') { [min, max] = TIMED[role]; }
    const raw = p.prefs || {};
    // v0.24 : répétitions choisies (sauf explosif et exercices en secondes).
    const R = REPS[raw.reps];
    if (R && R[role] && unit === 'reps') [min, max] = R[role];
    const own = REST_CHOICES[role] && REST_CHOICES[role].includes(Number(raw['rest' + role])) ? Number(raw['rest' + role]) : 0;
    const mult = REST_MULT[raw.rest] || 1;
    if (own) rest = own;
    else if (mult !== 1) rest = Math.max(30, Math.round(rest * mult / 15) * 15);
    const out = { sets, min, max, rest, rir, unit };
    this.safeItem(p, Object.assign(out, { role }));
    delete out.role;
    return out;
  },

  /* Applique les spécificités d'un style au modèle de séance. */
  slotsFor(templateId, p) {
    let slots = DAY_TEMPLATES[templateId].slots.map((s) => s.slice());
    const legDay = /^(full|lower|legs)/.test(templateId);
    if (p.style === 'athletique' && legDay) slots.unshift(['power', 'power', 0]);
    if (p.style === 'longevite') {
      if (!slots.some((s) => s[0] === 'core')) slots.push(['core', 'A', 0]);
      if (legDay) slots.push(['carry', 'A', 0]);
    }
    if (p.style === 'heavyduty') {
      // Volume bas : on garde les principaux, les secondaires et un seul accessoire.
      let keptA = 0;
      slots = slots.filter((s) => s[1] !== 'A' || (keptA++ < 1));
    }
    return slots;
  },

  /* opts.shift (v0.23) : « Régénérer » décale le choix des secondaires et accessoires
     (sinon le même profil redonnait exactement le même programme). Les principaux ne bougent pas. */
  generate(p, opts) {
    const shift = Math.max(0, Math.floor(Number(opts && opts.shift) || 0));
    const split = this.splitFor(p);
    const pr = this.prefs(p);
    const place = this.placeDays(split.days, pr.days, K.perso ? K.perso.legSport(pr) : []);
    const templates = place.order.map((i) => split.days[i]);
    const seen = {}; // combien de fois chaque modèle de séance est déjà apparu (pour varier la 2e occurrence)
    const weekUsed = new Set(); // exercices déjà placés dans la semaine (pour varier les secondaires/accessoires)
    const built = [];
    const days = templates.map((templateId, dayIdx) => {
      const repeat = seen[templateId] || 0;
      seen[templateId] = repeat + 1;
      const tpl = DAY_TEMPLATES[templateId];
      const used = new Set();
      const exercises = [];
      this.slotsFor(templateId, p).forEach(([pattern, role, variant]) => {
        let pool = this.candidates(pattern, p, role);
        const fb = FALLBACK[pattern] || [];
        for (let i = 0; pool.filter((e) => !used.has(e.id)).length === 0 && i < fb.length; i++) {
          pool = this.candidates(fb[i], p, role);
        }
        pool = pool.filter((e) => !used.has(e.id));
        if (!pool.length) return; // rien de possible avec ce matériel : on saute l'emplacement
        // On écarte les exercices nettement moins adaptés (ex. pistol squat pour un débutant).
        const best = this.score(pool[0], p, role);
        pool = pool.filter((e) => this.score(e, p, role) >= best - 3);
        // Secondaires et accessoires : on évite de répéter un exercice déjà placé dans la semaine.
        // Les principaux, eux, peuvent revenir (c'est voulu en force : squat 2×/semaine…).
        if (role !== 'M') {
          const fresh = pool.filter((e) => !weekUsed.has(e.id));
          if (fresh.length) pool = fresh;
        } else {
          // v0.25 : pas le même exercice principal la veille ou le lendemain (articulations, variété).
          const wd = place.weekdays[dayIdx];
          const near = new Set();
          built.forEach((d) => { if (d.weekday != null && wd != null && [1, 6].includes((d.weekday - wd + 7) % 7)) d.exercises.forEach((x) => { if (x.role === 'M') near.add(x.exId); }); });
          const other = pool.filter((e) => !near.has(e.id));
          if (other.length && other.length < pool.length) pool = other;
        }
        const ex = pool[(variant + repeat + (role === 'M' ? 0 : shift)) % pool.length];
        used.add(ex.id);
        weekUsed.add(ex.id);
        exercises.push(Object.assign({ exId: ex.id, role }, this.scheme(p, role, ex)));
      });
      // Douleurs / exercices évités : si la séance s'est trop vidée, on la complète
      // avec des mouvements sans risque pour ces zones (dos, arrière d'épaule, gainage…).
      let adapted = false;
      if (exercises.length < 4 && (pr.pains.length || pr.avoid.length)) {
        for (const pattern of ['h_pull', 'rear_delt', 'core', 'hinge', 'knee_flexion', 'calves', 'v_pull', 'biceps', 'carry']) {
          if (exercises.length >= 4) break;
          const ex = this.candidates(pattern, p, 'A').find((e) => !used.has(e.id));
          if (!ex) continue;
          used.add(ex.id);
          weekUsed.add(ex.id);
          exercises.push(Object.assign({ exId: ex.id, role: 'A' }, this.scheme(p, 'A', ex)));
          adapted = true;
        }
      }
      const day = {
        id: 'd' + dayIdx,
        template: templateId,
        adapted: adapted || undefined,
        name: (p.dayNames && p.dayNames[templateId + (repeat ? '2' : '')]) || tpl.name + (repeat ? ' (bis)' : ''),
        nameKey: templateId + (repeat ? '2' : ''),
        focus: tpl.focus,
        weekday: place.weekdays[dayIdx],
        exercises
      };
      built.push(day);
      return day;
    });
    // v0.24 : équilibrage d'abord, puis les priorités s'ajoutent par-dessus.
    this.balance(p, days.filter((d) => d.template !== 'rappel'), weekUsed);
    const work = days.filter((d) => d.template !== 'rappel');
    if (pr.priority.length) this.applyPriority(p, work, pr.priority, weekUsed, split.days.join() === SPLIT_TYPES.haut_plus.days[4].join());
    // v0.25 : rapports entre muscles, gainage, plafonds par séance et par semaine.
    this.ratios(p, work, weekUsed);
    this.ensureCore(p, work, weekUsed);
    this.caps(p, work);
    // v0.24 : rappel enregistré = muscles les moins travaillés du reste de la semaine (recalculé chaque semaine).
    days.forEach((d) => { if (d.template === 'rappel') d.exercises = this.rappelFor(p, days, d, { sessions: [] }).exercises; });
    // v0.30.1 : rangement final (gros exercices d'abord, isolation, gainage à la fin).
    work.forEach((d) => { d.exercises = this.orderDay(d.exercises); });
    return {
      engine: K.ENGINE_VERSION,
      basis: this.basis(p),
      generatedAt: new Date().toISOString(),
      customized: false,
      shift: shift || undefined,
      why: split.why + (pr.priority.length ? ' Priorité : ' + pr.priority.map((m) => K.MUSCLES[m].toLowerCase()).join(' et ') + ' (séries en plus, placés tôt dans la séance).' : ''),
      days
    };
  },

  /* v0.30.1 : ordre des exercices d'une séance générée (ACSM 2009 ; Simão 2012 ; Nunes 2021) :
     explosif → poly-articulaires (principal d'abord) → isolation → gainage à la fin.
     Un exercice prioritaire d'isolation passe juste après le principal seulement s'il ne fatigue
     aucun muscle d'un poly-articulaire de la séance (ex. mollets oui, triceps avant développé non).
     Ordre d'origine gardé à rang égal. Ne sert qu'aux programmes générés, jamais aux séances faites à la main. */
  orderDay(items) {
    if (!Array.isArray(items) || items.length < 2) return items;
    const exOf = (it) => K.exById[it.exId];
    const group = (it) => {
      const ex = exOf(it);
      if (it.role === 'power' || (ex && ex.p === 'power')) return 0;
      if (!ex) return 2;
      if (MULTI_PAT.includes(ex.p)) return 1;
      return ex.p === 'core' ? 3 : 2;
    };
    const used = new Set();
    items.forEach((it) => { const ex = exOf(it); if (ex && group(it) === 1) ex.m.concat(ex.m2).forEach((m) => used.add(m)); });
    const early = (it) => { const ex = exOf(it); return group(it) === 2 && it.priority && ex && !ex.m.concat(ex.m2).some((m) => used.has(m)); };
    const key = (it) => {
      const g = group(it);
      if (g === 0) return 0;
      if (g === 1) return it.role === 'M' ? 1 : 3;
      if (early(it)) return 2;
      if (g === 2) return it.priority ? 4 : 5;
      return it.priority ? 6 : 7;
    };
    return items.map((it, i) => ({ it, i, k: key(it) })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.it);
  },

  /* Muscles prioritaires : +1 série sur leurs exercices secondaires et accessoires,
     placés juste après les principaux. Puis, si le muscle est travaillé moins de
     2 jours par semaine ou si ses séries n'ont pas augmenté d'environ 30 %, un
     accessoire est ajouté (2 au maximum par muscle), de préférence un autre jour. */
  /* upperPlus (organisation « Haut du corps en priorité ») : chaque muscle prioritaire est déjà
     travaillé 2 fois : seulement +1 série sur ses exercices, sans dépasser 20 séries par semaine
     (au-delà, la récupération ne suit plus), et aucun exercice ajouté. */
  applyPriority(p, days, priority, weekUsed, upperPlus) {
    const hits = (it, m) => { const ex = K.exById[it.exId]; return !!ex && ex.m.includes(m); };
    const isMain = (it) => it.role === 'M' || it.role === 'power';
    const vol = (m) => this.weeklyVolume({ days })[m] || 0;
    const base = {};
    priority.forEach((m) => { base[m] = vol(m); });
    days.forEach((d) => d.exercises.forEach((it) => {
      if (!isMain(it) && priority.some((m) => hits(it, m) && vol(m) < (upperPlus ? 20 : PRI_MAX))) { it.sets += 1; it.priority = true; }
    }));
    const eq = this.allowedEq(p);
    const no = this.blocked(p);
    priority.forEach((m) => {
      const added = [];
      const goal = Math.min(PRI_MAX - 3, Math.max(base[m] * 1.3, base[m] + 3));
      while (!upperPlus && added.length < 2 && (days.filter((d) => d.exercises.some((it) => hits(it, m))).length < Math.min(2, days.length) || vol(m) < goal)) {
        // Jour d'ajout : sans ce muscle d'abord, puis sans ajout déjà fait, puis le moins chargé.
        const target = days.filter((d) => d.exercises.length < (d.exercises.some((it) => hits(it, m)) ? 8 : 9) && this.dayMuscle(d, m) + 3 <= DAY_CAP_PRI).sort((a, b) => (a.exercises.some((it) => hits(it, m)) - b.exercises.some((it) => hits(it, m)))
          || (added.includes(a) - added.includes(b)) || (a.exercises.length - b.exercises.length))[0];
        if (!target) break;
        const inDay = new Set(target.exercises.map((it) => it.exId));
        const pool = K.EXERCISES.filter((ex) => ex.m.includes(m) && this.eqOk(ex, p, eq) && !no.has(ex.id) && !inDay.has(ex.id)
          && ex.p !== 'power' && (p.level !== 'debutant' || ex.s < 3));
        if (!pool.length) break;
        // Isolation d'abord (peu de muscles), puis le score du profil, puis un exercice pas encore dans la semaine.
        const rank = (ex) => this.score(ex, p, 'A') - (ex.m.length + ex.m2.length) * 0.5 - (weekUsed.has(ex.id) ? 1 : 0);
        pool.sort((a, b) => rank(b) - rank(a));
        const ex = pool[0];
        weekUsed.add(ex.id);
        const sc = this.scheme(p, 'A', ex);
        sc.sets += 1;
        target.exercises.push(Object.assign({ exId: ex.id, role: 'A', priority: true }, sc));
        added.push(target);
      }
    });
    days.forEach((d) => {
      const mains = d.exercises.filter(isMain);
      const rest = d.exercises.filter((it) => !isMain(it));
      const pri = rest.filter((it) => it.priority);
      d.exercises = mains.concat(pri, rest.filter((it) => !it.priority));
    });
  },

  /* v0.24 : équilibre les séries par muscle sur la semaine. Sous le minimum : +1 série sur
     un secondaire/accessoire du muscle, puis un accessoire ajouté (2 au plus par muscle) le jour
     qui travaille déjà ce muscle. Au-dessus du plafond : −1 série sur ses accessoires (2 au
     minimum). Les muscles prioritaires ne sont jamais réduits. */
  balance(p, days, weekUsed) {
    if (!days.length || p.style === 'heavyduty') return;
    // v0.25 : les autres objectifs (force, athlétique, longévité) gardent au moins 4 séries par muscle.
    const full = BAL_STYLES.includes(p.style);
    const lo0 = full ? null : 4, hi = full ? (VOL_MAX[p.level] || 20) : 99;
    const minOf = (m) => lo0 || this.volMin(p, days, m);
    const pri = this.prefs(p).priority;
    const vol = () => this.weeklyVolume({ days });
    const exOf = (it) => K.exById[it.exId];
    const isMain = (it) => it.role === 'M' || it.role === 'power';
    const eq = this.allowedEq(p), no = this.blocked(p);
    weekUsed = weekUsed || new Set();
    // 1. Trop de séries : on retire d'abord sur les accessoires d'isolation.
    BAL_MUSCLES.forEach((m) => {
      if (pri.includes(m)) return;
      for (let k = 0; k < 12 && (vol()[m] || 0) > hi; k++) {
        const c = [];
        days.forEach((d) => d.exercises.forEach((it) => { const ex = exOf(it); if (ex && (it.role === 'A' || it.role === 'S') && it.sets > 2 && ex.m.includes(m)) c.push(it); }));
        if (!c.length) break;
        // Accessoires d'abord, puis secondaires ; isolation avant les exercices à plusieurs muscles.
        c.sort((a, b) => (a.role === 'A' ? 0 : 1) - (b.role === 'A' ? 0 : 1) || exOf(a).m.length - exOf(b).m.length || b.sets - a.sets)[0].sets -= 1;
      }
    });
    // 2. Pas assez : séries en plus, puis exercices ajoutés.
    const order = BAL_MUSCLES.slice().sort((a, b) => (vol()[a] || 0) - (vol()[b] || 0));
    order.forEach((m) => {
      let added = 0;
      const lo = minOf(m);
      for (let k = 0; k < 10 && (vol()[m] || 0) < lo; k++) {
        const c = [];
        days.forEach((d) => d.exercises.forEach((it) => { const ex = exOf(it); if (ex && !isMain(it) && it.sets < 4 && ex.m.includes(m) && it.unit !== 's') c.push(it); }));
        // On évite de gonfler un muscle déjà au plafond (exercice qui travaille aussi un autre muscle).
        const v = vol();
        const ok = c.filter((it) => exOf(it).m.every((x) => x === m || (v[x] || 0) + 1 <= hi));
        if (ok.length) { ok.sort((a, b) => exOf(a).m.length - exOf(b).m.length || a.sets - b.sets)[0].sets += 1; continue; }
        // v0.25 : sinon une série de plus sur un exercice principal du muscle (4 au plus).
        const mains = [];
        days.forEach((d) => d.exercises.forEach((it) => { const ex = exOf(it); if (ex && it.role === 'M' && it.sets < 4 && ex.m.includes(m) && it.unit !== 's' && ex.m.every((x) => x === m || (v[x] || 0) + 1 <= hi)) mains.push(it); }));
        if (mains.length && (vol()[m] || 0) + 1 <= lo + 1) { mains.sort((a, b) => a.sets - b.sets)[0].sets += 1; continue; }
        if (added >= 2) break;
        const lower = LOWER.includes(m);
        const target = days.filter((d) => d.exercises.length < 8 && d.template !== 'rappel'
          && (d.exercises.some((it) => exOf(it) && (exOf(it).m.includes(m) || exOf(it).m2.includes(m)))
            || (lower ? /^(full|lower|legs)/.test(d.template || '') : !/^(lower|legs)/.test(d.template || ''))))
          .sort((a, b) => a.exercises.length - b.exercises.length)[0];
        if (!target) break;
        const inDay = new Set(target.exercises.map((it) => it.exId));
        const pool = K.EXERCISES.filter((ex) => ex.m.includes(m) && this.eqOk(ex, p, eq) && !no.has(ex.id) && !inDay.has(ex.id)
          && ex.p !== 'power' && ex.u !== 's' && (p.level !== 'debutant' || ex.s < 3));
        if (!pool.length) break;
        const rank = (ex) => this.score(ex, p, 'A') - (ex.m.length + ex.m2.length) * 0.5 - (weekUsed.has(ex.id) ? 2 : 0);
        pool.sort((a, b) => rank(b) - rank(a) || (a.id < b.id ? -1 : 1));
        const ex = pool[0];
        weekUsed.add(ex.id);
        target.exercises.push(Object.assign({ exId: ex.id, role: 'A', bal: true }, this.scheme(p, 'A', ex)));
        added++;
      }
    });
  },

  /* v0.25 : séries d'un muscle dans une séance (muscles principaux de l'exercice). */
  dayMuscle(d, m) {
    return d.exercises.reduce((n, it) => { const ex = K.exById[it.exId]; return n + (ex && ex.m.includes(m) ? it.sets : 0); }, 0);
  },
  daySets(d) { return d.exercises.reduce((n, it) => n + it.sets, 0); },
  /* Un exercice d'appoint pour le muscle m, ajouté au jour le plus adapté. avoid = muscle à ne pas charger. */
  addFor(p, days, m, weekUsed, avoid, maxEx) {
    const exOf = (it) => K.exById[it.exId];
    const lower = LOWER.includes(m);
    const eq = this.allowedEq(p), no = this.blocked(p);
    const target = days.filter((d) => d.exercises.length < (maxEx || 8) && this.dayMuscle(d, m) + 3 <= DAY_CAP
      && (lower ? /^(full|lower|legs)/.test(d.template || '') : !/^(lower|legs)/.test(d.template || '')))
      .sort((a, b) => (b.exercises.some((it) => exOf(it) && exOf(it).m.includes(m)) - a.exercises.some((it) => exOf(it) && exOf(it).m.includes(m)))
        || this.daySets(a) - this.daySets(b))[0];
    if (!target) return false;
    const inDay = new Set(target.exercises.map((it) => it.exId));
    const pool = K.EXERCISES.filter((ex) => ex.m.includes(m) && !(avoid && (ex.m.includes(avoid) || ex.m2.includes(avoid))) && this.eqOk(ex, p, eq) && !no.has(ex.id) && !inDay.has(ex.id)
      && ex.p !== 'power' && ex.u !== 's' && (p.level !== 'debutant' || ex.s < 3));
    if (!pool.length) return false;
    const rank = (ex) => this.score(ex, p, 'A') - (ex.m.length + ex.m2.length) * 0.5 - (weekUsed && weekUsed.has(ex.id) ? 2 : 0);
    pool.sort((a, b) => rank(b) - rank(a) || (a.id < b.id ? -1 : 1));
    if (weekUsed) weekUsed.add(pool[0].id);
    const it = Object.assign({ exId: pool[0].id, role: 'A', bal: true }, this.scheme(p, 'A', pool[0]));
    // Placé avant les exercices de gainage de fin de séance.
    const at = target.exercises.findIndex((x) => { const ex = exOf(x); return ex && (ex.p === 'core' || ex.p === 'carry'); });
    if (at > 0 && target.exercises.slice(at).every((x) => x.role === 'A')) target.exercises.splice(at, 0, it); else target.exercises.push(it);
    return true;
  },
  /* v0.25 : rapports entre muscles (dos/pecs, ischios/quadriceps). D'abord plus de séries sur le muscle
     en retard, puis un exercice ajouté, puis en dernier recours moins de séries sur l'autre. */
  ratios(p, days, weekUsed) {
    if (!days.length) return;
    const pri = this.prefs(p).priority;
    const exOf = (it) => K.exById[it.exId];
    const isMain = (it) => it.role === 'M' || it.role === 'power';
    RATIOS.forEach(([a, b, r, rPri]) => {
      const want = pri.includes(b) && !pri.includes(a) ? rPri : r;
      const vol = () => this.weeklyVolume({ days });
      const short = () => (vol()[b] || 0) > 0 && (vol()[a] || 0) < want * (vol()[b] || 0) - 0.01;
      let added = 0;
      for (let k = 0; k < 16 && short(); k++) {
        const c = [];
        days.forEach((d) => d.exercises.forEach((it) => { const ex = exOf(it); if (ex && !isMain(it) && it.unit !== 's' && it.sets < 4 && ex.m.includes(a) && !ex.m.includes(b) && this.dayMuscle(d, a) < DAY_CAP && this.daySets(d) < SESSION_CAP) c.push(it); }));
        if (c.length) { c.sort((x, y) => x.sets - y.sets || exOf(x).m.length - exOf(y).m.length)[0].sets += 1; continue; }
        if (added < 2 && this.addFor(p, days, a, weekUsed, b, 9)) { added++; continue; }
        // Dernier recours : une série de moins sur l'autre muscle (pas un prioritaire, 2 séries au minimum).
        if (pri.includes(b)) break;
        const d2 = [];
        days.forEach((d) => d.exercises.forEach((it) => { const ex = exOf(it); if (ex && !isMain(it) && it.sets > 2 && ex.m.includes(b) && !ex.m.includes(a)) d2.push(it); }));
        if (!d2.length) break;
        d2.sort((x, y) => (x.role === 'A' ? 0 : 1) - (y.role === 'A' ? 0 : 1) || y.sets - x.sets)[0].sets -= 1;
      }
    });
  },
  /* v0.25 : au moins un exercice de gainage dans la semaine. */
  ensureCore(p, days, weekUsed) {
    const v = this.weeklyVolume({ days });
    if (!days.length || (v.abdos || 0) + (v.lombaires || 0) > 0) return;
    const d = days.slice().sort((a, b) => a.exercises.length - b.exercises.length || this.daySets(a) - this.daySets(b))[0];
    const inDay = new Set(d.exercises.map((it) => it.exId));
    const ex = this.candidates('core', p, 'A').find((e) => !inDay.has(e.id));
    if (!ex) return;
    if (weekUsed) weekUsed.add(ex.id);
    d.exercises.push(Object.assign({ exId: ex.id, role: 'A', bal: true }, this.scheme(p, 'A', ex)));
  },
  /* v0.25 : plafonds. 12 séries d'un muscle par séance, 28 séries par séance, 24 séries par semaine
     pour un muscle (prioritaire compris). On retire des séries sur les accessoires puis les secondaires
     (2 au minimum), jamais sur les principaux. */
  caps(p, days) {
    const exOf = (it) => K.exById[it.exId];
    const lo = (x) => (BAL_STYLES.includes(p.style) ? this.volMin(p, days, x) : 4);
    // On évite de faire passer un autre muscle sous son minimum ; principaux en dernier (3 séries au minimum).
    const cut = (list, m) => {
      const v = this.weeklyVolume({ days });
      const hurt = (it) => exOf(it).m.some((x) => x !== m && BAL_MUSCLES.includes(x) && (v[x] || 0) - 1 < lo(x)) ? 1 : 0;
      let c = list.filter((it) => (it.role === 'A' || it.role === 'S') && it.sets > 2);
      if (!c.length) c = list.filter((it) => (it.role === 'M' || it.role === 'power') && it.sets > 3);
      if (!c.length) return false;
      c.sort((x, y) => hurt(x) - hurt(y) || (x.priority ? 1 : 0) - (y.priority ? 1 : 0) || (x.role === 'A' ? 0 : 1) - (y.role === 'A' ? 0 : 1) || y.sets - x.sets || exOf(x).m.length - exOf(y).m.length)[0].sets -= 1;
      return true;
    };
    const pri = this.prefs(p).priority;
    days.forEach((d) => {
      const muscles = [...new Set(d.exercises.flatMap((it) => (exOf(it) ? exOf(it).m : [])))];
      muscles.forEach((m) => { for (let k = 0; k < 20 && this.dayMuscle(d, m) > (pri.includes(m) ? DAY_CAP_PRI : DAY_CAP); k++) if (!cut(d.exercises.filter((it) => exOf(it) && exOf(it).m.includes(m)), m)) break; });
      for (let k = 0; k < 20 && this.daySets(d) > SESSION_CAP; k++) if (!cut(d.exercises)) break;
    });
    const all = days.flatMap((d) => d.exercises);
    Object.keys(this.weeklyVolume({ days })).forEach((m) => {
      for (let k = 0; k < 20 && (this.weeklyVolume({ days })[m] || 0) > PRI_MAX; k++) {
        if (cut(all.filter((it) => exOf(it) && exOf(it).m.includes(m)), m)) continue;
        // Plus de série à retirer : un accessoire de ce muscle en moins (séance de 5 exercices ou plus).
        // Muscle prioritaire (choix de la personne) : seulement s'il dépasse nettement (26 séries).
        if (pri.includes(m) && (this.weeklyVolume({ days })[m] || 0) <= PRI_MAX + 2) break;
        const v = this.weeklyVolume({ days });
        const d = days.find((x) => x.exercises.length >= 5 && x.exercises.some((it) => it.role === 'A' && exOf(it) && exOf(it).m.includes(m)
          && exOf(it).m.every((y) => y === m || (v[y] || 0) - it.sets >= lo(y))));
        if (!d) break;
        const i = d.exercises.findIndex((it) => it.role === 'A' && exOf(it) && exOf(it).m.includes(m) && exOf(it).m.every((y) => y === m || (v[y] || 0) - it.sets >= lo(y)));
        d.exercises.splice(i, 1);
      }
    });
  },

  /* Minimum de séries par muscle : 8 / 10 / 12 selon le niveau ; 6 avec 2 séances par semaine
     (10 séries pour 8 muscles en 2 séances = séances de près de 2 h). */
  /* v0.25 (m donné) : 6 aussi pour un muscle qui n'a qu'une séance dans la semaine (PPL 3 jours, jambes
     du « Haut du corps en priorité ») : au-delà de ~12 séries par séance, la séance déborde. */
  volMin(p, days, m) {
    const work = (days || []).filter((d) => d.template !== 'rappel');
    if (work.length <= 2) return 6;
    if (m) {
      const lower = LOWER.includes(m);
      const n = work.filter((d) => d.template && (lower ? LEG_TPL.test(d.template) : !/^(lower|legs)/.test(d.template))).length;
      if (n === 1) return 6;
    }
    return VOL_MIN[p.level] || 10;
  },

  /* v0.24 : contenu du rappel (4e jour du PPL). opts.sessions = séances déjà faites (défaut : p.sessions),
     opts.today = AAAA-MM-JJ. 1) Une séance de la semaine dont le jour est passé et qui n'est pas faite.
     2) Sinon : les 3 muscles les plus en retard (séries faites cette semaine, priorités en tête),
     avec les exercices déjà dans le programme (les charges se suivent). */
  rappelFor(p, days, rDay, opts) {
    opts = opts || {};
    const today = opts.today || (K.ui && K.ui.today ? K.ui.today() : new Date().toISOString().slice(0, 10));
    const monday = K.tweaks ? K.tweaks.monday(today) : today;
    const all = Array.isArray(opts.sessions) ? opts.sessions : (p.sessions || []);
    const week = all.filter((s) => s && s.date >= monday && s.date <= today && s.dayId !== rDay.id);
    const wdToday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const others = days.filter((d) => d.template !== 'rappel' && d.id !== rDay.id);
    const done = new Set(week.map((s) => s.dayId));
    const copy = (it) => Object.assign({}, it);
    // Séance manquée : seulement si l'historique existe (un programme tout neuf n'a rien « manqué »).
    if (all.length) {
      const missed = others.filter((d) => !done.has(d.id) && d.weekday != null && d.weekday < wdToday).sort((a, b) => a.weekday - b.weekday)[0];
      if (missed) return { reason: 'missed', from: missed.name, exercises: missed.exercises.map(copy), why: 'Séance pas faite cette semaine : ' + missed.name + '.' };
    }
    // Volume de la semaine : séries faites + séances encore prévues avant le rappel (pas encore faites).
    const vol = {};
    week.forEach((s) => (s.items || []).forEach((it) => {
      const ex = K.exById[it.exId];
      const n = (it.log || []).filter((l) => l && l.done).length;
      if (!ex || !n) return;
      ex.m.forEach((m) => { vol[m] = (vol[m] || 0) + n; });
      ex.m2.forEach((m) => { vol[m] = (vol[m] || 0) + n * 0.5; });
    }));
    const todo = others.filter((d) => !done.has(d.id) && (!week.length || d.weekday == null || d.weekday >= wdToday));
    const pv = this.weeklyVolume({ days: todo });
    Object.keys(pv).forEach((m) => { vol[m] = (vol[m] || 0) + pv[m]; });
    const lo = VOL_MIN[p.level] || 10;
    const pri = this.prefs(p).priority;
    // v0.25 : un muscle travaillé une seule fois dans la semaine passe devant (2 fois par semaine conseillé),
    // et le dos / les ischios en retard sur les pecs / les cuisses aussi.
    const once = (m) => others.filter((d) => d.exercises.some((it) => { const ex = K.exById[it.exId]; return ex && ex.m.includes(m); })).length <= 1;
    const v = (m) => vol[m] || 0;
    const behind = (m) => (m === 'dos' ? Math.max(0, v('pecs') - v('dos')) : m === 'ischios' ? Math.max(0, 0.6 * v('quadriceps') - v('ischios'))
      // Pecs / cuisses en plus seulement si le dos / les ischios suivent.
      : m === 'pecs' ? -Math.max(0, v('pecs') + 3 - v('dos') / 0.9) : m === 'quadriceps' ? -Math.max(0, v('quadriceps') + 3 - v('ischios') / 0.6) : 0);
    const need = (m) => (lo - (vol[m] || 0)) + (pri.includes(m) ? 6 : 0) + (once(m) ? 2 : 0) + behind(m);
    // v0.25 : séance de jambes la veille ou le lendemain du rappel : rappel sans jambes.
    const legNear = rDay.weekday != null && others.some((d) => d.weekday != null && [1, 6].includes((d.weekday - rDay.weekday + 7) % 7)
      && d.exercises.filter((it) => { const ex = K.exById[it.exId]; return ex && LEG_PAT.test(ex.p) && it.sets >= 3; }).length >= 2);
    const picked = BAL_MUSCLES.filter((m) => !(legNear && LOWER.includes(m))).sort((a, b) => need(b) - need(a) || BAL_MUSCLES.indexOf(a) - BAL_MUSCLES.indexOf(b)).slice(0, 4);
    const eq = this.allowedEq(p), no = this.blocked(p);
    const used = new Set();
    const list = [];
    picked.forEach((m, k) => {
      const want = k === 0 && need(m) >= 6 ? 2 : 1;
      for (let j = 0; j < want; j++) {
        // D'abord un exercice du programme (secondaire / accessoire, mouvement isolé de préférence).
        let it = null;
        others.forEach((d) => d.exercises.forEach((x) => {
          const ex = K.exById[x.exId];
          if (!ex || used.has(x.exId) || x.role === 'power' || !ex.m.includes(m)) return;
          const sc = (x.role === 'M' ? 2 : 0) + ex.m.length;
          if (!it || sc < it.sc) it = { sc, x };
        }));
        if (it) { used.add(it.x.exId); list.push(Object.assign(copy(it.x), { role: it.x.role === 'M' ? 'S' : it.x.role }, it.x.role === 'M' ? this.scheme(p, 'S', K.exById[it.x.exId]) : {}, { sets: 3 })); continue; }
        const pool = K.EXERCISES.filter((ex) => ex.m.includes(m) && this.eqOk(ex, p, eq) && !no.has(ex.id) && !used.has(ex.id) && ex.p !== 'power' && (p.level !== 'debutant' || ex.s < 3));
        if (!pool.length) continue;
        pool.sort((a, b) => this.score(b, p, 'A') - this.score(a, p, 'A') || (a.id < b.id ? -1 : 1));
        used.add(pool[0].id);
        list.push(Object.assign({ exId: pool[0].id, role: 'A' }, this.scheme(p, 'A', pool[0]), { sets: 3 }));
      }
    });
    return { reason: 'lag', muscles: picked, exercises: this.orderDay(list),
      why: 'Muscles les moins travaillés cette semaine : ' + picked.map((m) => K.MUSCLES[m].toLowerCase()).join(', ') + '.' };
  },

  /* v0.24 : ce que gagnerait un programme existant (moteur 1) à être recalculé : [{m, from, to}]
     pour les muscles sous le minimum qui l'atteignent. Mis en cache par profil et réglages. */
  balanceGain(p) {
    const prog = p.program;
    if (!prog || (prog.engine || 1) >= 2 || prog.keepEngine >= 2 || !BAL_STYLES.includes(p.style) || prog.basis !== this.basis(p)) return [];
    const key = (p.id || '') + '|' + prog.generatedAt + '|' + prog.basis;
    this._gain = this._gain || {};
    if (this._gain[key]) return this._gain[key];
    const lo = this.volMin(p, prog.days);
    const a = this.weeklyVolume(prog);
    let b = {};
    try { b = this.weeklyVolume(this.generate(p, { shift: prog.shift })); } catch (e) { b = a; }
    const out = BAL_MUSCLES.filter((m) => (a[m] || 0) < lo && (b[m] || 0) >= lo).map((m) => ({ m, from: a[m] || 0, to: b[m] || 0 }));
    this._gain[key] = out;
    return out;
  },

  /* v0.25 : ce qu'apporterait le moteur actuel à un programme créé avant (engine < ENGINE_VERSION),
     en phrases courtes. [] si rien ne change, si la personne a gardé le sien ou si ses réglages ont changé. */
  upgradeGain(p) {
    const prog = p.program;
    if (!prog || !Array.isArray(prog.days) || (prog.engine || 1) >= K.ENGINE_VERSION || (prog.keepEngine || 0) >= K.ENGINE_VERSION || prog.basis !== this.basis(p)) return [];
    const key = (p.id || '') + '|' + prog.generatedAt + '|' + prog.basis + '|' + p.age + '|' + p.level;
    this._up = this._up || {};
    if (this._up[key]) return this._up[key];
    let nw;
    try { nw = this.generate(p, { shift: prog.shift }); } catch (e) { return []; }
    const out = [];
    const f = (n) => String(n).replace('.', ',');
    const exOf = (it) => K.exById[it.exId];
    const old = prog.days.filter((d) => d.template !== 'rappel' && Array.isArray(d.exercises));
    const items = old.flatMap((d) => d.exercises).filter(exOf);
    const pri = this.prefs(p).priority;
    // Séries par muscle (programmes d'avant la v0.24).
    const bal = this.balanceGain(p);
    if (bal.length) out.push('Séries par semaine : ' + bal.map((x) => K.MUSCLES[x.m].toLowerCase() + ' ' + f(x.from) + ' → ' + f(x.to)).join(', ') + ' (repère : 10 à 20).');
    // Sécurité (déjà appliquée aux séances, rendue visible dans le programme).
    if (this.senior(p) && items.some((it) => IMPACT.includes(it.exId))) out.push('Pas de sauts ni de réceptions à partir de 60 ans (le travail de puissance reste, sans impact).');
    if (this.teen(p) && items.some((it) => it.unit !== 's' && it.role !== 'power' && it.min < 6)) out.push('Au moins 6 répétitions par série avant 18 ans.');
    if (p.level === 'debutant' && items.some((it) => String(it.rir) === '0')) out.push('Pas de séries jusqu\'à l\'échec pour un débutant (1 répétition en réserve).');
    // Plafonds.
    const over = old.some((d) => this.daySets(d) > SESSION_CAP || BAL_MUSCLES.some((m) => this.dayMuscle(d, m) > (pri.includes(m) ? DAY_CAP_PRI : DAY_CAP)));
    const vo = this.weeklyVolume({ days: old }), vn = this.weeklyVolume(nw);
    if (over || Object.keys(vo).some((m) => vo[m] > PRI_MAX && (vn[m] || 0) < vo[m])) out.push('Séances moins surchargées : 12 séries au plus par muscle et par séance, 24 par semaine.');
    // Rapports entre muscles.
    const r = (v, a, b) => (v[b] ? (v[a] || 0) / v[b] : 9);
    if (r(vo, 'dos', 'pecs') < 0.8 && r(vn, 'dos', 'pecs') > r(vo, 'dos', 'pecs')) out.push('Plus de dos par rapport aux pecs : dos ' + f(vo.dos || 0) + ' → ' + f(vn.dos || 0) + ' séries (posture, épaules).');
    if (r(vo, 'ischios', 'quadriceps') < 0.55 && r(vn, 'ischios', 'quadriceps') > r(vo, 'ischios', 'quadriceps')) out.push('Plus d\'ischios par rapport aux cuisses : ' + f(vo.ischios || 0) + ' → ' + f(vn.ischios || 0) + ' séries (genoux).');
    if ((vo.abdos || 0) + (vo.lombaires || 0) === 0 && (vn.abdos || 0) + (vn.lombaires || 0) > 0) out.push('Du gainage ajouté dans la semaine.');
    // Enchaînement des jours : même exercice principal la veille, rappel collé aux jambes.
    const near = (days) => days.some((d) => days.some((n) => n !== d && d.weekday != null && n.weekday != null && (n.weekday - d.weekday + 7) % 7 === 1
      && n.exercises.some((x) => x.role === 'M' && d.exercises.some((y) => y.role === 'M' && y.exId === x.exId))));
    if (near(old) && !near(nw.days)) out.push('Jamais le même exercice principal deux jours de suite.');
    const tpl = (days) => days.map((d) => d.template).join();
    if (prog.days.some((d) => d.template === 'rappel') && tpl(prog.days) !== tpl(nw.days)) out.push('Séance jambes en début de semaine : le rappel peut les retravailler.');
    // v0.30.1 : ordre des exercices dans la séance.
    const misordered = (d) => this.orderDay(d.exercises.slice()).some((it, i) => it !== d.exercises[i]);
    if (old.some(misordered) && !nw.days.filter((d) => d.template !== 'rappel').some(misordered)) out.push('Exercices dans le bon ordre : les gros mouvements d\'abord, l\'isolation ensuite, le gainage à la fin.');
    this._up[key] = out;
    return out;
  },

  /* Noms de séance : renomme les anciens noms (« Haut du corps B »…) et applique
     les noms choisis par l'utilisateur. Ne touche pas un nom personnalisé. */
  migrateNames(p) {
    const names = p.dayNames || {};
    const fix = (name) => {
      const m = /^(.*?)( \(bis\))?$/.exec(name || '');
      const tpl = OLD_NAMES[m[1]];
      return tpl ? DAY_TEMPLATES[tpl].name + (m[2] || '') : null;
    };
    // Programmes anciens sans « template » : on le retrouve d'après le nom (ancien ou nouveau).
    const tplOf = (name) => {
      const base = String(name || '').replace(/ \(bis\)$/, '');
      return OLD_NAMES[base] || Object.keys(DAY_TEMPLATES).find((k) => DAY_TEMPLATES[k].name === base) || null;
    };
    if (p.program && Array.isArray(p.program.days)) {
      p.program.days.forEach((d) => {
        if (!d.template) { const t = tplOf(d.name); if (t) d.template = t; }
        if (!d.nameKey && d.template) d.nameKey = d.template + (/ \(bis\)$/.test(d.name || '') ? '2' : '');
        if (d.nameKey && names[d.nameKey]) d.name = names[d.nameKey];
        else { const n = fix(d.name); if (n) d.name = n; }
        if (d.template && DAY_TEMPLATES[d.template]) d.focus = DAY_TEMPLATES[d.template].focus;
      });
    }
    (p.sessions || []).forEach((s) => { const n = fix(s.dayName); if (n) s.dayName = n; });
    if (p.activeSession) { const n = fix(p.activeSession.dayName); if (n) p.activeSession.dayName = n; }
  },

  /* Renomme une séance du programme (gardé même si le programme est régénéré). */
  rename(p, dayIndex, name) {
    const d = p.program && p.program.days[dayIndex];
    if (!d) return false;
    const key = d.nameKey || d.id;
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    p.dayNames = Object.assign({}, p.dayNames);
    if (name) p.dayNames[key] = name; else delete p.dayNames[key];
    d.name = name || (d.template && DAY_TEMPLATES[d.template] ? DAY_TEMPLATES[d.template].name + (/2$/.test(key) ? ' (bis)' : '') : 'Séance');
    return true;
  },

  /* Deux lettres pour la pastille d'un jour : « Pecs & dos » → « PD ». */
  abbr(name) {
    const w = String(name || '').split(/[\s&,·/+-]+/).filter((x) => x && !/^(et|du|de|des|la|le|les|\(bis\))$/i.test(x));
    if (!w.length) return '';
    if (w.length > 1) return (w[0].charAt(0) + w[1].charAt(0)).toUpperCase();
    return w[0].charAt(0).toUpperCase() + w[0].charAt(1).toLowerCase();
  },

  /* Remplaçants possibles pour un exercice d'une séance. */
  alternatives(p, day, idx, withOwn) {
    const item = day.exercises[idx];
    const ex = K.exById[item.exId];
    if (!ex) return [];
    const usedOther = new Set(day.exercises.filter((_, i) => i !== idx).map((e) => e.exId));
    return this.candidates(ex.p, p, item.role, withOwn).filter((e) => e.id !== ex.id && !usedOther.has(e.id));
  },

  /* Séries par muscle et par semaine (muscle principal = 1, secondaire = 0,5). */
  weeklyVolume(program) {
    const vol = {};
    program.days.forEach((d) => d.exercises.forEach((it) => {
      const ex = K.exById[it.exId];
      if (!ex) return;
      ex.m.forEach((m) => { vol[m] = (vol[m] || 0) + it.sets; });
      ex.m2.forEach((m) => { vol[m] = (vol[m] || 0) + it.sets * 0.5; });
    }));
    return vol;
  },

  /* Durée estimée d'une séance en minutes (séries × ~40 s + repos + 8 min d'échauffement). */
  /* Durée estimée (min) : 8 min d'échauffement, ~40 s par série, repos, 1 min de
     changement par exercice. En superset, le 1er exercice de la paire n'a pas de
     repos (15 s pour passer au 2e). exact = sans arrondi à 5 min. */
  duration(day, exact) {
    let sec = 8 * 60;
    (day.exercises || day.items || []).forEach((it) => {
      const work = it.unit === 's' ? it.max : 40;
      if (it.ssPos === 1) sec += it.sets * (work + 15) + 30;
      else sec += it.sets * work + Math.max(0, it.sets - 1) * it.rest + 60;
    });
    return exact ? Math.round(sec / 60) : Math.round(sec / 60 / 5) * 5;
  },

  progressionText(p, item) {
    const ex = K.exById[item.exId];
    if (!ex) return 'Double progression : vise ' + item.min + ' reps, monte jusqu\'à ' + item.max + ' sur toutes les séries, puis augmente légèrement la charge.';
    if (item.role === 'power') return 'Qualité avant quantité : arrête la série dès que la vitesse ou la hauteur baisse.';
    if (item.unit === 's') return 'Quand tu tiens ' + item.max + ' s sur toutes les séries, passe à une variante plus difficile.';
    if (ex.k === 'pdc' || ex.k === 'elastique') return 'Quand tu fais ' + item.max + ' reps sur toutes les séries, passe à une variante plus dure (ou ajoute un lest / un élastique plus fort).';
    if (p.style === 'force' && item.role === 'M') return 'Si les 5 × 5 sont réussies : +2,5 kg la séance suivante (+5 kg au soulevé de terre). Deux échecs de suite : retire 10 %.';
    const step = ex.k === 'barre' ? '+2,5 kg' : ex.k === 'halteres' ? '+1 à 2 kg par haltère' : ex.k === 'kettlebell' ? 'la kettlebell suivante (+4 kg)' : '+1 cran';
    return 'Double progression : vise ' + item.min + ' reps, puis monte jusqu\'à ' + item.max + ' sur toutes les séries. Ensuite ' + step + ' et recommence à ' + item.min + '.';
  }
};
})();
