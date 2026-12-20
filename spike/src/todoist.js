// Appels Todoist API v1 (contracts/todoist.md). Seul le projet « BALAB test » est modifiable (FR-012).

const BASE = 'https://api.todoist.com/api/v1';
export const NOM_PROJET_TEST = 'BALAB test';
export const PREFIXE = '[TEST BALAB] ';

const erreurHttp = (status) => Object.assign(new Error(`HTTP ${status}`), { service: 'todoist', status });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const CLE_PROJET = 'balab.spike.todoistProjetTest';
let idProjetTest = null;

async function appel(jeton, chemin, { method = 'GET', corps } = {}) {
  for (let essai = 0; essai < 2; essai++) {
    const r = await fetch(BASE + chemin, {
      method,
      headers: { Authorization: `Bearer ${jeton}`, ...(corps ? { 'Content-Type': 'application/json' } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (r.status === 429 && essai === 0) {
      const s = Math.min(Number(r.headers.get('Retry-After')) || 2, 10);
      await attendre(s * 1000);
      continue;
    }
    if (!r.ok) throw erreurHttp(r.status);
    if (r.status === 204) return null;
    const texte = await r.text();
    return texte ? JSON.parse(texte) : null;
  }
  throw erreurHttp(429);
}

// Listes paginées : { results, next_cursor } (tolère aussi une liste brute).
async function listerTout(jeton, chemin) {
  const tout = [];
  let cursor = null;
  do {
    const sep = chemin.includes('?') ? '&' : '?';
    const r = await appel(jeton, cursor ? `${chemin}${sep}cursor=${encodeURIComponent(cursor)}` : chemin);
    if (Array.isArray(r)) return r;
    tout.push(...(r?.results ?? []));
    cursor = r?.next_cursor ?? null;
  } while (cursor);
  return tout;
}

export async function listerProjets(jeton) {
  const projets = await listerTout(jeton, '/projects');
  return projets.map((p) => ({ id: p.id, nom: p.name, partage: Boolean(p.is_shared ?? p.shared) }));
}

// Renvoie l'id du projet de test créé par cette page, après avoir vérifié qu'il existe toujours
// et porte bien le nom attendu. Sinon, en crée un nouveau (jamais de réutilisation par nom).
export async function trouverOuCreerProjetTest(jeton) {
  if (idProjetTest) return idProjetTest;
  const memo = localStorage.getItem(CLE_PROJET);
  if (memo) {
    const p = (await listerProjets(jeton)).find((x) => x.id === memo);
    if (p && p.nom === NOM_PROJET_TEST && !p.partage) {
      idProjetTest = memo;
      return idProjetTest;
    }
  }
  const cree = await appel(jeton, '/projects', { method: 'POST', corps: { name: NOM_PROJET_TEST } });
  localStorage.setItem(CLE_PROJET, cree.id);
  idProjetTest = cree.id;
  return idProjetTest;
}

function garde(projectId) {
  const attendu = localStorage.getItem(CLE_PROJET);
  if (!idProjetTest || !attendu || projectId !== idProjetTest || projectId !== attendu) {
    throw new Error('Écriture refusée hors du projet « BALAB test » créé par cette page');
  }
}

export async function creerTacheTest(jeton, texte) {
  const projectId = await trouverOuCreerProjetTest(jeton);
  garde(projectId);
  const t = String(texte).startsWith(PREFIXE) ? texte : PREFIXE + texte;
  return appel(jeton, '/tasks', { method: 'POST', corps: { content: t, project_id: projectId } });
}

export async function listerTachesTest(jeton) {
  const projectId = await trouverOuCreerProjetTest(jeton);
  const taches = await listerTout(jeton, `/tasks?project_id=${encodeURIComponent(projectId)}`);
  return taches.map((t) => ({ id: t.id, titre: t.content, cochee: Boolean(t.checked ?? t.is_completed), projectId: t.project_id }));
}

export async function cocherTache(jeton, tache) {
  garde(tache.projectId);
  await appel(jeton, `/tasks/${encodeURIComponent(tache.id)}/close`, { method: 'POST' });
}

export function oublierProjetTest() {
  idProjetTest = null;
}
