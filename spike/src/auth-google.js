// Connexion Google sans serveur (contracts/google-calendar.md ; research R3).
// Variante A : fenêtre Google Identity Services. Variante B : redirection OAuth 2.0 implicite.
// Le jeton d'accès (≈ 1 h) reste en mémoire uniquement (data-model.md).

import { SCOPE_GOOGLE, adresseDeRetour } from '../config.js';

const CLE_STATE = 'balab.spike.oauthState';
let jeton = null;
let expireA = 0;
let reglages = { clientId: '', loginHint: '' };

export function configurerAuth({ clientId, loginHint }) {
  if (loginHint !== reglages.loginHint || clientId !== reglages.clientId) clientA = null;
  reglages = { clientId, loginHint };
}

export const jetonValide = () => (jeton && Date.now() < expireA - 60_000 ? jeton : null);

export function invalider() {
  jeton = null;
  expireA = 0;
}

function definir(accessToken, expiresIn) {
  jeton = accessToken;
  expireA = Date.now() + Number(expiresIn || 3600) * 1000;
}

const erreurAuth = (categorie, detail) => Object.assign(new Error(detail || categorie), { service: 'google', categorie, detail });

// ---------- Variante A : fenêtre (Google Identity Services) ----------

let clientA = null;
let attenteA = null;
let gisCharge = null;

function chargerGis() {
  if (globalThis.google?.accounts?.oauth2) return Promise.resolve();
  gisCharge ??= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      gisCharge = null;
      ko(erreurAuth('reseau', 'Script Google indisponible'));
    };
    document.head.append(s);
  });
  return gisCharge;
}

async function obtenirClientA() {
  await chargerGis();
  clientA ??= google.accounts.oauth2.initTokenClient({
    client_id: reglages.clientId,
    scope: SCOPE_GOOGLE,
    login_hint: reglages.loginHint,
    callback: (r) => {
      // Un jeton valide est toujours conservé, même arrivé après le délai d'attente.
      const valide = !r.error && google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE_GOOGLE);
      if (valide) definir(r.access_token, r.expires_in);
      const a = attenteA;
      attenteA = null;
      if (!a) return;
      if (valide) a.ok(jeton);
      else a.ko(erreurAuth('acces-refuse', r.error || 'scope'));
    },
    error_callback: (e) => {
      const a = attenteA;
      attenteA = null;
      a?.ko(erreurAuth('interaction-requise', e?.type));
    },
  });
  return clientA;
}

// Une seule demande à la fois : les appels simultanés partagent la même promesse.
let demandeEnCours = null;

// prompt : 'consent' (première fois) ou '' (renouvellement). Doit suivre un tap pour ouvrir la fenêtre.
export function demanderJetonA(prompt = '', delaiMs = 0) {
  if (demandeEnCours) return demandeEnCours;
  demandeEnCours = (async () => {
    const client = await obtenirClientA();
    return new Promise((ok, ko) => {
      let minuteur;
      const moi = {};
      const fin = (f) => (v) => {
        clearTimeout(minuteur);
        if (attenteA === moi) attenteA = null;
        f(v);
      };
      moi.ok = fin(ok);
      moi.ko = fin(ko);
      attenteA = moi;
      if (delaiMs) {
        minuteur = setTimeout(() => {
          if (attenteA === moi) moi.ko(erreurAuth('interaction-requise', 'delai'));
        }, delaiMs);
      }
      client.requestAccessToken({ prompt });
    });
  })().finally(() => { demandeEnCours = null; });
  return demandeEnCours;
}

// ---------- Variante B : redirection ----------

export function redirigerB({ prompt } = {}) {
  const state = crypto.getRandomValues(new Uint32Array(4)).join('-');
  localStorage.setItem(CLE_STATE, state);
  const p = new URLSearchParams({
    client_id: reglages.clientId,
    redirect_uri: adresseDeRetour(),
    response_type: 'token',
    scope: SCOPE_GOOGLE,
    include_granted_scopes: 'true',
    state,
  });
  if (reglages.loginHint) p.set('login_hint', reglages.loginHint);
  if (prompt) p.set('prompt', prompt);
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
}

// Lit le retour de Google dans le fragment de l'adresse, puis l'efface immédiatement.
// Renvoie null (pas de retour), { ok: true } ou { ok: false, erreur }.
export const retourGooglePresent = () => /access_token=|error=/.test(location.hash);

export function lireRetourRedirection() {
  if (!retourGooglePresent()) return null;
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  const attendu = localStorage.getItem(CLE_STATE);
  localStorage.removeItem(CLE_STATE);
  if (!attendu || p.get('state') !== attendu) return { ok: false, erreur: erreurAuth('autre', 'state') };
  if (p.get('error')) {
    const e = p.get('error');
    const interaction = ['interaction_required', 'login_required', 'consent_required', 'account_selection_required'].includes(e);
    return { ok: false, erreur: erreurAuth(interaction ? 'interaction-requise' : (e === 'access_denied' ? 'acces-refuse' : 'autre'), e) };
  }
  if (!(p.get('scope') ?? '').split(' ').includes(SCOPE_GOOGLE)) return { ok: false, erreur: erreurAuth('acces-refuse', 'scope') };
  definir(p.get('access_token'), p.get('expires_in'));
  return { ok: true };
}
