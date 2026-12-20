// Assemblage de l'écran de test (tasks.md : T008, T013, T019, T022, T023, T025, T029, T036).

import { GOOGLE_CLIENT_ID as ID_PAR_DEFAUT } from '../config.js';
import * as stock from './storage.js';
import * as journal from './journal.js';
import * as auth from './auth-google.js';
import * as agenda from './calendar.js';
import * as todo from './todoist.js';
import { classifyError } from './pure/classify-error.js';
import { mergeEvents } from './pure/merge-events.js';
import { construireEvenementTest, lireProprietesBalab, nomEnfant, nomParent } from './pure/balab-props.js';
import { calculerStatistiques, verdictSC002, exporterJournal } from './pure/journal-stats.js';

const $ = (s) => document.querySelector(s);
// Réglable pour les tests de bout en bout uniquement (globalThis.__BALAB_ARRIERE_PLAN_MS).
const ARRIERE_PLAN_MIN_MS = globalThis.__BALAB_ARRIERE_PLAN_MS ?? 5 * 60_000;
const DELAI_SILENCIEUX_MS = 8000;
let clientId = ID_PAR_DEFAUT;
let questionMdpEnAttente = stock.questionMdpEnAttente();

// Vrai test de connexion : fichier de la même origine, sans cache (le service worker le laisse passer).
async function enLigne() {
  if (!navigator.onLine) return false;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const rep = await fetch(`manifest.webmanifest?sonde=${Date.now()}`, { cache: 'no-store', signal: ctl.signal });
    clearTimeout(t);
    return rep.ok;
  } catch {
    return false;
  }
}

// ---------- Utilitaires d'affichage ----------

function el(tag, attrs = {}, ...enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else n.setAttribute(k, v);
  }
  for (const c of enfants) if (c != null) n.append(c);
  return n;
}

function etat(selecteur, texte) {
  $(selecteur).textContent = texte;
}

function bandeau(texte) {
  const b = $('#bandeau');
  b.textContent = texte ?? '';
  b.hidden = !texte;
}

// Toute erreur réseau passe par ici : classée, affichée, consignée (FR-013).
function signaler(e, service, online = navigator.onLine) {
  const err = e?.categorie && e?.message && e?.service && !e.status
    ? classifyError({ service: e.service, categorie: e.categorie === 'interaction-requise' ? 'jeton-invalide' : e.categorie })
    : classifyError({ service: e?.service ?? service, status: e?.status, error: e, online });
  let msg = err.message;
  if (e?.code === 'agenda-non-partage') msg = "L'agenda de l'autre parent n'est pas encore partagé avec vous (ou l'adresse saisie est incorrecte).";
  bandeau(msg);
  journal.consignerErreur({ ...err, message: msg });
  return err;
}

const fmtHeure = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const fmtJour = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

// ---------- Configuration ----------

function remplirFormulaireConfig() {
  const c = stock.lireConfig();
  const f = $('#form-config');
  for (const champ of ['parent', 'varianteConnexion']) {
    const r = f.querySelector(`input[name="${champ}"][value="${c[champ]}"]`);
    if (r) r.checked = true;
  }
  f.monAdresse.value = c.monAdresse ?? '';
  f.adresseAutreParent.value = c.adresseAutreParent ?? '';
  if (!c.varianteConnexion) f.querySelector('input[value="A-fenetre"]').checked = true;
}

function configurerAuth() {
  auth.configurerAuth({ clientId, loginHint: stock.lireConfig().monAdresse ?? '' });
}

$('#form-config').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const r = stock.enregistrerConfig({
    parent: f.get('parent'),
    monAdresse: String(f.get('monAdresse') ?? '').trim().toLowerCase(),
    adresseAutreParent: String(f.get('adresseAutreParent') ?? '').trim().toLowerCase(),
    varianteConnexion: f.get('varianteConnexion'),
  });
  if (!r.ok) return etat('#config-etat', r.erreurs.join(' '));
  if (r.avant.varianteConnexion && r.avant.varianteConnexion !== r.apres.varianteConnexion) {
    journal.majDerniereOuverture({ changementVariante: r.apres.varianteConnexion });
    auth.invalider();
  }
  configurerAuth();
  etat('#config-etat', 'Configuration enregistrée sur ce téléphone.');
  majBoutons();
});

