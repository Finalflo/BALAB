# Research — 001 Test technique de faisabilité

Date : 2026-12-20. La recherche web n'était pas disponible : les points marqués **Vérifié** ont été
testés directement contre les API (`curl`, préflight CORS depuis une origine `*.github.io`). Les
points marqués **Hypothèse** sont justement ce que le test doit mesurer sur les téléphones.

## R1. Todoist depuis le navigateur (CORS)

- **Vérifié** : `OPTIONS https://api.todoist.com/api/v1/projects` répond `200` avec
  `access-control-allow-origin: <origine>`, `allow-headers: Authorization,Content-Type`,
  `allow-methods: GET,POST,PUT,DELETE,OPTIONS`. Un `GET` avec un jeton invalide répond `401` **avec**
  l'en-tête CORS : les erreurs sont donc lisibles par la page.
- **Vérifié** : l'ancienne API `rest/v2` répond `410 Gone`. Il faut utiliser l'**API v1**.
- **Decision** : appels directs à l'API Todoist v1 avec le jeton personnel en `Authorization: Bearer`.
- **Rationale** : aucun relais nécessaire, conforme au principe I.
- **Alternatives considered** : relais sans état (Cloudflare Worker) ; gardé en plan B documenté
  (FR-014), à décrire seulement si un téléphone bloque malgré tout les appels.

## R2. Google Agenda depuis le navigateur (CORS)

- **Vérifié** : `OPTIONS https://www.googleapis.com/calendar/v3/...` répond `200` avec l'origine
  autorisée et `allow-headers: authorization`.
- **Decision** : appels REST directs à Google Calendar API v3, sans bibliothèque cliente Google
  (`gapi`), avec `fetch`.
- **Rationale** : moins de dépendances (principe V), contrôle fin des erreurs (FR-013).

## R3. Connexion Google sans serveur — le vrai risque

Sans serveur, Google ne délivre pas de jeton de rafraîchissement au navigateur : on obtient un
**jeton d'accès valable environ 1 h**, qu'il faut redemander ensuite. La question du test est :
*combien cela coûte-t-il à l'usage, sur iPhone en mode écran d'accueil ?*

- **Decision** : tester **deux variantes** dans la même page, et laisser les mesures trancher.
  - **Variante A — fenêtre Google** (Google Identity Services, « token model ») : bouton qui ouvre une
    fenêtre Google ; renouvellement avec `prompt: ''` et `login_hint` (adresse du parent).
  - **Variante B — redirection** (OAuth 2.0 « implicit flow » classique) : la page entière part chez
    Google et revient avec le jeton dans l'adresse ; renouvellement silencieux avec `prompt=none` et
    `login_hint`. Pas de fenêtre, ce qui fonctionne en général mieux en mode écran d'accueil sur iPhone.
- **Hypothèse** (à mesurer) : sur iPhone en mode écran d'accueil, la session Google n'est pas partagée
  avec Safari. La première connexion demandera donc le mot de passe, puis le renouvellement devrait
  être silencieux tant que la session Google de ce mode reste ouverte.
- **Hypothèse** (à mesurer) : sur Android/Chrome, les deux variantes renouvellent sans action.
- **Rationale** : c'est l'incertitude n° 1 de l'architecture ; deux variantes doublent les chances
  d'un « go » sans coût notable.
- **Alternatives considered** :
  - flux « code + PKCE » sans secret : Google l'exige pour les clients Web avec un secret côté
    serveur, donc contraire au principe I ;
  - garder le jeton > 1 h : impossible, c'est Google qui fixe la durée.
- **Note** : le mode « Test » du projet Google Cloud limite la durée des jetons de **rafraîchissement**
  à 7 jours ; il n'a aucun effet ici, puisqu'on n'en utilise pas.

## R4. Autorisations Google minimales (principe II)

- **Decision** : une seule autorisation, `https://www.googleapis.com/auth/calendar.events` (lire et
  écrire des événements). L'agenda de l'autre parent est désigné par son adresse, saisie dans la page
  et gardée sur le téléphone : la liste des agendas (`calendarList`) n'est pas nécessaire.
- **Alternatives considered** : `calendar` (accès complet, rejeté car trop large) ;
  `calendar.readonly` + `calendar.events` (redondant).

## R5. Dédoublonnage des événements

- **Decision** : clé = `iCalUID` + début de l'occurrence (`originalStartTime` ou `start`). Un événement
  où les deux parents sont invités a le même `iCalUID` dans les deux agendas.
- **Alternatives considered** : `id` (peut différer d'un agenda à l'autre) ; titre + heure (fragile).

## R6. Informations propres à BALAB dans l'événement

- **Decision** : `extendedProperties.shared` avec des clés préfixées `balab_` (`balab_test`,
  `balab_enfant`, `balab_depose`, `balab_recupere`). Les propriétés « shared » sont visibles depuis les
  copies de l'événement des autres participants, contrairement aux « private ».
- **Hypothèse** (à mesurer, SC-004) : Julie lit ces propriétés depuis sa copie de l'invitation **et**
  depuis l'agenda de Florent partagé en lecture (si le partage est « voir tous les détails »).
- Invitation : `attendees` = adresse de l'autre parent, `sendUpdates=all`.
- Nettoyage : recherche par `privateExtendedProperty`/`sharedExtendedProperty=balab_test=1`, puis
  suppression.

## R7. Technologie de la page jetable

- **Decision** : fichiers statiques **sans étape de compilation** (HTML, CSS, JavaScript en modules),
  manifeste web + service worker minimal pour l'installation. Aucune dépendance npm à l'exécution.
- **Rationale** : la page est jetée après le test (spec, hypothèses). React/Vite (stack de l'app
  finale) n'apporterait rien ici et ajouterait de la configuration. Écart à la section « Contraintes
  techniques » justifié dans le plan.
- **Alternatives considered** : React + Vite (rejeté pour ce test uniquement).

## R8. Stockage local

- **Decision** : `localStorage` pour la configuration (adresses, variante, jeton Todoist) et le journal.
- **Rationale** : volume minime ; l'effacement éventuel par le téléphone est lui-même une mesure
  (cas limite de la spec). L'app finale utilisera IndexedDB.

## R9. Hébergement

- **Decision** : GitHub Pages, publié par GitHub Actions depuis le dossier `spike/`, sur la branche du
  test. L'origine `https://<compte>.github.io` est déclarée dans le client OAuth Google.
- **Prérequis** : repo poussé sur GitHub en public (décision du 2026-12-20).
- **Note** : l'identifiant client OAuth Google est **public par nature** (il est visible dans toute page
  qui l'utilise). Il peut être commité ; il n'y a aucun secret client.

## R10. Tests automatisés

- **Decision** : tests unitaires des seules fonctions pures (dédoublonnage, statistiques du journal,
  lecture/écriture des propriétés BALAB) avec `node --test`, intégré à Node, sans dépendance. Pas de
  tests de bout en bout : la validation se fait sur les vrais téléphones (c'est l'objet du test).
- **Rationale** : écart partiel au principe VI justifié dans le plan.
