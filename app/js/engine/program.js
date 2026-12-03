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


K.ENGINE_VERSION = 1;

/* ---------- Modèles de séances : liste d'emplacements {mouvement, rôle, variante}
   Rôles : M = principal, S = secondaire, A = accessoire, power = explosif. */
const DAY_TEMPLATES = {
  full_a: { name: 'Full body A', focus: 'Squat, poussée horizontale, tirage', slots: [
    ['squat', 'M', 0], ['h_push', 'M', 0], ['h_pull', 'S', 0], ['hinge', 'S', 1], ['lat_delt', 'A', 0], ['core', 'A', 0]] },
  full_b: { name: 'Full body B', focus: 'Charnière, tirage vertical, poussée', slots: [
    ['hinge', 'M', 0], ['v_pull', 'M', 0], ['h_push', 'S', 1], ['lunge', 'S', 0], ['biceps', 'A', 0], ['triceps', 'A', 0]] },
  full_c: { name: 'Full body C', focus: 'Jambes, tirage, épaules', slots: [
    ['squat', 'M', 1], ['h_pull', 'M', 1], ['v_push', 'S', 0], ['knee_flexion', 'A', 0], ['rear_delt', 'A', 0], ['core', 'A', 1]] },
  upper_a: { name: 'Haut du corps A', focus: 'Pecs, dos, épaules, bras', slots: [
    ['h_push', 'M', 0], ['h_pull', 'M', 0], ['v_push', 'S', 0], ['v_pull', 'S', 0], ['lat_delt', 'A', 0], ['biceps', 'A', 0], ['triceps', 'A', 0]] },
  upper_b: { name: 'Haut du corps B', focus: 'Dos, pecs inclinés, épaules, bras', slots: [
    ['v_pull', 'M', 0], ['h_push', 'S', 1], ['h_pull', 'S', 1], ['chest_iso', 'A', 0], ['lat_delt', 'A', 1], ['rear_delt', 'A', 0], ['triceps', 'A', 1], ['biceps', 'A', 1]] },
  lower_a: { name: 'Bas du corps A', focus: 'Quadriceps dominant', slots: [
    ['squat', 'M', 0], ['hinge', 'S', 1], ['knee_ext', 'A', 0], ['knee_flexion', 'A', 0], ['calves', 'A', 0], ['core', 'A', 0]] },
  lower_b: { name: 'Bas du corps B', focus: 'Ischios et fessiers dominant', slots: [
    ['hinge', 'M', 0], ['squat', 'S', 1], ['lunge', 'S', 0], ['knee_flexion', 'A', 1], ['calves', 'A', 1], ['core', 'A', 1]] },
  push: { name: 'Poussée', focus: 'Pecs, épaules, triceps', slots: [
    ['h_push', 'M', 0], ['v_push', 'S', 0], ['h_push', 'S', 1], ['chest_iso', 'A', 0], ['lat_delt', 'A', 0], ['triceps', 'A', 0]] },
  pull: { name: 'Tirage', focus: 'Dos, arrière d\'épaule, biceps', slots: [
    ['v_pull', 'M', 0], ['h_pull', 'S', 0], ['h_pull', 'S', 1], ['rear_delt', 'A', 0], ['biceps', 'A', 0], ['biceps', 'A', 1]] },
  legs: { name: 'Jambes', focus: 'Quadriceps, ischios, fessiers, mollets', slots: [
    ['squat', 'M', 0], ['hinge', 'S', 1], ['lunge', 'S', 0], ['knee_flexion', 'A', 0], ['calves', 'A', 0], ['core', 'A', 0]] }
};

