/* Pip · sound
   Pip is silent for now, apart from Only the Few, which makes its own music and stings (js/onepct-music.js) through
   the audio context and master volume here. A new sound set for the other games is being designed; until then
   scene(), sting() and preview() do nothing, so the games can keep calling them.
   Browsers only allow sound after a click, so the context is created on first use. The volume lives in Settings. */
(function () {
  "use strict";
  const S = () => window.GridSettings || {get: k => ({volume: 60, game: true, fx: true})[k]};
  const volume = () => Math.max(0, Math.min(100, +S().get("volume") || 0)) / 100;
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null;
  function ensure() {
    if (ctx || !AC) return !!ctx;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = volume(); master.connect(ctx.destination);
    return true;
  }
  if (window.GridSettings) GridSettings.onChange(k => { if (ctx && k === "volume") master.gain.setTargetAtTime(volume(), ctx.currentTime, 0.05); });
  window.Sound = {
    scene() {},
    sting() {},
    preview() {},
    /* the audio context and master volume, for games that make their own sound (js/onepct-music.js) */
    audio() { if (!ensure()) return null; if (ctx.state === "suspended") ctx.resume(); return {ctx, master}; },
  };
})();
