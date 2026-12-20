// Journal des ouvertures (data-model.md, Ouverture). Une ouverture = un lancement de la page,
// ou un retour au premier plan après au moins 5 minutes en arrière-plan.
// L'ouverture en cours est persistée : si l'app est quittée avant la fin, elle est consignée
// en « echec » (abandon) au lancement suivant ; si elle revient de Google (variante B), elle reprend.

import { lireJournal, ecrireJournal, lireConfig, enregistrerConfig } from './storage.js';

const CLE_EN_ATTENTE = 'balab.spike.ouvertureEnAttente';
// Marqueur séparé : s'il existe alors que le journal est vide, les données ont été effacées.
const CLE_TEMOIN = 'balab.spike.temoin';
let courante = null;

export function detecterAppareil(ua = navigator.userAgent) {
  if (/iPhone|iPad|iPod/.test(ua)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return 'autre';
}

export function detecterMode() {
  const standalone = globalThis.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return standalone ? 'ecran-accueil' : 'navigateur';
}

function persister() {
  if (courante) localStorage.setItem(CLE_EN_ATTENTE, JSON.stringify(courante));
  else localStorage.removeItem(CLE_EN_ATTENTE);
}

function lireEnAttente() {
  try {
    return JSON.parse(localStorage.getItem(CLE_EN_ATTENTE) || 'null');
  } catch {
    return null;
  }
}

function pousser(entree) {
  const journal = lireJournal();
  journal.push(entree);
  ecrireJournal(journal);
  if (!lireConfig().journalDemarre) enregistrerConfig({ journalDemarre: true });
  localStorage.setItem(CLE_TEMOIN, '1');
  try { sessionStorage.setItem(CLE_TEMOIN, '1'); } catch { /* indisponible */ }
}

function nettoyer(o, resultat) {
  const { debutMs, reconnexionEnCours, tentativeSilencieuse, redirection, ...entree } = o;
  entree.resultat = resultat;
  entree.dureeMs = Date.now() - debutMs;
  return entree;
}

// retourGoogle : vrai si l'adresse contient une réponse OAuth (variante B).
export function demarrerOuverture({ retourGoogle = false } = {}) {
  const attente = lireEnAttente();
  // Retour de Google : on reprend toujours l'ouverture en attente (la vérification du « state »
  // OAuth est faite par auth-google.js).
  if (attente && retourGoogle && attente.redirection) {
    courante = { ...attente, redirection: false };
    persister();
    return courante;
  }
  if (attente) {
    // Ouverture précédente jamais terminée : l'utilisateur a abandonné.
    attente.erreurs = [...(attente.erreurs ?? []), { service: 'google', categorie: 'autre', message: 'Ouverture abandonnée avant la connexion.' }];
    pousser(nettoyer(attente, 'echec'));
  }
  const config = lireConfig();
  courante = {
    horodatage: new Date().toISOString(),
    appareil: detecterAppareil(),
    mode: detecterMode(),
    variante: config.varianteConnexion,
    resultat: null,
    tapsReconnexion: 0,
    motDePasseDemande: false,
    dureeMs: null,
    erreurs: [],
    debutMs: Date.now(),
  };
  // « première » = aucune connexion Google réussie jusqu'ici sur ce téléphone.
  if (!config.premiereConnexionFaite) courante.premiere = true;
  const temoin = localStorage.getItem(CLE_TEMOIN) || sessionStorage.getItem(CLE_TEMOIN);
  if (lireJournal().length === 0 && (temoin || config.journalDemarre)) courante.effacementDetecte = true;
  persister();
  return courante;
}

export function noterPremiereConnexionFaite() {
  if (!lireConfig().premiereConnexionFaite) enregistrerConfig({ premiereConnexionFaite: true });
  if (courante?.premiere) persister();
}

// Ouverture restée en attente d'une action (ex. bouton « Se reconnecter » jamais touché) :
// elle est close en « echec » pour ne pas absorber les ouvertures suivantes.
export function clorePourAbandon() {
  if (!courante || courante.redirection) return false;
  courante.erreurs.push({ service: 'google', categorie: 'autre', message: 'Ouverture abandonnée avant la connexion.' });
  terminerOuverture('echec');
  return true;
}

export const ouvertureEnCours = () => courante;

export function compterTap() {
  if (!courante) return;
  courante.tapsReconnexion += 1;
  persister();
}

export function marquer(champs) {
  if (!courante) return;
  Object.assign(courante, champs);
  persister();
}

export function consignerErreur(erreur) {
  const e = { service: erreur.service, categorie: erreur.categorie, message: erreur.message };
  if (courante) {
    courante.erreurs.push(e);
    persister();
    return;
  }
  const journal = lireJournal();
  if (journal.length) {
    const dernier = journal.at(-1);
    dernier.erreurs = [...(dernier.erreurs ?? []), e];
    ecrireJournal(journal);
  }
}

export function terminerOuverture(resultat) {
  if (!courante) return null;
  const entree = nettoyer(courante, resultat);
  pousser(entree);
  courante = null;
  persister();
  return entree;
}

// Abandon d'une ouverture vide (ex. configuration incomplète) : rien n'est consigné.
export function annulerOuverture() {
  courante = null;
  persister();
}

export function majDerniereOuverture(champs) {
  const journal = lireJournal();
  if (!journal.length) return;
  Object.assign(journal.at(-1), champs);
  ecrireJournal(journal);
}
