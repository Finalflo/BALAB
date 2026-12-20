import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculerStatistiques, verdictSC002, exporterJournal } from '../src/pure/journal-stats.js';

const o = (jour, heure, resultat, extra = {}) => ({
  horodatage: `2027-01-${String(jour).padStart(2, '0')}T${heure}:00.000Z`,
  appareil: 'iphone',
  mode: 'ecran-accueil',
  variante: 'A-fenetre',
  resultat,
  tapsReconnexion: resultat === 'reconnexion' ? 1 : 0,
  motDePasseDemande: false,
  dureeMs: 800,
  erreurs: [],
  ...extra,
});

test('statistiques par appareil et variante, hors première ouverture et mode navigateur', () => {
  const journal = [
    o(1, '07:00', 'reconnexion', { premiere: true }),
    o(1, '12:00', 'silencieux'),
    o(1, '19:00', 'silencieux', { mode: 'navigateur' }),
    o(2, '07:00', 'reconnexion', { tapsReconnexion: 2 }),
    o(3, '07:00', 'silencieux'),
    o(3, '08:00', 'silencieux', { appareil: 'android' }),
  ];
  const s = calculerStatistiques(journal);
  const g = s.find((x) => x.appareil === 'iphone' && x.variante === 'A-fenetre');
  assert.equal(g.nbOuvertures, 3);
  assert.equal(g.nbReconnexions, 1);
  assert.equal(g.tauxSilencieux, 67);
  assert.equal(g.tapsMax, 2);
  assert.equal(g.joursDistincts, 3);
  assert.equal(g.reconnexionsParJour, 0.33);
  assert.equal(s.length, 2);
});

test('durée moyenne entre deux reconnexions (en heures)', () => {
  const s = calculerStatistiques([
    o(1, '06:00', 'silencieux'),
    o(1, '08:00', 'reconnexion'),
    o(2, '08:00', 'reconnexion'),
    o(3, '20:00', 'reconnexion'),
  ]);
  assert.equal(s[0].dureeMoyenneEntreReconnexions, 30);
});

test('verdict SC-002 : atteint', () => {
  const journal = [];
  for (let j = 1; j <= 3; j++) for (const h of ['07:00', '12:00', '18:00', '21:00']) journal.push(o(j, h, 'silencieux'));
  journal.push(o(2, '22:00', 'reconnexion'));
  const [g] = calculerStatistiques(journal);
  assert.equal(verdictSC002(g), 'atteint');
});

test('verdict SC-002 : non atteint si mot de passe demandé', () => {
  const journal = [o(1, '07:00', 'silencieux'), o(2, '07:00', 'silencieux'), o(3, '07:00', 'reconnexion', { motDePasseDemande: true })];
  for (let i = 0; i < 20; i++) journal.push(o(3, '09:00', 'silencieux'));
  assert.equal(verdictSC002(calculerStatistiques(journal)[0]), 'non-atteint');
});

test('verdict SC-002 : données insuffisantes sous 3 jours distincts', () => {
  assert.equal(verdictSC002(calculerStatistiques([o(1, '07:00', 'silencieux'), o(2, '07:00', 'silencieux')])[0]), 'donnees-insuffisantes');
});

test('export anonymisé : ni adresse, ni jeton, ni titre', () => {
  const journal = [o(1, '07:00', 'echec', { erreurs: [{ service: 'google', categorie: 'reseau', message: 'Réseau indisponible' }] })];
  const config = { parent: 'florent', varianteConnexion: 'A-fenetre', monAdresse: 'parent-a@example.com', adresseAutreParent: 'parent-b@example.com', jetonTodoist: 'abcdef0123456789' };
  const texte = exporterJournal(journal, calculerStatistiques(journal), config);
  assert.match(texte, /florent/);
  assert.match(texte, /A-fenetre/);
  assert.doesNotMatch(texte, /@example\.com|abcdef0123456789/);
});
