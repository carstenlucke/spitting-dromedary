/* Menümusik „Karawane“: Oud und Ney im Schritt eines Dromedars. Die Melodie ist für dieses Spiel geschrieben.
   parts: Fassungen mit eigenem Tempo. scenes: welcher Teil in welchem Menü läuft und wie laut jede Rolle ist (Spurname schlägt Rolle schlägt '*'). */
(function (root) {
  'use strict';
  const KK = root.KK, { line, comp, beat, track, KEYER, IDLE } = KK.Music;
  const SAND = `a4.4 bb4.2 a4.2 g4.2 f#4.2 g4.4 | f#4.6 eb4.2 d4.8 | f#4.4 g4.2 a4.2 bb4.2 a4.2 g4.2 a4.2 | a4.12 -.4
    d5.4 c5.2 bb4.2 a4.2 bb4.2 c5.4 | bb4.4 a4.2 g4.2 f#4.2 g4.2 a4.4 | g4.2 f#4.2 eb4.2 f#4.2 g4.4 f#4.2 eb4.2 | d4.12 -.4
    a4.2 d5.6 eb5.2 d5.2 c5.2 d5.2 | c5.2 bb4.2 a4.4 -.2 a4.2 bb4.2 c5.2 | d5.4 c5.2 bb4.2 c5.4 bb4.2 a4.2 | bb4.2 a4.2 g4.4 a4.8
    f#4.2 g4.2 a4.4 bb4.2 a4.2 g4.4 | eb4.2 f#4.2 g4.4 a4.2 g4.2 f#4.4 | g4.2 f#4.2 eb4.4 f#4.2 eb4.2 c4.4 | d4.12 -.4`;
  const SANDCH = 'D5 D5 D5 D5 Gm Gm Cm D5 D5 D5 Gm D5 D5 D5 Cm D5';
  const caravan = () => ({
    oud: track('oud', 'lead', 0.92, line(SAND, { grid: 1 })), ney: track('ney', 'lead2', 0.42, line(SAND, { grid: 1, oct: 12 }), { pass: [0, 1], send: 0.45, pan: 0.2 }),
    low: track('oud', 'bass', 0.62, comp(SANDCH, ['1..1.5..', '1..1..5.'], { base: 38 }), { pan: -0.1 }), arp: track('lyre', 'comp', 0.2, comp(SANDCH, '..5.8.5.', { base: 50 }), { pan: -0.4 }), drone: track('pad', 'drone', 0.5, comp(Array(16).fill('D5').join(' '), 'C_______', { base: 50 }), { send: 0.4 }),
    dum: track('dum', 'perc', 0.6, beat(['x.......x.......', 'x.......x...o...'])), tek: track('tek', 'perc', 0.26, beat(['..x...x.....x...', '..x...x.....x.oo']), { pan: 0.25 }),
    bell: track('camelbell', 'bell', 0.42, beat(['x.......o.......', '......o.........']), { pan: 0.5, send: 0.3 }), tamb: track('tamb', 'perc', 0.16, beat(['..o.x.o...o.x.o.']), { pass: [0, 1], pan: -0.5 })
  });
  KK.SONGS.karawane = {
    parts: {
      main: { bpm: 84, bars: 16, tracks: { ...caravan(), keyer: KEYER } },
      pause: { bpm: 70, bars: 16, tracks: { ...caravan(), idle: IDLE } },
      won: { bpm: 122, bars: 16, tracks: { ...caravan(), zurna: track('reed', 'lead', 0.32, line(SAND, { grid: 1, oct: 12 }), { send: 0.25 }), claps: track('clap', 'perc', 0.28, beat(['....x.....x.x...']), { pan: 0.3 }) } },
      lost: { bpm: 58, bars: 16, tracks: { solo: track('ney', 'lead', 0.6, line(SAND, { grid: 1 }), { send: 0.6 }), drone: caravan().drone, bell: caravan().bell } }
    },
    scenes: {
      map: { trim: [0.68], part: 'main' },
      scores: { trim: [0.85], part: 'main', mix: { lead: 0, lead2: 0, bass: 0.9, comp: 1.5, drone: 0.6, perc: 0.5, bell: 0.6, keyer: 1 } },
      controls: { trim: [0.7], part: 'main', mix: { lead: 0.75, lead2: 0.4, bass: 0.8, comp: 0.8, drone: 1, perc: 0.35, bell: 0.6 }, lp: 1100, vol: 0.9 }, settings: { trim: [0.67], part: 'main', mix: { lead: 0.75, lead2: 0.4, bass: 0.8, comp: 0.8, drone: 1, perc: 0.35, bell: 0.6 }, lp: 1100, vol: 0.9 },
      pause: { trim: [0.65], part: 'pause', mix: { lead: 0, lead2: 0, bass: 0.6, comp: 0.6, drone: 1, perc: 0.25, bell: 0.9, idle: 1 }, vol: 0.75 },
      won: { trim: [0.58], part: 'won', mix: { '*': 1 } }, lost: { trim: [0.42], part: 'lost', vol: 0.9 }
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
