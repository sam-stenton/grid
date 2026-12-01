/* Pip · characters students pick when they join.
   Three styles of eight: Shapes (shapes with faces and one accessory), Animals (flat geometric heads) and Symbols
   (maths symbols with faces). A player's choice is saved as "style:n", e.g. "animals:2" (players/<id>/avatar).
   Pip.char(style, n, size) returns an SVG string; Pip.avatar(value, seed, size) also copes with old or missing values.
   Original artwork for Pip; drawn as flat SVG so it stays sharp at any size. */
(function () {
  "use strict";
  const INK = "#1D1D27", W = "#FFFFFF", CREAM = "#FFFDF8";
  const COLS = ["#E2734F", "#D9A441", "#3E9A6C", "#8A67C0", "#5B6BE0", "#3A93A6", "#D97092", "#6B7385"];
  const e2 = (x1, x2, y, r = 2.6, c = INK) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${c}"/>`;
  const sm = (x1, x2, y, d = 4, c = INK, w = 2.4) => `<path d="M${x1} ${y}Q${(x1 + x2) / 2} ${y + d} ${x2} ${y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

  const SHAPES = [
    ["Hex", c => `<path d="M32 10L52 21.5V44.5L32 56L12 44.5V21.5Z" fill="${c}"/>${e2(26, 38, 32)}${sm(27, 37, 40)}<path d="M12 30Q12 6 32 6Q52 6 52 30" fill="none" stroke="${INK}" stroke-width="3"/><rect x="7" y="25" width="8" height="13" rx="3" fill="${INK}"/><rect x="49" y="25" width="8" height="13" rx="3" fill="${INK}"/>`],
    ["Tri", c => `<path d="M32 6L58 52H6Z" fill="${c}"/>${e2(27, 37, 36)}${sm(28.5, 35.5, 43, 3)}<path d="M23 52L32 56.5L23 61ZM41 52L32 56.5L41 61Z" fill="${INK}"/><circle cx="32" cy="56.5" r="2.2" fill="${INK}"/>`],
    ["Orb", c => `<circle cx="32" cy="33" r="24" fill="${c}"/><rect x="17" y="25" width="13" height="9" rx="4" fill="${INK}"/><rect x="34" y="25" width="13" height="9" rx="4" fill="${INK}"/><path d="M30 28H34" stroke="${INK}" stroke-width="2.4"/>${sm(26, 38, 42)}`],
    ["Block", c => `<rect x="9" y="10" width="46" height="46" rx="9" fill="${c}"/><circle cx="24" cy="30" r="7" fill="${W}" stroke="${INK}" stroke-width="2.4"/><circle cx="40" cy="30" r="7" fill="${W}" stroke="${INK}" stroke-width="2.4"/><path d="M31 30H33" stroke="${INK}" stroke-width="2.4"/>${e2(24, 40, 30, 2.4)}${sm(27, 37, 44)}`],
    ["Spark", c => `<path d="M32 4V12" stroke="${INK}" stroke-width="2.4"/><circle cx="32" cy="4.5" r="3.2" fill="${INK}"/><path d="M32 12L56 36L32 60L8 36Z" fill="${c}"/>${e2(26, 38, 35)}${sm(28, 36, 43, 3)}`],
    ["Pod", c => `<rect x="13" y="10" width="38" height="48" rx="19" fill="${c}"/><path d="M13 27Q13 8 32 8Q51 8 51 27Z" fill="${INK}"/><circle cx="32" cy="7" r="3.5" fill="${INK}"/>${e2(26, 38, 36)}${sm(27, 37, 44)}`],
    ["Penta", c => `<path d="M32 6L58 25L48 57H16L6 25Z" fill="${c}"/>${e2(25, 39, 31)}${sm(26, 38, 40)}<g fill="${INK}" opacity=".45"><circle cx="20" cy="38" r="1.3"/><circle cx="23" cy="40" r="1.3"/><circle cx="44" cy="38" r="1.3"/><circle cx="41" cy="40" r="1.3"/></g>`],
    ["Plus", c => `<path d="M23 13H41V27H55V45H41V59H23V45H9V27H23Z" fill="${c}"/><path d="M24 12L26 3L32 9L38 3L40 12Z" fill="${INK}"/>${e2(27, 37, 33, 2.4)}${sm(28, 36, 40, 3)}`],
  ];
  const ANIMALS = [
    ["Fox", c => `<path d="M8 10L22 24H42L56 10L52 38L32 58L12 38Z" fill="${c}"/><path d="M12 38L32 58L22 40ZM52 38L32 58L42 40Z" fill="${CREAM}"/>${e2(25, 39, 33)}<circle cx="32" cy="54" r="2.6" fill="${INK}"/>`],
    ["Owl", c => `<path d="M10 12L24 20L14 28ZM54 12L40 20L50 28Z" fill="${c}"/><circle cx="32" cy="35" r="23" fill="${c}"/><circle cx="24" cy="32" r="8" fill="${CREAM}"/><circle cx="40" cy="32" r="8" fill="${CREAM}"/>${e2(24, 40, 32, 3.4)}<path d="M29 40H35L32 46Z" fill="${INK}"/>`],
    ["Frog", c => `<circle cx="19" cy="20" r="10" fill="${c}"/><circle cx="45" cy="20" r="10" fill="${c}"/><ellipse cx="32" cy="40" rx="25" ry="18" fill="${c}"/><circle cx="19" cy="20" r="5.5" fill="${CREAM}"/><circle cx="45" cy="20" r="5.5" fill="${CREAM}"/>${e2(19, 45, 20, 2.8)}${sm(20, 44, 44, 6)}`],
    ["Cat", c => `<path d="M11 28V8L25 20H39L53 8V28Q53 56 32 56Q11 56 11 28Z" fill="${c}"/><ellipse cx="24" cy="34" rx="3" ry="4" fill="${INK}"/><ellipse cx="40" cy="34" rx="3" ry="4" fill="${INK}"/><path d="M29.5 41H34.5L32 44Z" fill="${INK}"/><path d="M10 42L22 44M10 48L22 46M54 42L42 44M54 48L42 46" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`],
    ["Bear", c => `<circle cx="16" cy="16" r="8" fill="${c}"/><circle cx="48" cy="16" r="8" fill="${c}"/><circle cx="32" cy="36" r="22" fill="${c}"/><ellipse cx="32" cy="45" rx="10" ry="7.5" fill="${CREAM}"/><ellipse cx="32" cy="41.5" rx="3.2" ry="2.4" fill="${INK}"/>${e2(24, 40, 32)}`],
    ["Penguin", c => `<ellipse cx="32" cy="34" rx="23" ry="25" fill="${c}"/><path d="M32 22Q46 14 47 34Q47 54 32 54Q17 54 17 34Q18 14 32 22Z" fill="${CREAM}"/>${e2(26, 38, 34)}<path d="M28 40H36L32 46Z" fill="#D9A441"/>`],
    ["Hare", c => `<rect x="19" y="3" width="10" height="27" rx="5" fill="${c}"/><rect x="35" y="3" width="10" height="27" rx="5" fill="${c}"/><rect x="22" y="7" width="4" height="18" rx="2" fill="${CREAM}" opacity=".7"/><rect x="38" y="7" width="4" height="18" rx="2" fill="${CREAM}" opacity=".7"/><circle cx="32" cy="41" r="19" fill="${c}"/>${e2(25, 39, 38)}<path d="M29.5 45H34.5L32 48Z" fill="${INK}"/>`],
    ["Panda", c => `<circle cx="15" cy="16" r="8" fill="${INK}"/><circle cx="49" cy="16" r="8" fill="${INK}"/><circle cx="32" cy="36" r="23" fill="${CREAM}" stroke="${c}" stroke-width="3"/><ellipse cx="23" cy="34" rx="6" ry="7.5" fill="${INK}" transform="rotate(-25 23 34)"/><ellipse cx="41" cy="34" rx="6" ry="7.5" fill="${INK}" transform="rotate(25 41 34)"/>${e2(24, 40, 33, 2, W)}<ellipse cx="32" cy="44" rx="3.4" ry="2.4" fill="${INK}"/>`],
  ];
  const st = `fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
  const tile = c => `<rect x="4" y="4" width="56" height="56" rx="18" fill="${c}"/><circle cx="24" cy="19" r="5" fill="${W}"/><circle cx="40" cy="19" r="5" fill="${W}"/><circle cx="25" cy="20" r="2.4" fill="${INK}"/><circle cx="41" cy="20" r="2.4" fill="${INK}"/>`;
  const SYMBOLS = [
    ["Plus", c => tile(c) + `<path d="M32 30V52M21 41H43" ${st}/>`],
    ["Pi", c => tile(c) + `<path d="M18 32H46M26 32V50M38 32V46Q38 50 42 50" ${st}/>`],
    ["Sigma", c => tile(c) + `<path d="M44 31H21L33 41L21 51H44" ${st}/>`],
    ["Root", c => tile(c) + `<path d="M16 42L22 40L28 51L36 30H48" ${st}/>`],
    ["Loop", c => tile(c) + `<path d="M32 41C28 35 18 33 18 41C18 49 28 47 32 41C36 35 46 33 46 41C46 49 36 47 32 41Z" ${st} stroke-width="5"/>`],
    ["Split", c => tile(c) + `<path d="M19 41H45" ${st}/><circle cx="32" cy="32" r="3.6" fill="${W}"/><circle cx="32" cy="50" r="3.6" fill="${W}"/>`],
    ["Per", c => tile(c) + `<path d="M44 30L20 52" ${st}/><circle cx="23" cy="33" r="4" ${st} stroke-width="4"/><circle cx="41" cy="49" r="4" ${st} stroke-width="4"/>`],
    ["Even", c => tile(c) + `<path d="M20 35H44M20 46H44" ${st}/>`],
  ];
  const SETS = {shapes: SHAPES, animals: ANIMALS, symbols: SYMBOLS};
  const STYLES = [["shapes", "Shapes"], ["animals", "Animals"], ["symbols", "Symbols"]];
  const LEGACY = {hex: 0, tri: 1, circle: 2, square: 3, diamond: 4};   // the old "shape:light" values from Nov 2026

  function name(style, n) { const s = SETS[style]; return s && s[n] ? s[n][0] : ""; }
  function char(style, n, size = 40, cls = "av") {
    const s = SETS[style] || SHAPES, k = Math.max(0, Math.min(7, n | 0));
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${s[k][0]}">${s[k][1](COLS[k])}</svg>`;
  }
  function parse(value, seed) {
    const [a, b] = String(value || "").split(":");
    if (SETS[a] && /^[0-7]$/.test(b || "")) return {style: a, n: +b};
    if (a in LEGACY) return {style: "shapes", n: LEGACY[a]};
    let h = 2166136261; for (const ch of String(seed || "")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h >>>= 0; return {style: STYLES[h % 3][0], n: (h >> 4) % 8};
  }
  function avatar(value, seed, size = 32, cls = "av") { const p = parse(value, seed); return char(p.style, p.n, size, cls); }
  const valid = v => /^(shapes|animals|symbols):[0-7]$/.test(String(v || ""));
  window.Pip = Object.assign(window.Pip || {}, {char, avatar, parse, name, valid, STYLES, COLS});
})();
