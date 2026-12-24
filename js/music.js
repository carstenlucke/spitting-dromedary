/* Musik aus dem Web-Audio-Baukasten: Instrumente, Notenschrift und Abspielgerät. Keine Tondateien.
   Zeitraster sind Sechzehntel, ein Takt hat 16 Schritte. Die Menümusik steht in songs.js, die zum Abspann in zeitreise.js, eine weitere zum Ausprobieren in variants.js. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {}, BAR = 16;
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  // ---------- Notenschrift ----------
  const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 5: [0, 7, 12], sus: [0, 5, 7], add9: [0, 4, 7, 14] };
  const pitch = s => { const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('Note? ' + s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  const chord = s => { const m = /^([A-G])([#b]?)(.*)$/.exec(s); if (!m || !CHORD[m[3]]) throw new Error('Akkord? ' + s); return { pc: (PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, iv: CHORD[m[3]] }; };
  // „d5 f#5.2 -“: Note, Länge in Rastereinheiten, Pause. Ergebnis: [Schritt, Länge, Töne, Stärke, Vorgänger]
  function line(str, { grid = 2, oct = 0, map = null, tonic = 2 } = {}) {
    const ev = []; let at = 0, prev = null;
    for (const tok of str.split(/[\s|]+/).filter(Boolean)) {
      const [p, l] = tok.split('.'), len = (l ? +l : 1) * grid;
      if (p !== '-') {
        let m = pitch(p); if (map) { const d = ((m - tonic) % 12 + 12) % 12; if (d in map) m += map[d] - d; }
        m += oct; const vel = at % BAR === 0 ? 1 : at % 4 === 0 ? 0.92 : 0.8;
        ev.push([at, len, [m], vel, prev]);
        prev = m;
      }
      at += len;
    }
    return { ev, len: at };
  }
  // Begleitung aus Akkorden. Muster je Takt: 1 3 5 7 8 Akkordton, 0 tiefe Quinte, C ganzer Akkord, _ halten, . Pause
  function comp(chords, pats, { grid = 2, base = 48 } = {}) {
    const bars = chords.split(/[\s|]+/).filter(Boolean), ev = []; pats = [].concat(pats);
    bars.forEach((b, i) => {
      const cs = b.split(',').map(chord), pat = pats[i % pats.length]; if (pat.length * grid !== BAR) throw new Error('Muster? ' + pat);
      const at = k => Math.floor(k / pat.length * cs.length);      // welcher Akkord des Takts gilt an dieser Stelle
      let c = '.';
      for (let k = 0; k < pat.length; k++) {
        if (pat[k] !== '_') c = pat[k]; else if (at(k) === at(k - 1)) continue;   // gehaltene Töne wechseln mit dem Akkord
        if (c === '.') continue;
        let n = 1; while (pat[k + n] === '_' && at(k + n) === at(k)) n++;
        const ch = cs[at(k)], r = base + ((ch.pc - base) % 12 + 12) % 12, iv = ch.iv;
        const tones = c === 'C' ? iv.map(x => base + ((ch.pc + x - base) % 12 + 12) % 12).filter((x, j, a) => a.indexOf(x) === j)
          : [r + ({ 1: 0, 3: iv[1], 5: iv[2] === 12 ? 7 : iv[2], 7: iv[3] || 12, 8: 12, 9: 12 + iv[1], 0: -5 })[c]];
        ev.push([i * BAR + k * grid, n * grid, tones, k === 0 ? 1 : 0.85, null]);
      }
    });
    return { ev, len: bars.length * BAR };
  }
  // Schlagwerk: x laut, o leise, . nichts; ein Muster je Takt
  function beat(pats) { const ev = []; pats = [].concat(pats); pats.forEach((p, i) => { if (p.length !== BAR) throw new Error('Schlag? ' + p); [...p].forEach((c, k) => { if (c !== '.') ev.push([i * BAR + k, 1, [60], c === 'x' ? 1 : 0.45, null]); }); }); return { ev, len: pats.length * BAR }; }
  // Morsezeichen, damit das Telegramm wirklich etwas sagt
  const MORSE = { a: '.-', d: '-..', e: '.', m: '--', o: '---', r: '.-.' };
  function morse(word, len) { const ev = []; let at = 0; for (const c of word) { for (const s of MORSE[c]) { const n = s === '-' ? 3 : 1; ev.push([at, n, [84], 1, null]); at += n + 1; } at += 2; } if (at > len) throw new Error('Morse zu lang'); return { ev, len }; }

  // ---------- Instrumente ----------
  const cache = new WeakMap(), kit = ctx => { let k = cache.get(ctx); if (!k) cache.set(ctx, k = { ks: new Map(), waves: {} }); return k; };
  function noiseBuf(ctx) { const k = kit(ctx); if (!k.noise) { k.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = k.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return k.noise; }
  function wave(ctx, name, amps) { const k = kit(ctx); return k.waves[name] || (k.waves[name] = ctx.createPeriodicWave(new Float32Array(amps.length + 1), new Float32Array([0, ...amps]))); }
  const G = (ctx, out) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); return g; };
  const F = (ctx, out, type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = Math.min(f, ctx.sampleRate / 2.2); n.Q.value = q; n.connect(out); return n; };
  function osc(ctx, out, t, end, f, type = 'sine', cents = 0) { const o = ctx.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.detune.value = cents; o.connect(out); o.start(t); o.stop(end); return o; }
  function hiss(ctx, out, t, end) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = true; s.connect(out); s.start(t, Math.random() * 1.5); s.stop(end); return s; }
  const hold = (g, t, a, peak, sus, dur, r) => { const p = g.gain, e = Math.max(t + a + 0.01, t + dur); p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(peak * sus, t + a, 0.12); p.setTargetAtTime(0, e, r / 4); return e + r * 1.6; };
  const hit = (g, t, peak, d) => { const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + 0.002); p.exponentialRampToValueAtTime(peak / 1000, t + d); return t + d + 0.02; };
  function vibrato(ctx, os, t, end, rate, cents, delay = 0.15) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(cents, t + delay, 0.12); l.connect(g); for (const o of os) g.connect(o.detune); l.start(t); l.stop(end); }
  // Gezupfte Saite nach Karplus und Strong, je Tonhöhe einmal berechnet
  function string(ctx, m, bright, decay) {
    const k = kit(ctx).ks, key = `${m} ${bright} ${decay}`; let b = k.get(key); if (b) return b;
    const sr = ctx.sampleRate, f = hz(m), N = Math.floor(sr / f - 0.5), n = Math.floor(sr * Math.min(3, decay * 1.6)); b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0), loss = 0.001 ** (1 / (f * decay));
    let lp = 0; for (let i = 0; i < N; i++) { lp += bright * ((Math.random() * 2 - 1) - lp); d[i] = lp; }
    let mean = 0; for (let i = 0; i < N; i++) mean += d[i] / N; let pk = 0; for (let i = 0; i < N; i++) { d[i] -= mean; pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < N; i++) d[i] /= pk;
    const c = (sr / f - 0.5) - N;                                  // Bruchteil der Periode, sonst sind hohe Töne verstimmt
    for (let i = N; i < n; i++) { const a = d[i - N], e = i - N - 1 >= 0 ? d[i - N - 1] : 0, z = i - N - 2 >= 0 ? d[i - N - 2] : 0; d[i] = loss * 0.5 * ((a + (e - a) * c) + (e + (z - e) * c)); }
    for (let i = 0; i < 400 && i < n; i++) d[n - 1 - i] *= i / 400;
    k.set(key, b); return b;
  }
  const pluck = (bright, decay, body = 0) => (x, out, t, m, dur, v) => {
    const s = x.createBufferSource(), g = G(x, out); s.buffer = string(x, m, bright, decay); g.gain.setValueAtTime(v * 0.8, t); g.gain.setTargetAtTime(0, t + dur + decay * 0.5, 0.12);
    if (body) { const b = F(x, g, 'peaking', body, 1.2); b.gain.value = 7; s.connect(b); } else s.connect(g); s.start(t); s.stop(t + dur + decay + 0.6);
  };
  const thud = (f0, f1, d, click = 0) => (x, out, t, m, dur, v) => { const g = G(x, out), e = hit(g, t, v, d), o = osc(x, g, t, e, f0); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.35); if (click) { const c = G(x, out), ce = hit(c, t, v * click, 0.03); hiss(x, F(x, c, 'bandpass', 1800, 0.8), t, ce); } };
  const puff = (type, f, q, d, k = 1) => (x, out, t, m, dur, v) => { const g = G(x, out), e = hit(g, t, v * k, d); hiss(x, F(x, g, type, f, q), t, e); };

  const I = {
    reed(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.05, v * 0.55, 0.85, dur * 0.95, 0.1), f = hz(m), a = F(x, g, 'bandpass', 1150, 1.1), l = F(x, a, 'lowpass', 3200); const o = osc(x, l, t, e, f, 'sawtooth', -50), o2 = osc(x, l, t, e, f, 'square', -44); for (const q of [o, o2]) q.detune.linearRampToValueAtTime(q === o ? 0 : 6, t + 0.08); vibrato(x, [o, o2], t, e, 5.8, 22, 0.22); },
    ney(x, out, t, m, dur, v) { const g = G(x, out), e = hold(g, t, 0.09, v * 0.42, 0.9, dur * 0.97, 0.16), f = hz(m), w = wave(x, 'ney', [1, 0.32, 0.14, 0.05, 0.03]), o = osc(x, g, t, e, f, w, -60); o.detune.linearRampToValueAtTime(0, t + 0.12); vibrato(x, [o], t, e, 5, 24, 0.3); const b = G(x, g); b.gain.value = 0.55; hiss(x, F(x, b, 'bandpass', f * 2, 2.2), t, e); },
    oud: pluck(0.38, 1.7, 320),
    lyre: pluck(0.8, 1.3),
    pad(x, out, t, m, dur, v) { const g = G(x, out), p = g.gain, f = hz(m), end = t + dur; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v * 0.13, t + Math.min(1.1, dur * 0.5)); p.setTargetAtTime(0, end, 0.45); const l = F(x, g, 'lowpass', 500, 0.6); l.frequency.linearRampToValueAtTime(1300, t + dur * 0.6); for (const c of [-11, 0, 11]) osc(x, l, t, end + 2.2, f, 'sawtooth', c); },
    dum: thud(150, 78, 0.5, 0.12),
    putt: thud(85, 48, 0.13, 0.35),
    tek: puff('bandpass', 2500, 1.8, 0.07, 0.9),
    clap(x, out, t, m, dur, v) { for (const d of [0, 0.012, 0.026]) puff('bandpass', 1500, 1.1, d === 0.026 ? 0.13 : 0.02, 0.6)(x, out, t + d, m, dur, v); },
    tamb(x, out, t, m, dur, v) { puff('bandpass', 8200, 2.5, 0.12, 0.6)(x, out, t, m, dur, v); },
    camelbell(x, out, t, m, dur, v) { for (const [f, a, d] of [[812, 0.2, 0.7], [1233, 0.13, 0.45], [2210, 0.06, 0.25]]) { const g = G(x, out), e = hit(g, t, v * a, d); osc(x, g, t, e, f); } },
    morse(x, out, t, m, dur, v) { const g = x.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.004); g.gain.setValueAtTime(0.16, t + dur * 0.85); g.gain.linearRampToValueAtTime(0, t + dur * 0.85 + 0.006); osc(x, g, t, t + dur + 0.02, 694); puff('bandpass', 2600, 3, 0.02, 0.7)(x, out, t, m, dur, v); }
  };

  // ---------- Abspielgerät ----------
  // Ein Deck spielt einen Teil eines Stücks in der Schleife. Die Spuren laufen immer im selben Takt, Menüwechsel blenden nur ihre Lautstärke.
  class Deck {
    constructor(P, song, part, at) {
      const x = P.ctx; Object.assign(this, { P, song, part, t0: at, step: 0, live: true, bus: new Map(), len: part.bars * BAR, tick: 60 / part.bpm / 4 });
      this.out = x.createGain(); this.out.gain.value = 0; this.lp = F(x, this.out, 'lowpass', 18000, 0.3); this.wet = x.createGain(); this.wet.connect(this.lp);
      this.out.connect(P.master);
    }
    line(id, def) {
      let b = this.bus.get(id); if (b) return b; const x = this.P.ctx, g = x.createGain(), p = x.createStereoPanner ? x.createStereoPanner() : x.createGain(); g.gain.value = 0; if (p.pan) p.pan.value = def.pan || 0; g.connect(p); p.connect(this.wet);
      const s = x.createGain(); s.gain.value = def.send === undefined ? 0.16 : def.send; p.connect(s); s.connect(this.P.verb(this));
      b = { g, on: 0 }; this.bus.set(id, b); return b;
    }
    // beat: Die neuen Spuren sind kurz vor when schon offen, damit ihr erster Schlag in voller Stärke kommt
    scene(sc, era, when, quick, beat) {
      this.sc = sc; this.era = era;
      for (const [id, d] of Object.entries(this.part.tracks)) {
        let k = d.era !== undefined && d.era !== era ? 0 : sc.mix ? (sc.mix[id] !== undefined ? sc.mix[id] : sc.mix[d.role] !== undefined ? sc.mix[d.role] : sc.mix['*'] || 0) : d.extra ? 0 : 1;
        k *= d.vol; const b = this.bus.get(id); if (!b && !k) continue; const l = this.line(id, d); if (l.on === k) continue; l.on = k;
        const cut = beat && k, from = cut ? when - 0.02 : when; l.g.gain.cancelScheduledValues(from); l.g.gain.setTargetAtTime(k, from, quick || cut ? 0.005 : sc.fade || 0.13);
      }
      this.lp.frequency.setTargetAtTime(sc.lp || 18000, when, 0.12);
      const trim = sc.trim ? sc.trim[era] || sc.trim[0] : 1;   // gemessener Lautheitsabgleich, je Zeitalter oder einer für alle
      this.out.gain.cancelScheduledValues(when); this.out.gain.setTargetAtTime((sc.vol || 1) * trim, when, quick ? 0.03 : 0.15);
    }
    // so tun, als liefe der Teil schon „at“ Sekunden; der nächste Schritt liegt knapp in der Zukunft. Negativ: Er beginnt erst noch, und zwar mit dem ersten Schlag
    seek(at, now) { this.step = at < 0 ? 0 : Math.ceil((at + 0.06) / this.tick); this.t0 = now - at; }
    pump(until) {
      const x = this.P.ctx;
      for (;;) {
        const t = this.t0 + this.step * this.tick; if (t >= until || !this.live) return;
        const era = this.eras ? this.eras(this.step * this.tick) : this.era; if (era !== this.era) this.scene(this.sc, era, t, false, true);   // das Orchester wechselt mit dem Schritt, nicht mit dem Bild
        const pass = Math.floor(this.step / this.len);
        for (const [id, d] of Object.entries(this.part.tracks)) {
          const b = this.bus.get(id); if (!b || !b.on || d.pass && !d.pass[pass % d.pass.length]) continue;
          const ev = d.at || (d.at = index(d)), list = ev[this.step % d.len]; if (!list) continue;
          const sw = d.swing || this.part.swing || 0, late = this.step % 4 === 2 ? sw * 0.667 : this.step % 4 === 3 ? sw * 0.4 : 0;
          for (const [, n, tones, v, prev] of list) {
            if (d.chance && Math.random() > d.chance) continue;
            const human = Math.random() * 0.006;
            tones.forEach((m, i) => I[d.inst](x, b.g, Math.max(t + late * this.tick + human + (d.strum || 0) * i, x.currentTime), m, n * this.tick * (d.gate || 1), v * (0.94 + Math.random() * 0.06), prev));
          }
        }
        this.step++;
      }
    }
    stop(fade) { const t = this.P.ctx.currentTime; this.live = false; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, fade / 4); setTimeout(() => { this.out.disconnect(); this.wet.disconnect(); if (this.send) this.send.disconnect(); }, fade * 1000 + 900); }
  }
  const index = d => { const a = []; for (const e of d.ev) (a[e[0]] || (a[e[0]] = [])).push(e); return a; };

  class Player {
    constructor(ctx, dest) {
      this.ctx = ctx; this.master = ctx.createGain(); this.master.gain.value = 1;
      const c = ctx.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 3; c.attack.value = 0.005; c.release.value = 0.2; this.master.connect(c);
      this.gate = ctx.createGain(); this.quiet = false; c.connect(this.gate); this.gate.connect(dest);   // hinter Hall und Kompressor, damit silence() auch den Nachhall erfasst
      const sr = ctx.sampleRate, n = Math.floor(sr * 1.7), ir = ctx.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); d[i] = lp * (1 - i / n) ** 3.2; } }
      this.room = ctx.createConvolver(); this.room.buffer = ir; this.room.connect(this.master);
    }
    // Jedes Deck hat einen eigenen Weg in den Hall, damit er beim Wechsel mit verschwindet
    verb(deck) { if (!deck.send) { deck.send = this.ctx.createGain(); deck.send.gain.value = 1; deck.send.connect(this.room); } return deck.send; }
    // at: Stelle im Teil in Sekunden, an der die Musik gerade sein soll, vor dem Einsatz negativ; null: sie läuft frei
    // eras: Zeitalter je Stelle im Teil, wenn es sich unterwegs ändert; era gilt dann nur für den Einstieg
    play(song, scene, era = 0, wait = 0, at = null, eras = null) {
      const sc = song.scenes[scene], now = this.ctx.currentTime;
      if (this.quiet) { this.quiet = false; this.fadeGate(1, now); }
      const off = at !== null && this.deck && Math.abs(now - this.deck.t0 - at) > 0.2;   // Bild und Ton sind auseinandergelaufen
      if (!off && this.deck && this.deck.song === song && this.deck.sc && this.deck.sc.part === sc.part) { this.deck.eras = eras; if (eras) era = this.deck.era; if (this.deck.sc !== sc || this.deck.era !== era) this.deck.scene(sc, era, now); }
      else { const had = this.stop(0.5); this.deck = new Deck(this, song, song.parts[sc.part], now + Math.max(wait, had ? 0.3 : 0.06)); if (at !== null) this.deck.seek(at, now); this.deck.eras = eras; this.deck.scene(sc, era, now, true); }
      this.pump();
    }
    stop(fade = 0.8) { if (!this.deck) return false; if (this.deck.send) this.deck.send.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 4); this.deck.stop(fade); this.deck = null; return true; }
    // Sofort still: Schon geplante Töne und der Hall klingen sonst weiter, auch ohne ein weiteres Bild
    silence() { if (this.quiet) return; this.quiet = true; this.fadeGate(0, this.ctx.currentTime); this.stop(0.05); }
    fadeGate(v, t) { const g = this.gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, 0.008); }   // gerade lang genug, dass es nicht knackt
    pump(ahead = 0.22) {
      const d = this.deck, now = this.ctx.currentTime; if (!d) return;
      const late = now - (d.t0 + d.step * d.tick); if (late > 0.05) d.t0 += late + 0.05;   // nach einer Unterbrechung, etwa im Hintergrund-Tab, an derselben Stelle weiter
      d.pump(now + ahead);
    }
  }

  // ---------- Bindeglied zum Spiel ----------
  // update() wird in jedem Bild aufgerufen. scene: map, scores, controls, settings, pause, won, lost oder null für Stille; era: Zeitalter ab 0.
  // Der Abspann gibt zusätzlich sein Stück und die Stelle darin vor, damit Bild und Takt zusammenpassen
  const JINGLE = 1.35;                                              // so lange klingt die Schlussmelodie aus audio.js, danach setzt die Musik ein
  let player = null;
  KK.music = {
    song: 'karawane',
    update(scene, era = 0, { song: name = this.song, at = null, eras = null } = {}) {
      if (!scene) { if (player) player.silence(); return; }          // auch bei angehaltenem Ton, sonst klingt der Rest beim Fortsetzen nach
      const ctx = KK.audio.ctx, song = KK.SONGS[name]; if (!ctx || ctx.state !== 'running' || !song) return;
      if (!player) { const g = ctx.createGain(); g.gain.value = 1.75; g.connect(KK.audio.out); player = new Player(ctx, g); }
      player.play(song, scene, era, scene === 'won' || scene === 'lost' ? JINGLE : 0, at, eras);
    }
  };
  // Hilfen für Stücke in Kurzform: Spur aus Instrument, Rolle, Lautstärke und Noten
  const track = (inst, role, vol, notes, more) => Object.assign({ inst, role, vol }, notes, more);
  const KEYER = track('morse', 'keyer', 0.5, morse('dromedar', 128), { extra: true, send: 0.05, pan: 0.35 });
  const IDLE = track('putt', 'idle', 0.5, beat(['x.o.x.o.x.o.x.o.']), { extra: true, send: 0.04 });
  const rep = (s, n) => Array(n).fill(s).join(' ');
  KK.SONGS = {};
  KK.Music = { line, comp, beat, track, rep, KEYER, IDLE, INSTRUMENTS: I, BAR, tools: { hz, wave, G, F, osc, hiss, hold, hit, vibrato, pluck, thud, puff } };
})(typeof window === 'undefined' ? globalThis : window);
