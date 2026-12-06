/* Pip · a string of fairy lights drawn as one SVG, so every bulb really hangs from the rope.
   The rope is a run of swags (quadratic curves between hang points). Each bulb's socket sits on the rope at
   its own x, tilted a little with the rope, and the glass hangs below it. Lit bulbs glow; unlit ones are dark glass.
   TLString.svg({w, h, n, cols, swags, size, cls, lit, pad, id}) returns the markup. */
(function () {
  "use strict";
  const RAIN = ["#FF4D6D", "#FF7A45", "#FFA733", "#FFD23F", "#B5E655", "#4CD68A", "#34C6C9", "#4BA3FF", "#7C7CFF", "#C47CFF"];
  let uid = 0;
  function svg(o = {}) {
    const w = o.w || 1000, h = o.h || 160, n = o.n || 10, cols = o.cols || RAIN, swags = o.swags || 3, s = o.size || 26;
    const top = o.top != null ? o.top : h * 0.12, sag = o.sag != null ? o.sag : h * 0.34, pad = o.pad != null ? o.pad : w / (n * 2);
    const id = o.id || "tls" + (++uid), lit = o.lit === undefined ? true : o.lit;
    /* hang points: the ends sit a touch higher, the middle ones vary a little so it doesn't look ruled */
    const xs = Array.from({length: swags + 1}, (_, k) => -w * 0.02 + k * (w * 1.04) / swags);
    const ys = xs.map((_, k) => top + (k === 0 || k === swags ? 0 : (k % 2 ? 0.18 : -0.06) * sag));
    const sg = k => sag * (k % 2 ? 0.86 : 1);
    let d = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
    for (let k = 0; k < swags; k++) d += ` Q${((xs[k] + xs[k + 1]) / 2).toFixed(1)} ${(Math.max(ys[k], ys[k + 1]) + sg(k) * 2).toFixed(1)} ${xs[k + 1].toFixed(1)} ${ys[k + 1].toFixed(1)}`;
    /* the point (and slope) on the rope at x: on each swag x runs linearly with t because the control point is centred */
    const at = x => {
      let k = Math.max(0, Math.min(swags - 1, Math.floor((x - xs[0]) / (xs[1] - xs[0]))));
      const t = (x - xs[k]) / (xs[k + 1] - xs[k]), y0 = ys[k], y1 = ys[k + 1], cy = Math.max(y0, y1) + sg(k) * 2;
      const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1;
      const dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), dx = xs[k + 1] - xs[k];
      return {y, a: Math.atan2(dy, dx) * 180 / Math.PI};
    };
    const bw = s * 0.62, bh = s;   // glass size
    const glass = `M0 ${(bh * 0.02).toFixed(1)} C${(bw * 0.62).toFixed(1)} ${(bh * 0.12).toFixed(1)} ${(bw * 0.66).toFixed(1)} ${(bh * 0.66).toFixed(1)} 0 ${bh.toFixed(1)} C${(-bw * 0.66).toFixed(1)} ${(bh * 0.66).toFixed(1)} ${(-bw * 0.62).toFixed(1)} ${(bh * 0.12).toFixed(1)} 0 ${(bh * 0.02).toFixed(1)}Z`;
    const bulbs = Array.from({length: n}, (_, i) => {
      const x = n === 1 ? w / 2 : pad + i * (w - 2 * pad) / (n - 1), p = at(x), c = cols[i % cols.length];
      const tilt = p.a * 0.55 + (i % 2 ? 4 : -4), on = lit === true || (Array.isArray(lit) && lit.includes(i));
      return `<g class="tlsb${on ? " on" : ""}" data-i="${i}" style="--c:${c};--i:${i}" transform="translate(${x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${tilt.toFixed(1)})">
        <ellipse class="g" cx="0" cy="${(s * 0.6).toFixed(1)}" rx="${(s * 0.95).toFixed(1)}" ry="${(s * 1.05).toFixed(1)}" fill="url(#${id}g)"/>
        <rect class="k" x="${(-s * 0.17).toFixed(1)}" y="${(-s * 0.06).toFixed(1)}" width="${(s * 0.34).toFixed(1)}" height="${(s * 0.32).toFixed(1)}" rx="${(s * 0.05).toFixed(1)}"/>
        <path class="l" transform="translate(0 ${(s * 0.22).toFixed(1)})" d="${glass}"/>
        <ellipse class="h" cx="${(-bw * 0.2).toFixed(1)}" cy="${(s * 0.22 + bh * 0.32).toFixed(1)}" rx="${(bw * 0.09).toFixed(1)}" ry="${(bh * 0.16).toFixed(1)}"/>
      </g>`;
    }).join("");
    return `<svg class="tls ${o.cls || ""}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${o.par || "xMidYMin meet"}" aria-hidden="true">
      <defs><radialGradient id="${id}g"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="currentColor" stop-opacity=".5"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
      <path class="r" d="${d}" fill="none" stroke-width="${o.rope || Math.max(2, s * 0.12).toFixed(1)}" stroke-linecap="round"/>${bulbs}</svg>`;
  }
  /* the look, injected once so every page that draws a string gets the same bulbs */
  const css = `.tls{display:block;overflow:visible}.tls .r{stroke:var(--tls-rope,#2B3060)}
.tls .k{fill:var(--tls-cap,#3A4072)}
.tls .l{fill:color-mix(in srgb,var(--c) 22%,var(--tls-dark,#1B1F45));transition:fill .25s}
.tls .h{fill:#fff;opacity:.12;transition:opacity .25s}
.tls .g{color:var(--c);opacity:0;transition:opacity .25s}
.tls .on .l{fill:var(--c)}.tls .on .h{opacity:.5}.tls .on .g{opacity:1}
.tls.twinkle .on .g{animation:tlsTw 3.4s ease-in-out infinite;animation-delay:calc(var(--i) * -.37s)}
.tls.chase .on .g{animation:tlsTw 1.2s ease-in-out infinite;animation-delay:calc(var(--i) * -.12s)}
.tls .flash .g{animation:tlsFl .5s ease-out both}
@keyframes tlsTw{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes tlsFl{0%{opacity:1;transform:scale(1.6)}100%{opacity:1;transform:scale(1)}}
.tls .g{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:reduce){.tls .g{animation:none!important}}`;
  if (!document.getElementById("tlsCss")) { const st = document.createElement("style"); st.id = "tlsCss"; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
  window.TLString = {svg, RAIN};
})();