/* Organisation de la semaine selon la fréquence. */
const SPLITS = {
  2: { days: ['full_a', 'full_b'], why: '2 séances full body : chaque muscle est travaillé 2 fois par semaine, le minimum conseillé pour progresser.' },
  3: { days: ['full_a', 'full_b', 'full_c'], why: '3 full body : chaque muscle 3 fois par semaine avec peu de séances. Très efficace, surtout les premières années.' },
  4: { days: ['upper_a', 'lower_a', 'upper_b', 'lower_b'], why: 'Haut / Bas du corps × 2 : chaque muscle 2 fois par semaine, avec un bon temps de récupération entre les séances.' },
  5: { days: ['upper_a', 'lower_a', 'push', 'pull', 'legs'], why: 'Haut / Bas puis Poussée / Tirage / Jambes : chaque muscle 2 fois par semaine avec un volume élevé.' },
  6: { days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'], why: 'Poussée / Tirage / Jambes × 2 : gros volume. Demande un bon sommeil et une alimentation suffisante pour récupérer.' }
};

/* Jours conseillés dans la semaine (0 = lundi). */
const WEEKDAYS = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'];
const DAY_PLACEMENT = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

/* Si aucun exercice n'existe pour un mouvement avec ce matériel, on se rabat sur un mouvement proche. */
const FALLBACK = {
  knee_ext: ['lunge', 'squat'], knee_flexion: ['hinge'], chest_iso: ['h_push'], v_pull: ['h_pull'],
  rear_delt: ['h_pull'], carry: ['core'], power: ['squat'], calves: [], lat_delt: ['v_push']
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

K.program = {
  WEEKDAYS, DAY_PLACEMENT, STYLE_WHY,

  /* Signature des réglages : si elle change, le programme n'est plus à jour. */
  basis(p) {
    return [p.style, p.level, p.freq, p.equip].join('|');
  },

  allowedEq(p) {
    if (p.style === 'calisthenie' || p.equip === 'poids_corps') return ['P'];
    if (p.equip === 'halteres_banc') return ['P', 'H'];
    return ['P', 'H', 'M'];
  },

  /* Note un exercice pour ce profil et ce rôle. Plus c'est haut, mieux c'est. */
  score(ex, p, role) {
    let s = 0;
    const main = role === 'M' || role === 'power';
    const free = ex.k === 'barre' || ex.k === 'halteres';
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
        if (ex.k === 'halteres' || machine) s += 1;
        break;
    }
    if (main && ex.lim && p.level !== 'debutant' && p.style !== 'calisthenie') s -= 2;
    if (p.level === 'debutant') { s -= (ex.s === 3 ? 4 : ex.s === 2 ? 1 : 0); if (machine) s += 1; }
    if (p.level === 'intermediaire' && ex.s === 3) s -= 1;
    if (p.level === 'avance' && main && ex.s >= 2) s += 0.5;
    return s;
  },

  /* Exercices possibles pour un mouvement, triés du plus adapté au moins adapté. */
  candidates(pattern, p, role) {
    const eq = this.allowedEq(p);
    const list = K.EXERCISES
      .map((ex, i) => ({ ex, i }))
      .filter((o) => o.ex.p === pattern && eq.includes(o.ex.eq));
    list.sort((a, b) => (this.score(b.ex, p, role) - this.score(a.ex, p, role)) || (a.i - b.i));
    return list.map((o) => o.ex);
  },

  scheme(p, role, ex) {
    const base = (SCHEMES[p.style] || SCHEMES.hypertrophie)[role];
    let [sets, min, max, rest, rir] = base;
    if (p.style !== 'heavyduty') {
      if (p.level === 'debutant' && (role === 'M' || role === 'S')) sets = Math.max(2, sets - 1);
      if (p.level === 'avance' && role === 'A') sets += 1;
    }
    if (p.level === 'debutant' && rir !== '0' && rir !== '3+') rir = rir.split('-').map((n) => Number(n) + 1).join('-');
    const unit = ex.u === 's' ? 's' : 'reps';
    if (unit === 's') { [min, max] = TIMED[role]; }
    return { sets, min, max, rest, rir, unit };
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

  generate(p) {
    const split = SPLITS[p.freq] || SPLITS[4];
    const seen = {}; // combien de fois chaque modèle de séance est déjà apparu (pour varier la 2e occurrence)
    const weekUsed = new Set(); // exercices déjà placés dans la semaine (pour varier les secondaires/accessoires)
    const days = split.days.map((templateId, dayIdx) => {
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
        }
        const ex = pool[(variant + repeat) % pool.length];
        used.add(ex.id);
        weekUsed.add(ex.id);
        exercises.push(Object.assign({ exId: ex.id, role }, this.scheme(p, role, ex)));
      });
      return {
        id: 'd' + dayIdx,
        template: templateId,
        name: tpl.name + (repeat ? ' (bis)' : ''),
        focus: tpl.focus,
        weekday: DAY_PLACEMENT[p.freq][dayIdx],
        exercises
      };
    });
    return {
      engine: K.ENGINE_VERSION,
      basis: this.basis(p),
      generatedAt: new Date().toISOString(),
      customized: false,
      why: split.why,
      days
    };
  },

  /* Remplaçants possibles pour un exercice d'une séance. */
  alternatives(p, day, idx) {
    const item = day.exercises[idx];
    const ex = K.exById[item.exId];
    if (!ex) return [];
    const usedOther = new Set(day.exercises.filter((_, i) => i !== idx).map((e) => e.exId));
    return this.candidates(ex.p, p, item.role).filter((e) => e.id !== ex.id && !usedOther.has(e.id));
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
  duration(day) {
    let sec = 8 * 60;
    day.exercises.forEach((it) => {
      const work = it.unit === 's' ? it.max : 40;
      sec += it.sets * work + Math.max(0, it.sets - 1) * it.rest + 60;
    });
    return Math.round(sec / 60 / 5) * 5;
  },

  progressionText(p, item) {
    const ex = K.exById[item.exId];
    if (!ex) return 'Double progression : vise ' + item.min + ' reps, monte jusqu\'à ' + item.max + ' sur toutes les séries, puis augmente légèrement la charge.';
    if (item.role === 'power') return 'Qualité avant quantité : arrête la série dès que la vitesse ou la hauteur baisse.';
    if (item.unit === 's') return 'Quand tu tiens ' + item.max + ' s sur toutes les séries, passe à une variante plus difficile.';
    if (ex.k === 'pdc' || ex.k === 'elastique') return 'Quand tu fais ' + item.max + ' reps sur toutes les séries, passe à une variante plus dure (ou ajoute un lest / un élastique plus fort).';
    if (p.style === 'force' && item.role === 'M') return 'Si les 5 × 5 sont réussies : +2,5 kg la séance suivante (+5 kg au soulevé de terre). Deux échecs de suite : retire 10 %.';
    const step = ex.k === 'barre' ? '+2,5 kg' : ex.k === 'halteres' ? '+1 à 2 kg par haltère' : '+1 cran';
    return 'Double progression : vise ' + item.min + ' reps, puis monte jusqu\'à ' + item.max + ' sur toutes les séries. Ensuite ' + step + ' et recommence à ' + item.min + '.';
  }
};
})();
