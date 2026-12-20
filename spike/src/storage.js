// Stockage sur le téléphone (data-model.md : Configuration, Ouverture, Cache d'affichage).
// Rien ne quitte l'appareil.

const CLES = {
  config: 'balab.spike.config',
  journal: 'balab.spike.journal',
  cache: 'balab.spike.cache',
};
const MAX_JOURNAL = 2000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PARENTS = ['florent', 'julie'];
const VARIANTES = ['A-fenetre', 'B-redirection'];

function lire(cle, defaut) {
  try {
    const brut = localStorage.getItem(cle);
    return brut ? JSON.parse(brut) : defaut;
  } catch {
    return defaut;
  }
}

function ecrire(cle, valeur) {
  localStorage.setItem(cle, JSON.stringify(valeur));
}

export function lireConfig() {
  return lire(CLES.config, {});
}

export function configComplete(c = lireConfig()) {
  return PARENTS.includes(c.parent) && VARIANTES.includes(c.varianteConnexion)
    && EMAIL.test(c.monAdresse ?? '') && EMAIL.test(c.adresseAutreParent ?? '');
}

// Valide puis fusionne (Configuration.parent, .monAdresse, .adresseAutreParent, .varianteConnexion).
export function enregistrerConfig(partiel) {
  const erreurs = [];
  if ('parent' in partiel && !PARENTS.includes(partiel.parent)) erreurs.push('Choisissez Florent ou Julie.');
  if ('varianteConnexion' in partiel && !VARIANTES.includes(partiel.varianteConnexion)) erreurs.push('Choisissez une méthode de connexion.');
  for (const champ of ['monAdresse', 'adresseAutreParent']) {
    if (champ in partiel && !EMAIL.test(partiel[champ] ?? '')) erreurs.push('Adresse e-mail invalide.');
  }
  if (partiel.monAdresse && partiel.monAdresse === partiel.adresseAutreParent) erreurs.push('Les deux adresses doivent être différentes.');
  if (erreurs.length) return { ok: false, erreurs };
  const avant = lireConfig();
  const apres = { ...avant, ...partiel };
  ecrire(CLES.config, apres);
  return { ok: true, avant, apres };
}

// Configuration.jetonTodoist : stocké sur le téléphone, jamais affiché en clair.
export function enregistrerJetonTodoist(jeton) {
  const j = String(jeton ?? '').trim();
  if (!/^[A-Za-z0-9]{20,}$/.test(j)) return { ok: false, erreurs: ['Jeton Todoist invalide (lettres et chiffres uniquement).'] };
  ecrire(CLES.config, { ...lireConfig(), jetonTodoist: j });
  return { ok: true };
}

export function effacerJetonTodoist() {
  const c = lireConfig();
  delete c.jetonTodoist;
  ecrire(CLES.config, c);
}

export const jetonMasque = (j) => (j ? `•••• ${j.slice(-4)}` : '');

// Question « mot de passe demandé ? » en attente : reposée au lancement suivant si l'app est fermée.
const CLE_QUESTION = 'balab.spike.questionMdp';
export const questionMdpEnAttente = () => localStorage.getItem(CLE_QUESTION) === '1';
export function definirQuestionMdp(enAttente) {
  if (enAttente) localStorage.setItem(CLE_QUESTION, '1');
  else localStorage.removeItem(CLE_QUESTION);
}

export function lireJournal() {
  return lire(CLES.journal, []);
}

export function ecrireJournal(journal) {
  ecrire(CLES.journal, journal.slice(-MAX_JOURNAL));
}

// Cache d'affichage : dernière liste d'événements (sans champ source).
export function lireCache() {
  return lire(CLES.cache, null);
}

export function ecrireCache(evenements) {
  ecrire(CLES.cache, { horodatage: new Date().toISOString(), evenements });
}

export function effacerCache() {
  localStorage.removeItem(CLES.cache);
}