// ---------- Agendas (US1) et cache hors ligne (T036) ----------

async function obtenirJeton({ renouveler = false } = {}) {
  if (renouveler) auth.invalider();
  const j = auth.jetonValide();
  if (j) return j;
  if (stock.lireConfig().varianteConnexion === 'A-fenetre') {
    try {
      return await auth.demanderJetonA('', DELAI_SILENCIEUX_MS);
    } catch {
      return null;
    }
  }
  return null; // variante B : impossible sans quitter la page
}

function afficherEvenements(evenements, { horsLigneDepuis } = {}) {
  const conteneur = $('#liste-evenements');
  conteneur.replaceChildren();
  if (horsLigneDepuis) {
    const d = new Date(horsLigneDepuis);
    conteneur.append(el('p', { class: 'muted' }, `Hors ligne — données du ${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à ${fmtHeure(d)}`));
  }
  if (!evenements.length) {
    conteneur.append(el('p', { class: 'muted' }, 'Aucun événement dans les 7 prochains jours.'));
    return;
  }
  let jourCourant = '';
  for (const e of evenements) {
    const debut = new Date(e.journee ? `${e.debut}T00:00:00` : e.debut);
    const jour = fmtJour(debut);
    if (jour !== jourCourant) {
      conteneur.append(el('div', { class: 'jour' }, jour));
      jourCourant = jour;
    }
    const qui = e.agendas.length === 2 ? ['les-deux', 'les deux'] : e.agendas[0] === 'moi' ? ['moi', 'moi'] : ['autre', 'autre parent'];
    const infos = el('div', { class: 'infos' }, e.titre, el('span', { class: `pastille ${qui[0]}` }, qui[1]));
    if (e.enfant) {
      infos.append(el('span', { class: 'logistique' }, `Pour ${nomEnfant(e.enfant)} — dépose : ${nomParent(e.depose) ?? '?'} — récupère : ${nomParent(e.recupere) ?? '?'}`));
    }
    conteneur.append(el('div', { class: 'evt' }, el('span', { class: 'heure' }, e.journee ? 'journée' : fmtHeure(debut)), infos));
  }
}

function afficherCache() {
  const c = stock.lireCache();
  if (c) afficherEvenements(c.evenements, { horsLigneDepuis: c.horodatage });
  return Boolean(c);
}

async function chargerAgendas() {
  const c = stock.lireConfig();
  etat('#agendas-etat', 'Chargement des agendas…');
  bandeau(null);
  if (!(await enLigne())) {
    etat('#agendas-etat', '');
    if (!afficherCache()) etat('#agendas-etat', 'Hors ligne, et aucune donnée enregistrée.');
    return 'hors-ligne';
  }
  try {
    const [miens, autres] = await Promise.all([
      agenda.listerSeptJours(obtenirJeton, 'primary'),
      agenda.listerSeptJours(obtenirJeton, c.adresseAutreParent).catch((e) => {
        if (e.code === 'agenda-non-partage') {
          signaler(e, 'google');
          return [];
        }
        throw e;
      }),
    ]);
    // Enrichissement US3 : infos BALAB lues sur la source Google (FR-008).
    const affiches = mergeEvents(miens, autres).map(({ source, ...e }) => {
      const p = lireProprietesBalab(source);
      return { ...e, enfant: p.enfant, depose: p.depose, recupere: p.recupere };
    });
    stock.ecrireCache(affiches);
    afficherEvenements(affiches);
    etat('#agendas-etat', `Mis à jour à ${fmtHeure(new Date())} — ${affiches.length} événement(s).`);
    return 'ok';
  } catch (e) {
    etat('#agendas-etat', '');
    const enLigneMaintenant = await enLigne();
    const err = signaler(e, 'google', enLigneMaintenant);
    afficherCache();
    if (err.categorie === 'jeton-invalide') return 'jeton-invalide';
    return enLigneMaintenant ? 'erreur' : 'hors-ligne';
  }
}

