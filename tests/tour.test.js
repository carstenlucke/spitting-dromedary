'use strict';
const test = require('node:test');
const fs = require('node:fs');
const assert = require('node:assert/strict');
globalThis.window = globalThis;                                    // render.js erwartet ein Fenster, zeichnet hier aber nichts
for (const f of ['levels', 'tour', 'world', 'bot', 'sprites', 'render', 'stadium', 'scores']) require(`../js/${f}.js`);
const only = process.env.ETAPPE;                                    // ETAPPE=england prüft neben der ersten nur diese Etappe
for (const f of fs.readdirSync(`${__dirname}/../js/etappen`)) if (!only || f === 'deutschland.js' || f === `${only}.js`) require(`../js/etappen/${f}`);
const { World, TOUR, TYPES, FLYERS, THEMES, STADIA, hasShape, botInput, adoptProgress } = globalThis.KK;
const DT = 1 / 60;
const run = (w, sec, inp = {}, see = () => {}) => { for (let i = 0; i < sec * 60; i++) { w.step(DT, typeof inp === 'function' ? inp(w) : inp); w.events.forEach(see); w.events.length = 0; } };
const YARD = { name: 'Bolzplatz', width: 2600, seed: 11, amp: 14, wind: 0, stadion: { id: 'koeln', x0: 1500, x1: 2000, sw: 104 }, items: [['torwand', 1000], ['torwand', 2200]], planes: { types: [], total: 0, max: 0 } };
const airborne = (w, x, y) => Object.assign(w.p, { ground: false, x, y, v: 110, thr: 1, a: 0, flip: 1, safe: 0 });

test('Stadionreise: jede gebaute Etappe hat Level mit Stadion, Kulisse und Figuren', () => {
  assert.deepEqual(TOUR.levels.slice(0, 3).map(l => l.name), ['Dortmund', 'Köln', 'Amsterdam']);
  assert.equal(TOUR.stages.reduce((n, s) => n + (s.count || 0), 0), TOUR.levels.length); assert.equal(new Set(TOUR.levels.map(l => l.stadion.id)).size, TOUR.levels.length);
  let next = 0; for (const s of TOUR.stages) if (s.count) { assert.equal(s.first, next, s.land); next += s.count; assert.equal(TOUR.stageOf(s.first), s); assert.ok(s.end && s.map.geo.land && s.map.focus.every(id => s.map.geo.land[id]) && s.map.wide && s.map.tall, s.land); }
  for (const l of TOUR.levels) {
    const T = THEMES[l.scenery], q = l.stadion;
    assert.ok(STADIA[q.id], l.name); assert.ok(hasShape(T.far) && T.deco.every(hasShape), l.name); if (q.bild) assert.ok(hasShape(q.bild));
    assert.ok(q.x0 >= 0 && q.x1 < l.width - 60 && l.items.some(([t]) => TYPES[t].obj), l.name);
    for (const [t, x] of l.items) { assert.ok(TYPES[t] && hasShape(t), t); assert.ok(x > 480 && x < l.width - 40, `${l.name}: ${t}@${x}`); }
    if (l.planes.total) assert.ok(l.planes.types.every(t => FLYERS[t] && hasShape(t)) && l.items.some(([t]) => t === l.planes.from), l.name);
  }
});

test('Stadionreise: der Bauplatz ist eben, in Dortmund samt Bahn', () => {
  for (const l of TOUR.levels) {
    const w = new World(l), { x0, x1 } = l.stadion, h = Array.from(w.h.slice(Math.max(0, x0 - 20), x1 + 20));
    assert.ok(Math.max(...h) - Math.min(...h) < 0.01, l.name); assert.ok(Math.min(...w.h) > 120 && Math.max(...w.h) < 420, l.name);
    if (l.stadion.rasen) assert.ok(x0 < 80 && x1 > 440, 'die ganze Bahn liegt im Stadion');
  }
});

test('Fußball: trifft die Torwand als Tor, ohne Explosion und ohne Ruine', () => {
  const w = new World(YARD), seen = []; airborne(w, 1000, w.ground(1000) - 90); Object.assign(w.p, { v: 60 });
  w.bombs.push({ x: 1000, y: w.ground(1000) - 60, vx: 0, vy: 0 }); run(w, 1, {}, e => seen.push(e.t));
  assert.ok(seen.includes('bounce') && seen.includes('goal') && seen.includes('poof')); assert.ok(!seen.includes('boom'));
  assert.equal(w.targetsLeft, 1); assert.equal(w.score, 300); assert.equal(w.ruins.length, 0);
});

