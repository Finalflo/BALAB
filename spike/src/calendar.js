// Appels Google Calendar API v3 (contracts/google-calendar.md).

const BASE = 'https://www.googleapis.com/calendar/v3';
const JOUR = 86_400_000;

const erreurHttp = (status, code) => Object.assign(new Error(code || `HTTP ${status}`), { service: 'google', status, code });

// obtenirJeton({ renouveler }) : renvoie un jeton ou null. Sur 401 : un seul nouvel essai.
async function appel(obtenirJeton, chemin, { method = 'GET', corps } = {}) {
  for (let essai = 0; essai < 2; essai++) {
    const jeton = await obtenirJeton({ renouveler: essai > 0 });
    if (!jeton) throw erreurHttp(401);
    const r = await fetch(BASE + chemin, {
      method,
      headers: { Authorization: `Bearer ${jeton}`, ...(corps ? { 'Content-Type': 'application/json' } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (r.status === 401 && essai === 0) continue;
    if (!r.ok) throw erreurHttp(r.status);
    return r.status === 204 ? null : r.json();
  }
  throw erreurHttp(401);
}

export async function listerSeptJours(obtenirJeton, agendaId = 'primary', maintenant = new Date()) {
  const p = new URLSearchParams({
    timeMin: maintenant.toISOString(),
    timeMax: new Date(maintenant.getTime() + 7 * JOUR).toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
  });
  try {
    const r = await appel(obtenirJeton, `/calendars/${encodeURIComponent(agendaId)}/events?${p}`);
    return r.items ?? [];
  } catch (e) {
    if (agendaId !== 'primary' && e.status === 404) throw erreurHttp(404, 'agenda-non-partage');
    throw e;
  }
}

export function creerEvenementTest(obtenirJeton, corps) {
  return appel(obtenirJeton, '/calendars/primary/events?sendUpdates=all', { method: 'POST', corps });
}

// Supprime les événements de test créés par le parent connecté. Renvoie le nombre supprimé.
export async function nettoyerEvenementsTest(obtenirJeton, maintenant = new Date()) {
  const p = new URLSearchParams({
    sharedExtendedProperty: 'balab_test=1',
    timeMin: new Date(maintenant.getTime() - 30 * JOUR).toISOString(),
    maxResults: '250',
  });
  const r = await appel(obtenirJeton, `/calendars/primary/events?${p}`);
  const miens = (r.items ?? []).filter((e) => e.status !== 'cancelled' && (e.organizer?.self || e.creator?.self));
  for (const e of miens) {
    await appel(obtenirJeton, `/calendars/primary/events/${encodeURIComponent(e.id)}?sendUpdates=all`, { method: 'DELETE' });
  }
  return miens.length;
}
