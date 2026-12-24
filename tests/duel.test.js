'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/levels.js'); require('../js/world.js'); require('../js/duel.js');
const { Duel, World, LEVELS, SKILLS, MAX } = globalThis.KK;
const DT = 1 / 60;
const two = (extra = {}) => { const w = new Duel({ bots: [null, null], ...extra }); w.pilots.forEach(p => { p.safe = 0; }); return w; };
const put = (p, x, y, a = 0) => Object.assign(p, { x, y, a, flip: Math.cos(a) >= 0 ? 1 : -1, v: 110, thr: 1, safe: 0 });
const log = [];
const run = (w, sec, inputs = [{}, {}]) => { log.length = 0; for (let i = 0; i < sec * 60 && w.phase === 'fight'; i++) { w.step(DT, inputs); log.push(...w.events.splice(0)); } return log; };
const shoot = (w, i) => { while (!w.pilots[i].falling) w.damage(i); };

test('Arena: alle Zeitalter ohne Bahn, Ziele und Tiere', () => {
  LEVELS.forEach((l, era) => {
    const w = two({ era }); assert.equal(w.level.scenery, l.scenery); assert.equal(w.runway, false); assert.equal(w.ents.length, 0);
    assert.ok(Math.min(...w.h) > 300, l.name); for (const p of w.pilots) assert.ok(p.y < w.ground(p.x) - 100, l.name);
  });
  assert.equal(new World(LEVELS[0]).runway, true);
});

test('Jeder Pilot folgt nur seinen eigenen Eingaben', () => {
  const w = two(), [a, b] = w.pilots; run(w, 0.4, [{ up: true }, {}]);
  assert.ok(Math.sin(a.a) < -0.5); assert.ok(Math.abs(Math.sin(b.a)) < 0.01); assert.ok(a.x > 130 && b.x < w.width - 130);
  run(w, 0.3, [{}, { fire: true }]); assert.deepEqual(w.stats.map(s => s.shots > 0), [false, true]);
});

test('MG trifft den Gegner und nie den Schützen, die Munition geht nicht aus', () => {
  const w = two(), [a, b] = w.pilots; put(a, 300, 150); put(b, 420, 150);
  run(w, 0.8, [{ fire: true }, {}]); assert.ok(b.hull < MAX.hull); assert.equal(a.hull, MAX.hull); assert.ok(w.stats[0].hits > 0); assert.equal(w.stats[1].hits, 0);
  assert.ok(a.ammo >= MAX.ammo - 1);
});

test('Nach dem Neustart ist ein Pilot kurz unverwundbar', () => {
  const w = two(), [a, b] = w.pilots; put(a, 300, 150); put(b, 380, 150); b.safe = 5; run(w, 0.7, [{ fire: true }, {}]); assert.equal(b.hull, MAX.hull);
});

test('Ein Abschuss zählt einmal, danach startet der Pilot mit heilem Rumpf neu', () => {
  const w = two(); shoot(w, 1); const kills = run(w, 8, [{}, {}]).filter(e => e.t === 'kill');
  assert.equal(kills.filter(e => e.by === 0 && !e.self).length, 1); assert.ok(w.pilots[1].hull > 0);
  assert.equal(w.stats[1].falls, 0);
});

test('Wer ohne Treffer abstürzt, schenkt dem Gegner den Punkt', () => {
  const w = two(), [a] = w.pilots; put(a, 300, w.ground(300) - 30, 1.2); const e = run(w, 0.6).find(o => o.t === 'kill');
  assert.deepEqual([e.by, e.self], [1, true]); assert.deepEqual(w.wins, [0, 1]); assert.equal(w.stats[0].falls, 1);
});

test('Auch flaches Aufsetzen ist ein Absturz, denn es gibt keine Bahn', () => {
  const w = two(), [a] = w.pilots; put(a, 250, w.ground(250) - 10, 0.1); a.v = 80; run(w, 0.8); assert.equal(a.dead, true); assert.equal(a.ground, false);
});

test('Zusammenstoß zerlegt beide und bringt keinen Punkt', () => {
  const w = two(), [a, b] = w.pilots; put(a, 500, 150); put(b, 540, 150, Math.PI); const e = run(w, 0.5);
  assert.ok(a.dead && b.dead); assert.ok(e.some(o => o.t === 'ram')); assert.deepEqual(w.wins, [0, 0]);
  run(w, 2.5); assert.ok(!a.dead && !b.dead);
});

