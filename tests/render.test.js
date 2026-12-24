'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;                                    // render.js erwartet einen Browser, die Wolken kommen ohne ihn aus
require('../js/levels.js'); require('../js/world.js'); require('../js/render.js');
const { World, LEVELS, Renderer } = globalThis.KK;

// Leinwand, die sich nur merkt, wo auf dem Bildschirm die Wolken landen
function sketch() {
  const seen = []; let m = [1, 0, 0, 1, 0, 0];
  return { seen, setTransform(...a) { m = a; }, beginPath() {}, fill() {}, roundRect(x, y, w, h) { seen.push([x * m[0] + m[4], y * m[3] + m[5], w * m[0], h * m[3]]); } };
}
function clouds(near, t = 180) {
  const g = sketch(), w = new World(LEVELS[0]); w.t = t;
  const r = Object.assign(Object.create(Renderer.prototype), { w, x: g, P: { cloud: '#fff' }, full: { W: 560, H: 280, k: 2 }, wide: { x: 40, y: 60 }, cam: { x: 0, y: 0 }, near });
  r.frame(); r.clouds(0); return { seen: g.seen, W: r.W };
}

test('Wolken: bleiben stehen, wenn die Kamera an die Bodencrew heranfährt', () => {
  const far = clouds(0); assert.equal(far.seen.length, 12);
  for (const near of [0.25, 0.5, 1]) { const c = clouds(near); assert.ok(c.W < far.W); assert.deepEqual(c.seen, far.seen, `near ${near}`); }
});

test('Wolken: ziehen gemächlich weiter', () => {
  const a = clouds(0, 180).seen, b = clouds(0, 181).seen;
  assert.ok(a.every(([x], i) => Math.abs(b[i][0] - x - 4) < 1e-6));   // 2 Einheiten je Sekunde bei Maßstab 2
});
