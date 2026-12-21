---

description: "Task list for 001 — Test technique de faisabilité (spike)"
---

# Tasks: Test technique de faisabilité (spike)

**Input**: Design documents from `specs/001-spike-faisabilite/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: tests unitaires des fonctions pures uniquement (`node --test`), demandés par le plan
(research R10, Complexity Tracking). Pas de tests de bout en bout : la validation se fait sur les
téléphones (quickstart §4).

**Organization**: tâches groupées par user story. Ordre des phases = priorité, puis dépendance :
US1, US2, US4 (P1) → US3 (P2) → US5 (P1, rapport : a besoin des résultats de toutes les autres).

## Format: `[ID] [P?] [Story] Description`

- **[P]** : parallélisable (fichiers différents, aucune dépendance sur une tâche non terminée)
- **[USn]** : user story de [spec.md](./spec.md)
- Tous les chemins sont relatifs à la racine du repo ; le code vit dans `spike/` (plan, Structure Decision)

## Règles transverses (à respecter dans chaque tâche)

- Aucune donnée réelle, adresse e-mail, jeton ou titre d'événement réel dans un fichier commité,
  y compris dans les tests (constitution II, FR-015). Utiliser `parent-a@example.com`, etc.
- Interface entièrement en français (constitution IV).
- Aucun appel réseau vers un autre domaine que Google et Todoist (FR-016).

---

## Phase 1: Setup

**Purpose**: squelette installable et publiable de la page de test

- [X] T001 Créer l'arborescence `spike/` (`src/`, `src/pure/`, `tests/`, `icons/`) et `spike/README.md` indiquant que le dossier est jetable et sera supprimé après la décision go / no-go (plan, Structure Decision)
- [X] T002 [P] Créer `spike/index.html` : squelette d'un écran unique en français avec sections vides `#config`, `#agendas`, `#evenement`, `#todoist`, `#journal`, chargement de `src/app.js` en module, balises `viewport`, `apple-mobile-web-app-capable`, `theme-color`, lien vers le manifeste
- [X] T003 [P] Créer `spike/style.css` : mise en page mobile à une colonne, zones tactiles ≥ 44 px, contrastes accessibles, mode clair et sombre via `prefers-color-scheme` (constitution IV)
- [X] T004 [P] Créer `spike/manifest.webmanifest` (`name` « BALAB test », `display: standalone`, `start_url` et `scope` relatifs `./`, couleurs, icônes) et générer deux icônes PNG 192 et 512 px unies avec le texte « B » dans `spike/icons/` (aucune photo)
- [X] T005 [P] Créer `spike/sw.js` : service worker minimal (install/activate/fetch passe-plat) pour l'installabilité, **sans cache de données** (plan, Technical Context)
- [X] T006 [P] Créer `spike/config.js` exportant `GOOGLE_CLIENT_ID` (valeur vide `""` par défaut, commentaire : identifiant public par nature, voir research R9) `SCOPE_GOOGLE = "https://www.googleapis.com/auth/calendar.events"` (research R4) et `adresseDeRetour()` qui renvoie l'origine + le chemin de la page, toujours terminé par `/`, sans requête ni fragment (`https://finalflo.github.io/BALAB/` en production, quickstart §1)
- [X] T007 [P] Créer `.github/workflows/spike-pages.yml` : publication du dossier `spike/` sur GitHub Pages via `actions/upload-pages-artifact` et `actions/deploy-pages`, déclenchée sur push de `main` (seule branche autorisée par défaut par GitHub Pages) et manuellement, après exécution de `node --test 'spike/tests/*.test.js'`
- [X] T008 [P] Ajouter au `.gitignore` racine `spike/config.local.js`, et faire charger ce fichier facultatif par `spike/src/app.js` s'il existe (surcharge locale de `GOOGLE_CLIENT_ID` pour le développement, jamais commitée)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: stockage local, journal des ouvertures et classification des erreurs, utilisés par toutes les stories

**⚠️ CRITICAL**: aucune story ne commence avant la fin de cette phase