test('Sieg nach goal Abschüssen: das Bild läuft kurz weiter, dann steht das Ergebnis', () => {
  for (const [bots, loser, phase] of [[[null, 'leicht'], 1, 'won'], [[null, 'leicht'], 0, 'lost'], [[null, null], 0, 'won']]) {
    const w = new Duel({ bots, goal: 3 }); w.wins[1 - loser] = 2; shoot(w, loser); w.step(DT, [{}, {}]);
    assert.equal(w.winner, 1 - loser); assert.equal(w.phase, 'fight'); run(w, 5); assert.equal(w.phase, phase); assert.equal(w.wins[1 - loser], 3);
  }
});

test('Flugschüler: Hilfe nur für Menschen, halber Schaden nur gegen den Computer', () => {
  const loss = (opts, i) => { const w = new Duel({ easy: true, ...opts }); w.damage(i); return MAX.hull - w.pilots[i].hull; };
  const full = loss({ bots: [null, null] }, 0); assert.equal(loss({ bots: [null, null] }, 1), full);
  assert.equal(loss({ bots: [null, 'mittel'] }, 0), full / 2); assert.equal(loss({ bots: [null, 'mittel'] }, 1), full);
  const w = new Duel({ easy: true, bots: [null, 'mittel'] }), [a] = w.pilots; put(a, 300, 150); a.v = 30; a.thr = 0; run(w, 0.1); assert.equal(a.stalled, false);
});

test('Rolltaste gilt für Menschen, der Computer richtet sich immer von selbst auf', () => {
  const w = new Duel({ roll: 'key', bots: [null, null] }); w.pilots.forEach(p => { put(p, 500, 150); p.flip = -1; }); w.pilots[1].y = 260;
  run(w, 0.5); assert.deepEqual(w.pilots.map(p => p.flip), [-1, -1]); run(w, 0.05, [{ roll: true }, {}]); assert.deepEqual(w.pilots.map(p => p.flip), [1, -1]);
  let auto = null; const b = new Duel({ roll: 'key', bots: [null, 'mittel'] }); b.as(1, () => { auto = b.rolls; }); assert.equal(auto.key, false); b.as(0, () => { auto = b.rolls; }); assert.equal(auto.key, true);
});

test('Computer: stärkere Stufen gewinnen, stürzen nicht ab und rammen selten', () => {
  const names = Object.keys(SKILLS); assert.deepEqual(names, ['leicht', 'mittel', 'schwer']);
  for (const [weak, strong] of [[0, 1], [1, 2]]) {
    let won = 0, rams = 0, falls = 0, t = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const side = seed % 2, bots = side ? [names[strong], names[weak]] : [names[weak], names[strong]], w = new Duel({ bots, seed, era: seed % 10 });
      rams += run(w, 300).filter(e => e.t === 'ram').length; won += w.winner === 1 - side; falls += w.stats[0].falls + w.stats[1].falls; t += w.t;
    }
    assert.ok(won >= 9, `${names[strong]} gewinnt nur ${won} von 12`); assert.equal(falls, 0); assert.ok(rams / t * 60 < 0.8, `${rams} Zusammenstöße in ${Math.round(t)} s`);
  }
});

test('Beide im selben Schritt abgeschossen: beide Punkte zählen, bei Gleichstand am Ziel geht es weiter', () => {
  const both = wins => { const w = two({ goal: 3 }); w.wins = wins; shoot(w, 0); shoot(w, 1); w.step(DT, [{}, {}]); return w; };
  for (const [wins, winner] of [[[2, 1], 0], [[1, 2], 1], [[1, 1], null]]) { const w = both(wins); assert.equal(w.winner, winner); assert.ok(!w.events.some(e => e.t === 'tie')); }
  for (const loser of [0, 1]) {
    const w = both([2, 2]); assert.deepEqual(w.wins, [3, 3]); assert.equal(w.winner, null);
    assert.equal(run(w, 4).filter(e => e.t === 'tie').length, 1); assert.equal(w.phase, 'fight');   // die Meldung kommt nur einmal
    w.pilots.forEach((p, i) => put(p, 300 + i * 300, 150)); shoot(w, loser); w.step(DT, [{}, {}]); assert.equal(w.winner, 1 - loser);
    shoot(w, 1 - loser); w.step(DT, [{}, {}]); assert.equal(w.winner, 1 - loser); assert.equal(w.wins[loser], 3);
  }
});
