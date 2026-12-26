/* Töne aus dem Web-Audio-Baukasten: Schwingungen und Rauschen, keine Tondateien. */
(function (root) {
  'use strict';
  const KK = root.KK;
  let ac, out, engine, engGain, noiseBuf, muted = false, last = {};
  // iOS schaltet Web Audio mit dem Stummschalter ab, außer die Seite meldet sich als Wiedergabe an. Bei „Ton aus“ darf fremde Musik weiterlaufen.
  const session = () => { try { if (root.navigator.audioSession) root.navigator.audioSession.type = muted ? 'ambient' : 'playback'; } catch (e) { /* egal */ } };
  const A = KK.audio = {
    get ctx() { return ac; }, get out() { return out; },            // für die Musik, damit „Ton aus“ auch sie stummschaltet
    get running() { return !!ac && ac.state === 'running'; },
    unlock() {
      if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }   // 'suspended', auf iOS nach Anruf oder App-Wechsel auch 'interrupted'
      const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      session();
      try {
        ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); let v = 0;
        for (let i = 0; i < d.length; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v; }
        const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; engGain = ac.createGain(); engGain.gain.value = 0;
        engine = ac.createOscillator(); engine.type = 'square'; engine.frequency.value = 40; engine.connect(f); f.connect(engGain); engGain.connect(out); engine.start();
      } catch (e) { ac = null; }
    },
    mute(m) { muted = m; if (!ac) return; session(); out.gain.setTargetAtTime(m ? 0 : 0.5, ac.currentTime, 0.02); },
    motor(on, thr = 0, v = 0) { if (!ac) return; engGain.gain.setTargetAtTime(on ? 0.05 + thr * 0.05 : 0, ac.currentTime, 0.08); engine.frequency.setTargetAtTime(34 + thr * 26 + v * 0.16, ac.currentTime, 0.08); },
    tone(f0, f1, dur, vol = 0.12, type = 'square', at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02); },
    noise(dur, vol, freq) { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4, dur); },
    tune(notes, step = 0.11) { notes.forEach((n, i) => n && A.tone(n, n, step * 1.6, 0.1, 'square', i * step)); },
    play(e, px) {
      if (!ac) return; const now = ac.currentTime, far = Math.abs(e.x - px); if (far > 520) return; if (now - (last[e.t] || 0) < 0.04) return; last[e.t] = now;
      const k = 1 - far / 700;
      switch (e.t) {
        case 'gun': A.noise(0.05, 0.22, 2600); A.tone(210, 90, 0.04, 0.06); break;
        case 'foegun': case 'rifle': A.noise(0.05, 0.12 * k, 1800); break;
        case 'drop': A.tone(1250, 420, 0.75, 0.05); break;
        case 'boom': A.noise(0.25 + e.size / 70, 0.5 * k, 500 + e.size * 14); A.tone(120, 32, 0.3, 0.16 * k); break;
        case 'kick': A.tone(240, 90, 0.09, 0.14 * k, 'triangle'); A.noise(0.04, 0.1 * k, 1600); break;
        case 'bounce': A.tone(150, 80, 0.12, 0.2 * k, 'triangle'); A.noise(0.06, 0.12 * k, 900); break;
        case 'goal': A.noise(1.5, 0.34 * k, 2400); A.tone(2300, 2360, 0.16, 0.05 * k); A.tone(2300, 2360, 0.3, 0.05 * k, 'square', 0.22); for (let i = 0; i < 4; i++) A.tone(360 + i * 50, 600 + i * 60, 0.5, 0.035 * k, 'triangle', 0.1 + i * 0.09); break;
        case 'cannon': A.noise(0.14, 0.24 * k, 900); break;
        case 'laser': A.tone(1400, 320, 0.13, 0.06 * k, 'sawtooth'); break;
        case 'fire': A.noise(0.3, 0.2 * k, 1200); break;
        case 'poof': A.noise(0.22, 0.2 * k, 1400); A.tone(420, 760, 0.14, 0.06 * k, 'triangle'); break;
        case 'rock': A.noise(0.5, 0.26 * k, 380); break;
        case 'shield': A.tone(980, 1240, 0.09, 0.07 * k, 'sine'); break;
        case 'swarmdown': A.tone(1300, 90, 1.1, 0.09, 'sawtooth'); break;
        case 'puff': A.noise(0.16, 0.16 * k, 700); break;
        case 'rocket': A.tone(220, 760, 0.5, 0.07 * k, 'sawtooth'); break;
        case 'hit': A.tone(170, 70, 0.12, 0.16); break;
        case 'spark': A.tone(1700, 1100, 0.03, 0.03 * k); break;
        case 'helmet': A.tone(520, 900, 0.09, 0.07 * k); break;
        case 'animal': A.tone(330, 180, 0.4, 0.11, 'sawtooth'); break;
        case 'bird': A.tone(1500, 900, 0.16, 0.08); break;
        case 'boil': for (let i = 0; i < 8; i++) A.tone(600 + i * 90, 700 + i * 90, 0.12, 0.05 * k, 'square', i * 0.28); break;
        case 'stall': for (let i = 0; i < 4; i++) A.tone(760, 740, 0.08, 0.09, 'square', i * 0.14); break;
        case 'land': A.noise(0.12, 0.2, 700); A.tone(300, 420, 0.12, 0.07); break;
        case 'load': A.tone(210, 120, 0.07, 0.07, 'triangle'); A.noise(0.05, 0.08, 1500); break;
        case 'cheer': for (let i = 0; i < 5; i++) A.tone(380 + i * 45, 620 + i * 60, 0.24, 0.045, 'triangle', 0.7 + i * 0.13); break;
        case 'down': A.tone(700, 60, 1.6, 0.1, 'sawtooth'); break;
        case 'crow': A.tone(430, 260, 0.16, 0.08, 'sawtooth'); A.tone(400, 230, 0.2, 0.08, 'sawtooth', 0.2); break;
        case 'allclear': A.tune([392, 0, 494, 587, 0, 740]); break;
        case 'won': A.tune([294, 370, 440, 0, 370, 440, 587, 0, 554, 587]); break;
        case 'lost': A.tune([330, 294, 0, 247, 0, 196, 0, 165], 0.15); break;
      }
    }
  };
})(window);
