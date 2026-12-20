# BALAB — Fonctionnalités

> Statut : **VALIDÉ le 2026-12-20**. Les détails seront affinés dans chaque spec.
> Utilisateurs actifs : Florent et Julie. Membres concernés (sans compte) : Paul et Elise.

## Contexte famille (réponses du 2026-12-20)

| Membre | Rôle | Repère |
|---|---|---|
| Florent | Parent, utilisateur | Compte Google perso, Todoist Pro |
| Julie | Parent, utilisatrice | Compte Google perso, Todoist Pro |
| Paul | Enfant, né le 21/01/2020 (bientôt 7 ans, élémentaire) | Pas de compte |
| Elise | Enfant, née le 02/12/2022 (4 ans, maternelle) | Pas de compte |

- Agendas : chacun a son agenda Google perso, et vous vous invitez l'un l'autre. **Pas d'agenda partagé.**
- Todoist : **Pro**, ce qui donne les projets partagés, les rappels, les libellés et les filtres.
- Aucune douleur prioritaire : l'objectif est de faciliter la gestion au quotidien, donc le MVP commence par le plus utile chaque jour.
- **Hors périmètre : budget**, pas de compte Apple payant.

## Principe directeur

BALAB n'est **pas** un outil de plus : c'est un **tableau de bord familial** posé sur les outils que vous utilisez déjà.

| Besoin | Source de vérité | Rôle de BALAB |
|---|---|---|
| Rendez-vous, invitations | Google Agenda (vos 2 agendas perso) | Vue fusionnée, création rapide, « qui fait quoi » |
| Tâches, courses | Todoist (projets partagés) | Vue famille, ajout rapide, assignation |
| Communication | WhatsApp | Partage en 1 tap |

Si BALAB disparaît demain, rien n'est perdu : tout reste dans Google Agenda et Todoist.

---

## MVP (v1) — le quotidien

### F1. « Aujourd'hui » / « Cette semaine » (écran d'accueil)
- Les deux agendas Google et les tâches Todoist du jour sur une seule timeline, sans doublon pour les événements où vous êtes tous les deux invités.
- Code couleur par personne : Florent, Julie, Paul, Elise, et « Famille ».
- Indicateurs : qui récupère Paul et Elise aujourd'hui, trous non couverts, conflits.

### F2. Agenda familial
- Création rapide : *quoi, quand, pour qui* (choix des membres en un tap).
- Si l'autre parent est concerné, l'invitation Google lui est envoyée automatiquement (comme aujourd'hui, mais plus vite).
- Paul et Elise sont « tagués » sur l'événement, ce qui permet de filtrer « tout ce qui concerne Elise ».
- Alerte de conflit : vous êtes tous les deux pris alors qu'un enfant doit être accompagné.

### F3. Logistique enfants (qui dépose / qui récupère)
- Très utile à leur âge : Paul et Elise ne se déplacent jamais seuls.
- Semaine type : école/maternelle, périscolaire, activités. Pour chaque créneau, un responsable aller et un responsable retour.
- Exceptions : grève, sortie scolaire, anniversaire, enfant malade.
- Une case vide déclenche une alerte. Bouton « Je m'en occupe » ou « Tu peux t'en occuper ? », qui ouvre un message WhatsApp pré-rempli.

### F4. Tâches familiales (Todoist)
- Projet Todoist partagé « Famille » ; BALAB affiche les tâches par personne et par échéance.
- Ajout rapide en langage naturel, avec la syntaxe Todoist (« Appeler le pédiatre demain 9h »).
- Vos tâches personnelles restent dans Todoist et ne s'affichent pas par défaut.

### F5. Liste de courses partagée
- Stockée dans un projet Todoist partagé « Courses », avec une section par rayon. Elle reste utilisable depuis l'app Todoist.
- Mode « en magasin » : gros boutons, cocher en 1 tap, tri par rayon.

### F6. Partage WhatsApp
- Partager un événement, une tâche, la liste de courses ou le récap de la semaine via la feuille de partage du téléphone.
- WhatsApp n'a pas d'API pour les comptes perso : partage uniquement, aucune lecture ni envoi automatique.

---

## v2 — l'organisation

- **F7. Menu de la semaine** : repas du midi et du soir, ingrédients ajoutés en 1 tap aux courses, recettes favorites.
- **F8. Rituel du dimanche** : écran guidé (semaine à venir, trous de logistique, tâches en retard, menu) qui produit un récap à envoyer sur WhatsApp.
- **F9. Fiches enfants** : école et classe, enseignants, horaires, contacts (pédiatre, nounou, parents des copains), tailles de vêtements et de chaussures, allergies, vaccins. Données chiffrées.
- **F10. Échéances administratives et maison** : passeports, assurance, impôts, entretien, inscriptions (cantine, centre de loisirs, activités de la rentrée). Ce sont des tâches Todoist récurrentes avec rappel anticipé.
- **F11. Anniversaires et cadeaux** : anniversaires de la famille et des copains, idées de cadeaux. Pour mémoire, Paul a 7 ans le 21 janvier.

## v3 — confort (optionnel)

- **F12. Ajout intelligent** : coller un message WhatsApp ou un mail (« anniversaire de Léo samedi 15h ») pour obtenir une proposition d'événement et de logistique. Nécessite un LLM.
- **F13. Routines enfants** : tableau visuel (matin, soir, petites missions) que Paul peut utiliser, et Elise avec des pictogrammes.

## Hors périmètre
- Budget et dépenses.
- Comptes pour Paul et Elise.
- Remplacer Google Agenda, Todoist ou WhatsApp.
- Messagerie interne.
- Widgets sur l'écran d'accueil (impossibles en web app, voir architecture).
