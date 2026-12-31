/* Ce que gestes.js doit toucher dans Kinetiks (profil démo, aucune donnée perso). Nouvelle animation ou nouveau geste = une ligne dans « gestes ». */
const onglet = (k) => '#bottomNav [data-tab="' + k + '"]';
const aller = (k) => 'K.ui.closeSheet(); switchTab("' + k + '"); window.scrollTo(0, 0)';
const pastille = { mobile: '#bottomNav .nav-lens', cadre: '#bottomNav', barre: true, min: 60 };
module.exports = {
  pret: () => window.K && K.app && window.startQuickDemo,
  preparer: () => {
    startQuickDemo(); K.profiles.active().tips = { seen: {}, off: true }; switchTab('today');
    const page = (t) => () => { K.ui.closeSheet(); switchTab(t); window.scrollTo(0, 0); };
    const fen = (t, f) => () => { K.ui.closeSheet(); switchTab(t); f(); };
    window.AUDIT_SCREENS = [
      ['Aujourd\'hui', page('today')], ['Entraînement', page('programme')], ['Nutrition', page('nutrition')], ['Progrès', page('scanstats')], ['Club', page('club')], ['Profil', page('profil')],
      ['Ajuster', fen('today', () => K.tabs.today.openAdjust())], ['Autre séance', fen('today', () => K.tabs.today.openSwap())], ['Pesée', fen('today', () => K.tabs.today.openWeight())],
      ['Fiche mouvement', fen('today', () => K.exImages.open('squat_barre'))], ['Préférences', fen('today', () => K.prefs.open())], ['Régler l\'exercice', fen('programme', () => K.tabs.programme.openTune(0, 0))],
      ['Ajouter repas', fen('nutrition', () => K.food.openAdd())], ['Objectifs nutrition', fen('nutrition', () => K.food.openGoals())], ['Mensurations', fen('scanstats', () => K.body.openForm())],
      ['Disques', fen('today', () => K.tools.openPlates(60))], ['Profils', fen('today', () => openProfileSwitcher())], ['Mes médailles', fen('scanstats', () => K.medalsUi.open())]
    ];
  },
  barre: '#bottomNav', page: '#app', onglets: '#bottomNav .nav-btn', ecrans: 'AUDIT_SCREENS', actif: '.active',
  ouvertureMs: 1500, maxMs: 700,
  gestes: [
    Object.assign({ nom: 'Pastille, vers la droite', avant: aller('today'), toucher: onglet('nutrition'), cible: onglet('nutrition') }, pastille),
    Object.assign({ nom: 'Pastille, jusqu\'au bout', avant: aller('today'), toucher: onglet('club'), cible: onglet('club') }, pastille),
    Object.assign({ nom: 'Pastille, retour', avant: aller('club'), toucher: onglet('today'), cible: onglet('today') }, pastille),
    { nom: 'Pastille, touchée en route', avant: aller('today'), toucher: onglet('club'), puis: onglet('programme'), mobile: '#bottomNav .nav-lens' },
    { nom: 'Écran suivant', avant: aller('today'), toucher: onglet('programme') },
    { nom: 'Fenêtre qui s\'ouvre', fondu: true, avant: aller('today'), toucher: '#app [onclick*="openAdjust()"], #app [onclick*="openSwap()"]', mobile: '.sheet-panel', axe: 'y', min: 15, bas: true }
  ],
  exceptions: [],
  /* Faux défauts : « gestes.js --epreuve » doit tous les voir. */
  epreuves: [
    { nom: 'pastille qui saute', controle: 'gestes', attendu: 'glisse', seuls: ['Pastille, vers la droite'], css: '#bottomNav .nav-lens{transition:none!important}' },
    { nom: 'pastille qui s\'arrête en route', controle: 'film', attendu: 'arret', seuls: ['Pastille, vers la droite'], css: '#bottomNav .nav-lens{transition:translate .5s linear(0,.5 40%,.5 70%,1)!important}' },
    { nom: 'rebond qui sort du cadre', controle: 'gestes', attendu: 'cadre', seuls: ['Pastille, jusqu\'au bout'], css: '#bottomNav .nav-lens{transition:translate .45s cubic-bezier(.3,2.6,.5,1)!important}' },
    { nom: 'animation trop longue', controle: 'gestes', attendu: 'long', seuls: ['Pastille, vers la droite'], css: '#bottomNav .nav-lens{transition:translate 1.4s!important}' },
    { nom: 'animation lourde (hauteur)', controle: 'gestes', attendu: 'lourd', seuls: ['Pastille, vers la droite'], css: '@keyframes lourde{from{margin-top:20px}} #bottomNav .nav-btn.active{animation:lourde .3s!important}' },
    { nom: 'barre reconstruite', controle: 'gestes', attendu: 'recree', seuls: ['Pastille, vers la droite'], js: '(() => { const g = window.switchTab; window.switchTab = (t) => { g(t); const l = document.querySelector("#bottomNav .nav-lens"); l.replaceWith(l.cloneNode()); }; })()' },
    { nom: 'contenu resté invisible', controle: 'gestes', attendu: 'invisible', seuls: ['Écran suivant'], css: '#app > :nth-child(1){opacity:0!important;animation:none!important}' },
    { nom: 'vide sous la fenêtre', controle: 'gestes', attendu: 'vide', seuls: ['Fenêtre qui s\'ouvre'], css: '@keyframes rebond{from{transform:translateY(40px)}60%{transform:translateY(-40px)}} .sheet-backdrop.open .sheet-panel{box-shadow:none!important;animation:rebond .4s!important}' },
    { nom: 'voile opaque sous la barre', controle: 'verre', attendu: 'voile', css: 'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:130px;z-index:20;background:linear-gradient(transparent,#888 30%)}' },
    { nom: 'barre opaque', controle: 'verre', attendu: 'verre', css: '#bottomNav{background:#fff!important}' },
    { nom: 'barre sans flou', controle: 'verre', attendu: 'flou', css: '#bottomNav{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' },
    { nom: 'bouge malgré « Réduire les animations »', controle: 'calme', attendu: 'calme', css: '@keyframes encore{from{opacity:.5}} html body #bottomNav .nav-btn.active{animation:encore .4s!important}' },
    { nom: 'ancien écran jamais retiré', controle: 'presse', attendu: 'presse', js: '(() => { const g = window.switchTab; window.switchTab = (t) => { g(t); document.body.appendChild(document.createElement("div")); }; })()' },
    { nom: 'bouton muet sous le doigt', controle: 'appuis', attendu: 'appui', css: 'button:active,button:active *{transform:none!important;scale:none!important;opacity:1!important;filter:none!important;transition:none!important}' },
    { nom: 'bas de page caché par la barre', controle: 'appuis', attendu: 'dessous', css: 'body,main,#app{padding-bottom:0!important;margin-bottom:0!important}' },
    { nom: 'bouton recouvert', controle: 'appuis', attendu: 'couvert', css: 'body::after{content:"";position:fixed;inset:0;z-index:9999}' }
  ]
};
