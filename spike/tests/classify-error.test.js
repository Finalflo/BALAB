import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyError } from '../src/pure/classify-error.js';

test('401 → jeton-invalide', () => {
  const r = classifyError({ service: 'google', status: 401, online: true });
  assert.equal(r.categorie, 'jeton-invalide');
  assert.equal(r.service, 'google');
});

test('403 → acces-refuse', () => {
  assert.equal(classifyError({ service: 'todoist', status: 403, online: true }).categorie, 'acces-refuse');
});

test('TypeError hors ligne → reseau', () => {
  const r = classifyError({ service: 'todoist', error: new TypeError('Failed to fetch'), online: false });
  assert.equal(r.categorie, 'reseau');
});

test('TypeError en ligne → bloque-navigateur', () => {
  const r = classifyError({ service: 'todoist', error: new TypeError('Load failed'), online: true });
  assert.equal(r.categorie, 'bloque-navigateur');
});

test('autre statut → autre, message en français sans données sensibles', () => {
  const r = classifyError({ service: 'google', status: 500, online: true, error: new Error('Bearer abc123 parent-a@example.com') });
  assert.equal(r.categorie, 'autre');
  assert.match(r.message, /Google/);
  assert.doesNotMatch(r.message, /Bearer|@example\.com/);
});

test('accès refusé explicite (scope manquant)', () => {
  assert.equal(classifyError({ service: 'google', categorie: 'acces-refuse' }).categorie, 'acces-refuse');
});
