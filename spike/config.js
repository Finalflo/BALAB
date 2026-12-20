// Identifiant client OAuth Google (type « Application Web »).
// Il est PUBLIC par nature : il est visible par toute personne qui ouvre la page (research R9).
// Il n'existe aucun secret client dans ce projet. À remplir après la création du projet
// Google Cloud (quickstart §1). En local, on peut aussi le surcharger dans config.local.js.
export const GOOGLE_CLIENT_ID = '';

// Seule autorisation demandée (research R4).
export const SCOPE_GOOGLE = 'https://www.googleapis.com/auth/calendar.events';

// Adresse de retour unique, toujours terminée par « / », sans requête ni fragment.
// Production : https://finalflo.github.io/BALAB/ — local : http://localhost:5173/
export function adresseDeRetour(loc = globalThis.location) {
  let chemin = loc.pathname.replace(/index\.html$/, '');
  if (!chemin.endsWith('/')) chemin += '/';
  return loc.origin + chemin;
}
