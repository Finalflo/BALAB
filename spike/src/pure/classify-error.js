// Classe une erreur d'appel à Google ou Todoist (data-model.md, Ouverture.erreurs ; FR-013).
// Le message est en français et ne reprend jamais le texte brut de l'erreur
// (qui pourrait contenir un jeton ou une adresse).

const NOMS = { google: 'Google', todoist: 'Todoist' };

const MESSAGES = {
  'jeton-invalide': (s) => `${s} a refusé l'accès : connexion expirée ou jeton invalide.`,
  'acces-refuse': (s) => `${s} : autorisation refusée ou insuffisante.`,
  reseau: () => 'Réseau indisponible : le téléphone semble hors ligne.',
  'bloque-navigateur': (s) => `Le navigateur a bloqué l'appel à ${s} (appel direct impossible ?).`,
  autre: (s, status) => `Erreur inattendue de ${s}${status ? ` (code ${status})` : ''}.`,
};

export function classifyError({ service = 'autre', status, error, online = true, categorie } = {}) {
  let cat = categorie;
  if (!cat) {
    if (status === 401) cat = 'jeton-invalide';
    else if (status === 403) cat = 'acces-refuse';
    else if (!status && error instanceof TypeError) cat = online ? 'bloque-navigateur' : 'reseau';
    else if (!status && online === false) cat = 'reseau';
    else cat = 'autre';
  }
  const nom = NOMS[service] ?? 'service';
  return { service, categorie: cat, message: MESSAGES[cat](nom, status) };
}
