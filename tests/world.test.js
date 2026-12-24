'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/levels.js'); require('../js/world.js'); require('../js/bot.js');
const { World, LEVELS, TYPES, FLYERS, MAX, botInput } = globalThis.KK;
const DT = 1 / 60;
const run = (w, sec, inp = {}) => { for (let i = 0; i < sec * 60; i++) { w.step(DT, typeof inp === 'function' ? inp(w) : inp); w.events.length = 0; } };
const PLAIN = { name: 'Test', width: 2600, seed: 11, amp: 14, wind: 0, items: [['house', 2000]], planes: { types: ['crow'], total: 0, max: 0 } };
const bare = (extra = {}) => new World(Object.assign({}, PLAIN, extra));
const airborne = (w, x = 1000, y = 200) => Object.assign(w.p, { ground: false, x, y, v: 110, thr: 1, a: 0, flip: 1, safe: 0 });

test('Level: Ziele liegen in der Karte und nicht auf der Startbahn', () => {
  assert.equal(LEVELS.length, 10);
  for (const l of LEVELS) {
    assert.ok(l.items.some(([t]) => TYPES[t].obj), l.name);
    for (const [t, x] of l.items) { assert.ok(TYPES[t], t); assert.ok(x > 480 && x < l.width - 40, `${l.name}: ${t}@${x}`); }
    assert.ok(l.planes.types.every(t => FLYERS[t]) && l.items.some(([t]) => t === l.planes.from), `${l.name}: Flieger`);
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

test('Rolle: von selbst, nur per Taste oder per Taste mit Netz', () => {
  const inverted = roll => { const w = new World(PLAIN, { roll }); airborne(w, 1000, 200); w.p.flip = -1; return w; };
  for (const [roll, early, late] of [[undefined, 1, 1], ['auto', 1, 1], ['quatsch', 1, 1], ['key', -1, -1], ['net', -1, 1]]) {
    const w = inverted(roll); run(w, 0.4); assert.equal(w.p.flip, early, `${roll} nach 0,4 s`); run(w, 1); assert.equal(w.p.flip, late, `${roll} nach 1,4 s`);
  }
  for (const [roll, flip] of [['auto', -1], ['key', 1], ['net', 1]]) { const w = inverted(roll); run(w, 0.1, { roll: true }); assert.equal(w.p.flip, flip, `${roll}: Taste`); }
});

test('Rolltaste: gehalten rollt sie nur einmal und kehrt den Steuersinn um', () => {
  const w = new World(PLAIN, { roll: 'key' }); airborne(w, 1000, 200); w.p.flip = -1;
  run(w, 0.1, { up: true }); assert.ok(w.p.a > 0, 'auf dem Rücken senkt ↑ die Nase');
  w.p.a = 0; run(w, 0.5, { roll: true }); assert.equal(w.p.flip, 1);
  run(w, 0.1, { up: true }); assert.ok(w.p.a < 0, 'aufrecht hebt ↑ sie');
  run(w, 0.1, { roll: true }); assert.equal(w.p.flip, -1);
});

test('Strömungsabriss nur im normalen Modus', () => {
  for (const easy of [false, true]) {
    const w = new World(Object.assign({}, PLAIN, { items: [['house', 2000]] }), { easy }); airborne(w, 1000, 200); w.p.v = 30; w.p.thr = 0; run(w, 0.1);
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
  const w = new World(Object.assign({}, PLAIN, { items: [['sheep', 900], ['house', 2000]] })); w.score = 500;
  w.explode(w.ents[0].x, w.ents[0].y, 27, 12, 'bomb'); assert.equal(w.score, 300); assert.equal(w.medals(), 2);
});

test('Stelzenpanzer kocht über und reißt Nachbarn mit', () => {
  const w = new World(Object.assign({}, PLAIN, { items: [['crab', 1000], ['rhomb', 1035], ['house', 2000]] }));
  w.damageEnt(w.ents[0], 15, 'gun'); assert.ok(w.ents[0].boil > 0); run(w, 3);
  assert.deepEqual(w.ents.map(e => e.type), ['house']);
});

test('Chronosaurier: Treffer auf den Kern im Rücken wirken stärker', () => {
  const w = new World(Object.assign({}, PLAIN, { items: [['chrono', 1000]] })), b = w.ents[0];
  w.explode(b.x + 45, b.y, 27, 12, 'bomb'); const side = b.max - b.hp; w.explode(b.x, b.y - b.h, 27, 12, 'bomb');
  assert.ok(b.max - b.hp - side > side * 2);
});

test('Ohne Startplatz kommen keine Flieger mehr', () => {
  const planes = { types: ['crow'], total: 3, max: 1, from: 'hangar' }, w = new World(Object.assign({}, PLAIN, { planes, items: [['hangar', 1500], ['house', 2000]] })); airborne(w, 700, 150);
  w.crowTimer = 0; run(w, 0.1); assert.equal(w.crows.length, 1);
  w.crows = []; w.ents[0].hp = 0; w.crowTimer = 0; run(w, 1); assert.equal(w.crows.length, 0);
});

test('Schirmturm schützt seine Umgebung, aber nicht sich selbst', () => {
  const w = new World(Object.assign({}, PLAIN, { items: [['shield', 1000], ['pod', 1060], ['pod', 1400]] })), [tower, near, far] = w.ents;
  w.damageEnt(near, 99, 'bomb'); w.damageEnt(far, 99, 'bomb'); assert.equal(near.hp, near.max); assert.equal(far.hp, 0);
  w.damageEnt(tower, 99, 'bomb'); w.damageEnt(near, 99, 'bomb'); assert.equal(near.hp, 0);
});

test('Ohne Radarkuppel bleiben Lenkraketen aus', () => {
  for (const radar of [true, false]) {
    const w = new World(Object.assign({}, PLAIN, { items: [['sam', 1000], ['radome', 2300]] })); if (!radar) w.ents[1].hp = 0;
    let n = 0; for (let i = 0; i < 480; i++) { Object.assign(w.p, { ground: false, x: 900, y: 200, safe: 9 }); w.step(DT, {}); n = Math.max(n, w.rockets.length); }
    assert.equal(n > 0, radar);
  }
});

test('Mit dem letzten Rechenzentrum stürzt der Drohnenschwarm ab', () => {
  const planes = { types: ['drone'], total: 9, max: 4, from: 'data', every: 0.2 }, w = new World(Object.assign({}, PLAIN, { planes, items: [['data', 1500], ['house', 2000]] }));
  airborne(w, 700, 150); w.crowTimer = 0; w.p.safe = 99; run(w, 2); assert.ok(w.crows.length > 1);
  w.damageEnt(w.ents[0], 99, 'bomb'); run(w, 0.1); assert.equal(w.crows.length, 0);
});

test('Elefant läuft ohne Turm friedlich davon', () => {
  const w = new World(Object.assign({}, PLAIN, { items: [['elephant', 1000], ['house', 2000]] }));
  w.explode(1000, w.ground(1000) - 20, 27, 12, 'bomb'); run(w, 1);
  assert.ok(w.ents.some(e => e.type === 'elefree')); assert.equal(w.animalsHit, 0); assert.equal(w.targetsLeft, 1);
});

test('Vulkan wirft nur Brocken, wenn das Flugzeug in der Nähe ist', () => {
  const w = bare({ volcano: { x: 1300 } }); run(w, 6); assert.equal(w.rocks.length, 0);
  let n = 0; for (let i = 0; i < 480; i++) { Object.assign(w.p, { ground: false, x: 1000, y: 200, safe: 9 }); w.step(DT, {}); n = Math.max(n, w.rocks.length); } assert.ok(n > 0);
});

test('Sieg erst nach der Landung', () => {
  const w = bare(); w.damageEnt(w.ents[0], 99); airborne(w, 1000, 200); run(w, 0.1); assert.equal(w.phase, 'return');
  airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1 }); run(w, 7); assert.equal(w.phase, 'won');
});

test('Absturz nach dem letzten Ziel ist kein Sieg, erst Start und Landung zählen', () => {
  const crash = w => { airborne(w, 1000, 340); w.p.a = 1.2; };
  const w = bare(); w.damageEnt(w.ents[0], 99); crash(w); let hints = 0;
  for (let i = 0; i < 240; i++) { w.step(DT, {}); hints += w.events.filter(e => e.t === 'again').length; w.events.length = 0; }
  assert.deepEqual([w.phase, w.lives, w.p.ground, hints], ['return', 2, true, 1]);
  run(w, 3, { right: true }); assert.equal(w.p.ground, false); assert.equal(w.phase, 'return');
  airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1 }); run(w, 7); assert.equal(w.phase, 'won');
  const l = bare(); l.damageEnt(l.ents[0], 99); l.lives = 1; crash(l); run(l, 4); assert.equal(l.phase, 'lost');
});