- [X] T009 [P] Écrire `spike/tests/classify-error.test.js` : cas `401` → `jeton-invalide`, `403` → `acces-refuse`, `TypeError` hors ligne → `reseau`, `TypeError` en ligne → `bloque-navigateur`, autre → `autre` (data-model.md `Ouverture.erreurs`, FR-013)
- [X] T010 [P] Implémenter `spike/src/pure/classify-error.js` : `classifyError({ service, status, error, online })` → `{ service, categorie, message }` selon data-model.md `Ouverture.erreurs` ; `message` en français, sans jeton ni adresse
- [X] T011 Implémenter `spike/src/storage.js` : lecture/écriture JSON dans `localStorage` sous `balab.spike.config` et `balab.spike.journal`, avec validation des valeurs de data-model.md `Configuration.parent`, `Configuration.varianteConnexion`, `Configuration.monAdresse`, `Configuration.adresseAutreParent` (format e-mail) et `Configuration.jetonTodoist` ; fonction `effacerJetonTodoist()`
- [X] T012 Implémenter `spike/src/journal.js` : `demarrerOuverture()` qui crée une entrée avec data-model.md `Ouverture.horodatage`, `Ouverture.appareil` (déduit de `navigator.userAgent`), `Ouverture.mode` (`display-mode: standalone` ou `navigator.standalone`), `Ouverture.variante` ; `terminerOuverture({ resultat, tapsReconnexion, motDePasseDemande, erreurs })` qui fixe data-model.md `Ouverture.resultat`, `Ouverture.tapsReconnexion`, `Ouverture.motDePasseDemande`, `Ouverture.dureeMs`, `Ouverture.erreurs` ; drapeaux `premiere` et `effacementDetecte` selon data-model.md (section Ouverture, premier lancement) ; résultat `hors-ligne` si `navigator.onLine === false`
- [X] T013 Implémenter `spike/src/app.js` : enregistrement de `sw.js`, appel de `demarrerOuverture()` au chargement, affichage du mode (« écran d'accueil » ou « navigateur ») et de l'avertissement si ouvert dans le navigateur sur iPhone (spec, cas limites), formulaire `#config` (parent, mon adresse, adresse de l'autre parent, variante) branché sur `storage.js`, et un bandeau d'erreurs commun alimenté par `classify-error.js`

**Checkpoint**: la page s'installe, mémorise la configuration et consigne chaque ouverture

---

## Phase 3: User Story 1 - Se connecter à Google et voir les deux agendas (Priority: P1) 🎯 MVP

**Goal**: chaque parent se connecte et voit les 7 prochains jours de son agenda et de celui de l'autre, sans doublon

**Independent Test**: sur chaque téléphone, installer, se connecter, comparer la liste avec l'app Google Agenda (quickstart §4, scénario 1)

### Tests for User Story 1

- [X] T014 [P] [US1] Écrire `spike/tests/merge-events.test.js` : fusion de deux listes avec un événement commun (même `iCalUID` et même début) → une seule entrée avec `agendas: ["moi","autre"]` ; occurrences d'un événement récurrent (même `iCalUID`, débuts différents) → entrées distinctes ; tri par début ; événements « toute la journée » (`start.date`) (data-model.md `Événement affiché.cle`, `Événement affiché.agendas` ; research R5)

### Implementation for User Story 1

- [X] T015 [P] [US1] Implémenter `spike/src/pure/merge-events.js` : `mergeEvents(mesEvenements, evenementsAutre)` → liste d'Événements affichés conforme à data-model.md `Événement affiché.cle` et `Événement affiché.agendas` ; conserve l'objet Google d'origine dans un champ `source` pour un enrichissement ultérieur (aucune dépendance à US3)
- [X] T016 [US1] Implémenter `spike/src/auth-google.js`, variante A (fenêtre) : chargement dynamique de `https://accounts.google.com/gsi/client`, `initTokenClient` avec `GOOGLE_CLIENT_ID`, `SCOPE_GOOGLE` et `login_hint` = data-model.md `Configuration.monAdresse` ; `connecter()` (`prompt: 'consent'`, déclenché par un tap) et `renouveler()` (`prompt: ''`) ; vérification que le `scope` accordé contient `calendar.events` sinon erreur `acces-refuse` ; jeton gardé en mémoire avec son expiration (contracts/google-calendar.md, Variante A)
- [X] T017 [US1] Ajouter à `spike/src/auth-google.js` la variante B (redirection) : construction de l'URL `https://accounts.google.com/o/oauth2/v2/auth` (`response_type=token`, `redirect_uri` = `adresseDeRetour()` de `config.js`, `state` aléatoire mémorisé en `sessionStorage`, `prompt` `consent` ou `none`), lecture et vérification du fragment au retour, effacement immédiat du fragment via `history.replaceState`, gestion de `error=interaction_required|login_required|consent_required` ; vérification que le paramètre `scope` du retour contient `calendar.events`, sinon erreur `acces-refuse` (contracts/google-calendar.md, Variante B) ; sélection de la variante selon data-model.md `Configuration.varianteConnexion`
- [X] T018 [US1] Implémenter `spike/src/calendar.js` : `listerSeptJours(agendaId)` sur `GET /calendars/{agendaId}/events` avec les paramètres de contracts/google-calendar.md ; `401` → un seul nouvel essai après `renouveler()` ; `404` sur l'agenda de l'autre parent → message « L'agenda de l'autre parent n'est pas encore partagé avec vous » (spec, cas limites) ; erreurs passées à `classify-error.js`
- [X] T019 [US1] Brancher la section `#agendas` dans `spike/src/app.js` : bouton « Se connecter à Google », appel des deux listes, fusion via `merge-events.js`, affichage groupé par jour avec pastille « moi » / « autre » / « les deux », bouton « Rafraîchir », liste des autorisations demandées affichée en clair (FR-003)

- [X] T036 [US1] Dans `spike/src/app.js` et `spike/src/storage.js` : enregistrer sous `balab.spike.cache` la dernière liste d'événements affichée (titres compris, uniquement sur le téléphone) avec son heure, et l'afficher avec la mention « Hors ligne — données du JJ/MM à HH:MM » si le téléphone est hors ligne ou si Google ne répond pas (constitution IV)

**Checkpoint**: US1 fonctionnelle et testable seule — décision partielle déjà possible sur la lecture croisée

---

## Phase 4: User Story 2 - Rester connecté au quotidien (Priority: P1)

**Goal**: mesurer sur 7 jours le coût réel de la connexion Google, surtout sur iPhone

**Independent Test**: après 7 jours, consulter le journal et ses statistiques sur chaque téléphone (quickstart §4, scénarios 5 et 6)

### Tests for User Story 2

- [X] T020 [P] [US2] Écrire `spike/tests/journal-stats.test.js` : calcul de `nbOuvertures`, `tauxSilencieux`, `nbReconnexions`, `reconnexionsParJour`, `tapsMax`, `motDePasseDemandes`, `dureeMoyenneEntreReconnexions` par appareil et par variante ; exclusion des ouvertures `premiere` et des ouvertures en mode `navigateur` ; verdict SC-002 vrai/faux **par variante**, avec « données insuffisantes » si une variante couvre moins de 3 jours distincts (data-model.md, section Statistiques) ; export anonymisé sans `monAdresse`, `adresseAutreParent`, jeton ni titre

### Implementation for User Story 2

- [X] T021 [P] [US2] Implémenter `spike/src/pure/journal-stats.js` : `calculerStatistiques(journal)` et `verdictSC002(stats)` conformes à data-model.md (section Statistiques et seuils SC-002) ; `exporterJournal(journal, stats)` → texte lisible, sans aucun champ de data-model.md `Configuration` hormis `Configuration.parent` et `Configuration.varianteConnexion`
- [X] T022 [US2] Instrumenter `spike/src/app.js` et `spike/src/auth-google.js` : au chargement, tentative de renouvellement silencieux selon la variante (A : `renouveler()` ; B : redirection `prompt=none` une seule fois par ouverture, détectée via `sessionStorage`) ; succès → `resultat: "silencieux"` ; échec → bouton « Se reconnecter », comptage des taps jusqu'à l'obtention du jeton pour data-model.md `Ouverture.tapsReconnexion`, puis question oui/non « Google vous a-t-il demandé votre mot de passe ? » pour data-model.md `Ouverture.motDePasseDemande` ; abandon ou erreur → `resultat: "echec"` ; appel de `terminerOuverture()` dans tous les cas
- [X] T023 [US2] Brancher la section `#journal` dans `spike/src/app.js` : statistiques par appareil et par variante, verdict SC-002 (atteint / non atteint), liste des 20 dernières ouvertures, bouton « Partager le journal » (Web Share API, repli : copie dans le presse-papiers) utilisant `exporterJournal()` (FR-006)

**Checkpoint**: US1 + US2 utilisables — la période de 7 jours peut commencer dès ici

---

## Phase 5: User Story 4 - Utiliser Todoist depuis la page (Priority: P1)

**Goal**: confirmer sur les téléphones que Todoist accepte les appels directs (lister, créer, cocher)

**Independent Test**: saisir le jeton, comparer projets et tâche avec l'app Todoist (quickstart §4, scénario 4)

### Implementation for User Story 4

- [X] T024 [P] [US4] Implémenter `spike/src/todoist.js` selon contracts/todoist.md : `listerProjets()` avec pagination `cursor`/`next_cursor` ; `trouverOuCreerProjetTest()` (nom exact data-model.md `Tâche de test.projet`) ; `creerTacheTest(texte)` avec préfixe de data-model.md `Tâche de test.titre` ; `cocherTache(id)` ; `listerTachesTest()` exposant data-model.md `Tâche de test.état` ; garde qui refuse toute écriture dont le `project_id` n'est pas celui du projet de test (FR-012) ; `429` → un nouvel essai après le délai indiqué ; erreurs passées à `classify-error.js` avec `service: "todoist"`
- [X] T025 [US4] Brancher la section `#todoist` dans `spike/src/app.js` : champ de saisie du jeton (type mot de passe) enregistré via `storage.js`, affichage masqué (4 derniers caractères, data-model.md `Configuration.jetonTodoist`), bouton « Effacer le jeton » ; liste des projets avec mention « partagé » ; boutons « Créer une tâche de test » et « Cocher » ; en cas d'échec bloquant, message explicite « Appel direct à Todoist impossible : plan B à étudier » et erreur consignée dans le journal (spec US4, scénario 4)

**Checkpoint**: les trois stories P1 de mesure sont en place

---

## Phase 6: User Story 3 - Créer un événement familial (Priority: P2)

**Goal**: valider l'écriture des informations BALAB dans Google Agenda, la relecture croisée et le nettoyage

**Independent Test**: créer l'événement depuis le téléphone de Florent, vérifier les apps Google Agenda des deux parents, relire depuis le téléphone de Julie, puis nettoyer (quickstart §4, scénarios 2, 3 et 7)

### Tests for User Story 3

- [X] T026 [P] [US3] Écrire `spike/tests/balab-props.test.js` : construction du corps d'événement (préfixe du titre, description en clair « Pour : … — Dépose : … — Récupère : … », propriétés `balab_*`, invité) et relecture des propriétés depuis un événement Google ; refus d'une valeur hors des valeurs autorisées pour l'enfant, la dépose et la récupère (data-model.md `Événement de test.titre`, `Événement de test.enfant`, `Événement de test.depose`, `Événement de test.recupere`, `Événement de test.marqueur`, `Événement de test.invité`)

### Implementation for User Story 3

- [X] T027 [P] [US3] Implémenter `spike/src/pure/balab-props.js` : `construireEvenementTest({ titre, debut, fin, enfant, depose, recupere, invite })` conforme à data-model.md `Événement de test.titre`, `Événement de test.début, fin` (défaut : demain, 1 h), `Événement de test.enfant`, `Événement de test.depose`, `Événement de test.recupere`, `Événement de test.marqueur`, `Événement de test.invité` et au corps JSON de contracts/google-calendar.md ; `lireProprietesBalab(evenementGoogle)` → `{ enfant, depose, recupere, estTest }`
- [X] T028 [US3] Ajouter à `spike/src/calendar.js` : `creerEvenementTest(corps)` (`POST …/primary/events?sendUpdates=all`) et `nettoyerEvenementsTest()` (recherche `sharedExtendedProperty=balab_test=1` depuis 30 jours puis `DELETE …?sendUpdates=all` pour chacun), selon contracts/google-calendar.md (FR-007, FR-009)
- [X] T029 [US3] Brancher la section `#evenement` dans `spike/src/app.js` : formulaire (titre, date et heure, enfant Paul/Elise, dépose, récupère), invitation automatique de data-model.md `Configuration.adresseAutreParent`, affichage de l'enfant et de la logistique dans la liste `#agendas` en appliquant `lireProprietesBalab()` au champ `source` de chaque événement affiché (FR-008), bouton « Supprimer les éléments de test » qui appelle `nettoyerEvenementsTest()` et indique le nombre supprimé ; le même bouton propose de cocher les tâches de test Todoist restantes

**Checkpoint**: toutes les fonctions de mesure sont en place

---

## Phase 7: User Story 5 - Recevoir un rapport et une recommandation (Priority: P1)

**Goal**: livrer la décision go / go avec plan B / no-go

**Independent Test**: chaque critère SC-001 à SC-007 a un résultat mesuré par téléphone et la recommandation est justifiée

- [X] T030 [US5] Créer le modèle `specs/001-spike-faisabilite/rapport.md` : tableau SC-001 à SC-007 × iPhone / Android (résultat mesuré, atteint ou non), section « Variante de connexion retenue », section « Problèmes rencontrés », section « Options de repli » (coût, impact sur la constitution), section « Plan B Todoist » à remplir seulement si US4 a échoué (FR-014 : ce qu'il transmet, ce qu'il ne stocke pas, coût, hébergement, conformité au principe I), section « Recommandation » (FR-017) ; indiquer pour SC-001 et SC-004 que les durées sont chronométrées à la main
- [ ] T031 [US5] Après les 7 jours, remplir `specs/001-spike-faisabilite/rapport.md` à partir des deux exports de journal et des observations de Florent et Julie ; vérifier qu'il ne contient ni adresse e-mail ni titre d'événement réel ; ajouter un résumé de décision lisible en moins de 10 minutes (SC-007)

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T032 [P] Vérifier qu'aucun secret ni donnée réelle n'est dans le repo ni dans son historique : `git log -p | grep -iE "@gmail|@icloud|Bearer [A-Za-z0-9]{20,}"` et un outil de recherche de secrets (par exemple `gitleaks detect`) (SC-006, FR-015)
- [X] T033 [P] Vérifier dans les outils de développement du navigateur que la page ne contacte que `accounts.google.com`, `www.googleapis.com`, `oauth2.googleapis.com` et `api.todoist.com` (FR-016)
- [ ] T034 Dérouler `specs/001-spike-faisabilite/quickstart.md` §2 en local (`node --test 'spike/tests/*.test.js'` au vert, page servie sur `http://localhost:5173`), puis §3 et §4 sur les deux téléphones
- [ ] T035 Après la décision : supprimer `spike/` et `.github/workflows/spike-pages.yml`, et reporter dans `docs/02-architecture.md` la variante de connexion retenue et les éventuels ajustements

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** : aucune dépendance
- **Foundational (Phase 2)** : après Setup ; bloque toutes les stories
- **US1 (Phase 3)** : après Phase 2
- **US2 (Phase 4)** : après US1 (mesure la connexion construite en T016-T017)
- **US4 (Phase 5)** : après Phase 2 seulement — indépendante de Google
- **US3 (Phase 6)** : après US1 (réutilise connexion et `calendar.js`)
- **US5 (Phase 7)** : T030 dès la Phase 2 ; T031 après 7 jours d'usage de US1 à US4
- **Polish (Phase 8)** : T032-T034 avant la période de 7 jours ; T035 après la décision

### Within Each User Story

- Test des fonctions pures écrit d'abord et en échec, puis implémentation
- Fonctions pures (`src/pure/`) avant les modules réseau, modules réseau avant le branchement dans `app.js`
- `spike/src/app.js` est modifié par plusieurs stories : ces tâches ne sont **pas** parallélisables entre elles

### Parallel Opportunities

- Phase 1 : T002 à T008 en parallèle après T001
- Phase 2 : T009 et T010 en parallèle ; T011 en parallèle d'eux
- Dès la fin de la Phase 2 : US1 (T014-T019) et US4 (T024-T025) en parallèle
- Tests et fonctions pures : T014/T015, T020/T021, T026/T027 en parallèle de toute autre story

---

## Parallel Example: User Story 1

```bash
Task: "Écrire spike/tests/merge-events.test.js"
Task: "Implémenter spike/src/pure/merge-events.js"
# en parallèle, autre story indépendante :
Task: "Implémenter spike/src/todoist.js selon contracts/todoist.md"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 + Phase 2
2. US1 → **STOP** : vérifier sur les deux téléphones que la connexion et la lecture croisée fonctionnent
3. US2 → la période de 7 jours peut démarrer immédiatement (le reste s'ajoute pendant la mesure)

### Incremental Delivery

1. Setup + Foundational → page installable
2. US1 → première décision possible (si la lecture croisée échoue, arrêt et révision de l'architecture)
3. US2 → démarrage du compteur de 7 jours
4. US4 et US3 → ajoutés pendant la période de mesure (chaque déploiement ne réinitialise pas le journal)
5. US5 → rapport et décision

---

## Avancement (nuit du 2026-12-20)

- 33 tâches sur 36 faites. Restent : T031 (rapport, après 7 jours), T034 (§2 local fait et au vert ;
  §3-§4 sur téléphones à faire par Florent et Julie), T035 (après la décision).
- Relecture de code indépendante : 12 points corrigés (connexion bloquée en variante A, ouvertures
  « silencieuses » comptées à tort, ouverture abandonnée, première connexion, question mot de passe
  perdue, faux diagnostic « appel bloqué », garde Todoist, cache hors ligne de la page, etc.).
- Tests : 22 unitaires + parcours Playwright iPhone/Android × méthodes A/B, au vert, API simulées.
- Prochaine action : [docs/A-FAIRE-FLORENT.md](../../docs/A-FAIRE-FLORENT.md).

## Notes

- Total : 36 tâches (T036, ajoutée après l'analyse, est placée dans US1). Chaque story reste vérifiable seule sur les téléphones.
- Commit après chaque tâche ou groupe logique, sur la branche `001-spike-faisabilite`.
- Le code de `spike/` est jetable : viser la clarté et la mesure, pas la réutilisation.
