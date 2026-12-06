/* ============================================================================
   Kinetiks — ALIMENTS DE RÉFÉRENCE (table Ciqual, ANSES)
   - Recherche dans les 3 337 aliments Ciqual (hors-ligne, en français).
   - KEY : ~55 aliments de base choisis pour composer des repas, avec leur
     portion usuelle et des étiquettes (régime, allergies).
   - SWAPS : alternatives quand un aliment pèse lourd dans la journée.
   Étiquettes : m viande, po porc, f poisson/fruits de mer, e œuf, l lait,
   g gluten, a arachide, n fruits à coque, s soja ; sg = proposé seulement si on évite le gluten.
   ============================================================================ */
window.K = window.K || {};

(() => {

const C = self.K_CIQUAL || { sub: {}, rows: [] };
const byCode = new Map(C.rows.map((r) => [r[0], r]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');

/* [code, rôle, étiquettes, nom de la portion, grammes de la portion, nom court]
   Rôles : P protéine, D laitage/boisson protéinée, C féculent, V légume, F fruit, G matière grasse. */
const KEY = [
  [36018, 'P', 'm', 'filet', 130, 'Blanc de poulet grillé'],
  [36306, 'P', 'm', 'escalope', 120, 'Escalope de dinde grillée'],
  [6251, 'P', 'm', 'steak', 100, 'Steak haché 5 % cuit'],
  [28906, 'P', 'm po', 'tranche', 45, 'Jambon blanc dégraissé'],
  [26039, 'P', 'f', 'boîte égouttée', 100, 'Thon au naturel'],
  [26025, 'P', 'f', 'filet', 150, 'Cabillaud vapeur'],
  [26038, 'P', 'f', 'pavé', 130, 'Saumon vapeur'],
  [10007, 'P', 'f', 'portion', 100, 'Crevettes cuites'],
  [22000, 'P', 'e', 'œuf', 50, 'Œufs'],
  [20904, 'P', 's', 'portion', 100, 'Tofu nature'],
  [20917, 'P', 's', 'portion', 100, 'Tempeh'],
  [25598, 'P', 'g', 'portion', 100, 'Seitan'],
  [20587, 'P', '', 'portion', 200, 'Lentilles vertes cuites'],
  [20507, 'P', '', 'portion', 150, 'Pois chiches cuits'],
  [19724, 'D', 'l', 'pot', 150, 'Skyr / yaourt protéiné nature'],
  [19644, 'D', 'l', 'portion', 150, 'Fromage blanc 0 %'],
  [19594, 'D', 'l', 'pot', 125, 'Yaourt nature 0 %'],
  [19041, 'D', 'l', 'verre', 250, 'Lait demi-écrémé'],
  [18901, 'D', 's', 'verre', 250, 'Boisson soja enrichie'],
  [12115, 'D', 'l', 'portion', 30, 'Emmental'],
  [9104, 'C', '', 'assiette', 150, 'Riz blanc cuit'],
  [9125, 'C', '', 'assiette', 150, 'Riz basmati cuit'],
  [9811, 'C', 'g', 'assiette', 180, 'Pâtes cuites'],
  [9871, 'C', 'g', 'assiette', 180, 'Pâtes complètes cuites'],
  [4028, 'C', '', 'portion', 200, 'Pommes de terre à l\'eau'],
  [4102, 'C', '', 'portion', 200, 'Patate douce cuite'],
  [9341, 'C', '', 'assiette', 150, 'Quinoa cuit'],
  [9683, 'C', 'g', 'assiette', 150, 'Semoule cuite'],
  [32140, 'C', 'g', 'bol', 50, 'Flocons d\'avoine'],
  [7110, 'C', 'g', 'tranche', 40, 'Pain complet'],
  [7007, 'C', 'g', 'quart de baguette', 60, 'Pain (baguette)'],
  [7352, 'C', '', 'galette', 8, 'Galettes de riz soufflé'],
  [7130, 'C', 'sg', 'tranche', 40, 'Pain sans gluten'],
  [13005, 'F', '', 'banane', 120, 'Banane'],
  [13620, 'F', '', 'pomme', 150, 'Pomme'],
  [13034, 'F', '', 'orange', 130, 'Orange'],
  [13021, 'F', '', 'kiwi', 70, 'Kiwi'],
  [13014, 'F', '', 'bol', 150, 'Fraises'],
  [13028, 'F', '', 'poignée', 100, 'Myrtilles'],
  [20304, 'V', '', 'portion', 150, 'Brocoli vapeur'],
  [20030, 'V', '', 'portion', 150, 'Haricots verts'],
  [20021, 'V', '', 'portion', 200, 'Courgettes cuites'],
  [20307, 'V', '', 'portion', 150, 'Carottes vapeur'],
  [25604, 'V', '', 'bol', 80, 'Salade verte'],
  [20385, 'V', '', 'tomate', 120, 'Tomates'],
  [20266, 'V', '', 'portion', 200, 'Légumes ratatouille'],
  [17270, 'G', '', 'c. à soupe', 10, 'Huile d\'olive'],
  [15000, 'G', 'n', 'poignée', 25, 'Amandes'],
  [15005, 'G', 'n', 'poignée', 20, 'Noix'],
  [15202, 'G', 'a', 'c. à soupe', 15, 'Beurre de cacahuète'],
  [13004, 'G', '', 'demi-avocat', 70, 'Avocat'],
  [31074, 'G', '', 'carré', 5, 'Chocolat noir 70 %']
];

/* Alternatives par sous-groupe Ciqual ou par mot du nom : [codes conseillés], raison. */
const SWAPS = [
  { test: /tartiner|nutella|0702/, alt: [31074, 19724], why: 'Chocolat noir 70 % (2 carrés) ou skyr + cacao : moitié moins de sucre, plus rassasiant.' },
  { test: /0706|0709|0705|biscuit|gateau|viennois|croissant|brioche|cookie/, alt: [13620, 15000, 19724], why: 'Un fruit + une poignée d\'amandes, ou un laitage protéiné : même plaisir sucré, plus de fibres et de protéines.' },
  { test: /0602|soda|cola|jus|limonade|ice tea|sirop/, alt: [18060, 18430], why: 'Version zéro ou eau pétillante : les boissons sucrées ne calent pas, ce sont des calories « invisibles ».' },
  { test: /0603|biere|vin|alcool|aperitif/, alt: [18430], why: 'L\'alcool apporte 7 kcal/g et freine la récupération : eau pétillante citron, ou un seul verre.' },
  { test: /0303|chips|crackers|biscuit aperitif/, alt: [9231, 20385, 20307], why: 'Pop-corn nature ou crudités : volume bien plus grand pour les mêmes calories.' },
  { test: /0403|saucisson|chorizo|lardon|salami|merguez|saucisse/, alt: [28906, 36306], why: 'Jambon blanc dégraissé ou dinde : autant de protéines, 3 à 4 fois moins de gras.' },
  { test: /0504|creme fraiche|mascarpone/, alt: [19644], why: 'Fromage blanc 0 % à la place de la crème : texture proche, 6 fois moins de calories.' },
  { test: /0503|fromage|camembert|raclette|comte|brie/, alt: [12004, 19644], why: 'Une portion de 30 g suffit pour le goût ; version allégée ou fromage blanc pour les protéines.' },
  { test: /0104|0105|pizza|sandwich|burger|kebab|tacos/, alt: [36018, 9104, 20304], why: 'Version maison : poulet + riz + légumes, ou garde le plaisir 1 fois par semaine sans culpabiliser.' },
  { test: /frite/, alt: [4002, 4102], why: 'Pommes de terre ou patate douce au four : 2 fois moins de gras.' },
  { test: /0801|0803|glace|creme glacee/, alt: [19644, 13014], why: 'Fromage blanc + fruits rouges, ou un sorbet.' },
  { test: /0707|cereales/, alt: [32140], why: 'Flocons d\'avoine : moins de sucre, plus de fibres, tiennent plus longtemps.' },
  { test: /0901|beurre/, alt: [17270], why: 'Réduis la quantité de moitié (1 noisette = 5 g) ou passe à l\'huile d\'olive, meilleure pour le cœur.' }
];


/* Unités pour le reste de la table Ciqual (poids moyen comestible, sans peau/noyau/coquille).
   [début du nom sans accents, unité, pluriel, grammes]. Ordre : le plus précis d'abord.
   Repères : œuf calibre M ≈ 58 g avec coquille → ≈ 50 g mangés (egginfo.co.uk). */
const UNITS = [
  [/^oeuf, blanc .*(cru|cuit)/, 'blanc', 'blancs', 33],
  [/^oeuf, jaune .*(cru|cuit)/, 'jaune', 'jaunes', 17],
  [/^oeuf de caille/, 'œuf', 'œufs', 10],
  [/^oeuf (cru|dur|poche|a la coque|au plat|brouille)/, 'œuf', 'œufs', 50],
  [/^banane, chair/, 'banane', 'bananes', 120],
  [/^pomme, chair.*crue/, 'pomme', 'pommes', 150],
  [/^poire \w+, chair.*crue|^poire, chair.*crue/, 'poire', 'poires', 160],
  [/^orange, chair/, 'orange', 'oranges', 130],
  [/^clementine/, 'clémentine', 'clémentines', 60],
  [/^kiwi, chair/, 'kiwi', 'kiwis', 70],
  [/^peche( \w+)?, chair|^nectarine/, 'pêche', 'pêches', 130],
  [/^abricot, (chair|cru)/, 'abricot', 'abricots', 40],
  [/^prune, sans noyau, crue/, 'prune', 'prunes', 30],
  [/^figue, crue/, 'figue', 'figues', 40],
  [/^datte, /, 'datte', 'dattes', 8],
  [/^pruneau/, 'pruneau', 'pruneaux', 8],
  [/^tomate cerise/, 'tomate cerise', 'tomates cerises', 15],
  [/^tomate, (chair et peau, )?crue/, 'tomate', 'tomates', 120],
  [/^avocat, chair/, 'avocat', 'avocats', 140],
  [/^carotte, crue/, 'carotte', 'carottes', 100],
  [/^pomme de terre, (bouillie|cuite)/, 'pomme de terre', 'pommes de terre', 120],
  [/^fromage frais type petit suisse/, 'petit-suisse', 'petits-suisses', 60],
  [/^yaourt|^yoghourt|^lait fermente ou yaourt a boire/, 'pot', 'pots', 125],
  [/^compote/, 'pot', 'pots', 100],
  [/^creme dessert|^flan|^riz au lait|^mousse au chocolat/, 'pot', 'pots', 100],
  [/^jambon (cuit|de paris)/, 'tranche', 'tranches', 45],
  [/^jambon de (dinde|poulet|volaille)/, 'tranche', 'tranches', 30],
  [/^jambon cru|^bacon/, 'tranche', 'tranches', 15],
  [/^pain de mie/, 'tranche', 'tranches', 25],
  [/^pain (blanc|de tradition)/, 'quart de baguette', 'quarts de baguette', 60],
  [/^biscotte/, 'biscotte', 'biscottes', 9],
  [/^croissant (ordinaire|au beurre|aux amandes)/, 'croissant', 'croissants', 60],
  [/^pain au chocolat/, 'pain au chocolat', 'pains au chocolat', 70],
  [/^pain aux raisins/, 'pain aux raisins', 'pains aux raisins', 90],
  [/^brioche/, 'tranche', 'tranches', 35],
  [/^madeleine/, 'madeleine', 'madeleines', 25],
  [/^galette de riz/, 'galette', 'galettes', 8],
  [/^saucisse de strasbourg/, 'saucisse', 'saucisses', 35],
  [/^merguez|^chipolata|^saucisse de toulouse/, 'saucisse', 'saucisses', 50],
  [/^nuggets/, 'nugget', 'nuggets', 20],
  [/^cordon bleu/, 'cordon bleu', 'cordons bleus', 100],
  [/^boeuf, steak hache/, 'steak', 'steaks', 100],
  [/^(camembert|brie|coulommiers|emmental|comte|gouda|cantal|reblochon|roquefort|chevre|tomme|mimolette|beaufort|edam|raclette|saint)/, 'portion', 'portions', 30],
  [/^beurre de cacahuete/, 'c. à soupe', 'c. à soupe', 15],
  [/^beurre/, 'noisette', 'noisettes', 5],
  [/^huile d/, 'c. à soupe', 'c. à soupe', 10],
  [/^sucre (blanc|roux)/, 'morceau', 'morceaux', 5],
  [/^miel|^confiture|^pate a tartiner/, 'c. à café', 'c. à café', 7],
  [/^chocolat (noir|au lait|blanc)/, 'carré', 'carrés', 5],
  [/^lait (demi|entier|ecreme)/, 'verre', 'verres', 250],
  [/^boisson gazeuse|^cola|^soda|^limonade/, 'canette', 'canettes', 330],
  [/^jus d/, 'verre', 'verres', 200],
  [/^biere/, 'demi', 'demis', 250],
  [/^vin (rouge|blanc|rose)/, 'verre', 'verres', 125],
  [/^the( \w+)?, infuse|^cafe, (non sucre|expresso|infusion)/, 'tasse', 'tasses', 150]
];
const PLURAL = { morceau: 'morceaux', 'boîte égouttée': 'boîtes égouttées', 'c. à soupe': 'c. à soupe', 'c. à café': 'c. à café', 'demi-avocat': 'demi-avocats', 'quart de baguette': 'quarts de baguette' };

K.foods = {
  KEY, SWAPS, norm,
  sub(code) { return C.sub[code] || ''; },
  ciqual(code) { return byCode.get(Number(code)) || null; },
  /* Produit au format du journal (valeurs pour 100 g). */
  product(code) {
    const r = this.ciqual(code);
    if (!r) return null;
    const k = KEY.find((x) => x[0] === r[0]);
    const u = k ? null : this.unitRule(r[1]);
    return {
      code: 'c' + r[0], name: (k ? k[5] : r[1]).slice(0, 60), brand: 'Ciqual', grp: r[2],
      per: { kcal: r[3], prot: r[4], carb: r[5], fat: r[6], fib: r[7], sug: r[8], salt: r[9] },
      serving: k ? k[4] : u ? u[3] : null, unit: k ? k[3] : u ? u[1] : null
    };
  },
  /* Unité d'un aliment Ciqual hors aliments de base (null si on le pèse). */
  unitRule(name) { const n = norm(name); return UNITS.find((u) => u[0].test(n)) || null; },
  plural(unit, n) {
    if (!unit) return '';
    if (n <= 1) return unit;
    const u = UNITS.find((x) => x[1] === unit);
    return PLURAL[unit] || (u ? u[2] : (/[sx]$/.test(unit) ? unit : unit + 's'));
  },
  /* « 2 œufs », « ½ banane » ; null si la quantité ne tombe pas sur des demi-unités. */
  count(g, serving, unit) {
    if (!unit || !serving || !g) return null;
    const n = Math.round(g / serving * 2) / 2;
    if (n < 0.5 || Math.abs(n * serving - g) > Math.max(1, serving * 0.03)) return null;
    return (n === 0.5 ? '½' : K.ui.fmtNum(n)) + ' ' + this.plural(unit, n);
  },
  /* ---------- Plats de Gamelle & Panier (js/data/gamelle.js) ----------
     Comptés en portions. Le poids d'une portion n'est pas connu (ingrédients crus) :
     on garde 300 g « techniques » pour stocker les valeurs, jamais affichés. */
  DISH_BRAND: 'Gamelle & Panier',
  DISH_G: 300,
  isDish(prod) { return !!prod && (prod.brand === this.DISH_BRAND || prod.brand === 'Mon plat') && prod.unit === 'portion'; },
  dish(row) {
    const k = 100 / this.DISH_G;
    return { code: '', name: row[0], brand: this.DISH_BRAND, unit: 'portion', serving: this.DISH_G,
      per: { kcal: Math.round(row[1] * k * 10) / 10, prot: Math.round(row[2] * k * 10) / 10, carb: Math.round(row[3] * k * 10) / 10, fat: Math.round(row[4] * k * 10) / 10, fib: null, sug: null, salt: null },
      kcal: row[1], prot: row[2] };
  },
  dishes(q, max) {
    const rows = (typeof K !== 'undefined' && K.gamelleData) || [];
    const words = norm(q).split(/[^a-z0-9%]+/).filter((w) => w.length > 1);
    if (!words.length) return [];
    return rows.map((r) => [norm(r[0]), r]).filter(([n]) => words.every((w) => n.includes(w)))
      .sort((a, b) => (a[0].startsWith(words[0]) ? 0 : 1) - (b[0].startsWith(words[0]) ? 0 : 1) || a[0].length - b[0].length)
      .slice(0, max || 8).map((x) => this.dish(x[1]));
  },
  /* Recherche tolérante (accents, ordre des mots) ; les aliments de base d'abord. */
  search(q, max) {
    const words = norm(q).split(/[^a-z0-9%]+/).filter((w) => w.length > 1);
    if (!words.length) return [];
    const keySet = new Set(KEY.map((k) => k[0]));
    const res = [];
    C.rows.forEach((r) => {
      const n = norm(r[1]);
      if (!words.every((w) => n.includes(w))) return;
      let score = n.startsWith(words[0]) ? 0 : 10;
      score += n.length / 40 + (keySet.has(r[0]) ? -20 : 0) + (/cru|sec|deshydrat/.test(n) && !/cuit/.test(n) ? 2 : 0);
      res.push([score, r]);
    });
    return res.sort((a, b) => a[0] - b[0]).slice(0, max || 25).map((x) => this.product(x[1][0]));
  },

  /* Aliments de base autorisés par le régime et les exclusions du profil. */
  allowed(p) {
    const n = K.nutrition.settings(p);
    const ban = new Set(n.avoid.map((a) => ({ lactose: 'l', gluten: 'g', arachide: 'a', fruits_coque: 'n', oeuf: 'e', poisson: 'f', porc: 'po', soja: 's' })[a]).filter(Boolean));
    if (n.diet === 'pesco' || n.diet === 'vege' || n.diet === 'vegan') ban.add('m').add('po');
    if (n.diet === 'vege' || n.diet === 'vegan') ban.add('f');
    if (n.diet === 'vegan') ban.add('e').add('l');
    if (!n.avoid.includes('gluten')) ban.add('sg');
    return KEY.filter((k) => !k[2].split(' ').some((t) => t && ban.has(t)));
  },
  keyItem(code) { return KEY.find((k) => k[0] === code) || null; },

  /* « 180 g » → « 180 g (≈ 1 assiette) ». */
  portionText(code, g) {
    const k = this.keyItem(code);
    if (!k) return Math.round(g) + ' g';
    const n = Math.round(g / k[4] * 2) / 2;
    const unit = this.plural(k[3], n);
    return Math.round(g) + ' g' + (n >= 0.5 ? ' (≈ ' + K.ui.fmtNum(n) + ' ' + unit + ')' : '');
  },

  /* Alternatives pour une entrée du journal : conseils + aliments. */
  swapsFor(entry, p) {
    const allowed = new Set(this.allowed(p).map((k) => k[0]));
    const key = norm(entry.name) + ' ' + (entry.grp || '');
    const s = SWAPS.find((x) => x.test.test(key));
    const out = { why: s ? s.why : null, items: [] };
    if (s) out.items = s.alt.map((c) => this.product(c)).filter((x) => x && (!this.keyItem(Number(x.code.slice(1))) || allowed.has(Number(x.code.slice(1)))));
    // Même famille Ciqual, nettement moins calorique et au moins autant de protéines.
    if (entry.grp && entry.per) {
      C.rows.filter((r) => r[2] === entry.grp && r[3] <= entry.per.kcal * 0.7 && r[4] >= (entry.per.prot || 0) * 0.8 && r[3] > 0)
        .sort((a, b) => a[3] - b[3]).slice(0, 2).forEach((r) => { if (!out.items.some((x) => x.code === 'c' + r[0])) out.items.push(this.product(r[0])); });
    }
    return out;
  }
};
})();
