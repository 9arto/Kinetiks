/* ============================================================================
   Kinetiks — REPÈRES NUTRITION (estimation, pas une prescription)
   - Métabolisme de base : Mifflin-St Jeor (1990), la formule la plus juste
     en moyenne chez l'adulte (revue ADA, Frankenfield 2005), erreur ±10 %.
   - Protéines : 1,6 g/kg/jour suffit en moyenne pour la prise de muscle,
     jusqu'à 2,2 g/kg sans bénéfice net au-delà (méta-analyse Morton 2018).
     En déficit, viser le haut de la fourchette aide à garder le muscle.
   - Lipides : ~0,8-1 g/kg (≥ 20 % des calories), le reste en glucides.
   ============================================================================ */
window.K = window.K || {};

(() => { // isolé : les constantes ci-dessous ne débordent pas sur les autres fichiers


const ACTIVITY = { 2: 1.375, 3: 1.45, 4: 1.55, 5: 1.6, 6: 1.7 };
const GOAL = {
  hypertrophie: { factor: 1.07, protein: 1.8, label: 'surplus +5-10 %' },
  powerbuilding: { factor: 1.07, protein: 1.8, label: 'surplus +5-10 %' },
  force: { factor: 1.03, protein: 1.8, label: 'maintien +' },
  heavyduty: { factor: 1.05, protein: 1.8, label: 'léger surplus' },
  perte_gras: { factor: 0.8, protein: 2.0, label: 'déficit ~20 %' },
  calisthenie: { factor: 1.0, protein: 1.6, label: 'maintien' },
  athletique: { factor: 1.02, protein: 1.7, label: 'maintien' },
  longevite: { factor: 1.0, protein: 1.6, label: 'maintien' }
};

K.nutrition = {
  targets(p) {
    const bmr = K.profiles.metrics(p).bmr;
    const tdee = bmr * (ACTIVITY[p.freq] || 1.5);
    const g = GOAL[p.style] || GOAL.longevite;
    const kcal = Math.round(tdee * g.factor / 10) * 10;
    // En surpoids marqué, calculer les protéines sur le poids total surestime : on plafonne.
    const refWeight = p.bf != null && p.bf > (p.sex === 'F' ? 32 : 25)
      ? p.weight * (1 - p.bf / 100) / (1 - (p.sex === 'F' ? 0.28 : 0.18))
      : p.weight;
    const protein = Math.round(refWeight * g.protein);
    const fat = Math.round(Math.max(p.weight * 0.9, kcal * 0.22 / 9));
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { kcal, protein, fat, carbs, tdee: Math.round(tdee), goal: g.label };
  }
};
})();
