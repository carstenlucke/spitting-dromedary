'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;                                    // render.js erwartet ein Fenster, zeichnet hier aber nichts
for (const f of ['levels', 'world', 'sprites', 'render', 'music', 'songs', 'zeitreise', 'credits']) require(`../js/${f}.js`);
const { LEVELS, THEMES, SONGS, FLYERS, hasShape, credits: C } = globalThis.KK;
const steps = (a, b, d = 0.02) => Array.from({ length: Math.floor((b - a) / d) }, (_, i) => a + i * d);

test('Abspann: fliegt ohne Sprung vom letzten Tor bis zu den Dinosauriern und zurück auf die Kamelwiese', () => {
  assert.equal(C.era(0), 9); assert.equal(C.cam(C.LEN), 4.5); assert.equal(LEVELS[C.era(C.LEN)].name, 'Kamelwiese');
  const seen = []; for (const t of steps(0, C.LEN)) { if (seen.at(-1) !== C.era(t)) seen.push(C.era(t)); assert.ok(Math.abs(C.cam(t + 0.02) - C.cam(t)) < 0.03, `Sprung bei ${t}`); }
  assert.deepEqual(seen, [9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4]);
});

test('Abspann: jedes Zeitalter dauert auf dem Hinweg genau zwei Takte', () => {
  const part = SONGS.zeitreise.parts[SONGS.zeitreise.scenes.heimflug.part]; assert.ok(Math.abs(C.ERA - 60 / part.bpm * 8) < 1e-9);
  for (let i = 1; i < 10; i++) { assert.equal(C.era(i * C.ERA - 0.01), 10 - i); assert.equal(C.era(i * C.ERA + 0.01), 9 - i); }
});

test('Abspann: die Musik beginnt nach der Blende und kennt jede Fassung', () => {
  assert.equal(C.cue(-C.LEAD - 0.01), null); const order = [];
  for (const t of steps(-C.LEAD, C.LEN)) { const c = C.cue(t); assert.ok(SONGS.zeitreise.scenes[c.scene], c.scene); assert.ok(c.at >= -C.LEAD - 1e-9 && c.era >= 0 && c.era <= 9); if (order.at(-1) !== c.scene) order.push(c.scene); }
  assert.deepEqual(order, ['heimflug', 'stille', 'won', 'ausklang']);
  assert.ok(C.LEAD > 0.1 + 0.06, 'der Vorlauf reicht auch bei den längsten Bildern, 0,1 s in main.js');
});

test('Abspann: bei wenig Bewegung wartet die Musik die Siegesmelodie ab und beginnt dann mit dem ersten Schlag', () => {
  const film = Object.assign(Object.create(globalThis.KK.Credits.prototype), { calm: { matches: true }, pal: [], resize() {}, draw() {} });
  film.start(); let wait = 0; while (!film.cue) { film.tick(0.02); wait += 0.02; assert.ok(wait < 3); }
  const { scene, at } = film.cue; assert.equal(scene, 'won'); assert.ok(at < 0, 'der Teil wird vor seiner Eins verlangt'); assert.ok(wait - at >= 1.35, `Einsatz nach ${wait - at} s`);
});

test('Abspann: jedes Zeitalter hat Text und nur Figuren, die es gibt', () => {
  assert.equal(C.LINES.length, LEVELS.length); assert.equal(C.CAST.length, LEVELS.length); assert.equal(C.AIR.length, LEVELS.length);
  for (const l of C.LINES) assert.ok(l.length === 2 && l.every(Boolean));
  for (const [n] of C.CAST.flat()) assert.ok(hasShape(n), n);
  for (const n of C.AIR.filter(Boolean)) assert.ok(hasShape(n) && FLYERS[n], n);
  for (const l of LEVELS) assert.ok(hasShape(THEMES[l.scenery].far), l.name);
});

test('Abspann: die Zahlen in den Texten stimmen mit den Leveln überein', () => {
  const count = (name, type) => LEVELS.find(l => l.name === name).items.filter(([t]) => t === type).length;
  assert.equal(count('Lampenwald', 'search'), 4); assert.equal(count('Kesselwerk', 'loco'), 2);
});
