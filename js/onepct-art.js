/* Pip · 100:1: drawings for the questions (js/onepct.js puts them on the board).
   OnePctArt.stim(s, final) returns the HTML for a question's picture. The reveal is pure CSS: the game adds the class
   "rv" to the picture and css/onepct.css plays each step with a staggered delay (--d). A redraw after the reveal passes
   final = true, which adds "rv fin" so everything sits at its end state without replaying.
   OnePctArt.icon(spec) draws the small pictures used in sequences and picture answers. */
(function () {
  "use strict";
  const COL = {red: "#D8434B", green: "#2E9E62", gold: "#E2B04F", blue: "#3D7FDB", silver: "#C3C9D4", purple: "#8E6CC6"};
  const CAP = {gold: "#E2B04F", silver: "#C9CED8"};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const pic = slug => `img/hotseat/${slug}.webp`;
  const d = (k, step = 0.22, base = 0) => `--d:${(base + k * step).toFixed(2)}s`;
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  /* ---------- small pictures ---------- */
  function bauble(fill, cap = "gold", pattern = "plain", num = "", extra = "") {
    const c = COL[fill] || fill, cp = CAP[cap] || cap;
    const pat = pattern === "stripe" ? `<path d="M12 62Q50 74 88 62V74Q50 86 12 74Z" fill="#fff" opacity=".85"/>`
      : pattern === "dots" ? `<g fill="#fff" opacity=".9"><circle cx="34" cy="56" r="5"/><circle cx="62" cy="52" r="5"/><circle cx="50" cy="74" r="5"/><circle cx="28" cy="80" r="4"/><circle cx="72" cy="78" r="4"/></g>`
      : pattern === "star" ? `<path d="M50 50l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L50 77.1 39.4 82.7l2-11.8-8.6-8.4 11.9-1.7z" fill="#fff" opacity=".92"/>` : "";
    return `<svg viewBox="0 0 100 112" width="100" height="112" class="of-bb" ${extra}><circle cx="50" cy="9" r="6" fill="none" stroke="${cp}" stroke-width="3"/>
      <rect x="38" y="14" width="24" height="13" rx="3" fill="${cp}"/><rect x="38" y="22" width="24" height="3" fill="#000" opacity=".15"/>
      <circle cx="50" cy="68" r="40" fill="${c}"/>${pat}
      <ellipse cx="35" cy="50" rx="11" ry="7" fill="#fff" opacity=".35" transform="rotate(-30 35 50)"/>
      ${num !== "" ? `<text x="50" y="82" text-anchor="middle" font-size="40" font-weight="800" fill="${fill === "silver" || fill === "gold" ? "#1C1F3A" : "#fff"}" font-family="inherit">${num}</text>` : ""}</svg>`;
  }
  const STAR = `<path d="M50 6l13 27 30 4.4-21.7 21.2 5.1 29.9L50 74.4 23.6 88.5l5.1-29.9L7 37.4l30-4.4z" fill="${COL.gold}" stroke="#B8862F" stroke-width="3" stroke-linejoin="round"/>`;
  const TREE = `<path d="M50 4L80 44H66L90 74H10L34 44H20Z" fill="${COL.green}" stroke="#1F7347" stroke-width="3" stroke-linejoin="round"/><rect x="42" y="74" width="16" height="18" rx="2" fill="#8B5A2B"/>`;
  const BELL = `<path d="M50 10c-17 0-27 13-27 31v20l-9 13h72l-9-13V41c0-18-10-31-27-31z" fill="${COL.gold}" stroke="#B8862F" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="82" r="8" fill="#B8862F"/><circle cx="50" cy="8" r="4" fill="#B8862F"/>`;
  function present(c) {
    const f = COL[c] || c;
    return `<svg viewBox="0 0 100 100" class="of-ic"><rect x="12" y="38" width="76" height="54" rx="5" fill="${f}"/><rect x="8" y="26" width="84" height="16" rx="4" fill="${f}"/>
      <rect x="8" y="26" width="84" height="16" rx="4" fill="#000" opacity=".12"/><rect x="44" y="26" width="12" height="66" fill="#fff" opacity=".9"/>
      <path d="M50 26C38 8 22 14 30 24 34 28 44 27 50 26 56 27 66 28 70 24 78 14 62 8 50 26Z" fill="#fff" opacity=".9"/></svg>`;
  }
  function flake(v) {
    let arms = "";
    for (let k = 0; k < 6; k++) {
      const short = v == 1 && k === 1;
      arms += `<g transform="rotate(${k * 60} 50 50)"><path d="M50 50V${short ? 30 : 10}M50 30l-9-9M50 30l9-9${short ? "" : "M50 18l-6-6M50 18l6-6"}" /></g>`;
    }
    return `<svg viewBox="0 0 100 100" class="of-ic of-flake"><g stroke="#BFE3FF" stroke-width="4.5" stroke-linecap="round" fill="none">${arms}</g><circle cx="50" cy="50" r="5" fill="#BFE3FF"/></svg>`;
  }
  function icon(spec) {
    const m = /^(\d+):(.*)$/.exec(spec);
    if (m) {
      const n = +m[1], cols = n <= 3 ? n : Math.ceil(n / 2);
      return `<span class="of-group" style="--c:${cols}">${Array.from({length: n}, () => icon(m[2])).join("")}</span>`;
    }
    if (spec === "star") return `<svg viewBox="0 0 100 100" class="of-ic">${STAR}</svg>`;
    if (spec === "tree") return `<svg viewBox="0 0 100 100" class="of-ic">${TREE}</svg>`;
    if (spec === "bell") return `<svg viewBox="0 0 100 100" class="of-ic">${BELL}</svg>`;
    if (spec.startsWith("bauble:")) return bauble(spec.slice(7));
    if (spec.startsWith("present:")) return present(spec.slice(8));
    if (spec.startsWith("flake:")) return flake(spec.slice(6));
    if (spec.startsWith("b:")) { const [, c, z] = spec.split(":"); return `<span class="of-bsz ${z}">${bauble(c)}</span>`; }
    return "";
  }
  const optPic = o => o.img ? `<span class="of-optsvg of-optimg"><img src="${esc(o.img)}" alt=""></span>` : o.pic ? `<span class="of-tile"><img src="${pic(o.pic)}" alt=""></span>` : o.svg ? `<span class="of-optsvg">${icon(o.svg)}</span>` : "";

  /* ---------- puzzle data (checked by tools/check-onepct.js) ---------- */
  const PAIRS = [["red", "gold", "stripe"], ["blue", "silver", "dots"], ["green", "gold", "star"], ["red", "silver", "stripe"], ["gold", "gold", "plain"], ["blue", "silver", "dots"],
    ["purple", "silver", "stripe"], ["green", "gold", "dots"], ["red", "gold", "stripe"], ["blue", "gold", "dots"], ["green", "gold", "star"], ["red", "gold", "dots"]];
  const PAIR_XY = [[160, 70], [240, 70], [120, 145], [200, 145], [280, 145], [90, 222], [170, 222], [250, 222], [330, 222], [130, 300], [210, 300], [290, 300]];
  const TREE20 = [["gold", 3],
    ["red", 1], ["blue", 5],
    ["silver", 4], ["gold", 1], ["red", 3],
    ["blue", 2], ["silver", 1], ["gold", 5], ["red", 5],
    ["red", 2], ["blue", 4], ["silver", 3], ["gold", 4], ["blue", 1],
    ["silver", 5], ["red", 5], ["gold", 2], ["blue", 4], ["silver", 3]];
  const TREE_XY = [[200, 120], [170, 170], [235, 170], [145, 220], [200, 220], [255, 220], [120, 275], [170, 275], [230, 275], [280, 275],
    [100, 330], [150, 330], [200, 330], [250, 330], [300, 330], [75, 385], [140, 385], [205, 385], [270, 385], [330, 385]];
  const TRI = {apex: [200, 34], base: 330, bar: 200, feet: [40, 150, 250, 360]};
  const triAt = (x, y) => TRI.apex[0] + (x - TRI.apex[0]) * (y - TRI.apex[1]) / (TRI.base - TRI.apex[1]);

  /* ---------- the pictures ---------- */
  const R = {};
  R.count = s => {
    const list = [];
    s.items.forEach(([slug, n], k) => { for (let i = 0; i < n; i++) list.push(k); });
    const r = rng(s.seed || 5), N = list.length;
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const cols = Math.ceil(Math.sqrt(N * 2.3)), rows = Math.ceil(N / cols);
    const cells = Array.from({length: cols * rows}, (_, i) => i);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    const seen = s.items.map(() => 0), order = [];
    const placed = list.map((k, i) => { const c = cells[i]; return {k, x: (c % cols + .5 + (r() - .5) * .3) / cols * 100, y: (Math.floor(c / cols) + .5 + (r() - .5) * .35) / rows * 100, rot: Math.round((r() - .5) * 24)}; });
    placed.slice().sort((a, b) => a.k - b.k || a.y - b.y || a.x - b.x).forEach(p => { p.n = ++seen[p.k]; order.push(p); });
    return `<div class="of-count" style="--rows:${rows}">${placed.map(p => {
      const badge = !s.only || s.items[p.k][0] === s.only;
      return `<span class="of-ci k${p.k} ${badge ? "" : "dim"}" style="left:${p.x.toFixed(1)}%;top:${p.y.toFixed(1)}%;--r:${p.rot}deg"><span class="of-tile"><img src="${pic(s.items[p.k][0])}" alt=""></span>${badge ? `<b class="of-badge" style="${d(order.indexOf(p), .18)}">${p.n}</b>` : ""}</span>`;
    }).join("")}</div>`;
  };
  R.pics = s => {
    const steps = s.path || [];
    return `<div class="of-pics n${s.items.length}">${s.items.map((it, i) => {
      const marks = steps.map((t, k) => t === i ? `<i class="of-step ${k === steps.length - 1 ? "last" : ""}" style="${d(k, .7, .2)}">${k === 0 ? "★" : k}</i>` : "").join("");
      const end = steps.length && steps[steps.length - 1] === i;
      return `<figure class="of-pic ${end ? "end" : ""}" style="${end ? d(steps.length - 1, .7, .2) : ""}"><span class="of-tile">${marks}<img src="${pic(it.pic)}" alt=""></span>
        ${it.label ? `<figcaption>${esc(it.label)}</figcaption>` : ""}${it.add ? `<b class="of-add" style="${d(i, .35)}">${esc(it.add)}</b>` : ""}</figure>`;
    }).join("")}</div>`;
  };
  R.gaps = s => {
    let k = 0;
    return `<div class="of-gaps">${s.items.map(w => `<div class="of-gw">${[...w].map(ch => ch === "_" ? `<span class="of-slot"><b style="${d(k, .14)}">${esc(s.fill[k++ % s.fill.length])}</b></span>` : ch === " " ? `<span class="of-sp"></span>` : `<span class="of-l">${esc(ch)}</span>`).join("")}</div>`).join("")}</div>`;
  };
  function targets(text, to) {           // where each letter of `text` ends up in `to`
    const used = new Set();
    return [...text].map(ch => { for (let j = 0; j < to.length; j++) if (!used.has(j) && to[j] === ch) { used.add(j); return j; } return -1; });
  }
  R.tiles = s => {
    const L = [...s.text], n = L.length;
    const mv = !!s.to, tg = mv ? targets(s.text, s.to) : null;
    const pick = s.pick ? targets(s.pick, s.text).length && (() => { const used = new Set(), m = {}; [...s.pick].forEach((ch, k) => { const i = L.findIndex((c, j) => c === ch && !used.has(j)); used.add(i); m[i] = k; }); return m; })() : null;
    const hlAll = s.hlAll ? new Set(s.hlAll) : null;
    let q = 0;
    const tiles = L.map((ch, i) => {
      if (ch === " ") return `<span class="of-t sp" style="--i:${i};--j:${i}"></span>`;
      let cls = "", inner = esc(ch), st = `--i:${i};--j:${mv ? tg[i] : i};`;
      if (mv) st += d(i, .09, .1);
      if (s.becomes) { inner = `<i class="a">${esc(ch)}</i><i class="b" style="${d(i, .35)}">${esc(s.becomes[i])}</i>`; cls = "flip"; }
      if (ch === "?" && s.fill) { inner = `<i class="a">?</i><i class="b" style="--d:.2s">${esc(s.fill)}</i>`; cls = "flip q"; }
      if (pick && pick[i] != null) { cls += " pk"; st += d(pick[i], .3); }
      else if (pick) cls += " dimr";
      if (s.split) { cls += i % 2 ? " lo" : " hi"; st += d(i % 2 ? (i - 1) / 2 : i / 2, .12); }
      if (hlAll) { if (hlAll.has(ch)) { cls += " pk"; st += d(q++, .12); } else cls += " dimr"; }
      const under = s.nums ? `<em style="${d(i, .3)}">${ch.charCodeAt(0) - 64}</em>` : s.under ? `<em style="${d(i, .12)}">${esc(s.under[i] || "")}</em>` : "";
      return `<span class="of-t ${cls}" style="${st}">${inner}${under}</span>`;
    }).join("");
    return `<div class="of-tiles ${mv ? "mv" : ""} ${s.under || s.nums ? "und" : ""} ${n > 11 ? "many" : ""}" style="--n:${n}">${tiles}</div>`;
  };
  R.grid = s => {
    const all = s.rows.join(""), cnt = {};
    [...all].forEach(c => cnt[c] = (cnt[c] || 0) + 1);
    let k = 0, u = 0;
    return `<div class="of-grid" style="--c:${s.rows[0].length}">${s.rows.map(r => [...r].map(c => {
      const one = cnt[c] === 1;
      return `<span class="${one ? "u" : "x"}" style="${one ? d(u++, .35, 1.4) : d(k++, .07)}">${esc(c)}</span>`;
    }).join("")).join("")}</div>`;
  };
  R.tree = s => {
    const order = [1, 2, 3, 4, 5];
    return `<div class="of-svgbox tall"><svg viewBox="0 0 400 450" class="of-tree">
      <path d="M200 60L290 200H110Z M200 130L340 300H60Z M200 220L385 410H15Z" fill="#1F7A4C"/><path d="M200 60L290 200H110Z" fill="#23885A"/>
      <rect x="182" y="410" width="36" height="34" rx="4" fill="#7A4E2A"/>
      <g transform="translate(176 22) scale(.48)">${STAR}</g>
      ${TREE20.map(([c, n], i) => {
        const [x, y] = TREE_XY[i], hit = c === s.ans;
        return `<g class="of-tb ${hit ? "hit" : "miss"}" style="${hit ? d(order.indexOf(n), .3, .5) : ""}"><g transform="translate(${x - 21} ${y - 27}) scale(.42)">${bauble(c, "gold", "plain", n)}</g></g>`;
      }).join("")}</svg></div>`;
  };
  R.pairs = () => {
    const key = PAIRS.map(p => p.join("-")), ring = {}, colours = ["#6EE7A8", "#7FC4FF", "#F2D46B"];
    let g = 0;
    key.forEach((k, i) => { const j = key.indexOf(k); if (j !== i) { ring[i] = ring[j] = g++; } });
    return `<div class="of-svgbox tall"><svg viewBox="0 0 400 370" class="of-pairs">
      <path d="M200 10L330 120H270L370 240H300L395 350H5L100 240H30L130 120H70Z" fill="#1F7A4C" opacity=".9"/>
      ${PAIRS.map(([b, c, p], i) => { const [x, y] = PAIR_XY[i], r = ring[i];
        return `<g class="of-pb ${r != null ? "hit" : "miss"}" style="${r != null ? d(r, .9, .3) : ""}">${r != null ? `<circle cx="${x}" cy="${y + 4}" r="37" fill="none" stroke="${colours[r]}" stroke-width="5" class="ring"/>` : ""}
          <g transform="translate(${x - 30} ${y - 30}) scale(.6)">${bauble(b, c, p)}</g></g>`; }).join("")}</svg></div>`;
  };
  R.clock = s => {
    const ha = (s.h % 12 + s.m / 60) * 30, ma = s.m * 6;
    const ticks = Array.from({length: 12}, (_, k) => `<line x1="100" y1="${k % 3 ? 22 : 18}" x2="100" y2="${k % 3 ? 32 : 38}" transform="rotate(${k * 30} 100 100)" stroke="#1C1F3A" stroke-width="${k % 3 ? 3 : 6}" stroke-linecap="round"/>`).join("");
    return `<div class="of-clockq"><svg viewBox="0 0 200 200" class="${s.flip ? "flipme" : ""}"><circle cx="100" cy="100" r="92" fill="#F7F3EA" stroke="#C9A24E" stroke-width="7"/>${ticks}
      <line x1="100" y1="100" x2="100" y2="54" transform="rotate(${ha} 100 100)" stroke="#1C1F3A" stroke-width="9" stroke-linecap="round"/>
      <line x1="100" y1="100" x2="100" y2="30" transform="rotate(${ma} 100 100)" stroke="#1C1F3A" stroke-width="5" stroke-linecap="round"/>
      <circle cx="100" cy="100" r="7" fill="#D8434B"/></svg><span class="of-mirror">Mirror</span></div>`;
  };
  const SEG = {0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg"};
  const SEGP = {a: "M14 6h32l-5 6H19z", b: "M48 8v34l-6-4V13z", c: "M48 48v34l-6-5V52z", d: "M14 84h32l-5-6H19z", e: "M12 48v34l6-5V52z", f: "M12 8v34l6-4V13z", g: "M15 45l4-4h22l4 4-4 4H19z"};
  R.lcd = s => `<div class="of-lcd ${s.flip ? "flipme" : ""}">${[...s.text].map(ch => `<svg viewBox="0 0 60 90">${Object.keys(SEGP).map(k => `<path d="${SEGP[k]}" class="${(SEG[ch] || "").includes(k) ? "on" : ""}"/>`).join("")}</svg>`).join("")}</div>`;
  R.lines = s => {
    let w = 0; const seen = new Set();
    let u = 0;
    return `<div class="of-lines">${s.lines.map(line => `<p>${line.split(/([A-Za-z']+)/).map(part => {
      if (!/^[A-Za-z']+$/.test(part)) return esc(part);
      const i = w++, key = part.toLowerCase();
      if (s.word != null) return i === s.word ? `<mark class="hw" style="--d:.2s">${esc(part)}</mark>` : `<span>${esc(part)}</span>`;
      if (s.uniq) { const first = !seen.has(key); seen.add(key); return first ? `<mark class="fw" style="${d(u++, .16)}">${esc(part)}</mark>` : `<span class="rep">${esc(part)}</span>`; }
      return esc(part);
    }).join("")}</p>`).join("")}</div>`;
  };
  R.cal = s => {
    let k = 0, cells = "";
    for (let n = s.from; n <= s.to; n++) {
      const txt = String(n);
      cells += `<span>${s.digit ? [...txt].map(c => c === s.digit ? `<b style="${d(k++, .22)}">${c}</b>` : c).join("") : txt}</span>`;
    }
    return `<div class="of-cal" style="--c:${s.cols}">${cells}</div>`;
  };
  R.grid3 = () => {
    const nums = [7, 12, 3, 19, 24, 9, 15, 1, 21], g = 92, o = 14;
    const sq = (x, y, n, k, cls) => `<rect class="sq ${cls}" x="${o + x * g + 4}" y="${o + y * g + 4}" width="${n * g - 8}" height="${n * g - 8}" rx="8" style="${d(k, .3, .2)}"/>`;
    let k = 0, outs = "";
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) outs += sq(x, y, 1, k++, "s1");
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) outs += sq(x, y, 2, k++ + .5, "s2");
    outs += sq(0, 0, 3, k + 1, "s3");
    return `<div class="of-svgbox"><svg viewBox="0 0 304 304" class="of-g3"><rect x="${o}" y="${o}" width="${3 * g}" height="${3 * g}" fill="#B23A41"/>
      ${nums.map((n, i) => `<g><rect x="${o + (i % 3) * g}" y="${o + Math.floor(i / 3) * g}" width="${g}" height="${g}" fill="#C9484F" stroke="#F2D46B" stroke-width="4"/>
        <text x="${o + (i % 3) * g + g / 2}" y="${o + Math.floor(i / 3) * g + g / 2 + 11}" text-anchor="middle" font-size="30" font-weight="800" fill="#FBE9C5">${n}</text></g>`).join("")}
      <rect x="${o}" y="${o}" width="${3 * g}" height="${3 * g}" fill="none" stroke="#F2D46B" stroke-width="6"/>${outs}</svg></div>`;
  };
  R.strip = s => `<div class="of-strip">${s.items.map((t, i) => `<span class="${i === s.items.length - 1 ? "end" : ""}"><small>${esc(t)}</small><b>${i === 0 && s.top ? esc(s.top[0]) : `<i style="${d(i, .3)}">${esc(s.fill[i])}</i>`}</b></span>`).join("")}</div>`;
  R.cards = s => {
    const tg = s.items.map(n => s.to.indexOf(n));
    return `<div class="of-cards" style="--n:${s.items.length}">${s.items.map((n, i) => `<span class="of-card" style="--i:${i};--j:${tg[i]};${d(i, .12, .1)}">${esc(n)}</span>`).join("")}${s.note ? `<em class="of-note">${esc(s.note)}</em>` : ""}</div>`;
  };
  R.ring = s => {
    const names = ["Amy", "Ben", "Cat", "Dev", "Eve", "Finn"].slice(0, s.n), cx = 200, cy = 170, rr = 128;
    const P = names.map((_, i) => [cx + rr * Math.sin(i / s.n * 2 * Math.PI), cy - rr * Math.cos(i / s.n * 2 * Math.PI)]);
    let k = 0, lines = "";
    for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) {
      const [x1, y1] = P[i], [x2, y2] = P[j];
      if (s.both) {
        const dx = y2 - y1, dy = x1 - x2, L = Math.hypot(dx, dy), ox = dx / L * 4, oy = dy / L * 4;
        lines += `<line x1="${x1 + ox}" y1="${y1 + oy}" x2="${x2 + ox}" y2="${y2 + oy}" style="${d(k++, .16, .2)}"/><line x1="${x2 - ox}" y1="${y2 - oy}" x2="${x1 - ox}" y2="${y1 - oy}" style="${d(k++, .16, .2)}"/>`;
      } else lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="${d(k++, .25, .2)}"/>`;
    }
    return `<div class="of-svgbox"><svg viewBox="0 0 400 340" class="of-ring"><g class="ln">${lines}</g>
      ${names.map((n, i) => `<g><circle cx="${P[i][0]}" cy="${P[i][1]}" r="30" fill="#F7F3EA"/><text x="${P[i][0]}" y="${P[i][1] + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="#1C1F3A">${n}</text></g>`).join("")}</svg></div>`;
  };
  R.seq = s => {
    const item = it => Array.isArray(it) ? icon(`${it[0]}:${it[1]}`) : icon(it);
    return `<div class="of-seq">${s.items.map(it => `<span class="of-si">${item(it)}</span>`).join("")}
      <span class="of-si q"><i class="a">?</i><i class="b">${s._ans ? icon(s._ans) : ""}</i></span></div>`;
  };
  R.spaced = s => `<div class="of-spaced" style="--n:${s.n}">${Array.from({length: s.n}, (_, i) => `<span class="of-tile"><img src="${pic(s.pic)}" alt=""></span>${i < s.n - 1 ? `<i style="${d(i, .25)}"><b>${esc(s.gap)}</b><small>${i + 1}</small></i>` : ""}`).join("")}</div>`;
  R.text = s => {
    let html = "", src = s.text, low = src.toLowerCase(), at = 0, k = 0;
    const marks = [];
    (s.hl || []).forEach(h => { const i = low.indexOf(h.toLowerCase(), marks.length ? marks[marks.length - 1][1] : 0); if (i >= 0) marks.push([i, i + h.length, "hw"]); });
    (s.decoy || []).forEach(h => { const i = low.indexOf(h.toLowerCase()); if (i >= 0) marks.push([i, i + h.length, "dc"]); });
    marks.sort((a, b) => a[0] - b[0]).forEach(([i, j, c]) => { html += esc(src.slice(at, i)) + `<mark class="${c}" style="${c === "dc" ? "--d:2s" : d(k++, .8, .2)}">${esc(src.slice(i, j))}</mark>`; at = j; });
    return `<div class="of-text">${html + esc(src.slice(at))}</div>`;
  };
  R.alpha = s => `<div class="of-alpha">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(c => `<span class="${c === s.lift ? "lift" : ""}">${c}</span>`).join("")}<em class="of-note">NO·EL</em></div>`;
  R.quote = s => `<div class="of-quote${s.text.length > 34 ? " long" : ""}">“${esc(s.text)}”</div>`;
  R.month = s => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    let cells = days.map((x, i) => `<b class="${i === s.col ? "hc" : ""}">${x}</b>`).join("");
    for (let i = 0; i < s.first; i++) cells += `<span class="blank"></span>`;
    for (let n = 1; n <= 31; n++) {
      const col = (s.first + n - 1) % 7, shown = (s.show || []).includes(n);
      cells += `<span class="${shown ? "xmas" : ""} ${col === s.col ? "hc" : ""}"><i style="${shown ? "" : d(n, .03)}" class="${shown ? "on" : ""}">${n}</i></span>`;
    }
    return `<div class="of-month"><p>December</p><div>${cells}</div></div>`;
  };
  R.list = s => `<div class="of-list">${s.items.map((w, i) => { const has = w.includes(s.letter);
    return `<span class="${has ? "has" : "not"}" style="${d(i, .12)}">${[...w].map(c => c === s.letter ? `<b>${c}</b>` : c).join("")}</span>`; }).join("")}</div>`;
  R.sack = () => {
    const pile = [].concat(Array(3).fill("red"), Array(4).fill("green"), Array(5).fill("gold"));
    const r = rng(9); for (let i = pile.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pile[i], pile[j]] = [pile[j], pile[i]]; }
    return `<div class="of-sack"><div class="pile">${pile.map((c, i) => `<span style="--r:${Math.round((r() - .5) * 30)}deg">${present(c)}</span>`).join("")}</div>
      <div class="draw">${["red", "green", "gold"].map((c, i) => `<span style="${d(i, .5, .2)}">${present(c)}<small>${i + 1}</small></span>`).join("")}<span class="must" style="--d:1.8s">${present("silver")}<small>4 · must match</small></span></div></div>`;
  };
  R.tri = () => {
    const {apex: [ax, ay], base, bar, feet} = TRI, pts = y => feet.map(x => [triAt(x, y), y]);
    const B = pts(base), C = pts(bar);
    let polys = "", k = 0;
    for (const row of [C, B]) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
      polys += `<polygon points="${ax},${ay} ${row[i][0].toFixed(1)},${row[i][1]} ${row[j][0].toFixed(1)},${row[j][1]}" style="${d(k++, .45, .2)}"/>`;
    return `<div class="of-svgbox tall"><svg viewBox="0 0 400 380" class="of-tri"><g class="fills">${polys}</g>
      <g stroke="#6EE7A8" stroke-width="5" stroke-linecap="round" fill="none">${feet.map(x => `<line x1="${ax}" y1="${ay}" x2="${x}" y2="${base}"/>`).join("")}
      <line x1="${C[0][0]}" y1="${bar}" x2="${C[3][0]}" y2="${bar}"/><line x1="${feet[0]}" y1="${base}" x2="${feet[3]}" y2="${base}"/></g>
      <rect x="185" y="${base + 3}" width="30" height="38" rx="3" fill="#7A4E2A"/><circle cx="${ax}" cy="${ay}" r="9" fill="${COL.gold}"/></svg></div>`;
  };

  R.img = s => `<div class="of-svgbox of-imgbox"><img src="${esc(s.src)}" alt=""></div>`;

  function stim(s, final) {
    if (!s || !R[s.t]) return "";
    return `<div class="of-stimw ${final ? "rv fin" : ""}" data-t="${s.t}">${R[s.t](s)}</div>`;
  }
  window.OnePctArt = {stim, icon, optPic, bauble, COL, data: {PAIRS, TREE20, TRI}};
})();