// ---------- Connexion et mesure (US2) ----------

function afficherReconnexion(visible) {
  $('#reconnexion').hidden = !visible;
}

function poserQuestionMdp() {
  questionMdpEnAttente = true;
  stock.definirQuestionMdp(true);
  $('#question-mdp').hidden = false;
}

document.querySelectorAll('[data-mdp]').forEach((b) => b.addEventListener('click', () => {
  journal.majDerniereOuverture({ motDePasseDemande: b.dataset.mdp === 'oui' });
  questionMdpEnAttente = false;
  stock.definirQuestionMdp(false);
  $('#question-mdp').hidden = true;
  rafraichirJournal();
}));

async function apresJetonObtenu(resultat) {
  afficherReconnexion(false);
  $('#btn-rafraichir').disabled = false;
  const etatChargement = await chargerAgendas();
  if (etatChargement === 'jeton-invalide') {
    auth.invalider();
    afficherReconnexion(true);
    majBoutons();
    return;
  }
  const premiere = Boolean(journal.ouvertureEnCours()?.premiere);
  if (etatChargement === 'ok') journal.noterPremiereConnexionFaite();
  const final = { ok: resultat, 'hors-ligne': 'hors-ligne', erreur: 'echec' }[etatChargement];
  journal.terminerOuverture(final);
  if (final === 'reconnexion' && !premiere) poserQuestionMdp();
  if (final === 'reconnexion' && premiere) journal.majDerniereOuverture({ motDePasseDemande: true });
  rafraichirJournal();
  majBoutons();
}

// Tentative sans action de l'utilisateur, au début de chaque ouverture.
async function tentativeSilencieuse() {
  const c = stock.lireConfig();
  if (!stock.configComplete(c) || !clientId) {
    journal.annulerOuverture();
    return;
  }
  if (!(await enLigne())) {
    afficherCache();
    journal.terminerOuverture('hors-ligne');
    rafraichirJournal();
    return;
  }
  if (journal.ouvertureEnCours()?.premiere) {
    // Première connexion : forcément interactive.
    afficherReconnexion(true);
    $('#reconnexion p').textContent = 'Première connexion : touchez le bouton pour autoriser BALAB.';
    afficherCache();
    return;
  }
  if (c.varianteConnexion === 'A-fenetre') {
    try {
      await auth.demanderJetonA('', DELAI_SILENCIEUX_MS);
      await apresJetonObtenu('silencieux');
    } catch {
      afficherCache();
      afficherReconnexion(true);
    }
  } else {
    journal.marquer({ redirection: true, tentativeSilencieuse: true });
    auth.redirigerB({ prompt: 'none' });
  }
}

async function reconnexionInteractive() {
  const c = stock.lireConfig();
  if (!stock.configComplete(c)) return etat('#agendas-etat', "Complétez d'abord la configuration.");
  if (!clientId) return bandeau("L'identifiant client Google n'est pas encore renseigné dans config.js (quickstart §1).");
  if (!journal.ouvertureEnCours()) journal.demarrerOuverture();
  journal.compterTap();
  journal.marquer({ reconnexionEnCours: true });
  const premiere = Boolean(journal.ouvertureEnCours()?.premiere);
  if (c.varianteConnexion === 'A-fenetre') {
    try {
      await auth.demanderJetonA(premiere ? 'consent' : '');
      await apresJetonObtenu('reconnexion');
    } catch (e) {
      signaler(e, 'google');
      afficherReconnexion(true);
    }
  } else {
    journal.marquer({ redirection: true });
    auth.redirigerB({ prompt: premiere ? 'consent' : undefined });
  }
}

