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
  const DIRS = Object.keys(STICK), HELD = ['up', 'down', 'left', 'right', 'fire', 'bomb'], MENU = ['ok', 'back', 'pause'];
  const PS = { fire: '✕', fire2: 'R2', bomb: '○', bomb2: 'R1', pause: 'Options' };
  const NINTENDO = { fire: 'B', fire2: 'ZR', bomb: 'A', bomb2: 'R', pause: '+' };
  const OTHER = { fire: 'A', fire2: 'RT', bomb: 'B', bomb2: 'RB', pause: 'Menü' };
  // Aufschrift der Tasten; die Kennung enthält je nach Browser den Namen oder nur die Herstellernummer
  const padNames = id => /057e|nintendo|switch|joy-con|^pro controller/i.test(id) ? NINTENDO : /054c|sony|playstation|dualshock|dualsense|^wireless controller/i.test(id) ? PS : OTHER;

  // Wie weit ein Controller eine Aktion drückt: Tasten ganz oder gar nicht, der Stick stufenlos
  const push = (p, a) => Math.max(BUTTONS[a].some(i => p.buttons[i] && p.buttons[i].value > TRIGGER) ? 1 : 0, STICK[a] ? (p.axes[STICK[a][0]] || 0) * STICK[a][1] : 0);

  class Gamepads {
    constructor() { this.on = false; this.names = PS; this.raw = {}; this.held = {}; this.blocked = {}; this.nav = null; this.locked = false; this.repeat = null; }
    // Einmal je Bild mit navigator.getGamepads() aufrufen. used: gerade betätigt, lost: gerade getrennt, events: neu gedrückte Menüaktionen
    poll(list, dt) {
      const pads = Array.from(list || []).filter(p => p && p.connected && p.mapping === 'standard'), was = this.raw, fresh = !this.on && pads.length > 0, lost = this.on && !pads.length;
      const raw = this.raw = {}; this.on = pads.length > 0;
      const force = a => Math.max(0, ...pads.map(p => push(p, a)));
      for (const a in BUTTONS) raw[a] = force(a) > (was[a] ? OFF : ON);
      for (const a of HELD) { if (!raw[a]) this.blocked[a] = false; this.held[a] = raw[a] && !this.blocked[a]; }
      const active = pads.find(p => p.buttons.some(b => b.value > TRIGGER)) || (fresh && pads[0]); if (active) this.names = padNames(active.id);
      const used = Object.keys(raw).some(a => raw[a] && !was[a]);
      // Browser melden den Controller erst mit dem ersten Tastendruck. Der weckt ihn nur und löst noch nichts aus.
      const events = fresh ? [] : MENU.filter(a => raw[a] && !was[a]);
      // Menüs folgen nur einer Richtung, auch wenn der Stick schräg steht: der stärksten, bis sie losgelassen wird
      this.locked = (this.locked || fresh) && DIRS.some(a => raw[a]);
      if (this.locked || !raw[this.nav]) {
        this.nav = this.locked ? null : DIRS.filter(a => force(a) > ON).sort((a, b) => force(b) - force(a))[0] || null;
        this.repeat = this.nav && { a: this.nav, t: WAIT }; if (this.nav) events.push(this.nav);
      } else if ((this.repeat.t -= dt) <= 0) { this.repeat.t = EVERY; events.push(this.repeat.a); }
      return { used, lost, events };
    }
    // Beim Wechsel zwischen Menü und Flug: MG, Bombe und Menürichtungen wirken erst nach dem Loslassen wieder
    release() { this.nav = this.repeat = null; this.locked = DIRS.some(a => this.raw[a]); for (const a of ['fire', 'bomb']) if (this.raw[a]) { this.blocked[a] = true; this.held[a] = false; } }
  }
  Object.assign(KK, { Gamepads, padNames });
})(typeof window === 'undefined' ? globalThis : window);
