'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/levels.js'); require('../js/world.js'); require('../js/bot.js');
const { World, LEVELS, TYPES, MAX, botInput } = globalThis.KK;
const DT = 1 / 60;
const run = (w, sec, inp = {}) => { for (let i = 0; i < sec * 60; i++) { w.step(DT, typeof inp === 'function' ? inp(w) : inp); w.events.length = 0; } };
const bare = (extra = {}) => new World(Object.assign({}, LEVELS[0], { items: [['hut', 2000]], planes: { total: 0, max: 0 } }, extra));
const airborne = (w, x = 1000, y = 200) => Object.assign(w.p, { ground: false, x, y, v: 110, thr: 1, a: 0, flip: 1, safe: 0 });

test('Level: Ziele liegen in der Karte und nicht auf der Startbahn', () => {
  assert.equal(LEVELS.length, 6);
  for (const l of LEVELS) {
    assert.ok(l.items.some(([t]) => TYPES[t].obj), l.name);
    for (const [t, x] of l.items) { assert.ok(TYPES[t], t); assert.ok(x > 480 && x < l.width - 40, `${l.name}: ${t}@${x}`); }
    const w = new World(l);
    assert.ok(Math.min(...w.h) > 120 && Math.max(...w.h) < 420, l.name);
  }
});

test('Start: Gas geben und ziehen hebt ab', () => {
  const w = bare(); run(w, 3, { right: true, up: false }); assert.equal(w.p.ground, false); assert.equal(w.p.dead, false);
});

test('Looping dreht einmal herum, Rückenlage rollt sich auf', () => {
  const w = bare(); airborne(w, 1000, 250); let turned = 0, last = w.p.a;
  run(w, 4, x => { turned += Math.abs(x.p.a - last); last = x.p.a; return { up: turned < Math.PI * 2 }; });
  assert.ok(turned >= Math.PI * 2 - 0.1); assert.equal(w.p.dead, false);
  airborne(w, 1000, 200); w.p.flip = -1; run(w, 0.6); assert.equal(w.p.flip, 1);
});

test('Strömungsabriss nur im normalen Modus', () => {
  for (const easy of [false, true]) {
    const w = new World(Object.assign({}, LEVELS[0], { items: [['hut', 2000]] }), { easy }); airborne(w, 1000, 200); w.p.v = 30; w.p.thr = 0; run(w, 0.1);
    assert.equal(w.p.stalled, !easy);
  }
});

test('Landen füllt Treibstoff, Munition, Bomben und Rumpf auf', () => {
  const w = bare(); airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 80, thr: 0, a: 0.15, fuel: 10, ammo: 0, bombs: 0, hull: 20 });
  run(w, 8); assert.equal(w.p.dead, false); assert.equal(w.p.ground, true);
  assert.deepEqual([w.p.fuel, w.p.ammo, w.p.bombs, w.p.hull], [MAX.fuel, MAX.ammo, MAX.bombs, MAX.hull]);
});

test('Aufprall neben der Bahn kostet eine Maschine, nach drei ist Schluss', () => {
  const w = bare();
  for (let n = 2; n >= 0; n--) { airborne(w, 1000, 340); w.p.a = 1.2; run(w, 4); assert.equal(w.lives, n); }
  assert.equal(w.phase, 'lost');
});

test('Tiere kosten Punkte und eine Auszeichnung', () => {
  const w = new World(Object.assign({}, LEVELS[0], { items: [['sheep', 900], ['hut', 2000]] })); w.score = 500;
  w.explode(w.ents[0].x, w.ents[0].y, 27, 12, 'bomb'); assert.equal(w.score, 300); assert.equal(w.medals(), 2);
});

test('Blechkoloss kocht über und reißt Nachbarn mit', () => {
  const w = new World(Object.assign({}, LEVELS[0], { items: [['robot', 1000], ['tank', 1030], ['hut', 2000]] }));
  w.damageEnt(w.ents[0], 12, 'gun'); assert.ok(w.ents[0].boil > 0); run(w, 3);
  assert.deepEqual(w.ents.map(e => e.type), ['hut']);
});

test('Großer Kessel: Schornsteintreffer wirken stärker', () => {
  const w = new World(Object.assign({}, LEVELS[0], { items: [['boss', 1000]] })), b = w.ents[0];
  w.explode(b.x + 25, b.y, 27, 12, 'bomb'); const side = b.max - b.hp; w.explode(b.x, b.y - b.h, 27, 12, 'bomb');
  assert.ok(b.max - b.hp - side > side * 2);
});

test('Zerstörtes Nest schickt keine Krähen mehr', () => {
  const w = new World(Object.assign({}, LEVELS[1], { items: [['nest', 2700], ['hut', 2960]] })); airborne(w, 700, 150);
  w.ents[0].hp = 0; w.crowTimer = 0; run(w, 1); assert.equal(w.crows.length, 0);
});

test('Sieg erst nach der Landung', () => {
  const w = bare(); w.damageEnt(w.ents[0], 99); airborne(w, 1000, 200); run(w, 0.1); assert.equal(w.phase, 'return');
  airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1 }); run(w, 5); assert.equal(w.phase, 'won');
});

for (const [i, l] of LEVELS.entries()) test(`Level ${i + 1} „${l.name}“ ist durchspielbar (Autopilot, Flugschüler)`, () => {
  const w = new World(l, { easy: true }), st = {}; w.lives = 99;
  let sec = 0; while (w.phase !== 'won' && sec < 1500) { run(w, 1, x => botInput(x, st)); sec++; }
  console.log(`  ${l.name}: ${w.phase} nach ${sec}s, ${99 - w.lives} Maschinen verloren, Rest ${w.ents.filter(e => TYPES[e.type].obj).map(e => e.type + '@' + Math.round(e.x))}`);
  assert.equal(w.phase, 'won');
});