// Variante B : au retour de Google.
async function traiterRetourGoogle() {
  const r = auth.lireRetourRedirection();
  if (!r) return false;
  const o = journal.ouvertureEnCours();
  if (r.ok) {
    await apresJetonObtenu(o?.tentativeSilencieuse && !o?.reconnexionEnCours ? 'silencieux' : 'reconnexion');
  } else if (r.erreur.categorie === 'interaction-requise' && o?.tentativeSilencieuse && !o?.reconnexionEnCours) {
    journal.marquer({ tentativeSilencieuse: false });
    afficherCache();
    afficherReconnexion(true);
  } else {
    signaler(r.erreur, 'google');
    afficherReconnexion(true);
  }
  return true;
}

$('#btn-connexion').addEventListener('click', reconnexionInteractive);
$('#btn-reconnexion').addEventListener('click', reconnexionInteractive);
$('#btn-rafraichir').addEventListener('click', chargerAgendas);

// ---------- Événement de test (US3) ----------

function valeurParDefautDebut() {
  const d = new Date(Date.now() + 86_400_000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  $('#form-evenement').debut.value = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

$('#form-evenement').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const c = stock.lireConfig();
  if (!auth.jetonValide()) return etat('#evenement-etat', "Connectez-vous d'abord à Google.");
  try {
    const corps = construireEvenementTest({
      titre: f.get('titre'),
      debut: new Date(f.get('debut')),
      enfant: f.get('enfant'),
      depose: f.get('depose'),
      recupere: f.get('recupere'),
      invite: c.adresseAutreParent,
    });
    etat('#evenement-etat', 'Création…');
    await agenda.creerEvenementTest(obtenirJeton, corps);
    etat('#evenement-etat', `Événement créé à ${fmtHeure(new Date())}, invitation envoyée à l'autre parent.`);
    await chargerAgendas();
  } catch (e) {
    etat('#evenement-etat', '');
    if (e.status || e instanceof TypeError) signaler(e, 'google');
    else etat('#evenement-etat', e.message);
  }
});

$('#btn-nettoyer').addEventListener('click', async () => {
  if (!confirm('Supprimer tous les éléments « [TEST BALAB] » que vous avez créés ?')) return;
  const morceaux = [];
  try {
    if (auth.jetonValide()) {
      const n = await agenda.nettoyerEvenementsTest(obtenirJeton);
      morceaux.push(`${n} événement(s) supprimé(s)`);
    } else {
      morceaux.push('agenda non nettoyé (connectez-vous à Google)');
    }
    const jeton = stock.lireConfig().jetonTodoist;
    if (jeton) {
      const restantes = (await todo.listerTachesTest(jeton)).filter((t) => !t.cochee);
      for (const t of restantes) await todo.cocherTache(jeton, t);
      morceaux.push(`${restantes.length} tâche(s) de test cochée(s) — supprimez le projet « BALAB test » dans Todoist`);
    }
    stock.effacerCache();
    etat('#evenement-etat', `${morceaux.join(' ; ')}.`);
    if (auth.jetonValide()) await chargerAgendas();
    if (jeton) await afficherTaches();
  } catch (e) {
    signaler(e, e.service ?? 'google');
  }
});

// ---------- Todoist (US4) ----------

function afficherJeton() {
  const j = stock.lireConfig().jetonTodoist;
  etat('#jeton-etat', j ? `Jeton enregistré sur ce téléphone : ${stock.jetonMasque(j)}` : 'Aucun jeton enregistré.');
}

function jetonOuMessage() {
  const j = stock.lireConfig().jetonTodoist;
  if (!j) etat('#todoist-etat', "Enregistrez d'abord votre jeton Todoist.");
  return j;
}

async function signalerTodoist(e) {
  const err = signaler(e, 'todoist', await enLigne());
  if (err.categorie === 'bloque-navigateur') etat('#todoist-etat', 'Appel direct à Todoist impossible : plan B à étudier.');
  else etat('#todoist-etat', '');
}

