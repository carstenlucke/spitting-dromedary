'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/scores.js');
const { addScore, adoptProgress, cleanName, SCORE_SIZE, NAME_MAX } = globalThis.KK;

test('Bestenliste: sortiert absteigend und nennt den Platz', () => {
  const l = [];
  assert.equal(addScore(l, { n: 'A', p: 500 }), 1);
  assert.equal(addScore(l, { n: 'B', p: 900 }), 1);
  assert.equal(addScore(l, { n: 'C', p: 700 }), 2);
  assert.deepEqual(l.map(o => o.n), ['B', 'C', 'A']);
});

test('Bestenliste: bei Gleichstand bleibt das ältere Ergebnis vorn', () => {
  const l = [{ n: 'Alt', p: 500 }];
  assert.equal(addScore(l, { n: 'Neu', p: 500 }), 2);
});

test('Bestenliste: höchstens zehn Einträge, der schwächste fällt heraus', () => {
  const l = [];
  for (let i = 1; i <= SCORE_SIZE; i++) addScore(l, { n: 'x', p: i * 100 });
  assert.equal(addScore(l, { n: 'zu wenig', p: 100 }), 0);
  assert.equal(addScore(l, { n: 'null', p: 0 }), 0);
  assert.equal(addScore(l, { n: 'drin', p: 150 }), SCORE_SIZE);
  assert.equal(l.length, SCORE_SIZE);
  assert.equal(l.at(-1).n, 'drin');
});

test('Bestenliste: Namen werden gekürzt und von Leerraum befreit', () => {
  assert.equal(cleanName('  Rote   Baronin '), 'Rote Baronin');
  assert.equal(cleanName('   '), '');
  assert.equal(cleanName(undefined), '');
  assert.equal(Array.from(cleanName('🐪'.repeat(30))).length, NAME_MAX);
});

test('Zwei Tabs: Fortschritt kommt aus dem Speicher, Einstellungen bleiben', () => {
  let disk = '{}';
  const tab = () => ({ open: 1, best: {}, medals: {}, scores: {}, easy: true });
  const change = (save, fn) => { adoptProgress(save, JSON.parse(disk)); fn(save); disk = JSON.stringify(save); };
  const a = tab(), b = tab();
  change(a, s => { s.open = 2; s.best[0] = 900; s.medals[0] = 3; addScore(s.scores[0] = s.scores[0] || [], { n: 'A', p: 900, id: 'a' }); });
  change(b, s => { s.easy = false; });
  change(b, s => { addScore(s.scores[0], { n: 'B', p: 500, id: 'b' }); });
  change(a, s => { s.scores[0].find(o => o.id === 'a').n = 'Anna'; });
  const end = JSON.parse(disk);
  assert.deepEqual([end.open, end.best[0], end.medals[0], end.scores[0].map(o => o.n)], [2, 900, 3, ['Anna', 'B']]);
  assert.deepEqual([a.easy, b.easy], [true, false]);
  assert.equal(adoptProgress(tab(), {}).open, 1);                // leerer oder gesperrter Speicher
});
