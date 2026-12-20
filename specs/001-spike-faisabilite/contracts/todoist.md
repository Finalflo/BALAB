# Contrat — Todoist (API v1)

Base : `https://api.todoist.com/api/v1`. En-tête : `Authorization: Bearer <jeton personnel>`.
CORS vérifié le 2026-12-20 (voir [research.md](../research.md), R1). L'API `rest/v2` est retirée (`410`).

| Action | Requête | Champs utilisés |
|---|---|---|
| Lister les projets | `GET /projects` (pagination : `cursor` → `next_cursor`) | `results[].{ id, name, is_shared }` |
| Créer le projet de test | `POST /projects` `{ "name": "BALAB test" }` (si absent) | `id` |
| Créer une tâche | `POST /tasks` `{ "content": "[TEST BALAB] …", "project_id": "<id>" }` | `id` |
| Cocher | `POST /tasks/{id}/close` | `204` attendu |
| Lister les tâches de test | `GET /tasks?project_id=<id>` | `results[].{ id, content, checked }` |

**Règle** : aucune requête d'écriture (`POST`, `DELETE`) ne vise un projet autre que « BALAB test »
(FR-012). La page vérifie l'`id` du projet avant chaque écriture.

Erreurs attendues : `401` (jeton invalide → message, jeton non affiché), `403`, `429` (limite de
requêtes → nouvel essai après le délai indiqué), échec réseau / blocage navigateur (`TypeError` sur
`fetch` → catégorie `bloque-navigateur` ou `reseau` selon `navigator.onLine`).

Les champs exacts de l'API v1 (`is_shared`, pagination) sont à confirmer lors de la première tâche
d'implémentation ; tout écart est noté dans le rapport.
