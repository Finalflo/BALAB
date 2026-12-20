import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeEvents } from '../src/pure/merge-events.js';

const evt = (iCalUID, debut, extra = {}) => ({
  id: `${iCalUID}-${Math.random()}`,
  iCalUID,
  summary: `Événement ${iCalUID}`,
  start: { dateTime: debut },
  end: { dateTime: debut },
  ...extra,
});

test('un événement commun aux deux agendas apparaît une seule fois', () => {
  const r = mergeEvents([evt('a', '2027-01-04T09:00:00+01:00')], [evt('a', '2027-01-04T09:00:00+01:00')]);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].agendas, ['moi', 'autre']);
});

test('les occurrences d\'un événement récurrent restent distinctes', () => {
  const r = mergeEvents(
    [evt('rec', '2027-01-04T09:00:00+01:00'), evt('rec', '2027-01-05T09:00:00+01:00')],
    [],
  );
  assert.equal(r.length, 2);
  assert.notEqual(r[0].cle, r[1].cle);
});

test('originalStartTime est utilisé pour la clé d\'une occurrence déplacée', () => {
  const deplace = evt('rec', '2027-01-04T10:00:00+01:00', { originalStartTime: { dateTime: '2027-01-04T09:00:00+01:00' } });
  const r = mergeEvents([deplace], [evt('rec', '2027-01-04T10:00:00+01:00', { originalStartTime: { dateTime: '2027-01-04T09:00:00+01:00' } })]);
  assert.equal(r.length, 1);
  assert.equal(r[0].cle, 'rec|2027-01-04T09:00:00+01:00');
});

test('tri par début, événements « toute la journée » inclus', () => {
  const r = mergeEvents(
    [evt('b', '2027-01-05T08:00:00+01:00')],
    [{ id: 'x', iCalUID: 'c', summary: 'Férié', start: { date: '2027-01-04' }, end: { date: '2027-01-05' } }],
  );
  assert.deepEqual(r.map((e) => e.titre), ['Férié', 'Événement b']);
  assert.equal(r[0].journee, true);
  assert.deepEqual(r[0].agendas, ['autre']);
});

test('la source Google est conservée, sans dépendance à US3', () => {
  const r = mergeEvents([evt('a', '2027-01-04T09:00:00+01:00')], []);
  assert.equal(r[0].source.iCalUID, 'a');
});
