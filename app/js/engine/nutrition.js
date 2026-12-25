/* ============================================================================
   Kinetiks — MOTEUR NUTRITION (estimation, pas une prescription médicale)
   Tout part du profil : sexe, âge, taille, poids, % de gras (profil, mesures
   US Navy ou appli Santé), fréquence d'entraînement, pas quotidiens (Santé),
   objectif nutrition (p.nutri) et tendance réelle du poids.

   Sources :
   - Métabolisme de base (v0.20) selon le profil :
     · pratiquant (intermédiaire/avancé) : Ten Haaf & Weijs 2014 (80 % des
       sportifs à ±10 %, méta-analyse 2023), version masse maigre si le % de
       gras est connu ;
     · débutant, ou % de gras élevé : Mifflin-St Jeor 1990 / Katch-McArdle
       (les formules « sportifs » surestiment les sédentaires de ~15 %).
   - Activité (v0.20) : base × 1,35 (vie courante + digestion) + pas au-delà de
     2 500/jour (≈ 0,55 kcal/kg/km net, foulée ≈ 41,5 % de la taille) + séances
     réellement faites (musculation ≈ 5 METs, coût net = 4 kcal/kg/h) + métier
     physique. Rien n'est compté deux fois.
   - Objectif (v0.20) : rythme en % du poids par semaine (Helms 2014, Garthe
     2011, Iraki 2019) selon le niveau et le gras ; « auto » ne propose pas de
     prise de masse si le gras est élevé.
   - Garde-fous : jamais sous le métabolisme de base ; énergie disponible
     ≥ 30 (femme) / 25 (homme) kcal par kg de masse maigre (CIO 2023).
   - 1 kg de graisse ≈ 7 700 kcal (approximation classique ; la perte réelle
     ralentit avec le temps, d'où l'ajustement sur la balance).
   - Protéines : 1,6 g/kg suffit en moyenne (méta-analyse Morton 2018),
     2,0-2,2 g/kg en déficit pour garder le muscle (Helms 2014).
   - Lipides ≥ 0,8 g/kg et ≥ 25 % des calories (hormones).
   - Fibres : 14 g/1000 kcal (IOM) et ≥ 25-30 g (ANSES). Sucres libres
     < 10 % des calories, sel < 5 g (OMS). Eau ≈ 35 ml/kg.
   ============================================================================ */
window.K = window.K || {};