$('#form-todoist').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const r = stock.enregistrerJetonTodoist(ev.target.jeton.value);
  ev.target.jeton.value = '';
  if (!r.ok) return etat('#jeton-etat', r.erreurs.join(' '));
  todo.oublierProjetTest();
  afficherJeton();
});

$('#btn-effacer-jeton').addEventListener('click', () => {
  stock.effacerJetonTodoist();
  todo.oublierProjetTest();
  afficherJeton();
  $('#liste-projets').replaceChildren();
  $('#liste-taches').replaceChildren();
});

$('#btn-projets').addEventListener('click', async () => {
  const j = jetonOuMessage();
  if (!j) return;
  etat('#todoist-etat', 'Chargement des projets…');
  try {
    const projets = await todo.listerProjets(j);
    $('#liste-projets').replaceChildren(...projets.map((p) => el('li', {}, p.nom, p.partage ? el('span', { class: 'pastille autre' }, 'partagé') : null)));
    etat('#todoist-etat', `${projets.length} projet(s), dont ${projets.filter((p) => p.partage).length} partagé(s). Vos projets ne sont pas modifiés.`);
    await afficherTaches();
  } catch (e) {
    signalerTodoist(e);
  }
});

async function afficherTaches() {
  const j = stock.lireConfig().jetonTodoist;
  if (!j) return;
  const taches = await todo.listerTachesTest(j);
  $('#liste-taches').replaceChildren(...taches.map((t) => {
    const li = el('li', {}, t.titre, ' ');
    if (!t.cochee) {
      const b = el('button', { type: 'button', class: 'secondaire' }, 'Cocher');
      b.addEventListener('click', async () => {
        try {
          await todo.cocherTache(j, t);
          etat('#todoist-etat', `Tâche cochée à ${fmtHeure(new Date())} : vérifiez dans l'app Todoist.`);
          await afficherTaches();
        } catch (e) {
          signalerTodoist(e);
        }
      });
      li.append(b);
    }
    return li;
  }));
  if (!taches.length) $('#liste-taches').append(el('li', { class: 'muted' }, 'Aucune tâche de test ouverte.'));
}

$('#btn-tache').addEventListener('click', async () => {
  const j = jetonOuMessage();
  if (!j) return;
  etat('#todoist-etat', 'Création de la tâche…');
  try {
    await todo.creerTacheTest(j, `Tâche du ${new Date().toLocaleString('fr-FR')}`);
    etat('#todoist-etat', `Tâche créée à ${fmtHeure(new Date())} dans « ${todo.NOM_PROJET_TEST} » : vérifiez dans l'app Todoist.`);
    await afficherTaches();
  } catch (e) {
    signalerTodoist(e);
  }
});

// ---------- Journal (US2) ----------

const LIB_VERDICT = { atteint: ['verdict-ok', 'atteint'], 'non-atteint': ['verdict-ko', 'non atteint'], 'donnees-insuffisantes': ['muted', 'moins de 3 jours de données'] };
const LIB_RESULTAT = { silencieux: 'sans action', reconnexion: 'reconnexion', echec: 'échec', 'hors-ligne': 'hors ligne' };

