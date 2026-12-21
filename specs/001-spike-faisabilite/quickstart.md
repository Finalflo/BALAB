# Quickstart — 001 Test technique de faisabilité

Guide de validation, à suivre par Florent (et Julie à partir de l'étape 4).

## 1. Prérequis (une seule fois, ≈ 20 min)

1. **Partage des agendas** : dans Google Agenda (sur ordinateur), Paramètres → votre agenda →
   « Partager avec des personnes » → ajouter l'autre parent avec « Voir tous les détails des
   événements ». Chacun le fait de son côté.
2. **Repo public sur GitHub** (`Finalflo/BALAB`) : Settings → Pages → Source : « GitHub Actions ».
   La page est publiée depuis `main` à l'adresse **`https://finalflo.github.io/BALAB/`** (barre
   oblique finale comprise, partout).
3. **Projet Google Cloud** (console.cloud.google.com) :
   - créer un projet « BALAB » ;
   - activer « Google Calendar API » ;
   - écran de consentement OAuth : type « Externe », statut « Test », ajouter vos deux adresses comme
     utilisateurs test, autorisation `calendar.events` ;
   - identifiants → « ID client OAuth » de type « Application Web » ;
     origines JavaScript autorisées : `https://finalflo.github.io` et `http://localhost:5173` ;
     URI de redirection autorisées : `https://finalflo.github.io/BALAB/` et `http://localhost:5173/` ;
   - copier l'ID client dans `spike/config.js` (il est public, voir research R9).
4. **Jeton Todoist** : Todoist → Paramètres → Intégrations → Développeur → copier le jeton API.
   Ne jamais le coller ailleurs que dans la page de test.

## 2. Validation locale (développeur)

```bash
node --test 'spike/tests/*.test.js'   # fonctions pures : fusion, statistiques, propriétés BALAB
python3 -m http.server 5173 -d spike   # ouvrir http://localhost:5173 (ajouter cette origine au client OAuth)
```

Attendu : tests au vert ; la page se charge, affiche le formulaire de configuration.

Tests de bout en bout facultatifs (API simulées) : voir [spike/README.md](../../spike/README.md).
Pour tester en local avec votre vrai identifiant Google sans le commiter, créez
`spike/config.local.js` contenant `export const GOOGLE_CLIENT_ID = '…';` (ignoré par git, lu
seulement sur `localhost`).

## 3. Installation sur les téléphones

- **iPhone** : ouvrir l'adresse dans Safari → Partager → « Sur l'écran d'accueil ».
- **Android** : ouvrir dans Chrome → menu → « Installer l'application ».
- Ouvrir depuis l'icône. La page doit afficher « mode : écran d'accueil ».

## 4. Scénarios à dérouler

| # | Scénario (spec) | Résultat attendu |
|---|---|---|
| 1 | US1 : configurer, se connecter, voir les 7 prochains jours | Mes événements + ceux de l'autre parent, sans doublon (comparer avec l'app Google Agenda) |
| 2 | US3 : Florent crée « [TEST BALAB] Danse » pour Elise, dépose Florent, récupère Julie | Visible dans l'app Google Agenda de Florent ; Julie reçoit l'invitation |
| 3 | US3 : Julie rafraîchit la page sur son téléphone | L'événement affiche Elise et la logistique en moins d'une minute |
| 4 | US4 : saisir le jeton Todoist, lister, créer et cocher une tâche | Projets listés (partagés identifiés) ; tâche visible puis cochée dans l'app Todoist en moins de 30 s |
| 5 | US2 : utiliser la page plusieurs fois par jour pendant 7 jours, variante A les jours 1 à 3, variante B les jours 4 à 7 (au moins 3 jours chacune) | Journal rempli ; répondre honnêtement à « mot de passe demandé ? » |
| 6 | US2 : exporter le journal (bouton « Partager le journal ») | Texte sans adresse e-mail ni titre d'événement |
| 7 | Nettoyage : « Supprimer les éléments de test » sur chaque téléphone ; supprimer le projet « BALAB test » dans Todoist | Plus aucun « [TEST BALAB] » |

## 5. Rapport

Envoyer les deux exports de journal ; le rapport `rapport.md` est rédigé à partir d'eux et des
observations (critères SC-001 à SC-007, recommandation go / go avec plan B / no-go).

## 6. Fin du test

Révoquer l'accès de la page de test (compte Google → Sécurité → Applications tierces) si l'architecture
change ; sinon conserver le projet Google Cloud pour l'app finale. Le dossier `spike/` est supprimé
après la décision.
