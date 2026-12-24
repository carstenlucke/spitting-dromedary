'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KK = globalThis.KK = globalThis.KK || {};
require('../js/music.js');
require('../js/songs.js');
const own = Object.keys(KK.SONGS), early = Object.values(KK.SONGS.karawane.parts).flatMap(p => Object.values(p.tracks)).filter(t => !KK.Music.INSTRUMENTS[t.inst]);
require('../js/variants.js');
const { line, comp, beat, INSTRUMENTS, BAR } = KK.Music;
const SCENES = ['map', 'scores', 'controls', 'settings', 'pause', 'won', 'lost'];

test('Musik: das Stück des Spiels kommt ohne die Varianten aus', () => {
  assert.deepEqual(own, ['karawane']); assert.equal(KK.music.song, 'karawane'); assert.deepEqual(early, []);
  assert.deepEqual(Object.keys(KK.SONGS), ['karawane', 'zeitreise', 'flugwetter']);
});

test('Musik: Noten, Akkorde und Schläge werden richtig gelesen', () => {
  assert.deepEqual(line('a4 -.2 c5.3', { grid: 1 }), { ev: [[0, 1, [69], 1, null], [3, 3, [72], 0.8, 69]], len: 6 });
  assert.deepEqual(comp('Dm,A7', '1___1___', { base: 50 }).ev.map(e => e.slice(0, 3)), [[0, 8, [50]], [8, 8, [57]]]);
  assert.deepEqual(comp('D,A', 'C_______', { base: 50 }).ev.map(e => [e[0], e[1]]), [[0, 8], [8, 8]], 'gehaltene Akkorde wechseln mit');
  assert.equal(beat('x...o...........').ev.length, 2);
  assert.throws(() => line('h4'), /Note/); assert.throws(() => comp('Dfoo', '1.......'), /Akkord/); assert.throws(() => beat('x..'), /Schlag/);
});

for (const [name, song] of Object.entries(KK.SONGS)) {
  test(`Musik ${name}: jedes Menü hat eine Fassung, die auch erklingt`, () => {
    assert.deepEqual(Object.keys(song.scenes).sort(), [...SCENES].sort());
    for (const [id, sc] of Object.entries(song.scenes)) {
      const part = song.parts[sc.part]; assert.ok(part, `${id}: Teil ${sc.part}`);
      if (sc.mix) for (const k of Object.keys(sc.mix)) assert.ok(k === '*' || part.tracks[k] || Object.values(part.tracks).some(t => t.role === k), `${id}: Rolle ${k} gibt es nicht`);
      assert.ok(sc.trim.length === 1 || sc.trim.length === 10, `${id}: Abgleich`);
    }
  });
  test(`Musik ${name}: kein Spurname verdeckt eine fremde Rolle`, () => {
    for (const [p, part] of Object.entries(song.parts)) for (const [id, t] of Object.entries(part.tracks))
      assert.ok(id === t.role || !Object.values(part.tracks).some(o => o.role === id), `${p}: Spur ${id} hat die Rolle ${t.role}`);
  });
  test(`Musik ${name}: alle Spuren gehen in der Schleife auf`, () => {
    for (const [p, part] of Object.entries(song.parts)) for (const [id, t] of Object.entries(part.tracks)) {
      assert.equal((part.bars * BAR) % t.len, 0, `${p} ${id}: Länge ${t.len}`); assert.ok(INSTRUMENTS[t.inst], `${p} ${id}: Instrument ${t.inst}`);
    }
  });
}
