# Méthode de travail — Spec Kit

Une fois les fonctionnalités et l'architecture validées :

| Étape | Commande | Résultat |
|---|---|---|
| 1 | `/speckit-constitution` | Principes du projet (pas de backend, vie privée, offline, simplicité) → `.specify/memory/constitution.md` |
| 2 | `/speckit-specify` | Une spec par fonctionnalité (F1, F2…) → `specs/NNN-nom/spec.md` |
| 3 | `/speckit-clarify` | Questions pour lever les ambiguïtés |
| 4 | `/speckit-plan` | Plan technique (PWA, API Google/Todoist, modèle de données) |
| 5 | `/speckit-checklist` | Contrôle qualité des exigences |
| 6 | `/speckit-tasks` | Découpage en tâches |
| 7 | `/speckit-analyze` | Cohérence spec / plan / tâches |
| 8 | `/speckit-implement` | Développement |

Découpage proposé des specs MVP :
1. `001-spike-faisabilite` — vérifier la connexion Google sur iPhone en PWA et les appels Todoist depuis le navigateur ([spec](../specs/001-spike-faisabilite/spec.md))
2. `002-socle` — PWA installable, connexion Google + jeton Todoist, cache hors ligne, déploiement
3. `003-aujourdhui` — F1 vue fusionnée
4. `004-agenda-familial` — F2 création + membres + conflits
5. `005-logistique-enfants` — F3
6. `006-taches-courses` — F4 + F5
7. `007-partage-whatsapp` — F6

## Skills installés dans `.claude/skills/`
- **Spec Kit** : `speckit-*` (dont extension git : branches de feature, commits)
- **Anthropic** (github.com/anthropics/skills, Apache-2.0) : `frontend-design` (interfaces soignées), `webapp-testing` (tests Playwright), `skill-creator` — pour créer nos propres skills
  (ex. intégration Google Calendar / Todoist) quand on en aura besoin.
