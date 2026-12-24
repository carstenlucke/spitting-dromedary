/* Weitere Menümusik zum Ausprobieren, im Spiel nicht aktiv. main.js lädt diese Datei nur mit
   index.html?musik=flugwetter  Wind, Flächen und Harfe, ohne Ohrwurm
   Einige Instrumente stammen aus zeitreise.js. */
(function (root) {
  'use strict';
  const KK = root.KK, { line, comp, beat, track, KEYER, IDLE, INSTRUMENTS: I, tools } = KK.Music;
  const { G, F, hiss, pluck } = tools;
  const rep = (s, n) => Array(n).fill(s).join(' ');

  Object.assign(I, {
    harp: pluck(0.35, 2.6),
    wind(x, out, t, m, dur, v) { const g = G(x, out), p = g.gain, e = t + dur * 1.5; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v * (0.35 + Math.random() * 0.3), t + dur * 0.6); p.linearRampToValueAtTime(0, e); const f = F(x, g, 'bandpass', 260 + Math.random() * 160, 1.1); f.frequency.linearRampToValueAtTime(420 + Math.random() * 380, t + dur * 0.7); f.frequency.linearRampToValueAtTime(280, e); hiss(x, f, t, e); }
  });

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
