/* Pip · Only the Few: the game's own music, synthesised live with Web Audio (no audio files, all original).
   Matched to the feel of the show's timer clips the teacher supplied (analysed in code, not copied): about 136 bpm,
   A minor swinging to F over a held, ticking C, almost all sub-bass pulse,
   four-on-the-floor kick, busy hats, a near-empty middle. Cues: intro (title sting), level (the lights fill between rounds), bed (thinking time; it
   intensifies level by level and in the last five seconds), timeUp, reveal (riser and hit), outcome (a drop when
   players leave the club, a shimmer when nobody does), finale. Plays through Pip's own volume (js/sound.js);
   Settings → Game music switches the beds, Sound effects switches the stings. */
(function () {
  "use strict";
  const S = () => window.GridSettings || {get: k => ({volume: 60, game: true, fx: true})[k]};
  let A = null, bus = null, wet = null, bed = null, AHEAD = 0.25;
  const BPM = 136;   // AHEAD: how far ahead the beat is scheduled (raised to render a preview offline)
  const E = {E1: 41.2, E2: 82.41, B1: 61.74, G2: 98, C2: 65.41, D2: 73.42, A1: 55, E3: 164.81, G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4s: 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5s: 739.99, G5: 783.99, B5: 987.77, E6: 1318.5};

  function ctx() {
    if (A) return A;
    const a = window.Sound && Sound.audio ? Sound.audio() : null;
    if (!a) return null;
    A = a.ctx;
    bus = A.createGain(); bus.gain.value = 0.9; bus.connect(a.master);
    const rev = A.createConvolver(), len = A.sampleRate * 2.4, ir = A.createBuffer(2, len, A.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rev.buffer = ir; wet = A.createGain(); wet.gain.value = 0.32; wet.connect(rev); rev.connect(bus);
    return A;
  }
  const ready = () => { const a = ctx(); if (!a) return null; if (a.state === "suspended") a.resume(); return a; };
  const musicOn = () => !!S().get("game"), fxOn = () => !!S().get("fx");
  function out(node, send = 0.25) { node.connect(bus); if (send) { const g = A.createGain(); g.gain.value = send; node.connect(g); g.connect(wet); } }

  /* ---------- instruments ---------- */
  function tone(f, t, len, {type = "sine", vol = 0.2, att = 0.01, rel = null, send = 0.25, cutoff = 0, detune = 0, glide = 0} = {}) {
    const o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (rel || len));
    let n = o;
    if (cutoff) { const fl = A.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = cutoff; fl.Q.value = 0.7; o.connect(fl); n = fl; } else n = o;
    n.connect(g); out(g, send); o.start(t); o.stop(t + (rel || len) + 0.05);
  }
  function pad(freqs, t, len, vol = 0.05, cutoff = 900, send = 0.5) {
    freqs.forEach(f => [-8, 7].forEach(dt => {
      const o = A.createOscillator(), g = A.createGain(), fl = A.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = f; o.detune.value = dt; fl.type = "lowpass"; fl.frequency.value = cutoff;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.6, len / 3)); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len);
      o.connect(fl); fl.connect(g); out(g, send); o.start(t); o.stop(t + len + 0.05);
    }));
  }
  function kick(t, vol = 0.7) { tone(95, t, 0.38, {vol, att: 0.002, glide: 34, send: 0.04}); }
  function noise(t, len, {vol = 0.1, type = "highpass", f = 6000, f2 = 0, q = 0.8, send = 0.1, att = 0.002} = {}) {
    const b = A.createBuffer(1, Math.ceil(A.sampleRate * len), A.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = b; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(fl); fl.connect(g); out(g, send); s.start(t); s.stop(t + len + 0.02);
  }
  const tick = (t, vol = 0.05, f = 7000) => noise(t, 0.04, {vol, f, send: 0.02});
  function bell(f, t, vol = 0.07, len = 1.6) { tone(f, t, len, {vol, att: 0.003, send: 0.45}); tone(f * 2.76, t, len * 0.4, {vol: vol * 0.25, att: 0.002, send: 0.4}); tone(f * 5.4, t, len * 0.18, {vol: vol * 0.1, att: 0.001, send: 0.3}); }
  function boom(t, vol = 0.8) { tone(70, t, 1.6, {vol, att: 0.003, glide: 32, send: 0.3}); noise(t, 0.5, {vol: 0.12, type: "lowpass", f: 900, send: 0.4}); }
  function stab(freqs, t, vol = 0.07, len = 1.4, cutoff = 2600) { freqs.forEach(f => [-10, 9].forEach(dt => tone(f, t, len, {type: "sawtooth", vol, att: 0.004, cutoff, detune: dt, send: 0.45}))); }

  /* ---------- cues ---------- */
  const API = {
    intro() {                                                   // the title card: a swell into a big E minor hit
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.05;
      noise(t, 1.6, {vol: 0.09, type: "bandpass", f: 300, f2: 5000, q: 1.2, att: 1.4, send: 0.5});
      tone(E.E2, t, 1.6, {vol: 0.12, att: 1.4, glide: E.E3, send: 0.3});
      [[174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 207.65, 246.94]].forEach((ch, k) => { stab(ch, t + 1.1 + k * 0.165, 0.04, 0.16, 3200); kick(t + 1.1 + k * 0.165, 0.45); });
      boom(t + 1.6); stab([110, 220, 261.63, 329.63, 440], t + 1.6, 0.06, 2.6, 3400); bell(659.25, t + 1.62, 0.06, 2.4); bell(880, t + 1.75, 0.04, 2);
    },
    level(i) {                                                  // between rounds: 30 lights fill, then the level lands
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.05;
      const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 659.25];
      for (let k = 0; k < 30; k++) { const f = scale[k % 8] * (k >= 16 ? 2 : 1) / (k >= 24 ? 1 : 1); bell(f, t + k * 0.05, 0.022, 0.5); }
      const hit = t + 1.65, big = i >= 14;
      boom(hit, big ? 0.95 : 0.7);
      stab(big ? [110, 220, 261.63, 329.63, 440, 523.25] : [110, 220, 261.63, 329.63], hit, big ? 0.07 : 0.05, 2.4, big ? 3600 : 2800);
      bell(E.E5, hit + 0.02, 0.05, 2.2);
    },
    bedStart(i, secs) {                                         // thinking time (see the header): sub-heavy, 136 bpm, A minor
      API.bedStop(true);
      if (!musicOn() || !ready()) return;
      const heat = Math.min(1, i / 14), six = 60 / BPM / 4, t0 = A.currentTime + 0.08, end = t0 + secs;
      const g = A.createGain(); g.gain.value = 0.6; g.connect(bus);
      const keep = bus;
      // two bars of A minor, two of F, round and round; the last bars before zero sit on E to pull back home
      const chords = [{root: 55, notes: [440, 523.25, 659.25]}, {root: 43.65, notes: [349.23, 440, 523.25]}];
      const dom = {root: 41.2, notes: [415.3, 493.88, 659.25]};
      let n = 0, next = t0, rose = false, gap = false;
      const sub = (f, t, len, vol) => { tone(f, t, len, {vol: vol * 1.8, att: 0.004, send: 0}); tone(f * 2, t, len * 0.6, {type: "triangle", vol: vol * 0.18, att: 0.004, cutoff: 300, send: 0}); };
      const hat = (t, vol, open) => noise(t, open ? 0.09 : 0.03, {vol, type: "highpass", f: open ? 7500 : 9500, send: 0.03});
      const clap = (t, vol) => { noise(t, 0.1, {vol, type: "bandpass", f: 1500, q: 1.1, send: 0.2}); noise(t + 0.011, 0.08, {vol: vol * 0.7, type: "bandpass", f: 1900, q: 1.1, send: 0.15}); };
      const snare = (t, vol) => { noise(t, 0.09, {vol, type: "bandpass", f: 2300, q: 0.7, send: 0.15}); tone(190, t, 0.05, {vol: vol * 0.5, att: 0.001, send: 0.03}); };
      const schedule = () => {
        const prev = bus; bus = g;
        while (next < A.currentTime + AHEAD && next < end - 0.25) {
          const st = n % 16, bar = Math.floor(n / 16), left = end - next, p = 1 - left / secs;
          const drive = Math.min(1, heat * 0.5 + p * 0.7), last = left < 3.6;
          const ch = last ? dom : chords[Math.floor(bar / 2) % 2];
          if (st % 4 === 0) kick(next, 0.6 + 0.2 * drive);                                     // four on the floor
          if (st % 2 === 0) sub(ch.root * (st % 4 === 2 ? 1 : 1), next, six * 1.7, (st % 4 === 0 ? 0.16 : 0.12) + 0.04 * drive);   // the pulse
          const acc = [1, 0, .6, .5, .7, 0, .6, 1, .3, 1, .8, 0, 1, .2, .6, .7][st];             // busy sixteenth hats
          if (acc) hat(next, (0.012 + 0.03 * acc) * (0.7 + 0.5 * drive), st % 4 === 2);
          if (st === 3 || st === 10 || st === 11) noise(next, 0.04, {vol: 0.03 + 0.02 * drive, type: "bandpass", f: 3200, q: 2, send: 0.1});   // a light rim click
          if (st === 4 || st === 12) clap(next, 0.035 + 0.04 * drive);
          if (st % 2 === 0) tone(st % 4 ? 1046.5 : 523.25, next, 0.07, {type: "square", vol: (st % 4 ? 0.024 : 0.032) + 0.014 * drive, att: 0.001, cutoff: 2800, send: 0.2});   // a pulsing C held over both chords, ticking
          if (p > 0.35 && (st % 2 === 0 || p > 0.7)) {                                        // plucks join as time runs down
            const arp = [0, 1, 2, 1, 0, 2, 1, 2][(n >> (p > 0.7 ? 0 : 1)) % 8];
            tone(ch.notes[arp], next, 0.09, {type: "triangle", vol: 0.012 + 0.02 * drive, att: 0.002, cutoff: 2500 + 3000 * drive, send: 0.35});
          }
          if (st === 0 && bar % 2 === 0) pad(ch.notes.map(f => f / 2), next, 16 * six * 2, 0.006 + 0.012 * drive, 700 + 1600 * drive, 0.6);
          if (left < 4.5) { const every = left < 2 ? 1 : 2; if (n % every === 0) snare(next, 0.04 + 0.12 * (1 - left / 4.5)); }
          if (!rose && left < 8.5) {                                                           // a rising sweep for the last eight seconds
            rose = true; const d = Math.max(1, left - 0.3);
            noise(next, d, {vol: 0.07, type: "bandpass", f: 400, f2: 7500, q: 1.3, att: d * 0.95, send: 0.35});
            tone(220, next, d, {type: "sawtooth", vol: 0.02, att: d * 0.9, glide: 880, cutoff: 3000, send: 0.25});
          }
          n++; next = t0 + n * six;
        }
        if (!gap && A.currentTime + AHEAD > end - 0.3) { gap = true; const t = end - 0.3; g.gain.setValueAtTime(0.6, t); g.gain.linearRampToValueAtTime(0.0001, t + 0.1); }
        bus = prev;
      };
      schedule();
      bed = {g, timer: setInterval(schedule, 50), end};
      bus = keep;
    },
    bedStop(quick) {
      if (!bed) return; clearInterval(bed.timer);
      const t = A.currentTime; bed.g.gain.cancelScheduledValues(t); bed.g.gain.setValueAtTime(bed.g.gain.value, t); bed.g.gain.linearRampToValueAtTime(0.0001, t + (quick ? 0.15 : 0.6));
      const g = bed.g; setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 2000); bed = null;
    },
    timeUp() {                                                  // the lights are out
      API.bedStop(true);
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.02;
      boom(t, 0.7); kick(t, 0.6); stab([110, 220, 261.63, 329.63, 493.88], t, 0.045, 1.6, 2600);
      noise(t, 1.4, {vol: 0.1, type: "lowpass", f: 4000, f2: 300, send: 0.6}); tone(587.33, t, 1.2, {vol: 0.05, att: 0.002, glide: 293.66, send: 0.5});
    },
    reveal(delay) {                                             // a rising sweep for `delay` seconds, then the hit
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.02, d = delay || 1.4;
      noise(t, d, {vol: 0.1, type: "bandpass", f: 400, f2: 7000, q: 1.5, att: d * 0.9, send: 0.4});
      tone(E.E3, t, d, {type: "sawtooth", vol: 0.04, att: d * 0.9, glide: E.E5, cutoff: 2500, send: 0.3});
      for (let k = 0; k < 8; k++) tick(t + d * (1 - Math.pow(0.72, k + 1)), 0.05 + k * 0.008, 6000);
      boom(t + d, 0.7); stab([110, 220, 261.63, 329.63], t + d, 0.05, 1.6, 3000);
    },
    outcome(dropped) {                                          // players left the club: a falling drop; nobody: a shimmer
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.02;
      if (dropped) { [E.B3, E.G3, E.E3].forEach((f, k) => tone(f, t + k * 0.22, 0.7, {type: "triangle", vol: 0.1, att: 0.005, send: 0.4, cutoff: 1800})); tone(E.E2, t + 0.44, 1.2, {vol: 0.18, att: 0.01, glide: E.E1, send: 0.2}); }
      else { [E.E5, E.G5, E.B5, E.E6].forEach((f, k) => bell(f, t + k * 0.08, 0.045, 1.6)); }
    },
    finale(won) {                                               // the end: a fanfare (a major lift if anyone made it)
      API.bedStop(true);
      if (!fxOn() || !ready()) return; const t = A.currentTime + 0.05;
      const up = won ? [[E.E3, E.G3 * 1.0595, E.B3], [E.C4, E.E4, E.G4], [E.D4, E.F4s, E.A4], [E.E4, E.G4 * 1.0595, E.B4, E.E5]] : [[E.E3, E.G3, E.B3], [E.C4, E.E4, E.G4], [E.D4, E.F4s, E.A4], [E.E4, E.G4, E.B4, E.E5]];
      up.forEach((ch, k) => { stab(ch, t + k * 0.32, 0.045, k === 3 ? 3 : 0.5, 3200); kick(t + k * 0.32, 0.5); });
      boom(t + 0.96, 0.8); noise(t + 0.96, 2.6, {vol: 0.06, type: "highpass", f: 5000, send: 0.6, att: 0.01});
      [E.E5, E.B5, E.E6].forEach((f, k) => bell(f, t + 1 + k * 0.12, 0.05, 2.6));
    },
    stopAll() { API.bedStop(true); },
    _ahead(s) { AHEAD = s; },
  };
  window.OnePctMusic = API;
})();
