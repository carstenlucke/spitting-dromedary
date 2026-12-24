'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/gamepad.js');
const { Gamepads, padNames, vacate, seatPads } = globalThis.KK;
const DT = 1 / 60;
const pad = (pressed = {}, axes = [0, 0, 0, 0], extra = {}) => ({ index: 0, id: 'DUALSHOCK 4 Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', connected: true, mapping: 'standard', axes, buttons: Array.from({ length: 18 }, (_, i) => ({ value: +(pressed[i] || 0), pressed: !!pressed[i] })), ...extra });
const ready = () => { const g = new Gamepads(); g.poll([pad()], DT); return g; };
const on = g => Object.keys(g.held).filter(a => g.held[a]).sort();

test('Controller: Tasten lösen die vorgesehenen Aktionen aus', () => {
  for (const [i, a] of [[0, 'fire'], [7, 'fire'], [1, 'bomb'], [5, 'bomb'], [3, 'roll'], [4, 'roll'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]) {
    const g = ready(); g.poll([pad({ [i]: 1 })], DT); assert.deepEqual(on(g), [a], `Taste ${i}`);
  }
  for (const [i, e] of [[0, 'ok'], [1, 'back'], [9, 'pause']]) assert.deepEqual(ready().poll([pad({ [i]: 1 })], DT).events, [e]);
});

test('Controller: linker Stick lenkt, auch schräg, und ruht in der Mitte', () => {
  const g = ready();
  for (const [x, y, want] of [[0, -1, ['up']], [0, 1, ['down']], [-1, 0, ['left']], [1, 0, ['right']], [0.7, -0.7, ['right', 'up']], [0.2, -0.2, []]]) { g.poll([pad({}, [x, y, 0, 0])], DT); assert.deepEqual(on(g), want); }
});

test('Controller: Stick flattert an der Schwelle nicht', () => {
  const g = ready(), at = y => { g.poll([pad({}, [0, y, 0, 0])], DT); return g.held.up; };
  assert.equal(at(-0.4), false); assert.equal(at(-0.5), true); assert.equal(at(-0.4), true); assert.equal(at(-0.3), false);
});

test('Controller: leicht berührtes R2 feuert nicht', () => {
  const g = ready(); g.poll([pad({ 7: 0.2 })], DT); assert.equal(g.held.fire, false);
  g.poll([pad({ 7: 0.8 })], DT); assert.equal(g.held.fire, true);
});

test('Controller: der erste Tastendruck weckt ihn nur', () => {
  const g = new Gamepads(), r = g.poll([pad({ 0: 1 })], DT);
  assert.equal(r.used, true); assert.deepEqual(r.events, []);
  g.poll([pad()], DT); assert.deepEqual(g.poll([pad({ 0: 1 })], DT).events, ['ok']);
});

test('Controller: gehaltene Taste feuert nach einem Bildwechsel erst wieder nach dem Loslassen', () => {
  const g = ready(); g.poll([pad({ 0: 1 })], DT); g.release(); assert.equal(g.held.fire, false);
  g.poll([pad({ 0: 1 })], DT); assert.equal(g.held.fire, false);
  g.poll([pad()], DT); g.poll([pad({ 0: 1 })], DT); assert.equal(g.held.fire, true);
});

test('Controller: der weckende Tastendruck feuert auch im Flug erst nach dem Loslassen', () => {
  for (const [i, a] of [[0, 'fire'], [1, 'bomb'], [3, 'roll']]) {
    const g = new Gamepads(), press = b => { g.poll([pad(b)], DT); return g.held[a]; };
    assert.equal(press({ [i]: 1 }), false); assert.equal(press({ [i]: 1 }), false); assert.equal(press({}), false); assert.equal(press({ [i]: 1 }), true);
  }
  const b = pad({ 0: 1 }, [0, 0], { index: 1 }), g = ready(); g.poll([pad({ 0: 1 })], DT);
  g.poll([pad({ 0: 1 }), b], DT); assert.equal(g.held.fire, true);           // wer schon schießt, schießt weiter
  g.poll([pad(), b], DT); assert.equal(g.held.fire, false); assert.equal(g.poll([pad()], DT).dropped, false);
});

test('Controller: Druck zwischen letztem Bild und Bildwechsel wirkt erst nach dem Loslassen', () => {
  const g = ready(); g.release(); assert.deepEqual(g.poll([pad({ 0: 1, 1: 1, 15: 1 })], DT).events.includes('right'), false); assert.deepEqual(on(g), ['right']);
  g.poll([pad()], DT); assert.deepEqual(g.poll([pad({ 0: 1, 1: 1, 15: 1 })], DT).events, ['right', 'ok', 'back']); assert.deepEqual(on(g), ['bomb', 'fire', 'right']);
});

test('Controller: gehaltene Richtung wiederholt sich im Menü, nach einem Bildwechsel nicht mehr', () => {
  const g = ready(), count = n => { let c = 0; for (let i = 0; i < n; i++) c += g.poll([pad({ 15: 1 })], DT).events.length; return c; };
  assert.equal(count(1), 1); assert.equal(count(20), 0); assert.ok(count(40) >= 3);
  g.release(); assert.equal(count(60), 0); assert.equal(g.held.right, true);
});

test('Controller: schräger Stick löst im Menü nur die stärkere Richtung aus, im Flug wirken beide', () => {
  const g = ready(); assert.deepEqual(g.poll([pad({}, [0.88, -0.47, 0, 0])], DT).events, ['right']); assert.deepEqual(on(g), ['right', 'up']);
  assert.equal(ready().poll([pad({ 12: 1, 15: 1 })], DT).events.length, 1);
});

test('Controller: Menürichtung wechselt erst, wenn die alte losgelassen ist', () => {
  const g = ready(), at = (x, y) => g.poll([pad({}, [x, y, 0, 0])], DT).events;
  assert.deepEqual(at(0.69, -0.72), ['up']); assert.deepEqual(at(0.72, -0.69), []); assert.deepEqual(at(0.69, -0.72), []);   // pendelt um 45 Grad
  assert.deepEqual(at(1, -0.2), ['right']); assert.deepEqual(at(0.36, 0), []); assert.deepEqual(at(0, 0), []);
  assert.deepEqual(at(0.69, -0.72), ['up']); assert.deepEqual(at(0.36, -0.34), []);   // auf dem Weg zurück zur Mitte
});

test('Controller: nach einem Bildwechsel zählen Richtungen erst wieder ab der Mittelstellung', () => {
  const g = ready(), press = b => g.poll([pad(b)], DT).events;
  press({ 12: 1, 15: 1 }); g.release(); assert.deepEqual(press({ 15: 1 }), []); assert.deepEqual(press({}), []); assert.deepEqual(press({ 15: 1 }), ['right']);
});

test('Controller: Steuerkreuz geht auch ohne Stickachsen', () => {
  const g = ready(); assert.deepEqual(g.poll([pad({ 15: 1 }, [])], DT).events, ['right']); assert.deepEqual(on(g), ['right']);
});

test('Controller: Trennung wird einmal gemeldet und lässt nichts gedrückt', () => {
  const g = ready(); g.poll([pad({ 0: 1, 12: 1 })], DT);
  assert.equal(g.poll([null, null], DT).lost, true); assert.deepEqual(on(g), []); assert.equal(g.poll([], DT).lost, false);
});

test('Controller: fällt der benutzte aus, zählt das auch bei einem zweiten verbundenen als Trennung', () => {
  const b = (pressed, axes) => pad(pressed, axes, { index: 1 });
  for (const a of [pad({ 0: 1 }), pad({}, [1, 0, 0, 0])]) {
    const g = new Gamepads(); g.poll([pad(), b()], DT); g.poll([a, b()], DT); g.poll([pad(), b()], DT);
    const r = g.poll([null, b({ 0: 1 })], DT); assert.equal(r.lost, true); assert.equal(r.dropped, false); assert.deepEqual(r.events, ['ok']);   // ob der Druck zählt, entscheidet der Ablauf
    assert.equal(g.poll([null, b()], DT).lost, false);
  }
});

test('Controller: ein unbenutzter darf verschwinden, ein steuernder nicht', () => {
  const b = (pressed, axes) => pad(pressed, axes, { index: 1 }), two = () => { const g = new Gamepads(); g.poll([pad(), b()], DT); return g; };
  let g = two(); g.poll([pad({ 0: 1 }), b()], DT); assert.equal(g.poll([pad()], DT).lost, false);
  g = two(); g.poll([pad({ 15: 1 }), b({ 12: 1 })], DT); assert.equal(g.poll([pad({ 15: 1 })], DT).dropped, true); assert.equal(g.poll([pad({ 15: 1 })], DT).lost, false);
  g = two(); g.poll([pad({ 9: 1 }), b()], DT); assert.equal(g.poll([null, b()], DT).dropped, false);   // Options steuert nicht
});

test('Controller: ein neu erkannter zweiter löst beim Wecken nichts aus und stört den ersten nicht', () => {
  const b = (pressed, axes) => pad(pressed, axes, { index: 1 });
  let g = ready(); assert.deepEqual(g.poll([pad(), b({ 0: 1 })], DT).events, []); g.poll([pad(), b()], DT); assert.deepEqual(g.poll([pad(), b({ 0: 1 })], DT).events, ['ok']);
  g = ready(); assert.deepEqual(g.poll([pad({ 9: 1 }), b({ 0: 1 })], DT).events, ['pause']);
  g = ready(); const right = b({ 15: 1 }); assert.deepEqual(g.poll([pad(), right], DT).events, []); assert.deepEqual(g.poll([pad(), right], DT).events, []);
});

test('Controller: nur wirksame Flugaktionen zählen beim Ausfall als Steuern', () => {
  const gone = (g, ...left) => g.poll(left, DT).dropped, b = axes => pad({}, axes, { index: 1 });
  let g = ready(); g.poll([pad({}, [0.4, 0, 0, 0])], DT); assert.equal(g.held.right, false); assert.equal(gone(g), false);   // Schwelle nie erreicht
  g = ready(); g.poll([pad({ 0: 1 })], DT); g.release(); g.poll([pad({ 0: 1 })], DT); assert.equal(g.held.fire, false); assert.equal(gone(g), false);   // MG gesperrt
  g = ready(); g.poll([pad({}, [0.5, 0, 0, 0])], DT); g.poll([pad({}, [0.4, 0, 0, 0])], DT); assert.equal(g.held.right, true); assert.equal(gone(g), true);   // noch gehalten
  g = ready(); g.poll([pad(), b([0, 0])], DT); g.poll([pad({ 15: 1 }), b([0.4, 0])], DT); assert.equal(gone(g, pad({ 15: 1 })), false);   // nur der andere steuert
});

test('Controller: ohne Rolltaste im Flug bleibt sie wirkungslos und zählt nicht als Benutzung', () => {
  for (const [key, i] of [[false, 3], [false, 4], [true, 3], [true, 4]]) {
    const g = ready(); g.rollKey = key; assert.equal(g.poll([pad({ [i]: 1 })], DT).used, key);
    assert.equal(g.held.roll, key); const r = g.poll([], DT); assert.equal(r.dropped, key); assert.equal(r.lost, key);
  }
  let g = ready(); g.rollKey = false; g.poll([pad({ 3: 1, 15: 1 })], DT); assert.equal(g.poll([], DT).dropped, true);   // die Lenkung zählt weiter
  g = ready(); g.rollKey = false; g.poll([pad({ 3: 1 })], DT); g.rollKey = true; g.release();   // in den nächsten Flug hinein gehalten: weder Rolle noch neue Benutzung
  assert.equal(g.poll([pad({ 3: 1 })], DT).used, false); assert.equal(g.held.roll, false);
  g.poll([pad()], DT); assert.equal(g.poll([pad({ 3: 1 })], DT).used, true); assert.equal(g.held.roll, true);
});

test('Controller: Lenkung und Ausfall folgen bei zwei Controllern derselben Halteschwelle', () => {
  const b = (x, y = 0) => pad({}, [x, y, 0, 0], { index: 1 }), two = () => { const g = new Gamepads(); g.poll([pad(), b(0)], DT); return g; }, right = pad({}, [0.8, 0, 0, 0]);
  let g = two(); g.poll([right, b(0.4)], DT); g.poll([pad(), b(0.4)], DT);   // B hat die Schwelle nie erreicht und übernimmt deshalb nicht
  assert.equal(g.held.right, false); assert.equal(g.poll([pad()], DT).dropped, false);
  g = two(); g.poll([right, b(0.5)], DT); g.poll([pad(), b(0.4)], DT);       // hier schon
  assert.equal(g.held.right, true); assert.equal(g.poll([pad()], DT).dropped, true);
  g = two(); g.poll([right, b(0, -1)], DT); g.poll([right, b(0.4)], DT);     // B hat hochgezogen und losgelassen, nur A steuert noch
  assert.deepEqual(on(g), ['right']); assert.equal(g.poll([right], DT).dropped, false);
});

test('Controller: Richtungssperre löst sich erst, wenn beide Achsen in der Mitte sind', () => {
  const g = ready(), at = (x, y) => g.poll([pad({}, [x, y, 0, 0])], DT).events;
  at(0.4, -0.8); g.release(); assert.deepEqual(at(0.4, 0), []); assert.deepEqual(at(0.8, 0), []); assert.deepEqual(at(0, 0), []); assert.deepEqual(at(0.8, 0), ['right']);
});

test('Controller: neue Richtung kommt vor dem Bestätigen im selben Bild', () => {
  assert.deepEqual(ready().poll([pad({ 0: 1, 15: 1 })], DT).events, ['right', 'ok']);
});

test('Controller: leere Plätze und fremde Belegungen stören nicht', () => {
  const g = new Gamepads(); g.poll([null, pad({ 0: 1 }, [1, 1], { mapping: '' })], DT); assert.equal(g.on, false); assert.deepEqual(on(g), []);
  g.poll(undefined, DT); assert.equal(g.on, false);
});

test('Controller: Aufschriften passen zum Hersteller', () => {
  assert.equal(padNames('054c-09cc-DUALSHOCK 4 Wireless Controller').fire, '✕');
  assert.equal(padNames('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)').fire, 'B');
  assert.equal(padNames('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)').fire, 'A');
});

test('Controller: Aufschriften folgen dem benutzten, sonst dem ersten verbundenen Controller', () => {
  const xbox = b => pad(b, [0, 0], { index: 1, id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)' }), g = new Gamepads(), fire = (...l) => { g.poll(l, DT); return g.names.fire; };
  assert.equal(fire(null, xbox()), 'A'); assert.equal(fire(pad(), xbox()), '✕'); assert.equal(fire(pad(), xbox({ 0: 1 })), 'A'); assert.equal(fire(pad(), xbox()), 'A');
  assert.equal(fire(pad()), '✕'); assert.equal(fire(), '✕');
});

const table = () => [{}, {}].map(vacate), at = (index, pressed) => pad(pressed, [0, 0], { index }), sit = (seats, ...l) => seatPads(seats, l, DT), places = seats => seats.map(s => s.index);

test('Zu zweit: ein Controller gehört Pilot 2, von zweien der erste Pilot 1', () => {
  let s = table(); sit(s, at(0)); assert.deepEqual(places(s), [null, 0]);
  s = table(); sit(s, at(0), at(1)); assert.deepEqual(places(s), [0, 1]);
});

test('Zu zweit: wer einen Platz hat, behält ihn', () => {
  const s = table(); sit(s, at(0)); for (let i = 0; i < 3; i++) sit(s, at(0), at(1)); assert.deepEqual(places(s), [1, 0]);
  sit(s, at(1)); assert.deepEqual(places(s), [1, null]); sit(s, at(0), at(1)); assert.deepEqual(places(s), [1, 0]);
  s.forEach(vacate); sit(s, at(0), at(1)); assert.deepEqual(places(s), [0, 1]);
});

test('Zu zweit: jeder benutzte Controller zählt als Verlust, auch wenn der andere zuletzt dran war', () => {
  for (const gone of [0, 1]) {
    const s = table(), left = at(1 - gone); sit(s, at(0), at(1)); sit(s, at(0, { 0: 1 }), at(1, { 0: 1 })); sit(s, at(0), at(1)); sit(s, ...(gone ? [at(0, { 0: 1 }), at(1)] : [at(0), at(1, { 0: 1 })]));
    assert.equal(sit(s, left), true, `Controller ${gone}`); assert.equal(sit(s, left), false);
  }
});

test('Zu zweit: ein unbenutzter Controller darf ausgehen, auch nach dem Wechsel zur Tastatur', () => {
  const s = table(); sit(s, at(0)); assert.equal(sit(s), false);
  sit(s, at(0)); sit(s, at(0, { 0: 1 })); sit(s, at(0)); s[0].byPad = false; assert.equal(sit(s), true);   // Tasten von Pilot 1 ändern für Pilot 2 nichts
  sit(s, at(0)); sit(s, at(0, { 0: 1 })); sit(s, at(0)); s[1].byPad = false; assert.equal(sit(s), false);
});

test('Zu zweit: ein geräumter Platz meldet keinen Verlust aus dem letzten Dogfight', () => {
  const s = table(); sit(s, at(0)); sit(s, at(0, { 15: 1 })); s.forEach(vacate); assert.equal(sit(s, at(1)), false);
});

test('Zu zweit: springt sofort ein anderer Controller ein, zählt auch dessen Ausfall', () => {
  const s = table(), right = { 15: 1 }; sit(s, at(0), at(1)); sit(s, at(0), at(1, right));
  assert.equal(sit(s, at(0), at(2, right)), true); assert.deepEqual(places(s), [0, 2]);   // der neue hält dieselbe Richtung
  assert.equal(sit(s, at(0), at(2)), false); assert.equal(sit(s, at(0)), true);
});
