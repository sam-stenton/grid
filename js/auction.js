/* Pip · Auction House (projector). Teams bid coins on games of chance. Each lot sells by open auction, sealed bids
   or a falling price, gets played out on screen (dice, coins, cards, Plinko or a wheel), and the bill of sale shows
   what it was really worth: the payout table and E(X), typeset with KaTeX. Richest team after the last lot wins.
   Auction House has its own look (the "Evening sale": green baize, brass and an ivory catalogue), not Pip's.
   Signed-off mock-up: https://claude.ai/artifact/YPsiuhQQjshJTwgDfxYa6V (lot bank: its "Lot bank" page).
   Registered in GAMES (index.html) as `auction`; index.html hands this file what it needs through Auction.init(api).
   The lots: js/auction-lots.js (window.LOTBANK), 68 lot types that roll fresh numbers every game.
   Offline only for now: the teacher types the bids from the room or the whiteboards. Phones as paddles come later.

   The screen is drawn at 1280 × 720 and scaled to fit, so it looks the same on every projector. */
(function () {
  "use strict";
  let G = null;
  const TCOL = ["#8E92FF", "#FF9B6B", "#59D69A", "#FFC24B", "#FF8FB8", "#5BC8DB"];   // Pip's six team lights, brightened for the green
  const START = 100;
  const DEF = {sale: "mixed", n: 5, level: 1};
  const SALES = [["open", "Open auction"], ["sealed", "Sealed bids"], ["falling", "Falling price"], ["mixed", "Mixed"]];
  const FMT = {open: ["Open auction", "Raise your paddle. Highest bid wins."], sealed: ["Sealed bids", "One secret bid each. Highest bid wins."], falling: ["Falling price", "The price drops. First team to call buys it."]};
  const LEVELS = [[0, "Foundation"], [1, "Higher"], [2, "Stretch"]];
  const S = {phase: "setup", cfg: null, lots: [], k: 0, banks: [], start: [], res: [], ver: 0, drawn: "", timers: [], rules: false, endArm: 0, A: null, err: ""};

  const esc = s => G.esc(String(s == null ? "" : s));
  const teams = () => G.teams();
  const tc = i => TCOL[i % TCOL.length];
  const tn = i => (teams()[i] || {}).name || "Team " + (i + 1);
  const $ = s => document.querySelector(".ah " + s);
  const $$ = s => [...document.querySelectorAll(".ah " + s)];
  const calm = () => !!(window.GridSettings && GridSettings.get("motion") === "reduce");
  const later = (ms, f) => { const t = setTimeout(f, calm() ? Math.min(ms, 80) : ms); S.timers.push(t); return t; };
  const stopAll = () => { S.timers.forEach(clearTimeout); S.timers = []; S.A = null; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const M = n => (n < 0 ? "−" : "") + Math.abs(Math.round(n * 100) / 100);
  const signed = n => (n >= 0 ? "+" : "−") + Math.abs(n);
  function loadCfg() { S.cfg = {...DEF, ...(G.store.get("auction", null) || {})}; if (![3, 5, 8].includes(S.cfg.n)) S.cfg.n = 5; if (!SALES.some(s => s[0] === S.cfg.sale)) S.cfg.sale = "mixed"; }
  const saveCfg = () => G.store.set("auction", S.cfg);

  /* ---------- maths: KaTeX when it has loaded, otherwise plain text ---------- */
  const tex = s => {
    if (window.katex) { try { return katex.renderToString(s, {throwOnError: false}); } catch (e) {} }
    return esc(s.replace(/\\tfrac\{?(\d+)\}?\{?(\d+)\}?/g, "$1/$2").replace(/\\(cdot)/g, "·").replace(/\\approx/g, "≈").replace(/\\sum/g, "Σ").replace(/\\[a-z]+/g, " ").replace(/[{}]/g, ""));
  };
  const texIn = s => esc(s).replace(/\$([^$]+)\$/g, (m, x) => tex(x.replace(/&amp;/g, "&")));   // lot text with $…$ maths in it

  /* ---------- sound: a few synthesised effects, following Pip's Sound effects switch ---------- */
  let AC = null;
  function tone(f, d = .12, type = "sine", g = .2, slide = 0, at = 0) {
    if (window.GridSettings && GridSettings.get("fx") === false) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const vol = window.GridSettings ? (GridSettings.get("volume") ?? 60) / 100 : .6;
      const t = AC.currentTime + at, o = AC.createOscillator(), v = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      v.gain.setValueAtTime(g * vol, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + d + .02);
    } catch (e) {}
  }
  const SFX = {
    bid: () => { tone(660, .08, "triangle", .18); tone(990, .1, "triangle", .12, 0, .06); },
    tick: () => tone(1200, .04, "square", .05),
    once: () => tone(392, .3, "triangle", .2),
    gavel: () => { tone(140, .25, "square", .35, 60); tone(90, .35, "sine", .4, 40, .01); },
    coin: () => { tone(1320, .08, "sine", .14); tone(1760, .14, "sine", .12, 0, .07); },
    stamp: () => { tone(110, .18, "square", .3, 50); tone(220, .06, "sawtooth", .1); },
    roll: () => { for (let i = 0; i < 8; i++) tone(300 + Math.random() * 400, .03, "square", .05, 0, i * .09); },
    fan: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, "triangle", .16, 0, i * .12)),
  };

  /* ================= the sale ================= */
  const BESPOKE = new Set(["dice", "coins", "cards", "plinko"]);
  /* Tonight's lots: fresh numbers every time, a spread of topics, and at least half of them played with dice,
     coins, cards or Plinko. In a mixed sale the formats rotate and the last lot is sealed: its rules stay in an
     envelope until it sells. */
  function drawLots() {
    const B = window.LOTBANK, lv = S.cfg.level, n = S.cfg.n;
    const ok = t => lv === 0 ? t.level === 0 : lv === 1 ? t.level <= 1 : t.level >= 1;
    const pool = shuffle(B.templates.filter(ok)).map(t => B.build(t, 1 + Math.floor(Math.random() * 1e6)));
    const a = pool.filter(l => BESPOKE.has(l.vis.kind)), b = pool.filter(l => !BESPOKE.has(l.vis.kind)), out = [], used = new Set();
    for (let k = 0; out.length < n && (a.length || b.length); k++) {
      const src = (k % 2 === 0 && a.length) || !b.length ? a : b;
      let j = src.findIndex(l => !used.has(l.topic)); if (j < 0) j = 0;
      const l = src.splice(j, 1)[0]; used.add(l.topic); if (used.size > 10) used.clear(); out.push(l);
    }
    const rot = ["open", ...shuffle(["sealed", "falling"]), ...shuffle(["open", "sealed", "falling"]), ...shuffle(["open", "sealed", "falling"])];
    out.forEach((L, k) => {
      L.fmt = S.cfg.sale === "mixed" ? rot[k % rot.length] : S.cfg.sale;
      L.mystery = S.cfg.sale === "mixed" && n >= 3 && k === n - 1;
      L.step = L.ev >= 40 ? 5 : L.ev >= 12 ? 2 : 1;
      L.start = L.fmt === "falling" ? Math.max(10, Math.ceil(L.ev * 2 / 10) * 10) : Math.max(L.step, Math.round(L.ev * .3 / L.step) * L.step);
      L.fstep = Math.max(1, Math.round(L.start / 25));
    });
    return out;
  }
  function newGame() {
    stopAll(); loadCfg();
    S.lots = drawLots(); S.k = 0; S.banks = teams().map(() => START); S.start = S.banks.slice(); S.res = [];
    S.endArm = 0; S.podDone = false; go("open");
  }
  function go(ph) { stopAll(); S.phase = ph; S.ver++; S.err = ""; G.rerender(); }
  function quit() { stopAll(); S.phase = "setup"; S.endArm = 0; G.rerender(); }
  function leave() { stopAll(); S.phase = "setup"; S.endArm = 0; S.rules = false; S.drawn = ""; document.body.classList.remove("ah-on"); }
  const lotName = L => L.mystery ? "Sealed lot" : L.name;

  /* ================= pieces ================= */
  const GAVEL = (h = "#D9AA52", d = "#A57A2C") => `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-32 60 54)"><rect x="22" y="14" width="56" height="34" rx="9" fill="${h}"/><rect x="16" y="20" width="10" height="22" rx="4" fill="${d}"/><rect x="74" y="20" width="10" height="22" rx="4" fill="${d}"/><rect x="46" y="46" width="9" height="62" rx="4.5" fill="${h}"/></g><rect x="62" y="100" width="52" height="12" rx="6" fill="${d}"/></svg>`;
  const frame = (cls, art) => `<i class="fr ${cls}"><svg viewBox="0 0 100 130" preserveAspectRatio="none">${art}</svg></i>`;
  const SET = `<i class="ah-wall"></i><i class="ah-rail"></i>${frame("a", '<rect width="100" height="130" fill="#2E4A3E"/><circle cx="62" cy="48" r="22" fill="#D9AA52" opacity=".85"/><path d="M0 95Q30 70 55 88T100 80V130H0Z" fill="#163126"/>')}${frame("b", '<rect width="100" height="130" fill="#3B2A22"/><rect x="20" y="22" width="60" height="80" rx="30" fill="#7A2A30"/><rect x="34" y="40" width="32" height="44" rx="16" fill="#E7CFA0" opacity=".8"/>')}<i class="lamp l1"></i><i class="lamp l2"></i><i class="glow"></i><i class="floor"></i><i class="vig"></i>`;
  const LOGO = `<div class="elogo"><span class="est">Pip presents · The evening sale</span><div class="row"><i></i>${GAVEL()}<i></i></div><b>AUCTION HOUSE</b><span class="sub">What’s it really worth?</span></div>`;
  const PIPS = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]};
  const face = n => `<div class="pf">${Array.from({length: 9}, (_, i) => `<i class="${PIPS[n].includes(i) ? "on" : ""}"></i>`).join("")}</div>`;
  const die = (id, sz = 120) => `<div class="ah-die" ${id ? `id="${id}"` : ""} style="--s:${sz}px"><div class="cube">${[1, 6, 2, 5, 3, 4].map((n, k) => `<div class="fc f${k}">${face(n)}</div>`).join("")}</div></div>`;
  const DROT = {1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0]};
  const coin = id => `<div class="coin" ${id ? `id="${id}"` : ""}><div class="cs"><div class="ch">H</div><div class="ct">T</div></div></div>`;
  const pcard = (r, s, cls = "", id = "") => `<div class="pcard ${cls}" ${id ? `id="${id}"` : ""}><div class="cf front ${/[♥♦]/.test(s) ? "red" : ""}"><b>${r}</b><i>${s}</i></div><div class="cf back"></div></div>`;
  const WCOL = ["#C8963A", "#2F7A5E", "#8E2F3A", "#3B5F8F", "#B5702F", "#5E4A86", "#3F8C8C", "#9A7B2F", "#6B3A3A", "#2F5E4A"];
  /* The lot's probability wheel: one slice per payout, sized by its probability. */
  function wheel(L, id) {
    const r = 150, pt = a => [160 + r * Math.sin(a * Math.PI / 180), 160 - r * Math.cos(a * Math.PI / 180)];
    let a0 = 0;
    const segs = L.out.map(([x, p], i) => {
      const sweep = 360 * p.n / p.d, a1 = a0 + sweep, m = (a0 + a1) / 2, [x1, y1] = pt(a0), [x2, y2] = pt(Math.min(a1, a0 + 359.99)), lx = 160 + 100 * Math.sin(m * Math.PI / 180), ly = 160 - 100 * Math.cos(m * Math.PI / 180);
      const lab = sweep >= 14 ? `<text x="${lx}" y="${ly}" transform="rotate(${m} ${lx} ${ly})" style="font-size:${sweep < 30 ? 22 : sweep < 60 ? 30 : 38}px">${M(x)}</text>` : "";
      const s = `<path d="M160 160L${x1} ${y1}A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x2} ${y2}Z" fill="${x < 0 ? "#5A1E24" : WCOL[i % WCOL.length]}" stroke="#0B261F" stroke-width="2"/>${lab}`;
      L._seg = L._seg || []; L._seg[i] = [a0, a1]; a0 = a1; return s;
    }).join("");
    return `<div class="wheel" ${id ? `id="${id}"` : ""}><svg viewBox="0 0 320 320"><g class="wg">${segs}<circle cx="160" cy="160" r="22" class="hub"/></g></svg><div class="ptr"></div></div>`;
  }
  function plinko(L, id) {
    const rows = L.vis.rows, pay = L.vis.pay, dx = 46, dy = 40, cx = 200, top = 34, pegs = [], H = top + rows * dy + 70, W = Math.max(400, (rows + 2) * dx);
    for (let r = 0; r < rows; r++) for (let j = 0; j <= r; j++) pegs.push(`<circle cx="${cx + (j - r / 2) * dx}" cy="${top + r * dy}" r="6"/>`);
    const slots = pay.map((p, s) => { const x = cx + (s - rows / 2) * dx; return `<rect class="sl ${p ? "pay" : ""}" ${id ? `id="${id}s${s}"` : ""} x="${x - dx / 2 + 3}" y="${top + rows * dy - 4}" width="${dx - 6}" height="58" rx="8"/><text x="${x}" y="${top + rows * dy + 32}">${p}</text>`; }).join("");
    return `<svg class="plinko" ${id ? `id="${id}"` : ""} viewBox="${200 - W / 2} 0 ${W} ${H}"><g class="pegs">${pegs.join("")}</g>${slots}${id ? `<g class="ball" id="${id}b" style="transform:translate(${cx}px,6px)"><circle r="13"/><circle r="8" class="in"/></g>` : ""}</svg>`;
  }
  /* small drawings for the lots that play on the wheel */
  const ICON = {
    bag: '<path d="M60 70q-6-30 40-30t40 30" fill="none" stroke="#6B4423" stroke-width="8"/><path d="M40 80h120l-14 96H54z" fill="#B98A4A"/><circle cx="80" cy="130" r="13" fill="#B3202B"/><circle cx="112" cy="122" r="13" fill="#3B5F8F"/><circle cx="98" cy="152" r="13" fill="#B3202B"/>',
    pick: '<rect x="30" y="60" width="140" height="80" rx="10" fill="#D9AA52"/><circle cx="30" cy="100" r="14" fill="#F7F0DF"/><circle cx="170" cy="100" r="14" fill="#F7F0DF"/><path d="M60 72v56" stroke="#A57A2C" stroke-width="3" stroke-dasharray="6 6"/><text x="115" y="112" font-size="34" font-weight="800" text-anchor="middle" fill="#1C2320">No. 7</text>',
    doors: '<rect x="20" y="40" width="46" height="120" rx="6" fill="#7A2A30"/><rect x="77" y="40" width="46" height="120" rx="6" fill="#2F5E4A"/><rect x="134" y="40" width="46" height="120" rx="6" fill="#3B5F8F"/><g fill="#D9AA52"><circle cx="56" cy="104" r="5"/><circle cx="113" cy="104" r="5"/><circle cx="170" cy="104" r="5"/></g><g font-size="26" font-weight="800" text-anchor="middle" fill="#F7F0DF"><text x="43" y="80">1</text><text x="100" y="80">2</text><text x="157" y="80">3</text></g>',
    darts: '<circle cx="100" cy="100" r="78" fill="#1C2320"/><circle cx="100" cy="100" r="58" fill="#F7F0DF"/><circle cx="100" cy="100" r="38" fill="#2F7A5E"/><circle cx="100" cy="100" r="18" fill="#B3202B"/><path d="M100 100l58-58" stroke="#6B4423" stroke-width="6"/><path d="M150 36l20-4-4 20z" fill="#D9AA52"/>',
    throw: '<circle cx="100" cy="100" r="62" fill="none" stroke="#D9AA52" stroke-width="16"/><circle cx="100" cy="100" r="10" fill="#6B4423"/><path d="M100 110v60" stroke="#6B4423" stroke-width="8"/>',
    kick: '<rect x="30" y="50" width="140" height="90" fill="none" stroke="#1C2320" stroke-width="8"/><path d="M30 80h140M30 110h140M65 50v90M100 50v90M135 50v90" stroke="#1C2320" stroke-width="1.5" opacity=".35"/><circle cx="100" cy="160" r="22" fill="#fff" stroke="#1C2320" stroke-width="4"/><path d="M92 152l8 6 8-6-3 10h-10z" fill="#1C2320"/>',
    race: '<path d="M40 40v130" stroke="#6B4423" stroke-width="8"/><path d="M44 44h100l-20 30 20 30H44z" fill="#B3202B"/><g fill="#F7F0DF"><rect x="60" y="54" width="16" height="16"/><rect x="92" y="54" width="16" height="16"/><rect x="76" y="70" width="16" height="16"/><rect x="60" y="86" width="16" height="12"/><rect x="92" y="86" width="16" height="12"/></g>',
    launch: '<path d="M100 20c30 26 36 70 22 116H78C64 90 70 46 100 20z" fill="#F7F0DF" stroke="#1C2320" stroke-width="6"/><circle cx="100" cy="74" r="14" fill="#3B5F8F"/><path d="M78 120l-26 30h30zM122 120l26 30h-30z" fill="#B3202B"/><path d="M86 140l14 40 14-40z" fill="#D9AA52"/>',
    forecast: '<circle cx="130" cy="70" r="30" fill="#D9AA52"/><path d="M50 140a30 30 0 0 1 8-58 40 40 0 0 1 76 10 26 26 0 0 1 6 48z" fill="#A9BDB3"/><path d="M70 160l-8 20M100 160l-8 20M130 160l-8 20" stroke="#3B5F8F" stroke-width="6" stroke-linecap="round"/>',
    scratch: '<rect x="30" y="40" width="140" height="120" rx="12" fill="#D9AA52"/><g fill="#A57A2C"><rect x="46" y="56" width="30" height="26" rx="4"/><rect x="85" y="56" width="30" height="26" rx="4"/><rect x="124" y="56" width="30" height="26" rx="4"/><rect x="46" y="90" width="30" height="26" rx="4"/><rect x="124" y="90" width="30" height="26" rx="4"/><rect x="46" y="124" width="30" height="26" rx="4"/><rect x="85" y="124" width="30" height="26" rx="4"/><rect x="124" y="124" width="30" height="26" rx="4"/></g><rect x="85" y="90" width="30" height="26" rx="4" fill="#F7F0DF"/><text x="100" y="110" font-size="18" font-weight="800" text-anchor="middle" fill="#1E8A57">90</text>',
  };
  function art(L, big) {
    if (L.mystery && big !== "open") return `<div class="sealenv"><div class="envl"><i></i></div></div>`;
    const v = L.vis;
    if (v.kind === "dice") return `<div class="art">${Array.from({length: v.n}, () => die("", 64)).join("")}</div>`;
    if (v.kind === "coins") return `<div class="art">${Array.from({length: Math.min(v.n, 4)}, () => coin("")).join("")}</div>`;
    if (v.kind === "cards") return `<div class="art">${v.up ? pcard(v.up.r, v.up.s, "sm") : ""}${Array.from({length: v.up ? 1 : v.n}, () => pcard("", "", "sm fd")).join("")}</div>`;
    if (v.kind === "plinko") return `<div class="art">${plinko(L)}</div>`;
    if (L.topic === "wheels") return `<div class="art">${wheel(L)}</div>`;
    const ic = ICON[L.plays] || ICON.pick;
    return `<div class="art"><svg class="icon" viewBox="0 0 200 200" aria-hidden="true">${ic}</svg></div>`;
  }
  const paddle = (i, cls = "") => `<div class="paddle ${cls}" style="--tc:${tc(i)}"><b>${i + 1}</b><i></i></div>`;
  /* the teams: a row of plaques along the foot of the screen; a team's paddle rises out of its plaque when it bids */
  function plaques(hot = -1) {
    return `<div class="teams" style="grid-template-columns:repeat(${teams().length},minmax(0,1fr))">${teams().map((t, i) => `<div class="tm ${i === hot ? "hot" : ""}" id="ah-tm${i}" style="--tc:${tc(i)}"><div class="pdl">${paddle(i)}</div><div class="bk ${i === hot ? "hot" : ""}" id="ah-bk${i}"><span>${esc(t.name)}</span><b class="${S.banks[i] < 0 ? "neg" : ""}">${M(S.banks[i])}</b></div></div>`).join("")}</div>`;
  }
  const dots = k => `<div class="lotdots">${S.lots.map((_, j) => `<i class="${j < k ? "d" : j === k ? "c" : ""}"></i>`).join("")}<span>Lot ${k + 1} of ${S.lots.length}</span></div>`;
  const keycap = k => `<span class="ah-key">${k}</span>`;
  const act = (id, label, key = "Space", dis = false) => `<button type="button" class="ah-btn" id="${id}" ${dis ? "disabled" : ""}>${label}${key ? keycap(key) : ""}</button>`;
  const topbar = (k, right = "") => `<div class="hbar"><div class="hbrand">${GAVEL()}<span>AUCTION HOUSE</span></div>${k == null ? "" : dots(k)}${right}</div>`;
  const lotCard = (L, k) => `<div class="lotc sm ${L.mystery ? "sealed" : ""}"><div class="lno">LOT ${k + 1}</div><h3>${esc(lotName(L))}</h3><p>${L.mystery ? "The rules are sealed in an envelope. It is opened once the lot sells." : texIn(L.t)}</p></div>`;

  /* ================= views ================= */
  const seg = (name, opts, cur) => `<div class="ah-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  function vSetup() {
    const C = S.cfg, ok = G.teamMode() && teams().length >= 2;
    const body = ok ? `
        <div class="ah-row"><span>Sale</span>${seg("sale", SALES, C.sale)}</div>
        <div class="ah-row"><span>Lots</span>${seg("n", [[3, "3"], [5, "5"], [8, "8"]], C.n)}</div>
        <div class="ah-row"><span>Maths</span>${seg("level", LEVELS, C.level)}</div>
        <div class="ah-foot"><span><b>${teams().length} teams</b> · ${START} coins each</span><button type="button" class="ah-btn" id="ahStart">Open the sale${keycap("Space")}</button></div>`
      : `<div class="ah-gate"><b>Auction House is played in teams</b><span>${G.onlineOn ? "Switch Pip to <b>Teams</b>" : "Press <b>Show teams</b> in Pip’s bottom bar"}, then come back here.</span><button type="button" class="ah-btn quiet" id="ahToPip">Back to Pip</button></div>`;
    return `<div class="h setup2"><div class="ah-shead">${LOGO}<button type="button" class="ah-link" id="ahRules">How to play</button></div><div class="ah-card">${body}</div></div>`;
  }
  function vOpen() {
    const pages = S.lots.map((L, k) => `<div class="cpg" style="--k:${k}"><span>Lot ${k + 1}</span>${art(L)}<b>${esc(lotName(L))}</b></div>`).join("");
    return `<div class="h intro"><div class="cat"><div class="book"><div class="bl"><span>Tonight’s</span><b>Catalogue</b><i>${S.lots.length} lots</i></div><div class="br">${pages}</div><div class="cover">${GAVEL()}<b>Auction House</b></div></div></div>
      <div class="strikes"><b>GOING</b><b>GOING</b><b>GONE</b></div><div class="logo">${LOGO}</div></div>`;
  }
  function runOpen() {
    const h = $(".h.intro"); if (!h) return;
    const set = c => h.classList.add(c);
    later(80, () => set("s1"));
    S.lots.forEach((_, k) => later(900 + k * 520, () => { $$(".cpg").forEach((p, j) => p.classList.toggle("on", j === k)); SFX.tick(); }));
    const t = 900 + S.lots.length * 520 + 300;
    later(t, () => set("s2"));
    [0, 1, 2].forEach(k => later(t + 300 + k * 520, () => { set("k" + k); SFX.gavel(); }));
    later(t + 300 + 3 * 520 + 200, () => { set("s3"); SFX.fan(); });
    later(t + 300 + 3 * 520 + 3400, () => { if (S.phase === "open") go("lot"); });
  }
  function vLot() {
    const k = S.k, L = S.lots[k], F = FMT[L.fmt];
    const opens = L.fmt === "falling" ? `Starts at ${L.start}` : L.fmt === "sealed" ? "One secret bid per team" : `Opens at ${L.start}`;
    return `<div class="h lot">${topbar(k, act("ahGo", "Start bidding"))}<div class="spread"><div class="pgl"><div class="ah-big">${art(L, "lot")}</div><span class="cap">${L.mystery ? "Contents sealed until sold" : `${esc(L.topicName)} · ${esc(L.levelName)}`}</span></div>
      <div class="pgr"><span class="lno">Lot ${k + 1}</span><h3>${esc(lotName(L))}</h3><p class="desc">${L.mystery ? "The rules are sealed in an envelope. It is opened once the lot sells." : texIn(L.t)}</p>
        <dl><div><dt>Sale</dt><dd>${F[0]}<small>${F[1]}</small></dd></div><div><dt>Bidding</dt><dd>${opens}<small>Fair price revealed after the sale</small></dd></div></dl></div></div>${plaques()}</div>`;
  }

  /* ---------- bidding ---------- */
  function vBid() {
    const k = S.k, L = S.lots[k], n = teams().length;
    let centre;
    if (L.fmt === "sealed") centre = `<div class="bc seal"><div class="call" id="ah-call">Sealed bids</div>
        <div class="envs" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${teams().map((t, i) => `<div class="env" id="ah-env${i}" style="--tc:${tc(i)}"><div class="ef"><span>${esc(t.name)}</span><input id="ah-sb${i}" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${esc(t.name)} bid" placeholder="Bid"></div><div class="eb"><span>${esc(t.name)}</span><b id="ah-eb${i}">–</b></div></div>`).join("")}</div>
        <p class="ah-msg" id="ah-msg"></p><div class="ah-acts">${act("ahReveal", "Open the envelopes", "Enter", true)}<button type="button" class="ah-btn quiet" id="ahNoSale">No sale</button></div><div class="gavelbox" id="ah-gavel">${GAVEL()}</div></div>`;
    else if (L.fmt === "falling") centre = `<div class="bc falling"><div class="call" id="ah-call">Price falling</div><div class="price" id="ah-price">${L.start}</div><div class="lead" id="ah-lead">&nbsp;</div><div class="ah-clock"><i id="ah-clk"></i></div>
        <div class="ah-tbtns">${teams().map((t, i) => `<button type="button" class="ah-tb" data-buy="${i}" style="--tc:${tc(i)}">${esc(t.name)}${keycap(i + 1)}</button>`).join("")}</div>
        <div class="ah-acts"><button type="button" class="ah-btn quiet" id="ahPause">Pause${keycap("Space")}</button></div><div class="gavelbox" id="ah-gavel">${GAVEL()}</div></div>`;
    else centre = `<div class="bc open"><div class="call" id="ah-call">Bidding opens at</div><div class="price" id="ah-price">${L.start}</div><div class="lead" id="ah-lead">&nbsp;</div><div class="ah-clock"><i id="ah-clk" style="width:100%"></i></div>
        <div class="ah-entry"><button type="button" class="ah-step" id="ahDn" aria-label="Lower">−</button><input id="ah-in" inputmode="numeric" autocomplete="off" maxlength="4" value="${L.start}" aria-label="Bid"><button type="button" class="ah-step" id="ahUp" aria-label="Higher">+</button></div>
        <div class="ah-tbtns">${teams().map((t, i) => `<button type="button" class="ah-tb" data-bid="${i}" style="--tc:${tc(i)}">${esc(t.name)}</button>`).join("")}</div>
        <p class="ah-msg" id="ah-msg"></p><div class="ah-acts">${act("ahSold", "Sold", "Enter", true)}<button type="button" class="ah-btn quiet" id="ahNoSale">No sale</button></div><div class="gavelbox" id="ah-gavel">${GAVEL()}</div></div>`;
    return `<div class="h bid">${topbar(k)}<div class="bgrid"><div class="bl">${lotCard(L, k)}<div class="fmtb sm"><b>${FMT[L.fmt][0]}</b></div><div class="hist" id="ah-hist"></div></div>${centre}</div>${plaques()}</div>`;
  }
  const msg = t => { const m = $("#ah-msg"); if (m) { m.textContent = t || ""; m.classList.toggle("on", !!t); } };
  function raise(i) {
    const pd = $("#ah-tm" + i); if (!pd) return;
    pd.classList.remove("up"); void pd.offsetWidth; pd.classList.add("up");
    $$(".tm").forEach((p, j) => p.classList.toggle("lead", j === i)); $$(".bk").forEach((p, j) => p.classList.toggle("lead", j === i));
  }
  function logBid(i, v, note = "") { const h = $("#ah-hist"); if (!h) return; h.insertAdjacentHTML("afterbegin", `<div class="hr" style="--tc:${tc(i)}"><span>${esc(tn(i))}${note}</span><b>${v ? M(v) : "Pass"}</b></div>`); [...h.children].slice(5).forEach(x => x.remove()); }
  /* Sold: the gavel comes down, the buyer pays at once, and the lot is played. */
  function soldTo(i, price) {
    const A = S.A; if (!A || A.phase === "sold") return;
    A.phase = "sold"; S.res[S.k] = {win: i, price};
    const c = $("#ah-call"); if (c) { c.textContent = i == null ? "Unsold" : "SOLD!"; c.className = "call sold"; }
    const h = $(".h.bid"); if (h) h.classList.add("slam"); const gv = $("#ah-gavel"); if (gv) gv.classList.add("hit"); SFX.gavel();
    $$(".ah-acts button, .ah-tb, .ah-step, .bc input").forEach(b => { b.disabled = true; });
    if (i != null) {
      raise(i); $$(".tm").forEach((p, j) => p.classList.toggle("lead", j === i));
      const lead = $("#ah-lead"); if (lead) lead.innerHTML = `<span style="color:${tc(i)}">${esc(tn(i))}</span>`;
      S.banks[i] -= price; later(500, () => { const b = $(`#ah-bk${i} b`); if (b) { b.textContent = M(S.banks[i]); b.classList.add("pop"); } });
    }
    later(2200, () => { if (S.phase === "bid") go("play"); });
  }
  function openAuction() {
    const L = S.lots[S.k], A = S.A = {kind: "open", phase: "open", price: null, lead: null, last: Date.now()};
    const inp = $("#ah-in"), canSell = () => { const b = $("#ahSold"); if (b) b.disabled = A.lead == null || A.phase === "sold"; };
    const minNext = () => A.price == null ? L.start : A.price + 1;
    const nudge = d => { const v = parseInt(inp.value, 10); inp.value = Math.max(minNext(), (isNaN(v) ? minNext() : v) + d); };
    const resetCall = () => { A.phase = "open"; const c = $("#ah-call"); c.textContent = "Top bid"; c.className = "call"; };
    const bid = i => {
      if (A.phase === "sold" || A.phase === "closing") return;
      const v = parseInt(inp.value, 10);
      if (isNaN(v)) return msg("Type the bid first.");
      if (A.price != null && v <= A.price) return msg(`The bid has to beat ${A.price}.`);
      if (A.price == null && v < L.start) return msg(`Bidding opens at ${L.start}.`);
      if (v > S.banks[i]) return msg(`${tn(i)} only have ${M(S.banks[i])}.`);
      msg(""); A.price = v; A.lead = i; A.last = Date.now(); resetCall();
      logBid(i, v); raise(i); SFX.bid();
      const p = $("#ah-price"); p.textContent = v; p.classList.remove("pop"); void p.offsetWidth; p.classList.add("pop");
      $("#ah-lead").innerHTML = `<span style="color:${tc(i)}">${esc(tn(i))}</span>`;
      inp.value = v + L.step; canSell(); inp.focus(); inp.select();
    };
    /* Sold runs Going once, Going twice, Sold. Another bid in between stops it. */
    const sell = () => {
      if (A.lead == null || A.phase !== "open") return;
      A.phase = "closing"; const c = $("#ah-call"), mine = A.last;
      const step = (t, txt) => later(t, () => { if (A.phase !== "closing" || A.last !== mine) return; c.textContent = txt; c.className = "call warn"; SFX.once(); });
      step(0, "Going once…"); step(900, "Going twice…");
      later(1800, () => { if (A.phase === "closing" && A.last === mine) soldTo(A.lead, A.price); });
    };
    $$(".ah-tb[data-bid]").forEach(b => b.onclick = () => { if (A.phase === "closing") A.phase = "open"; bid(+b.dataset.bid); });
    $("#ahUp").onclick = () => nudge(L.step); $("#ahDn").onclick = () => nudge(-L.step);
    $("#ahSold").onclick = sell;
    $("#ahNoSale").onclick = () => soldTo(null, 0);
    inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); sell(); } if (e.key === "ArrowUp") { e.preventDefault(); nudge(L.step); } if (e.key === "ArrowDown") { e.preventDefault(); nudge(-L.step); } };
    A.sell = sell;
    later(50, () => { inp.focus(); inp.select(); });
  }
  function sealedBids() {
    S.A = {kind: "sealed", phase: "open"};
    const n = teams().length, ins = teams().map((_, i) => $("#ah-sb" + i));
    const vals = () => ins.map(x => x.value.trim() === "" ? null : parseInt(x.value, 10));
    const check = () => {
      const v = vals(); let bad = "";
      v.forEach((x, i) => { const e = $("#ah-env" + i); e.classList.toggle("locked", x != null && !isNaN(x)); if (x != null && (isNaN(x) || x < 0)) bad = `${tn(i)}’s bid isn’t a number.`; else if (x > S.banks[i]) bad = `${tn(i)} only have ${M(S.banks[i])}.`; });
      msg(bad); $("#ahReveal").disabled = !!bad || !v.some(x => x != null && x > 0); return !bad;
    };
    ins.forEach((x, i) => { x.oninput = check; x.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); if (i < n - 1) ins[i + 1].focus(); else if (!$("#ahReveal").disabled) reveal(); } }; });
    const reveal = () => {
      if (!check() || S.A.phase !== "open") return;
      S.A.phase = "reveal"; const v = vals().map(x => x == null || isNaN(x) ? 0 : x);
      ins.forEach(x => { x.disabled = true; }); $("#ahReveal").disabled = true; $("#ahNoSale").disabled = true;
      const c = $("#ah-call"); c.textContent = "Opening the envelopes"; c.className = "call warn";
      const o = teams().map((_, i) => i).sort((x, y) => v[x] - v[y]);
      o.forEach((i, j) => later(500 + j * 650, () => { $("#ah-eb" + i).textContent = v[i] ? M(v[i]) : "Pass"; $("#ah-env" + i).classList.add("open"); logBid(i, v[i]); SFX.bid(); }));
      later(500 + o.length * 650 + 500, () => {
        const top = Math.max(...v), tied = o.filter(i => v[i] === top), w = tied[Math.floor(Math.random() * tied.length)];
        if (tied.length > 1) { c.textContent = "A tie! Settled by a coin toss"; }
        later(tied.length > 1 ? 1400 : 0, () => { $("#ah-env" + w).classList.add("win"); soldTo(w, top); });
      });
    };
    $("#ahReveal").onclick = reveal; $("#ahNoSale").onclick = () => soldTo(null, 0);
    S.A.reveal = reveal;
    later(50, () => ins[0] && ins[0].focus());
  }
  function fallingPrice() {
    const L = S.lots[S.k], A = S.A = {kind: "falling", phase: "open", price: L.start, paused: false};
    const paint = () => {
      $("#ah-price").textContent = A.price; $("#ah-clk").style.width = (100 * A.price / L.start).toFixed(1) + "%";
      $$(".ah-tb[data-buy]").forEach(b => { b.disabled = A.phase === "sold" || S.banks[+b.dataset.buy] < A.price; });
    };
    const buy = i => { if (A.phase === "sold" || S.banks[i] < A.price) return; logBid(i, A.price, " buys"); soldTo(i, A.price); };
    const tick = () => {
      if (S.A !== A || A.phase === "sold") return;
      if (!A.paused) {
        A.price = Math.max(0, A.price - L.fstep); SFX.tick(); paint();
        const p = $("#ah-price"); p.classList.remove("pop"); void p.offsetWidth; p.classList.add("pop");
        if (A.price <= 0) { const c = $("#ah-call"); c.textContent = "No buyer"; return later(1200, () => soldTo(null, 0)); }
      }
      later(1200, tick);
    };
    A.pause = () => { if (A.phase === "sold") return; A.paused = !A.paused; const b = $("#ahPause"); b.firstChild.textContent = A.paused ? "Resume" : "Pause"; const c = $("#ah-call"); c.textContent = A.paused ? "Paused" : "Price falling"; };
    A.buy = buy;
    $$(".ah-tb[data-buy]").forEach(b => b.onclick = () => buy(+b.dataset.buy));
    $("#ahPause").onclick = A.pause;
    paint(); later(1600, tick);
  }

  /* ---------- playing the lot ---------- */
  function vPlay() {
    const k = S.k, L = S.lots[k], r = S.res[k] || {win: null, price: 0}, w = r.win, v = L.vis;
    let stage;
    if (v.kind === "dice") stage = `<div class="dice n${v.n}">${Array.from({length: v.n}, (_, j) => die("ah-d" + j, v.n > 2 ? 110 : 120)).join("")}</div>`;
    else if (v.kind === "coins") stage = `<div class="coins n${v.n}" id="ah-coins"></div>`;
    else if (v.kind === "cards") stage = `<div class="ah-cards">${v.up ? `${pcard(v.up.r, v.up.s)}<div class="callb" id="ah-callb">${w == null ? `${v.best[0].toUpperCase() + v.best.slice(1)}?` : `<span>${esc(tn(w))} call</span><div class="ah-hl"><button type="button" class="ah-btn" id="ahHi">Higher</button><button type="button" class="ah-btn" id="ahLo">Lower</button></div>`}</div>${pcard("", "", "fd", "ah-c0")}` : Array.from({length: v.n}, (_, j) => pcard("", "", "fd", "ah-c" + j)).join("")}</div>`;
    else if (v.kind === "plinko") stage = plinko(L, "ah-pk");
    else stage = wheel(L, "ah-wh");
    return `<div class="h play k-${v.kind}">${topbar(k)}<div class="pl"><p class="pt">${L.mystery ? `<span class="ah-reveal">The envelope opens: </span>` : ""}${texIn(L.t)}</p><div class="pstage">${stage}</div>
      <div class="ah-res" id="ah-res"><span id="ah-det"></span><b id="ah-pay">0</b><em>${w == null ? "Nobody bought it" : `to ${esc(tn(w))}`}</em></div></div>${plaques(w == null ? -1 : w)}
      <div class="ah-next" id="ah-nextw">${act("ahGo", "See the bill of sale")}</div></div>`;
  }
  function runPlay() {
    const k = S.k, L = S.lots[k], r = S.res[k], v = L.vis, host = $(".h.play");
    later(60, () => host.classList.add("go"));
    const start = call => {
      const o = L.play(call); r.x = o.x; r.detail = o.detail; S.A = {kind: "play"};
      let land = 2400; later(300, SFX.roll);
      if (v.kind === "dice") o.show.dice.forEach((d, j) => later(300, () => { const [x, y] = DROT[d], c = $(`#ah-d${j} .cube`); if (c) c.style.transform = `rotateX(${x + 1080 + j * 360}deg) rotateY(${y + 720 + j * 360}deg)`; }));
      if (v.kind === "coins") {
        const box = $("#ah-coins"); box.innerHTML = o.show.coins.map((_, j) => coin("ah-k" + j)).join("");
        land = 2200 + o.show.coins.length * 250;
        o.show.coins.forEach((f, j) => later(300 + j * 250, () => { const c = $("#ah-k" + j); c.querySelector(".cs").style.transform = `translateY(0) rotateY(${1800 + (f === "T" ? 180 : 0)}deg)`; c.classList.add("flip"); }));
      }
      if (v.kind === "cards") {
        land = 2200 + (o.show.cards.length - 1) * 700;
        o.show.cards.forEach((c, j) => {
          const el = $("#ah-c" + j); el.querySelector(".front").innerHTML = `<b>${c.r}</b><i>${c.s}</i>`; el.querySelector(".front").classList.toggle("red", /[♥♦]/.test(c.s));
          later(1200 + j * 700, () => { el.classList.add("flipped"); SFX.stamp(); });
        });
      }
      if (v.kind === "plinko") {
        const dx = 46, dy = 40, cx = 200, t0 = 34, rows = v.rows, ball = $("#ah-pkb"); let pos = 0; const pts = [[cx, 6]];
        o.show.path.forEach((d, rr) => { pts.push([cx + (pos - rr / 2) * dx, t0 + rr * dy - 17]); pos += d; });
        pts.push([cx + (pos - rows / 2) * dx, t0 + rows * dy + 22]);
        land = 400 + pts.length * 330 + 300;
        pts.forEach(([x, y], n) => later(400 + n * 330, () => { ball.style.transform = `translate(${x}px,${y}px)`; if (n && n < pts.length - 1) SFX.tick(); }));
        later(land - 200, () => { const s = $("#ah-pks" + pos); if (s) s.classList.add("hit"); });
      }
      if (v.kind === "wheel") {
        land = 4600; const [a0, a1] = L._seg[o.i], at = a0 + (a1 - a0) * (.2 + .6 * Math.random());
        later(300, () => { $("#ah-wh .wg").style.transform = `rotate(${360 * 6 - at}deg)`; });
      }
      later(land, () => result(o));
    };
    if (v.kind === "cards" && v.call && r.win != null) {
      const pick = c => { $("#ah-callb").innerHTML = `${c[0].toUpperCase() + c.slice(1)}!`; $("#ah-callb").classList.add("on"); later(600, () => start(c)); };
      S.A = {kind: "call", pick};
      $("#ahHi").onclick = () => pick("higher"); $("#ahLo").onclick = () => pick("lower");
    } else { if (v.kind === "cards" && v.call) later(500, () => $("#ah-callb").classList.add("on")); later(700, () => start(v.best)); }
  }
  function result(o) {
    const k = S.k, r = S.res[k], w = r.win, x = o.x;
    $("#ah-det").textContent = o.detail; $("#ah-res").classList.add("on");
    const pay = $("#ah-pay"), t0 = performance.now(), dur = x ? 1100 : 1;
    const step = now => { const p = Math.min(1, (now - t0) / dur); pay.textContent = M(Math.round(x * p)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    pay.classList.toggle("neg", x < 0);
    if (w != null) { S.banks[w] += x; if (x > 0) { SFX.fan(); flyCoins(w); } else { SFX.stamp(); later(600, () => { const b = $(`#ah-bk${w} b`); if (b) { b.textContent = M(S.banks[w]); b.classList.toggle("neg", S.banks[w] < 0); b.classList.add("pop"); } }); } }
    else SFX.stamp();
    r.played = true;
    later(900, () => { const n = $("#ah-nextw"); if (n) n.classList.add("on"); });
  }
  function flyCoins(i) {
    const host = $(".ah-host"), hr = host.getBoundingClientRect(), sc = hr.width / 1280;
    const from = $("#ah-pay").getBoundingClientRect(), dest = $("#ah-bk" + i).getBoundingClientRect();
    const fx = (from.left + from.width / 2 - hr.left) / sc, fy = (from.top + from.height / 2 - hr.top) / sc, tx = (dest.left + dest.width / 2 - hr.left) / sc, ty = (dest.top + dest.height / 2 - hr.top) / sc;
    for (let n = 0; n < 14; n++) later(n * 70, () => {
      const c = document.createElement("i"); c.className = "fly"; c.style.left = fx + "px"; c.style.top = fy + "px"; host.appendChild(c);
      const mx = (fx + tx) / 2 + (Math.random() - .5) * 300, my = Math.min(fy, ty) - 120 - Math.random() * 100;
      const a = c.animate([{transform: "translate(-50%,-50%)"}, {transform: `translate(calc(${mx - fx}px - 50%),calc(${my - fy}px - 50%))`, offset: .45}, {transform: `translate(calc(${tx - fx}px - 50%),calc(${ty - fy}px - 50%)) scale(.6)`}], {duration: 900, easing: "ease-in"});
      a.onfinish = () => { c.remove(); SFX.coin(); };
    });
    later(14 * 70 + 900, () => { const bk = $("#ah-bk" + i); if (!bk) return; bk.querySelector("b").textContent = M(S.banks[i]); bk.classList.add("pop"); });
  }

  /* ---------- the bill of sale ---------- */
  function vVerdict() {
    const k = S.k, L = S.lots[k], r = S.res[k], w = r.win, last = k === S.lots.length - 1;
    const sold = w != null, net = sold ? r.x - r.price : 0, ev = L.ev;
    const good = sold && r.price < ev - 1e-9, fair = sold && Math.abs(r.price - ev) < .5;
    const st = !sold ? "UNSOLD" : fair ? "FAIR PRICE" : good ? "BARGAIN" : "OVERPAID", cls = !sold ? "none" : good || fair ? "good" : "bad";
    const line = !sold ? "Nobody bought it. Here’s what it was worth." : fair ? (net >= 0 ? "A fair price, and it paid off." : "A fair price, but it didn’t pay this time.")
      : good ? (net >= 0 ? "Good price, and it paid off." : "Good price, unlucky result. Keep bidding like that.") : (net >= 0 ? "Paid too much, but got lucky." : "Paid too much, and it showed.");
    const mx = Math.max(sold ? r.price : 0, ev, 1) * 1.15;
    return `<div class="h ah-verdict">${topbar(k, act("ahGo", last ? "Final banks" : "Next lot"))}<div class="vgrid"><div class="bill"><div class="bh"><span>Bill of sale</span><b>Lot ${k + 1} · ${esc(L.name)}</b></div>
        <div class="rows"><div><span>Buyer</span><b style="color:${sold ? tc(w) : "inherit"}">${sold ? esc(tn(w)) : "None"}</b></div><div><span>Hammer price</span><b>${sold ? M(r.price) : "–"}</b></div><div><span>Expected value</span><b>${L.evText}</b></div><div><span>Result</span><b>${esc(r.detail || "")}</b></div><div><span>Paid out</span><b>${M(r.x)}</b></div></div>
        <div class="tot"><span>${sold ? "Profit on this lot" : "Would have paid"}</span><b class="${(sold ? net : r.x) >= 0 ? "up" : "down"}">${sold ? signed(net) : M(r.x)}</b></div><div class="stamp ${cls}" id="ah-stamp">${st}</div></div>
      <div class="vr"><p class="vline">${line}</p>
        <div class="ex"><span>What was it really worth?</span><div class="dist">${tex(L.table)}</div><div class="eq">${tex("E(X)=\\sum x\\,P(X=x)")}</div><div class="eq wk">${tex("\\phantom{E(X)}=" + L.work)}</div></div>
        <div class="cmp">${sold ? `<div class="cr" style="--tc:${tc(w)}"><span>${esc(tn(w))} paid</span><i><u style="--w:${(100 * r.price / mx).toFixed(1)}%"></u></i><b>${M(r.price)}</b></div>` : ""}
        <div class="cr fair"><span>${tex("E(X)")}</span><i><u style="--w:${(100 * Math.max(0, ev) / mx).toFixed(1)}%"></u></i><b>${L.evText}</b></div></div></div></div></div>`;
  }
  /* long payout tables and workings shrink to fit their panel */
  function fitMaths() {
    $$(".ex .dist, .ex .eq").forEach(el => { el.style.fontSize = ""; let fs = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth + 1 && fs > 15) { fs -= 1; el.style.fontSize = fs + "px"; } });
    $$(".pgr h3, .lotc h3, .bh b").forEach(h => { h.style.fontSize = ""; h.style.whiteSpace = "nowrap"; let fs = parseFloat(getComputedStyle(h).fontSize); const min = fs * .5; while (h.scrollWidth > h.clientWidth + 1 && fs > min) { fs -= 2; h.style.fontSize = fs + "px"; } });
    $$(".pgr").forEach(pg => { const d = pg.querySelector(".desc"); if (!d) return; d.style.fontSize = ""; let fs = parseFloat(getComputedStyle(d).fontSize); while (pg.scrollHeight > pg.clientHeight + 1 && fs > 18) { fs -= 1; d.style.fontSize = fs + "px"; } });
    $$(".lotc.sm p, .pl .pt").forEach(p => { p.style.fontSize = ""; const box = p.closest(".lotc") || p; let fs = parseFloat(getComputedStyle(p).fontSize); while (box.scrollHeight > box.clientHeight + 1 && fs > 14) { fs -= 1; p.style.fontSize = fs + "px"; } });
  }

  /* ---------- the end: the banks race into their final order, then Pip's podium ---------- */
  function vFinal() {
    const b0 = S.start, b1 = S.banks, mx = Math.max(...b1, ...b0, 1) * 1.08;
    const o0 = teams().map((_, i) => i).sort((x, y) => b0[y] - b0[x] || x - y);
    return `<div class="h standings">${topbar(null, act("ahGo", "The podium"))}<h2>Final banks</h2><div class="race" style="--n:${teams().length}">${teams().map((t, i) => `<div class="rr" id="ah-rr${i}" style="--tc:${tc(i)};--y:${o0.indexOf(i)}"><em>${o0.indexOf(i) + 1}</em><span>${esc(t.name)}</span><i><u style="width:${(100 * Math.max(0, b0[i]) / mx).toFixed(1)}%"></u></i><b>${M(b0[i])}</b><s></s></div>`).join("")}</div></div>`;
  }
  function runFinal() {
    const b0 = S.start, b1 = S.banks, mx = Math.max(...b1, ...b0, 1) * 1.08;
    const o0 = teams().map((_, i) => i).sort((x, y) => b0[y] - b0[x] || x - y), o1 = teams().map((_, i) => i).sort((x, y) => b1[y] - b1[x] || x - y);
    later(700, () => teams().forEach((t, i) => {
      const r = $("#ah-rr" + i); if (!r) return;
      const d = b1[i] - b0[i], mv = o0.indexOf(i) - o1.indexOf(i);
      r.style.setProperty("--y", o1.indexOf(i)); r.querySelector("u").style.width = (100 * Math.max(0, b1[i]) / mx).toFixed(1) + "%"; r.querySelector("em").textContent = o1.indexOf(i) + 1;
      const v = r.querySelector("b"), t0 = performance.now(); const st = now => { const p = Math.min(1, (now - t0) / 1200); v.textContent = M(Math.round(b0[i] + d * p)); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st);
      if (d) { const s = r.querySelector("s"); s.textContent = signed(d); s.className = d > 0 ? "up" : "down"; }
      if (mv) r.classList.add(mv > 0 ? "rise" : "fall");
      if (i === 0) SFX.coin();
    }));
  }
  function showPodium() {
    if (!G.podium) return quit();
    S.podDone = true;
    G.podium({theme: "auction", title: "Auction House", heading: "The podium", unit: "coins", scores: S.banks.slice(), againLabel: "Play again", exitLabel: "Finish Auction House", onAgain: () => { S.phase = "setup"; newGame(); }, onExit: quit});
  }

  /* ---------- How to play ---------- */
  const RULES = () => `<div class="ah-rules" role="dialog" aria-modal="true" aria-label="How to play Auction House"><div class="ah-rbox"><h2>How to play</h2>
    <div class="steps">${[
      [`<b class="big100">${START}</b>`, `Every team starts with ${START} coins.`],
      [paddle(0), "Each lot is a game of chance. Teams bid for it: out loud, on whiteboards, or as the price falls."],
      [`<span class="gv">${GAVEL()}</span>`, "The highest bid buys it. The lot is played, and it pays the buyer."],
      [`<span class="st">BARGAIN</span>`, `A lot’s expected value ${tex("E(X)")} is its fair price. Pay less, and you win in the long run.`],
    ].map(([i, t], k) => `<div class="stp" style="--k:${k}"><div class="si">${i}</div><p>${t}</p></div>`).join("")}</div>
    <p class="foot">The richest team after the last lot wins.</p><button type="button" class="ah-btn" id="ahRulesX">Got it${keycap("Esc")}</button></div></div>`;

  /* ================= drawing and wiring ================= */
  function fit() {
    const box = document.querySelector(".ah-fit"), host = document.querySelector(".ah-host"); if (!box || !host) return;
    const s = Math.min(box.clientWidth / 1280, box.clientHeight / 720);
    host.style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  const exitBtn = () => `<button type="button" class="ah-x ${S.endArm ? "arm" : ""}" id="ahExit" aria-label="${S.phase === "setup" ? "Back" : "End the game"}">${S.endArm ? "End the game?" : '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'}</button>`;
  const VIEWS = {setup: vSetup, open: vOpen, lot: vLot, bid: vBid, play: vPlay, verdict: vVerdict, final: vFinal};
  function render(root) {
    if (!S.cfg) loadCfg();
    if (S.phase !== "setup" && (!G.teamMode() || teams().length !== S.banks.length)) { stopAll(); S.phase = "setup"; }
    document.body.classList.add("ah-on");
    G.setKey(onKey);
    let shell = root.querySelector(".ah");
    if (!shell) {
      root.innerHTML = `<section class="game fit ah-shell"><div class="ah"><div class="ah-fit"><div class="ah-host"><div class="set">${SET}</div><div class="ah-scene"></div><div class="ah-ov"></div></div></div><div class="ah-xw"></div></div></section>`;
      shell = root.querySelector(".ah"); S.drawn = "";
      if (!window.__ahFit) { window.__ahFit = 1; addEventListener("resize", fit); }
    }
    const key = `${S.phase}|${S.k}|${S.ver}|${teams().map(t => t.name).join(",")}|${S.cfg.sale}${S.cfg.n}${S.cfg.level}`;
    root.querySelector(".ah-xw").innerHTML = exitBtn(); root.querySelector("#ahExit").onclick = exitClick;
    root.querySelector(".ah-ov").innerHTML = S.rules ? RULES() : "";
    if (S.rules) root.querySelector("#ahRulesX").onclick = () => { S.rules = false; G.rerender(); };
    fit();
    if (key === S.drawn) return;
    S.drawn = key;
    const host = root.querySelector(".ah-host"); host.dataset.s = S.phase === "open" ? "intro" : S.phase === "final" ? "banks" : S.phase;
    root.querySelector(".ah-scene").innerHTML = VIEWS[S.phase]();
    wire(root); fitMaths();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (S.drawn === key) fitMaths(); });
    if (S.phase === "open") runOpen();
    if (S.phase === "lot") later(60, () => { const h = $(".h.lot"); if (h) h.classList.add("go"); SFX.once(); });
    if (S.phase === "bid") { const L = S.lots[S.k]; (L.fmt === "sealed" ? sealedBids : L.fmt === "falling" ? fallingPrice : openAuction)(); }
    if (S.phase === "play") runPlay();
    if (S.phase === "verdict") { later(60, () => { const h = $(".h.ah-verdict"); if (h) h.classList.add("go"); }); later(1100, SFX.stamp); }
    if (S.phase === "final") runFinal();
  }
  function exitClick() {
    if (S.phase === "setup") { location.hash = "#"; return; }
    if (!S.endArm) { S.endArm = 1; G.rerender(); later(3000, () => { if (S.endArm) { S.endArm = 0; G.rerender(); } }); return; }
    S.endArm = 0; quit();
  }
  function next() {
    const ph = S.phase;
    if (ph === "open") return go("lot");
    if (ph === "lot") return go("bid");
    if (ph === "play") { if (S.res[S.k] && S.res[S.k].played) go("verdict"); return; }
    if (ph === "verdict") { if (S.k < S.lots.length - 1) { S.k++; go("lot"); } else go("final"); return; }
    if (ph === "final") return showPodium();
  }
  function wire(root) {
    const on = (id, f) => { const el = root.querySelector("#" + id); if (el) el.onclick = f; };
    on("ahStart", newGame); on("ahGo", next);
    on("ahRules", () => { S.rules = true; G.rerender(); });
    on("ahToPip", () => { location.hash = "#"; });
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set; S.cfg[k] = k === "sale" ? b.dataset.v : +b.dataset.v; saveCfg(); G.rerender(); });
    const intro = root.querySelector(".h.intro"); if (intro) intro.onclick = () => go("lot");
  }
  function onKey(e) {
    const k = e.key, tag = (e.target && e.target.tagName) || "", typing = tag === "INPUT";
    const stop = f => { e.preventDefault(); f(); };
    if (S.rules) { if (k === "Escape" || k === "Enter" || k === " ") stop(() => { S.rules = false; G.rerender(); }); return; }
    if (k === "Escape" && S.endArm) return stop(() => { S.endArm = 0; G.rerender(); });
    const ph = S.phase, A = S.A;
    if (ph === "setup") { if ((k === " " || k === "Enter") && G.teamMode() && teams().length >= 2) stop(newGame); return; }
    if (ph === "bid" && A) {
      if (A.kind === "open" && k === "Enter") return stop(() => A.sell && A.sell());
      if (A.kind === "sealed" && k === "Enter" && !typing) return stop(() => { const b = $("#ahReveal"); if (b && !b.disabled) A.reveal(); });
      if (A.kind === "falling") {
        if (k === " ") return stop(A.pause);
        const n = parseInt(k, 10); if (n >= 1 && n <= teams().length) return stop(() => A.buy(n - 1));
      }
      return;
    }
    if (typing) return;
    if (k === " " || k === "Enter" || k === "ArrowRight") stop(next);
  }

  window.Auction = {
    init(api) { G = api; },
    render(root) { render(root); },
    leave,
    _S: S,
  };
})();
