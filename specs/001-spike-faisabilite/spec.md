# Feature Specification: Test technique de faisabilité (spike)

**Feature Branch**: `001-spike-faisabilite`

**Created**: 2026-12-20

**Status**: Validée par Florent le 2026-12-20 (feu vert donné pour le développement nocturne)

**Input**: User description: "Test technique (spike) de faisabilité pour BALAB, à mener avant les specs détaillées. Objectif : lever les deux incertitudes majeures de l'architecture PWA sans backend. (1) Connexion Google depuis une PWA installée sur iPhone (Safari, écran d'accueil) et sur Android (Chrome) avec Google Identity Services, sans secret serveur : obtenir un jeton d'accès Google Calendar en lecture/écriture, mesurer la durée de session et le comportement du renouvellement silencieux (combien de fois faut-il se reconnecter ?), vérifier la lecture de l'agenda de l'autre parent partagé en lecture, et l'écriture d'un événement avec extendedProperties + invitation de l'autre parent. (2) Appels directs à l'API Todoist depuis le navigateur (CORS) avec un jeton API personnel : lire les projets partagés existants, créer/cocher une tâche. Si un appel direct est impossible, documenter le plan B (micro-relais sans état). Livrable : une page de test minimale déployée sur GitHub Pages, jetable, et un rapport de résultats avec une recommandation go / no-go pour l'architecture. Utilisateurs : Florent (testeur principal) et Julie. Aucune donnée réelle dans le repo."

## Contexte

L'architecture validée le 2026-12-20 repose sur une web app installable, sans serveur, qui lit et
écrit directement dans Google Agenda et Todoist. Deux hypothèses n'ont jamais été vérifiées sur vos
téléphones :

1. la connexion à Google reste-t-elle utilisable au quotidien dans une web app installée, surtout
   sur iPhone ?
2. Todoist accepte-t-il d'être appelé directement depuis une web app ?

Ce test répond à ces deux questions **avant** d'investir dans les fonctionnalités. Ce n'est pas une
fonctionnalité de l'app finale : la page de test sera jetée une fois le rapport rédigé.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Se connecter à Google et voir les deux agendas (Priority: P1)

Florent installe la page de test sur l'écran d'accueil de son téléphone, se connecte avec son compte
Google, et voit les événements des 7 prochains jours de **son** agenda et de **celui de Julie**
(partagé en lecture). Julie fait de même sur son téléphone.

**Why this priority**: c'est le socle de toute l'app (F1, F2, F3). Si la lecture des deux agendas
ne fonctionne pas sur les deux téléphones, l'architecture est à revoir.

**Independent Test**: sur chaque téléphone, installer la page, se connecter, et comparer la liste
affichée avec l'app Google Agenda.

**Acceptance Scenarios**:

1. **Given** la page de test installée sur l'écran d'accueil et aucun compte connecté, **When** le
   parent se connecte avec son compte Google et accepte les autorisations, **Then** la page affiche
   les événements des 7 prochains jours de son agenda.
2. **Given** le parent connecté et l'agenda de l'autre parent partagé en lecture avec lui, **When**
   il ouvre la liste, **Then** les événements de l'autre parent sont affichés et distingués des siens.
3. **Given** un événement auquel les deux parents sont invités, **When** la liste est affichée,
   **Then** l'événement n'apparaît qu'une seule fois.

---

### User Story 2 - Rester connecté au quotidien (Priority: P1)

Pendant une semaine, Florent et Julie ouvrent la page de test plusieurs fois par jour, comme ils
utiliseraient BALAB. Chaque ouverture est consignée automatiquement : connecté sans action, ou
reconnexion nécessaire.

**Why this priority**: une app qui demande de se reconnecter plusieurs fois par jour ne sera pas
utilisée. C'est la principale incertitude sur iPhone.

**Independent Test**: après 7 jours d'usage, consulter le journal des ouvertures de chaque téléphone.

**Acceptance Scenarios**:

1. **Given** le parent connecté la veille, **When** il rouvre la page depuis l'écran d'accueil,
   **Then** la page indique si l'accès a été rétabli sans action, ou si une reconnexion a été
   nécessaire, et l'enregistre dans le journal.
2. **Given** une reconnexion nécessaire, **When** le parent touche « Se reconnecter », **Then** le
   nombre de taps et l'apparition éventuelle d'une saisie de mot de passe sont consignés.
3. **Given** 7 jours d'usage, **When** le parent affiche le journal, **Then** il voit le nombre
   d'ouvertures, le nombre de reconnexions et la durée moyenne entre deux reconnexions.

---

### User Story 3 - Créer un événement familial (Priority: P2)

Depuis la page de test, Florent crée un événement de test qui concerne Elise, avec une indication
cachée « dépose : Florent / récupère : Julie », et Julie est invitée.

**Why this priority**: valide l'écriture et le stockage des informations propres à BALAB dans
Google Agenda (F2, F3), sans dégrader l'affichage dans l'app Google Agenda.

