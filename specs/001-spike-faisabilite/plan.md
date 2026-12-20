# Implementation Plan: Test technique de faisabilité (spike)

**Branch**: `001-spike-faisabilite` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Une page web jetable, installable sur l'écran d'accueil, publiée sur GitHub Pages, qui se connecte à
Google Agenda et à Todoist **directement depuis le navigateur**, consigne chaque ouverture pendant
7 jours, puis alimente un rapport go / no-go.

Résultats déjà obtenus pendant la recherche ([research.md](./research.md)) :
- **Todoist accepte les appels directs depuis une page web** (CORS vérifié sur l'API v1). Le plan B
  (relais) devient très improbable ; il reste à confirmer sur les vrais téléphones.
- **Google Agenda accepte aussi les appels directs** (CORS vérifié).
- **Le risque restant est la durée de connexion Google sur iPhone.** Le test compare deux façons de
  se connecter (fenêtre Google ou redirection) pour garder la meilleure.

## Technical Context

**Language/Version**: JavaScript (modules ES2022), HTML, CSS — sans étape de compilation

**Primary Dependencies**: aucune à l'exécution ; script Google Identity Services chargé depuis Google (variante A uniquement)

**Storage**: `localStorage` du téléphone (configuration, jeton Todoist, journal, dernière liste d'événements affichée) ; jeton Google en mémoire

**Testing**: `node --test` (intégré à Node) pour les fonctions pures ; validation manuelle sur les deux téléphones ([quickstart.md](./quickstart.md))

**Target Platform**: iPhone (Safari, écran d'accueil) et Android (Chrome, application installée), versions à jour

**Project Type**: page web statique installable (prototype jetable)

**Performance Goals**: ceux de la spec uniquement (SC-001, SC-004, SC-005) ; la durée d'obtention du jeton Google est consignée dans le journal (`dureeMs`)

**Constraints**: aucun serveur, aucun secret, aucune donnée réelle dans le repo ; une seule autorisation Google (`calendar.events`)

**Scale/Scope**: 2 utilisateurs, 2 téléphones, 7 jours, un seul écran à sections

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Statut | Justification |
|---|---|---|
| I. Zéro backend opéré | ✅ | Site statique GitHub Pages ; appels directs Google et Todoist vérifiés ; relais seulement décrit, jamais construit |
| II. Vie privée et sécurité | ✅ | Jetons sur le téléphone uniquement ; une seule autorisation Google ; aucun analytics ; ID client Google public par nature ; export du journal sans adresse ni titre ; pas de données enfants sensibles dans ce test |
| III. Outils existants maîtres | ✅ | Les infos BALAB sont recopiées en clair dans la description de l'événement ; projets Todoist existants en lecture seule ; tout est nettoyé à la fin |
| IV. Mobile d'abord et hors ligne | ✅ | Installation testée sur les deux téléphones ; interface en français ; état hors ligne détecté et consigné ; la dernière liste d'événements chargée reste affichée hors ligne (T036) |
| V. Simplicité | ✅ | Zéro dépendance, un seul écran |
| VI. Tests des intégrations | ⚠️ écart justifié | Voir Complexity Tracking |
| Contraintes techniques (React, Vite, TanStack Query, IndexedDB) | ⚠️ écart justifié | Voir Complexity Tracking |

**Re-check après Phase 1** : aucun nouvel écart. Le modèle de données et les contrats respectent
I, II et III ; le nettoyage (FR-009, FR-012) est prévu dans les contrats.

## Project Structure

### Documentation (this feature)

```text
specs/001-spike-faisabilite/
├── spec.md
├── plan.md              # ce fichier
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1 — guide de validation et de configuration
├── contracts/
│   ├── google-calendar.md
│   └── todoist.md
├── checklists/requirements.md
├── tasks.md             # /speckit-tasks
└── rapport.md           # rédigé à la fin du test
```

### Source Code (repository root)

```text
spike/                       # jetable : supprimé après la décision go / no-go
├── index.html               # écran unique : configuration, agendas, événement, Todoist, journal
├── style.css                # mobile, clair/sombre
├── manifest.webmanifest     # installation sur l'écran d'accueil
├── sw.js                    # service worker minimal (installabilité, aucun cache de données)
├── icons/                   # icônes générées, sans photo
├── config.js                # ID client Google (public) et adresse de retour
├── src/
│   ├── app.js               # assemblage de l'écran
│   ├── auth-google.js       # variantes A et B, renouvellement, mesures
│   ├── calendar.js          # lecture, création, nettoyage
│   ├── todoist.js           # projets, tâches, garde « BALAB test »
│   ├── journal.js           # ouvertures, statistiques, export anonymisé
│   └── pure/                # fonctions sans effet de bord, testées
│       ├── merge-events.js
│       ├── balab-props.js
│       ├── journal-stats.js
│       └── classify-error.js
└── tests/                   # node --test
    ├── merge-events.test.js
    ├── balab-props.test.js
    ├── journal-stats.test.js
    └── classify-error.test.js

.github/workflows/spike-pages.yml   # publication de spike/ sur GitHub Pages
```

**Structure Decision**: un dossier `spike/` isolé et autonome, pour pouvoir le supprimer d'un bloc
sans toucher à la future app (`002-socle`). La logique testable est séparée dans `src/pure/`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Stack différente de la constitution (pas de React/Vite/TanStack Query/IndexedDB) | La page est jetable et ne sert qu'à mesurer la connexion et les API | Monter la stack finale prendrait plus de temps que le test lui-même, et l'app finale sera de toute façon recréée dans `002-socle` |
| Principe VI allégé : pas de tests Playwright, API non simulées | Le test mesure justement le comportement réel des téléphones et des API ; une simulation ne prouverait rien | Les fonctions pures (fusion, statistiques, propriétés, erreurs) restent testées unitairement |
| Deux variantes de connexion Google | Le risque n° 1 est l'iPhone en écran d'accueil ; une variante peut y échouer | Tester une seule variante risquerait un faux « no-go » et un second test |