test('Fußball: im Zeitalter-Level bleibt es bei Bomben', () => {
  const { stadion, ...plain } = YARD, w = new World(plain), seen = []; w.explode(1000, w.ground(1000), 27, 12, 'bomb'); seen.push(...w.events.map(e => e.t));
  assert.ok(seen.includes('boom') && !seen.includes('bounce'));
});

test('Kameradrohne: schießt nicht und bleibt am Boden, wenn der letzte Sendewagen weg ist', () => {
  const planes = { types: ['kamera'], total: 4, max: 1, from: 'sendewagen', every: 1 }, w = new World({ ...YARD, planes, items: [['sendewagen', 1300], ['torwand', 2200]] });
  w.crowTimer = 0; let shots = 0;
  for (let i = 0; i < 600; i++) { Object.assign(w.p, { ground: false, x: 1200, y: 200, a: 0, v: 0, safe: 9 }); w.step(DT, {}); shots += w.shots.length; }
  assert.equal(shots, 0); assert.equal(w.crows.length, 1);
  w.damageEnt(w.ents[0], 99); w.crows = []; w.crowTimer = 0; run(w, 1); assert.equal(w.crows.length, 0);
});

test('Stadionreise: Fortschritt zweier Tabs wird getrennt von der Zeitreise zusammengeführt', () => {
  const p = o => Object.assign({ open: 1, best: {}, medals: {}, scores: {} }, o), a = { n: 'A', p: 900, id: '1-a' }, b = { n: 'B', p: 700, id: '2-b' };
  const s = adoptProgress(p({ open: 4, tour: p({ open: 2, best: { 0: 900 }, scores: { 0: [a] } }) }), p({ open: 3, best: { 0: 50 }, tour: p({ open: 3, best: { 0: 700 }, medals: { 0: 2 }, scores: { 0: [b] } }) }));
  assert.deepEqual([s.open, s.tour.open, s.best[0], s.tour.best[0], s.tour.medals[0]], [4, 3, 50, 900, 2]);
  assert.deepEqual(s.tour.scores[0].map(o => o.n), ['A', 'B']); assert.deepEqual(s.scores, {});
  assert.equal(adoptProgress(p({ tour: p({ open: 2 }) }), p()).tour.open, 2, 'Stand aus einer Version ohne Stadionreise');
});

test('Stadionreise: Treibstoffwarnung reicht für den Heimflug', () => {
  for (const l of TOUR.levels) for (let ph = 0; ph < 5; ph++) {
    const far = Math.max(...l.items.map(([, x]) => x)), w = new World({ ...l, items: [], flocks: 0, planes: YARD.planes }), p = w.p;
    airborne(w, far, 130); w.t = ph * 4.2; p.fuel = w.lowFuel + 0.5; let st = null;
    for (let i = 0; i < 3600 && !p.dead && !(st && p.x <= 400); i++) {
      const s = Math.sin(p.a), inp = st ? botInput(w, st) : { up: s > 0.05 || p.y > w.ground(p.x) - 110, down: s < -0.3 };
      if (p.x > 900) { delete inp.left; delete inp.right; }
      w.step(DT, inp); if (w.events.some(e => e.t === 'lowfuel')) st = st || { home: true, turn: 1 }; w.events.length = 0;
    }
    assert.ok(!p.dead && p.x <= 400 && p.fuel > 5, `${l.name}, Wind ${ph}, Rest ${p.fuel}`);
  }
});

for (const easy of [true, false]) for (const [i, l] of TOUR.levels.entries()) test(`Stadion ${i + 1} „${l.name}“ ist durchspielbar (Autopilot, ${easy ? 'Flugschüler' : 'normal'})`, () => {
  const w = new World(l, { easy }), st = {}; w.lives = 99;
  let sec = 0; while (w.phase !== 'won' && sec < 1500) { run(w, 1, x => botInput(x, st)); sec++; }
  console.log(`  ${l.name}: ${w.phase} nach ${sec}s, ${99 - w.lives} Maschinen verloren, Rest ${w.ents.filter(e => TYPES[e.type].obj).map(e => e.type + '@' + Math.round(e.x))}`);
  assert.equal(w.phase, 'won');
});