function rafraichirJournal() {
  const j = stock.lireJournal();
  const stats = calculerStatistiques(j);
  const zone = $('#stats');
  zone.replaceChildren();
  if (!stats.length) zone.append(el('p', { class: 'muted' }, "Pas encore de mesure en mode écran d'accueil (hors première connexion)."));
  for (const g of stats) {
    const [classe, texte] = LIB_VERDICT[verdictSC002(g)];
    zone.append(
      el('h3', {}, `${g.appareil} — méthode ${g.variante === 'A-fenetre' ? 'A (fenêtre)' : 'B (redirection)'}`),
      el('div', { class: 'stat-grille' },
        el('span', {}, 'Ouvertures / jours'), el('span', {}, `${g.nbOuvertures} / ${g.joursDistincts}`),
        el('span', {}, 'Sans reconnexion'), el('span', {}, `${g.tauxSilencieux} %`),
        el('span', {}, 'Reconnexions par jour'), el('span', {}, String(g.reconnexionsParJour)),
        el('span', {}, 'Échecs'), el('span', {}, String(g.nbEchecs)),
        el('span', {}, 'Taps max'), el('span', {}, String(g.tapsMax)),
        el('span', {}, 'Mot de passe demandé'), el('span', {}, `${g.motDePasseDemandes} fois`),
        el('span', {}, 'Verdict SC-002'), el('span', { class: classe }, texte),
      ),
    );
  }
  $('#liste-ouvertures').replaceChildren(...j.slice(-20).reverse().map((o) => el('li', {},
    `${new Date(o.horodatage).toLocaleString('fr-FR')} — ${o.mode === 'ecran-accueil' ? 'écran d\'accueil' : 'navigateur'} — ${o.variante ?? '?'} — ${LIB_RESULTAT[o.resultat] ?? o.resultat}`
    + `${o.tapsReconnexion ? ` (${o.tapsReconnexion} tap)` : ''}${o.motDePasseDemande ? ' — mot de passe' : ''}${o.premiere ? ' — première' : ''}${o.effacementDetecte ? ' — données effacées !' : ''}`)));
}

$('#btn-partager').addEventListener('click', async () => {
  const j = stock.lireJournal();
  const texte = exporterJournal(j, calculerStatistiques(j), stock.lireConfig());
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Journal BALAB', text: texte });
      etat('#journal-etat', 'Journal partagé.');
    } else {
      await navigator.clipboard.writeText(texte);
      etat('#journal-etat', 'Journal copié dans le presse-papiers.');
    }
  } catch (e) {
    if (e?.name !== 'AbortError') etat('#journal-etat', 'Partage impossible sur ce téléphone.');
  }
});

// ---------- Démarrage ----------

function majBoutons() {
  const ok = stock.configComplete();
  $('#btn-connexion').disabled = !ok;
  $('#btn-connexion').textContent = auth.jetonValide() ? 'Reconnecter Google' : 'Se connecter à Google';
}

async function chargerConfigLocale() {
  // T008 : surcharge facultative, jamais commitée (spike/config.local.js).
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  try {
    const m = await import('../config.local.js');
    if (m.GOOGLE_CLIENT_ID) clientId = m.GOOGLE_CLIENT_ID;
  } catch {
    // absent : normal
  }
}

function afficherMode() {
  const mode = journal.detecterMode();
  const appareil = journal.detecterAppareil();
  let texte = `Mode : ${mode === 'ecran-accueil' ? "écran d'accueil" : 'navigateur'} — appareil : ${appareil}`;
  if (mode === 'navigateur' && appareil === 'iphone') texte += ". Attention : ouvrez BALAB depuis l'icône de l'écran d'accueil, la connexion peut s'y comporter différemment.";
  etat('#mode', texte);
}

let cacheLe = null;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') {
    cacheLe = Date.now();
    return;
  }
  if (cacheLe && Date.now() - cacheLe >= ARRIERE_PLAN_MIN_MS && !questionMdpEnAttente) {
    if (journal.ouvertureEnCours() && !journal.clorePourAbandon()) {
      cacheLe = null;
      return;
    }
    journal.demarrerOuverture();
    if (auth.jetonValide()) await apresJetonObtenu('silencieux');
    else await tentativeSilencieuse();
  }
  cacheLe = null;
});

async function demarrer() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  await chargerConfigLocale();
  afficherMode();
  remplirFormulaireConfig();
  valeurParDefautDebut();
  configurerAuth();
  afficherJeton();
  majBoutons();
  if (!clientId) bandeau("L'identifiant client Google n'est pas encore renseigné dans config.js (quickstart §1).");
  const retour = auth.retourGooglePresent();
  journal.demarrerOuverture({ retourGoogle: retour });
  rafraichirJournal();
  if (questionMdpEnAttente) $('#question-mdp').hidden = false;
  if (retour) await traiterRetourGoogle();
  else await tentativeSilencieuse();
  majBoutons();
}

demarrer();