**Independent Test**: créer l'événement, puis vérifier dans l'app Google Agenda de Florent et de
Julie, puis relire l'événement depuis le téléphone de Julie.

**Acceptance Scenarios**:

1. **Given** Florent connecté, **When** il crée un événement de test avec Elise concernée et une
   logistique, **Then** l'événement apparaît dans son app Google Agenda avec un titre lisible.
2. **Given** l'événement créé avec Julie invitée, **When** Julie ouvre son app Google Agenda,
   **Then** elle a reçu l'invitation.
3. **Given** l'événement créé par Florent, **When** Julie l'affiche dans la page de test sur son
   téléphone, **Then** elle voit l'enfant concerné et la logistique.
4. **Given** la fin du test, **When** le testeur lance le nettoyage, **Then** tous les événements de
   test sont supprimés des agendas.

---

### User Story 4 - Utiliser Todoist depuis la page (Priority: P1)

Florent saisit son jeton Todoist dans la page de test, voit la liste de ses projets (dont les
projets partagés existants), puis crée et coche une tâche de test.

**Why this priority**: les tâches et les courses (F4, F5) en dépendent. Si l'appel direct est
impossible, il faut prévoir le relais de secours avant le reste.

**Independent Test**: saisir le jeton, puis comparer les projets et la tâche avec l'app Todoist.

**Acceptance Scenarios**:

1. **Given** un jeton Todoist valide saisi, **When** la page charge les projets, **Then** les projets
   personnels et partagés de Florent s'affichent, partagés identifiés comme tels.
2. **Given** les projets chargés, **When** Florent crée une tâche de test, **Then** elle apparaît dans
   l'app Todoist en moins de 30 secondes.
3. **Given** la tâche de test, **When** Florent la coche dans la page, **Then** elle est cochée dans
   l'app Todoist.
4. **Given** que Todoist refuse les appels directs, **When** la page tente de charger les projets,
   **Then** l'échec et sa cause sont affichés et consignés, ce qui déclenche l'étude du plan B.

---

### User Story 5 - Recevoir un rapport et une recommandation (Priority: P1)

À la fin du test, Florent lit un rapport qui résume les résultats sur les deux téléphones et
recommande de continuer (go), d'ajuster (go avec plan B) ou de revoir l'architecture (no-go).

**Why this priority**: c'est le livrable du test ; il conditionne la suite du projet.

**Independent Test**: le rapport existe, chaque critère de succès y a un résultat mesuré, et la
recommandation est justifiée.

**Acceptance Scenarios**:

1. **Given** les tests terminés sur les deux téléphones, **When** Florent lit le rapport, **Then** il
   trouve pour chaque critère de succès le résultat mesuré sur iPhone et sur Android.
2. **Given** un critère non atteint, **When** Florent lit le rapport, **Then** il trouve l'option de
   repli proposée, son coût et son impact sur la constitution.

---

### Edge Cases

- Le parent refuse une partie des autorisations Google : la page l'indique et explique ce qui ne
  fonctionnera pas.
- L'agenda de l'autre parent n'est pas encore partagé : la page affiche un message clair au lieu
  d'une liste vide.
- Le téléphone est hors ligne à l'ouverture : la page l'indique sans planter et le journal le note.
- Le jeton Todoist est invalide ou révoqué : message clair, aucun jeton affiché en clair.
- iPhone : la page est ouverte dans Safari au lieu de l'écran d'accueil. La page signale ce mode, car
  le comportement de connexion peut différer.
- Les données locales de la page sont effacées par le téléphone : le journal le révèle par une
  reprise à zéro, ce qui est consigné dans le rapport.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La page de test MUST pouvoir être installée sur l'écran d'accueil d'un iPhone et d'un
  Android, et s'ouvrir en plein écran.
- **FR-002**: La page MUST permettre à chaque parent de se connecter avec son propre compte Google,
  sans aucun serveur appartenant au projet.
- **FR-003**: La page MUST demander uniquement les autorisations Google nécessaires à la lecture et à
  l'écriture d'événements d'agenda, et les lister à l'écran.
- **FR-004**: La page MUST afficher les événements des 7 prochains jours de l'agenda du parent
  connecté et de l'agenda partagé de l'autre parent, sans doublon.
- **FR-005**: La page MUST consigner sur l'appareil chaque ouverture : date, heure, mode d'ouverture
  (écran d'accueil ou navigateur), accès rétabli sans action ou reconnexion nécessaire, nombre de
  taps de reconnexion.
- **FR-006**: La page MUST afficher le journal et ses statistiques, et permettre de l'exporter en
  texte (copier ou partager) pour le rapport.
- **FR-007**: La page MUST permettre de créer un événement de test marqué « [TEST BALAB] », associé à
  un enfant, avec une logistique aller et retour stockée de façon invisible dans Google Agenda, et
  l'invitation de l'autre parent.
- **FR-008**: La page MUST relire et afficher l'enfant concerné et la logistique d'un événement créé
  depuis l'autre téléphone.
- **FR-009**: La page MUST permettre de supprimer en une action tous les événements « [TEST BALAB] »
  créés pendant le test.
- **FR-010**: La page MUST permettre de saisir un jeton Todoist, de le conserver uniquement sur
  l'appareil, et de l'effacer.
- **FR-011**: La page MUST lister les projets Todoist du parent en distinguant les projets partagés.
- **FR-012**: La page MUST permettre de créer une tâche de test dans un projet de test dédié
  « BALAB test », puis de la cocher. Les projets existants MUST rester en lecture seule pendant le test.
- **FR-013**: En cas d'échec d'un appel à Google ou Todoist, la page MUST afficher et consigner la
  cause de l'échec (refus d'accès, appel bloqué par le navigateur, réseau, jeton invalide).