(() => {

const ACTIVITY = { 2: 1.375, 3: 1.45, 4: 1.55, 5: 1.6, 6: 1.7 };
const GOALS = {
  perte: { label: 'Perdre du gras', prot: 2.0, rate: 0.5 },
  recompo: { label: 'Recomposition (gras ↓, muscle ↑)', prot: 2.2, rate: 0 },
  maintien: { label: 'Maintenir mon poids', prot: 1.6, rate: 0 },
  prise: { label: 'Prendre du muscle', prot: 1.8, rate: 0.25 }
};
// Protéines (g/kg) selon l'objectif et le niveau (Morton 2018 : plateau vers 1,6, haut de l'intervalle 2,2 ; sèche et avancés plus haut, Helms 2014).
const PROT = {
  perte: { debutant: 2.0, intermediaire: 2.2, avance: 2.4 },
  recompo: { debutant: 2.0, intermediaire: 2.2, avance: 2.2 },
  maintien: { debutant: 1.6, intermediaire: 1.6, avance: 1.8 },
  prise: { debutant: 1.6, intermediaire: 1.8, avance: 2.0 }
};
const LVL = (p) => (p.level === 'debutant' || p.level === 'avance' ? p.level : 'intermediaire');
const AUTO = { hypertrophie: 'prise', powerbuilding: 'prise', heavyduty: 'prise', force: 'maintien', perte_gras: 'perte', calisthenie: 'recompo', athletique: 'maintien', longevite: 'maintien' };
const DIETS = { omni: 'Je mange de tout', pesco: 'Pesco-végétarien (poisson oui, viande non)', vege: 'Végétarien', vegan: 'Végétalien (vegan)' };
const AVOID = { lactose: 'Lactose', gluten: 'Gluten', arachide: 'Arachide', fruits_coque: 'Fruits à coque', oeuf: 'Œuf', poisson: 'Poisson / fruits de mer', porc: 'Porc', soja: 'Soja' };
const MEALS = {
  3: [['Petit-déjeuner', 0.30], ['Déjeuner', 0.40], ['Dîner', 0.30]],
  4: [['Petit-déjeuner', 0.25], ['Déjeuner', 0.35], ['Collation', 0.15], ['Dîner', 0.25]],
  5: [['Petit-déjeuner', 0.20], ['Collation matin', 0.10], ['Déjeuner', 0.30], ['Collation', 0.15], ['Dîner', 0.25]]
};
const KCAL_PER_KG = 7700;
const ENGINE = 3; // v0.20.1 : calcul simple si peu de données, protéines selon le niveau ; v0.20 : nouveau calcul (migration des profils existants : migrate)
/* Repères de gras (%) : sec, milieu, élevé (ACE, Helms 2014, rapport v0.20). */
const LEAN = { H: 15, F: 23 }, MID = { H: 20, F: 28 }, HIGH = { H: 25, F: 32 };
const sx = (p) => (p.sex === 'F' ? 'F' : 'H');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r10 = (v) => Math.round(v / 10) * 10;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(y, m - 1, d + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const dayNum = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const today = () => (K.ui && K.ui.today ? K.ui.today() : new Date().toISOString().slice(0, 10));

K.nutrition = {
  GOALS, DIETS, AVOID, MEALS, addDays, ENGINE,

  /* Réglages nutrition du profil, nettoyés. */
  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const num = (v, a, b) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return v !== '' && v != null && isFinite(n) && n >= a && n <= b ? n : null; };
    return {
      set: !!r.set,
      goal: r.goal === 'auto' || GOALS[r.goal] ? r.goal : 'auto',
      rate: num(r.rate, 0, 1.2),
      targetWeight: num(r.targetWeight, 35, 250),
      meals: [3, 4, 5].includes(Number(r.meals)) ? Number(r.meals) : 4,
      diet: DIETS[r.diet] ? r.diet : 'omni',
      avoid: Array.isArray(r.avoid) ? r.avoid.filter((a) => AVOID[a]).slice(0, 8) : [],
      adjust: num(r.adjust, -600, 600) || 0,
      adjustAt: ISO.test(r.adjustAt || '') ? r.adjustAt : null,
      engine: [2, ENGINE].includes(Number(r.engine)) ? Number(r.engine) : null,
      recalc: r.recalc && isFinite(r.recalc.from) && isFinite(r.recalc.to) && ISO.test(r.recalc.at || '') ? { from: Number(r.recalc.from), to: Number(r.recalc.to), at: r.recalc.at } : null
    };
  },
  settings(p) {
    const n = this.normalize(p.nutri);
    n.goalKey = n.goal === 'auto' ? (AUTO[p.style] || 'maintien') : n.goal;
    n.autoWhy = null;
    if (n.goal === 'auto' && n.goalKey === 'prise') {
      // Prise de masse proposée seulement si le gras est raisonnable.
      const f = this.fatness(p);
      if (f && f.level === 'high') { n.goalKey = 'perte'; n.autoWhy = 'Objectif auto : perdre du gras d\'abord (' + f.why + '), la prise de masse viendra ensuite.'; }
      else if (f && f.level === 'mid') { n.goalKey = 'recompo'; n.autoWhy = 'Objectif auto : recomposition plutôt que prise de masse (' + f.why + ').'; }
    }
    if (n.rate == null) n.rate = this.defaultRate(p, n.goalKey);
    if (n.goalKey === 'maintien' || n.goalKey === 'recompo') n.rate = 0;
    return n;
  },

  /* Niveau de gras pour choisir l'objectif : % de gras, sinon tour de taille / taille. */
  fatness(p) {
    const s = sx(p), bf = this.bodyFat(p);
    if (bf) return { level: bf.v > HIGH[s] ? 'high' : bf.v > MID[s] ? 'mid' : bf.v <= LEAN[s] ? 'lean' : 'ok', why: Math.round(bf.v) + ' % de gras' };
    const m = (p.measures || []).filter((x) => x && x.waist > 0 && x.date).sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (m && p.height > 0) {
      const r = m.waist / p.height;
      return { level: r >= 0.55 ? 'high' : r >= 0.5 ? 'mid' : 'ok', why: 'tour de taille ' + Math.round(m.waist) + ' cm, plus de la moitié de ta taille' };
    }
    return null;
  },
  /* Rythme conseillé (kg/semaine) quand rien n'est choisi : en % du poids. */
  defaultRate(p, goalKey) {
    const w = p.weight || 70, r05 = (x) => Math.round(Math.round(x / 0.05) * 5) / 100;
    if (goalKey === 'perte') {
      const f = this.fatness(p);
      const pct = f && f.level === 'high' ? 0.8 : f && f.level === 'lean' ? 0.5 : 0.6;
      return Math.max(0.25, r05(w * pct / 100));
    }
    if (goalKey === 'prise') {
      const pct = p.level === 'debutant' ? 0.4 : p.level === 'avance' ? 0.2 : 0.3;
      return Math.max(0.1, r05(w * pct / 100));
    }
    return 0;
  },
  /* Données disponibles : avec moins de 2 éléments mesurés, calcul simple (moins d'hypothèses). */
  precision(p) {
    const have = [], miss = [];
    (this.bodyFat(p) ? have : miss).push('% de gras');
    (K.health && K.health.avg(p, 'steps', 14, 7) != null ? have : miss).push('pas (Santé)');
    const done = (p.sessions || []).filter((x) => x && x.date && x.date >= addDays(today(), -27) && x.date <= today()).length;
    (done >= 4 ? have : miss).push('séances enregistrées');
    (this.trend(p) ? have : miss).push('pesées régulières');
    return { simple: have.length < 2, have, miss };
  },
  /* Métabolisme de base : formule choisie selon le profil. */
  bmrInfo(p, simple) {
    const s = sx(p), bf = this.bodyFat(p), w = p.weight, h = p.height, a = p.age;
    const lbm = bf ? w * (1 - bf.v / 100) : null;
    const trained = !!p.level && p.level !== 'debutant';
    const bfTxt = bf ? ' (masse maigre ' + Math.round(lbm) + ' kg, gras ' + (Math.round(bf.v * 10) / 10) + ' % via ' + bf.src + ')' : '';
    if (simple && !lbm) return { bmr: 10 * w + 6.25 * h - 5 * a + (s === 'F' ? -161 : 5), lbm: null, bf: null, method: 'Mifflin-St Jeor (âge, taille, poids, sexe)' };
    if (lbm && trained && bf.v <= HIGH[s]) return { bmr: 22.771 * lbm + 484.264, lbm, bf, method: 'Ten Haaf, pour sportifs' + bfTxt };
    if (lbm) return { bmr: 370 + 21.6 * lbm, lbm, bf, method: 'Katch-McArdle' + bfTxt };
    if (trained) return { bmr: 11.936 * w + 587.728 * h / 100 - 8.129 * a + (s === 'H' ? 191.027 : 0) + 29.279, lbm: null, bf: null, method: 'Ten Haaf, pour sportifs (âge, taille, poids, sexe)' };
    return { bmr: 10 * w + 6.25 * h - 5 * a + (s === 'F' ? -161 : 5), lbm: null, bf: null, method: 'Mifflin-St Jeor (âge, taille, poids, sexe)' };
  },
  /* Séances : réellement faites (28 derniers jours) si au moins 2, sinon prévues. */
  training(p) {
    const from = addDays(today(), -27);
    const all = (p.sessions || []).filter((x) => x && x.date && x.date <= today());
    const done = all.filter((x) => x.date >= from);
    if (done.length >= 2) {
      const first = all[0].date > from ? all[0].date : from;
      const weeks = clamp((dayNum(today()) - dayNum(first) + 1) / 7, 1, 4);
      const mins = done.map((x) => { const m = x.startedAt && x.endedAt ? (Date.parse(x.endedAt) - Date.parse(x.startedAt)) / 60000 : NaN; return isFinite(m) && m >= 10 ? Math.min(m, 150) : 60; });
      return { perWeek: Math.round(done.length / weeks * 10) / 10, min: Math.round(mins.reduce((x, y) => x + y, 0) / mins.length), real: true };
    }
    const pr = K.program && K.program.prefs ? K.program.prefs(p) : {};
    return { perWeek: Number(p.freq) || 3, min: pr.minutes || 60, real: false };
  },

  /* % de gras le plus fiable disponible : saisi au profil, sinon mesure US Navy, sinon Santé (< 90 jours). */
  bodyFat(p) {
    if (p.bf != null) return { v: p.bf, src: 'profil' };
    if (K.body && p.measures && p.measures.length) {
      const s = K.body.bfSeries(p);
      if (s.length) return { v: s[s.length - 1].v, src: 'mensurations' };
    }
    const h = K.health && K.health.latest(p, 'bf', 90);
    if (h) return { v: h.v, src: 'Santé' };
    return null;
  },

  /* Dépense du jour, poste par poste (v0.20). bmr facultatif. */
  activity(p, bmr, simple) {
    bmr = bmr || this.bmrInfo(p, simple).bmr;
    const w = p.weight, h = p.height || 175;
    const job = !!(K.program && K.program.prefs && K.program.prefs(p).job === 'physique');
    if (simple) {
      // Calcul simple : facteur d'activité classique selon les séances prévues (+ métier physique).
      const tr = this.training(p);
      const f = Math.min(6, Math.max(2, Math.round(Number(p.freq) || 3)));
      const pal = ACTIVITY[f] + (job ? 0.15 : 0);
      const tdee = bmr * pal;
      return {
        pal, tdee, train: tr.perWeek * tr.min / 60 * 4 * w / 7,
        parts: { base: Math.round(tdee), walk: 0, train: 0, job: job ? Math.round(bmr * 0.15) : 0 },
        src: 'facteur d\'activité classique ×' + String(pal).replace('.', ',') + ' (' + f + ' séances/sem. prévues' + (job ? ', métier physique' : '') + ')'
      };
    }
    const known = K.health ? K.health.avg(p, 'steps', 14, 7) : null;
    const steps = known != null ? known : job ? 9000 : 5500;
    const walk = Math.max(0, steps - 2500) * (h * 0.415 / 100) / 1000 * 0.55 * w;
    const tr = this.training(p);
    const train = tr.perWeek * tr.min / 60 * 4 * w / 7;
    const jobK = job ? bmr * (known != null ? 0.10 : 0.15) : 0;
    const base = bmr * 1.35;
    const tdee = base + walk + train + jobK;
    const stepsTxt = known != null ? Math.round(known / 100) * 100 + ' pas/jour (Santé)' : '~' + steps.toLocaleString('fr-FR') + ' pas/jour supposés';
    const trTxt = String(tr.perWeek).replace('.', ',') + ' séance' + (tr.perWeek > 1 ? 's' : '') + '/sem. de ~' + tr.min + ' min' + (tr.real ? ', faites' : ', prévues');
    return {
      pal: Math.round(tdee / bmr * 1000) / 1000, tdee, train,
      parts: { base: Math.round(base), walk: Math.round(walk), train: Math.round(train), job: Math.round(jobK) },
      src: 'métabolisme et vie courante ' + Math.round(base) + ' + marche ' + Math.round(walk) + ' (' + stepsTxt + ') + séances ' + Math.round(train) + ' (' + trTxt + ')' + (job ? ' + métier physique ' + Math.round(jobK) : '') + ' kcal'
    };
  },

  /* Jours d'entraînement du programme : 0 = lundi. */
  isTraining(p, date) {
    if (!p.program || !Array.isArray(p.program.days)) return false;
    const [y, m, d] = date.split('-').map(Number);
    const wd = (new Date(y, m - 1, d).getDay() + 6) % 7;
    return p.program.days.some((x) => x.weekday === wd && x.exercises && x.exercises.length);
  },

  /* Repères du jour. date facultative (jour d'entraînement : +glucides, jours de repos compensés). */
  targets(p, date, opts) {
    const n = this.settings(p);
    const g = GOALS[n.goalKey];
    const prec = opts && opts.full ? { simple: false, have: [], miss: [] } : this.precision(p);
    const bi = this.bmrInfo(p, prec.simple), bmr = bi.bmr, lbm = bi.lbm, bf = bi.bf;
    const act = this.activity(p, bmr, prec.simple);
    const tdee = act.tdee;
    // Écart calorique visé.
    let delta = 0;
    const notes = [];
    if (n.autoWhy) notes.push(n.autoWhy);
    if (n.goalKey === 'perte') {
      let rate = Math.min(n.rate, p.weight * 0.01);
      if (rate < n.rate) notes.push('Rythme limité à 1 % du poids par semaine pour garder le muscle.');
      delta = -rate * KCAL_PER_KG / 7;
      if (-delta > tdee * 0.25) { delta = -tdee * 0.25; notes.push('Déficit plafonné à 25 % de ta dépense.'); }
    } else if (n.goalKey === 'prise') {
      delta = n.rate * KCAL_PER_KG / 7;
      const cap = p.level === 'avance' ? 0.10 : p.level === 'debutant' ? 0.15 : 0.12;
      if (delta > tdee * cap) { delta = tdee * cap; notes.push('Surplus plafonné à ' + Math.round(cap * 100) + ' % : au-delà, c\'est surtout du gras.'); }
    } else if (n.goalKey === 'recompo') delta = -tdee * 0.05;
    const floor = Math.max(p.sex === 'F' ? 1200 : 1500, Math.round(bmr));
    let base = tdee + delta + n.adjust;
    if (base < floor) { base = floor; notes.push('Plancher de ' + r10(floor) + ' kcal (ton métabolisme de base) : en dessous, consulte un professionnel.'); }
    // Énergie disponible pour le corps une fois l'entraînement payé (CIO 2023).
    if (lbm) {
      const minEA = (p.sex === 'F' ? 30 : 25) * lbm + act.train;
      if (base < minEA) { base = minEA; notes.push('Relevé à ' + r10(minEA) + ' kcal : en dessous, il ne resterait pas assez d\'énergie pour récupérer (hormones, os, immunité) une fois l\'entraînement payé.'); }
    }
    // Jour d'entraînement : +150 kcal (glucides) ; jours de repos : compensation pour garder la même moyenne.
    const trainDays = p.program && p.program.days ? p.program.days.filter((d) => d.exercises && d.exercises.length).length : p.freq;
    const training = date ? this.isTraining(p, date) : null;
    let shift = 0;
    if (training === true) shift = 150;
    else if (training === false && trainDays < 7) shift = -150 * trainDays / (7 - trainDays);
    // v0.28 : cardio noté ce jour-là (calories nettes, estimées) ajouté à l'objectif du jour seulement.
    const cardio = date && K.perso && K.perso.day ? K.perso.day(p, date) : null;
    const cardioK = cardio ? cardio.kcal : 0;
    const kcal = r10(Math.max(floor, base + shift) + cardioK);
    // Protéines : sur le poids, ou sur un poids « corrigé » en cas de % de gras élevé.
    const refWeight = bf && bf.v > (p.sex === 'F' ? 32 : 25) ? lbm / (1 - (p.sex === 'F' ? 0.28 : 0.18)) : p.weight;
    const pk = opts && opts.full ? g.prot : PROT[n.goalKey][LVL(p)];
    let protein = Math.round(refWeight * pk);
    let protTxt = String(pk).replace('.', ',') + ' g/kg' + (opts && opts.full ? '' : ' (niveau ' + ({ debutant: 'débutant', intermediaire: 'intermédiaire', avance: 'avancé' })[LVL(p)] + ')');
    // Sèche d'une personne déjà sèche : protéines sur la masse maigre (Helms 2014 : 2,3-3,1 g/kg).
    if (n.goalKey === 'perte' && lbm && bf.v <= LEAN[sx(p)] && Math.round(2.4 * lbm) > protein) { protein = Math.round(2.4 * lbm); protTxt = '2,4 g par kg de masse maigre (sèche)'; }
    const fat = Math.round(Math.max(p.weight * 0.8, kcal * 0.25 / 9));
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    if (training !== false && carbs < 3 * p.weight) notes.push('Glucides sous 3 g/kg (' + carbs + ' g) : garde-les surtout autour des séances pour la performance et la récupération.');
    return {
      kcal, protein, fat, carbs,
      fiber: Math.max(25, Math.round(kcal / 1000 * 14)),
      sugarMax: Math.round(kcal * 0.10 / 4),
      salt: 5,
      water: Math.round((p.weight * 35 + (training ? 500 : 0)) / 100) / 10,
      bmr: Math.round(bmr), bmrMethod: bi.method,
      pal: act.pal, palSrc: act.src, parts: act.parts, tdee: Math.round(tdee), protTxt,
      delta: Math.round(delta), adjust: n.adjust, training, cardio: cardioK, cardioList: cardio ? cardio.list : [],
      goalKey: n.goalKey, goal: g.label + (n.rate ? ' (' + String(n.rate).replace('.', ',') + ' kg/sem.)' : ''),
      rate: n.rate, meals: n.meals, notes, simple: prec.simple, have: prec.have, miss: prec.miss
    };
  },

  /* Ancien calcul (jusqu'à v0.19), gardé uniquement pour la migration : moyenne du jour, ajustement compris. */
  _legacyKcal(p) {
    const n = this.normalize(p.nutri);
    const goalKey = n.goal === 'auto' ? (AUTO[p.style] || 'maintien') : n.goal;
    let rate = n.rate == null ? GOALS[goalKey].rate : n.rate;
    if (goalKey === 'maintien' || goalKey === 'recompo') rate = 0;
    const bf = this.bodyFat(p), lbm = bf ? p.weight * (1 - bf.v / 100) : null;
    const bmr = lbm ? 370 + 21.6 * lbm : 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'F' ? -161 : 5);
    const steps = K.health ? K.health.avg(p, 'steps', 14, 7) : null;
    const pal = steps != null ? (steps < 5000 ? 1.3 : steps < 7500 ? 1.4 : steps < 10000 ? 1.5 : steps < 12500 ? 1.6 : 1.7) + p.freq * 0.025 : (ACTIVITY[p.freq] || 1.5);
    const tdee = bmr * pal;
    let delta = 0;
    if (goalKey === 'perte') delta = Math.max(-Math.min(rate, p.weight * 0.01) * KCAL_PER_KG / 7, -tdee * 0.25);
    else if (goalKey === 'prise') delta = Math.min(rate * KCAL_PER_KG / 7, tdee * 0.15);
    else if (goalKey === 'recompo') delta = -tdee * 0.05;
    return r10(Math.max(p.sex === 'F' ? 1200 : 1500, tdee + delta + n.adjust));
  },
  /* v0.20 : passage au nouveau calcul, une seule fois par profil, sans rien perdre.
     - Ajustement déjà accepté (calé sur la balance) : on garde exactement le même total.
     - Sinon : nouveau calcul, et une carte explique l'écart (from → to) s'il dépasse 50 kcal.
     Renvoie true si le profil a changé. */
  migrate(p) {
    if (!p || typeof p !== 'object') return false;
    const n = this.normalize(p.nutri);
    if (n.engine === ENGINE) return false;
    try {
      if (p.weight > 0 && p.height > 0 && p.age > 0) {
        // Total d'avant : calcul v0.20 si le profil y était déjà passé, sinon l'ancien calcul (≤ v0.19).
        const old = n.engine === 2 ? (n.recalc ? n.recalc.from : this.targets(Object.assign({}, p, { nutri: n }), null, { full: true }).kcal) : this._legacyKcal(p);
        p.nutri = Object.assign({}, n, { engine: ENGINE, recalc: null });
        const neu = this.targets(p).kcal;
        const history = (p.sessions && p.sessions.length) || (p.weightLog && p.weightLog.length > 1);
        if (n.adjust) p.nutri.adjust = clamp(Math.round(n.adjust + old - neu), -600, 600);
        else if (history && !p.isDemo && Math.abs(neu - old) >= 50) {
          p.nutri.recalc = { from: old, to: neu, at: today() };
          p.nutri.adjustAt = today(); // les pesées d'avant suivaient l'ancien total : 14 jours avant de proposer une correction
        }
      } else p.nutri = Object.assign({}, n, { engine: ENGINE });
    } catch (e) { p.nutri = Object.assign({}, n, { engine: ENGINE }); }
    return true;
  },
  /* Carte « objectifs recalculés » vue. */
  ackRecalc(p) { if (p && p.nutri && p.nutri.recalc) { p.nutri.recalc = null; return true; } return false; },

  /* Répartition par repas. */
  mealTargets(p, date) {
    const t = this.targets(p, date);
    return MEALS[t.meals].map(([name, share]) => ({ name, share, kcal: r10(t.kcal * share), prot: Math.round(t.protein * share) }));
  },

  /* Tendance du poids : pente en kg/semaine sur les 28 derniers jours (régression). */
  trend(p, days) {
    const from = addDays(today(), -(days || 28));
    const pts = (p.weightLog || []).filter((e) => e.date >= from);
    if (pts.length < 4) return null;
    const span = dayNum(pts[pts.length - 1].date) - dayNum(pts[0].date);
    if (span < 14) return null;
    const xs = pts.map((e) => dayNum(e.date)), ys = pts.map((e) => e.kg);
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
    return { perWeek: Math.round(num / den * 7 * 100) / 100, n: pts.length, span };
  },

  /* Ajustement conseillé d'après la balance (au plus une fois tous les 14 jours). */
  adaptive(p) {
    const n = this.settings(p);
    const tr = this.trend(p);
    if (!tr) return null;
    const expected = n.goalKey === 'perte' ? -n.rate : n.goalKey === 'prise' ? n.rate : 0;
    const gap = tr.perWeek - expected; // > 0 : le poids monte plus que prévu
    const tol = n.goalKey === 'prise' ? 0.15 : 0.2;
    const res = { trend: tr.perWeek, expected, ok: Math.abs(gap) <= tol, suggest: 0 };
    if (!res.ok) res.suggest = Math.max(-250, Math.min(250, -Math.round(gap * KCAL_PER_KG / 7 / 50) * 50));
    if (n.adjustAt && dayNum(today()) - dayNum(n.adjustAt) < 14) res.suggest = 0; // laisser le temps au dernier ajustement
    return res;
  },
  applyAdjust(p, kcal) {
    const n = this.normalize(p.nutri);
    n.adjust = Math.max(-600, Math.min(600, n.adjust + kcal));
    n.adjustAt = today();
    p.nutri = n;
  },

  /* Date estimée pour atteindre le poids visé. */
  eta(p) {
    const n = this.settings(p);
    if (!n.targetWeight) return null;
    const diff = n.targetWeight - p.weight;
    if (Math.abs(diff) < 0.3) return { reached: true };
    const tr = this.trend(p);
    let rate = tr && Math.sign(tr.perWeek) === Math.sign(diff) && Math.abs(tr.perWeek) >= 0.05 ? Math.abs(tr.perWeek) : n.rate;
    const src = rate === n.rate ? 'rythme prévu' : 'tendance réelle';
    if (!rate) return { wrongWay: true, diff };
    if ((diff < 0 && n.goalKey === 'prise') || (diff > 0 && n.goalKey === 'perte')) return { wrongWay: true, diff };
    const weeks = Math.abs(diff) / rate;
    return { weeks: Math.ceil(weeks), date: addDays(today(), Math.ceil(weeks * 7)), src, diff };
  },

  /* ---------- Journée type : aliments de base + quantités ---------- */
  /* Composition de chaque type de repas : pour chaque case, les aliments qui s'y prêtent
     (pas de pâtes au petit-déjeuner ni de flocons d'avoine au dîner). */
  _slots(name) {
    const BRK_C = [32140, 7110, 7007, 7352, 7130], MAIN_C = [9104, 9125, 9811, 9871, 4028, 4102, 9341, 9683, 20587, 20507];
    const BRK_P = (k) => (k[1] === 'D' && k[0] !== 12115) || k[0] === 22000 || k[0] === 28906;
    const MAIN_G = [17270, 13004, 15000, 15005];
    if (/Petit/.test(name)) return [BRK_P, (k) => BRK_C.includes(k[0]), (k) => k[1] === 'F'];
    if (/Collation/.test(name)) return [BRK_P, (k) => k[1] === 'F' || (k[1] === 'G' && !MAIN_G.slice(0, 2).includes(k[0])), (k) => BRK_C.includes(k[0])];
    return [(k) => k[1] === 'P', (k) => MAIN_C.includes(k[0]) && k[1] === 'C', (k) => k[1] === 'V', (k) => MAIN_G.includes(k[0])];
  },
  plan(p, date, seed, o) {
    const F = K.foods;
    const allowed = F.allowed(p);
    const meals = (o && o.meals) || this.mealTargets(p, date);
    const s0 = (seed == null ? dayNum(date || today()) : seed);
    let pick = 0;
    const used = new Set((o && o.avoid) || []);
    const ROLE_OF = (fn) => allowed.filter(fn).map((k) => k[1])[0];
    const choose = (fn) => {
      // Aliment adapté au repas et pas encore utilisé ; sinon même rôle ailleurs ; sinon on accepte une répétition.
      const role = ROLE_OF(fn) || null;
      let opts = allowed.filter((k) => fn(k) && !used.has(k[0]));
      // Idée du jour : 2 fois sur 3, un aliment que la personne mange déjà.
      if (o && o.prefer && opts.length) { const pr = opts.filter(o.prefer); if (pr.length && (s0 + pick) % 3 !== 2) opts = pr; }
      if (!opts.length && role) opts = allowed.filter((k) => k[1] === role && !used.has(k[0]) && k[0] !== 32140);
      if (!opts.length) opts = allowed.filter(fn);
      if (!opts.length) return null;
      const k = opts[(s0 * 7 + (pick++) * 13) % opts.length];
      used.add(k[0]);
      return k;
    };
    const COUNT = /œuf|tranche|banane|pomme|orange|kiwi|pot|verre|steak|filet|pavé|escalope|demi-avocat/;
    const round = (k, g) => {
      if (COUNT.test(k[3])) return Math.max(1, Math.round(g / k[4])) * k[4];
      return Math.max(5, Math.round(g / 5) * 5);
    };
    return meals.map((m, mi) => {
      const items = [];
      const slots = this._slots(m.name);
      const picks = slots.map((fn) => choose(fn)).filter(Boolean);
      const per = (k) => F.product(k[0]).per;
      // 1) légumes, fruits, matières grasses : portion standard
      picks.filter((k) => 'VFG'.includes(k[1])).forEach((k) => items.push({ k, g: k[0] === 15000 || k[0] === 15005 ? 15 : k[4] }));
      const sum = (f) => items.reduce((a, it) => a + per(it.k)[f] * it.g / 100, 0);
      // 2) source de protéines : couvrir la part de protéines du repas
      const pk = picks.find((k) => 'PD'.includes(k[1]));
      if (pk) {
        const need = Math.max(0, m.prot - sum('prot'));
        const g = per(pk).prot > 0 ? need / per(pk).prot * 100 : pk[4];
        items.push({ k: pk, g: round(pk, Math.min(pk[4] * (pk[3] === 'œuf' ? 4 : 2), Math.max(pk[4] * 0.5, g))) });
      }
      // 3) féculent : compléter les calories
      const ck = picks.find((k) => k[1] === 'C');
      if (ck) {
        const g = (m.kcal - sum('kcal')) / per(ck).kcal * 100;
        if (g >= 40) items.push({ k: ck, g: round(ck, Math.min(ck[4] * (/morceau|tranche/.test(ck[3]) ? 3 : ck[3] === 'galette' ? 8 : 5), 550, g)) });

      }
      // Gros besoins (ou pas de féculent possible) : on complète avec la matière grasse ou le fruit (≤ 3 portions).
      ['G', 'F'].forEach((role) => {
        const it = items.find((x) => x.k[1] === role);
        const miss = m.kcal - sum('kcal');
        if (it && miss > m.kcal * 0.08) it.g = round(it.k, Math.min(it.k[4] * (o && o.light ? 2 : 4), it.g + miss / per(it.k).kcal * 100));
      });
      const tot = { kcal: 0, prot: 0, carb: 0, fat: 0 };
      const lines = items.map((it) => {
        const v = per(it.k);
        ['kcal', 'prot', 'carb', 'fat'].forEach((f) => { tot[f] += v[f] * it.g / 100; });
        return { code: it.k[0], name: it.k[5], g: it.g, text: F.portionText(it.k[0], it.g), kcal: Math.round(v.kcal * it.g / 100), prot: Math.round(v.prot * it.g / 100) };
      });
      Object.keys(tot).forEach((f) => { tot[f] = Math.round(tot[f]); });
      return { name: m.name, target: m, items: lines, total: tot };
    });
  },

  /* ---------- Conseils du jour à partir du journal ---------- */
  advice(p, date, list) {
    const t = this.targets(p, date);
    const s = K.food.archived(p, date) ? K.food.dayTotals(p, date) : K.food.totals(list); // jour ancien : total gardé
    const out = [];
    if (!list.length) return { t, s, tips: [{ type: 'info', k: 'kcal', text: this.settings(p).set
      ? 'Rien de noté. Objectif du jour : ' + t.kcal + ' kcal dont ' + t.protein + ' g de protéines.'
      : 'Rien de noté. Règle ton objectif (perdre, maintenir, prendre) pour avoir tes repères du jour.' }], filler: null, heavy: [] };
    const remK = t.kcal - s.kcal, remP = t.protein - s.prot;
    const isToday = date === today();
    let filler = null;
    if (remK > 80) {
      out.push({ type: 'info', k: 'kcal', text: 'Il te reste ' + remK + ' kcal' + (remP > 0 ? ' et ' + remP + ' g de protéines' : '') + '.' });
      if (remP >= 15) filler = this.filler(p, remP, remK);
    } else if (s.kcal > t.kcal * 1.1) {
      out.push({ type: 'warn', k: 'kcal', text: 'Objectif dépassé de ' + (s.kcal - t.kcal) + ' kcal. Pas de panique : c\'est la moyenne de la semaine qui compte. ' + (t.goalKey === 'perte' ? 'Tu peux retirer ~' + r10((s.kcal - t.kcal) / 3) + ' kcal sur chacun des 3 prochains jours, sans descendre sous ' + (p.sex === 'F' ? 1200 : 1500) + ' kcal.' : 'Reprends simplement ton objectif demain.') });
    } else out.push({ type: 'ok', k: 'kcal', text: 'Calories dans la cible (' + s.kcal + ' / ' + t.kcal + ').' });
    if (remP > 0 && remK <= 80) out.push({ type: 'warn', k: 'prot', text: 'Protéines un peu courtes (' + s.prot + ' / ' + t.protein + ' g) : demain, ajoute une source de protéines au petit-déjeuner.' });
    else if (remP <= 0) out.push({ type: 'ok', k: 'prot', text: 'Protéines atteintes (' + s.prot + ' g).' });
    const known = list.filter((e) => e.fib != null);
    if (known.length >= list.length * 0.6) {
      if (s.fib < t.fiber * (isToday ? 0.5 : 0.8)) out.push({ type: 'warn', text: 'Fibres : ' + s.fib + ' / ' + t.fiber + ' g. Ajoute légumes, fruits entiers, légumineuses ou pain complet (satiété, transit).' });
      if (s.sug > t.sugarMax) out.push({ type: 'warn', text: 'Sucres : ' + s.sug + ' g (repère OMS < ' + t.sugarMax + ' g de sucres ajoutés ; les fruits entiers et le lait sont comptés ici, donc c\'est un repère large).' });
      if (s.salt > t.salt) out.push({ type: 'warn', text: 'Sel : ' + K.ui.fmtNum(s.salt, 1) + ' g (repère OMS < 5 g). Plats préparés, charcuterie, fromage et pain sont les gros contributeurs.' });
    }
    // Aliments qui pèsent le plus (si dépassement ou sucre/sel élevés).
    const heavy = s.kcal > t.kcal * 1.05 ? list.slice().sort((a, b) => b.kcal - a.kcal).filter((e) => e.kcal >= 150).slice(0, 3) : [];
    return { t, s, tips: out, filler, heavy };
  },

  /* Idée de repas pour la suite de la journée (v0.29.1), à partir de 14 h seulement :
     prochain repas pas encore noté (collation l'après-midi, dîner le soir), dimensionné sur
     ce qui reste (kcal et protéines) partagé entre les repas restants, avec des aliments que
     la personne mange déjà et pas ceux déjà mangés aujourd'hui. shift = « une autre idée ». */
  IDEA_FROM: 14,
  idea(p, date, list, now, shift) {
    now = now || new Date();
    if (date !== today() || !this.settings(p).set) return null;
    const h = now.getHours() + now.getMinutes() / 60;
    if (h < this.IDEA_FROM) return null;
    const t = this.targets(p, date), s = K.food.totals(list);
    const remK = t.kcal - s.kcal, remP = Math.max(0, t.protein - s.prot);
    if (remK < 150) return null;
    const meals = this.mealTargets(p, date), n = meals.length;
    const logged = new Set(list.map((e) => Math.min(e.meal || 0, n - 1)));
    const at = (name) => /Dîner/.test(name) ? 19 : /Collation matin/.test(name) ? 10 : /Collation/.test(name) ? 16 : /Déjeuner/.test(name) ? 12.5 : 8;
    // Repas encore à venir : pas noté, et pas déjà passé (une collation de 16 h n'est plus proposée après 17 h 30).
    let rest = meals.map((m, i) => ({ m, i })).filter((x) => !logged.has(x.i) && at(x.m.name) >= 14 && (at(x.m.name) + 1.5 > h || /Dîner/.test(x.m.name)));
    let target;
    if (h >= 21.5 || !rest.length) {
      // Tard le soir ou tous les repas notés : petite collation seulement.
      const i = Math.min(n - 1, meals.findIndex((m) => /Collation/.test(m.name) && !/matin/.test(m.name)) >= 0 ? meals.findIndex((m) => /Collation/.test(m.name) && !/matin/.test(m.name)) : n - 1);
      target = { name: 'Collation', i, kcal: Math.min(remK, h >= 21.5 ? 300 : 450), prot: Math.min(remP, 30), late: true };
      rest = [];
    } else {
      const tot = rest.reduce((a, x) => a + x.m.kcal, 0) || 1, f = rest[0].m.kcal / tot;
      // Pas plus de 1,3 fois la part habituelle de ce repas : le reste ira au repas suivant (ou à la moyenne de la semaine).
      const cap = rest[0].m.kcal * 1.3;
      target = { name: rest[0].m.name, i: rest[0].i, kcal: Math.max(150, r10(Math.min(remK, remK * f, cap))), prot: Math.round(Math.min(remP * f, rest[0].m.prot * 1.5)) };
    }
    // Aliments habituels (30 derniers jours) ; ceux d'aujourd'hui sont évités.
    const days = (K.food.data(p).days) || {}, freq = {};
    Object.keys(days).filter((d) => d >= addDays(date, -30) && d < date).forEach((d) => (days[d] || []).forEach((e) => { if (e.code) freq[String(e.code)] = (freq[String(e.code)] || 0) + 1; }));
    const avoid = list.map((e) => Number(e.code)).filter((c) => c > 0);
    const seed = dayNum(date) * 31 + list.length * 7 + (shift || 0) * 5 + (target.late ? 1 : 0);
    const make = (sd) => this.plan(p, date, sd, { meals: [{ name: target.late ? 'Collation' : target.name, kcal: target.kcal, prot: target.prot }], light: true, avoid, prefer: (k) => freq[String(k[0])] > 0 })[0];
    let m = make(seed);
    // v0.36.1 : tard le soir, la collation reste petite (certains jours le tirage dépassait : 343 kcal pour 300).
    for (let k = 1; target.late && m && m.total.kcal > target.kcal * 1.06 && k <= 8; k++) {
      const o = make(seed + k * 13);
      if (o && o.items.length && o.total.kcal < m.total.kcal) m = o;
    }
    if (!m || !m.items.length) return null;
    return { name: target.name, meal: target.i, kcal: target.kcal, prot: target.prot, habit: m.items.filter((it) => freq[String(it.code)] > 0).length, items: m.items, total: m.total, remK, remP, next: rest[1] ? rest[1].m.name : null, late: !!target.late };
  },

  /* Aliment autorisé qui comble au mieux les protéines manquantes sans dépasser les calories. */
  filler(p, remP, remK) {
    const F = K.foods;
    const best = F.allowed(p).filter((k) => 'PD'.includes(k[1])).map((k) => {
      const v = F.product(k[0]).per;
      let g = Math.min(remP / v.prot * 100, k[4] * 2);
      if (v.kcal * g / 100 > remK) g = remK / v.kcal * 100;
      g = Math.round(g / 5) * 5;
      return { k, g, prot: Math.round(v.prot * g / 100), kcal: Math.round(v.kcal * g / 100), ratio: v.prot / v.kcal };
    }).filter((x) => x.g >= 30).sort((a, b) => b.ratio - a.ratio).slice(0, 3);
    return best.map((x) => ({ code: x.k[0], name: x.k[5], g: x.g, text: F.portionText(x.k[0], x.g), prot: x.prot, kcal: x.kcal }));
  }
};
})();
