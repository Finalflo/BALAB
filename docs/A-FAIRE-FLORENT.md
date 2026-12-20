# À faire par Florent pour lancer le test technique

Tout le reste est prêt : la page de test est développée et testée en local (navigateur iPhone et
Android simulés). Il manque uniquement ce qui demande **vos comptes** et **vos téléphones**.
Comptez environ 30 minutes, sur ordinateur.

## 1. Activer la publication (2 min)

1. https://github.com/Finalflo/BALAB → **Settings** → **Pages**.
2. **Source** : « GitHub Actions ».
3. Onglet **Actions** → « Publier la page de test (spike) » → **Run workflow** (branche `main`).
4. Après 1 à 2 minutes, la page est en ligne sur **https://finalflo.github.io/BALAB/**.

## 2. Partager vos agendas (2 min chacun)

Sur ordinateur, dans Google Agenda : ⚙️ Paramètres → votre agenda (à gauche) → « Partager avec des
personnes » → ajouter l'adresse de l'autre parent → **« Voir tous les détails des événements »**.
Florent ET Julie le font chacun.

## 3. Créer le projet Google Cloud (15 min)

1. https://console.cloud.google.com → créer un projet **BALAB**.
2. « API et services » → « Bibliothèque » → **Google Calendar API** → Activer.
3. « Écran de consentement OAuth » (ou « Google Auth Platform ») :
   - type **Externe**, nom de l'app « BALAB », votre adresse en contact ;
   - **Accès aux données** : ajouter l'autorisation `.../auth/calendar.events` ;
   - **Audience** : laisser en **Test**, ajouter **vos deux adresses** comme utilisateurs test.
4. « Identifiants » → « Créer des identifiants » → **ID client OAuth** → type **Application Web** :
   - Origines JavaScript autorisées : `https://finalflo.github.io` et `http://localhost:5173`
   - URI de redirection autorisés : `https://finalflo.github.io/BALAB/` et `http://localhost:5173/`
     (barre oblique finale **obligatoire**)
5. Copiez l'**ID client** (il finit par `.apps.googleusercontent.com`). Il est public : c'est normal
   de le mettre dans le repo.
6. Envoyez-le-moi (ou collez-le vous-même dans [spike/config.js](../spike/config.js), ligne
   `GOOGLE_CLIENT_ID = '…'`, puis commit sur `main`). **Ne copiez jamais le « code secret du
   client »** : on n'en a pas besoin.

## 4. Installer sur vos téléphones (2 min chacun)

- **iPhone** : Safari → https://finalflo.github.io/BALAB/ → bouton Partager → « Sur l'écran
  d'accueil ». Ouvrez ensuite **toujours depuis l'icône**.
- **Android** : Chrome → même adresse → menu ⋮ → « Installer l'application ».

Dans la page : choisissez qui vous êtes, saisissez vos deux adresses, méthode **A**, Enregistrer,
puis « Se connecter à Google ».

## 5. Pendant 7 jours

- Ouvrez la page plusieurs fois par jour, comme vous ouvririez BALAB.
- Quand la page demande « Google vous a-t-il demandé votre mot de passe ? », répondez honnêtement.
- **Jour 4** : passez la méthode sur **B** dans la configuration, Enregistrer.
- Une fois dans la semaine : créez un événement de test, vérifiez-le sur l'autre téléphone et dans
  Google Agenda ; saisissez votre jeton Todoist, listez les projets, créez et cochez une tâche.
- **Jour 7** : « Partager le journal » sur chaque téléphone et envoyez-moi les deux textes (ils ne
  contiennent ni adresse ni titre d'événement). Puis « Supprimer les éléments de test », et supprimez
  le projet « BALAB test » dans Todoist.

Je rédige ensuite le rapport et la recommandation go / no-go.
