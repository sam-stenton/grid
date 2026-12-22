/* Pip · Ten Lights (projector). A team names as many of the ten answers in a category as they can before the clock
   runs out. Each answer they get lights a bulb; in the race, each light moves their pin one space along a string of
   fairy lights. First pin to FINISH wins.
   Ten Lights has its own look (navy, gold, Monoton, rainbow bulbs), not Pip's. Signed-off design:
   knowledge/claude/ten-lights-design.md, mock-up https://claude.ai/artifact/DNVENXUqZGV4TC6F9M5Ngr.
   Registered in GAMES (index.html) as `tenlights`; index.html hands this file what it needs through TenLights.init(api).
   Categories: js/tenlights-cats.js. Phones: js/tenlights-phone.js.

   Board spaces alternate Easy (blue) and Hard (red); the space a team stands on decides the level of its next
   category. Special spaces act on that team's next turn:
     Surge      the lights count double.
     Power cut  the turn is played in the dark: no clock, no answers on screen, then the lights come on.
     Call it    the team sees the category, then has 15 seconds to call how many they'll get. The turn stops the moment they reach
                the call (they can't score past it) and they move that many. Fall short: no forward move, back by the shortfall.
   Ticking: the host (or the checking team) ticks answers on a phone. The phone sends a few ticks at a time to
   answers/<uid>/<askKey>; askKey changes after each batch, so the database's one-answer-per-key rule still holds.
   Ticks: "3+" (answer 4 on), "3-" (off), "c7" (call 7), "end" (end the turn). The projector can also tick: click a
   card, or press 1–9 and 0. */
