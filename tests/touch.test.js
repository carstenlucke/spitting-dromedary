'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/touch.js');
const { Stick } = globalThis.KK;
const on = s => Object.keys(s.held).filter(a => s.held[a]).sort();
const at = (dx, dy) => { const s = new Stick(); s.start(1, 100, 100); s.move(1, 100 + dx, 100 + dy); return s; };

test('Stick: lenkt in alle Richtungen, auch schräg, und ruht in der Mitte', () => {
  for (const [dx, dy, want] of [[0, -40, ['up']], [0, 40, ['down']], [-40, 0, ['left']], [40, 0, ['right']], [30, -30, ['right', 'up']], [8, -8, []]]) assert.deepEqual(on(at(dx, dy)), want);
});

test('Stick: Aufsetzen am Rand lenkt nicht, erst der Weg des Daumens zählt', () => {
  const s = new Stick(); s.start(1, 0, 0); assert.deepEqual(on(s), []);
  s.move(1, 6, 0); assert.deepEqual(on(s), []);
  s.move(1, 25, 0); assert.deepEqual(on(s), ['right']);
});

test('Stick: ein schief gezogener Looping bremst nicht', () => {
  assert.deepEqual(on(at(-20, -46)), ['up']); assert.deepEqual(on(at(46, 20)), ['right']);
});

test('Stick: flattert an der Schwelle nicht', () => {
  const s = at(0, -16); assert.equal(s.held.up, false);
  s.move(1, 100, 80); assert.equal(s.held.up, true);
  s.move(1, 100, 85); assert.equal(s.held.up, true);
  s.move(1, 100, 90); assert.equal(s.held.up, false);
});

test('Stick: die Mitte zieht mit, eine Umkehr wirkt sofort', () => {
  const s = at(0, -200); assert.deepEqual([s.x, s.y, s.dy], [100, -100 + s.r, -s.r]);
  s.move(1, 100, -100 + s.r + 25); assert.deepEqual(on(s), ['down']);
});

test('Stick: nur der erste Finger lenkt, Loslassen stellt alles zurück', () => {
  const s = at(40, 0); assert.equal(s.start(2, 0, 0), false);
  s.move(2, 100, 0); s.end(2); assert.deepEqual(on(s), ['right']);
  s.end(1); assert.deepEqual(on(s), []); assert.equal(s.active, false);
  s.move(1, 0, 0); assert.deepEqual(on(s), []);
  s.start(3, 0, 0); s.move(3, 0, 40); s.end(); assert.deepEqual(on(s), []); assert.equal(s.start(4, 0, 0), true);
});
