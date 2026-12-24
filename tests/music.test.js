'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KK = globalThis.KK = globalThis.KK || {};
require('../js/music.js');
require('../js/songs.js');
const menu = Object.keys(KK.SONGS);
require('../js/zeitreise.js');
const own = Object.keys(KK.SONGS), early = Object.values(KK.SONGS).flatMap(s => Object.values(s.parts)).flatMap(p => Object.values(p.tracks)).filter(t => !KK.Music.INSTRUMENTS[t.inst]);
require('../js/variants.js');
require('../js/levels.js'); require('../js/credits.js');
const { line, comp, beat, INSTRUMENTS, BAR } = KK.Music;
const SCENES = ['map', 'scores', 'controls', 'settings', 'pause', 'won', 'lost'];

test('Musik: die Stücke des Spiels kommen ohne die Varianten aus', () => {
  assert.deepEqual(menu, ['karawane']); assert.deepEqual(own, ['karawane', 'zeitreise']); assert.equal(KK.music.song, 'karawane'); assert.deepEqual(early, []);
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
    for (const s of SCENES) assert.ok(song.scenes[s], `${s} fehlt`);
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

// Nachgebauter AudioContext: merkt sich Verbindungen, gestartete Klänge und die Ziele aller Regler
function fakeAudio() {
  const ctx = { currentTime: 0, sampleRate: 8000, state: 'running', started: [] };
  const param = () => { const p = { value: 0, goal: null }; for (const f of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues']) p[f] = () => p; p.setTargetAtTime = (v, t, tau) => { p.goal = { v, t, tau }; return p; }; return p; };
  const node = () => { const n = { to: [], connect: o => { n.to.push(o); return o; }, disconnect() { n.to = []; }, start: () => ctx.started.push(n), stop() {}, setPeriodicWave() {} }; for (const k of ['gain', 'frequency', 'detune', 'Q', 'pan', 'threshold', 'ratio', 'attack', 'release']) n[k] = param(); return n; };
  for (const f of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'StereoPanner', 'DynamicsCompressor', 'Convolver']) ctx['create' + f] = node;
  ctx.createPeriodicWave = () => ({});
  ctx.createBuffer = (c, n) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: i => d[i] }; };
  return { ctx, out: node() };
}

test('Musik: ohne Szene verstummt sofort alles, auch geplante Töne und Hall', () => {
  const { ctx, out } = KK.audio = fakeAudio();
  const reaches = (n, closed) => n === out || !(n.gain.goal && n.gain.goal.v === 0 && closed(n)) && n.to.some(o => o.to && reaches(o, closed));
  KK.music.update('map'); const notes = ctx.started.slice(); assert.ok(notes.length > 0);
  assert.ok(notes.some(n => reaches(n, () => true)), 'im Menü ist die Musik zu hören');
  ctx.currentTime = 0.1; ctx.state = 'suspended'; KK.music.update(null);
  const gates = new Set(), walk = n => { if (n.gain.goal && n.gain.goal.v === 0 && n.gain.goal.t === 0.1 && n.gain.goal.tau <= 0.01) gates.add(n); n.to.forEach(o => o.to && o !== out && walk(o)); };
  notes.forEach(walk); assert.equal(gates.size, 1, 'eine gemeinsame Sperre für alle Wege');
  assert.ok(!notes.some(n => reaches(n, g => gates.has(g))), 'kein Weg führt an der Sperre vorbei');
  ctx.state = 'running'; const count = ctx.started.length; KK.music.update(null); assert.equal(ctx.started.length, count, 'keine neuen Töne');
  ctx.currentTime = 1; KK.music.update('pause'); assert.equal([...gates][0].gain.goal.v, 1, 'im nächsten Menü ist sie wieder offen'); assert.ok(ctx.started.length > count);
});

test('Musik: der Abspann setzt an der verlangten Stelle ein und zieht nach, wenn Bild und Ton auseinanderlaufen', () => {
  const { ctx } = KK.audio = KK.audio || fakeAudio(), played = [], organ = INSTRUMENTS.organ, tick = 60 / 104 / 4;
  INSTRUMENTS.organ = (x, out, t) => played.push(t);
  try {
    const cue = at => KK.music.update('heimflug', 9, { song: 'zeitreise', at }), onGrid = start => played.every(t => { const d = (t - start) / tick; return Math.abs(d - Math.round(d)) < 0.06; });   // 6 ms Streuung sind gewollt
    ctx.state = 'running'; KK.music.update(null);             // das Abspielgerät gibt es nur einmal, es behält seinen AudioContext
    ctx.currentTime = 10; for (let i = 0; i < 40; i++) { cue(3 + i * 0.1); ctx.currentTime += 0.1; }
    assert.ok(played.length > 5); assert.ok(onGrid(7), 'das Stück hat bei 7 s begonnen'); assert.ok(played.every(t => t >= 10));
    played.length = 0; const from = ctx.currentTime; for (let i = 0; i < 40; i++) { cue(1 + i * 0.1); ctx.currentTime += 0.1; }
    assert.ok(played.length > 5); assert.ok(onGrid(from - 1), 'nach einem Sprung im Bild neu ausgerichtet');
  } finally { INSTRUMENTS.organ = organ; }
});

// Fängt alle Instrumente ab und liefert die geplanten Töne: Instrument, Zeit und Ziel des Lautstärkereglers der Spur
function listen(run) {
  const notes = [], real = { ...INSTRUMENTS }; for (const inst of Object.keys(real)) INSTRUMENTS[inst] = (x, out, t) => notes.push({ inst, t, gain: out.gain.goal });
  try { run(notes); } finally { Object.assign(INSTRUMENTS, real); }
  return notes;
}

test('Musik: jeder Teil des Abspanns beginnt mit seinem ersten Schlag, auch wenn er erst kurz vorher verlangt wird', () => {
  const { ctx } = KK.audio = KK.audio || fakeAudio(); ctx.state = 'running';
  for (const [scene, era, inst] of [['heimflug', 9, 'timp'], ['won', 4, 'cymbal']]) for (const lead of [0.2, 0.1, 0.03]) {
    KK.music.update(null); ctx.currentTime += 5; const one = ctx.currentTime + lead;
    const notes = listen(() => { for (let i = 0; i < 20; i++) { KK.music.update(scene, era, { song: 'zeitreise', at: ctx.currentTime - one }); ctx.currentTime += 0.02; } });
    const first = notes.filter(n => n.inst === inst); assert.equal(first.length, 1, `${scene}, ${lead} s vorher`); assert.ok(Math.abs(first[0].t - one) < 0.01, `${scene}: ${first[0].t - one} s neben der Eins`);
  }
});

test('Musik: im Abspann wechselt das Orchester mit dem Zeitalter, auf dem Hinweg genau auf der Eins', () => {
  const { ctx } = KK.audio = KK.audio || fakeAudio(), C = KK.credits, part = KK.SONGS.zeitreise.parts.heimflug, tick = 60 / part.bpm / 4, tracks = era => Object.values(part.tracks).filter(t => t.era === era);
  ctx.state = 'running'; KK.music.update(null); ctx.currentTime += 5; const zero = ctx.currentTime + C.INTRO;
  const notes = listen(() => { for (let t = -C.INTRO; t < C.HOME - 1; t += 1 / 60) { const c = C.cue(t); ctx.currentTime = zero + t; if (c) KK.music.update(c.scene, c.era, { song: 'zeitreise', at: c.at, eras: c.eras }); else KK.music.update(null); } }).map(n => ({ ...n, at: n.t - zero }));
  const names = list => [...new Set(list.map(n => n.inst))].sort();
  for (let k = 1; k < 10; k++) {
    const step = k * 2 * BAR, one = notes.filter(n => Math.abs(n.at - k * C.ERA) < 0.02), due = tracks(9 - k).filter(t => (!t.pass || t.pass[Math.floor(step / (part.bars * BAR)) % t.pass.length]) && t.ev.some(e => e[0] === step % t.len));
    assert.deepEqual(names(one), names(due), `Eins im Zeitalter ${9 - k}`);
    for (const n of one) assert.ok(n.gain.v > 0 && n.gain.t <= n.t - 0.015 && n.gain.tau <= 0.005, `${n.inst} ist beim ersten Schlag schon offen`);
  }
  // Auf dem Rückflug liegen die Grenzen mitten im Takt, dort wechselt es mit dem nächsten Schritt
  const back = []; for (let t = C.TURN; t < C.HOME; t += 0.001) if (C.era(t) !== C.era(t - 0.001)) back.push(t);
  assert.equal(back.length, 4);
  back.forEach((from, i) => {
    const own = names(tracks(i + 1)), old = names(tracks(i)), after = notes.filter(n => n.at > from + tick + 0.01 && n.at < (back[i + 1] || C.HOME - 1)), before = notes.filter(n => n.at < from - 0.01 && n.at > from - 0.3);
    assert.ok(after.length && names(after).every(n => own.includes(n)), `Rückflug ins Zeitalter ${i + 1}`); assert.ok(names(before).every(n => old.includes(n)), `Rückflug aus dem Zeitalter ${i}`);
  });
});
