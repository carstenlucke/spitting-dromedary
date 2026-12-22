'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/scores.js');
const { addScore, cleanName, SCORE_SIZE, NAME_MAX } = globalThis.KK;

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
