import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construireEvenementTest, lireProprietesBalab } from '../src/pure/balab-props.js';

const base = {
  titre: 'Danse',
  debut: new Date('2027-01-05T16:00:00Z'),
  enfant: 'elise',
  depose: 'florent',
  recupere: 'julie',
  invite: 'parent-b@example.com',
};

test('corps d\'événement conforme au contrat', () => {
  const c = construireEvenementTest(base);
  assert.equal(c.summary, '[TEST BALAB] Danse');
  assert.equal(c.description, 'Pour : Elise — Dépose : Florent — Récupère : Julie');
  assert.deepEqual(c.attendees, [{ email: 'parent-b@example.com' }]);
  assert.deepEqual(c.extendedProperties.shared, {
    balab_test: '1', balab_enfant: 'elise', balab_depose: 'florent', balab_recupere: 'julie',
  });
  assert.equal(c.start.dateTime, '2027-01-05T16:00:00.000Z');
  assert.equal(c.end.dateTime, '2027-01-05T17:00:00.000Z');
});

test('le préfixe n\'est pas doublé', () => {
  assert.equal(construireEvenementTest({ ...base, titre: '[TEST BALAB] Danse' }).summary, '[TEST BALAB] Danse');
});

test('début par défaut : demain, durée 1 h', () => {
  const maintenant = new Date('2027-01-04T10:00:00Z');
  const c = construireEvenementTest({ ...base, debut: undefined }, maintenant);
  assert.equal(c.start.dateTime, '2027-01-05T10:00:00.000Z');
  assert.equal(c.end.dateTime, '2027-01-05T11:00:00.000Z');
});

test('valeurs refusées', () => {
  assert.throws(() => construireEvenementTest({ ...base, enfant: 'leo' }), /enfant/);
  assert.throws(() => construireEvenementTest({ ...base, depose: 'mamie' }), /dépose/);
  assert.throws(() => construireEvenementTest({ ...base, recupere: '' }), /récupère/);
  assert.throws(() => construireEvenementTest({ ...base, invite: 'pas-une-adresse' }), /invité/);
});

test('relecture des propriétés', () => {
  const lu = lireProprietesBalab(construireEvenementTest(base));
  assert.deepEqual(lu, { enfant: 'elise', depose: 'florent', recupere: 'julie', estTest: true });
  assert.deepEqual(lireProprietesBalab({ summary: 'Autre' }), { enfant: undefined, depose: undefined, recupere: undefined, estTest: false });
});
