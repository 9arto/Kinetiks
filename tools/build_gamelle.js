// Régénère app/js/data/gamelle.js : les plats de Gamelle & Panier avec leurs valeurs par portion.
// Lit seulement (ne modifie rien) les fichiers de Gamelle : recipes.js, nutrition.js, groceries.js.
// Même calcul que la fiche nutrition de Gamelle (recettes chiffrées à moins de 70 % exclues).
// Usage : node tools/build_gamelle.js [dossier de Gamelle]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const SRC = process.argv[2] || path.join(__dirname, '..', '..', 'Gamelle et panier', 'Gamelle');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

const ctx = { console, window: {}, globalThis: null, state: { plan: [], lockedSlots: [], portions: 4, recipes: [], checkedGroceries: {}, staples: [] } };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(read('recipes.js'), ctx);
vm.runInContext(read('nutrition.js'), ctx);
vm.runInContext(read('groceries.js') + '\n;this.api = { ingredientGrams, normalizeIngredient };', ctx);
const recipes = ctx.window.DEFAULT_RECIPES;
const GN = ctx.window.GamelleNutrition;
const nameOf = (ing) => ctx.api.normalizeIngredient(ing).name;

// Nom de 60 caractères maximum (limite du journal), coupé entre deux mots.
const short = (t) => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length <= 60 ? t : t.slice(0, 59).replace(/[\s,&-]+\S*$/, '') + '…'; };
const out = [];
let skipped = 0;
recipes.forEach((r) => {
  const n = GN.recipeNutrition(r, ctx.api.ingredientGrams, nameOf);
  const v = n.perPortion;
  if (n.coverage < 0.7 || !v.kcal) { skipped++; return; }
  out.push([short(r.title), v.kcal, v.protein, v.carbs, v.fat]);
});
out.sort((a, b) => a[0].localeCompare(b[0], 'fr'));
const head = '/* ============================================================================\n'
  + '   Kinetiks — PLATS DE GAMELLE & PANIER (généré par tools/build_gamelle.js, ne pas modifier à la main)\n'
  + '   Valeurs par portion calculées par Gamelle (table Ciqual 2025 ANSES, ingrédients pesés tels qu\'achetés) : estimation.\n'
  + '   [nom, kcal, protéines g, glucides g, lipides g] — ' + out.length + ' plats, ' + new Date().toISOString().slice(0, 10) + '.\n'
  + '   ============================================================================ */\n'
  + 'window.K = window.K || {};\nK.gamelleData = ' + JSON.stringify(out).replace(/\],\[/g, '],\n[') + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'app', 'js', 'data', 'gamelle.js'), head);
console.log(out.length + ' plats écrits, ' + skipped + ' exclus (valeurs incomplètes)');