test('Letztes Ziel explodiert erst nach dem Neustart am Boden: Hinweis auf den nötigen Start', () => {
  const w = bare({ items: [['loco', 2000]] }), loco = w.ents[0], seen = [];
  w.damageEnt(loco, loco.hp * 0.9); assert.ok(loco.boil > 0); airborne(w, 1000, 340); w.crash();
  for (let i = 0; i < 300; i++) { w.step(DT, {}); seen.push(...w.events.filter(e => e.t === 'allclear' || e.t === 'again').map(e => [e.t, e.parked])); w.events.length = 0; }
  assert.deepEqual(seen, [['allclear', true]]); assert.deepEqual([w.phase, w.p.ground], ['return', true]);
  run(w, 3, { right: true }); assert.equal(w.p.ground, false); assert.equal(w.phase, 'return');
  airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1 }); run(w, 7); assert.equal(w.phase, 'won');
  const air = bare(); air.damageEnt(air.ents[0], 99); airborne(air); air.step(DT, {});
  assert.deepEqual(air.events.filter(e => e.t === 'allclear').map(e => e.parked), [false]);
});

test('Flak trifft im Dunkeln schlecht, auch wenn alle Lampen zerstört sind', () => {
  const spread = (items, spotted, kill) => {
    const w = new World(Object.assign({}, PLAIN, { items: [['flak17', 1000], ...items, ['house', 2000]] })), errs = new Set(), fire = w.fire;
    w.fire = function (e, err) { errs.add(err / e.T.err); return fire.call(this, e, err); };
    if (kill) for (const e of w.ents) if (e.kind === 'light') e.hp = 0;
    for (let i = 0; i < 480; i++) { Object.assign(w.p, { ground: false, x: 940, y: w.ground(1000) - 120, a: 0, v: 110, safe: 9, spotted }); w.step(DT, {}); }
    return [...errs].map(Math.round);
  };
  assert.deepEqual(spread([], 0), [1]);                          // Tag: kein Scheinwerfer im Level
  assert.deepEqual(spread([['search', 2300]], 0), [3]);          // dunkel, Lampe weit weg
  assert.deepEqual(spread([['search', 2300]], 0.5), [1]);        // im Lichtkegel
  assert.deepEqual(spread([['search', 1100]], 0, true), [3]);    // letzte Lampe zerstört
});

