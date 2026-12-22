/* Alle Figuren als Pixelmuster oder Rechteckzeichnungen, beim Laden in kleine Canvas-Flächen gemalt. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  const C = {
    k: '#1d1a26', K: '#3a3546', y: '#f2b632', Y: '#ffd86b', o: '#c97a1e', t: '#1f8a83', T: '#46c2ae', d: '#125a5c', w: '#fff3d6', s: '#f0b48a',
    r: '#a8432f', R: '#d9643c', m: '#6e2b28', g: '#8b8696', G: '#c3bfcb', b: '#5b4636', B: '#8a6a4b', e: '#6f7a4c', E: '#98a566', D: '#474f33', p: '#e8838f', l: '#fff08a'
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const art = rows => {
    const w = Math.max(...rows.map(r => r.length)), c = canvas(w, rows.length), x = c.getContext('2d');
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (C[ch]) { x.fillStyle = C[ch]; x.fillRect(i, j, 1, 1); } }));
    return c;
  };
  const paint = (w, h, fn) => { const c = canvas(w, h), x = c.getContext('2d'); fn((col, a, b, ww, hh) => { x.fillStyle = C[col] || col; x.fillRect(a, b, ww, hh); }); return c; };

  const S = {};
  S.plane = art([
    '.......TTTTTTTTTTTT.......',
    '......tttttttttttttt......',
    '........K..rr....K........',
    'tt......K.rrsk...K........',
    'ttt.....K.ssss...K........',
    'tttYYYYYYYwwYYYYYYYYoo....',
    '.tYYYYYYYYYYYYYYYYYYook...',
    '.yyyywwyyyyyyyyyyyyyookk..',
    '..oyywwyyyyyyyyyyyyyook...',
    '....ooTTTTTTTTTTTToooo....',
    '......dddddddddddddd......',
    '.........K......K.........',
    '........kkk....kkk........',
    '........kGk....kGk........'
  ]);
  S.crow = art([
    '..........mm..............',
    'm........mGGm.............',
    'mm......mGkkkm............',
    'mrm.rrrrrrrrrrrrrrr.......',
    'mrrrrrRRRRRRRRRRRRrgg.....',
    '.mrrrrrrrrrrrrrrrrrgggk...',
    '..mmrrmmmmmmmmrrrrrggk....',
    '....mKKKKKKKKKKmmm........',
    '.....m.K.K.K.K............',
    '.........kk...............',
    '.........kk...............'
  ]);
  S.soldier = [
    art(['.ggg..', 'gggggk', '.sss..', '.eeekk', 'eeee..', '.eee..', '.DDD..', '.D.D..', 'D...D.', 'k...k.']),
    art(['.ggg..', 'gggggk', '.sss..', '.eeekk', 'eeee..', '.eee..', '.DDD..', '..DD..', '..DD..', '..kk..'])
  ];
  S.sheep = art(['..wwwwww...', '.wwwwwwwkk.', 'wwGwwGwwkkk', 'wwwwwwwwkk.', '.wGwwGww...', '..wwwww....', '..k...k....', '..k...k....']);
  S.cow = art(['...........k..k.', '...........wwww.', 'k.wwwkkkwwwwwkww', 'k.wwkkkkkwwwwwpp', 'k.wwwkkkwwwkkwpp', '..wwwwwwwwkkkw..', '..wwwwwwwwwww...', '..w.w.pp.w.w....', '..w.w....w.w....', '..k.k....k.k....']);
  S.truck = art(['.EEEEEEEEEEEE.........', 'EeeEeeEeeEeeEE.eeeee..', 'EeeEeeEeeEeeEE.eGGke..', 'EeeEeeEeeEeeEE.eGGkee.', 'EeeEeeEeeEeeEEeeeeeeee', 'DDDDDDDDDDDDDDeeeeeeel', 'DDDDDDDDDDDDDDDDDDDDDD', '..kkkk........kkkk....', '.kkGGkk......kkGGkk...', '.kkGGkk......kkGGkk...', '..kkkk........kkkk....']);
  S.tank = paint(28, 13, r => {
    r('e', 9, 0, 10, 5); r('E', 9, 0, 10, 1); r('D', 9, 4, 10, 1); r('e', 3, 5, 22, 3); r('E', 3, 5, 22, 1);
    r('k', 1, 7, 26, 6); r('K', 2, 8, 24, 4); for (let i = 0; i < 5; i++) { r('g', 3 + i * 5, 9, 3, 3); r('G', 3 + i * 5, 9, 1, 1); }
  });
  const windows = (r, x0, y, n, step) => { for (let i = 0; i < n; i++) { r('k', x0 + i * step, y, 4, 4); r('l', x0 + i * step, y, 3, 3); } };
  S.hut = paint(30, 18, r => { r('B', 2, 7, 26, 11); r('b', 2, 15, 26, 3); r('m', 0, 5, 30, 3); r('r', 2, 2, 26, 4); r('R', 5, 0, 20, 3); r('k', 13, 10, 6, 8); r('b', 14, 11, 4, 7); windows(r, 5, 10, 1, 0); windows(r, 22, 10, 1, 0); });
  S.factory = paint(48, 34, r => {
    r('g', 38, 0, 7, 22); r('G', 38, 0, 2, 22); r('r', 37, 2, 9, 3); r('m', 0, 14, 48, 20); r('r', 0, 14, 46, 18);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { r('g', 1 + i * 12 + j, 13 - j, 12 - j, 1); r('G', 1 + i * 12 + j, 13 - j, 1, 1); }
    windows(r, 4, 18, 4, 8); r('k', 34, 22, 10, 12); r('K', 35, 23, 8, 11); for (let y = 16; y < 32; y += 4) r('m', 0, y, 46, 1);
  });
  S.radio = paint(16, 44, r => { for (let y = 4; y < 36; y++) { const w = 1 + Math.floor(y / 7); r('g', 8 - w, y, 1, 1); r('G', 7 + w, y, 1, 1); if (y % 6 === 0) r('K', 8 - w, y, w * 2, 1); } r('R', 7, 0, 2, 4); r('B', 1, 35, 14, 9); r('b', 1, 41, 14, 3); windows(r, 4, 37, 2, 6); });
  S.nest = paint(52, 25, r => { for (let i = 0; i < 13; i++) { r('m', 13 - i, i, 26 + i * 2, 1); } r('r', 13, 0, 26, 2); r('m', 0, 13, 52, 12); r('r', 1, 13, 50, 2); r('k', 9, 9, 34, 16); r('K', 11, 11, 30, 14); r('r', 17, 18, 16, 3); r('g', 33, 17, 3, 5); r('k', 24, 21, 3, 3); r('G', 25, 3, 2, 4); r('k', 22, 4, 8, 1); });
  S.flak = paint(20, 9, r => { r('B', 0, 4, 20, 5); r('b', 0, 7, 20, 2); for (let i = 0; i < 4; i++) r('w', i * 5 + 1, 4, 3, 1); r('g', 6, 0, 8, 5); r('G', 6, 0, 8, 1); });
  S.light = paint(12, 9, r => { r('K', 2, 5, 8, 4); r('g', 1, 0, 10, 6); r('G', 1, 0, 10, 1); r('l', 3, 0, 6, 2); });
  // Blechkoloss: ein wandelnder Kanonenofen mit Lampenauge
  S.robot = [0, 1].map(f => paint(26, 38, r => {
    r('K', 15, 0, 5, 7); r('g', 14, 0, 7, 2);
    r('r', 6, 6, 14, 2); r('m', 3, 8, 20, 17); r('r', 4, 8, 16, 16); r('R', 5, 9, 3, 13);
    r('k', 9, 10, 9, 6); r('l', 11, 11, 5, 4);
    r('k', 7, 18, 12, 5); for (let i = 0; i < 4; i++) r('o', 8 + i * 3, 19, 2, 3);
    r('g', 0, 11, 3, 10); r('G', 0, 19, 4, 4); r('g', 23, 11, 3, 10); r('G', 22, 19, 4, 4);
    r('K', 6, 25, 14, 2); const a = f ? 2 : 0, b = f ? 0 : 2;
    r('g', 7, 27, 4, 8 - a); r('k', 4, 35 - a, 8, 3); r('g', 15, 27, 4, 8 - b); r('k', 14, 35 - b, 8, 3);
  }));
  // Der Große Kessel
  S.boss = [0, 1].map(f => paint(72, 96, r => {
    r('K', 28, 0, 16, 16); r('g', 25, 0, 22, 4); r('G', 25, 0, 22, 1); r('k', 29, 1, 14, 2);
    r('m', 16, 14, 40, 6); r('m', 11, 19, 50, 44); r('r', 13, 18, 42, 43); r('R', 16, 21, 6, 36);
    for (let y = 22; y < 60; y += 12) for (let x = 14; x < 56; x += 7) r('m', x, y, 2, 2);
    r('k', 24, 24, 24, 14); r('K', 25, 25, 22, 12); r('l', 28, 27, 7, 8); r('l', 38, 27, 7, 8); r('R', 30, 29, 3, 4); r('R', 40, 29, 3, 4);
    r('k', 20, 43, 32, 13); for (let i = 0; i < 6; i++) { r('o', 22 + i * 5, 45, 3, 9); r('Y', 22 + i * 5, 50, 3, 4); }
    r('g', 1, 26, 11, 9); r('G', 1, 26, 11, 2); r('K', 0, 35, 9, 20); r('g', 0, 53, 11, 8); r('g', 60, 26, 11, 9); r('G', 60, 26, 11, 2); r('K', 63, 35, 9, 20); r('g', 61, 53, 11, 8);
    r('K', 18, 62, 36, 5); const a = f ? 4 : 0, b = f ? 0 : 4;
    r('g', 19, 67, 10, 23 - a); r('G', 19, 67, 3, 23 - a); r('k', 13, 88 - a, 20, 8); r('g', 43, 67, 10, 23 - b); r('G', 43, 67, 3, 23 - b); r('k', 39, 88 - b, 20, 8);
  }));
  S.balloon = paint(26, 32, r => {
    const w = [8, 14, 18, 22, 24, 26, 26, 26, 26, 24, 22, 20, 16, 12, 8, 6]; w.forEach((n, y) => { r('r', 13 - n / 2, y, n, 1); r('R', 13 - n / 2 + 1, y, Math.floor(n / 4), 1); r('w', 11, y, 4, 1); });
    r('K', 9, 16, 1, 8); r('K', 16, 16, 1, 8); r('B', 8, 24, 10, 7); r('b', 8, 28, 10, 3); r('s', 12, 21, 3, 3); r('g', 11, 20, 5, 1);
  });
  S.hangar = paint(60, 32, r => { for (let i = 0; i < 12; i++) r(i < 2 ? 'T' : 't', 16 - i * 1.4 | 0, i, 28 + i * 2.8 | 0, 1); r('B', 2, 12, 56, 20); r('b', 2, 28, 56, 4); r('k', 10, 11, 40, 21); r('K', 12, 13, 36, 19); r('y', 22, 3, 16, 5); r('k', 25, 5, 10, 1); r('B', 14, 24, 8, 8); r('b', 14, 27, 8, 1); r('o', 38, 23, 7, 9); r('Y', 38, 25, 7, 1); });
  S.tree = paint(20, 26, r => { r('b', 9, 15, 3, 11); r('#2f6b45', 3, 4, 14, 12); r('#2f6b45', 6, 1, 8, 17); r('#4b8f52', 5, 4, 7, 5); r('#4b8f52', 8, 2, 4, 3); });
  S.pine = paint(18, 30, r => { r('b', 8, 24, 3, 6); for (let i = 0; i < 25; i++) { const w = 2 + (i % 9) * 1.2 + Math.floor(i / 9) * 3 | 0; r(i % 9 > 6 ? '#1f4a49' : '#2d6a5e', 9 - (w >> 1), i, w, 1); } });
  S.cactus = paint(16, 22, r => { r('#4d7d4a', 6, 0, 4, 22); r('#6fa35c', 6, 0, 1, 22); r('#4d7d4a', 1, 7, 3, 7); r('#4d7d4a', 1, 12, 6, 3); r('#4d7d4a', 12, 4, 3, 8); r('#4d7d4a', 9, 10, 6, 3); });
  S.mill = paint(22, 36, r => { for (let i = 0; i < 28; i++) { const w = 10 + i * 0.35 | 0; r('w', 11 - (w >> 1), 8 + i, w, 1); r('G', 11 + (w >> 1) - 3, 8 + i, 3, 1); } r('r', 5, 4, 12, 5); r('R', 7, 2, 8, 3); r('b', 8, 27, 6, 9); windows(r, 9, 16, 1, 0); });
  S.lighthouse = paint(18, 48, r => { for (let i = 0; i < 38; i++) { const w = 8 + i * 0.2 | 0; r((i / 8 | 0) % 2 ? 'R' : 'w', 9 - (w >> 1), 10 + i, w, 1); } r('k', 3, 9, 12, 2); r('l', 5, 4, 8, 5); r('r', 4, 1, 10, 3); });
  S.pipe = paint(24, 40, r => { r('K', 4, 0, 10, 40); r('g', 4, 0, 3, 40); r('m', 3, 4, 12, 3); r('m', 3, 22, 12, 3); r('K', 14, 28, 10, 6); r('g', 14, 28, 10, 1); });
  // weiße Umrisse für Treffer
  KK.white = (() => { const cache = new Map(); return s => { if (!cache.has(s)) { const c = canvas(s.width, s.height), x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff3d6'; x.fillRect(0, 0, s.width, s.height); cache.set(s, c); } return cache.get(s); }; })();
  KK.S = S; KK.C = C; KK.makeCanvas = canvas;
})(window);
