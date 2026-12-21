/* Pip · Ten Lights sound. The string of lights is the instrument: each of the ten bulbs has its own bell note
   (D major pentatonic, D5 to B6), so every right answer climbs the string and a full string plays the whole tune.
   Real-instrument sketches made with Web Audio: glockenspiel for lights, wood and switches for mechanics, a small
   brass section for big moments, and a shimmer on top (sleigh bells through the Christmas door, glass chimes otherwise).
   Plays through Pip's audio context and volume (js/sound.js); Settings → Sound effects switches it off. */
(function () {
  "use strict";
  const N = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 1975.53];
  let ac = null, bus = null, wbus = null, comp = null, verb = null, nb = null, xmas = true;
  const on = () => !window.GridSettings || GridSettings.get("fx") !== false;
  function ready() {
    if (!on()) return null;
    if (!ac) {
      const a = window.Sound && Sound.audio ? Sound.audio() : null; if (!a) return null;
      ac = a.ctx;
      comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
      comp.connect(a.master);
      verb = ac.createConvolver();
      const n = ac.sampleRate * 2.2, ir = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
      verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.28; verb.connect(vg); vg.connect(comp);
      newBus();
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const w = nb.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  /* every sound goes through the current bus pair, so hush() can cut off sounds already scheduled (a skipped intro) */
  function newBus() { bus = ac.createGain(); bus.gain.value = 0.8; bus.connect(comp); wbus = ac.createGain(); wbus.connect(verb); }
  function hush() {
    if (!ac || !bus) return;
    const b = bus, w = wbus, n = ac.currentTime;
    [b, w].forEach(g => { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + 0.12); });
    setTimeout(() => { try { b.disconnect(); w.disconnect(); } catch (e) {} }, 400);
    newBus();
  }
  ["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (document.body.classList.contains("tl-on") || location.hash === "#saywhat" || location.hash === "#tenlights") ready(); }, true));
  const rnd = (a, b) => a + Math.random() * (b - a);
  function dest(node, wet) { node.connect(bus); if (wet) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(wbus); } }
  function env(g, t, v, a, len) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); }
  function bell(t, f, v = 0.22, len = 1.8, wet = 0.8) {
    const g = ac.createGain(); g.gain.value = v; dest(g, wet);
    [[1, 1, 1], [2.76, 0.42, 0.45], [5.4, 0.2, 0.25], [8.93, 0.08, 0.14]].forEach(([m, a, l]) => {
      const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * m; env(e, t, a, 0.003, len * l);
      o.connect(e); e.connect(g); o.start(t); o.stop(t + len * l + 0.05);
    });
  }
  function tone(t, f, type, v, len, wet = 0.3, f2) {
    const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); env(e, t, v, 0.004, len); o.connect(e); dest(e, wet); o.start(t); o.stop(t + len + 0.05);
  }
  function noise(t, len, {type = "bandpass", f = 6000, f2, q = 1, v = 0.2, a = 0.002, wet = 0.3} = {}) {
    const s = ac.createBufferSource(); s.buffer = nb; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + len); fl.Q.value = q;
    const e = ac.createGain(); env(e, t, v, a, len); s.connect(fl); fl.connect(e); dest(e, wet); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }
  function jingle(t, v = 0.1) { noise(t, 0.08, {f: rnd(6500, 9000), q: 7, v, wet: 0.25}); [3150, 4720, 5900].forEach(f => tone(t + rnd(0, 0.01), f * rnd(0.97, 1.03), "sine", v * 0.3, 0.14, 0.3)); }
  function chime(t, v = 0.1) { bell(t, N[5 + Math.floor(Math.random() * 5)] * 2, v * 0.5, 0.9, 0.9); }
  /* the shimmer on top: sleigh bells through the Christmas door, glass chimes for everything else */
  function shimmer(t, len = 0.8, v = 0.1) { if (xmas) { for (let x = 0; x < len; x += rnd(0.03, 0.06)) jingle(t + x, v * (1 - 0.6 * x / len)); } else { for (let x = 0; x < len; x += rnd(0.07, 0.13)) chime(t + x, v * (1 - 0.5 * x / len)); } }
  const shake = (t, v) => xmas ? jingle(t, v) : chime(t, v);
  function brass(t, fs, len = 0.9, v = 0.1, wet = 0.5) {
    const fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.Q.value = 1.1;
    fl.frequency.setValueAtTime(420, t); fl.frequency.linearRampToValueAtTime(2600, t + 0.07); fl.frequency.exponentialRampToValueAtTime(1000, t + len);
    const e = ac.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + 0.05); e.gain.setValueAtTime(v * 0.85, t + len * 0.7); e.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.35);
    fl.connect(e); dest(e, wet);
    fs.forEach(f => [-7, 6].forEach(dt => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = dt; o.connect(fl); o.start(t); o.stop(t + len + 0.4); }));
  }
  function thud(t, f = 80, v = 0.5) { tone(t, f * 2.2, "sine", v, 0.22, 0.1, f); }
  function wood(t, f = 1700, v = 0.3) { tone(t, f, "sine", v, 0.05, 0.15); noise(t, 0.03, {f: 2600, q: 3, v: v * 0.6, wet: 0.1}); }
  function clack(t) { noise(t, 0.02, {type: "highpass", f: 2500, v: 0.35, wet: 0.05}); thud(t, 110, 0.25); noise(t + 0.07, 0.025, {type: "highpass", f: 3200, v: 0.25, wet: 0.05}); }
  function whoosh(t, len, up = true, v = 0.14) { noise(t, len, {f: up ? 500 : 4000, f2: up ? 5000 : 400, q: 1.6, v, a: len * 0.7, wet: 0.4}); }
  function fizz(t, len = 0.5, v = 0.05) { noise(t, len, {f: 900, f2: 3200, q: 4, v, a: len * 0.8, wet: 0.2}); }
  function snare(t, v = 0.25) { noise(t, 0.12, {f: 1900, q: 0.7, v, wet: 0.3}); tone(t, 190, "triangle", v * 0.6, 0.08, 0.1); }
  function cymbal(t, len = 1.4, v = 0.12) { noise(t, len, {type: "highpass", f: 6500, v, a: 0.005, wet: 0.5}); }
  function pop(t) { thud(t, 60, 0.4); noise(t, 0.3, {type: "lowpass", f: 900, v: 0.25, wet: 0.5}); for (let k = 0; k < 22; k++) noise(t + rnd(0.15, 1.1), 0.015, {type: "highpass", f: 4000, v: rnd(0.03, 0.1), wet: 0.4}); }

  const S = {
    intro: (t, gap = 0.16) => { N.forEach((f, i) => bell(t + i * gap, f, 0.17)); const e = t + 10 * gap; brass(e, [146.83, 220, 293.66, 369.99], 1.2, 0.11); shimmer(e - 0.05, 1.0, 0.08); bell(e, N[5], 0.2, 2.4); },
    upnext: t => { fizz(t, 0.45); bell(t + 0.4, N[3], 0.2); bell(t + 0.62, N[5], 0.22); },
    reveal: t => { whoosh(t, 0.45); bell(t + 0.42, N[5], 0.2); bell(t + 0.42, N[7], 0.16); shimmer(t + 0.42, 0.35, 0.07); },
    pass: t => { clack(t); bell(t + 0.02, N[3], 0.14, 0.9); bell(t + 0.14, N[0], 0.12, 0.8); clack(t + 0.5); bell(t + 0.55, N[5], 0.2); },
    start: t => { clack(t); thud(t, 70, 0.5); tone(t + 0.05, 100, "sawtooth", 0.03, 0.5, 0.1); fizz(t + 0.05, 0.4, 0.04); },
    light: (t, i) => bell(t, N[Math.max(0, Math.min(9, i))], 0.24),
    dull: t => wood(t, 700, 0.18),
    tick: (t, s) => { wood(t, s % 2 ? 1300 : 1700, 0.26); if (s <= 3) shake(t, 0.09); if (s <= 5) thud(t + 0.02, 55, 0.22); },
    pause: t => { clack(t); tone(t, 110, "sawtooth", 0.035, 0.45, 0.1, 60); },
    resume: t => { clack(t); tone(t, 60, "sawtooth", 0.035, 0.35, 0.1, 110); },
    timeup: t => { [7, 5, 3, 0].forEach((i, k) => bell(t + k * 0.09, N[i], 0.16)); thud(t + 0.4, 60, 0.45); brass(t + 0.4, [73.42, 110], 0.5, 0.07); },
    full: t => { N.forEach((f, i) => bell(t + i * 0.06, f, 0.18)); N.slice(0, 9).reverse().forEach((f, k) => bell(t + 0.62 + k * 0.05, f, 0.12)); shimmer(t + 0.5, 1.4, 0.09); brass(t + 1.05, [146.83, 220, 293.66, 369.99, 587.33], 1.3, 0.12); cymbal(t + 1.05, 1.8, 0.08); },
    hop: (t, k) => wood(t, 900 + Math.min(k, 12) * 60, 0.3),
    back: t => wood(t, 760, 0.28),
    land: t => { [5, 6, 7, 8, 9].forEach((i, k) => bell(t + k * 0.045, N[i], 0.14)); shimmer(t + 0.2, 0.3, 0.06); },
    surge: t => { tone(t, 140, "sawtooth", 0.05, 0.5, 0.2, 1400); noise(t, 0.5, {f: 800, f2: 6000, q: 6, v: 0.06, a: 0.4}); bell(t + 0.5, N[5], 0.22); bell(t + 0.62, N[5], 0.18); },
    power: t => { tone(t, 100, "sawtooth", 0.06, 0.9, 0.15, 28); fizz(t, 0.5, 0.05); clack(t + 0.85); thud(t + 0.88, 55, 0.6); },
    roll: (t, len = 2) => { for (let x = 0; x < len; x += 0.04) snare(t + x, 0.04 + 0.13 * x / len); },
    lockin: t => { snare(t, 0.4); cymbal(t, 1.2, 0.1); brass(t, [293.66, 440], 0.35, 0.08); },
    hit: t => { brass(t, [293.66, 369.99], 0.25, 0.1); brass(t + 0.25, [440, 587.33], 0.7, 0.12); shimmer(t + 0.25, 0.6, 0.08); },
    miss: t => { brass(t, [220], 0.3, 0.07, 0.3); brass(t + 0.3, [196], 0.5, 0.06, 0.3); },
    win: t => { [[0, 293.66], [0.16, 293.66], [0.32, 440], [0.62, 587.33]].forEach(([d, f]) => { brass(t + d, [f, f * 1.25], 0.22, 0.1); snare(t + d, 0.12); }); brass(t + 0.9, [146.83, 293.66, 369.99, 440, 587.33], 1.5, 0.12); cymbal(t + 0.9, 2, 0.1); shimmer(t + 0.9, 1.4, 0.08); },
    rocket: t => { tone(t, 900, "sine", 0.025, 0.5, 0.3, 2600); pop(t + 0.5); },
    land2: (t, k) => { bell(t, N[Math.max(0, 8 - k)], 0.12, 0.6); for (let c = 1; c <= 3; c++) wood(t + c * 0.07, 2400, 0.07); },
    swap: t => whoosh(t, 0.6, true, 0.12),
    /* the opening: a sign struggling to come on, bulbs switched on one by one over a rising swell, then the hit */
    buzz: (t, len = 0.12) => {
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.006); g.gain.setValueAtTime(0.07, t + len); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.02);
      const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 1.4; f.connect(g); dest(g, 0.15);
      [100, 150, 200.5].forEach(fr => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + len + 0.05); });
      noise(t, 0.02, {type: "highpass", f: 3500, v: 0.18, wet: 0.05}); noise(t + len, 0.015, {type: "highpass", f: 3000, v: 0.1, wet: 0.05});
      for (let x = 0; x < len; x += rnd(0.02, 0.05)) noise(t + x, 0.008, {type: "highpass", f: 5000, v: rnd(0.03, 0.09), wet: 0.05});
    },
    flick: (t, i = 0) => {
      noise(t, 0.012, {type: "highpass", f: 2800, v: 0.32, wet: 0.05}); thud(t, 90, 0.18);
      noise(t + 0.01, 0.16, {f: 2400 + i * 260, q: 5, v: 0.06, a: 0.01, wet: 0.3});
      tone(t + 0.01, 100, "sawtooth", 0.018, 0.22, 0.1);
      if (i >= 4) bell(t + 0.015, N[i], 0.025 + (i - 4) * 0.012, 1.2, 0.9);   // the chimes creep in as the string fills
    },
    riser: (t, len = 2) => {
      noise(t, len, {f: 300, f2: 5200, q: 2.2, v: 0.09, a: len * 0.95, wet: 0.5});
      const fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(200, t); fl.frequency.exponentialRampToValueAtTime(1800, t + len);
      const e = ac.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.07, t + len); e.gain.linearRampToValueAtTime(0.0001, t + len + 0.03);
      fl.connect(e); dest(e, 0.3);
      [55, 55.4, 82.4].forEach(f => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + len); o.connect(fl); o.start(t); o.stop(t + len + 0.05); });
    },
    climax: t => {
      thud(t, 42, 0.8); noise(t, 0.5, {type: "lowpass", f: 600, v: 0.3, wet: 0.6});
      brass(t, [73.42, 146.83, 220, 293.66, 369.99, 587.33], 2.1, 0.13, 0.6);
      cymbal(t, 2.8, 0.11); shimmer(t + 0.05, 1.8, 0.09);
      [0, 5, 9].forEach((i, k) => bell(t + k * 0.03, N[i], 0.16, 3));
    },
    tagflick: t => { noise(t, 0.01, {type: "highpass", f: 3200, v: 0.16, wet: 0.05}); tone(t, 100, "sawtooth", 0.012, 0.06, 0.05); },
  };
  /* play(name, ...args): after `delay` seconds when the first argument is {delay} */
  function play(name, ...args) {
    if (!S[name] || !ready()) return;
    let d = 0; if (args[0] && typeof args[0] === "object") d = args.shift().delay || 0;
    try { S[name](ac.currentTime + 0.02 + d, ...args); } catch (e) {}
  }
  window.TLSound = {play, hush, setXmas(v) { xmas = !!v; }, ready: () => !!ready(), _S: S};
})();
