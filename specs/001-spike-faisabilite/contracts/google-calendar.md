# Contrat — Google (connexion et Agenda)

Base : `https://www.googleapis.com/calendar/v3`. En-tête : `Authorization: Bearer <jeton d'accès>`.
Autorisation demandée : `https://www.googleapis.com/auth/calendar.events` uniquement.

## Connexion

### Variante A — fenêtre (Google Identity Services)
- Script : `https://accounts.google.com/gsi/client`
- `google.accounts.oauth2.initTokenClient({ client_id, scope, login_hint, callback, error_callback })`
- Première connexion : `requestAccessToken({ prompt: 'consent' })` (déclenchée par un tap).
- Renouvellement : `requestAccessToken({ prompt: '' })`.
- Réponse : `{ access_token, expires_in, scope }` ; `scope` vérifié (autorisation refusée → FR-013).

### Variante B — redirection (OAuth 2.0 implicit)
- `GET https://accounts.google.com/o/oauth2/v2/auth` avec `client_id`, `redirect_uri` (= adresse de la
  page), `response_type=token`, `scope`, `login_hint`, `state` (aléatoire, vérifié au retour),
  `include_granted_scopes=true`, `prompt` = `consent` (premier lancement) ou `none` (renouvellement).
- Retour : `#access_token=…&expires_in=…&state=…`, ou `#error=interaction_required|login_required|…`.
- Le fragment est effacé de l'adresse immédiatement après lecture.

## Lire les événements des 7 prochains jours

`GET /calendars/{agendaId}/events`
- `agendaId` = `primary` (moi) ou l'adresse de l'autre parent (encodée).
- Paramètres : `timeMin`, `timeMax` (maintenant → +7 jours, ISO), `singleEvents=true`,
  `orderBy=startTime`, `maxResults=250`.
- Champs utilisés : `items[].{ id, iCalUID, summary, start, end, originalStartTime, extendedProperties.shared }`.
- Erreurs attendues : `401` (jeton expiré → renouvellement), `403` (autorisation refusée), `404`
  (agenda de l'autre parent non partagé → message de la spec, cas limite).

## Créer un événement de test

`POST /calendars/primary/events?sendUpdates=all`

```json
{
  "summary": "[TEST BALAB] Danse",
  "description": "Pour : Elise — Dépose : Florent — Récupère : Julie",
  "start": { "dateTime": "<ISO>" },
  "end":   { "dateTime": "<ISO>" },
  "attendees": [{ "email": "<adresse de l'autre parent>" }],
  "extendedProperties": { "shared": {
    "balab_test": "1", "balab_enfant": "elise",
    "balab_depose": "florent", "balab_recupere": "julie"
  } }
}
```

## Nettoyer

1. `GET /calendars/primary/events?sharedExtendedProperty=balab_test%3D1&timeMin=<il y a 30 jours>`
2. Pour chaque résultat : `DELETE /calendars/primary/events/{id}?sendUpdates=all`

Seuls les événements créés par le parent connecté sont supprimés ; chaque parent lance le
nettoyage depuis son téléphone.
