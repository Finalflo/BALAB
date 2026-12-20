// Cas « reconnexion nécessaire » : la tentative silencieuse échoue, l'utilisateur touche « Se reconnecter ».
import { createRequire } from 'node:module';
const requis = createRequire(`${process.env.PLAYWRIGHT_DIR ?? process.cwd()}/package.json`);
const { webkit, devices } = requis('playwright');
import { spawn } from 'node:child_process';

const [dossier, port = '5174'] = process.argv.slice(2);
const BASE = `http://localhost:${port}/`;
const serveur = spawn('python3', ['-m', 'http.server', port, '-d', dossier], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type' };
let echecs = 0;
const verifier = (c, m) => { console.log(`${c ? '  ✓' : '  ✗'} ${m}`); if (!c) echecs++; };

async function cas(variante) {
  console.log(`== reconnexion — ${variante}`);
  const nav = await webkit.launch();
  const ctx = await nav.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  let silencieuxOk = true;
  let revoque = false;
  await ctx.route('**/config.local.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const GOOGLE_CLIENT_ID = 'test';" }));
  await ctx.route(/gsi\/client/, (r) => r.fulfill({ contentType: 'text/javascript', body: `
    window.google = { accounts: { oauth2: { hasGrantedAllScopes: () => true,
      initTokenClient: (cfg) => ({ requestAccessToken: ({ prompt }) => setTimeout(() => {
        if (prompt === '' && !window.__ok) return cfg.error_callback({ type: 'popup_closed' });
        cfg.callback({ access_token: 't', expires_in: 3599, scope: '${SCOPE}' }); }, 30) }) } } };
    ` }));
  await ctx.route(/oauth2\/v2\/auth/, (r) => {
    const u = new URL(r.request().url());
    const ret = u.searchParams.get('redirect_uri');
    const frag = u.searchParams.get('prompt') === 'none' && !silencieuxOk
      ? new URLSearchParams({ error: 'interaction_required', state: u.searchParams.get('state') })
      : new URLSearchParams({ access_token: 't', expires_in: '3599', scope: SCOPE, state: u.searchParams.get('state') });
    return r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${ret}#${frag}`)})</script>` });
  });
  await ctx.route(/googleapis\.com\/calendar/, (r) => (revoque
    ? r.fulfill({ status: 401, headers: { ...CORS, 'content-type': 'application/json' }, body: '{}' })
    : r.fulfill({ headers: { ...CORS, 'content-type': 'application/json' }, body: '{"items":[]}' })));

  await page.addInitScript(() => { window.__ok = true; window.__BALAB_ARRIERE_PLAN_MS = 10; });
  await page.goto(BASE);
  await page.check('input[name="parent"][value="julie"]');
  await page.fill('input[name="monAdresse"]', 'parent-b@example.com');
  await page.fill('input[name="adresseAutreParent"]', 'parent-a@example.com');
  await page.check(`input[name="varianteConnexion"][value="${variante}"]`);
  await page.click('#form-config button[type="submit"]');
  await page.click('#btn-connexion');
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('balab.spike.journal') || '[]')).length === 1);

  // Nouvelle ouverture : le renouvellement silencieux échoue.
  silencieuxOk = false;
  await page.addInitScript(() => { window.__ok = false; });
  await page.reload();
  await page.waitForSelector('#reconnexion:not([hidden])', { timeout: 15000 });
  verifier(true, 'bouton « Se reconnecter » affiché');
  silencieuxOk = true;
  await page.evaluate(() => { window.__ok = true; });
  await page.click('#btn-reconnexion');
  await page.waitForSelector('#question-mdp:not([hidden])', { timeout: 15000 });
  await page.click('[data-mdp="non"]');
  const j = await page.evaluate(() => JSON.parse(localStorage.getItem('balab.spike.journal')));
  const d = j.at(-1);
  verifier(j.length === 2, `2 ouvertures consignées (${j.length})`);
  verifier(d.resultat === 'reconnexion' && d.tapsReconnexion === 1 && d.motDePasseDemande === false, `dernière : ${d.resultat}, ${d.tapsReconnexion} tap, mdp=${d.motDePasseDemande}`);
  verifier(j[0].premiere === true && j[0].motDePasseDemande === true, 'première connexion : marquée « première », exclue des stats');

  // Jeton révoqué au retour au premier plan : pas de « silencieux » à tort.
  revoque = true;
  await page.evaluate(() => {
    Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(50);
  await page.evaluate(() => {
    Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForSelector('#reconnexion:not([hidden])', { timeout: 15000 });
  const j2 = await page.evaluate(() => JSON.parse(localStorage.getItem('balab.spike.journal')));
  verifier(j2.length === 2, `jeton révoqué : aucune ouverture « silencieux » consignée à tort (${j2.length} entrées)`);
  revoque = false;
  await nav.close();
}

try {
  await cas('A-fenetre');
  await cas('B-redirection');
} catch (e) {
  console.error('ERREUR', e.message);
  echecs++;
} finally {
  serveur.kill();
}
console.log(echecs ? `${echecs} échec(s)` : 'Tout est au vert');
process.exit(echecs ? 1 : 0);
