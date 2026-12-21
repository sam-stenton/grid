/* Pip · Say What? The mouth: one set of lips, teeth and tongue, drawn as SVG, that every Say What? screen is built on
   (the box on the shelf, js/saywhat.js on the TV and js/saywhat-phone.js on phones).
   A pose is a plain object of numbers, so any pose can be eased into any other:
   cx, cy centre · w, ht, hb lips: width, height above and below the centre · iw, it, ib the same for the opening ·
   r roundness (0 to 1) · s how far the corners lift (a smile) · bow dip in the top lip · th teeth · tg tongue. */
(function () {
  "use strict";
  const POSES = {
    title: {cx: 640, cy: 328, w: 1060, ht: 250, hb: 296, iw: 906, it: 164, ib: 196, r: .52, s: 4, bow: 36, th: 40, tg: 70},
    shut: {cx: 640, cy: 328, w: 900, ht: 120, hb: 150, iw: 760, it: 3, ib: 5, r: .3, s: 22, bow: 26, th: 0, tg: 0},
    setup: {cx: 262, cy: 300, w: 432, ht: 110, hb: 130, iw: 362, it: 70, ib: 86, r: .4, s: 4, bow: 16, th: 20, tg: 30},
    rules: {cx: 92, cy: 70, w: 92, ht: 25, hb: 29, iw: 76, it: 13, ib: 17, r: .4, s: 2, bow: 4, th: 5, tg: 8},
    ready: {cx: 640, cy: 438, w: 640, ht: 92, hb: 116, iw: 540, it: 3, ib: 5, r: .3, s: 20, bow: 20, th: 0, tg: 0},
    play: {cx: 640, cy: 360, w: 2500, ht: 980, hb: 980, iw: 1208, it: 322, ib: 326, r: .8, s: 0, bow: 26, th: 62, tg: 70},
    time: {cx: 640, cy: 470, w: 2500, ht: 980, hb: 980, iw: 1040, it: 4, ib: 7, r: .3, s: 70, bow: 10, th: 0, tg: 0},
    over: {cx: 262, cy: 268, w: 452, ht: 112, hb: 150, iw: 386, it: 56, ib: 100, r: .4, s: 34, bow: 14, th: 48, tg: 26},
  };
  POSES.hint = {...POSES.play, tg: 226};
  POSES.low = {...POSES.play, it: 262, ib: 266, th: 56, tg: 50};
  POSES.lowhint = {...POSES.low, ib: 290, tg: 190};
  const f1 = n => n.toFixed(1);
  let uid = 0;
  /* One closed outline: two peaks and a dip on top, a single curve underneath. */
  function lip(cx, cy, w, ht, hb, r, s, bow) {
    const L = cx - w / 2, R = cx + w / 2, y = cy - s, t = cy - ht, b = cy + hb, a = w * .13 * (1 - r), k = .32 + .3 * r, h = .23 + .09 * r, q = .5 + .12 * r;
    const p = (...n) => n.map(f1).join(" ");
    return `M${p(L, y)}C${p(L + a, y + (t - y) * k, cx - w * h, t, cx - w * .12, t)}C${p(cx - w * .065, t, cx - w * .035, t + bow, cx, t + bow)}C${p(cx + w * .035, t + bow, cx + w * .065, t, cx + w * .12, t)}C${p(cx + w * h, t, R - a, y + (t - y) * k, R, y)}`
      + `C${p(R - a * .8, y + (b - y) * q, cx + w * h, b, cx, b)}C${p(cx - w * h, b, L + a * .8, y + (b - y) * q, L, y)}Z`;
  }
  const ORDER = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];              // teeth turn gold from the middle out
  const WIDTHS = [.8, .9, .98, 1.06, 1.2, 1.2, 1.06, .98, .9, .8], TOTAL = WIDTHS.reduce((a, b) => a + b);
  function teeth(m, gold) {
    if (m.th <= 1) return "";
    const lit = new Set(ORDER.slice(0, gold)), u = m.iw * .9 / TOTAL;
    let x = m.cx - m.iw * .45, out = "";
    WIDTHS.forEach((v, i) => {
      const w = v * u, e = Math.abs(x + w / 2 - m.cx) / (m.iw / 2), on = lit.has(i), h = m.th * (.8 + .24 * v);
      const y = m.cy - m.s - (m.it - m.s) * Math.pow(Math.max(0, 1 - Math.pow(e, 2.6)), .62) + (e < .12 ? m.bow * .6 : 0);
      out += `<rect x="${f1(x + u * .03)}" y="${f1(y - m.th * 2)}" width="${f1(w - u * .06)}" height="${f1(h + m.th * 2)}" rx="${f1(Math.min(w * .3, m.th * .42))}" fill="${on ? "#FFC02E" : "#FFF6EA"}"/>`;
      if (on) out += `<rect x="${f1(x + w * .2)}" y="${f1(y - m.th)}" width="${f1(w * .15)}" height="${f1(h + m.th * .72)}" rx="${f1(w * .07)}" fill="#FFE39A"/>`;
      x += w;
    });
    return out;
  }
  function draw(m, gold = 0, id = "swm" + (++uid)) {
    const inner = lip(m.cx, m.cy, m.iw, m.it, m.ib, m.r, m.s, Math.min(m.bow * .7, m.it * .35)), outer = lip(m.cx, m.cy, m.w, m.ht, m.hb, m.r * .5, m.s * 1.15, m.bow);
    const low = inner.slice(inner.lastIndexOf("C", inner.lastIndexOf("C") - 1), -1);   // the opening's bottom edge: the lower lip starts here
    const y = f1(m.cy - m.s * 1.15), ty = m.cy + m.ib - m.tg;
    const lower = `M${f1(m.cx + m.w)} ${y}L${f1(m.cx + m.iw / 2)} ${f1(m.cy - m.s)}${low}L${f1(m.cx - m.w)} ${y}V${f1(m.cy + m.hb + 50)}H${f1(m.cx + m.w)}Z`;
    const shine = m.hb < 400 ? `<ellipse cx="${f1(m.cx)}" cy="${f1(m.cy + m.ib + (m.hb - m.ib) * .42)}" rx="${f1(m.w * .13)}" ry="${f1(Math.max(1, (m.hb - m.ib) * .09))}" fill="#FF6A78"/>` : "";
    const tongue = m.tg <= 1 ? "" : `<ellipse cx="${f1(m.cx)}" cy="${f1(ty + m.tg * 1.35)}" rx="${f1(m.iw * .37)}" ry="${f1(m.tg * 1.35)}" fill="#FF8F96"/>`
      + (m.tg > 130 ? "" : `<path d="M${f1(m.cx)} ${f1(ty + m.tg * .45)}V${f1(m.cy + m.ib)}" stroke="#EE6F7B" stroke-width="${f1(m.iw * .008)}" stroke-linecap="round"/>`);
    return `<defs><clipPath id="${id}"><path d="${inner}"/></clipPath><clipPath id="${id}o"><path d="${outer}"/></clipPath></defs>`
      + `<path d="${outer}" fill="#CC1934"/><g clip-path="url(#${id}o)"><path d="${lower}" fill="#E5233F"/>${shine}</g>`
      + `<path d="${inner}" fill="#33050F"/><g clip-path="url(#${id})">${tongue}${teeth(m, gold)}</g>`;
  }
  const svg = (m, gold, box, cls = "") => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${draw(m, gold)}</svg>`;
  /* The game's box on the shelf. The TV's opening starts from exactly this picture (js/saywhat.js, openFrom). */
  const box = () => `<div class="boxart sw-boxart"><svg viewBox="40 30 1200 640" aria-hidden="true">${draw(POSES.title)}<text x="640" y="376" text-anchor="middle">Say What?</text></svg></div>`;
  window.SayWhatMouth = {POSES, draw, svg, box};
})();
