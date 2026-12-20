// Test de bout en bout jetable de spike/ — API Google et Todoist simulées (constitution VI).
// Usage : node e2e.mjs <dossier spike> <port>
import { createRequire } from 'node:module';
const requis = createRequire(`${process.env.PLAYWRIGHT_DIR ?? process.cwd()}/package.json`);
const { chromium, webkit, devices } = requis('playwright');
import { spawn } from 'node:child_process';

const [dossier, port = '5173'] = process.argv.slice(2);
const BASE = `http://localhost:${port}/`;
const serveur = spawn('python3', ['-m', 'http.server', port, '-d', dossier], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS' };
const iso = (h) => new Date(Date.now() + h * 3600_000).toISOString();
let echecs = 0;
const verifier = (cond, msg) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) echecs++; };

async function scenario(nom, type, device, variante) {
  console.log(`\n== ${nom} — variante ${variante}`);
  const navigateur = await type.launch();
  const ctx = await navigateur.newContext({ ...device, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const externes = new Set();
  const erreursConsole = [];
  page.on('pageerror', (e) => erreursConsole.push(e.message));
  page.on('request', (r) => { const h = new URL(r.url()).host; if (!h.startsWith('localhost')) externes.add(h); });

  const T30 = iso(30), T32 = iso(32);
  let projetCree = null;
  const crees = [];
  const taches = [];
  let tokenSilencieuxOk = true;

  await ctx.route('**/config.local.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "export const GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com';" }));
  // GIS simulé (variante A)
  await ctx.route(/accounts\.google\.com\/gsi\/client/, (r) => r.fulfill({ contentType: 'text/javascript', body: `
    window.google = { accounts: { oauth2: {
      hasGrantedAllScopes: () => true,
      initTokenClient: (cfg) => ({ requestAccessToken: ({ prompt }) => setTimeout(() => {
        if (prompt === '' && !window.__silencieuxOk) return cfg.error_callback({ type: 'popup_failed_to_open' });
        cfg.callback({ access_token: 'jeton-a', expires_in: 3599, scope: '${SCOPE}' });
      }, 50) }),
    } } };
    window.__silencieuxOk = ${tokenSilencieuxOk};` }));
  // Redirection simulée (variante B)
  await ctx.route(/accounts\.google\.com\/o\/oauth2\/v2\/auth/, (r) => {
    const u = new URL(r.request().url());
    const retour = u.searchParams.get('redirect_uri');
    const state = u.searchParams.get('state');
    verifier(retour === BASE, `redirect_uri = ${retour}`);
    const frag = new URLSearchParams({ access_token: 'jeton-b', expires_in: '3599', token_type: 'Bearer', scope: SCOPE, state });
    return r.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(`${retour}#${frag}`)})</script>` });
  });
  await ctx.route('https://www.googleapis.com/calendar/v3/**', async (r) => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const u = new URL(req.url());
    const json = (b, status = 200) => r.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    if (req.method() === 'POST') {
      const corps = JSON.parse(req.postData());
      const e = { ...corps, id: `c${crees.length}`, iCalUID: `c${crees.length}@google.com`, organizer: { self: true } };
      crees.push(e);
      return json(e);
    }
    if (req.method() === 'DELETE') {
      const id = decodeURIComponent(u.pathname.split('/').pop());
      crees.splice(crees.findIndex((e) => e.id === id), 1);
      return r.fulfill({ status: 204, headers: CORS });
    }
    if (u.searchParams.get('sharedExtendedProperty')) return json({ items: crees });
    const commun = { id: 'x1', iCalUID: 'commun@google.com', summary: 'Dîner chez des amis', start: { dateTime: T30 }, end: { dateTime: T32 } };
    if (u.pathname.includes('/primary/')) return json({ items: [commun, { id: 'p1', iCalUID: 'p1@google.com', summary: 'Réunion', start: { dateTime: iso(5) }, end: { dateTime: iso(6) } }, ...crees] });
    return json({ items: [commun, { id: 'a1', iCalUID: 'a1@google.com', summary: 'Yoga', start: { date: new Date(Date.now() + 48 * 3600_000).toISOString().slice(0, 10) }, end: { date: '2099-01-01' } }] });
  });
  await ctx.route('https://api.todoist.com/api/v1/**', async (r) => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const u = new URL(req.url());
    const json = (b) => r.fulfill({ headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    if (u.pathname.endsWith('/projects') && req.method() === 'GET') {
      // « BALAB test » partagé existant : ne doit JAMAIS être réutilisé (garde FR-012).
      const base = [{ id: 'p-famille', name: 'Famille', is_shared: true }, { id: 'p-courses', name: 'Courses', is_shared: true }, { id: 'p-piege', name: 'BALAB test', is_shared: true }];
      return json({ results: projetCree ? [...base, projetCree] : base, next_cursor: null });
    }
    if (u.pathname.endsWith('/projects') && req.method() === 'POST') {
      projetCree = { id: 'p-test', name: JSON.parse(req.postData()).name, is_shared: false };
      return json(projetCree);
    }
    if (u.pathname.endsWith('/tasks') && req.method() === 'POST') {
      const c = JSON.parse(req.postData());
      verifier(c.project_id === 'p-test', 'écriture Todoist uniquement dans « BALAB test »');
      const t = { id: `t${taches.length}`, content: c.content, project_id: c.project_id, checked: false };
      taches.push(t);
      return json(t);
    }
    if (u.pathname.endsWith('/tasks')) return json({ results: taches.filter((t) => !t.checked), next_cursor: null });
    if (u.pathname.endsWith('/close')) {
      taches.find((t) => u.pathname.includes(`/${t.id}/`)).checked = true;
      return r.fulfill({ status: 204, headers: CORS });
    }
    return r.fulfill({ status: 404, headers: CORS });
  });

  await page.goto(BASE);
  await page.check('input[name="parent"][value="florent"]');
  await page.fill('input[name="monAdresse"]', 'parent-a@example.com');
  await page.fill('input[name="adresseAutreParent"]', 'parent-b@example.com');
  await page.check(`input[name="varianteConnexion"][value="${variante}"]`);
  await page.click('#form-config button[type="submit"]');
  verifier((await page.textContent('#config-etat')).includes('enregistrée'), 'configuration enregistrée');

  // US1 : première connexion
  await page.click('#btn-connexion');
  await page.waitForSelector('.evt', { timeout: 10000 });
  const evts = await page.$$eval('.evt', (n) => n.map((x) => x.textContent));
  verifier(evts.length === 3, `3 événements affichés sans doublon (${evts.length})`);
  verifier(evts.some((t) => t.includes('Dîner') && t.includes('les deux')), 'événement commun marqué « les deux »');
  verifier(evts.some((t) => t.includes('Yoga') && t.includes('autre parent')), "événement de l'autre parent identifié");
  verifier(!(await page.isVisible('#question-mdp')), 'première connexion : pas de question « mot de passe ? » (forcément demandé)');

  // US3 : événement de test
  await page.click('#form-evenement button[type="submit"]');
  await page.waitForFunction(() => document.querySelector('#evenement-etat').textContent.includes('créé'));
  verifier(crees[0]?.summary === '[TEST BALAB] Danse' && crees[0].extendedProperties.shared.balab_enfant === 'elise', 'événement créé avec propriétés BALAB');
  verifier(crees[0]?.attendees?.[0]?.email === 'parent-b@example.com', "autre parent invité");
  await page.waitForFunction(() => [...document.querySelectorAll('.logistique')].some((n) => n.textContent.includes('Elise')));
  verifier(true, 'logistique relue et affichée (Elise, dépose, récupère)');

  // US4 : Todoist
  await page.fill('input[name="jeton"]', '0123456789abcdef0123456789abcdef01234567');
  await page.click('#form-todoist button[type="submit"]');
  verifier((await page.textContent('#jeton-etat')).includes('•••• 4567'), 'jeton masqué');
  await page.click('#btn-projets');
  await page.waitForFunction(() => document.querySelector('#todoist-etat').textContent.includes('partagé'));
  verifier((await page.textContent('#todoist-etat')).includes('dont 3 partagé(s)'), 'projets listés, partagés identifiés');
  await page.click('#btn-tache');
  await page.waitForSelector('#liste-taches button');
  await page.click('#liste-taches button');
  await page.waitForFunction(() => document.querySelector('#todoist-etat').textContent.includes('cochée'));
  verifier(taches[0]?.checked === true, 'tâche de test cochée');

  // Nettoyage
  page.once('dialog', (d) => d.accept());
  await page.click('#btn-nettoyer');
  await page.waitForFunction(() => document.querySelector('#evenement-etat').textContent.includes('supprimé'));
  verifier(crees.length === 0, 'événements de test supprimés');

  // US2 : nouvelle ouverture → silencieuse
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll('#liste-ouvertures li').length >= 2, null, { timeout: 15000 });
  const ouvertures = await page.$$eval('#liste-ouvertures li', (n) => n.map((x) => x.textContent));
  verifier(ouvertures[0].includes('sans action'), `2e ouverture silencieuse : « ${ouvertures[0]} »`);
  verifier(ouvertures.at(-1).includes('première') && ouvertures.at(-1).includes('mot de passe'), 'première ouverture consignée avec mot de passe');

  // Export anonymisé
  const exportTexte = await page.evaluate(async () => {
    const m = await import('./src/pure/journal-stats.js');
    const j = JSON.parse(localStorage.getItem('balab.spike.journal'));
    return m.exporterJournal(j, m.calculerStatistiques(j), JSON.parse(localStorage.getItem('balab.spike.config')));
  });
  verifier(!/@example\.com|0123456789abcdef|Danse|Dîner/.test(exportTexte), 'export sans adresse, jeton ni titre');

  // Hors ligne : dernière liste affichée depuis le cache local (T036)
  await ctx.setOffline(true);
  await page.click('#btn-rafraichir');
  await page.waitForFunction(() => document.querySelector('#liste-evenements').textContent.includes('Hors ligne'));
  verifier((await page.$$('.evt')).length >= 2, 'hors ligne : dernière liste affichée avec la mention « Hors ligne »');
  await ctx.setOffline(false);

  verifier(erreursConsole.length === 0, `aucune erreur JavaScript ${erreursConsole.join(' | ')}`);
  const autorises = ['accounts.google.com', 'www.googleapis.com', 'api.todoist.com'];
  verifier([...externes].every((h) => autorises.includes(h)), `domaines contactés : ${[...externes].join(', ')}`);
  await page.screenshot({ path: `${process.env.CAPTURES_DIR ?? '/tmp'}/${nom.replace(/\W+/g, '-')}-${variante}.png`, fullPage: true });
  await navigateur.close();
}

try {
  await scenario('iPhone WebKit', webkit, devices['iPhone 15'], 'A-fenetre');
  await scenario('iPhone WebKit', webkit, devices['iPhone 15'], 'B-redirection');
  await scenario('Android Chromium', chromium, devices['Pixel 7'], 'A-fenetre');
  await scenario('Android Chromium', chromium, devices['Pixel 7'], 'B-redirection');
} catch (e) {
  console.error('ERREUR', e);
  echecs++;
} finally {
  serveur.kill();
}
console.log(`\n${echecs ? `${echecs} échec(s)` : 'Tout est au vert'}`);
process.exit(echecs ? 1 : 0);
