/* Weitere Menümusik zum Ausprobieren, im Spiel nicht aktiv. main.js lädt diese Datei nur mit
   index.html?musik=zeitreise   eine Melodie, zehn Besetzungen: Das Orchester wechselt mit dem gewählten Level
   index.html?musik=flugwetter  Wind, Flächen und Harfe, ohne Ohrwurm */
(function (root) {
  'use strict';
  const KK = root.KK, { line, comp, beat, track, KEYER, IDLE, INSTRUMENTS: I, tools } = KK.Music;
  const { hz, wave, G, F, osc, hiss, hold, hit, vibrato, pluck, thud, puff } = tools;
  const rep = (s, n) => Array(n).fill(s).join(' ');

  // ---------- Instrumente, die nur hier vorkommen ----------
  Object.assign(I, {
    whistle(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.035, v * 0.5, 0.85, dur * 0.92, 0.09), f = hz(m), o = osc(x, g, t, e, f), h = G(x, g); h.gain.value = 0.05; const o2 = osc(x, h, t, e, f * 2); for (const q of [o, o2]) { q.detune.setValueAtTime(-70, t); q.detune.linearRampToValueAtTime(0, t + 0.05); } vibrato(x, [o], t, e, 5.6, 16); const b = G(x, g); b.gain.value = 0.5; hiss(x, F(x, b, 'bandpass', f, 18), t, e); },
    tuba(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.018, v * 0.75, 0.45, dur * 0.8, 0.09), f = hz(m), l = F(x, g, 'lowpass', f * 6, 1); l.frequency.setTargetAtTime(f * 2.6, t + 0.03, 0.08); osc(x, l, t, e, f, 'sawtooth'); osc(x, l, t, e, f, 'triangle', 5); },
    horn(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.09, v * 0.45, 0.8, dur, 0.25), f = hz(m), l = F(x, g, 'lowpass', f * 1.5, 0.8); l.frequency.setTargetAtTime(f * 4, t, 0.12); osc(x, l, t, e, f, 'sawtooth'); osc(x, l, t, e, f, 'sawtooth', 7); },
    brass(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.025, v * 0.3, 0.75, dur * 0.88, 0.08), f = hz(m), l = F(x, g, 'lowpass', f * 2, 0.9); l.frequency.setTargetAtTime(f * 7, t, 0.03); const a = osc(x, l, t, e, f, 'sawtooth'), b = osc(x, l, t, e, f, 'sawtooth', 9); vibrato(x, [a, b], t, e, 5.2, 9, 0.25); },
    muted(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.03, v * 0.75, 0.8, dur * 0.95, 0.1), f = hz(m), h = F(x, g, 'highpass', 450), b = F(x, h, 'bandpass', 900, 1.3); b.frequency.setTargetAtTime(1750, t, 0.08); const o = osc(x, b, t, e, f, 'sawtooth', -40); o.detune.linearRampToValueAtTime(0, t + 0.06); vibrato(x, [o], t, e, 5.4, 20, 0.2); },
    accordion(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.03, v * 0.16, 0.9, dur * 0.9, 0.07), f = hz(m), l = F(x, g, 'lowpass', 2600, 0.6); osc(x, l, t, e, f, 'sawtooth', -9); osc(x, l, t, e, f, 'square', 9); osc(x, l, t, e, f * 2, 'sawtooth', 3); },
    calliope(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.012, v * 0.28, 0.9, dur * 0.8, 0.05), f = hz(m), w = wave(x, 'cal', [1, 0.12, 0.42, 0.04, 0.16, 0, 0.05]); osc(x, g, t, e, f, w, -7); osc(x, g, t, e, f, w, 8); const c = G(x, out), ce = hit(c, t, v * 0.35, 0.05); hiss(x, F(x, c, 'bandpass', f * 2, 3), t, ce); },
    recorder(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.03, v * 0.4, 0.92, dur * 0.9, 0.06), f = hz(m), o = osc(x, g, t, e, f, wave(x, 'rec', [1, 0.06, 0.2, 0.02, 0.06])); vibrato(x, [o], t, e, 5, 9, 0.25); const b = G(x, g); b.gain.value = 0.25; hiss(x, F(x, b, 'bandpass', f * 3, 3), t, e); },
    lute: pluck(0.55, 1.6),
    banjo: pluck(0.95, 0.45, 900),
    harp: pluck(0.35, 2.6),
    piano(x, out, t, m, dur, v) {
      const f = hz(m), d = Math.max(0.5, 3.2 - (m - 40) * 0.045), g = G(x, out), l = F(x, g, 'lowpass', 1400 + v * 2600 + f, 0.5), w = wave(x, 'pno', [1, 0.62, 0.38, 0.27, 0.16, 0.1, 0.04, 0.06, 0.04, 0.03]), p = g.gain, off = t + dur * 0.95;
      p.setValueAtTime(0, t); p.linearRampToValueAtTime(v * 0.42, t + 0.004); p.setTargetAtTime(v * 0.17, t + 0.004, 0.09); p.setTargetAtTime(0, Math.min(off, t + d), off < t + d ? 0.05 : 0.3);
      l.frequency.setTargetAtTime(700 + f * 1.6, t + 0.01, 0.25); const e = Math.min(off, t + d) + 0.45; osc(x, l, t, e, f, w, -6); osc(x, l, t, e, f, w, 7);
      const c = G(x, out), ce = hit(c, t, v * 0.05, 0.03); hiss(x, F(x, c, 'bandpass', 2200, 1), t, ce);
    },
    bell(x, out, t, m, dur, v) { const f = hz(m), g = G(x, out), e = hit(g, t, v * 0.4, 2.4), c = osc(x, g, t, e, f), mg = x.createGain(); mg.gain.setValueAtTime(f * 1.8, t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + 1.2); mg.connect(c.frequency); osc(x, mg, t, e, f * 3.51); },
    celesta(x, out, t, m, dur, v) { const f = hz(m), g = G(x, out), e = hit(g, t, v * 0.42, 1.5); osc(x, g, t, e, f); const h = G(x, out), he = hit(h, t, v * 0.12, 0.35); osc(x, h, t, he, f * 4); },
    log(x, out, t, m, dur, v) { const f = hz(m), g = G(x, out), e = hit(g, t, v * 0.75, 0.42), o = osc(x, g, t, e, f * 1.04); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); const h = G(x, out), he = hit(h, t, v * 0.25, 0.09); osc(x, h, t, he, f * 2.76); const c = G(x, out), ce = hit(c, t, v * 0.22, 0.02); hiss(x, F(x, c, 'bandpass', 1300, 1.2), t, ce); },
    bass(x, out, t, m, dur, v) { const f = hz(m), g = G(x, out), p = g.gain, off = t + dur * 0.9; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v * 0.85, t + 0.008); p.setTargetAtTime(v * 0.28, t + 0.01, 0.16); p.setTargetAtTime(0, off, 0.04); const l = F(x, g, 'lowpass', 900, 0.8); l.frequency.setTargetAtTime(260, t, 0.1); osc(x, l, t, off + 0.3, f, 'triangle'); osc(x, l, t, off + 0.3, f, 'sawtooth', 4); },
    synbass(x, out, t, m, dur, v) { const f = hz(m), g = G(x, out), e = hold(g, t, 0.005, v * 0.5, 0.6, dur * 0.7, 0.05), l = F(x, g, 'lowpass', 1500, 5); l.frequency.setTargetAtTime(280, t, 0.06); osc(x, l, t, e, f, 'sawtooth'); osc(x, l, t, e, f, 'square', -8); },
    sub(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.03, v * 0.6, 0.85, dur, 0.15); osc(x, g, t, e, hz(m), 'triangle'); },
    lead80(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.012, v * 0.24, 0.75, dur * 0.92, 0.12), f = hz(m), l = F(x, g, 'lowpass', 4200, 1.5); l.frequency.setTargetAtTime(2100, t, 0.18); const o = [osc(x, l, t, e, f, 'sawtooth', -8), osc(x, l, t, e, f, 'sawtooth', 8), osc(x, l, t, e, f / 2, 'square')]; vibrato(x, o, t, e, 5.5, 12, 0.25); },
    buzz(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.008, v * 0.32, 0.8, dur * 0.9, 0.08), tr = x.createGain(), l = F(x, tr, 'bandpass', 1900, 0.7), f = hz(m); tr.gain.value = 0.6; tr.connect(g); const k = x.createGain(); k.gain.value = 0.4; k.connect(tr.gain); osc(x, k, t, e, 27, 'square'); osc(x, l, t, e, f, 'sawtooth', -14); osc(x, l, t, e, f, 'sawtooth', 14); },
    pulse(x, out, t, m, dur, v) { const g = G(x, out), e = hit(g, t, v * 0.2, Math.max(0.09, dur * 1.1)); osc(x, F(x, g, 'lowpass', 3400), t, e, hz(m), 'square'); },
    organ(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.04, v * 0.2, 0.95, dur * 0.97, 0.25), w = wave(x, 'org', [1, 0.8, 0.5, 0.55, 0.12, 0.35, 0.04, 0.3, 0, 0, 0, 0.12]), f = hz(m); osc(x, g, t, e, f, w, -3); osc(x, g, t, e, f, w, 4); },
    theremin(x, out, t, m, dur, v, prev) { const g = G(x, out), e = hold(g, t, 0.07, v * 0.42, 0.95, dur, 0.2), o = osc(x, g, t, e, hz(prev || m)), o2g = G(x, g); o2g.gain.value = 0.16; const o2 = osc(x, o2g, t, e, hz(prev || m) * 2); o.frequency.setTargetAtTime(hz(m), t, 0.035); o2.frequency.setTargetAtTime(hz(m) * 2, t, 0.035); vibrato(x, [o, o2], t, e, 6.1, 34, 0.05); },
    kick: thud(150, 46, 0.26, 0.25),
    timp: thud(98, 73, 1.1, 0.1),
    bigdrum: thud(92, 52, 0.55, 0.12),
    snare(x, out, t, m, dur, v) { puff('highpass', 1400, 0.7, 0.13, 0.4)(x, out, t, m, dur, v); thud(230, 170, 0.09)(x, out, t, m, dur, v * 0.35); },
    gated(x, out, t, m, dur, v) { const g = x.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.42, t); g.gain.setTargetAtTime(v * 0.25, t, 0.05); g.gain.setValueAtTime(v * 0.2, t + 0.17); g.gain.linearRampToValueAtTime(0, t + 0.19); hiss(x, F(x, g, 'bandpass', 1500, 0.5), t, t + 0.2); thud(210, 150, 0.14)(x, out, t, m, dur, v * 0.5); },
    brush: puff('bandpass', 4200, 0.6, 0.16, 0.4),
    hat: puff('highpass', 7500, 0.7, 0.05, 0.35),
    ride: puff('highpass', 6200, 0.7, 0.22, 0.2),
    shaker: puff('bandpass', 5600, 1.2, 0.08, 0.5),
    steam: puff('bandpass', 2300, 0.7, 0.2, 0.45),
    clank(x, out, t, m, dur, v) { for (const [f, a, d] of [[523, 0.16, 0.3], [1187, 0.12, 0.22], [1911, 0.1, 0.14], [2903, 0.07, 0.08]]) { const g = G(x, out), e = hit(g, t, v * a, d); osc(x, g, t, e, f, 'triangle'); } },
    cymbal: puff('highpass', 5200, 0.6, 1.3, 0.3),
    tick(x, out, t, m, dur, v) { puff('bandpass', v > 0.7 ? 3100 : 2200, 6, 0.03, 2.2)(x, out, t, m, dur, 1); },
    wind(x, out, t, m, dur, v) { const g = G(x, out), p = g.gain, e = t + dur * 1.5; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v * (0.35 + Math.random() * 0.3), t + dur * 0.6); p.linearRampToValueAtTime(0, e); const f = F(x, g, 'bandpass', 260 + Math.random() * 160, 1.1); f.frequency.linearRampToValueAtTime(420 + Math.random() * 380, t + dur * 0.7); f.frequency.linearRampToValueAtTime(280, e); hiss(x, f, t, e); }
  });

  // ---------- Zeitreise-Orchester ----------
  // Das Motiv steigt an und fällt wieder ab: ein Höcker.
  const TUNE = `a4 d5 e5 f#5.3 e5 d5 | b4 d5 e5 g5.3 f#5 e5 | c#5 e5 f#5 a5.2 g5 e5 c#5 | d5.2 f#5 d5 a4.2 -.2
    a4 d5 e5 f#5.3 e5 d5 | b4 d5 e5 g5.3 a5 b5 | a5 g5 e5 c#5 e5.2 c#5 e5 | d5.2 a5.2 d5.2 -.2
    f#5.3 d5 b4.2 d5.2 | e5.3 c#5 a#4.2 c#5.2 | d5 e5 f#5 b5.3 a5 f#5 | g#5.2 f#5 e5 d5.2 b4.2
    a5.2 e5.2 c#5.2 e5.2 | g5.2 e5.2 c#5.2 a4.2 | a4 d5 e5 f#5.3 e5 d5 | g5 e5 c#5 e5 d5.2 -.2`;
  // Tonart des Zeitalters: Halbtöne über D werden umgebogen, dazu passende Akkorde
  const MODE = {
    dur: { map: {}, ch: 'D G A7 D D G A7 D Bm F#7 Bm E7 A A7 D A7,D' },
    moll: { map: { 4: 3, 9: 8, 6: 5 }, ch: 'Dm Gm A7 Dm Dm Gm A7 Dm Bb A7 Bb Gm A7 A7 Dm A7,Dm' },
    aeolisch: { map: { 4: 3, 9: 8, 11: 10, 6: 5 }, ch: 'Dm Gm C Dm Dm Gm C Dm Bb C Bb Gm Am C Dm C,Dm' },
    dorisch: { map: { 4: 3, 11: 10, 6: 5, 8: 7 }, ch: 'Dm G C Dm Dm G C Dm G Am G G Am C Dm C,Dm' },
    hijaz: { map: { 2: 1, 9: 8, 11: 10, 6: 5 }, ch: 'D5 Gm Cm D5 D5 Gm Cm D5 D5 Cm D5 Gm Cm Cm D5 Cm,D5' },
    lydisch: { map: { 5: 6 }, ch: 'D E A D D E A D Bm F#7 Bm E7 A Amaj7 D A,D' },
    urzeit: { map: { 2: 3, 4: 5, 5: 7, 6: 7, 9: 10, 11: 10, 8: 10 }, ch: rep('D5', 16) }
  };
  const ERAS = [
    ['urzeit', (m, c) => ({                                        // Farnsumpf: Baumstämme, Felltrommel, Muschelhorn
      lead: track('log', 'lead', 0.8, m({ oct: -12 })), horn: track('horn', 'lead2', 0.3, m({ oct: -24 }), { pass: [0, 1], send: 0.35 }),
      drone: track('horn', 'comp', 0.2, c('1_______', { base: 38 }), { send: 0.3 }), low: track('log', 'comp', 0.3, c(['1..5..8.', '1..5.8.5'], { base: 50 }), { pan: -0.4 }),
      drum: track('dum', 'perc', 0.6, beat(['x.....x...x.....', 'x.....x...x...o.'])), shake: track('shaker', 'perc', 0.3, beat(['..x...x...x.x.x.']), { pan: 0.4 }) })],
    ['hijaz', (m, c) => ({                                         // Elefantenpass: Aulos, Leier, Rahmentrommel
      lead: track('reed', 'lead', 0.7, m({ oct: -12 }), { send: 0.25 }), top: track('lyre', 'lead2', 0.3, m({}), { pass: [0, 1], pan: 0.3 }),
      lyre: track('lyre', 'comp', 0.34, c('1.5.8.5.', { base: 50 }), { pan: -0.35 }), low: track('bass', 'bass', 0.32, c('1.....5.', { base: 38 })),
      drum: track('dum', 'perc', 0.6, beat(['x.......x.......', 'x.......x.x.....'])), tek: track('tek', 'perc', 0.28, beat(['..x...x.....x.o.', '..x...x.....x.xo']), { pan: 0.25 }) })],
    ['dorisch', (m, c) => ({                                       // Burg Zinnenstein: Laute, Blockflöte, Bordun
      lead: track('lute', 'lead', 0.9, m({ oct: -12 })), flute: track('recorder', 'lead2', 0.3, m({}), { pass: [0, 1], send: 0.3, pan: 0.2 }),
      arp: track('lute', 'comp', 0.27, c('13585358', { base: 50 }), { pan: -0.4 }), drone: track('reed', 'bass', 0.1, c('1_______', { base: 38 })), low: track('oud', 'bass', 0.45, c('1...5...', { base: 38 })),
      drum: track('dum', 'perc', 0.42, beat(['x.......x...x...'])), tamb: track('tamb', 'perc', 0.2, beat(['x...x.o.x...x.o.']), { pan: 0.4 }) })],
    ['dur', (m, c) => ({                                           // Kesselwerk: Dampforgel und Maschinenhalle
      lead: track('calliope', 'lead', 0.5, m({})), low: track('tuba', 'bass', 0.42, c('1...5...', { base: 38 }), { gate: 0.7 }),
      stab: track('calliope', 'comp', 0.17, c('..C...C.', { base: 60 }), { gate: 0.6, pan: -0.3 }), run: track('calliope', 'lead2', 0.15, c('8.5.3.5.', { base: 74 }), { pass: [0, 1], pan: 0.35 }),
      steam: track('steam', 'perc', 0.32, beat(['x...o...o...o...']), { pan: 0.4 }), clank: track('clank', 'perc', 0.5, beat(['....x.......x...', '....x.......x.o.']), { pan: -0.4, send: 0.3 }) })],
    ['dur', (m, c) => ({                                           // Kamelwiese: Pfeifen, Tuba, Banjo, Marschtrommel
      lead: track('whistle', 'lead', 0.5, m({}), { swing: 0.5, send: 0.25 }), acc: track('accordion', 'lead2', 0.4, m({ oct: -12 }), { swing: 0.5, pass: [0, 1], pan: -0.2 }),
      low: track('tuba', 'bass', 0.55, c(['1...5...', '1...5...', '1...5...', '1...5.3.'], { base: 38 }), { gate: 0.75 }), banjo: track('banjo', 'comp', 0.3, c('..C...C.', { base: 57 }), { strum: 0.012, pan: 0.3 }),
      snare: track('snare', 'perc', 0.22, beat(['....x.......x.oo', '....x.......x.oo', '....x.......x.oo', '....x...x.oox.oo']), { swing: 0.5, pan: -0.15 }), big: track('bigdrum', 'perc', 0.42, beat(['x.......x.......'])) })],
    ['moll', (m, c) => ({                                          // Lampenwald: gedämpfte Trompete, Besen, Kontrabass
      lead: track('muted', 'lead', 1, m({ oct: -12 }), { swing: 1, send: 0.35 }), keys: track('piano', 'lead2', 0.3, m({}), { swing: 1, pass: [0, 1], pan: 0.3 }),
      low: track('bass', 'bass', 0.38, c(['1.3.5.8.', '1.5.8.5.'], { base: 38 }), { gate: 0.95 }), chords: track('piano', 'comp', 0.2, c(['...C..C.', '..C....C'], { base: 55 }), { swing: 1, gate: 0.6, pan: -0.3 }),
      ride: track('ride', 'perc', 0.42, beat(['x...x.o.x...x.o.']), { swing: 1, pan: 0.35 }), brush: track('brush', 'perc', 0.26, beat(['o...x...o...x...']), { pan: -0.2 }) })],
    ['aeolisch', (m, c) => ({                                      // Radargipfel: Synthesizer von 1983
      lead: track('lead80', 'lead', 0.72, m({}), { send: 0.3 }), low: track('synbass', 'bass', 0.3, c('11811181', { base: 38 }), { send: 0.02 }),
      arp: track('pulse', 'comp', 0.32, c('1358531853585318', { grid: 1, base: 62 }), { pan: 0.4, send: 0.3 }), pad: track('pad', 'comp', 0.35, c('C_______', { base: 55 }), { pan: -0.2 }),
      kick: track('kick', 'perc', 0.62, beat(['x...x...x...x...']), { send: 0.02 }), snare: track('gated', 'perc', 0.42, beat(['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x.xx']), { send: 0.35 }), hat: track('hat', 'perc', 0.34, beat(['..x...x...x...x.']), { pan: 0.25 }) })],
    ['aeolisch', (m, c) => ({                                      // Schwarmfeld: summende Stimmen, nervöse Schaltkreise
      lead: track('buzz', 'lead', 1.9, m({ oct: -12 }), { send: 0.2 }), arpL: track('pulse', 'comp', 0.3, c('1.8.5.3.8.5.1.5.', { grid: 1, base: 74 }), { pan: -0.7, send: 0.2 }), arpR: track('pulse', 'comp', 0.3, c('.5.3.8.1.3.8.5.8', { grid: 1, base: 74 }), { pan: 0.7, send: 0.2 }),
      low: track('sub', 'bass', 0.42, c('1__1__5_', { base: 38 })), kick: track('kick', 'perc', 0.55, beat(['x.....x...x.....', 'x.....x...x..x..'])),
      hat: track('hat', 'perc', 0.36, beat(['x.xxo.x.xxo.xoxx', '..x.xxo.x.xooxx.']), { pan: 0.3 }), clap: track('clap', 'perc', 0.22, beat(['....x.......x...'])) })],
    ['lydisch', (m, c) => ({                                       // Stelzenmond: Theremin im leeren Raum
      lead: track('theremin', 'lead', 0.46, m({}), { send: 0.5 }), pad: track('pad', 'comp', 0.5, c('C_______', { base: 55 }), { send: 0.4 }),
      star: track('celesta', 'comp', 0.32, c(['8...5..3', '..8...9.'], { base: 74 }), { pan: 0.5, send: 0.5 }), echo: track('celesta', 'lead2', 0.26, m({ oct: 12 }), { pass: [0, 1], pan: -0.5, send: 0.5 }),
      low: track('sub', 'bass', 0.45, c('1_______', { base: 38 })), blip: track('tick', 'perc', 0.2, beat(['x.........o.....', '......x.......o.']), { pan: -0.6, send: 0.5 }) })],
    ['moll', (m, c) => ({                                          // Das letzte Tor: Orgel und Uhrwerk
      lead: track('organ', 'lead', 0.95, m({ oct: -12 }), { send: 0.45 }), high: track('organ', 'lead2', 0.3, m({}), { pass: [0, 1], send: 0.45 }),
      pedal: track('organ', 'bass', 0.45, c('1___5___', { base: 38 }), { send: 0.3 }), pad: track('pad', 'comp', 0.4, c('C_______', { base: 50 }), { send: 0.4 }),
      toll: track('bell', 'comp', 0.34, c(['1_______', '........'], { base: 62 }), { pan: 0.3, send: 0.5 }), clock: track('tick', 'perc', 0.6, beat(['x...o...x...o...']), { pan: -0.3 }), timp: track('timp', 'perc', 0.5, beat(['x...............', 'x.......x.x.....']), { send: 0.3 }) })]
  ];
  const orchestra = sad => {
    const all = {};                                                // das @ trennt Spur und Zeitalter, sonst hieße lead aus Zeitalter 2 wie die Rolle lead2
    ERAS.forEach(([mode, make], era) => {
      const M = MODE[sad && (mode === 'dur' || mode === 'lydisch') ? 'moll' : mode];
      for (const [id, t] of Object.entries(make(o => line(TUNE, { map: M.map, ...o }), (p, o) => comp(M.ch, p, o)))) all[`${id}@${era}`] = Object.assign(t, { era });
    });
    return all;
  };
  const happy = orchestra(false), QUIET = { lead: 0.75, lead2: 0.4, comp: 0.8, bass: 0.8, perc: 0.45 };
  KK.SONGS.zeitreise = {
    parts: {
      main: { bpm: 108, bars: 16, tracks: { ...happy, keyer: KEYER } },
      pause: { bpm: 84, bars: 16, tracks: { ...happy, idle: IDLE } },
      won: { bpm: 126, bars: 16, tracks: { ...happy, fan: track('brass', 'fan', 0.24, line(`-.4 a4 a4 a4.2 | d5.4 -.4 | -.4 a4 a4 c#5.2 | d5.2 a4.2 d5.2 -.2 ` + rep('-.8', 12)), { extra: true, pass: [1, 0] }), cym: track('cymbal', 'fan', 0.3, beat(['x...............', ...Array(7).fill('................')]), { extra: true }) } },
      lost: { bpm: 66, bars: 16, tracks: orchestra(true) }
    },
    scenes: {
      map: { trim: [0.72, 0.6, 0.81, 0.77, 0.58, 0.56, 0.5, 0.65, 0.51, 0.57], part: 'main' },
      scores: { trim: [1.15, 0.9, 1.22, 1.01, 0.73, 0.67, 0.68, 0.81, 0.58, 0.84], part: 'main', mix: { lead: 0, lead2: 0, comp: 0.9, bass: 0.8, perc: 0.4, keyer: 1 } },
      controls: { trim: [0.75, 0.64, 1.17, 0.75, 0.53, 0.59, 0.5, 0.71, 0.41, 0.6], part: 'main', mix: QUIET, lp: 1100, vol: 0.85 }, settings: { trim: [0.78, 0.64, 1.2, 0.77, 0.53, 0.56, 0.51, 0.72, 0.46, 0.59], part: 'main', mix: QUIET, lp: 1100, vol: 0.85 },
      pause: { trim: [1.25, 0.83, 1.16, 0.85, 0.62, 0.64, 0.63, 0.72, 0.57, 0.85], part: 'pause', mix: { lead: 0, lead2: 0, comp: 0.55, bass: 0.8, perc: 0.3, idle: 1 }, vol: 0.75 },
      won: { trim: [0.81, 0.69, 0.86, 0.9, 0.69, 0.65, 0.58, 0.75, 0.62, 0.68], part: 'won', mix: { '*': 1 } },
      lost: { trim: [1.15, 0.75, 1.26, 0.89, 0.72, 0.72, 0.68, 0.8, 0.6, 0.77], part: 'lost', mix: { lead: 0.9, comp: 0.7, bass: 0.7, lead2: 0.3, perc: 0 }, vol: 0.9 }
    }
  };

  // ---------- Flugwetter ----------
  const AIRCH = 'Dmaj7 Dmaj7 Gmaj7 Gmaj7 Bm7 Bm7 Asus A Dmaj7 Dmaj7 Gmaj7 Gmaj7 Em7 Em7 Asus A7', DUSK = 'Bm7 Bm7 Gmaj7 Gmaj7 Em7 Em7 F#m7 F#m7 Bm7 Bm7 Gmaj7 Gmaj7 Em7 Em7 F#7 F#7';
  const air = ch => ({
    wind: track('wind', 'wind', 0.55, beat(['x...............']), { send: 0.1, gate: 32 }), pad: track('pad', 'pad', 0.6, comp(ch, 'C_______', { base: 52 }), { send: 0.5 }), low: track('sub', 'pad', 0.4, comp(ch, '1_______', { base: 38 })),
    harp: track('harp', 'harp', 0.5, comp(ch, ['1.5.8.9.', '..5..8..'], { base: 50 }), { chance: 0.8, send: 0.45, pan: -0.25 }), drops: track('celesta', 'drops', 0.36, comp(ch, ['8..5.3.7', '.7..8..5', '..9...8.'], { base: 74 }), { chance: 0.42, send: 0.6, pan: 0.4 }),
    far: track('whistle', 'far', 0.17, line(`${rep('-.8', 4)} -.8 -.8 -.8 -.8 a4 d5 e5 f#5.5 | e5 d5 b4.6 | -.8 -.8 b4 d5 e5 g5.5 | f#5 e5 d5.6 | -.8 -.8`), { send: 0.9, pan: 0.3 })
  });
  KK.SONGS.flugwetter = {
    parts: {
      main: { bpm: 72, bars: 16, tracks: { ...air(AIRCH), keyer: Object.assign({}, KEYER, { vol: 0.2, send: 0.4 }) } },
      pause: { bpm: 60, bars: 16, tracks: { ...air(AIRCH), idle: IDLE } },
      won: { bpm: 104, bars: 16, tracks: { ...air(AIRCH), run: track('harp', 'harp', 0.42, comp(AIRCH, '1358583513585835', { grid: 1, base: 62 }), { send: 0.4, pan: 0.2 }), bells: track('bell', 'drops', 0.2, comp(AIRCH, ['8___5___', '3_______'], { base: 74 }), { send: 0.5 }) } },
      lost: { bpm: 54, bars: 16, tracks: air(DUSK) }
    },
    scenes: {
      map: { trim: [0.58], part: 'main' }, scores: { trim: [0.48], part: 'main', mix: { wind: 0.7, pad: 0.8, harp: 0.8, drops: 0.6, keyer: 1 } },
      controls: { trim: [0.36], part: 'main', mix: { wind: 0.6, pad: 1, harp: 0.7, drops: 0.3 }, lp: 1300, vol: 0.9 }, settings: { trim: [0.35], part: 'main', mix: { wind: 0.6, pad: 1, harp: 0.7, drops: 0.3 }, lp: 1300, vol: 0.9 },
      pause: { trim: [0.48], part: 'pause', mix: { wind: 1.3, pad: 0.6, idle: 0.8 }, vol: 0.75 },
      won: { trim: [0.61], part: 'won', mix: { '*': 1 } }, lost: { trim: [0.49], part: 'lost', mix: { wind: 1.4, pad: 1, harp: 0.7, drops: 0.5 }, vol: 0.9 }
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
