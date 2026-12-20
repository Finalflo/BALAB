<!--
Sync Impact Report
- Version change: (template, non ratifiée) → 1.0.0
- Principes : 6 principes définis (le template en prévoyait 5)
  I. Zéro backend opéré
  II. Vie privée et sécurité
  III. Les outils existants restent maîtres
  IV. Mobile d'abord et hors ligne
  V. Simplicité
  VI. Tests des intégrations
- Sections ajoutées : « Contraintes techniques », « Workflow de développement », « Gouvernance »
- Sections supprimées : aucune
- Templates : non modifiés (ils lisent la constitution à l'exécution)
- TODO différés : aucun
-->

# Constitution de BALAB

BALAB est une web app installable (PWA) qui aide Florent et Julie à gérer le quotidien de la
famille (Florent, Julie, Paul, Elise) sur un iPhone et un Android.

## Core Principles

### I. Zéro backend opéré

- BALAB MUST être un site statique, hébergé sur GitHub Pages depuis ce repo public.
- Google Agenda et Todoist MUST être les sources de vérité et la seule couche de synchronisation
  entre les téléphones.
- Une base de données, un serveur applicatif ou un service payant MUST NOT être introduit.
- Un micro-relais **sans état** (par exemple un Cloudflare Worker gratuit qui ne fait que
  transmettre des appels) n'est admis qu'en plan B, si un test technique prouve qu'un appel direct
  depuis le navigateur est impossible. Il MUST être documenté dans le plan de la fonctionnalité
  concernée.

Raison : aucune infrastructure à maintenir, aucun coût, aucune panne de serveur.

### II. Vie privée et sécurité

- Le repo étant public, il MUST NOT contenir de secret, de jeton, de donnée personnelle ni de donnée
  réelle de la famille, y compris dans les tests, les captures d'écran et les exemples.
- Les jetons d'accès (Google, Todoist) MUST rester uniquement sur l'appareil.
- Les données de la famille MUST être envoyées uniquement à Google et à Todoist. Aucun service
  d'analytics, de suivi ou de rapport d'erreurs tiers.
- Les autorisations OAuth MUST être limitées au strict nécessaire de chaque fonctionnalité, et chaque
  autorisation ajoutée MUST être justifiée dans le plan.
- Les données sensibles sur les enfants (santé, allergies, vaccins, contacts) MUST être chiffrées
  avant d'être stockées hors de l'appareil.

Raison : il s'agit de données familiales, dont celles de deux jeunes enfants, et le code est public.

### III. Les outils existants restent maîtres

- Toute donnée créée par BALAB MUST rester lisible et modifiable depuis les apps natives Google Agenda
  et Todoist.
- Si BALAB disparaît, aucune information ne doit être perdue : chaque donnée MUST exister dans Google ou Todoist. Seul un cache local, reconstructible,
  peut exister uniquement dans BALAB.
- Les métadonnées propres à BALAB (enfants concernés, logistique) MUST être stockées dans les champs
  prévus par ces services (par exemple les `extendedProperties` de Google Agenda), sans dégrader
  l'affichage dans les apps natives.
- WhatsApp MUST être utilisé uniquement en partage (feuille de partage ou liens `wa.me`), sans
  lecture ni envoi automatique.

Raison : la famille utilise déjà ces outils au quotidien ; BALAB doit les compléter sans créer de
dépendance.

### IV. Mobile d'abord et hors ligne

- Chaque écran MUST fonctionner sur iPhone (Safari, PWA installée) et sur Android (Chrome, PWA
  installée). Ce sont les deux cibles de référence.
- Les données déjà chargées MUST rester consultables hors ligne grâce au cache local.
- Les actions courantes (cocher une course, créer un événement, prendre en charge un trajet)
  SHOULD se faire en 1 ou 2 taps.
- L'interface MUST être utilisable à une main, accessible (contrastes, tailles des zones tactiles,
  lecteurs d'écran) et proposer un mode clair et un mode sombre.
- Toute l'interface et toute la documentation MUST être en français.

Raison : l'app est utilisée en mouvement, souvent avec un enfant dans les bras.

### V. Simplicité

- Une fonctionnalité MUST NOT être ajoutée sans usage réel identifié par Florent ou Julie.
- Le budget et les dépenses sont hors périmètre.
- Chaque nouvelle dépendance MUST être justifiée dans le plan. On privilégie les API du navigateur
  et les bibliothèques déjà présentes.
- La solution la plus simple qui répond au besoin MUST être retenue ; toute complexité supplémentaire
  MUST être justifiée dans la section « Complexity Tracking » du plan.

Raison : deux utilisateurs, un développement sur le temps libre, un code qui doit rester
compréhensible.

### VI. Tests des intégrations

- La logique métier (fusion et dédoublonnage des agendas, détection des conflits, logistique) MUST
  être couverte par des tests unitaires (Vitest).
- Les parcours critiques de chaque fonctionnalité MUST être couverts par des tests de bout en bout
  dans un navigateur mobile simulé (Playwright, profils iPhone et Android).
- En test, les API Google et Todoist MUST être simulées. Les tests MUST NOT appeler les vrais comptes
  de la famille.
- Les formats de données échangés avec Google et Todoist MUST être décrits dans les contrats de la
  fonctionnalité (`contracts/`).

Raison : les intégrations sont le cœur de l'app et le point de casse le plus probable.

## Contraintes techniques

- Stack : React, TypeScript (mode strict), Vite, `vite-plugin-pwa`.
- Données distantes : TanStack Query, avec cache persistant dans IndexedDB.
- Authentification Google : Google Identity Services dans le navigateur, sans secret serveur.
  Projet Google Cloud en mode « Test » avec les deux adresses de Florent et Julie.
- Authentification Todoist : jeton API personnel saisi une fois dans l'app.
- Déploiement : GitHub Actions vers GitHub Pages depuis la branche principale.

## Workflow de développement

- Chaque fonctionnalité suit Spec Kit : `specify` → `clarify` → `plan` → `tasks` → `analyze` →
  `implement`, sur une branche dédiée.
- Une spec MUST être validée par Florent avant de passer à l'implémentation.
- Le plan de chaque fonctionnalité MUST contenir une vérification explicite de conformité aux six
  principes (« Constitution Check »).
- Une incertitude technique majeure (connexion, API, compatibilité iPhone) MUST être levée par un
  test technique court avant d'écrire la spec détaillée concernée.
- Avant fusion : tests au vert, aucune donnée personnelle dans le diff, revue des autorisations
  OAuth demandées.

## Governance

- Cette constitution prévaut sur toute autre pratique du projet.
- Toute modification MUST être validée par Florent, puis enregistrée avec un numéro de version :
  - MAJOR : principe supprimé ou redéfini de façon incompatible ;
  - MINOR : principe ou section ajouté, ou règle étendue de façon significative ;
  - PATCH : clarification ou reformulation sans changement de sens.
- Chaque plan et chaque revue MUST vérifier la conformité à la constitution. Un écart MUST être
  justifié par écrit, ou corrigé.
- Le contexte de travail au quotidien est dans `CLAUDE.md` et `docs/`.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
