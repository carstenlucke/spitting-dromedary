/* Controller: übersetzt Sticks und Tasten der Gamepad API in Flug- und Menüaktionen, ohne DOM. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  // Tastennummern der Standardbelegung. Sie zählen nach Lage, nicht nach Aufschrift: 0 liegt unten (✕, bei Nintendo B), 1 rechts (○, bei Nintendo A).
  const BUTTONS = { up: [12], down: [13], left: [14], right: [15], fire: [0, 7], bomb: [1, 5], ok: [0], back: [1], pause: [9] };
  const STICK = { up: [1, -1], down: [1, 1], left: [0, -1], right: [0, 1] };   // Achse und Richtung des linken Sticks
  const ON = 0.45, OFF = 0.35;                                     // Ausschlag zum Auslösen und zum Halten, damit nichts flattert
  const TRIGGER = 0.4;                                             // so weit müssen R2 und ZR gedrückt sein
  const WAIT = 0.4, EVERY = 0.15;                                  // gehaltene Richtungen wiederholen sich in Menüs
  const HELD = ['up', 'down', 'left', 'right', 'fire', 'bomb'], MENU = ['up', 'down', 'left', 'right', 'ok', 'back', 'pause'];
  const PS = { fire: '✕', fire2: 'R2', bomb: '○', bomb2: 'R1', pause: 'Options' };
  const NINTENDO = { fire: 'B', fire2: 'ZR', bomb: 'A', bomb2: 'R', pause: '+' };
  const OTHER = { fire: 'A', fire2: 'RT', bomb: 'B', bomb2: 'RB', pause: 'Menü' };
  // Aufschrift der Tasten; die Kennung enthält je nach Browser den Namen oder nur die Herstellernummer
  const padNames = id => /057e|nintendo|switch|joy-con|^pro controller/i.test(id) ? NINTENDO : /054c|sony|playstation|dualshock|dualsense|^wireless controller/i.test(id) ? PS : OTHER;

  class Gamepads {
    constructor() { this.on = false; this.names = PS; this.raw = {}; this.held = {}; this.blocked = {}; this.repeat = null; }
    // Einmal je Bild mit navigator.getGamepads() aufrufen. used: gerade betätigt, lost: gerade getrennt, events: neu gedrückte Menüaktionen
    poll(list, dt) {
      const pads = Array.from(list || []).filter(p => p && p.connected && p.mapping === 'standard'), was = this.raw, fresh = !this.on && pads.length > 0, lost = this.on && !pads.length;
      const raw = this.raw = {}; this.on = pads.length > 0;
      for (const a in BUTTONS) raw[a] = pads.some(p => BUTTONS[a].some(i => p.buttons[i] && p.buttons[i].value > TRIGGER) || (STICK[a] && p.axes[STICK[a][0]] * STICK[a][1] > (was[a] ? OFF : ON)));
      for (const a of HELD) { if (!raw[a]) this.blocked[a] = false; this.held[a] = raw[a] && !this.blocked[a]; }
      const active = pads.find(p => p.buttons.some(b => b.value > TRIGGER)) || (fresh && pads[0]); if (active) this.names = padNames(active.id);
      const used = Object.keys(raw).some(a => raw[a] && !was[a]);
      // Browser melden den Controller erst mit dem ersten Tastendruck. Der weckt ihn nur und löst noch nichts aus.
      const events = fresh ? [] : MENU.filter(a => raw[a] && !was[a]);
      for (const a of events) if (STICK[a]) this.repeat = { a, t: WAIT };
      if (this.repeat && !raw[this.repeat.a]) this.repeat = null;
      if (this.repeat && !events.includes(this.repeat.a) && (this.repeat.t -= dt) <= 0) { this.repeat.t = EVERY; events.push(this.repeat.a); }
      return { used, lost, events };
    }
    // Beim Wechsel zwischen Menü und Flug: MG und Bombe wirken erst nach dem Loslassen wieder, Richtungen wiederholen sich nicht weiter
    release() { this.repeat = null; for (const a of ['fire', 'bomb']) if (this.raw[a]) { this.blocked[a] = true; this.held[a] = false; } }
  }
  Object.assign(KK, { Gamepads, padNames });
})(typeof window === 'undefined' ? globalThis : window);
