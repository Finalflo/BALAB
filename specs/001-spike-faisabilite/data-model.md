# Data Model — 001 Test technique de faisabilité

Tout est stocké **sur le téléphone** (`localStorage`), sauf les événements et tâches de test, qui
vivent dans Google Agenda et Todoist. Aucune donnée n'est commitée.

## Configuration (`balab.spike.config`)

| Champ | Type | Règles |
|---|---|---|
| `parent` | `"florent" \| "julie"` | Choisi au premier lancement |
| `monAdresse` | e-mail | Sert de `login_hint` et d'identifiant de mon agenda |
| `adresseAutreParent` | e-mail | Agenda de l'autre parent et invitation |
| `varianteConnexion` | `"A-fenetre" \| "B-redirection"` | Modifiable ; changement consigné dans le journal |
| `jetonTodoist` | chaîne | Jamais affiché en clair (4 derniers caractères seulement) ; bouton « Effacer » |

Le jeton d'accès Google (≈ 1 h) est gardé **en mémoire** uniquement, avec son heure d'expiration.

## Cache d'affichage (`balab.spike.cache`)

`{ horodatage, evenements: [Événement affiché sans champ source] }` — dernière liste affichée, relue
hors ligne ; reste sur le téléphone, effacée par « Supprimer les éléments de test ».

## Ouverture (`balab.spike.journal`, liste)

| Champ | Type | Règles |
|---|---|---|
| `horodatage` | date ISO | Au chargement de la page |
| `appareil` | `"iphone" \| "android" \| "autre"` | Déduit du navigateur |
| `mode` | `"ecran-accueil" \| "navigateur"` | Mode d'affichage plein écran ou non |
| `variante` | voir configuration | |
| `resultat` | `"silencieux" \| "reconnexion" \| "echec" \| "hors-ligne"` | |
| `tapsReconnexion` | entier ≥ 0 | Compté entre l'affichage de « Se reconnecter » et l'obtention du jeton |
| `motDePasseDemande` | booléen | Déclaré par le parent (question oui/non après une reconnexion) |
| `dureeMs` | entier | Du chargement à l'obtention du jeton |
| `erreurs` | liste de `{ service, categorie, message }` | `categorie` : `acces-refuse`, `bloque-navigateur`, `reseau`, `jeton-invalide`, `autre` |

Transitions de `resultat` à chaque ouverture :

```
chargement ─┬─ hors ligne ──────────────────────────────► hors-ligne
            ├─ jeton obtenu sans action ────────────────► silencieux
            └─ action requise ─┬─ jeton obtenu ─────────► reconnexion
                               └─ abandon / erreur ─────► echec
```

Premier lancement (journal vide) : l'ouverture est consignée `reconnexion` avec l'indicateur
`premiere: true`, exclue des statistiques SC-002. Un journal vide alors que la configuration existait
est consigné `effacementDetecte: true`.

## Statistiques (calculées, non stockées)

Par appareil et par variante, sur les ouvertures en mode `ecran-accueil` hors `premiere` :
`nbOuvertures`, `tauxSilencieux` (%), `nbReconnexions`, `reconnexionsParJour`, `tapsMax`,
`motDePasseDemandes`, `dureeMoyenneEntreReconnexions`.
Seuils SC-002, évalués **par variante** et seulement si la variante couvre au moins 3 jours distincts : `tauxSilencieux ≥ 90 %` **et** `reconnexionsParJour ≤ 1` **et** `tapsMax ≤ 2` **et**
`motDePasseDemandes = 0` (hors première connexion).

## Événement de test (Google Agenda)

| Champ BALAB | Stockage Google | Règles |
|---|---|---|
| titre | `summary` | Préfixé `[TEST BALAB] ` |
| début, fin | `start`, `end` | Par défaut : demain, 1 h |
| enfant | `extendedProperties.shared.balab_enfant` | `paul` ou `elise` |
| dépose | `extendedProperties.shared.balab_depose` | `florent` ou `julie` |
| récupère | `extendedProperties.shared.balab_recupere` | `florent` ou `julie` |
| marqueur | `extendedProperties.shared.balab_test` | Toujours `"1"` ; sert au nettoyage |
| invité | `attendees[0].email` | Adresse de l'autre parent |

La description de l'événement reprend ces informations en clair (« Pour : Elise — Dépose : Florent —
Récupère : Julie »), pour qu'elles restent lisibles dans l'app Google Agenda (principe III).

## Événement affiché (fusion)

`{ cle, titre, debut, fin, agendas: ["moi" | "autre"], enfant?, depose?, recupere? }`
- `cle` = `iCalUID` + `|` + début de l'occurrence.
- Deux événements de même clé sont fusionnés ; `agendas` contient alors les deux.

## Tâche de test (Todoist)

| Champ | Stockage Todoist | Règles |
|---|---|---|
| projet | projet « BALAB test » | Créé s'il n'existe pas ; seul projet modifiable |
| titre | `content` | Préfixé `[TEST BALAB] ` |
| état | ouverte / cochée | Cochée via l'action de clôture |

## Rapport de faisabilité

Fichier `specs/001-spike-faisabilite/rapport.md`, rédigé à la fin à partir des journaux exportés
(qui ne contiennent ni adresse e-mail ni titre d'événement réel : l'export les exclut).