- **FR-014**: Si les appels directs à Todoist sont impossibles, le rapport MUST décrire le relais de
  secours sans état (ce qu'il transmet, ce qu'il ne stocke pas, coût, hébergement) et sa conformité
  au principe I de la constitution. Sa réalisation n'est pas incluse dans ce test.
- **FR-015**: Le repo MUST NOT contenir de jeton, d'identifiant secret, d'adresse e-mail réelle ni de
  donnée d'agenda ou de tâche réelle. Les identifiants publics nécessaires (identifiant client Google)
  MUST être documentés comme publics.
- **FR-016**: La page MUST NOT envoyer de données à un autre service que Google et Todoist.
- **FR-017**: Le rapport MUST contenir, pour chaque critère de succès, le résultat sur iPhone et sur
  Android, et une recommandation go, go avec plan B, ou no-go, justifiée.

### Key Entities

- **Ouverture** : une utilisation de la page. Attributs : horodatage, téléphone, mode d'ouverture,
  résultat de connexion, nombre de taps de reconnexion, erreurs éventuelles.
- **Événement de test** : un événement « [TEST BALAB] ». Attributs : titre, date, enfant concerné,
  responsable aller, responsable retour, parent invité.
- **Tâche de test** : une tâche du projet « BALAB test ». Attributs : titre, état (ouverte, cochée).
- **Rapport de faisabilité** : le livrable. Contenu : résultats par critère et par téléphone,
  problèmes rencontrés, options de repli, recommandation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Sur les deux téléphones, la première connexion Google se fait en moins de 2 minutes,
  sans aide extérieure.
- **SC-002**: Sur 7 jours d'usage réel, avec au moins 3 jours par méthode de connexion, au moins 90 %
  des ouvertures depuis l'écran d'accueil donnent accès aux agendas sans reconnexion, pour au moins
  une des deux méthodes (seuil évalué séparément pour chaque méthode). Seuil acceptable : au plus une reconnexion par jour, en 2 taps
  maximum et sans saisie de mot de passe.
- **SC-003**: 100 % des événements de l'autre parent visibles dans l'app Google Agenda sont aussi
  visibles dans la page, sans doublon.
- **SC-004**: Un événement créé depuis un téléphone est visible avec son enfant et sa logistique sur
  l'autre téléphone en moins d'une minute après rafraîchissement, et s'affiche correctement dans
  l'app Google Agenda.
- **SC-005**: Les opérations Todoist (lister, créer, cocher) réussissent depuis les deux téléphones,
  et leurs résultats sont visibles dans l'app Todoist en moins de 30 secondes. À défaut, le plan B
  est documenté.
- **SC-006**: Aucun secret ni aucune donnée réelle n'est présent dans l'historique du repo à la fin
  du test (vérification manuelle et outil de recherche de secrets).
- **SC-007**: Le rapport permet à Florent de prendre la décision go / no-go en moins de 10 minutes
  de lecture.

## Assumptions

- Florent et Julie partagent chacun leur agenda Google principal en lecture avec l'autre avant le
  test (décision du 2026-12-20).
- Un projet Google Cloud gratuit, en mode « Test », est créé avec les deux adresses déclarées comme
  testeurs ; Florent fait cette configuration guidée par la documentation du test.
- Le test dure 7 jours d'usage réel (au moins 3 jours pour chaque méthode de connexion), soit la période au bout de laquelle les problèmes de
  reconnexion apparaissent habituellement. Florent est le testeur principal ; Julie participe pour la
  lecture croisée, l'invitation et les statistiques de reconnexion sur son téléphone.
- Les deux téléphones sont à jour (dernière version d'iOS et d'Android) et utilisent leur navigateur
  par défaut (Safari et Chrome).
- Les événements et tâches de test sont temporaires et supprimés à la fin ; le projet Todoist
  « BALAB test » peut être supprimé par Florent à la fin.
- La page de test est publiée sur GitHub Pages depuis ce repo public. Elle ne contient aucune donnée :
  tout est chargé depuis les comptes du parent connecté.
- La page de test est jetable : sa qualité de code, son design et ses tests automatisés ne sont pas
  au niveau exigé pour l'app finale. Elle ne sera pas réutilisée telle quelle.
- Hors périmètre : notifications, synchronisation hors ligne en écriture, fichier chiffré sur Google
  Drive (v2), réalisation du relais de secours.