test('Leerer Tank: auch Flugschüler gleiten nur noch, können aber auf der Bahn landen', () => {
  for (const easy of [false, true]) {
    const w = new World(PLAIN, { easy }); airborne(w, 1000, 200); Object.assign(w.p, { fuel: 0, thr: 0, a: -0.25 }); run(w, 15);
    assert.equal(w.lives, 2, `easy ${easy}`);
    airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1, fuel: 0, dead: false }); run(w, 8);
    assert.deepEqual([w.lives, w.p.ground, w.p.fuel], [2, true, MAX.fuel], `easy ${easy}`);
  }
  const w = new World(PLAIN, { easy: true }); airborne(w, 1000, 200); Object.assign(w.p, { v: 30, thr: 0 }); w.step(DT, {}); assert.equal(w.p.v, 58);
});

test('Knapper Treibstoff wird je Tankfüllung einmal gemeldet', () => {
  const w = bare(); airborne(w, 600, 200); w.p.fuel = 25.5; let n = 0;
  for (let i = 0; i < 180; i++) { w.step(DT, {}); n += w.events.filter(e => e.t === 'lowfuel').length; w.events.length = 0; }
  assert.equal(n, 1);
});

test('Treibstoffwarnung kommt früh genug für den Heimflug mit Vollgas', () => {
  for (const l of LEVELS) for (let ph = 0; ph < 5; ph++) {
    const far = Math.max(...l.items.map(([, x]) => x)), w = new World(Object.assign({}, l, { items: [], flocks: 0, volcano: null, planes: PLAIN.planes }), {}), p = w.p;
    airborne(w, far, 130); w.t = ph * 4.2; p.fuel = w.lowFuel + 0.5; let st = null, warned = 0;
    for (let i = 0; i < 60 * 60 && !p.dead && !(st && p.x <= 400); i++) {
      const s = Math.sin(p.a), inp = st ? botInput(w, st) : { up: s > 0.05 || p.y > w.ground(p.x) - 110, down: s < -0.3 };
      if (p.x > 900) { delete inp.left; delete inp.right; }        // Vollgas bis kurz vor der Bahn
      w.step(DT, inp);
      if (w.events.some(e => e.t === 'lowfuel')) { warned++; st = st || { home: true, turn: 1 }; }
      w.events.length = 0;
    }
    assert.deepEqual([warned, p.dead, p.x <= 400, p.fuel > 5], [1, false, true, true], `${l.name}, Wind ${ph}, Rest ${p.fuel}`);
  }
});

