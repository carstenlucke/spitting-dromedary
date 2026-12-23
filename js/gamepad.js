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
    constructor() { this.on = false; this.known = []; this.busy = []; this.index = null; this.names = PS; this.raw = {}; this.held = {}; this.blocked = {}; this.nav = null; this.locked = false; this.repeat = null; }
    // Einmal je Bild mit navigator.getGamepads() aufrufen. used: gerade betätigt, events: neu gedrückte Menüaktionen.
    // lost: der zuletzt benutzte oder ein gerade steuernder Controller ist weg, dropped: er hat dabei noch gesteuert
    poll(list, dt) {
      const pads = Array.from(list || []).filter(p => p && p.connected && p.mapping === 'standard'), was = this.raw, first = !this.on && pads[0];
      const here = pads.map(p => p.index), old = pads.filter(p => this.known.includes(p.index)), added = pads.filter(p => !old.includes(p));
      const gone = i => !here.includes(i), dropped = this.busy.some(gone), lost = dropped || (this.index !== null && gone(this.index));
      const raw = this.raw = {}; this.on = pads.length > 0; this.known = here;
      const force = a => Math.max(0, ...pads.map(p => push(p, a)));
      for (const a in BUTTONS) raw[a] = force(a) > (was[a] ? OFF : ON);
      for (const a of HELD) { if (!raw[a]) this.blocked[a] = false; this.held[a] = raw[a] && !this.blocked[a]; }
      // Wer steuert gerade wirklich? Leichter Ausschlag unter der Schwelle und gesperrte Tasten zählen nicht
      this.busy = pads.filter(p => HELD.some(a => this.held[a] && push(p, a) > (this.busy.includes(p.index) ? OFF : ON))).map(p => p.index);
      // Der bisherige Controller bleibt der benutzte, solange er selbst etwas drückt
      if (gone(this.index)) this.index = null;
      const uses = p => Object.keys(BUTTONS).some(a => push(p, a) > ON), active = pads.find(p => p.index === this.index && uses(p)) || pads.find(uses);
      if (active) this.index = active.index; if (active || first) this.names = padNames((active || first).id);
      const used = Object.keys(raw).some(a => raw[a] && !was[a]);
      // Browser melden den Controller erst mit dem ersten Tastendruck. Der weckt ihn nur und löst noch nichts aus.
      const events = MENU.filter(a => raw[a] && !was[a] && old.some(p => push(p, a) > ON));
      // Menüs folgen nur einer Richtung, auch wenn der Stick schräg steht: der stärksten, bis sie losgelassen wird
      this.locked = (this.locked || added.some(p => DIRS.some(a => push(p, a) > OFF))) && DIRS.some(a => force(a) > OFF);
      if (this.locked || !raw[this.nav]) {
        this.nav = this.locked ? null : DIRS.filter(a => force(a) > ON).sort((a, b) => force(b) - force(a))[0] || null;
        this.repeat = this.nav && { a: this.nav, t: WAIT }; if (this.nav) events.unshift(this.nav);   // erst wählen, dann bestätigen
      } else if ((this.repeat.t -= dt) <= 0) { this.repeat.t = EVERY; events.push(this.repeat.a); }
      return { used, lost, dropped, events: lost ? [] : events };   // bei einer Trennung öffnet sich die Pause, die soll niemand im selben Bild wegklicken
    }
    // Beim Wechsel zwischen Menü und Flug: MG, Bombe und Menürichtungen wirken erst nach dem Loslassen wieder
    release() { this.nav = this.repeat = null; this.locked = DIRS.some(a => this.raw[a]); for (const a of ['fire', 'bomb']) if (this.raw[a]) { this.blocked[a] = true; this.held[a] = false; } }
  }
  Object.assign(KK, { Gamepads, padNames });
})(typeof window === 'undefined' ? globalThis : window);
