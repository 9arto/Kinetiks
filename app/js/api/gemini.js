/* ============================================================================
   Kinetiks — COACH IA (Google Gemini, appel direct depuis le téléphone)
   - Les noms de modèles Google changent souvent (gemini-3.x-flash…). Plutôt que
     d'écrire un nom en dur, on demande à Google la liste des modèles de la clé,
     on les classe (Flash récent d'abord, puis Flash-Lite) et on ESSAIE dans cet
     ordre : en offre gratuite, certains modèles ont un quota de 0 ou de 20/jour.
     Le premier qui répond vraiment est retenu (7 jours) ; s'il échoue plus tard
     (quota du jour épuisé, modèle retiré), on passe au suivant tout seul.
   - La clé part dans un en-tête (x-goog-api-key), jamais dans l'adresse.
   - Données envoyées : profil sportif SANS le prénom, programme, dernières séances.
   ============================================================================ */
window.K = window.K || {};

(() => {

const BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const MODEL_KEY = 'kinetiks_gemini_model';
const FALLBACK = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
const MAX_TRIES = 6;

const SYSTEM = [
  'Tu es le coach de musculation de l\'appli Kinetiks. Réponds en français, tutoiement, ton direct et motivant, sans flatterie.',
  'Base-toi sur les données fournies (profil, programme, séances). Sois concret : exercices, séries, répétitions, charges, repos.',
  'Appuie-toi sur le consensus scientifique (double progression, 10-20 séries/muscle/semaine pour l\'hypertrophie, RIR 0-3, 1,6-2,2 g/kg de protéines).',
  'Si une donnée manque, dis-le au lieu d\'inventer. Réponses courtes : 150 mots maximum sauf si on te demande un plan détaillé.',
  'Sécurité : tu n\'es pas médecin. Douleur vive, articulaire, qui dure, ou malaise → arrêter l\'exercice et consulter. Pas de conseil sur produits dopants ni médicaments.',
  'Mise en forme : phrases courtes, listes avec « - », **gras** pour l\'essentiel. Pas de tableaux.',
  '',
  'MODIFIER LES SÉANCES : quand l\'utilisateur demande de changer, adapter ou alléger une séance ou sa semaine, explique ton choix en 2-4 lignes puis termine par UN bloc de données, exactement sous cette forme :',
  '```kinetiks',
  '{"portee":"seance","resume":"phrase courte","changes":[{"op":"remplacer","jour":"d0","de":"id_actuel","par":"id_nouveau"}]}',
  '```',
  'Règles du bloc :',
  '- "portee" : "seance" (cette séance seulement, par défaut) ou "semaine" (toute la semaine en cours). Jamais de changement définitif : l\'utilisateur le fait lui-même dans l\'onglet Programme.',
  '- Actions possibles dans "changes" : {"op":"remplacer","jour","de","par"} ; {"op":"ajouter","jour","ex"} ; {"op":"retirer","jour","ex"} ; {"op":"series","jour","ex","n"} (1 à 6) ; {"op":"reps","jour","ex","min","max"} (1 à 30).',
  '- "jour" = identifiant de séance donné dans les données (d0, d1…). Sans "jour", l\'action vaut pour toutes les séances qui contiennent l\'exercice.',
  '- Optionnel : "envie" = une des envies possibles listées dans les données (ex. "leger", "maison"), pour ajuster toute la semaine.',
  '- N\'utilise QUE des identifiants d\'exercices de la liste EXERCICES AUTORISÉS (ils respectent le matériel et les douleurs). N\'invente jamais d\'identifiant.',
  '- Pas de bloc si l\'utilisateur pose seulement une question. Un seul bloc par réponse. Dis-lui qu\'il peut appliquer ou refuser avec les boutons sous ta réponse.'
].join('\n');

const err = (code, msg) => { const e = new Error(msg); e.code = code; return e; };

K.gemini = {
  key() { const p = K.profiles.active(); return p ? p.geminiKey : ''; },
  enabled() { return !!(K.FEATURES && K.FEATURES.coachIA) && !!this.key(); },

  async _fetch(path, opts) {
    let res;
    try {
      res = await fetch(BASE + path, Object.assign({}, opts, {
        headers: Object.assign({ 'x-goog-api-key': this.key(), 'Content-Type': 'application/json' }, (opts && opts.headers) || {})
      }));
    } catch (e) { throw err('network', 'Pas de connexion internet (ou Google injoignable).'); }
    let body = null;
    try { body = await res.json(); } catch (e) {}
    if (res.ok) return body;
    const reason = body && body.error ? (body.error.status || '') + ' ' + (body.error.message || '') : '';
    if (/API_KEY_INVALID|API key not valid|API key expired/i.test(reason) || (res.status === 400 && /API_KEY|api key/i.test(reason))) throw err('invalid_key', 'Clé Gemini refusée : vérifie-la dans ton profil (rond en haut à droite).');
    if (/SERVICE_DISABLED|has not been used|is disabled|API_KEY_SERVICE_BLOCKED/i.test(reason)) throw err('invalid_key', 'L\'API Gemini n\'est pas activée pour cette clé. Crée la clé sur aistudio.google.com (bouton « Get API key »), c\'est le plus simple.');
    if (/location is not supported|FAILED_PRECONDITION/i.test(reason)) throw err('region', 'Google refuse l\'offre gratuite depuis ce pays pour cette clé.');
    if (res.status === 401) throw err('invalid_key', 'Clé Gemini refusée.');
    if (res.status === 403) throw err('model_denied', 'Ce modèle n\'est pas accessible avec cette clé.');
    if (res.status === 404) throw err('not_found', 'Modèle introuvable.');
    if (res.status === 429 && /limit: ?0\b|free_tier.*limit: ?0/i.test(reason)) throw err('no_free', 'Ce modèle n\'est pas gratuit avec cette clé.');
    if (res.status === 429 && /per ?day|PerDay|daily/i.test(reason)) throw err('day_limit', 'Limite gratuite du jour atteinte (elle repart à 9 h, heure de Paris).');
    if (res.status === 429) throw err('rate_limited', 'Trop de questions d\'un coup : attends une minute.');
    if (res.status === 400 && /model|not supported|unsupported/i.test(reason)) throw err('model_denied', 'Modèle non utilisable.');
    if (res.status >= 500) throw err('server', 'Google ne répond pas correctement pour l\'instant, réessaie plus tard.');
    throw err('other', 'Erreur Gemini (' + res.status + ').');
  },

  /* Classe un nom de modèle : Flash récent d'abord, Lite ensuite, le reste à éviter. */
  _rank(id) {
    if (!/^gemini-/.test(id) || !/flash/.test(id)) return -1;
    if (/image|tts|audio|live|embedding|thinking|exp|vision|native/.test(id)) return -1;
    const v = /^gemini-(\d+(?:\.\d+)?)/.exec(id);
    let score = v ? Number(v[1]) * 10 : 0;
    if (/lite/.test(id)) score -= 5;
    if (/preview/.test(id)) score -= 3;
    if (/-\d{3}$|-\d{2}-\d{4}$/.test(id)) score -= 1; // versions datées : on préfère le nom stable
    return score;
  },

  /* Liste des modèles candidats, du meilleur au moins bon. */
  async candidates() {
    let ids = [];
    try {
      const list = await this._fetch('models?pageSize=1000', { method: 'GET' });
      ids = ((list && list.models) || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((n) => this._rank(n) >= 0)
        .sort((a, b) => this._rank(b) - this._rank(a));
    } catch (e) {
      if (e.code === 'invalid_key' || e.code === 'network') throw e;
    }
    // Les alias « -latest » en secours : Google les fait pointer vers le Flash du moment.
    FALLBACK.forEach((f) => { if (!ids.includes(f)) ids.push(f); });
    return ids;
  },

  saved() {
    try {
      const c = JSON.parse(K.SafeStorage.getItem(MODEL_KEY) || 'null');
      if (c && c.id && Date.now() - c.at < 7 * 86400000) return c.id;
    } catch (e) {}
    return null;
  },

  /* Essaie les modèles dans l'ordre jusqu'à une vraie réponse. Erreurs « de modèle »
     (pas gratuit, quota du jour, introuvable, refusé) → on passe au suivant ;
     erreurs « de clé » ou réseau → on s'arrête tout de suite. */
  async run(body, force) {
    const first = force ? null : this.saved();
    let list = first ? [first] : [];
    let listed = false;
    let last = null;
    const tried = new Set();
    for (let n = 0; n < MAX_TRIES + 1; n++) {
      if (!list.length) {
        if (listed) break;
        listed = true;
        list = (await this.candidates()).filter((m) => !tried.has(m));
        if (!list.length) break;
      }
      const model = list.shift();
      if (tried.has(model)) continue;
      tried.add(model);
      try {
        const data = await this._fetch('models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', body });
        K.SafeStorage.setItem(MODEL_KEY, JSON.stringify({ id: model, at: Date.now() }));
        return { model, data };
      } catch (e) {
        if (!['not_found', 'model_denied', 'no_free', 'day_limit', 'server'].includes(e.code)) throw e;
        last = e;
      }
      if (tried.size >= MAX_TRIES) break;
    }
    K.SafeStorage.removeItem(MODEL_KEY);
    if (last && last.code === 'day_limit') throw last;
    throw err(last ? last.code : 'other', 'Aucun modèle Gemini n\'a répondu avec cette clé'
      + (last ? ' (dernier essai : ' + last.message.replace(/\.$/, '') + ')' : '') + '. Vérifie que la clé vient bien de aistudio.google.com.');
  },

  /* Vérifie la clé avec une vraie petite question. Renvoie le modèle retenu. */
  async check() {
    const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Réponds juste : OK' }] }], generationConfig: { maxOutputTokens: 256 } });
    return (await this.run(body, true)).model;
  },

  /* Contexte envoyé avec chaque question (sans prénom ni clé). */
  context(p) {
    const lines = [];
    lines.push('PROFIL : ' + (p.sex === 'F' ? 'femme' : 'homme') + ', ' + p.age + ' ans, ' + p.height + ' cm, ' + K.ui.fmtNum(p.weight) + ' kg'
      + (p.bf != null ? ', ' + K.ui.fmtNum(p.bf) + ' % de gras' : '') + '. Niveau : ' + K.OPTIONS.level[p.level]
      + '. Objectif : ' + K.OPTIONS.style[p.style] + '. ' + p.freq + ' séances/semaine. Matériel : ' + K.OPTIONS.equip[p.equip] + '.');
    if (p.weightLog.length >= 2) {
      const a = p.weightLog[Math.max(0, p.weightLog.length - 6)], b = p.weightLog[p.weightLog.length - 1];
      lines.push('POIDS : ' + K.ui.fmtNum(a.kg) + ' kg le ' + a.date + ' → ' + K.ui.fmtNum(b.kg) + ' kg le ' + b.date + '.');
    }
    try {
      const t = K.nutrition.targets(p);
      const n = K.nutrition.settings(p);
      lines.push('OBJECTIF NUTRITION : ' + K.nutrition.GOALS[n.goalKey].label + (n.rate ? ', ' + n.rate + ' kg/semaine' : '') + (n.targetWeight ? ', poids visé ' + n.targetWeight + ' kg' : '')
        + ', ' + n.meals + ' prises/jour, régime : ' + K.nutrition.DIETS[n.diet] + (n.avoid.length ? ', évite : ' + n.avoid.map((a) => K.nutrition.AVOID[a]).join(', ') : '') + '.');
      lines.push('REPÈRES NUTRITION DE L\'APPLI : ' + t.kcal + ' kcal, ' + t.protein + ' g protéines, ' + t.fat + ' g lipides, ' + t.carbs + ' g glucides, ' + t.fiber + ' g fibres (dépense estimée ' + t.tdee + ' kcal).');
      const days = [];
      for (let i = 1; i <= 7; i++) { const d = K.nutrition.addDays(K.ui.today(), -i); const l = K.food.entries(p, d); if (l.length) days.push(K.food.totals(l)); }
      if (days.length) lines.push('JOURNAL ALIMENTAIRE : ' + days.length + ' jour(s) notés sur 7, moyenne ' + Math.round(days.reduce((a, x) => a + x.kcal, 0) / days.length) + ' kcal et ' + Math.round(days.reduce((a, x) => a + x.prot, 0) / days.length) + ' g protéines.');
      const tr = K.nutrition.trend(p);
      if (tr) lines.push('TENDANCE DU POIDS : ' + tr.perWeek + ' kg/semaine sur 28 jours.');
      const hs = K.health.summary(p);
      if (hs) lines.push(hs);
      const r = K.health.readiness(p);
      if (r) lines.push('FORME DU JOUR : ' + { go: 'bonne', moderate: 'moyenne', easy: 'basse, récupération conseillée' }[r.level] + ' (' + r.reasons.join(', ') + ').');
    } catch (e) {}
    const prog = K.tweaks ? K.tweaks.effective(p) : p.program;
    if (prog && prog.days) {
      lines.push('PROGRAMME DE CETTE SEMAINE' + (prog.temp ? ' (ajusté temporairement, le programme habituel revient ensuite)' : '') + ' :');
      prog.days.forEach((d) => {
        lines.push('- ' + K.program.WEEKDAYS[d.weekday] + ' ' + d.name + ' : ' + d.exercises.map((it) => {
          const n = K.sessions.info(it).name;
          return n + ' ' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? 's' : '') + ' RIR ' + it.rir;
        }).join(' ; '));
      });
    }
    const recent = p.sessions.slice(-6);
    if (recent.length) {
      lines.push('DERNIÈRES SÉANCES (charge kg × reps) :');
      recent.forEach((s) => {
        const sm = K.sessions.summary(s);
        lines.push('- ' + s.date + ' ' + s.dayName + ' (' + sm.minutes + ' min) : ' + s.items.map((it) =>
          it.name + ' ' + it.log.map((l) => (l.kg ? K.ui.fmtNum(l.kg) + '×' : '') + l.reps).join('/')).join(' ; ')
          + (s.note ? ' — note : « ' + s.note.slice(0, 200) + ' »' : ''));
      });
    } else lines.push('Aucune séance enregistrée pour l\'instant.');
    if (p.activeSession) lines.push('Une séance (' + p.activeSession.dayName + ') est en cours.');
    lines.push('Date du jour : ' + K.ui.today() + '.');
    if (K.tweaks && prog && prog.days) { try { lines.push(K.tweaks.coachContext(p)); } catch (e) {} }
    return lines.join('\n');
  },

  /* Pose une question. history = [{ role: 'user'|'model', text }]. Renvoie le texte de la réponse. */
  async ask(p, history) {
    if (!this.enabled()) throw err('no_key', 'Ajoute ta clé Gemini dans ton profil (rond en haut à droite).');
    // Le coach se souvient de ce que l'utilisateur a fait de ses propositions.
    const STATE = { pending: 'pas encore décidée', applied: 'appliquée', refused: 'refusée', undone: 'annulée' };
    const contents = history.slice(-10).map((m) => ({ role: m.role, parts: [{ text: m.text + (m.prop ? '\n[Proposition « ' + (m.prop.resume || 'modification') + ' » : ' + (STATE[m.propState] || 'pas encore décidée') + ' par l\'utilisateur]' : '') }] }));
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM + '\n\nDONNÉES DE L\'UTILISATEUR :\n' + this.context(p) }] },
      contents,
      generationConfig: { temperature: 0.5, maxOutputTokens: 3072 }
    });
    const { data } = await this.run(body, false);
    const cand = data && data.candidates && data.candidates[0];
    const text = cand && cand.content && (cand.content.parts || []).map((x) => x.text || '').join('').trim();
    if (!text) {
      if (data && data.promptFeedback && data.promptFeedback.blockReason) throw err('blocked', 'Google a refusé de répondre à cette question.');
      throw err('empty', 'Réponse vide, reformule ta question.');
    }
    return text + (cand.finishReason === 'MAX_TOKENS' ? '\n\n(réponse coupée, demande la suite)' : '');
  }
};
// v0.18.1 : coach IA retiré → modèle mémorisé effacé (la clé l'est dans K.profiles.normalize).
if (K.FEATURES && !K.FEATURES.coachIA && K.SafeStorage) { try { K.SafeStorage.removeItem(MODEL_KEY); } catch (e) {} }
})();