(function () {
  "use strict";
  let G = null;
  const RAIN = ["#FF4D6D", "#FF7A45", "#FFA733", "#FFD23F", "#B5E655", "#4CD68A", "#34C6C9", "#4BA3FF", "#7C7CFF", "#C47CFF"];
  const TCOL = ["#8E92FF", "#FF9B6B", "#59D69A", "#FFC24B", "#FF8FB8", "#5BC8DB"];   // Pip's six team lights, brightened for navy
  const LV = {e: {n: "Easy", c: "#5BB8FF", d: "#1F4474"}, h: {n: "Hard", c: "#FF4D6D", d: "#6E2238"}};
  const CREAM = "#FFF3D6", INK = "#0C1030";
  const DEF = {mode: "race", size: "long", time: 60, markers: {}, markFor: {}, mix: "mixed", level: "family"};
  const LEVELS = [["family", "Family"], ["brainbox", "Brainbox"]];
  const DIFF = {1: "Easy", 2: "Medium", 3: "Hard"};
  const SHOW_MS = 4500;   // the category shows big this long before the lights come up (a little thinking time)
  const CALL_MS = 15000;  // time to make the call
  const PASS_MS = 3500;   // a little longer while the team can still pass
  const SPECIAL = {surge: "Surge", power: "Power cut", call: "Call it"};
  const T = {
    phase: "title", cfg: null, teams: [], ti: 0, turn: null, turnNo: 0, used: new Set(), gid: "", seq: 0, seen: {},
    listening: "", tick: null, timers: [], endArm: 0, rules: false, awarded: null, built: "", lastSetup: "", moving: false, winner: -1,
  };
  const esc = s => G.esc(String(s == null ? "" : s));
  const $ = s => document.querySelector(s);
  const later = (ms, fn) => { const t = setTimeout(fn, ms); T.timers.push(t); return t; };
  const sleep = ms => new Promise(r => later(ms, r));
  const sfx = (n, ...a) => { try { if (window.TLSound) { TLSound.setXmas(xmasDoor()); TLSound.play(n, ...a); } } catch (e) {} };
  const teams = () => G.teams();
  /* Online in Teams mode, only teams with someone joined take part (ignoring empty teams); otherwise every team does.
     T.teams keeps one slot per Pip team, null for a team sitting out, so indexes match the scoreboard. */
  const playIdx = () => T.teams.map((t, i) => t ? i : -1).filter(i => i >= 0);
  const nPlay = () => Math.max(1, playIdx().length);
  function nextPlay(i) { const a = playIdx(); if (!a.length) return 0; return a.find(k => k > i) ?? a[0]; }
  const tc = i => TCOL[i % TCOL.length];
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;
  const isRace = () => T.cfg.mode === "race";
  const reduced = () => !!(G.reduceMotion && G.reduceMotion());
  const HOP_MS = 390;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function loadCfg() { T.cfg = {...DEF, ...(G.store.get("tenlights", null) || {})}; T.cfg.time = 60; if (!LEVELS.some(l => l[0] === T.cfg.level)) T.cfg.level = "family"; if (T.cfg.mix !== "xmas") T.cfg.mix = "mixed"; }   // every turn is one minute
  const saveCfg = () => G.store.set("tenlights", T.cfg);
  /* Category sets: on the Christmas menu most turns are Christmas with some General mixed in (setup's choice);
     on the party menu every turn is General. */
  const CATS = () => window.TenLightsCats || {};
  const xmasDoor = () => (G.bank ? G.bank() : "christmas") === "christmas" && !!CATS().christmas;
  const MIX = [["xmas", "Christmas only"], ["mixed", "Mixed"]];
  const mixShare = () => T.cfg.mix === "xmas" ? 0 : 0.3;   // Mixed: mostly Christmas, about one in three general knowledge
  const bank = () => (xmasDoor() ? CATS().christmas : CATS().general || CATS().christmas) || {title: "Christmas", list: []};

  /* ================= the board =================
     Concentric rectangular rings centred on a square board (viewBox 1000 × 1000). START is the bottom-right corner;
     the string winds inwards, and the innermost loop runs along the bottom, up the left, across the top and drops
     into FINISH beside the TEN LIGHTS logo in the dead centre. Every light is the same distance from the next. */
  const BS = 1000;
  const BOARDS = {};
  function ringPath(S, K, ratio) {
    const mg = S * 0.08, W = S - 2 * mg, c = S / 2, gy = W / (2 * K), s = gy / ratio, r = s * 0.32;
    const font = Math.min(gy * 0.3, S * 0.037), Lw = font * 6.1;
    const hw = Math.max(2 * gy, Lw + r * 1.0 + gy * 0.22 + r * 1.45 + gy * 0.22);
    const gx = (W - hw) / (2 * (K - 1));
    const A = k => hw / 2 + (k - 1) * gx, B = k => k * gy;
    const C = [[c + A(K), c + B(K)]];
    for (let k = K; k >= 1; k--) {
      C.push([c - A(k), c + B(k)], [c - A(k), c - B(k)], [c + A(k), c - B(k)]);
      if (k > 1) C.push([c + A(k), c + B(k - 1)]); else C.push([c + A(1), c]);
    }
    const out = [], corner = [];
    for (let i = 0; i < C.length - 1; i++) {
      const p = C[i], q = C[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / s));
      for (let j = 0; j < n; j++) { out.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); corner.push(j === 0); }
    }
    out.push(C[C.length - 1]); corner.push(true);
    return {out, corner, s, r, font, logoX: c - (r * 1.45 - r) / 2, logoY: c};
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 10000) / 10000; }; }
  /* One board per size, worked out once: where each space sits and what it is. */
  function layout(size) {
    if (BOARDS[size]) return BOARDS[size];
    const long = size === "long", P = ringPath(BS, long ? 3 : 2, long ? 1.2 : 1.45), N = P.out.length, {s, corner} = P;
    const pts = P.out.map((p, i) => {                                 // alternate lights nudged a little off the line
      if (i === 0 || i === N - 1 || corner[i]) return p;
      const a = P.out[i - 1], b = P.out[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, z = (i % 2 ? 1 : -1) * s * 0.08;
      return [p[0] - dy / l * z, p[1] + dx / l * z];
    });
    const at = f => Math.round(f * (N - 1));
    const seq = long ? ["call", "power", "surge", "call", "power", "surge", "call", "power", "surge"] : ["call", "power", "surge", "call", "power"];
    const kind = new Array(N).fill(null);
    seq.forEach((k, j) => { kind[at(0.07 + j * (0.74 - 0.07) / (seq.length - 1))] = k; });
    let nc = 0;
    const R = rng(5);
    const spaces = pts.map((p, i) => {
      const k = i === 0 ? "start" : i === N - 1 ? "finish" : kind[i] || ((nc++ % 2) ? "h" : "e");
      return {x: p[0], y: p[1], k, rot: (i === 0 || i === N - 1) ? 0 : (R() - 0.5) * 12};
    });
    return (BOARDS[size] = {spaces, N, r: P.r, s, font: P.font, logoX: P.logoX, logoY: P.logoY});
  }
  const levelAt = (B, pos) => { const k = B.spaces[Math.max(0, Math.min(B.N - 1, pos))].k; return k === "h" ? "h" : "e"; };
  const specialAt = (B, pos) => { const k = (B.spaces[pos] || {}).k; return SPECIAL[k] ? k : null; };

  /* ---------- pictures: special-space discs (cream disc, coloured rim, dark icon), plates, pins ---------- */
  const ICON = {
    surge: `<path d="M5 -23 L-14 3 L-1 3 L-5 23 L14 -3 L1 -3 Z" fill="${INK}"/>`,
    power: `<circle r="14" fill="${INK}"/><circle cx="7" cy="-6" r="12" fill="${CREAM}"/><circle cx="-14" cy="-14" r="2" fill="${INK}"/><circle cx="14" cy="14" r="1.6" fill="${INK}"/>`,
    call: `<circle r="18" fill="none" stroke="${INK}" stroke-width="3.5"/><circle r="10" fill="none" stroke="${INK}" stroke-width="3.5"/><circle r="3.5" fill="${INK}"/>`,
  };
  const RIM = {surge: "#FFC24B", power: "#6B6F99", call: "#1E9C8F"};
  const disc = (k, r) => `<circle r="${r}" fill="${CREAM}" stroke="${RIM[k]}" stroke-width="${r * 0.2}"/><g transform="scale(${r / 30})">${ICON[k]}</g>`;
  const discSVG = (k, px) => `<svg class="tl-disc" width="${px}" height="${px}" viewBox="-36 -36 72 72" aria-hidden="true">${disc(k, 30)}</svg>`;
  function plate(R, word) {
    return `<circle cy="${R * 0.08}" r="${R}" fill="#8A6A1E"/><circle r="${R}" fill="#E9C46A" stroke="#B8902F" stroke-width="${R * 0.06}"/><circle r="${R * 0.84}" fill="none" stroke="#7A5A12" stroke-opacity=".5" stroke-width="${R * 0.035}"/>` +
      `<text y="${R * 0.16}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="${R * (word.length > 5 ? 0.36 : 0.42)}" fill="#111">${word}</text>`;
  }
  function shade(h) { const n = parseInt(h.slice(1), 16), f = v => Math.round(v * 0.62); return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, "0")).join(""); }
  function pin(col, letter, r, active) {
    const ring = active ? `<ellipse cx="0" cy="${r * 0.15}" rx="${r * 1.3}" ry="${r * 0.5}" fill="none" stroke="${col}" stroke-width="${r * 0.14}" class="tl-pulse" style="transform-origin:0 ${r * 0.15}px"/>` : "";
    return ring + `<g transform="scale(${r / 30})"><ellipse cy="2" rx="12" ry="4" fill="#000" opacity=".4"/><path d="M0 0 C -6 -14 -24 -24 -24 -40 A24 24 0 0 1 24 -40 C 24 -24 6 -14 0 0 Z" fill="${col}" stroke="${CREAM}" stroke-width="3"/><circle cy="-40" r="12" fill="${CREAM}"/><text y="-33" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="18" fill="${INK}">${esc(letter)}</text></g>`;
  }
  const initial = name => (String(name).trim()[0] || "?").toUpperCase();
  function boardSVG(id, active) {
    const B = layout(T.cfg.size), {spaces: sp, N, r} = B;
    let sv = `<svg id="${id}" class="tl-board" viewBox="0 0 ${BS} ${BS}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="The Ten Lights board"><defs><filter id="${id}g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${r * 0.35}"/></filter></defs>`;
    sv += `<rect x="1" y="1" width="${BS - 2}" height="${BS - 2}" rx="${BS * 0.035}" fill="#10143C" stroke="#FFE08A" stroke-opacity=".55" stroke-width="${BS * 0.003}"/><rect x="${BS * 0.018}" y="${BS * 0.018}" width="${BS * 0.964}" height="${BS * 0.964}" rx="${BS * 0.026}" fill="none" stroke="#FFE08A" stroke-opacity=".35" stroke-width="${BS * 0.0025}"/>`;
    const fs = B.font;
    sv += `<text x="${B.logoX}" y="${B.logoY + fs * 0.36}" text-anchor="middle" font-family="Monoton,sans-serif" font-size="${fs}" fill="#FFE08A" opacity=".92" letter-spacing="${fs * 0.04}">TEN LIGHTS</text>`;
    let d = `M${sp[0].x} ${sp[0].y}`;
    for (let k = 0; k < N - 1; k++) {
      const p = sp[k], q = sp[k + 1], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, a = r * 0.3 * (k % 2 ? 1 : -1);
      d += ` Q${(mx - dy / l * a).toFixed(1)} ${(my + dx / l * a).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }
    sv += `<path d="${d}" fill="none" stroke="#123326" stroke-width="${r * 0.24}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#2F6B50" stroke-width="${r * 0.09}" stroke-linecap="round" transform="translate(${-r * 0.03},${-r * 0.04})"/>`;
    sp.forEach((p, i) => {
      if (i === 0 || i === N - 1) return;
      const tr = `transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})"`;
      if (SPECIAL[p.k]) { sv += `<g data-b="${i}" ${tr}>${disc(p.k, r * 1.1)}</g>`; return; }
      const L = LV[p.k];
      sv += `<g data-b="${i}" ${tr}><rect x="${-r * 0.3}" y="${-r * 1.22}" width="${r * 0.6}" height="${r * 0.48}" rx="${r * 0.12}" fill="#123326"/><circle class="glow" r="${r * 1.15}" fill="${L.c}" filter="url(#${id}g)" opacity="0"/><circle class="disc" data-f="${L.d}" data-l="${L.c}" r="${r}" fill="${L.d}" stroke="${L.c}" stroke-width="${r * 0.18}"/><circle class="hl" cx="${-r * 0.3}" cy="${-r * 0.35}" r="${r * 0.2}" fill="#fff" opacity="0"/></g>`;
    });
    sv += `<g transform="translate(${sp[0].x},${sp[0].y})">${plate(r * 1.45, "START")}</g><g transform="translate(${sp[N - 1].x},${sp[N - 1].y})"><circle class="finglow" r="${r * 2.6}" fill="#FFE08A" filter="url(#${id}g)" opacity="0"/>${plate(r * 1.45, "FINISH")}</g>`;
    teams().forEach((t, j) => { if (!T.teams[j]) return; sv += `<g data-p="${j}" class="tl-tok"><g class="pin">${pin(tc(j), initial(t.name), r, active === j)}</g></g>`; });
    return sv + "</svg>";
  }
  function setBoard(id, hop) {
    const B = layout(T.cfg.size), root = document.getElementById(id); if (!root) return;
    const occ = new Set(T.teams.filter(Boolean).map(x => x.pos));
    root.querySelectorAll("[data-b]").forEach(el => {
      const on = occ.has(+el.dataset.b), d = el.querySelector(".disc");
      if (d) { d.setAttribute("fill", on ? d.dataset.l : d.dataset.f); el.querySelector(".glow").setAttribute("opacity", on ? 0.6 : 0); el.querySelector(".hl").setAttribute("opacity", on ? 0.6 : 0); }
    });
    const n = T.teams.length;
    T.teams.forEach((t, j) => {
      if (!t) return;
      const g = root.querySelector(`[data-p="${j}"]`); if (!g) return;
      const p = B.spaces[Math.min(B.N - 1, Math.max(0, t.pos))];
      const same = T.teams.filter(x => x && x.pos === t.pos).length, k = T.teams.slice(0, j).filter(x => x && x.pos === t.pos).length;
      const off = same > 1 ? (k - (same - 1) / 2) * B.r * 1.0 : 0;
      const nx = p.x + off, ny = p.y + B.r * 0.25 + (same > 1 ? (k % 2) * B.r * 0.35 : 0), to = `translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px)`;
      const was = (g.style.transform || "").match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      if (hop === j && was) {          // picked up, carried in an arc, and set down with a little squash, like a counter moved by hand
        const ox = +was[1], oy = +was[2], lift = B.r * 1.9, dir = nx >= ox ? 1 : -1;
        g.style.transition = "none"; g.style.transform = to;
        g.animate(Array.from({length: 9}, (_, q) => { const f = q / 8, e = f * f * (3 - 2 * f); return {transform: `translate(${(ox + (nx - ox) * e).toFixed(1)}px,${(oy + (ny - oy) * e - lift * 4 * f * (1 - f)).toFixed(1)}px)`}; }), {duration: HOP_MS, easing: "linear"});
        g.querySelector(".pin").animate([
          {transform: "rotate(0) scale(1,1)"},
          {transform: `rotate(${-8 * dir}deg) scale(.94,1.08)`, offset: 0.25},
          {transform: `rotate(${6 * dir}deg) scale(1,1.02)`, offset: 0.7},
          {transform: "rotate(0) scale(1.16,.8)", offset: 0.86},
          {transform: "rotate(0) scale(.97,1.04)", offset: 0.94},
          {transform: "rotate(0) scale(1,1)"}], {duration: HOP_MS + 90, easing: "ease-out"});
      } else { if (hop === j) g.style.transition = ""; g.style.transform = to; }
    });
    root.querySelector(".finglow").setAttribute("opacity", Math.max(...T.teams.filter(Boolean).map(t => t.pos)) >= B.N - 1 ? 0.9 : 0);
    void n;
  }

  /* ================= the game ================= */
  function canStart() { return G.teamMode() && teams().length >= 2 && phonesReady() && (bank().list || []).length; }
  function newGame() {
    if (!canStart()) return;
    if (G.stopOthers) G.stopOthers();
    stopTick();
    const on = activeNow();
    T.teams = teams().map((_, i) => on.includes(i) ? {pos: 0, next: null, pts: 0, pass: true} : null);
    T.ti = firstOf(on) || 0; T.lastFirst = T.ti; T.startArm = 0; T.turnNo = 0; T.turn = null; T.gid = "tl" + Date.now().toString(36); T.awarded = null; T.winner = -1; T.podDone = false;
    T.phase = "ready"; T.endArm = 0;
    pickTurn(); G.rerender(); push(); sfx("upnext");
  }
  /* Which card difficulties a space draws. Family: blue = Easy, red = Medium. Brainbox: blue = Easy or Medium, red = Hard. */
  const wants = lv => T.cfg.level === "brainbox" ? (lv === "h" ? [3] : [1, 2]) : (lv === "h" ? [2] : [1]);
  function draw(lv) {
    const gen = CATS().general;
    const useGen = !xmasDoor() || (gen && Math.random() < mixShare());
    const list = ((useGen ? gen : CATS().christmas) || bank()).list || [];
    const want = wants(lv), fresh = c => !T.used.has(c.t);
    const open = want.filter(d => list.some(c => c.d === d && fresh(c))), pickD = open[Math.floor(Math.random() * open.length)];   // a blend is half and half
    let pool = list.filter(c => c.d === pickD && fresh(c));
    if (!pool.length) {                                      // that difficulty is used up: borrow one step easier/harder, then start again
      const near = want.includes(3) ? [2] : want.length > 1 ? [] : want.includes(2) ? [1] : [2];
      pool = list.filter(c => near.includes(c.d) && fresh(c));
      if (!pool.length) { list.filter(c => want.includes(c.d)).forEach(c => T.used.delete(c.t)); pool = list.filter(c => want.includes(c.d)); }
      if (!pool.length) pool = list.slice();
    }
    const c = pool[Math.floor(Math.random() * pool.length)];
    T.used.add(c.t);
    return c;
  }
  function pickTurn() {
    const tm = T.teams[T.ti], B = layout(T.cfg.size);
    const lv = isRace() ? levelAt(B, tm.pos) : (Math.floor(T.turnNo / nPlay()) % 2 ? "h" : "e");
    T.turnNo++;
    T.seq = 0; T.seen = {};
    T.turn = {ti: T.ti, lv, cat: draw(lv), special: isRace() ? tm.next : null, call: null, mask: new Array(10).fill(false), order: [], endsAt: 0, callEnds: 0, ended: "", moved: 0, bonus: 0, key0: `${T.gid}t${T.turnNo}_`};
    tm.next = null;
    if (G.live && G.live.code && G.clearGame) G.clearGame().catch(() => {});
  }
  const got = () => T.turn ? T.turn.mask.filter(Boolean).length : 0;
  const canPass = () => !!(T.turn && T.teams[T.turn.ti] && T.teams[T.turn.ti].pass && !T.turn.passed);
  function showFor(ms) {
    const t = T.turn, id = (t.showId || 0) + 1;
    t.showId = id; t.showMs = ms; t.showEnds = Date.now() + ms;
    later(ms, () => afterShow(id));
  }
  function showCategory() {
    if (T.phase !== "ready" || !T.turn) return;
    T.phase = "show"; showFor(SHOW_MS + (canPass() ? PASS_MS : 0));
    sfx(T.turn.special === "surge" ? "surge" : T.turn.special === "power" ? "power" : "reveal");
    G.rerender(); push();
  }
  /* One pass per team per game: while the category is up, the team swaps it for a new one of the same kind. */
  function usePass() {
    if (T.phase !== "show" || !canPass()) return;
    const t = T.turn;
    T.teams[t.ti].pass = false; t.passed = true; t.cat = draw(t.lv);
    sfx("pass"); showFor(SHOW_MS);
    T.built = ""; G.rerender(); push(); liveRows();
  }
  function afterShow(id) {
    if (T.phase !== "show" || !T.turn || (id && id !== T.turn.showId)) return;
    if (T.turn.special === "call") { T.phase = "call"; T.turn.callEnds = Date.now() + CALL_MS; startTick(); sfx("roll", 1.6); }
    else startClock();
    G.rerender(); push();
  }
  /* Pause: the clock stops (someone's gone to the toilet); ticking still works. */
  function togglePause() {
    const t = T.turn; if (T.phase !== "play" || !t) return;
    if (!t.paused) { t.pausedLeft = Math.max(0, t.endsAt - Date.now()); t.paused = true; sfx("pause"); }
    else { t.endsAt = Date.now() + t.pausedLeft; t.paused = false; sfx("resume"); }
    G.rerender(); push();
  }
  function startClock() {
    T.phase = "play"; T.turn.endsAt = Date.now() + T.cfg.time * 1000; T.turn.lastTick = -1; startTick(); sfx("start");
  }
  function makeCall(n) {
    if (T.phase !== "call" || !T.turn || T.turn.call) return;
    T.turn.call = Math.max(1, Math.min(10, n));
    sfx("lockin"); G.rerender(); push();
    later(900, () => { if (T.phase === "call") { startClock(); G.rerender(); push(); } });
  }
  function startTick() { stopTick(); T.tick = setInterval(onTick, 100); }
  function stopTick() { clearInterval(T.tick); T.tick = null; }
  function onTick() {
    const t = T.turn; if (!t) return stopTick();
    if (T.phase === "call") {
      const left = Math.max(0, t.callEnds - Date.now()), bar = $("#tlCallBar");
      if (bar) bar.style.width = (left / (CALL_MS / 100)).toFixed(1) + "%";
      const m = $("#tlCallMsg"); if (m && !left && !t.call) m.textContent = "Time to call";
      return;
    }
    if (T.phase !== "play") return stopTick();
    if (t.paused) return paintClock(t.pausedLeft);
    const ms = Math.max(0, t.endsAt - Date.now()), s = Math.ceil(ms / 1000);
    paintClock(ms);
    if (s <= 10 && s > 0 && s !== t.lastTick && t.special !== "power") { t.lastTick = s; sfx("tick", s); }
    if (ms <= 0) endTurn("time");
  }
  const fmt = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function paintClock(ms) {
    const c = $("#tlClock"), b = $("#tlBar");
    if (c) { c.textContent = fmt(ms); c.classList.toggle("low", ms <= 10000); }
    if (b) { b.style.width = (100 * ms / (T.cfg.time * 1000)).toFixed(2) + "%"; b.classList.toggle("low", ms <= 10000); }
    const st = $(".tl-stage"); if (st) st.classList.toggle("tense", T.phase === "play" && !!T.turn && !T.turn.paused && ms <= 10000 && ms > 0);   // the last ten seconds: the room closes in
  }
  function endTurn(why) {
    if (T.phase !== "play") return;
    stopTick(); T.turn.ended = why; T.turn.paused = false; T.phase = "done"; T.endArm = 0;
    sfx(why === "full" || why === "hit" ? "full" : "timeup");
    G.rerender(); push();
  }
  function setTick(i, on) {
    const t = T.turn; if (!t || i < 0 || i > 9) return;
    if (T.phase !== "play" && T.phase !== "done") return;
    if (t.mask[i] === on) return;
    t.mask[i] = on;
    if (on) t.order.push(i); else t.order = t.order.filter(k => k !== i);
    if (on) sfx(t.special === "power" ? "dull" : "light", t.order.length - 1);
    updCards(on ? i : -1);
    if (T.phase === "play" && got() === 10) { fullString(); return; }
    if (T.phase === "play" && t.special === "call" && t.call && got() >= t.call) { endTurn("hit"); return; }   // called it: the round stops, no scoring past the call
    push();
  }
  function fullString() {
    stopTick(); T.turn.ended = "full"; T.phase = "done"; sfx("full");
    G.rerender(); push();
  }
  /* What the turn is worth: the lights, doubled by a Surge. Call it: hit the call and move that many; fall short and
     move nothing, going back by the shortfall instead. */
  function worth() {
    const t = T.turn, c = t.special === "call" && t.call ? t.call : 0, n = c ? Math.min(got(), c) : got();
    if (c) return {n, base: n >= c ? n : 0, bonus: n >= c ? 0 : -(c - n)};
    return {n, base: t.special === "surge" ? n * 2 : n, bonus: 0};
  }
  async function move() {
    if (T.phase !== "done" || T.moving) return;
    const t = T.turn, tm = T.teams[t.ti], B = layout(T.cfg.size), w = worth();
    if (!isRace()) {                                              // points: the lights go on the scoreboard
      tm.pts += w.n; if (w.n) G.award(t.ti, w.n);
      return nextTeam();
    }
    T.phase = "move"; T.moving = true; t.moved = 0; t.bonus = 0; G.rerender(); push();
    await sleep(700);
    const hop = async dir => { tm.pos = Math.max(0, Math.min(B.N - 1, tm.pos + dir)); setBoard("tlB", t.ti); later(HOP_MS - 40, () => sfx(dir > 0 ? "hop" : "back", t.moved)); later(HOP_MS * 0.6, liveRows); await sleep(HOP_MS + 140); };   // one hop at a time, the same speed on every device
    for (let k = 0; k < w.base && tm.pos < B.N - 1; k++) { if (T.phase !== "move") return; await hop(1); t.moved++; const m = $("#tlMv"); if (m) m.textContent = "+" + t.moved; }
    if (w.bonus && tm.pos < B.N - 1) {
      await sleep(500);
      const b = $("#tlBonus"); if (b) { b.innerHTML = `Missed the call by ${-w.bonus} · <b>back ${-w.bonus}</b>`; b.classList.add("on"); }
      sfx("miss");
      await sleep(700);
      for (let k = 0; k < Math.abs(w.bonus) && tm.pos < B.N - 1; k++) { if (T.phase !== "move") return; await hop(Math.sign(w.bonus)); t.bonus += Math.sign(w.bonus); }
    }
    T.moving = false;
    if (tm.pos >= B.N - 1) {
      await sleep(600); if (T.phase !== "move") return;
      T.winner = t.ti; T.phase = "win"; sfx("win"); G.rerender(); push(); later(3500, showPodium); return;
    }
    const sp = specialAt(B, tm.pos);
    tm.next = sp;
    const l = $("#tlLand");
    if (l) { l.innerHTML = sp ? `${discSVG(sp, 34)}<span class="tl-landtx">Landed on <b>${SPECIAL[sp]}</b><small>${specialLine(sp).replace(/^./, c => c.toUpperCase())}</small></span>` : `<span>Next category:</span><span class="tl-nextlv">${lvDot(levelAt(B, tm.pos))}<b class="lv-${levelAt(B, tm.pos)}">${levelAt(B, tm.pos) === "h" ? "Harder" : "Easier"}</b></span>`; l.classList.add("on"); }
    if (sp) sfx("land");
    T.phase = "moved"; refreshMove(); push();
  }
  const lvDot = (k, s = 24) => `<svg width="${s}" height="${s}" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8" fill="${LV[k].d}" stroke="${LV[k].c}" stroke-width="3"/></svg>`;
  const specialLine = k => k === "surge" ? "next turn counts double" : k === "power" ? "next turn is played in the dark" : "next turn, call your number";
  function nextTeam() {
    T.ti = nextPlay(T.ti);
    T.phase = "ready"; pickTurn(); G.rerender(); push(); sfx("upnext");
  }
  function finishPoints() { stopTick(); T.phase = "win"; T.winner = -1; G.rerender(); push(); later(2500, showPodium); }
  function placings() {                                          // 3, 2 and 1 for the top three (ties share)
    const rows = T.teams.map((t, i) => t && {i, v: isRace() ? t.pos : t.pts}).filter(Boolean).sort((a, b) => b.v - a.v);
    return rows.map(r => ({i: r.i, v: r.v, place: 1 + rows.filter(x => x.v > r.v).length}));
  }
  /* The game's podium: Pip's standard round podium, in Ten Lights colours. It opens by itself a few seconds after the win. */
  function showPodium() {
    if (!G.podium || T.podDone) return;
    T.podDone = true; G.rerender();
    G.podium({theme: "tenlights", title: "Ten Lights", heading: "The podium", unit: isRace() ? "spaces" : "lights",
      scores: T.teams.map(t => t ? (isRace() ? t.pos : t.pts) : null),
      againLabel: "Play again", exitLabel: "Finish Ten Lights", onAgain: newGame, onExit: quit});
  }
  function addPlacings() {
    if (T.awarded) return;
    const list = placings().filter(p => p.place <= 3 && p.v > 0).map(p => ({i: p.i, pts: 4 - p.place}));
    list.forEach(x => G.award(x.i, x.pts)); T.awarded = list; G.rerender();
  }
  function undoPlacings() { if (!T.awarded) return; T.awarded.forEach(x => G.award(x.i, -x.pts)); T.awarded = null; G.rerender(); }
  function stopAll() { stopTick(); T.timers.forEach(clearTimeout); T.timers = []; T.moving = false; }
  function quit() { stopAll(); T.phase = "setup"; T.turn = null; T.endArm = 0; T.built = ""; G.rerender(); pushIdle(); }
  function leave() { stopAll(); T.intro = 0; if (T.phase !== "title" && T.phase !== "setup") pushIdle(); T.phase = "title"; T.turn = null; T.endArm = 0; T.built = ""; T.rules = false; document.body.classList.remove("tl-on"); }

  /* ================= phones ================= */
  const liveOn = () => !!(window.Live && G.live && G.live.code);
  /* Online in Teams mode, each team picks one marker (one phone). While a team plays, the next team's marker ticks
     their answers on their phone, going round the teams. Offline, or with no marker, the laptop ticks (keys 1–0 or taps). */
  const onlineTeams = () => liveOn() && !!G.onlineOn && !!G.online && G.online.group === "teams";
  /* The teams that would play if the game started now. */
  function activeNow() {
    const all = teams().map((_, i) => i), w = withPlayers();
    return w.length >= 2 ? w : all;
  }
  const withPlayers = () => onlineTeams() ? teams().map((_, i) => i).filter(i => membersOf(i).length) : [];
  /* Ten Lights is marked on phones, so a game needs at least two teams with someone joined (the answers must stay
     off the big screen). T.devOffline lets the tests play on one laptop. */
  const phonesReady = () => !!T.devOffline || withPlayers().length >= 2;
  /* Who goes first: the first team, then the next team round each time a new game starts. */
  function firstOf(on) { if (T.lastFirst == null) return on[0]; return on.find(k => k > T.lastFirst) ?? on[0]; }
  /* Who a team's marker marks for: "auto" (the team that plays just before them, so every team is marked once),
     one team's index, or "all" (every other team). */
  const markFor = k => { const v = (T.cfg.markFor || {})[k]; return v == null ? "auto" : v; };
  function membersOf(k) {
    const P = (G.live && G.live.players) || {};
    return Object.keys(P).filter(id => G.online.of[id] === k).sort((a, b) => (P[a].joined || 0) - (P[b].joined || 0));
  }
  function markerOf(k) {
    if (!onlineTeams()) return "";
    const m = membersOf(k), want = (T.cfg.markers || {})[k];
    return m.includes(want) ? want : m[0] || "";
  }
  /* The teams whose marker ticks for team ti, among the playing teams `on`. */
  const prevPlay2 = (k, on) => [...on].reverse().find(j => j < k) ?? on[on.length - 1];
  function markersFor(ti, on) {
    const nx = on.find(k => k > ti) ?? on[0];
    const set = on.filter(k => k !== ti && markerOf(k) && (markFor(k) === "all" || String(markFor(k)) === String(ti) || (markFor(k) === "auto" && k === nx)));
    if (set.length) return set;
    const k = [...on.filter(j => j > ti), ...on.filter(j => j < ti)].find(j => markerOf(j));   // nobody picked them: the next team round with a marker steps in
    return k == null ? [] : [k];
  }
  function checkers() {
    if (!onlineTeams() || !T.turn) return [];
    return markersFor(T.turn.ti, playIdx()).map(markerOf);
  }
  /* The playing team's own marker can press Ready on their phone to bring up their category. */
  const readyUid = () => onlineTeams() && T.turn ? markerOf(T.turn.ti) : "";
  function push() {
    if (!liveOn()) return;
    listen();
    const t = T.turn, ph = T.phase;
    const base = {game: "tenlights", gid: T.gid, phase: ph === "show" || ph === "ready" || ph === "call" || ph === "play" || ph === "done" ? ph : "wait"};
    if (!t) return G.hostSetState(base).catch(() => {});
    const name = (teams()[t.ti] || {}).name || "Team " + (t.ti + 1);
    const tm = T.teams[t.ti] || {};
    const st = {...base, team: name, col: tc(t.ti), lv: t.lv, special: t.special || "", chk: checkers(), rdy: ph === "ready" ? readyUid() : "", askKey: t.key0 + T.seq, call: t.call || 0,
      own: readyUid(), pass: tm.pass ? 1 : 0, passed: t.passed ? 1 : 0, passEnds: ph === "show" && canPass() ? t.showEnds : 0};
    if (ph === "show" || ph === "call" || ph === "play" || ph === "done") { st.cat = t.cat.t; st.src = t.cat.s || ""; st.ans = t.cat.a; st.mask = t.mask.map(b => b ? 1 : 0).join(""); st.endsAt = ph === "play" && !t.paused ? t.endsAt : 0; st.paused = t.paused ? 1 : 0; st.callEnds = ph === "call" ? t.callEnds : 0; st.ended = t.ended || ""; }
    G.hostSetState(st).catch(() => {});
  }
  function pushIdle() { if (liveOn()) G.hostSetState({game: null, phase: "lobby"}).catch(() => {}); }
  function listen() {
    if (!liveOn() || T.listening === G.live.code) return;
    T.listening = G.live.code; G.onAnswers(onAnswers);
  }
  function onAnswers(all) {
    const t = T.turn; if (!t || !all || !G.isCurrent()) return;
    if (T.phase !== "ready" && T.phase !== "show" && T.phase !== "call" && T.phase !== "play" && T.phase !== "done") return;
    const chk = new Set(checkers()), rdy = readyUid(); let any = false;
    Object.keys(all).forEach(uid => {
      if (!chk.has(uid) && uid !== rdy) return;
      Object.entries(all[uid] || {}).forEach(([k, v]) => {
        if (!k.startsWith(t.key0) || T.seen[uid + "/" + k]) return;
        T.seen[uid + "/" + k] = 1; any = true;
        String(v).split(",").forEach(op => {
          if (!chk.has(uid) && op !== "ready" && op !== "pass") return;   // the playing team's phone can only say it's ready, or pass
          let m;
          if ((m = op.match(/^(\d)([+-])$/))) setTick(+m[1], m[2] === "+");
          else if ((m = op.match(/^c(\d{1,2})$/))) makeCall(+m[1]);
          else if (op === "end") endTurn("host");
          else if (op === "pause") togglePause();
          else if (op === "pass" && uid === rdy) usePass();
          else if (op === "ready" && uid === rdy) showCategory();
        });
      });
    });
    if (any) { T.seq++; push(); }
  }

  /* ================= views ================= */
  const keycap = k => `<span class="tl-key">${k}</span>`;
  const chip = lv => `<span class="tl-chip lv-${lv}">${lv === "h" ? "Harder" : "Easier"}</span>`;   // the space it came from, not the card's own rating
  const XI = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const exitBtn = () => T.phase === "setup" ? `<button type="button" class="tl-x" id="tlExit" aria-label="Back">${XI}</button>`
    : `<button type="button" class="tl-x ${T.endArm ? "arm" : ""}" id="tlExit" aria-label="End the game">${T.endArm ? "End the game?" : XI}</button>`;
  const logo = (cls = "") => `<span class="tl-logo ${cls}">TEN LIGHTS</span>`;
  const titleString = () => window.TLString ? TLString.svg({w: 1600, h: 280, n: 10, swags: 3, size: 46, top: 18, sag: 58, pad: 120, cls: "twinkle", id: "tlT", rope: 5}) : "";
  /* The opening: press Start game and the string goes dark, then lights bulb by bulb, each with its note, and the
     name flares on the last chord. Then How to play the first time in a session, otherwise straight to setup.
     Any key or click skips it. */
  /* The opening, about seven seconds. Start game goes full screen; the sign struggles to come on like a TV
     hunting for a signal (buzz and crackle on every flash); then the ten bulbs switch on one by one, faster and
     faster over a rising swell, chimes creeping in; on the last one the name slams on with the big chord and holds;
     the slogan flickers in and stays. Any key or click skips it. Reduce motion drops the flicker and the shake. */
  function intro() {
    if (T.phase !== "title" || T.intro) return;
    const box = document.querySelector(".tl-title"), svg = box && box.querySelector(".tls"), logo = box && box.querySelector(".tl-logo.xl"), tag = box && box.querySelector(".tl-tag");
    if (!box || !svg || !logo) return afterIntro();
    try { const de = document.documentElement; if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen().catch(() => {}); } catch (e) {}
    const calm = !!(window.GridSettings && GridSettings.get("motion") === "reduce");   // Pip's own switch; the computer-wide setting doesn't stop the show
    T.intro = 1; T.introAt = Date.now();
    box.closest(".tl-shell").classList.add("full"); box.classList.add("intro"); svg.classList.remove("twinkle");
    const bs = [...svg.querySelectorAll(".tlsb")];
    bs.forEach(b => b.classList.remove("on", "flash"));
    const at = (ms, f) => later(ms, () => { if (T.intro) f(); });
    const snd = (ms, n, ...a) => sfx(n, {delay: ms / 1000}, ...a);
    let t = 350;
    /* 1. the sign hunting for a signal */
    {                                              // the flicker plays even with Reduce motion (only the jitter is dropped)
      const bursts = [[60], [35], [170], [30, 1], [55], [240, 1], [40], [95], [30, 1], [120]];
      bursts.forEach(([len, big], k) => {
        const on = t, x = (Math.random() - 0.5) * 18, sk = (Math.random() - 0.5) * 14, cut = Math.random() < 0.45 ? Math.round(Math.random() * 55) : 0;
        at(on, () => { logo.classList.add("sig"); if (!calm) { logo.style.transform = `translateX(${x.toFixed(1)}px) skewX(${sk.toFixed(1)}deg)`; logo.style.clipPath = cut ? `inset(${cut}% 0 ${Math.max(0, 45 - cut)}% 0)` : ""; } if (big) box.classList.add("jolt"); });
        at(on + len, () => { logo.classList.remove("sig"); logo.style.transform = ""; logo.style.clipPath = ""; box.classList.remove("jolt"); });
        snd(on, "buzz", len / 1000);
        t = on + len + 40 + Math.round(Math.random() * (k < 4 ? 260 : 150));
      });
      t += 380;
    }
    /* 2. the string switches on, faster and faster, over a swell */
    let gap = 300; const start = t;
    bs.forEach((b, i) => { at(t, () => b.classList.add("on", "flash")); snd(t, "flick", i); if (i < 9) { t += gap; gap = Math.round(gap * 0.87); } });
    const hit = t + 380;
    snd(start, "riser", (hit - start) / 1000);
    /* 3. the hit: the name slams on and holds */
    snd(hit, "climax");
    at(hit, () => { logo.classList.remove("sig"); logo.style.transform = ""; logo.style.clipPath = ""; box.classList.add("lit"); svg.classList.add("chase"); });
    /* 4. the slogan flickers in and stays */
    if (tag) {
      const ft = hit + 1300;
      [[0, 1], [70, 0], [150, 1], [200, 0], [330, 1]].forEach(([d, on]) => { at(ft + d, () => tag.classList.toggle("in", !!on)); if (on) snd(ft + d, "tagflick"); });
    }
    T.introLen = hit + 3300; T.introEnd = later(T.introLen, afterIntro);
  }
  function afterIntro() {
    if (T.phase !== "title") return;
    if (T.intro && Date.now() - T.introAt < (T.introLen || 0) - 400 && window.TLSound && TLSound.hush) TLSound.hush();   // skipped: cut the rest of the music
    T.intro = 0; T.phase = "setup";
    let seen = false; try { seen = sessionStorage.getItem("tl:guide") === "1"; } catch (e) {}
    if (!seen) { T.rules = true; T.rulesPage = 0; try { sessionStorage.setItem("tl:guide", "1"); } catch (e) {} }
    G.rerender();
  }
  function vTitle() {
    return `<section class="game fit tl-shell"><div class="tl-title">
      <div class="tl-tstring">${titleString()}</div>
      <h1 class="tl-logo xl">TEN LIGHTS</h1>
      <p class="tl-tag">Name all ten. Light the whole string.</p>
      <button type="button" class="tl-btn ghost tl-howto" id="tlRules">How to play</button>
      <button type="button" class="tl-btn tl-corner" id="tlToSetup">Start game${keycap("Space")}</button>
    </div></section>`;
  }
  const seg = (name, opts, cur) => `<div class="tl-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  /* Setup fills the screen like the game. Ten Lights is marked on phones, so it walks the host through what's
     missing (a live session, teams, two teams with someone joined) before Start game works. */
  function vSetup() {
    const C = T.cfg, P = (G.live && G.live.players) || {}, live = liveOn(), tm = onlineTeams();
    const ok = G.teamMode() && teams().length >= 2, ready = ok && phonesReady(), on = activeNow(), act = withPlayers();
    const out = tm ? teams().map((_, i) => i).filter(i => !membersOf(i).length) : [];
    const gate = (h, p, btn) => `<div class="tl-gate"><div><b>${h}</b><span>${p}</span></div>${btn}</div>`;
    let block = "";
    const toPip = `<button type="button" class="tl-btn sm ghost" id="tlToPip">Back to Pip</button>`;
    if (!live && !T.devOffline) block = gate("Ten Lights is marked on phones", "Start a live session in Pip and get each team joined on a phone, then come back here. The answers stay off the big screen.", toPip);
    else if (live && !tm) block = gate("Ten Lights is played in teams", "Switch Pip to teams and put everyone on one, then come back here. Each team gets a marker.", toPip);
    else if (tm) {
      const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${esc(l)}</option>`;
      const rows = teams().map((t, k) => {
        const m = membersOf(k), cur = markerOf(k), mf = markFor(k);
        const nameIn = `<b class="tl-tnm">${esc(t.name)}</b>`;
        if (!m.length) return `<div class="tl-mk out" style="--tc:${tc(k)}"><div class="tl-who2">${nameIn}<small>Nobody on a phone yet</small></div><em class="tl-sits">Sits out</em></div>`;
        const pool = act.length >= 2 ? act : on, prev = prevPlay2(k, pool);
        const forSel = `<select data-markfor="${k}">${opt("auto", `${teams()[prev].name} (default)`, mf)}${pool.filter(j => j !== k && j !== prev).map(j => opt(j, teams()[j].name, mf)).join("")}${pool.length > 2 ? opt("all", "All other teams", mf) : ""}</select>`;
        return `<div class="tl-mk" style="--tc:${tc(k)}"><div class="tl-who2">${nameIn}<small>${m.map(id => esc(P[id].name || "Player")).join(", ")}</small></div>
          <label><span>Marker</span><select data-marker="${k}">${m.map(id => `<option value="${esc(id)}" ${id === cur ? "selected" : ""}>${esc(P[id].name || "Player")}</option>`).join("")}</select></label>
          <label><span>Marks for</span>${forSel}</label></div>`;
      }).join("");
      block = `<div class="tl-field"><span class="tl-tlabel">Teams and markers <small class="tl-hint">teams and players are set up in Pip</small></span>
        <div class="tl-markers">${rows}</div></div>`;
    }
    let warn = "";
    if (ok && (live || T.devOffline) && !ready) warn = `<div class="tl-alert"><b>At least two teams need someone on a phone.</b> Get players joined and onto teams in Pip, then come back.</div>`;
    const foot = T.startArm && out.length && ready
      ? `<div class="tl-foot arm"><span class="tl-sit"><i></i><span>${out.map(i => `<b style="color:${tc(i)}">${esc(teams()[i].name)}</b>`).join(" and ")} ${out.length > 1 ? "have" : "has"} nobody on a phone, so ${out.length > 1 ? "they sit" : "it sits"} this game out.</span></span>
          <span class="tl-sp"></span><button type="button" class="tl-btn ghost" id="tlStartBack">Wait for them</button><button type="button" class="tl-btn" id="tlStartGo">Start without them</button></div>`
      : `<div class="tl-foot"><span>${ready ? `<b>${plural(on.length, "team")}</b> · ${esc(teams()[firstOf(on)].name)} ${/s$/i.test(teams()[firstOf(on)].name) ? "go" : "goes"} first` : ok ? "Waiting for teams to join" : "Ten Lights needs teams"}</span>
          <button type="button" class="tl-btn" id="tlStart" ${ready ? "" : "disabled"}>Start game</button></div>`;
    return stage(`<div class="tl-sstring">${window.TLString ? TLString.svg({w: 1600, h: 150, n: 10, swags: 3, size: 30, top: 0, sag: 34, pad: 110, cls: "twinkle", id: "tlS", rope: 4}) : ""}</div><div class="tl-setup">
      <div class="tl-shead">${logo("md")}<button type="button" class="tl-link" id="tlRules">How to play</button></div>
      ${ok ? "" : `<p class="tl-warn">Ten Lights is a team game. ${G.onlineOn ? "Switch Pip to <b>Teams</b>." : "Press <b>Show teams</b> in the bottom bar."}</p>`}
      <div class="tl-card">${warn}
        <div class="tl-grid">
          <div class="tl-field"><span>Mode</span>${seg("mode", [["race", "Race board"], ["points", "Points"]], C.mode)}</div>
          ${C.mode === "race" ? `<div class="tl-field"><span>Board size</span>${seg("size", [["short", "Small"], ["long", "Large"]], C.size)}</div>` : ""}
          <div class="tl-field"><span>Level <small class="tl-hint">${C.level === "brainbox" ? "trickier cards for quiz fans" : "friendly cards for everyone"}</small></span>${seg("level", LEVELS, C.level)}</div>
          ${xmasDoor() && CATS().general ? `<div class="tl-field"><span>Categories <small class="tl-hint">${C.mix === "xmas" ? "every card is Christmas" : "mostly Christmas, some general knowledge"}</small></span>${seg("mix", MIX, C.mix)}</div>` : ""}
        </div>
        ${block}
        ${foot}
      </div>
    </div>`, "setup");
  }
  /* The stage: everything from the first turn to the winner, full screen in the Ten Lights look. */
  function stage(inner, cls = "") { return `<div class="tl-stage ${cls}">${exitBtn()}${inner}</div>`; }
  /* A live leaderboard: teams in order, each showing how far ahead or behind they are. When a counter passes
     another team the rows slide into their new order. */
  function standings(small) {
    const B = layout(T.cfg.size);
    const rows = T.teams.map((t, i) => t && {i, name: (teams()[i] || {}).name || "Team " + (i + 1), v: isRace() ? t.pos : t.pts, next: t.next, pos: t.pos, pass: t.pass}).filter(Boolean).sort((a, b) => b.v - a.v || a.i - b.i);
    const light = r => r.next ? discSVG(r.next, 26) : isRace() ? `<span class="tl-lv" title="${levelAt(B, r.pos) === "h" ? "Harder" : "Easier"} category next">${lvDot(levelAt(B, r.pos), 22)}</span>` : "";
    const pass = r => `<span class="tl-pass ${r.pass ? "on" : ""}" title="${r.pass ? "Pass still to use" : "Pass used"}"><i></i>Pass</span>`;
    const unit = n => isRace() ? plural(n, "space") : plural(n, "point");
    const gap = (r, k) => {
      if (rows.every(x => x.v === r.v)) return "All level";
      if (k === 0 || r.v === rows[0].v) return rows.filter(x => x.v === r.v).length > 1 ? "Joint lead" : "";   // the leader needs no label: the gaps below say it
      return `${unit(rows[0].v - r.v)} behind`;
    };
    return `<div class="tl-rows ${small ? "sm" : ""}" id="tlRows">${rows.map((r, k) => `<div class="tl-row ${T.turn && T.turn.ti === r.i && (T.phase === "move" || T.phase === "moved") ? "cur" : ""}" data-row="${r.i}" style="--tc:${tc(r.i)}"><b class="pl">${1 + rows.filter(x => x.v > r.v).length}</b><i class="tl-dot"></i><span class="nmw"><b class="nm">${esc(r.name)}</b>${gap(r, k) ? `<span class="gp">${gap(r, k)}</span>` : ""}</span>${light(r)}${pass(r)}</div>`).join("")}</div>`;
  }
  function liveRows() {                 // redraw the leaderboard and slide rows that changed place
    const old = $("#tlRows"); if (!old) return;
    const before = {}; old.querySelectorAll("[data-row]").forEach(el => before[el.dataset.row] = el.getBoundingClientRect().top);
    old.outerHTML = standings(old.classList.contains("sm"));
    $("#tlRows").querySelectorAll("[data-row]").forEach(el => { const d = before[el.dataset.row] - el.getBoundingClientRect().top; if (d) el.animate([{transform: `translateY(${d}px)`}, {transform: "none"}], {duration: 450, easing: "cubic-bezier(.3,.9,.3,1)"}); });
  }
  function vReady() {
    const t = T.turn, name = teams()[t.ti].name, B = layout(T.cfg.size), tm = T.teams[t.ti];
    const sp = t.special ? `<div class="tl-spec">${discSVG(t.special, 64)}<div><b>${SPECIAL[t.special]}</b><span>${t.special === "surge" ? "Every light counts double this turn." : t.special === "power" ? "Played in the dark: no clock and no answers on screen until the end." : "See the category, then call how many you'll get. Stop at your call. Fall short and go back."}</span></div></div>` : "";
    const where = isRace() ? "" : `Round ${Math.floor((T.turnNo - 1) / nPlay()) + 1}`;
    return stage(`<div class="tl-top">${logo()}</div>
      <div class="tl-ready" style="--tc:${tc(t.ti)}">
        <span class="tl-kick">Next up</span>
        <h1 class="tl-team">${esc(name)}</h1>
        <div class="tl-meta">${chip(t.lv)}${where ? `<span>${where}</span>` : ""}</div>
        ${sp}
      </div>
      ${onlineTeams() && !checkers().length ? `<div class="tl-alert">Nobody's phone is marking <b>${esc(name)}</b> this turn. Get a marker back on, or tick on this laptop (keys 1–0).</div>` : ""}
      ${readyUid() ? `<p class="tl-readyhint">Waiting for <b>${esc((G.live.players[readyUid()] || {}).name || "their marker")}</b> to press Ready on their phone, or press Show the category.</p>` : ""}
      <div class="tl-bottom">${standings(true)}<span class="tl-sp"></span>${isRace() ? "" : `<button type="button" class="tl-btn ghost" id="tlFinish">Finish game</button>`}<button type="button" class="tl-btn" id="tlGo">Show the category${keycap("Space")}</button></div>`, "ready");
  }
  function vShow() {
    const t = T.turn, name = teams()[t.ti].name;
    return stage(`<div class="tl-top">${logo()}</div>
      <div class="tl-show" style="--tc:${tc(t.ti)}">
        <span class="tl-kick"><b style="color:${tc(t.ti)}">${esc(name)}</b> · your category</span>
        <h1 class="tl-bigcat">${esc(t.cat.t)}</h1>${t.cat.s ? `<p class="tl-src big">${esc(t.cat.s)}</p>` : ""}
        <div class="tl-meta">${chip(t.lv)}${t.special ? `<span>${SPECIAL[t.special]}</span>` : ""}</div>
        ${t.passed ? `<p class="tl-passnote"><span class="tl-pass"><i></i>Pass</span>Pass used: here's a new category.</p>` : canPass() && readyUid() ? `<p class="tl-passnote"><span class="tl-pass on"><i></i>Pass</span>Not keen? ${esc(name)} can pass on their phone, once a game.</p>` : ""}
      </div>
      <div class="tl-track"><div class="tl-fill gold tl-showbar" style="animation-duration:${Math.max(500, (t.showEnds || 0) - Date.now())}ms"></div></div>`, "show");
  }
  function vCall() {
    const t = T.turn, name = teams()[t.ti].name, left = Math.max(0, t.callEnds - Date.now());
    return stage(`<div class="tl-callhead">${discSVG("call", 96)}<div><h1>Call it</h1><b style="color:${tc(t.ti)}">${esc(name)}</b></div></div>
      <h2 class="tl-cat">${esc(t.cat.t)} ${chip(t.lv)}</h2>${t.cat.s ? `<p class="tl-src">${esc(t.cat.s)}</p>` : ""}
      <p class="tl-callmsg" id="tlCallMsg">${t.call ? `${esc(name)} call <b>${t.call}</b>` : left ? "How many can you name?" : "Time to call"}</p>
      <div class="tl-track"><div class="tl-fill gold" id="tlCallBar" style="width:${(left / (CALL_MS / 100)).toFixed(1)}%"></div></div>
      <div class="tl-nums">${Array.from({length: 10}, (_, i) => `<button type="button" data-call="${i + 1}" class="${t.call === i + 1 ? "on" : ""}">${i + 1}</button>`).join("")}</div>`, "call");
  }
  function cardsHTML() {
    const t = T.turn, dark = t.special === "power" && T.phase === "play", rest = T.phase === "done";
    return t.cat.a.map((a, i) => {
      const on = t.mask[i], show = on && !dark;
      return `<button type="button" class="tl-card10 ${show ? "on" : ""} ${rest && !on ? "rest" : ""}" data-tick="${i}" style="--c:${RAIN[i]}" aria-label="Answer ${i + 1}">
        <i class="tl-bulb"></i><span class="w">${show || rest ? esc(a) : ""}</span><span class="k">${(i + 1) % 10}</span></button>`;
    }).join("");
  }
  function targetBox() {
    const t = T.turn; if (!t.call) return "";
    const n = got(), dark = t.special === "power" && T.phase === "play";
    return `<div class="tl-target ${n >= t.call && !dark ? "hit" : ""}" id="tlTarget"><span>Call</span><div class="pips">${Array.from({length: t.call}, (_, k) => `<i class="${k < n && !dark ? "on" : ""}"></i>`).join("")}</div><b>${dark ? "?" : n}/${t.call}</b></div>`;
  }
  const moveLabel = w => !isRace() ? (w.n ? `Add ${plural(w.n, "point")}` : "Next team") : w.bonus < 0 ? `Go back ${plural(-w.bonus, "space")}` : `Move ${plural(w.base, "space")}`;
  function vPlay() {
    const t = T.turn, name = teams()[t.ti].name, dark = t.special === "power" && T.phase === "play", done = T.phase === "done";
    const ms = done ? 0 : t.paused ? t.pausedLeft : Math.max(0, t.endsAt - Date.now()), w = worth();
    const right = dark ? `<span class="tl-dark">${discSVG("power", 54)}<b>Power cut</b></span>` : done ? `<span class="tl-clock">${t.ended === "full" || t.ended === "hit" ? "" : "0:00"}</span>` : `<span class="tl-clock ${ms <= 10000 ? "low" : ""} ${t.paused ? "paused" : ""}" id="tlClock">${fmt(ms)}</span>`;
    let foot;
    if (!done) foot = `<div class="tl-track"><div class="tl-fill ${ms <= 10000 ? "low" : ""}" id="tlBar" style="width:${dark ? 100 : (100 * ms / (T.cfg.time * 1000)).toFixed(2)}%"></div></div><button type="button" class="tl-btn ghost sm ${t.paused ? "on" : ""}" id="tlPause">${t.paused ? "Carry on" : "Pause"}${keycap("P")}</button><button type="button" class="tl-btn ghost sm" id="tlEnd">End turn${keycap("E")}</button>`;
    else {
      const head = t.ended === "full" ? `<b class="tl-full">FULL STRING</b>` : t.ended === "hit" ? `<b class="tl-full">CALLED IT</b>` : `<b>${t.ended === "time" ? "Time's up" : "Turn over"}</b>`;
      const sum = isRace() ? `${plural(w.n, "light")}${t.special === "surge" && w.n ? ` · Surge doubles it` : ""}` : `${plural(w.n, "light")}`;
      const btn = moveLabel(w);
      foot = `<div class="tl-sum">${head}<span>${sum}</span></div><button type="button" class="tl-btn" id="tlMove">${btn}${keycap("Space")}</button>`;
    }
    return stage(`<div class="tl-phead"><span class="tl-pteam" style="color:${tc(t.ti)}">${esc(name)}</span>${targetBox()}${right}</div>
      <h2 class="tl-cat">${esc(t.cat.t)} ${chip(t.lv)}${t.special === "surge" ? `<span class="tl-chip surge">Surge ×2</span>` : ""}${t.cat.s ? `<span class="tl-src">${esc(t.cat.s)}</span>` : ""}</h2>
      <div class="tl-cards ${dark ? "dark" : ""} ${t.ended === "full" ? "full" : ""}" id="tlCards">${cardsHTML()}</div>
      <div class="tl-pfoot">${foot}</div>`, `play ${dark ? "dark" : ""}`);
  }
  function legend() {
    const L = k => `<span><svg width="20" height="20" viewBox="-10 -10 20 20"><circle r="8" fill="${LV[k].d}" stroke="${LV[k].c}" stroke-width="3"/></svg>${k === "h" ? "Harder" : "Easier"}</span>`;
    return `<div class="tl-legend">${L("e")}${L("h")}${["surge", "power", "call"].map(k => `<span>${discSVG(k, 24)}${SPECIAL[k]}</span>`).join("")}</div>`;
  }
  function vMove() {
    const t = T.turn, name = teams()[t.ti].name;
    return stage(`<div class="tl-bwrap">
      <div class="tl-bside">
        ${logo("md")}
        <div class="tl-who" style="--tc:${tc(t.ti)}">${esc(name)}</div>
        <div class="tl-mv"><span id="tlMv">${worth().bonus < 0 ? "" : "+" + t.moved}</span></div>
        <div class="tl-bonus" id="tlBonus"></div>
        <div class="tl-land" id="tlLand"></div>
        ${standings()}
        <span class="tl-sp"></span>
        ${legend()}
        <div class="tl-bbtn" id="tlNextWrap"></div>
      </div>
      <div class="tl-bbox">${boardSVG("tlB", t.ti)}</div>
    </div>`, "board");
  }
  function refreshMove() {
    const w = $("#tlNextWrap"); if (!w) return;
    const n = teams()[nextPlay(T.ti)];
    w.innerHTML = T.phase === "moved" ? `<button type="button" class="tl-btn" id="tlNext">${esc(n ? n.name : "Next team")} next${keycap("Space")}</button>` : "";
    const b = $("#tlNext"); if (b) b.onclick = nextTeam;
    liveRows();
  }
  function vWin() {
    const P = placings(), top = P.filter(p => p.place === 1), names = top.map(p => esc(teams()[p.i].name));
    const head = isRace() ? `<span style="color:${tc(T.winner)}">${esc(teams()[T.winner].name)}</span> ${/s$/i.test(teams()[T.winner].name) ? "win" : "wins"}` : P[0].v ? `${top.map(p => `<span style="color:${tc(p.i)}">${esc(teams()[p.i].name)}</span>`).join(" and ")} ${top.length > 1 || /s$/i.test(teams()[top[0].i].name) ? "win" : "wins"}` : "Nobody scored";
    const award = G.podium ? `<div class="tl-award"><span>${T.podDone ? "Podium points added to the leaderboard." : "Podium points go on the overall leaderboard."}</span>${T.podDone ? "" : `<button type="button" class="tl-btn sm" id="tlPodium">See the podium</button>`}</div>` : "";
    const side = `<div class="tl-bside">${logo("md")}<h1 class="tl-winner">${head}</h1>${standings()}${award}<span class="tl-sp"></span>
      <div class="tl-winbtns"><button type="button" class="tl-btn ghost" id="tlDone">Finish Ten Lights</button><button type="button" class="tl-btn" id="tlAgain">Play again</button></div></div>`;
    return stage(isRace() ? `<div class="tl-bwrap">${side}<div class="tl-bbox">${boardSVG("tlB", T.winner)}</div></div>` : `<div class="tl-bwrap pts">${side}</div>`, "board win");
  }
  /* How to play: a full-screen guide in pages, one for each part of the game and each symbol. ← → turn the page. */
  const bulbRow = () => `<div class="tl-gbulbs">${RAIN.map((c, i) => `<i style="--c:${c};--d:${i * 90}ms"></i>`).join("")}</div>`;
  const lvDisc = k => `<svg width="74" height="74" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9.5" fill="${LV[k].d}" stroke="${LV[k].c}" stroke-width="3"/></svg>`;
  const GUIDE = [
    {t: "Name all ten", art: () => bulbRow(), body: () => `<p>Each turn, one team gets a category with <b>ten hidden answers</b>, like <i>On a Christmas dinner plate</i>.</p>
      <p>Shout out as many as you can before the clock runs out. Only answers on the list count.</p>
      <p>Every right answer lights a bulb. Light all ten for a <b class="g">full string</b>.</p>`},
    {t: "Taking a turn", art: () => `<div class="tl-gclock">60<small>s</small></div>`, body: () => `<ol>
      <li>Your marker taps <b>Ready</b> on their phone (or press <b>Show the category</b>). It fills the screen for a few seconds, so you have a moment to think.</li>
      <li>The ten lights come up and the clock starts.</li>
      <li>Shout answers. The marker ticks each right one and its bulb lights up.</li>
      <li>The turn ends when the clock runs out or the host presses <b>End turn</b>.</li></ol>
      <p class="tl-gtip">Someone popped out? Press <b>Pause</b> (or P) to stop the clock.</p>`},
    {t: "The board", art: () => `<div class="tl-gpair">${lvDisc("e")}${lvDisc("h")}</div>`, body: () => `<p>In the race, each light moves your pin <b>one space</b> along the string. First to <b>FINISH</b> wins.</p>
      <p>The space you land on picks your next category:</p>
      <ul class="tl-gkey"><li>${lvDisc("e").replace('width="74" height="74"', 'width="30" height="30"')}<span><b class="lv-e">Blue</b> means an <b>easier</b> category next turn.</span></li>
        <li>${lvDisc("h").replace('width="74" height="74"', 'width="30" height="30"')}<span><b class="lv-h">Red</b> means a <b>harder</b> one.</span></li></ul>
      <p class="tl-gtip">How hard depends on the game's level. <b>Family</b>: blue is Easy, red is Medium. <b>Brainbox</b>: blue is Easy or Medium, red is Hard.</p>`},
    {t: "Surge", art: () => discSVG("surge", 120), body: () => `<p>Land on a Surge and your <b>next turn's lights count double</b>.</p>
      <p class="tl-gex">Get 4 answers, move 8 spaces.</p>`},
    {t: "Power cut", art: () => discSVG("power", 120), body: () => `<p>Land on a Power cut and your next turn is played <b>in the dark</b>: no clock on screen and no answers showing.</p>
      <p>The marker still ticks as you go. When the time's up, the lights come back on one by one.</p>`},
    {t: "Call it", art: () => discSVG("call", 120), body: () => `<p>Land on Call it and, on your next turn, you see the category first, then <b>call how many you'll get</b>, from 1 to 10.</p>
      <p>You get <b>15 seconds</b> to call. The turn <b>stops the moment you reach your call</b>, so you can never score past it.</p>
      <ul class="tl-gkey plain"><li><span><b class="g">Reach it:</b> move that many spaces.</span></li><li><span><b class="lv-h">Fall short:</b> no move forward, and go back by the shortfall.</span></li></ul>
      <p class="tl-gex">Call 6, get 4: back 2. Call 4, name 4: stop and move 4.</p>`},
    {t: "Your pass", art: () => `<span class="tl-pass on big"><i></i>Pass</span>`, body: () => `<p>Every team gets <b>one pass</b> a game.</p>
      <p>When your category comes up, your marker's phone shows the pass. Flick it to swap for a new category of the same kind.</p>
      <p>The leaderboard shows whose pass is still on.</p>`},
    {t: "Marking", art: () => `<div class="tl-gphone"><i></i><i class="on"></i><i class="on"></i><i></i></div>`, body: () => `<p>Answers are marked <b>on phones</b>, so they never show on the big screen. Start a live session and get at least two teams joined.</p>
      <p>Each team picks <b>one marker</b> in setup, and who they mark for (by default the team before them).</p>
      <p>The marker sees the answers as the category goes up and starts ticking when the timer starts. They can pause the clock from their phone.</p>`},
    {t: "Points game", art: () => `<div class="tl-gclock pts">+1</div>`, body: () => `<p>No board: <b>every light is a point</b> on the scoreboard.</p>
      <p>Categories switch between easy and hard each round. Press <b>Finish game</b> on the next-team screen when you're done.</p>`},
  ];
  function RULES() {
    const n = GUIDE.length, k = Math.max(0, Math.min(n - 1, T.rulesPage || 0)), g = GUIDE[k];
    return `<div class="tl-rules" id="tlRulesBox" role="dialog" aria-modal="true" aria-label="How to play Ten Lights">
      <div class="tl-ghead">${logo("md")}<span class="tl-gtitle">How to play</span>${T.phase === "title" || T.phase === "setup" ? `<button type="button" class="tl-btn sm" id="tlGuideGo">Start game</button>` : ""}<button type="button" class="tl-gx" id="tlRulesX" aria-label="Close">${XI}</button></div>
      <div class="tl-gtabs">${GUIDE.map((p, i) => `<button type="button" data-page="${i}" class="${i === k ? "on" : ""}">${p.t}</button>`).join("")}</div>
      <div class="tl-gpage">
        <div class="tl-gart">${g.art()}</div>
        <div class="tl-gtext"><span class="tl-gnum">${k + 1} of ${n}</span><h2>${g.t}</h2>${g.body()}</div>
      </div>
      <div class="tl-gfoot"><button type="button" class="tl-btn ghost" id="tlPrev" ${k ? "" : "disabled"}>←&nbsp; Back</button>
        <div class="tl-gdots">${GUIDE.map((_, i) => `<i class="${i === k ? "on" : ""}"></i>`).join("")}</div>
        ${k < n - 1 ? `<button type="button" class="tl-btn" id="tlNextPg">Next &nbsp;→</button>` : `<button type="button" class="tl-btn" id="tlRulesDone">Let's play</button>`}</div>
    </div>`;
  }

  function render(root) {
    if (!T.cfg) loadCfg();
    if (T.phase !== "title" && T.phase !== "setup" && (!G.teamMode() || teams().length !== T.teams.length)) { stopAll(); T.phase = "setup"; T.turn = null; pushIdle(); }
    const ph = T.phase, onStage = ph !== "title";
    document.body.classList.toggle("tl-on", onStage);
    G.setKey(onKey);
    if (ph === "title" || ph === "setup") {
      const html = (ph === "title" ? vTitle() : vSetup()) + (T.rules ? RULES() : "");
      if (html === T.lastSetup && root.querySelector(ph === "title" ? ".tl-shell" : ".tl-stage")) return;
      T.lastSetup = html; T.built = ""; root.innerHTML = html; wire(root); return;
    }
    T.lastSetup = "";
    const key = `${ph === "moved" ? "move" : ph}|${T.turnNo}|${T.turn && T.turn.passed ? "p" : ""}|${T.endArm}|${T.rules}|${T.awarded ? 1 : 0}|${ph === "call" ? T.turn.call : ""}|${T.turn && T.turn.paused ? 1 : 0}|${T.rulesPage || 0}`;
    if (key === T.built && root.querySelector(".tl-stage")) { refresh(); return; }
    T.built = key;
    const v = {ready: vReady, show: vShow, call: vCall, play: vPlay, done: vPlay, move: vMove, moved: vMove, win: vWin}[ph] || vReady;
    root.innerHTML = v() + (T.rules ? RULES() : "");
    wire(root);
    if (ph === "move" || ph === "moved" || ph === "win") { setBoard("tlB", -1); if (ph === "moved") { refreshMove(); } }
    if (ph === "done") revealDone(root);
  }
  /* Called when nothing structural changed: keep animations running, just bring the numbers up to date. */
  function refresh() {
    const ph = T.phase;
    if (ph === "ready") { const r = $("#tlRows"); if (r) r.outerHTML = standings(true); }
    if (ph === "play" || ph === "done") updCards(-1);
  }
  function updCards(lit) {
    const box = $("#tlCards"); if (!box || !T.turn) return;
    const t = T.turn, dark = t.special === "power" && T.phase === "play";
    box.querySelectorAll("[data-tick]").forEach(el => {
      const i = +el.dataset.tick, on = t.mask[i], show = on && !dark;
      const was = el.classList.contains("on");
      el.classList.toggle("on", show); el.classList.toggle("rest", T.phase === "done" && !on);
      el.querySelector(".w").textContent = show || T.phase === "done" ? t.cat.a[i] : "";
      if (show && !was && i === lit) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
    });
    if (dark && lit >= 0) { box.classList.remove("blip"); void box.offsetWidth; box.classList.add("blip"); }
    const tg = $("#tlTarget"); if (tg) tg.outerHTML = targetBox();
    if (T.phase === "done") { const s = $(".tl-sum span"), b = $("#tlMove"), w = worth(); if (s) s.textContent = `${plural(w.n, "light")}${t.special === "surge" && w.n ? " · Surge doubles it" : ""}`; if (b) b.firstChild.textContent = moveLabel(w); }
  }
  /* After the clock: in a power cut the lights come on one by one; the answers nobody got show faintly. */
  function revealDone(root) {
    const t = T.turn, box = root.querySelector("#tlCards"); if (!box) return;
    if (t.special === "power") {
      box.querySelectorAll("[data-tick]").forEach(el => { el.classList.remove("on", "rest"); el.querySelector(".w").textContent = ""; });
      const lit = t.mask.map((b, i) => b ? i : -1).filter(i => i >= 0);
      lit.forEach((i, k) => later(700 + k * 420, () => { const el = box.querySelector(`[data-tick="${i}"]`); if (el) { el.classList.add("on", "pop"); el.querySelector(".w").textContent = t.cat.a[i]; sfx("light", k); } }));
      later(900 + lit.length * 420, () => box.querySelectorAll("[data-tick]").forEach(el => { const i = +el.dataset.tick; if (!t.mask[i]) { el.classList.add("rest"); el.querySelector(".w").textContent = t.cat.a[i]; } }));
    }
  }
  function wire(root) {
    const on = (id, f) => { const el = root.querySelector("#" + id); if (el) el.onclick = f; };
    on("tlToSetup", intro);
    const tt = root.querySelector(".tl-title");
    if (tt) tt.addEventListener("click", () => { if (T.intro && Date.now() - T.introAt > 300) { clearTimeout(T.introEnd); afterIntro(); } });
    on("tlToPip", () => { T.phase = "title"; T.startArm = 0; location.hash = "#"; });
    on("tlStart", () => { const out = withPlayers().length >= 2 ? teams().length - withPlayers().length : 0; if (out && !T.startArm) { T.startArm = 1; G.rerender(); return; } newGame(); });
    on("tlStartGo", newGame); on("tlStartBack", () => { T.startArm = 0; G.rerender(); });
    on("tlGuideGo", () => { T.rules = false; T.phase = "setup"; G.rerender(); });
    on("tlGo", showCategory); on("tlEnd", () => endTurn("host")); on("tlPause", togglePause); on("tlMove", move);
    on("tlFinish", finishPoints); on("tlAgain", newGame); on("tlDone", quit); on("tlPodium", showPodium);
    on("tlRules", () => { T.rules = true; T.rulesPage = 0; G.rerender(); });
    const closeRules = () => { T.rules = false; G.rerender(); };
    on("tlRulesX", closeRules); on("tlRulesDone", closeRules);
    on("tlPrev", () => turnPage(-1)); on("tlNextPg", () => turnPage(1));
    root.querySelectorAll("[data-page]").forEach(b => b.onclick = () => { T.rulesPage = +b.dataset.page; G.rerender(); });
    on("tlExit", () => {
      if (T.phase === "setup") { T.phase = "title"; T.startArm = 0; G.rerender(); return; }
      if (T.endArm || T.phase === "win") { T.endArm = 0; quit(); return; }
      T.endArm = 1; G.rerender(); later(3000, () => { if (T.endArm) { T.endArm = 0; G.rerender(); } });
    });
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; T.cfg[k] = k === "time" ? +v : v; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-marker]").forEach(sel => sel.onchange = () => { T.cfg.markers = {...(T.cfg.markers || {}), [sel.dataset.marker]: sel.value}; saveCfg(); push(); G.rerender(); });
    root.querySelectorAll("[data-markfor]").forEach(sel => sel.onchange = () => { T.cfg.markFor = {...(T.cfg.markFor || {}), [sel.dataset.markfor]: sel.value}; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-call]").forEach(b => b.onclick = () => makeCall(+b.dataset.call));
    const cards = root.querySelector("#tlCards");
    if (cards) cards.onclick = e => { const c = e.target.closest("[data-tick]"); if (c && T.turn) setTick(+c.dataset.tick, !T.turn.mask[+c.dataset.tick]); };
  }
  function turnPage(d) { T.rulesPage = Math.max(0, Math.min(GUIDE.length - 1, (T.rulesPage || 0) + d)); G.rerender(); }
  function onKey(e) {
    const k = e.key, go = f => { e.preventDefault(); f(); };
    if (T.intro && T.phase === "title" && k !== " " && k !== "Enter") return go(() => { clearTimeout(T.introEnd); afterIntro(); });
    if (T.rules) {
      if (k === "ArrowRight" || k === "PageDown" || k === " ") return go(() => (T.rulesPage || 0) < GUIDE.length - 1 ? turnPage(1) : (T.rules = false, G.rerender()));
      if (k === "ArrowLeft" || k === "PageUp") return go(() => turnPage(-1));
      if (k === "Escape" || k === "Enter") go(() => { T.rules = false; G.rerender(); });
      return;
    }
    if (k === "Escape" && T.endArm) return go(() => { T.endArm = 0; G.rerender(); });
    if (k === "Escape" && T.phase === "setup") return go(() => { if (T.startArm) T.startArm = 0; else T.phase = "title"; G.rerender(); });
    const ph = T.phase;
    if (k === " " || k === "Enter") {
      if (ph === "title") return go(() => T.intro ? (clearTimeout(T.introEnd), afterIntro()) : intro());
      if (ph === "ready") return go(showCategory);
      if (ph === "done") return go(move);
      if (ph === "moved") return go(nextTeam);
      if (ph === "play") return e.preventDefault();
      return;
    }
    if (/^[0-9]$/.test(k) && (ph === "play" || ph === "done")) { const i = (+k + 9) % 10; return go(() => setTick(i, !T.turn.mask[i])); }
    if (/^[0-9]$/.test(k) && ph === "call") return go(() => makeCall(+k || 10));
    if ((k === "e" || k === "E") && ph === "play") return go(() => endTurn("host"));
    if ((k === "p" || k === "P") && ph === "play") return go(togglePause);
    if ((k === "x" || k === "X") && ph === "show") return go(usePass);
  }

  window.TenLights = {
    init(api) { G = api; },
    render(root) { render(root); },
    leave,
    onPlayers() { if (G && G.isCurrent() && (T.phase === "setup")) G.rerender(); if (T.turn && T.phase !== "title" && T.phase !== "setup") push(); },
    _T: T, _layout: layout, _draw: draw, _usePass: () => usePass(),
  };
})();