test('Treibstoffwarnung: nach dem Auftanken und nach einem Absturz wieder scharf', () => {
  const w = bare(), low = () => { airborne(w, 600, 200); w.p.fuel = 24; let n = 0; for (let i = 0; i < 60; i++) { w.step(DT, {}); n += w.events.filter(e => e.t === 'lowfuel').length; w.events.length = 0; } return n; };
  assert.deepEqual([low(), low()], [1, 0]);
  airborne(w, 300, w.ground(300) - 12); Object.assign(w.p, { v: 70, thr: 0, a: 0.1 }); run(w, 8); assert.equal(w.p.fuel, MAX.fuel); assert.equal(low(), 1);
  w.crash(); run(w, 3); assert.equal(low(), 1);
});

const parked = (over = {}, x = 300, a = 0) => { const w = bare(); Object.assign(w.p, { x, y: w.ground(x) - 7, a, flip: a ? -1 : 1, v: 0, thr: 0, ground: true, landed: true }, over); return w; };
const until = (w, ok, sec = 20, inp = {}) => { for (let i = 0; i < sec * 60; i++) { if (ok()) return i / 60; run(w, 1 / 60, inp); } return Infinity; };
const crewOut = w => w.crew.men.filter(m => m.st !== 'in').map(m => m.role);

test('Bodencrew: lädt erst, wenn sie am Flugzeug steht, und geht danach zurück ins Häuschen', () => {
  for (const x of [80, 100, 250, 420]) for (const a of [0, Math.PI]) {
    const w = parked({ fuel: 10, ammo: 0, bombs: 0, hull: 20 }, x, a), at = `x ${x}, Winkel ${a}`;
    run(w, 0.4); assert.deepEqual([w.p.fuel, w.p.ammo, w.p.bombs, w.p.hull], [10, 0, 0, 20], at);
    const t = until(w, () => w.p.fuel === MAX.fuel && w.p.ammo === MAX.ammo && w.p.bombs === MAX.bombs && w.p.hull === MAX.hull);
    assert.ok(t < 7, `${at}: ${t} s`); assert.ok(w.crew.busy, at);
    assert.ok(until(w, () => !crewOut(w).length) < 7, at); assert.equal(w.crew.busy, false, at);
  }
});

test('Bodencrew: es kommt nur, wer gebraucht wird', () => {
  const w = parked(); run(w, 2); assert.deepEqual(crewOut(w), []); assert.equal(w.crew.busy, false);
  const roll = parked({ fuel: MAX.fuel - 0.5 }); run(roll, 2); assert.deepEqual(crewOut(roll), []);
  const b = parked({ bombs: 3 }); run(b, 1); assert.deepEqual(crewOut(b), ['bomb']);
});

test('Bodencrew: wer vorher losfliegt, behält was schon an Bord ist', () => {
  const w = parked({ fuel: 10, ammo: 0, bombs: 0, hull: 20 }, 200); until(w, () => w.p.bombs >= 4.5);
  run(w, 0.4, { right: true }); const { ammo, bombs } = w.p;
  assert.ok(bombs >= 4 && bombs < MAX.bombs && ammo > 0 && ammo < MAX.ammo && Number.isInteger(bombs) && Number.isInteger(ammo));
  assert.equal(w.crew.busy, false); assert.ok(w.crew.men.some(m => m.panic));
  run(w, 2.5, { right: true, up: false }); assert.equal(w.p.ground, false); assert.deepEqual([w.p.bombs, w.p.ammo], [bombs, ammo]);
  run(w, 5); assert.deepEqual(crewOut(w), []);
});

test('Letzte Landung: die Crew jubelt, erst dann ist das Level gewonnen', () => {
  for (const x of [90, 400]) {
    const w = parked({ hull: 20 }, x); w.damageEnt(w.ents[0], 99); w.phase = 'return'; run(w, 0.1); assert.equal(w.phase, 'cheer');
    run(w, 1.5, { right: true, up: true }); assert.deepEqual([w.phase, w.p.v, w.p.ground], ['cheer', 0, true]);     // die Steuerung ruht
    const t = until(w, () => w.phase === 'won'); assert.ok(t < 4, `${t} s`); assert.ok(w.crew.men.every(m => m.st === 'work')); assert.equal(w.p.hull, 20);
  }
});

for (const [i, l] of LEVELS.entries()) test(`Level ${i + 1} „${l.name}“ ist durchspielbar (Autopilot, Flugschüler)`, () => {
  const w = new World(l, { easy: true }), st = {}; w.lives = 99;
  let sec = 0; while (w.phase !== 'won' && sec < 1500) { run(w, 1, x => botInput(x, st)); sec++; }
  console.log(`  ${l.name}: ${w.phase} nach ${sec}s, ${99 - w.lives} Maschinen verloren, Rest ${w.ents.filter(e => TYPES[e.type].obj).map(e => e.type + '@' + Math.round(e.x))}`);
  assert.equal(w.phase, 'won');
});
