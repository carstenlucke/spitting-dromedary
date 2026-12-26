/* Einfacher Autopilot: fliegt die Vorführung auf dem Startbildschirm und spielt in den Tests die Level durch. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  KK.botInput = function (w, st) {
    const p = w.p, inp = {};
    if (p.dead || p.falling) return inp;
    const c = Math.cos(p.a), s = Math.sin(p.a), face = c >= 0 ? 1 : -1;
    const throttle = want => { if (p.thr < want - 0.05) inp[face > 0 ? 'right' : 'left'] = true; else if (p.thr > want + 0.05) inp[face > 0 ? 'left' : 'right'] = true; };
    let targets = w.ents.filter(e => KK.TYPES[e.type].obj);
    if (p.fuel < 38 || p.bombs < 1 || p.hull < 35 || !targets.length) st.home = true;

    if (p.ground) {
      const full = p.fuel > 98 && p.bombs >= KK.MAX.bombs && p.hull > 98;
      if (!full && p.v < 6) return inp;
      if (st.home && !full) { inp[face > 0 ? 'left' : 'right'] = p.v > 8; return inp; }
      st.home = false; inp.right = true; inp.up = p.v > 62 && face > 0;
      return inp;
    }
    if (p.flip * c < 0 && !st.turn) return inp;                       // auf das automatische Aufrichten warten

    let goal, alt = 0;
    for (let d = -20; d <= 170; d += 10) { const g = w.ground(p.x + face * d); alt = d === -20 ? g : Math.min(alt, g); }
    alt -= 92;
    let thr = 1;
    if (st.home) {
      goal = face > 0 ? 900 : 380;                                  // nach rechts erst weit genug hinaus, sonst kommt er nach der Wende zu hoch an
      if (p.x > 520 && p.x < 900 && face < 0) { alt = Math.min(alt + 40, w.ground(400) - 14 - (p.x - 440) * 0.3); thr = 0.5; }
      if (p.x <= 520 && face < 0) { alt = w.ground(300) - 4; thr = 0.35; }
      if (p.x < 170) { st.turn = 1; }
    } else {
      if (targets.some(e => !w.shielded(e))) targets = targets.filter(e => !w.shielded(e));   // erst der Schirmturm, dann sein Schützling
      targets.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
      const t = targets.find(e => e === st.last) || targets[0]; st.last = t; goal = t.x;
      if (t.kind === 'balloon') { if (Math.abs(t.x - p.x) < 330) alt = t.y; inp.fire = Math.abs(t.x - p.x) < 230 && Math.abs(t.y - p.y) < 22; if (Math.abs(t.x - p.x) < 45) alt = t.y - 60; }
      if (t.kind === 'boss' && Math.abs(t.x - p.x) < 300) alt = t.y - 165;
      const top = t.y - t.h, fall = Math.max(1, top - p.y), vy = p.vy + 12, tf = (-vy + Math.sqrt(vy * vy + 2 * 185 * fall)) / 185;
      const lead = /train|tank|truck|robot|brute|boss/.test(t.kind) ? t.dir * t.T.speed * tf : 0;
      if (t.kind !== 'balloon' && Math.abs(p.x + p.vx * tf - t.x - lead) < Math.max(5, t.w * 0.35) && w.t - (st.lastBomb || -9) > 0.35) { inp.bomb = true; st.lastBomb = w.t; }
    }
    if ((goal - p.x) * face < -130) st.turn = 1;
    if (st.turn) {                                                    // halber Looping zum Umkehren
      st.from = st.from || face;
      if (face !== st.from && Math.abs(s) < 0.35) { st.turn = 0; st.from = 0; } else { inp.up = true; if (face === st.from) inp[face > 0 ? 'right' : 'left'] = true; return inp; }
    }
    throttle(thr);
    const want = KK.clamp((alt - p.y) / 70, -0.45, 0.4);
    if (s > want + 0.05) inp.up = true; else if (s < want - 0.05) inp.down = true;
    return inp;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
