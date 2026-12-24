/* Controller: übersetzt Sticks und Tasten der Gamepad API in Flug- und Menüaktionen, ohne DOM. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  // Tastennummern der Standardbelegung. Sie zählen nach Lage, nicht nach Aufschrift: 0 liegt unten (✕, bei Nintendo B), 1 rechts (○, bei Nintendo A), 3 oben (△, bei Nintendo X).
  const BUTTONS = { up: [12], down: [13], left: [14], right: [15], fire: [0, 7], bomb: [1, 5], roll: [3, 4], ok: [0], back: [1], pause: [9] };
  const STICK = { up: [1, -1], down: [1, 1], left: [0, -1], right: [0, 1] };   // Achse und Richtung des linken Sticks
  const ON = 0.45, OFF = 0.35;                                     // Ausschlag zum Auslösen und zum Halten, damit nichts flattert
  const TRIGGER = 0.4;                                             // so weit müssen R2 und ZR gedrückt sein
  const WAIT = 0.4, EVERY = 0.15;                                  // gehaltene Richtungen wiederholen sich in Menüs
  const DIRS = Object.keys(STICK), HELD = ['up', 'down', 'left', 'right', 'fire', 'bomb', 'roll'], TRIGGERS = ['fire', 'bomb', 'roll'], MENU = ['ok', 'back', 'pause'];
  const PS = { fire: '✕', fire2: 'R2', bomb: '○', bomb2: 'R1', roll: '△', roll2: 'L1', pause: 'Options' };
  const NINTENDO = { fire: 'B', fire2: 'ZR', bomb: 'A', bomb2: 'R', roll: 'X', roll2: 'L', pause: '+' };
  const OTHER = { fire: 'A', fire2: 'RT', bomb: 'B', bomb2: 'RB', roll: 'Y', roll2: 'LB', pause: 'Menü' };
  // Aufschrift der Tasten; die Kennung enthält je nach Browser den Namen oder nur die Herstellernummer
  const padNames = id => /057e|nintendo|switch|joy-con|^pro controller/i.test(id) ? NINTENDO : /054c|sony|playstation|dualshock|dualsense|^wireless controller/i.test(id) ? PS : OTHER;

  // Wie weit ein Controller eine Aktion drückt: Tasten ganz oder gar nicht, der Stick stufenlos
  const push = (p, a) => Math.max(BUTTONS[a].some(i => p.buttons[i] && p.buttons[i].value > TRIGGER) ? 1 : 0, STICK[a] ? (p.axes[STICK[a][0]] || 0) * STICK[a][1] : 0);

  class Gamepads {
    // rollKey: ob die Rolltaste im laufenden Flug wirkt. Sonst steuert sie nichts und zeigt auch nicht an, dass jemand den Controller benutzt
    constructor() { this.rollKey = true; this.on = false; this.down = {}; this.index = null; this.names = PS; this.raw = {}; this.held = {}; this.blocked = {}; this.fresh = false; this.nav = null; this.locked = false; this.repeat = null; }
    // Einmal je Bild mit navigator.getGamepads() aufrufen. used: gerade betätigt, events: neu gedrückte Menüaktionen.
    // lost: der zuletzt benutzte oder ein gerade steuernder Controller ist weg, dropped: er hat dabei noch gesteuert
    poll(list, dt) {
      const pads = Array.from(list || []).filter(p => p && p.connected && p.mapping === 'standard'), was = this.raw;
      // down: was jeder Controller für sich gerade drückt. Daraus folgt alles Weitere, auch wer beim Trennen gesteuert hat.
      // Eine wirkungslose Rolltaste steht auch darin, sonst sähe sie nach einem Wechsel des Rollmodus wie frisch gedrückt aus
      const before = this.down, down = this.down = {}, raw = this.raw = {}; this.on = pads.length > 0;
      for (const p of pads) { const d = down[p.index] = {}, b = before[p.index] || {}; for (const a in BUTTONS) d[a] = push(p, a) > (b[a] ? OFF : ON); }
      // blocked: Waffen und Rolle, die je Controller erst nach dem Loslassen wirken, weil der Druck ihn geweckt hat oder von vor dem Bildwechsel stammt
      const stuck = this.blocked, blocked = this.blocked = {};
      for (const { index: i } of pads) { blocked[i] = {}; for (const a of TRIGGERS) blocked[i][a] = down[i][a] && (!before[i] || this.fresh || stuck[i][a]); }
      this.fresh = false;
      const dropped = Object.keys(before).some(i => !down[i] && HELD.some(a => before[i][a] && !stuck[i][a] && this.held[a])), lost = dropped || (this.index !== null && !down[this.index]);
      const old = pads.filter(p => before[p.index]), added = pads.filter(p => !before[p.index]), force = a => Math.max(0, ...pads.map(p => push(p, a)));
      for (const a in BUTTONS) raw[a] = pads.some(p => down[p.index][a]);
      const works = a => a !== 'roll' || this.rollKey;
      for (const a of HELD) this.held[a] = works(a) && pads.some(p => down[p.index][a] && !blocked[p.index][a]);
      // Der bisherige Controller bleibt der benutzte, solange er selbst etwas drückt
      if (lost && !down[this.index]) this.index = null;
      const uses = p => Object.keys(BUTTONS).some(a => works(a) && down[p.index][a]), active = pads.find(p => p.index === this.index && uses(p)) || pads.find(uses);
      if (active) this.index = active.index;
      const shown = pads.find(p => p.index === this.index) || pads[0]; if (shown) this.names = padNames(shown.id);
      const used = Object.keys(raw).some(a => works(a) && raw[a] && !was[a]);
      // Browser melden den Controller erst mit dem ersten Tastendruck. Der weckt ihn nur und löst noch nichts aus.
      const events = MENU.filter(a => raw[a] && !was[a] && old.some(p => down[p.index][a]));
      // Menüs folgen nur einer Richtung, auch wenn der Stick schräg steht: der stärksten, bis sie losgelassen wird
      this.locked = (this.locked || added.some(p => DIRS.some(a => push(p, a) > OFF))) && DIRS.some(a => force(a) > OFF);
      if (this.locked || !raw[this.nav]) {
        this.nav = this.locked ? null : DIRS.filter(a => force(a) > ON).sort((a, b) => force(b) - force(a))[0] || null;
        this.repeat = this.nav && { a: this.nav, t: WAIT }; if (this.nav) events.unshift(this.nav);   // erst wählen, dann bestätigen
      } else if ((this.repeat.t -= dt) <= 0) { this.repeat.t = EVERY; events.push(this.repeat.a); }
      return { used, lost, dropped, events };
    }
    // Beim Wechsel zwischen Menü und Flug: MG, Bombe, Rolle und Menürichtungen wirken erst nach dem Loslassen wieder.
    // Was gedrückt ist, entscheidet erst das nächste poll(), denn seit dem letzten kann etwas dazugekommen sein
    release() { this.nav = this.repeat = null; this.locked = this.fresh = true; for (const a of TRIGGERS) this.held[a] = false; }
  }

  /* ---------- Zu zweit: je Platz ein eigener Controller ---------- */
  // Platz räumen, zum Beispiel vor einem neuen Dogfight. byPad: zuletzt hat hier der Controller gesteuert, nicht Tastatur oder Berührung
  const vacate = seat => Object.assign(seat, { pad: new Gamepads(), index: null, byPad: false });
  // Einmal je Bild. Der einzige Controller gehört Pilot 2, denn an der Tastatur sitzt schon jemand; von zweien gehört der erste Pilot 1.
  // Wer einen Platz hat, behält ihn, auch wenn der andere Controller ausgeht oder einer dazukommt.
  // Gibt zurück, ob jemand den Controller verloren hat, mit dem er gerade spielt; ein unbenutzter darf ausgehen
  function seatPads(seats, list, dt) {
    const all = Array.from(list || []).filter(p => p && p.connected && p.mapping === 'standard'); let gone = false;
    for (const s of seats) if (s.index !== null && !all.some(p => p.index === s.index)) {   // erst abmelden, dann neu vergeben: Wer sofort einspringt, fängt ohne die alten Eingaben an
      const { lost, dropped } = s.pad.poll([], dt); if (lost && (s.byPad || dropped)) gone = true;
      s.index = null; s.byPad = false;
    }
    const free = all.filter(p => !seats.some(s => s.index === p.index));
    if (free.length > 1 && seats.every(s => s.index === null)) seats[0].index = free.shift().index;
    for (const s of [seats[1], seats[0]]) if (s.index === null && free.length) s.index = free.shift().index;
    for (const s of seats) if (s.pad.poll(all.filter(p => p.index === s.index), dt).used) s.byPad = true;
    return gone;
  }
  Object.assign(KK, { Gamepads, padNames, vacate, seatPads });
})(typeof window === 'undefined' ? globalThis : window);
