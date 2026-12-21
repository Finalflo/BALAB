# spike/ — page de test jetable

Page du test technique [001](../specs/001-spike-faisabilite/spec.md). **Ce dossier sera supprimé**
après la décision go / no-go (tâche T035). Ne pas le réutiliser pour l'app finale.

- Guide de préparation et de test : [quickstart.md](../specs/001-spike-faisabilite/quickstart.md)
- Tests des fonctions pures : `node --test 'spike/tests/*.test.js'`
- En local : `python3 -m http.server 5173 -d spike` puis http://localhost:5173/
- En ligne : https://finalflo.github.io/BALAB/ (publié depuis `main`)

Aucune donnée réelle ni aucun secret ici : tout est saisi sur le téléphone et y reste.

**Limite connue** : sur `finalflo.github.io`, le stockage du navigateur est commun à tous les repos
GitHub Pages du compte. N'y publiez pas d'autre site pendant le test, et effacez le jeton Todoist
(bouton « Effacer le jeton ») à la fin. L'app finale devra avoir une origine dédiée (à trancher
dans `002-socle`).
L'identifiant client Google de `config.js` est public par nature.

## Tests de bout en bout (navigateur simulé, API simulées)

Profils iPhone (WebKit) et Android (Chromium), méthodes A et B, Google et Todoist **simulés** :
aucun vrai compte n'est appelé (constitution VI). Playwright est installé hors du repo :

```bash
mkdir -p /tmp/balab-e2e && (cd /tmp/balab-e2e && npm init -y && npm i playwright@1 && npx playwright install chromium webkit)
PLAYWRIGHT_DIR=/tmp/balab-e2e node spike/e2e/parcours.mjs spike 5175
PLAYWRIGHT_DIR=/tmp/balab-e2e node spike/e2e/reconnexion.mjs spike 5176
```

Ce que ces tests ne peuvent PAS prouver, et que seul le test sur vos téléphones mesurera : le
comportement réel de la session Google en mode écran d'accueil sur iPhone.
