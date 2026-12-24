'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/levels.js'); require('../js/world.js'); require('../js/scores.js');
const { addScore, outcome, adoptProgress, cleanName, SCORE_SIZE, NAME_MAX, World, LEVELS } = globalThis.KK;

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

test('Bestenliste: beim Zusammenführen bleibt bei Gleichstand das ältere Ergebnis vorn und im letzten Platz', () => {
  const merge = (mine, stored) => adoptProgress({ open: 1, best: {}, medals: {}, scores: { 0: mine } }, { scores: { 0: stored } }).scores[0].map(o => o.n);
  const old = { n: 'Alt', p: 500, id: '1766000000000-0.7' }, young = { n: 'Neu', p: 500, id: '1766000005000-0.2' }, legacy = { n: 'Ohne id', p: 500 };
  assert.deepEqual(merge([old], [young]), ['Alt', 'Neu']);
  assert.deepEqual(merge([young], [old]), ['Alt', 'Neu']);
  assert.deepEqual(merge([old], [legacy, young]), ['Ohne id', 'Alt', 'Neu']);
  const top = Array.from({ length: SCORE_SIZE - 1 }, (_, i) => ({ n: 'x', p: 1000 + i, id: `1765000000000-0.${i}` })).reverse();
  assert.equal(merge([old], [...top, young]).at(-1), 'Alt');
  assert.equal(merge([young], [...top, old]).at(-1), 'Alt');
  // Frühere Versionen haben Gleichstände auch verkehrt herum gespeichert
  const mid = { n: 'Mitte', p: 500, id: '1766000002000-0.5' };
  assert.deepEqual(merge([], [young, old]), ['Alt', 'Neu']);
  assert.deepEqual(merge([young, legacy, old], [young, legacy, old]), ['Ohne id', 'Alt', 'Neu']);   // so beim Laden der Seite
  assert.deepEqual(merge([mid], [young, old]), ['Alt', 'Mitte', 'Neu']);
  assert.deepEqual(merge([mid], [...top.slice(1), young, old]).slice(-2), ['Alt', 'Mitte']);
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

test('Fehlgeschlagenes Speichern: Fortschritt bleibt und wird mit dem anderen Tab zusammengeführt', () => {
  let disk = JSON.stringify({ open: 2, best: { 0: 700 }, medals: { 0: 3 }, scores: { 0: [{ n: 'Alt', p: 700 }, { n: 'X', p: 300, id: 'x' }] } }), full = false;
  const tab = () => ({ save: Object.assign({ open: 1, best: {}, medals: {}, scores: {} }, JSON.parse(disk)), renamed: new Set() });
  const change = (t, fn) => { adoptProgress(t.save, JSON.parse(disk), t.renamed); fn(t.save); if (!full) { disk = JSON.stringify(t.save); t.renamed.clear(); } };
  const rename = (t, id, n) => change(t, s => { s.scores[0].find(o => o.id === id).n = n; t.renamed.add(id); });
  const names = () => JSON.parse(disk).scores[0].map(o => o.n);
  const a = tab(), b = tab();
  full = true;
  change(a, s => { s.open = 3; s.best[0] = 900; s.medals[0] = 1; addScore(s.scores[0], { n: '', p: 900, id: 'a' }); });
  rename(a, 'a', 'Anna'); rename(a, 'x', 'Xaver');
  change(a, () => {});                                           // etwa Ton aus: nichts davon geht verloren
  assert.deepEqual([a.save.open, a.save.best[0], a.save.scores[0].map(o => o.n)], [3, 900, ['Anna', 'Alt', 'Xaver']]);
  full = false;
  change(b, s => { s.best[1] = 400; addScore(s.scores[0], { n: 'B', p: 500, id: 'b' }); });
  change(a, () => {});
  const end = JSON.parse(disk);
  assert.deepEqual([end.open, end.best, end.medals[0], names()], [3, { 0: 900, 1: 400 }, 3, ['Anna', 'Alt', 'B', 'Xaver']]);
  // Ein Tab, dessen Speichern scheiterte, darf spätere Namen des anderen nicht zurückdrehen
  change(b, () => {}); full = true; change(b, () => {}); full = false;
  rename(a, 'a', 'Anna II'); change(b, () => {});
  assert.deepEqual(names(), ['Anna II', 'Alt', 'B', 'Xaver']);
});

test('Zwei Tabs: verdrängte Einträge kommen nicht zurück', () => {
  const mine = { open: 1, best: {}, medals: {}, scores: { 0: [{ n: 'alt', p: 100, id: 'old' }] } };
  const list = Array.from({ length: SCORE_SIZE }, (_, i) => ({ n: 'x', p: 1000 - i, id: 'n' + i }));
  adoptProgress(mine, { scores: { 0: list } });
  assert.deepEqual(mine.scores[0].map(o => o.id), list.map(o => o.id));
});

test('Abrechnung: Zuschläge für gerettete Maschinen und verschonte Tiere', () => {
  const w = { score: 1200, lives: 2, animalsHit: 0, medals: () => 2 };
  assert.deepEqual(outcome(w), { score: 1200, lives: 2, animalsHit: 0, medals: 2, total: 2700 });
  assert.equal(outcome({ ...w, animalsHit: 1 }).total, 2200);
});

test('Abrechnung: was nach der letzten Landung geschieht, ändert das Ergebnis nicht', () => {
  const w = new World(LEVELS[0]); w.score = 200; const r = outcome(w), before = { ...r };
  w.score = 0; w.animalsHit = 1; w.lives = 1;
  assert.deepEqual(r, before); assert.deepEqual([r.total, r.medals], [2200, 3]); assert.equal(outcome(w).medals, 1);
});
