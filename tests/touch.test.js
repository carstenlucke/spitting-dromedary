'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/touch.js');
const { Stick, Swipe } = globalThis.KK;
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

// Zieht den Finger gleichmäßig um dx, dy, mit einer Meldung alle 10 ms; gibt die Zahl der Wische zurück
const drag = (s, from, dx, dy, ms) => { let n = 0; const k = ms / 10; for (let i = 1; i <= k; i++) n += s.move(from.x + dx * i / k, from.y + dy * i / k, from.t + i * 10); Object.assign(from, { x: from.x + dx, y: from.y + dy, t: from.t + ms }); return n; };
const finger = () => { const f = { x: 100, y: 100, t: 0 }; return [new Swipe(f.x, f.y, f.t), f]; };

test('Wisch: hoch und runter lösen genau einmal aus, auch schräg und lang', () => {
  for (const [dx, dy, ms] of [[0, -60, 80], [0, 60, 80], [-30, -60, 100], [0, -200, 200]]) assert.equal(drag(...finger(), dx, dy, ms), 1, `${dx}, ${dy}`);
});

test('Wisch: Antippen, Rutschen und seitliche Bewegungen lösen nicht aus', () => {
  for (const [dx, dy, ms] of [[0, 0, 100], [3, -12, 40], [0, -80, 1000], [60, 0, 80], [50, -45, 80]]) assert.equal(drag(...finger(), dx, dy, ms), 0, `${dx}, ${dy}`);
});

test('Wisch: gelingt auch nach langem Dauerfeuer, selbst mit nur einer Meldung', () => {
  const [s, f] = finger(); f.t = 3000; assert.equal(drag(s, f, 0, -60, 80), 1);
  assert.equal(new Swipe(0, 0, 0).move(0, 40, 2000), true);
});

test('Wisch: der Rückweg rollt nicht zurück, nach einer Ruhepause zählt der nächste', () => {
  const [s, f] = finger(); assert.equal(drag(s, f, 0, -60, 80), 1);
  f.t += 60; assert.equal(drag(s, f, 0, 60, 80), 0);
  f.t += 300; assert.equal(drag(s, f, 0, -60, 80), 1);
});
