# BALAB — Assistant du quotidien familial

Web app installable (PWA) pour iPhone et Android pour aider Florent et Julie à gérer le quotidien de la famille
(Florent, Julie, Paul, Elise). Langue du produit et de la doc : **français**.

## Statut
Cadrage validé le 2026-12-20. En cours : test technique `001-spike-faisabilite` (page jetable dans
`spike/`, à supprimer après la décision go / no-go). L'app finale commencera avec `002-socle`. Voir :
- [docs/01-fonctionnalites.md](docs/01-fonctionnalites.md) — proposition fonctionnelle
- [docs/02-architecture.md](docs/02-architecture.md) — proposition d'architecture
- [docs/03-workflow-spec-kit.md](docs/03-workflow-spec-kit.md) — méthode de travail

## Contraintes structurantes
- Pas de backend à opérer ; Google Agenda et Todoist sont les sources de vérité et la couche de synchro.
- Pas de compte Apple Developer : PWA (React + TypeScript + Vite), hébergement statique gratuit.
- WhatsApp : partage uniquement (pas d'API).
- Hors périmètre : budget.
- Secrets (jetons OAuth, jeton Todoist) uniquement dans le navigateur du téléphone (IndexedDB) ; jamais commités, jamais envoyés ailleurs qu'à Google ou Todoist.

## Méthode
Spec-Driven Development avec GitHub Spec Kit (`.specify/`, skills `/speckit-*`).
Ordre : constitution → specify → clarify → plan → checklist → tasks → analyze → implement.
Skills utiles au développement : `frontend-design`, `webapp-testing`, `skill-creator`.
