/* Monkey Blast · the whole night on the board.
   One illustrated world (world.js): Gizmo's workshop, the stage and the Arena-o-Matic. The title, lobby, how to play,
   arena spin, intro, round (game.js) and result all happen in it, with the camera moving between the sets.

   BlastShow.mount(el, host) builds the board inside el. host connects it to the phones:
     host.onPlayers(cb)   cb({uid: {name, online, avatar}}) whenever the room changes; avatar carries the controller
     host.setState(obj)   what the phones should show (obj.phase, ...); game: "blast" is added here
     host.kick(uid)       optional
     host.join()          {code, url} for the join tab, or null
     host.award(uid, n)   optional: points on the Pip scoreboard
     host.exit()          leave Monkey Blast */
(function () {
  "use strict";
  const {make, Rig, render, TEAMS, ORDER, SPECIES} = MB, OL = "#2A1810", SUN = "#FFC83D", RED = "#F2373F";
  const W = 1280, H = 720, GY = World.GY;
  const clamp = u => Math.max(0, Math.min(1, u)), lerp = (a, b, u) => a + (b - a) * u;
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, eob = u => { const k = 1.70158, v = u - 1; return 1 + (k + 1) * v * v * v + k * v * v; };
  const hsh = (i, j) => { let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ARENA_KEYS = ["lab", "frost", "temple"];
  const ARENA_NAME = {lab: "Gizmo's Lab", frost: "Frostbite Peaks", temple: "Temple Trouble"};
  const LEVELS = [["beginner", "Gentle"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]];

  /* ---------- the phone's controller string (the phone writes it on its own player entry) ----------
     "monkey|move|bombs|booms|specials|ready": move is 0..8 = (x+1)*3+(y+1), 4 = still. The three presses are counters,
     so a press is never lost or repeated. js/blast-phone.js writes the same format. */
  function decode(s) {
    const [m, d, b, r, x, rd] = String(s || "").split("|"), n = parseInt(d, 10), ok = n >= 0 && n <= 8;
    return {monkey: SPECIES[m] ? m : "", ix: ok ? Math.floor(n / 3) - 1 : 0, iy: ok ? (n % 3) - 1 : 0, bombs: +b || 0, det: +r || 0, sp: +x || 0, rd: rd === "1"};
  }

  /* ---------- drawing helpers: the house style ---------- */
  let c = null;
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function word(txt, x, y, size, fill, ow, align = "left") {
    c.font = `${size}px "Lilita One"`; c.textAlign = align; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.miterLimit = 2;
    c.lineWidth = ow; c.strokeStyle = OL; c.fillStyle = OL; c.strokeText(txt, x, y + size * .08); c.fillText(txt, x, y + size * .08); c.strokeText(txt, x, y); c.fillStyle = fill; c.fillText(txt, x, y);
  }
  function text(s, x, y, size, col, align = "left", weight = 800) { c.font = `${weight} ${size}px Nunito,sans-serif`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x, y); }
  function fitWord(s, max, size) { c.font = `${size}px "Lilita One"`; while (size > 12 && c.measureText(s).width > max) { size -= 1; c.font = `${size}px "Lilita One"`; } return size; }
  function logo(x, y, k) { word("MONKEY", x, y, 96 * k, "#fff", 18 * k); word("BLAST", x - 3 * k, y + 112 * k, 140 * k, RED, 22 * k); }
  function board(x, y, w, h, r = 10) {
    rr(x, y + 5, w, h, r); c.fillStyle = "rgba(0,0,0,.35)"; c.fill();
    rr(x, y, w, h, r); c.fillStyle = World.tone("#8A5A33"); c.fill();
    c.save(); c.clip(); c.strokeStyle = World.tone("#5E3B20"); c.lineWidth = 2.5; for (let py = y + 26; py < y + h; py += 26) { c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); }
    c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(x, y, w, 5); c.restore();
    rr(x, y, w, h, r); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke();
    c.fillStyle = World.tone("#3A2416"); for (const [a, b] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]]) { c.beginPath(); c.arc(a, b, 2.8, 0, 7); c.fill(); }
  }
  function plate(x, y, w, h) {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#F0C46A"); g.addColorStop(1, "#B98632");
    rr(x, y, w, h, 8); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    rr(x + 4, y + 4, w - 8, h - 8, 5); c.lineWidth = 1.5; c.strokeStyle = "rgba(42,24,16,.35)"; c.stroke();
    c.fillStyle = "rgba(42,24,16,.55)"; for (const a of [x + 9, x + w - 9]) { c.beginPath(); c.arc(a, y + h / 2, 2.4, 0, 7); c.fill(); }
  }
  function chalk(s, x, y, size, align = "left", a = .92) { c.font = `800 ${size}px Nunito,sans-serif`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = `rgba(244,241,232,${a})`; c.fillText(s, x, y); }
  function chalkboard(x, y, w, h) { rr(x, y, w, h, 8); c.fillStyle = World.tone("#7E5330"); c.fill(); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke(); rr(x + 9, y + 9, w - 18, h - 18, 4); c.fillStyle = "#2D3A33"; c.fill(); c.lineWidth = 2; c.stroke();
    c.fillStyle = "rgba(255,255,255,.04)"; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + w * (.2 + i * .15), y + h * (.3 + (i % 2) * .35), 40, 14, -.3, 0, 7); c.fill(); } }
  const rig = (id, team, o = {}) => { const r = new Rig(make(id, TEAMS[team][1]), o); r.t = Math.random() * 3; return r; };
  function portrait(r, x, y, R, col) { c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = col; c.fill(); c.clip(); const s = R / 24 * .33; render(c, r, x, y + 150 * s, s); c.restore(); c.beginPath(); c.arc(x, y, R, 0, 7); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); }
  function spotCone(x, top, y, w, a) {
    c.save(); c.globalCompositeOperation = "lighter";
    const g = c.createLinearGradient(0, top, 0, y); g.addColorStop(0, `rgba(255,236,200,${a})`); g.addColorStop(1, `rgba(255,236,200,${a * .3})`); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 18, top); c.lineTo(x + 18, top); c.lineTo(x + w, y); c.lineTo(x - w, y); c.closePath(); c.fill();
    const p = c.createRadialGradient(x, y, 4, x, y, w * 1.2); p.addColorStop(0, `rgba(255,236,200,${a * 1.4})`); p.addColorStop(1, "rgba(255,236,200,0)"); c.fillStyle = p; c.beginPath(); c.ellipse(x, y, w * 1.2, w * .28, 0, 0, 7); c.fill(); c.restore();
  }
  function crate(x, y, s = 1) { const w = 70 * s; rr(x, y - w, w, w, 4); c.fillStyle = World.tone("#C9945A"); c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.beginPath(); c.moveTo(x + 6 * s, y - w + 6 * s); c.lineTo(x + w - 6 * s, y - 6 * s); c.strokeStyle = World.tone("#7E5330"); c.stroke(); }
  function button(x, y, w, h, label, col, dark, press, size = 24) {
    c.fillStyle = OL; rr(x, y + 10, w, h, h / 2); c.fill(); rr(x, y + 4 + press, w, h, h / 2); c.fillStyle = dark; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    rr(x, y + press, w, h - 2, h / 2); c.fillStyle = col; c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.25)"; rr(x + 14, y + 4 + press, w - 28, 7, 4); c.fill();
    c.font = `${size}px "Lilita One"`; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(label, x + w / 2, y + h / 2 + size * .36 + press - 1);
  }
  function medalIcon(x, y, kind) {
    c.beginPath(); c.arc(x, y, 24, 0, 7); c.fillStyle = "#F0C46A"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.save(); c.translate(x, y); c.fillStyle = OL; c.strokeStyle = OL; c.lineWidth = 3; c.lineCap = "round";
    if (kind === "kos") { c.beginPath(); c.arc(-1, 3, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(4, -5); c.quadraticCurveTo(8, -12, 12, -10); c.stroke(); }
    if (kind === "crates") { c.strokeRect(-9, -9, 18, 18); c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.stroke(); }
    if (kind === "picks") { c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .8; c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11 + 1); } c.closePath(); c.fill(); }
    c.restore();
  }
  function hint(s, x, y, a = 1) { c.save(); c.globalAlpha = a; c.font = "800 15px Nunito,sans-serif"; const w = c.measureText(s).width + 28; rr(x - w / 2, y - 20, w, 30, 15); c.fillStyle = "rgba(10,8,20,.55)"; c.fill(); text(s, x, y, 15, "rgba(255,244,220,.9)", "center", 800); c.restore(); }

  /* ================= the session ================= */
  const S = {
    scene: "title", k: 0, pan: null, flash: 0, fade: 0,
    players: {}, pads: {}, seen: {},
    seats: [null, null, null, null, null, null],     // {uid, name, monkey, cpu}
    cfg: {cpus: 1, level: "medium", arena: "random"},
    wins: {}, played: 0, lastArena: null, arena: "lab",
    roster: [], result: null, auto: -1, escArm: 0, joinOpen: 0, joinTarget: 0, toast: null,
  };
  try { Object.assign(S.cfg, JSON.parse(localStorage.getItem("mb-cfg") || "{}")); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem("mb-cfg", JSON.stringify(S.cfg)); } catch (e) {} };
  let host = null;
  const phones = () => Object.entries(S.players).filter(([, p]) => p && p.online !== false).sort((a, b) => (a[1].joined || 0) - (b[1].joined || 0));
  const humansSeated = () => S.seats.filter(s => s && !s.cpu);
  const seatOf = uid => S.seats.findIndex(s => s && s.uid === uid);

  /* seats: a phone that taps "I'm ready" takes the first free seat (its colour), with its monkey if nobody has it */
  function reseat(between) {
    for (let i = 0; i < 6; i++) { const s = S.seats[i]; if (!s || s.cpu) continue;
      const p = S.players[s.uid], pad = S.pads[s.uid];
      if (!p || (!between && p.online === false) || !pad || !pad.rd) S.seats[i] = null; }
    for (const [uid] of phones()) { const pad = S.pads[uid]; if (!pad || !pad.rd || seatOf(uid) >= 0) continue;
      const free = S.seats.findIndex(s => !s || s.cpu); if (free < 0) break;
      S.seats[free] = {uid, name: S.players[uid].name || "Player", monkey: "", cpu: false}; }
    // monkeys: each seat keeps the one its phone picked, unless an earlier seat has it
    const used = new Set();
    S.seats.forEach(s => { if (!s || s.cpu) return; const want = (S.pads[s.uid] || {}).monkey; s.name = (S.players[s.uid] || {}).name || s.name;
      s.monkey = want && !used.has(want) ? want : (s.monkey && !used.has(s.monkey) ? s.monkey : ORDER.find(m => !used.has(m))); used.add(s.monkey); });
    fillCpus(used);
  }
  function fillCpus(used) {
    used = used || new Set(S.seats.filter(s => s && !s.cpu).map(s => s.monkey));
    const want = Math.max(0, Math.min(S.cfg.cpus, 6 - humansSeated().length)); let have = 0;
    for (let i = 0; i < 6; i++) { const s = S.seats[i]; if (s && s.cpu) { if (have < want && !used.has(s.monkey)) { have++; used.add(s.monkey); } else S.seats[i] = null; } }
    for (let i = 0; i < 6 && have < want; i++) if (!S.seats[i]) { const m = ORDER.filter(x => !used.has(x))[(hsh(i, S.played + 3) % Math.max(1, ORDER.length - used.size))] || ORDER.find(x => !used.has(x));
      used.add(m); S.seats[i] = {uid: "cpu:" + m, name: SPECIES[m].name, monkey: m, cpu: true}; have++; }
  }
  function onPlayers(p) {
    S.players = p || {};
    for (const [uid, q] of Object.entries(S.players)) if (q) S.pads[uid] = decode(q.avatar);
    if (S.scene === "title" || S.scene === "lobby") reseat(false);
    else S.seats.forEach((s, i) => { if (s && !s.cpu && !S.players[s.uid] && S.scene !== "round") S.seats[i] = null; });   // removed from the room
    titleNames();
  }

  /* ================= Gizmo ================= */
  const giz = rig("gizmo", 0, {view: "front"});
  const handAt = (r, x, y, s, side = "aR") => { const p = r.lastPose; return p && p[side]._x != null ? {x: x + p[side]._x * s, y: y + p[side]._y * s} : null; };

  /* ---------- the title: Gizmo at work in the workshop ---------- */
  const SPOT = {bench: {x: 290, y: 560, s: .7}, out: {x: 500, y: 600, s: .78}, centre: {x: 640, y: 600, s: .8}, board: {x: 880, y: 600, s: .78}, aside: {x: 790, y: 600, s: .78}};
  const BOARD = {x: 930, y: 392, w: 210, h: 176, line: i => 452 + i * 19};
  const G = {x: 290, y: 556, s: .78, plan: [], step: null, at: "bench", written: [], writing: null, trips: 0, idle: 0};
  function titleNames() {
    const ns = phones().map(([, p]) => p.name || "Player");
    G.want = ns.slice(0, 5); G.more = Math.max(0, ns.length - 5);
  }
  const unwritten = () => (G.want || []).filter(n => !G.written.includes(n));
  function walkTo(dest) { const at = G.pat, pts = []; if (at === "bench" && dest !== SPOT.bench) pts.push(SPOT.out); if (dest === SPOT.bench && at !== "bench") pts.push(SPOT.out); pts.push(dest);
    const name = Object.keys(SPOT).find(k => SPOT[k] === dest); for (const p of pts) G.plan.push({type: "walk", to: p}); G.plan.push({type: "arrive", at: name}); G.pat = name; }
  function planTitle() {
    G.pat = G.at;
    if (unwritten().length) { if (G.at !== "board") walkTo(SPOT.board); for (const n of unwritten()) G.plan.push({type: "write", name: n}); walkTo(SPOT.aside); G.plan.push({type: "anim", anim: "wave", d: 1.8, view: "front"}); return; }
    if (G.at !== "bench") { G.plan.push({type: "anim", anim: "idle", d: 1.2 + Math.random() * 2, view: "front"}); walkTo(SPOT.bench); return; }
    G.idle++;
    if (G.idle % 7 === 6) { walkTo(SPOT.centre); G.plan.push({type: "anim", anim: "wave", d: 2.2, view: "front"}); G.plan.push({type: "anim", anim: "idle", d: .8, view: "front"}); return; }
    G.plan.push({type: "anim", anim: "tinker", d: 3.6 + Math.random() * 3, view: "front"});
    const extra = [["inspect", 3.6], ["phew", 2.2], ["tinker", 2.5], ["inspect", 3.6], ["wave", 1.8]][G.idle % 5];
    G.plan.push({type: "anim", anim: extra[0], d: extra[1], view: "front"});
  }
  function titleTick(dt) {
    if (!G.step) { if (!G.plan.length) planTitle(); G.step = G.plan.shift(); G.st = 0; const s = G.step;
      if (s.type === "anim") { giz.view = s.view || "front"; giz.set(s.anim); giz.t = 0; }
      if (s.type === "walk") { G.from = {x: G.x, y: G.y, s: G.s}; giz.view = "side"; giz.face = s.to.x >= G.x ? 1 : -1; giz.set("walk"); }
      if (s.type === "write") { const i = G.written.length; G.writing = {name: s.name, line: i, p: 0, d: .7 + s.name.length * .09}; giz.view = "side"; giz.face = 1; giz.set("write"); }
      if (s.type === "arrive") { G.at = s.at; G.step = null; return; } }
    const s = G.step; G.st += dt;
    if (s.type === "anim") { if (G.st >= s.d) G.step = null; if (unwritten().length && s.anim === "tinker" && G.st > 1) G.step = null; }
    else if (s.type === "walk") {
      const dx = s.to.x - G.x, sp = MB.walkSpeed(G.s), mv = Math.sign(dx) * Math.min(Math.abs(dx), sp * dt), span = Math.abs(s.to.x - G.from.x) || 1;
      G.x += mv; const u = 1 - Math.abs(s.to.x - G.x) / span; G.y = lerp(G.from.y, s.to.y, u); G.s = lerp(G.from.s, s.to.s, u);
      if (Math.abs(s.to.x - G.x) < .5) { G.x = s.to.x; G.y = s.to.y; G.s = s.to.s; G.step = null; } }
    else if (s.type === "write") {
      const w = G.writing; w.p = Math.min(1, w.p + dt / w.d);
      c.font = "800 16px Nunito,sans-serif"; const nw = c.measureText(w.name).width, tx = BOARD.x + 26 + nw * w.p, ty = BOARD.line(w.line) - 6;
      // keep the hand on the chalk: the body shuffles along as the name grows
      const sh = G.y - 128 * G.s; giz.writeDY = (ty - sh) / G.s;
      const hd = handAt(giz, G.x, G.y, G.s); if (hd) { const e = tx - hd.x; G.x += e * Math.min(1, dt * 9); giz.shuffle = Math.abs(e) > 1; }
      if (w.p >= 1 && G.st > w.d + .25) { G.written.push(w.name); G.writing = null; G.step = null; } }
    giz.update(dt);
  }
  function titleBoard() {
    const {x, y, w, h} = BOARD;
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x + w / 2, GY + 4, w * .62, 9, 0, 0, 7); c.fill();
    c.strokeStyle = OL; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(x + 18, y + h - 10); c.lineTo(x + 2, GY); c.moveTo(x + w - 18, y + h - 10); c.lineTo(x + w - 2, GY); c.stroke(); c.strokeStyle = World.tone("#7E5330"); c.lineWidth = 5; c.stroke();
    chalkboard(x, y, w, h);
    chalk("Tonight", x + w / 2, y + 36, 21, "center"); c.strokeStyle = "rgba(244,241,232,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 44, y + 44); c.lineTo(x + w - 44, y + 42); c.stroke();
    c.save(); c.beginPath(); c.rect(x + 9, y + 9, w - 18, h - 18); c.clip();
    G.written.forEach((n, i) => chalk(n, x + 26, BOARD.line(i), 17));
    if (G.writing) { const wr = G.writing; c.font = "800 16px Nunito,sans-serif"; const nw = c.measureText(wr.name).width; c.save(); c.beginPath(); c.rect(x + 20, BOARD.line(wr.line) - 20, 6 + nw * wr.p, 26); c.clip(); chalk(wr.name, x + 26, BOARD.line(wr.line), 17); c.restore(); }
    if (!G.written.length && !G.writing) chalk("Waiting for players…", x + w / 2, BOARD.line(1), 14, "center", .5 + .2 * Math.sin(TT * 2));
    if (G.more && G.written.length >= 5) chalk(`and ${G.more} more`, x + 26, BOARD.line(5), 14, "left", .7);
    c.restore();
  }
  const gizDraw = () => render(c, giz, G.x, G.y, G.s);
  const sTitle = {
    cam: {x: 640, y: 360, z: 1},
    world: k => {
      const hideBomb = giz.anim === "inspect" && giz.t > .5 && giz.t < 3.2, behind = G.y < 590;
      return {bench: !hideBomb, atBench: behind ? () => gizDraw() : null, front: () => { titleBoard(); if (!behind) gizDraw(); }};
    },
    draw(t, dt, k, a) {
      c.save(); c.globalAlpha = a; logo(64, 118, .95);
      const p = phones().length, b = .5 + .5 * Math.sin(t * 3);
      const msg = p ? "Press Enter or click to choose who's playing" : "Players join on their phones in Pip";
      hint(msg, 640, 690, .75 + .25 * b);
      c.restore();
    },
    key(e) { if (e.key === "Enter" || e.key === " ") { go("lobby"); return true; } },
    click() { go("lobby"); },
    phone: () => Object.assign(seatInfo(), {phase: "title"}),
  };

  /* ---------- the lobby: the stage ---------- */
  const seatRigs = {};
  const seatRig = s => { const k = s.monkey + "|" + S.seats.indexOf(s); return seatRigs[k] || (seatRigs[k] = rig(s.monkey, S.seats.indexOf(s), {fid: true, turn: .12})); };
  const drop = {};
  function lobbyFront(k) {
    S.seats.forEach((s, i) => { if (s) spotCone(World.SEATX(i), 236, 512, 92, (s.cpu ? .08 : .13) + .02 * Math.sin(k * 2 + i)); });
    S.seats.forEach((s, i) => {
      const x = World.SEATX(i);
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x, 538, 80, 9, 0, 0, 7); c.fill();
      rr(x - 74, 512, 148, 22, [0, 0, 16, 16]); c.fillStyle = World.tone("#4A4256"); c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
      c.beginPath(); c.ellipse(x, 512, 74, 15, 0, 0, 7); c.fillStyle = World.tone("#6A6078"); c.fill(); c.stroke();
      c.save(); c.beginPath(); c.ellipse(x, 512, 58, 10, 0, 0, 7); if (s) { c.strokeStyle = TEAMS[i][1]; c.lineWidth = 5; c.shadowColor = TEAMS[i][1]; c.shadowBlur = 14; } else { c.setLineDash([6, 6]); c.strokeStyle = "rgba(255,244,220,.22)"; c.lineWidth = 2; } c.stroke(); c.restore();
      plate(x - 78, 560, 156, 36);
      if (s) { const nm = s.cpu ? s.name + " (CPU)" : s.name, fs = fitWord(nm, 112, 19); c.textAlign = "center"; c.fillStyle = "#3A2416"; c.fillText(nm, x - 6, 584);
        const on = s.cpu || (S.players[s.uid] && S.players[s.uid].online !== false); c.beginPath(); c.arc(x + 58, 578, 7, 0, 7); c.fillStyle = on ? "#3BE07A" : "#5A3A2A"; c.fill(); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
        const key = s.uid + s.monkey; drop[key] = Math.min(1, (drop[key] || 0) + 1 / 60 / .35); const d = eob(drop[key]), r = seatRig(s); r.update(1 / 60);
        c.save(); c.globalAlpha = Math.min(1, drop[key] * 2) * (s.cpu ? .92 : 1); render(c, r, x, 516 - (1 - d) * 60, .5); c.restore(); }
      else { text("Free spot", x, 583, 14, "rgba(58,36,22,.6)", "center", 800); }
    });
  }
  const BAR = {};
  function lobbyBar(k) {
    board(40, 632, 1200, 70, 12); let x = 64; const items = [];
    const seg = (key, label, value, extra) => { text(label, x, 675, 16, "rgba(255,244,220,.75)", "left", 800); c.font = "800 16px Nunito,sans-serif"; const lw = c.measureText(label).width;
      c.font = '22px "Lilita One"'; const vw = c.measureText(value).width, bx = x + lw + 8; rr(bx - 6, 650, vw + 12 + (extra || 0), 36, 9); c.fillStyle = "rgba(10,8,20,.28)"; c.fill();
      word(value, bx, 677, 22, "#FFF4DC", 5); BAR[key] = {x: bx - 6, y: 646, w: vw + 12 + (extra || 0), h: 44}; x = bx + vw + 18 + (extra || 0) + 26; };
    seg("cpus", "Computer monkeys", String(S.cfg.cpus)); seg("level", "Level", LEVELS.find(l => l[0] === S.cfg.level)[1]); seg("arena", "Arena", S.cfg.arena === "random" ? "Random" : ARENA_NAME[S.cfg.arena]);
    const ph = phones().length, rd = humansSeated().length;
    text(ph ? `${rd} of ${ph} phone${ph === 1 ? "" : "s"} ready` : "No phones yet", 974, 675, 17, "rgba(255,244,220,.85)", "right", 800);
    const label = S.auto >= 0 ? `Starting ${Math.ceil(S.auto)}` : "Start", ok = S.seats.filter(Boolean).length >= 1;
    c.save(); if (!ok) c.globalAlpha *= .5; button(996, 636, 208, 32, label, RED, "#A51F25", S.press > 0 ? 4 : 0); c.restore();
    BAR.start = {x: 990, y: 630, w: 220, h: 56};
  }
  function joinTab(k) {
    const info = host && host.join && host.join(); if (!info) return;
    S.joinOpen += (S.joinTarget - S.joinOpen) * .18; const o = S.joinOpen, px = 1280 - 34 - o * 316;
    if (o > .02) { board(px + 34, 196, 316, 262, 12); const q = qrFor(info.url); if (q) { c.fillStyle = "#FFF8EA"; rr(px + 54, 216, 132, 132, 8); c.fill(); c.drawImage(q, px + 60, 222, 120, 120); }
      text("Late?", px + 200, 240, 22, "#FFF4DC", "left", 900); text("Scan this, or", px + 200, 266, 15, "rgba(255,244,220,.85)", "left", 700); text("open Pip and", px + 200, 286, 15, "rgba(255,244,220,.85)", "left", 700); text("type the code", px + 200, 306, 15, "rgba(255,244,220,.85)", "left", 700);
      word(info.code, px + 56, 412, 52, SUN, 8); text(String(info.url).replace(/^https?:\/\//, "").replace(/\?.*$/, ""), px + 56, 440, 13, "rgba(255,244,220,.75)", "left", 800); }
    c.save(); rr(px, 280, 40, 92, [12, 0, 0, 12]); c.fillStyle = "#C8963E"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.translate(px + 20, 326); c.fillStyle = OL; c.beginPath(); if (o < .5) { c.moveTo(4, -32); c.lineTo(-5, -26); c.lineTo(4, -20); } else { c.moveTo(-4, -32); c.lineTo(5, -26); c.lineTo(-4, -20); } c.fill();
    c.rotate(-Math.PI / 2); c.font = "900 13px Nunito,sans-serif"; c.textAlign = "center"; c.fillText("JOIN", -6, 5); c.restore();
    BAR.join = {x: px - 4, y: 272, w: 50, h: 108};
  }
  let qrCache = {url: null, cv: null};
  function qrFor(url) {
    if (qrCache.url === url) return qrCache.cv; qrCache = {url, cv: null};
    if (!window.QRCode) return null;
    try { const d = document.createElement("div"); new QRCode(d, {text: url, width: 240, height: 240, colorDark: OL, colorLight: "#FFF8EA", correctLevel: QRCode.CorrectLevel.M}); qrCache.cv = d.querySelector("canvas"); } catch (e) {}
    return qrCache.cv;
  }
  const inBox = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  function seatInfo() { const taken = {}, seats = {}; S.seats.forEach((s, i) => { if (!s) return; taken[s.monkey] = i; if (!s.cpu) seats[s.uid] = i; });
    return {taken, seats, full: S.seats.filter(s => s && !s.cpu).length >= 6}; }
  function canStart() { return S.seats.some(Boolean); }
  function startNight() {
    if (S.scene !== "lobby" || S.press > 0) return;
    if (!canStart()) { toast("Pick a monkey on a phone and tap I'm ready, or add a computer monkey"); return; }
    if (S.seats.filter(Boolean).length < 2) { S.cfg.cpus = Math.max(1, S.cfg.cpus); saveCfg(); fillCpus(); }
    S.press = .25; S.auto = -1;
    setTimeout(() => go(S.played === 0 ? "how" : "spin"), 250);
  }
  const sLobby = {
    cam: {x: 1920, y: 360, z: 1},
    enter() { reseat(false); S.joinTarget = 0; },
    tick(dt) {
      S.press = Math.max(0, (S.press || 0) - dt);
      // everyone with a phone is ready: count down and go, unless the host starts it first
      const ph = phones().length, rd = humansSeated().length, full = S.seats.every(Boolean);
      if (rd >= 1 && (rd >= ph || full)) { if (S.auto < 0) S.auto = 5.99; S.auto -= dt; if (S.auto <= 0) { S.auto = -1; startNight(); } } else S.auto = -1;
    },
    world: k => ({sign: "WHO'S PLAYING?", lit: S.seats.map(Boolean), beat: true, front: () => lobbyFront(k)}),
    draw(t, dt, k, a) { c.save(); c.globalAlpha = a; lobbyBar(k);
      if (!humansSeated().length) hint("Pick a monkey on your phone and tap I'm ready", 1920 - 1920 + 640, 616, .8 + .2 * Math.sin(t * 3));
      joinTab(k); c.restore(); },
    key(e) {
      if (e.key === "Enter") { startNight(); return true; }
      if (e.key === "j" || e.key === "J") { S.joinTarget = S.joinTarget ? 0 : 1; return true; }
      if (e.key === "+" || e.key === "=") { S.cfg.cpus = Math.min(5, S.cfg.cpus + 1); saveCfg(); fillCpus(); return true; }
      if (e.key === "-") { S.cfg.cpus = Math.max(0, S.cfg.cpus - 1); saveCfg(); fillCpus(); return true; }
    },
    click(x, y) {
      if (inBox(BAR.join, x, y)) { S.joinTarget = S.joinTarget ? 0 : 1; return; }
      if (inBox(BAR.start, x, y)) { startNight(); return; }
      if (inBox(BAR.cpus, x, y)) { S.cfg.cpus = (S.cfg.cpus + 1) % 6; saveCfg(); fillCpus(); return; }
      if (inBox(BAR.level, x, y)) { const i = LEVELS.findIndex(l => l[0] === S.cfg.level); S.cfg.level = LEVELS[(i + 1) % LEVELS.length][0]; saveCfg(); return; }
      if (inBox(BAR.arena, x, y)) { const o = ["random", ...ARENA_KEYS], i = o.indexOf(S.cfg.arena); S.cfg.arena = o[(i + 1) % o.length]; saveCfg(); return; }
      if (S.joinTarget) S.joinTarget = 0;
    },
    phone: () => Object.assign(seatInfo(), {phase: "lobby", auto: S.auto >= 0 ? Math.ceil(S.auto) : null}),
  };

  /* ---------- how to play: Gizmo's blueprint ---------- */
  const CX0 = 5, CY0 = 4;
  function baseMap() { const m = []; for (let y = 0; y < 11; y++) { const r = []; for (let x = 0; x < 17; x++) r.push(x === 0 || y === 0 || x === 16 || y === 10 || (x % 2 === 0 && y % 2 === 0) ? 1 : 0); m.push(r); } return m; }
  function along(path, d) { for (let i = 0; i < path.length - 1; i++) { const [ax, ay] = path[i], [bx, by] = path[i + 1], len = Math.abs(bx - ax) + Math.abs(by - ay); if (d <= len) { const u = d / len; return {x: lerp(ax, bx, u), y: lerp(ay, by, u), dx: Math.sign(bx - ax), dy: Math.sign(by - ay)}; } d -= len; } const [x, y] = path[path.length - 1]; return {x, y, dx: 0, dy: 0}; }
  function face(r, dx, dy) { if (dy > 0) r.view = "front"; else if (dy < 0) r.view = "back"; else if (dx) { r.view = "side"; r.face = dx < 0 ? -1 : 1; } }
  function bombDraw(P, x, y, team, ring, remote, t) {
    const cx = P.OX + (x + .5) * P.T, cy = P.OY + (y + .5) * P.T;
    if (ring) { c.beginPath(); c.arc(cx, cy, P.T * .62 + 4 * Math.sin(t * 12), 0, 7); c.lineWidth = 4; c.strokeStyle = "rgba(255,70,60,.85)"; c.stroke(); }
    c.beginPath(); c.ellipse(cx, cy + 15, 17, 5.5, 0, 0, 7); c.fillStyle = "rgba(0,0,0,.3)"; c.fill(); c.beginPath(); c.ellipse(cx, cy + 15, 15, 4.5, 0, 0, 7); c.lineWidth = 2.5; c.strokeStyle = TEAMS[team][1]; c.stroke();
    MB.drawBomb(c, cx, cy, P.T / 80 * (ring ? 1.15 : 1), !remote);
    if (remote) { c.strokeStyle = OL; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx + 8, cy - 12); c.lineTo(cx + 15, cy - 26); c.stroke(); c.beginPath(); c.arc(cx + 15, cy - 27, 4.5, 0, 7); c.fillStyle = Math.sin(t * 10) > 0 ? "#EE4A7B" : "#7A2440"; c.fill(); c.lineWidth = 2; c.stroke(); }
  }
  function rigAt(P, r, x, y) { render(c, r, P.OX + (x + .5) * P.T, P.OY + (y + .5) * P.T + P.T * .32, P.T * 1.28 / 310); }
  function chunks(P, x, y, u, cols) { if (u <= 0 || u >= 1) return; const cx = P.OX + (x + .5) * P.T, cy = P.OY + (y + .5) * P.T;
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i / 7 - .5) * 2.6, v = 150 + (i * 37) % 120, px = cx + Math.cos(a) * v * u, py = cy + Math.sin(a) * v * u + 350 * u * u, s = 6 + i % 3 * 3;
      c.save(); c.globalAlpha = 1 - u; c.translate(px, py); c.rotate(u * 8 + i); c.fillStyle = cols[i % 3]; c.fillRect(-s / 2, -s / 2, s, s); c.lineWidth = 2; c.strokeStyle = OL; c.strokeRect(-s / 2, -s / 2, s, s); c.restore(); } }
  const CARDS = [
    {h: "Move", s: "Drag the pad. Corners take care of themselves.", m: "bolt", team: 1, L: 4, path: [[5, 5], [9, 5], [9, 7], [5, 7], [5, 5]],
     run(P, u, t, r) { const p = along(this.path, u * 12); face(r, p.dx, p.dy); if (r.anim !== "run") r.set("run");
       return {under: () => { c.setLineDash([3, 9]); c.lineCap = "round"; c.strokeStyle = "rgba(255,200,61,.85)"; c.lineWidth = 4; c.beginPath(); this.path.forEach(([x, y], i) => { const X = P.OX + (x + .5) * P.T, Y = P.OY + (y + .5) * P.T; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); c.setLineDash([]); },
         ents: [{y: p.y, f: () => rigAt(P, r, p.x, p.y)}]}; }},
    {h: "Bomb", s: "Tap to drop one, then get clear before it goes.", m: "gizmo", team: 0, L: 4,
     run(P, u, t, r) { const T = u * 4, ents = [], m = {crates: []}, boom = T >= 2.6 && T < 3.3, gone = T >= 2.6;
       if (!gone) m.crates.push([5, 5], [7, 7]);
       const path = [[7, 5], [9, 5], [9, 6]], d = clamp((T - .45) / 1.1) * 3, p = along(path, d);
       if (T < .45) { face(r, 0, 1); if (T > .2 && r.anim !== "toss") r.set("toss"); } else if (d < 3) { face(r, p.dx, p.dy); if (r.anim !== "run") r.set("run"); } else { r.view = "side"; r.face = -1; if (r.anim !== "idle") r.set("idle"); }
       if (T > .35 && T < 2.6) ents.push({y: 5, f: () => bombDraw(P, 7, 5, this.team, false, false, t)});
       ents.push({y: p.y + .1, f: () => rigAt(P, r, p.x, p.y)});
       return {ents, m, flame: boom ? [7, 5, {l: 2, r: 2, u: 1, d: 2}, Math.min(1, (3.3 - T) * 4) * Math.min(1, (T - 2.6) * 10)] : null, chunks: gone ? [[5, 5, (T - 2.6) / .9], [7, 7, (T - 2.6) / .9]] : []}; }},
    {h: "Boom!", s: "Got the remote? Your bombs wait until you say.", m: "pixel", team: 2, L: 4,
     run(P, u, t, r) { const T = u * 4, ents = [], m = {crates: []}, boom = T >= 1.9 && T < 2.6, gone = T >= 1.9;
       if (!gone) m.crates.push([5, 5], [7, 7]);
       face(r, -1, 0); if (T > 1.4 && T < 1.9) { if (r.anim !== "wave") r.set("wave"); } else if (r.anim !== "idle") r.set("idle");
       if (!gone) ents.push({y: 5, f: () => bombDraw(P, 7, 5, this.team, false, true, t)});
       ents.push({y: 6.1, f: () => rigAt(P, r, 9, 6)});
       return {ents, m, signal: T > 1.4 && T < 1.95 ? (T - 1.4) / .55 : -1, flame: boom ? [7, 5, {l: 2, r: 1, u: 1, d: 2}, Math.min(1, (2.6 - T) * 4) * Math.min(1, (T - 1.9) * 10)] : null, chunks: gone ? [[5, 5, (T - 1.9) / .9], [7, 7, (T - 1.9) / .9]] : []}; }},
    {h: "Special", s: "Smash crates to fill the ring, then let rip.", m: "mango", team: 3, L: 4.5,
     run(P, u, t, r) { const T = u * 4.5, ents = [], m = {crates: []}, boom = T >= 3.2 && T < 4, gone = T >= 3.2;
       if (!gone) m.crates.push([9, 5], [5, 7]);
       const ch = clamp(T / 1.3), path = [[5, 5], [7, 5], [7, 6]], d = clamp((T - 1.7) / .9) * 3, p = along(path, d);
       if (T < 1.3) { face(r, 0, 1); if (r.anim !== "idle") r.set("idle"); } else if (T < 1.7) { face(r, 0, 1); if (r.anim !== "victory") r.set("victory"); } else if (d < 3) { face(r, p.dx, p.dy); if (r.anim !== "run") r.set("run"); } else { r.view = "side"; r.face = -1; if (r.anim !== "idle") r.set("idle"); }
       if (T >= 1.7 && !gone) ents.push({y: 5, f: () => bombDraw(P, 5, 5, this.team, true, false, t)});
       ents.push({y: p.y + .1, f: () => { if (T < 1.7) { const X = P.OX + 5.5 * P.T, Y = P.OY + 5.5 * P.T + 22; c.beginPath(); c.ellipse(X, Y, 30, 10, 0, 0, 7); c.lineWidth = 5; c.strokeStyle = "rgba(0,0,0,.3)"; c.stroke();
         c.beginPath(); c.ellipse(X, Y, 30, 10, 0, -Math.PI / 2, -Math.PI / 2 + ch * Math.PI * 2); c.strokeStyle = ch >= 1 ? SUN : "#FF7A1C"; c.stroke(); } rigAt(P, r, p.x, p.y); }});
       return {ents, m, flame: boom ? [5, 5, {l: 5, r: 4, u: 1, d: 2}, Math.min(1, (4 - T) * 4) * Math.min(1, (T - 3.2) * 10) * 1.25] : null, shake: boom ? (4 - T) * 8 : 0, chunks: gone ? [[9, 5, (T - 3.2) / .9], [5, 7, (T - 3.2) / .9]] : []}; }},
  ].map(k => ({...k, r: rig(k.m, k.team, {view: "front"})}));
  function vignette(cd, x, y, w, h, t, dt, sc) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    BlastGame.paint(c, "lab", t, P => {
      const out = cd.run(P, (t % cd.L) / cd.L, t, cd.r); cd.r.update(dt);
      c.translate(x + w / 2, y); c.scale(sc, sc); c.translate(-(P.OX + (CX0 + 2.5) * P.T), -(P.OY + CY0 * P.T - 14));
      if (out.shake && !reduce()) c.translate((Math.random() - .5) * out.shake, (Math.random() - .5) * out.shake);
      P.floor(); if (out.under) out.under(); if (out.flame) P.flame(out.flame[0], out.flame[1], out.flame[2], out.flame[3]);
      const m = baseMap(); if (out.m) for (const [cx, cy] of out.m.crates) m[cy][cx] = 2;
      P.map(m, row => { for (const e of out.ents || []) if (Math.floor(e.y + .5) === row) e.f(); });
      for (const chn of out.chunks || []) chunks(P, chn[0], chn[1], chn[2], P.chunkCols());
      if (out.signal >= 0) { const X = P.OX + 9.5 * P.T, Y = P.OY + 6.5 * P.T - 60; for (let s = 0; s < 3; s++) { const u = (out.signal * 1.6 + s * .25) % 1; c.beginPath(); c.arc(X, Y, 10 + u * 40, Math.PI * .9, Math.PI * 1.35); c.lineWidth = 4; c.strokeStyle = `rgba(238,74,123,${1 - u})`; c.stroke(); } }
    });
    c.restore();
  }
  const teacher = rig("gizmo", 0, {view: "front"});
  const HOW_CARD = 2.6, HOW_LEN = HOW_CARD * 4 + .6;
  const howCard = k => Math.min(3, Math.floor(Math.max(0, k) / HOW_CARD));
  const sHow = {
    cam: {x: 640, y: 360, z: 1},
    enter() { teacher.set("idle"); S.howLast = -1; },
    tick(dt, k) { const on = howCard(k); if (on !== S.howLast) { S.howLast = on; teacher.set("point"); teacher.t = 0; } else if (teacher.anim === "point" && teacher.t > 1.3) teacher.set(on === 3 && k > HOW_LEN - 1.4 ? "wave" : "idle");
      teacher.update(dt); if (k > HOW_LEN) go("spin"); },
    world: k => ({front: () => {
      const x = 96, y = 96, w = 1000, h = 470;
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x + w / 2, GY + 6, w * .5, 14, 0, 0, 7); c.fill();
      c.strokeStyle = OL; c.lineWidth = 14; c.lineCap = "round"; c.beginPath(); c.moveTo(x + 120, y + h - 20); c.lineTo(x + 90, GY + 2); c.moveTo(x + w - 120, y + h - 20); c.lineTo(x + w - 90, GY + 2); c.stroke(); c.strokeStyle = World.tone("#7E5330"); c.lineWidth = 9; c.stroke();
      rr(x - 12, y - 12, w + 24, h + 24, 10); c.fillStyle = World.tone("#7E5330"); c.fill(); c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
      c.fillStyle = "#2B5C9E"; c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1; c.beginPath(); for (let gx = x; gx < x + w; gx += 20) { c.moveTo(gx + .5, y); c.lineTo(gx + .5, y + h); } for (let gy = y; gy < y + h; gy += 20) { c.moveTo(x, gy + .5); c.lineTo(x + w, gy + .5); } c.stroke();
      c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2; c.beginPath(); c.arc(x + w - 70, y + 56, 30, 0, 7); c.moveTo(x + w - 116, y + 56); c.lineTo(x + w - 24, y + 56); c.moveTo(x + w - 70, y + 12); c.lineTo(x + w - 70, y + 100); c.stroke(); c.restore();
      c.lineWidth = 3; c.strokeStyle = OL; c.strokeRect(x, y, w, h);
      c.font = '38px "Lilita One"'; c.textAlign = "left"; c.fillStyle = "#EAF2FF"; c.fillText("How to play", x + 30, y + 52);
      c.font = "800 16px Nunito,sans-serif"; c.fillStyle = "rgba(234,242,255,.72)"; c.fillText("Drawn up by Gizmo. Watch your phone: the same button lights up.", x + 244, y + 50);
      render(c, teacher, 1186, GY + 4, .8);
    }}),
    draw(t, dt, k, a) {
      const on = howCard(k);
      CARDS.forEach((cd, i) => {
        const cx = 126 + i * 244, cy = 178, cw = 224, lit = i === on, tilt = [-.02, .015, -.01, .02][i];
        c.save(); c.globalAlpha = a; c.translate(cx + cw / 2, cy); c.rotate(tilt); c.translate(-cw / 2, 0);
        c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(6, 8, cw, 296);
        if (lit) { c.lineWidth = 5; c.strokeStyle = SUN; c.strokeRect(-7, -7, cw + 14, 310); }
        c.fillStyle = lit ? "#FFF8E6" : "#E9DFCA"; c.fillRect(0, 0, cw, 296); c.lineWidth = 3; c.strokeStyle = OL; c.strokeRect(0, 0, cw, 296);
        vignette(cd, 10, 10, cw - 20, 156, k, dt, .78); c.lineWidth = 2.5; c.strokeStyle = OL; c.strokeRect(10, 10, cw - 20, 156);
        c.font = '30px "Lilita One"'; c.textAlign = "left"; c.fillStyle = lit ? "#D9302F" : "#3A2416"; c.fillText(cd.h, 14, 204);
        const words = cd.s.split(" "); let line = "", ly = 232; c.font = "700 15px Nunito,sans-serif"; c.fillStyle = "#4A3426";
        for (const wd of words) { if (c.measureText(line + wd).width > cw - 28) { c.fillText(line.trim(), 14, ly); line = ""; ly += 20; } line += wd + " "; } c.fillText(line.trim(), 14, ly);
        c.beginPath(); c.arc(cw / 2, 0, 8, 0, 7); c.fillStyle = "#D9463E"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OL; c.stroke(); c.beginPath(); c.arc(cw / 2 - 2.5, -2.5, 2.5, 0, 7); c.fillStyle = "rgba(255,255,255,.6)"; c.fill();
        c.restore();
      });
      c.save(); c.globalAlpha = a;
      for (let i = 0; i < 4; i++) { const u = i < on ? 1 : i > on ? 0 : clamp((k - on * HOW_CARD) / HOW_CARD); rr(476 + i * 64, 540, 56, 6, 3); c.fillStyle = "rgba(234,242,255,.2)"; c.fill(); rr(476 + i * 64, 540, 56 * u, 6, 3); c.fillStyle = "#EAF2FF"; c.fill(); }
      hint("Enter to skip", 640, 690, .6); c.restore();
    },
    key(e) { if (e.key === "Enter" || e.key === " ") { go("spin"); return true; } },
    click() { go("spin"); },
    phone: k => ({phase: "how", card: howCard(k)}),
  };

  /* ---------- the Arena-o-Matic: Gizmo jumps for the lever and rides it down ---------- */
  const SHOTS = {};
  function shot(key, seed) {
    const cv = document.createElement("canvas"); cv.width = 840; cv.height = 524; const cc = cv.getContext("2d"); const s = cv.width / 1000; cc.scale(s, s); cc.translate(-140, -96);
    BlastGame.paint(cc, key, 2.2, P => { P.backdrop(); P.floor(); const m = P.demoMap(seed); P.map(m); [[3, 1, "fire"], [11, 5, "speed"], [7, 9, "remote"]].forEach(([x, y, k]) => { if (!m[y][x]) P.badge(k, x, y); }); });
    return cv;
  }
  const SP = {crouch: .35, leap: .8, grab: 1.2, down: 2.05, back: 2.75, spin: [1.95, 5.2], landed: 5.35, zoom: [6.2, 7.2], end: 7.2};
  const STAND = {x: 3664, y: GY, s: .8};
  const op = {x: STAND.x, y: STAND.y, s: STAND.s, off: {x: 70, y: -164}, phase: ""};
  function pullAt(k) { if (k < SP.grab) return 0; if (k < SP.down) return ease((k - SP.grab) / (SP.down - SP.grab)); return 1 - eob(clamp((k - SP.down) / (SP.back - SP.down))); }
  function spinState(k) {
    const u = clamp((k - SP.spin[0]) / (SP.spin[1] - SP.spin[0])), e = 1 - Math.pow(1 - u, 3.4), tgt = 15 + ARENA_KEYS.indexOf(S.arena);
    return {pull: pullAt(k), u, pos: e * tgt, landed: k > SP.landed, zoom: ease(clamp((k - SP.zoom[0]) / (SP.zoom[1] - SP.zoom[0])))};
  }
  function opTick(dt, k) {
    const set = (a, view) => { if (op.phase !== a) { op.phase = a; giz.view = view || "front"; giz.set(a); giz.t = 0; } };
    const knob = World.LEVER.knob(pullAt(k));
    if (k < SP.crouch) { set("idle"); op.x = STAND.x; op.y = STAND.y; giz.lookT = {x: -.8, y: -.5}; }
    else if (k < SP.leap) set("crouch");
    else if (k < SP.grab) { set("leap"); const u = (k - SP.leap) / (SP.grab - SP.leap), e = ease(u), gx = knob.x - op.off.x, gy = knob.y - op.off.y;
      op.x = lerp(STAND.x, gx, e); op.y = lerp(STAND.y, gy, e) - Math.sin(u * Math.PI) * 60; }
    else if (k < SP.down) { set("hang"); const h = handAt(giz, op.x, op.y, op.s); if (h) { op.off.x += ((h.x - op.x) - op.off.x) * .3; op.off.y += ((h.y - op.y) - op.off.y) * .3; }
      op.x = knob.x - op.off.x; op.y = knob.y - op.off.y; }
    else if (op.y < GY - .5 && op.phase !== "land") { op.vy = (op.vy || 0) + 2400 * dt; op.y = Math.min(GY, op.y + op.vy * dt); set("hang"); }
    else if (k < SP.landed) { op.y = GY; op.vy = 0; if (op.phase !== "land" && op.phase !== "watch") set("land"); else if (op.phase === "land" && giz.t > 1.2) set("watch"); }
    else set("victory");
    giz.update(dt);
  }
  const sSpin = {
    cam: {x: 3200, y: 360, z: 1},
    enter() { S.arena = chooseArena(); op.phase = ""; op.x = STAND.x; op.y = STAND.y; op.vy = 0;
      if (!SHOTS.lab) for (const [kk, sd] of [["lab", 3], ["temple", 5], ["frost", 7]]) SHOTS[kk] = shot(kk, sd); },
    camAt(k) { const z = spinState(k).zoom, WN = World.WIN; return {x: lerp(3200, WN.x + WN.w / 2, z), y: lerp(360, WN.y + WN.h / 2, z), z: lerp(1, 1280 / WN.w * 1.02, z)}; },
    tick(dt, k) { opTick(dt, k); if (k > SP.end) go("intro"); },
    world(k) { const st = spinState(k), REEL = ARENA_KEYS;
      return {spin: st.u > 0 && st.u < 1, pull: st.pull, label: st.landed ? ARENA_NAME[S.arena].toUpperCase() : null,
        window: WN => { for (let j = -1; j <= 1; j++) { const idx = Math.floor(st.pos) + j, key = REEL[((idx % 3) + 3) % 3], y = WN.y + (j - (st.pos % 1)) * WN.h; c.drawImage(SHOTS[key], WN.x, y, WN.w, WN.h); c.fillStyle = "#0E1220"; c.fillRect(WN.x, y + WN.h - 3, WN.w, 6); }
          if (st.u > 0 && st.u < 1) { const g = c.createLinearGradient(0, WN.y, 0, WN.y + WN.h); g.addColorStop(0, "rgba(14,18,32,.85)"); g.addColorStop(.25, "rgba(14,18,32,0)"); g.addColorStop(.75, "rgba(14,18,32,0)"); g.addColorStop(1, "rgba(14,18,32,.85)"); c.fillStyle = g; c.fillRect(WN.x, WN.y, WN.w, WN.h); } },
        atLever: onLever() ? () => render(c, giz, op.x, op.y, op.s) : null, front: () => { crate(3700, GY, .9); crate(3763, GY, .9); crate(3731, GY - 63, .9); if (!onLever()) render(c, giz, op.x, op.y, op.s); }};
    },
    draw(t, dt, k) { if (k > SP.zoom[1] - .3) dim(clamp((k - (SP.zoom[1] - .3)) / .3)); },
    phone: k => ({phase: "spin", arena: spinState(k).landed ? S.arena : null, name: spinState(k).landed ? ARENA_NAME[S.arena] : null}),
  };
  const onLever = () => op.phase === "hang" || op.phase === "leap";
  function chooseArena() { if (S.cfg.arena !== "random") return S.cfg.arena; const pool = ARENA_KEYS.filter(a => a !== S.lastArena); return pool[Math.floor(Math.random() * pool.length)]; }

  /* ---------- the intro: what's special about this arena ---------- */
  const INTRO = {
    lab: [["belt", "Conveyor belts", "They carry monkeys and bombs along the row."], ["laser", "Laser gates", "They switch on and off. Don't be standing in one."]],
    frost: [["ice", "The frozen lake", "Let go on the ice and you keep sliding."], ["fast", "Quick feet", "Everyone runs faster on the ice. So do you."]],
    temple: [["dart", "Dart traps", "When the stone eyes glow, a dart flies down the row."], ["crate", "Duck behind a crate", "A crate stops a dart. A bomb goes off."]],
  };
  const IMAPS = {};
  function introIcon(kind, x, y, t) {
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    if (kind === "belt") { rr(x - 34, y - 22, 68, 44, 8); c.fillStyle = "#262B36"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.strokeStyle = "#3FE0F0"; c.lineWidth = 4; for (let i = 0; i < 3; i++) { const ox = -18 + i * 16 + ((t * 30) % 16); c.beginPath(); c.moveTo(x + ox - 4, y - 9); c.lineTo(x + ox + 4, y); c.lineTo(x + ox - 4, y + 9); c.stroke(); } }
    if (kind === "laser") { c.fillStyle = "#4E5870"; c.lineWidth = 3; c.strokeStyle = OL; for (const dx of [-30, 14]) { rr(x + dx, y - 26, 16, 52, 4); c.fill(); c.stroke(); }
      if (Math.sin(t * 4) > -.3) for (const [w2, col] of [[10, "rgba(255,60,90,.35)"], [4, "#FF3B5C"], [1.5, "#FFE3EA"]]) { c.lineWidth = w2; c.strokeStyle = col; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.stroke(); } }
    if (kind === "ice" || kind === "fast") { c.beginPath(); c.moveTo(x, y - 28); c.lineTo(x + 30, y); c.lineTo(x, y + 28); c.lineTo(x - 30, y); c.closePath(); c.fillStyle = "#BFE6F7"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
      c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, y - 8); c.lineTo(x + 4, y - 16); c.stroke();
      if (kind === "fast") { c.strokeStyle = "#FFF4DC"; c.lineWidth = 3; for (const dy of [-8, 0, 8]) { const o = (t * 40) % 20; c.beginPath(); c.moveTo(x - 46 - o, y + dy); c.lineTo(x - 34 - o, y + dy); c.stroke(); } } }
    if (kind === "dart") { rr(x - 30, y - 24, 22, 48, 6); c.fillStyle = "#9C7A4C"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); const g = Math.sin(t * 8) > 0; for (const ey of [-10, 2]) { c.beginPath(); c.arc(x - 19, y + ey, 3, 0, 7); c.fillStyle = g ? "#FFB040" : "#3A2A1A"; c.fill(); }
      c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 30, y); c.stroke(); c.strokeStyle = "#C9A36A"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#D9463E"; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 10, y - 7); c.lineTo(x + 4, y); c.lineTo(x - 10, y + 7); c.closePath(); c.fill(); }
    if (kind === "crate") { rr(x - 24, y - 24, 48, 48, 4); c.fillStyle = "#C9945A"; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); c.beginPath(); c.moveTo(x - 19, y - 19); c.lineTo(x + 19, y + 19); c.strokeStyle = "#7E5330"; c.stroke(); }
    c.restore();
  }
  const INTRO_LEN = 4.4;
  function drawArenaCard(t, k, a) {
    const key = S.arena, info = BlastGame.arenas[key];
    c.save(); const z = 1.08 - .08 * clamp(k / 5); c.translate(640, 360); c.scale(z, z); c.translate(-640, -360);
    BlastGame.paint(c, key, t, P => { P.backdrop(); P.floor(); if (!IMAPS[key]) IMAPS[key] = P.demoMap(3); P.map(IMAPS[key]); }); c.restore();
    const g = c.createLinearGradient(0, 0, 720, 0); g.addColorStop(0, "rgba(10,8,20,.88)"); g.addColorStop(1, "rgba(10,8,20,0)"); c.fillStyle = g; c.fillRect(0, 0, 900, H);
    const u = clamp(k / .4); c.save(); c.globalAlpha = u * a; c.translate((1 - u) * -30, 0);
    plate(80, 190, 196, 36); c.font = '18px "Lilita One"'; c.textAlign = "center"; c.fillStyle = "#3A2416"; c.fillText("Home of " + info.home, 178, 214);
    word(info.name, 76, 306, 78, "#fff", 12);
    INTRO[key].forEach(([icon, title, line], i) => { const y = 340 + i * 108; board(80, y, 600, 92, 14); introIcon(icon, 132, y + 46, t); word(title, 190, y + 40, 28, "#fff", 6); text(line, 190, y + 70, 18, "rgba(255,244,220,.88)", "left", 700); });
    c.restore();
    if (k > 1.6) { const v = clamp((k - 1.6) / .4); c.save(); c.globalAlpha = v * a; word("Get ready…", 1060, 640, 46, SUN, 9, "center"); c.restore(); }
  }
  const sIntro = {
    enter() { S.lastArena = S.arena; buildRoster(); },
    tick(dt, k) { if (k > INTRO_LEN) go("round"); },
    paint(t, dt, k) { drawArenaCard(t, k, 1); dim(1 - k / .35); if (k > INTRO_LEN - .35) dim((k - (INTRO_LEN - .35)) / .35); },
    phone: () => ({phase: "intro", arena: S.arena, name: ARENA_NAME[S.arena]}),
  };

  /* ---------- the round: game.js on its own canvas ---------- */
  function buildRoster() {
    reseat(true); if (S.seats.filter(Boolean).length < 2) { S.cfg.cpus = Math.max(1, S.cfg.cpus); fillCpus(); }
    S.roster = []; S.seats.forEach((s, i) => { if (s) S.roster.push({uid: s.uid, name: s.name, monkey: s.monkey, team: i, human: !s.cpu}); });
  }
  let lastSent = "", sendT = 0;
  const sRound = {
    enter() {
      S.roster.forEach(r => { if (r.human) { const p = S.pads[r.uid] || {}; S.seen[r.uid] = {bombs: p.bombs || 0, det: p.det || 0, sp: p.sp || 0}; } });
      gameCv.style.opacity = "1"; gameCv.style.visibility = "visible"; S.overT = -1;
      BlastGame.start(S.roster.map(r => ({name: r.name, monkey: r.monkey, team: r.team, human: r.human})), {
        level: S.cfg.level, arena: S.arena, time: 120,
        input: i => { const r = S.roster[i]; if (!r || !r.human) return [0, 0]; const p = S.pads[r.uid]; return p ? [p.ix, p.iy] : [0, 0]; },
        onOver: res => { if (S.scene === "round") finishRound(res); },
      });
    },
    exit() { gameCv.style.opacity = "0"; gameCv.style.visibility = "hidden"; BlastGame.stop(); },
    tick(dt) {
      S.roster.forEach((r, i) => { if (!r.human) return; const p = S.pads[r.uid], s = S.seen[r.uid]; if (!p || !s) return;
        if (p.bombs !== s.bombs) { s.bombs = p.bombs; BlastGame.bomb(i); }
        if (p.det !== s.det) { s.det = p.det; BlastGame.detonate(i); }
        if (p.sp !== s.sp) { s.sp = p.sp; BlastGame.special(i); } });
    },
    paint() {},
    key(e) { if (e.key === "Escape") { if (S.escArm > 0) { go("lobby"); return true; } S.escArm = 2.2; toast("Press Esc again to stop this round"); return true; } },
    phone() { const E0 = BlastGame.state, ro = {};
      S.roster.forEach((r, i) => { if (r.human) ro[r.uid] = {i, team: r.team, monkey: r.monkey, ...(BlastGame.status(i) || {})}; });
      return {phase: "play", arena: S.arena, count: E0 && E0.phase === "intro" ? Math.max(1, Math.ceil(E0.introT - .4)) : null, roster: ro}; },
  };
  function finishRound(res) {
    const st = BlastGame.stats(), E0 = BlastGame.state, w = res && res.winner >= 0 ? res.winner : -1;
    const order = []; if (w >= 0) order.push(w); E0.koOrder.slice().reverse().forEach(i => { if (!order.includes(i)) order.push(i); }); S.roster.forEach((r, i) => { if (!order.includes(i)) order.push(i); });
    const winKey = r => r.human ? r.uid : "cpu:" + r.monkey;
    if (w >= 0) { const r = S.roster[w]; S.wins[winKey(r)] = (S.wins[winKey(r)] || 0) + 1; }
    const best = key => { let b = -1, v = 0; st.forEach((s, i) => { if (s[key] > v) { v = s[key]; b = i; } }); return b >= 0 ? {i: b, v} : null; };
    const awards = [["Most knockouts", "kos", best("kos")], ["Crate smasher", "crates", best("crates")], ["Power-ups", "picks", best("picks")]].filter(a => a[2]);
    S.result = {winner: w, order, stats: st, awards, roster: S.roster.slice(), arena: S.arena};
    S.played++;
    if (host && host.award) order.slice(0, 3).forEach((i, place) => { const r = S.roster[i]; if (r && r.human && (place > 0 || w >= 0)) host.award(r.uid, 3 - place); });
    buildPodium(); S.flash = 1; go("result");
  }

  /* ---------- the result: back on the stage ---------- */
  const STEPS = [{x: 1700, top: 452, col: "#C9D1DE", n: "2", at: 1}, {x: 1920, top: 412, col: "#F2C14E", n: "1", at: 0}, {x: 2140, top: 476, col: "#D99A62", n: "3", at: 2}];
  let POD = [], TALLY = [];
  const CONF = Array.from({length: 70}, (_, i) => ({x: hsh(i, 1) % W, s: 30 + hsh(i, 2) % 60, c: [RED, "#2F7BF5", SUN, "#25B85A", "#FFF4DC"][i % 5], o: hsh(i, 3) % 100 / 100, w: 6 + i % 4 * 2}));
  function buildPodium() {
    const R = S.result; POD = R.order.slice(0, 3).map((i, place) => { const r = R.roster[i]; return {r, place, rig: rig(r.monkey, r.team, {anim: place === 0 && R.winner >= 0 ? "victory" : "idle", view: "front"})}; });
    const keys = {}; S.seats.forEach(s => { if (s) keys[s.cpu ? "cpu:" + s.monkey : s.uid] = s; });
    TALLY = Object.entries(keys).map(([k, s]) => ({n: s.name, tm: S.seats.indexOf(s), w: S.wins[k] || 0, r: rig(s.monkey, S.seats.indexOf(s), {turn: .15})})).sort((a, b) => b.w - a.w).slice(0, 6);
  }
  const NEXT = 15;
  const sResult = {
    cam: {x: 1920, y: 360, z: 1},
    tick(dt, k) { if (k > NEXT) nextRound(); },
    world: k => { const R = S.result, wn = R && R.winner >= 0 ? R.roster[R.winner].name.toUpperCase() + " WINS!" : "IT'S A DRAW!";
      return {sign: wn, cans: STEPS.map(s => s.x), lit: [1, 1, 1], noSpeakers: true, front: () => {
        for (const s of STEPS) { const p = POD[s.at]; if (p) spotCone(s.x, 236, s.top, 96, .17); }
        for (const s of STEPS) { const p = POD[s.at]; if (!p) continue; const w = 170;
          rr(s.x - w / 2, s.top + 18, w, 540 - s.top - 18, [0, 0, 6, 6]); c.fillStyle = World.tone("#4A4256"); c.fill(); c.lineWidth = 3.5; c.strokeStyle = OL; c.stroke();
          rr(s.x - w / 2 - 6, s.top, w + 12, 22, 6); c.fillStyle = s.col; c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(s.x - w / 2 + 2, s.top + 4, w - 4, 4);
          const fh = 540 - s.top - 18, fs = Math.min(54, fh * .8); word(s.n, s.x, s.top + 18 + fh / 2 + fs * .36, fs, s.col, 8, "center");
          plate(s.x - 70, 560, 140, 36); fitWord(p.r.name, 110, 19); c.textAlign = "center"; c.fillStyle = "#3A2416"; c.fillText(p.r.name, s.x, 584);
          p.rig.update(1 / 60); render(c, p.rig, s.x, s.top + 6, s.at === 0 ? .56 : .5); }
      }}; },
    draw(t, dt, k, a) {
      const R = S.result; if (!R) return; c.save(); c.globalAlpha = a;
      if (!reduce()) for (const q of CONF) { const y = ((k * q.s + q.o * H) % (H + 40)) - 20, x = q.x + Math.sin(k * 2 + q.o * 9) * 20; c.save(); c.translate(x, y); c.rotate(k * 3 + q.o * 6); c.fillStyle = q.c; c.fillRect(-q.w / 2, -3, q.w, 6); c.restore(); }
      R.awards.forEach(([aw, kind, b], i) => { const x = 40, y = 250 + i * 104, r = R.roster[b.i];
        c.strokeStyle = World.tone("#C9A774"); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 30, y - 22); c.lineTo(x + 30, y); c.moveTo(x + 210, y - 22); c.lineTo(x + 210, y); c.stroke();
        board(x, y, 240, 84, 10); medalIcon(x + 44, y + 42, kind); text(aw, x + 80, y + 34, 15, "rgba(255,231,168,.95)", "left", 900); word(r.name.length > 9 ? r.name.slice(0, 9) + "…" : r.name, x + 80, y + 66, 26, "#fff", 6); text(String(b.v), x + 222, y + 66, 20, "rgba(255,244,220,.85)", "right", 900); });
      const bx = 994, by = 236, bh = 92 + TALLY.length * 46; chalkboard(bx, by, 250, Math.max(220, bh));
      chalk("Wins tonight", bx + 125, by + 44, 21, "center");
      TALLY.forEach((p, i) => { const y = by + 92 + i * 46; p.r.update(dt); portrait(p.r, bx + 40, y - 6, 17, TEAMS[p.tm][1]); chalk(p.n.length > 7 ? p.n.slice(0, 7) + "…" : p.n, bx + 66, y + 1, 17);
        c.strokeStyle = "rgba(244,241,232,.9)"; c.lineWidth = 2.5; c.lineCap = "round"; for (let m = 0; m < Math.min(p.w, 10); m++) { const grp = Math.floor(m / 5), mm = m % 5, gx = bx + 150 + grp * 50; c.beginPath(); if (mm === 4) { c.moveTo(gx - 4, y - 2); c.lineTo(gx + 46, y - 14); } else { const mx = gx + mm * 10; c.moveTo(mx, y - 16); c.lineTo(mx + 2, y + 2); } c.stroke(); }
        if (p.w > 10) chalk("+" + (p.w - 10), bx + 238, y + 1, 14, "right"); });
      // the fuse to the next round
      const left = Math.max(0, NEXT - k), u = 1 - left / NEXT, fx0 = 300, fx1 = 960, fy = 678, sx = lerp(fx0, fx1, u);
      c.lineCap = "round"; c.strokeStyle = OL; c.lineWidth = 9; c.beginPath(); c.moveTo(fx0, fy); c.lineTo(fx1, fy); c.stroke();
      c.strokeStyle = "#5A4636"; c.lineWidth = 5; c.beginPath(); c.moveTo(fx0, fy); c.lineTo(sx, fy); c.stroke(); c.strokeStyle = "#E8D2A6"; c.beginPath(); c.moveTo(sx, fy); c.lineTo(fx1, fy); c.stroke();
      c.setLineDash([4, 8]); c.strokeStyle = "rgba(42,24,16,.45)"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, fy); c.lineTo(fx1, fy); c.stroke(); c.setLineDash([]);
      MB.drawBomb(c, fx1 + 30, fy - 2, .6, false);
      c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(sx, fy, 1, sx, fy, 30); g.addColorStop(0, "rgba(255,200,90,.85)"); g.addColorStop(1, "rgba(255,200,90,0)"); c.fillStyle = g; c.fillRect(sx - 30, fy - 30, 60, 60); c.restore();
      for (let i = 0; i < 6; i++) { const aa = k * 20 + i, r = 6 + (i % 3) * 5; c.strokeStyle = i % 2 ? "#FFD43B" : "#FF7B2B"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sx, fy); c.lineTo(sx + Math.cos(aa) * r, fy + Math.sin(aa) * r - 3); c.stroke(); }
      text(`Next round in ${Math.ceil(left)}${S.cfg.arena === "random" ? ", in a new random arena" : ""}`, 630, fy - 16, 16, "#FFF4DC", "center", 900);
      text("Enter: next round now   ·   L: back to the lobby", 1240, 712, 13, "rgba(255,244,220,.55)", "right", 800);
      c.restore();
    },
    key(e) { if (e.key === "Enter") { nextRound(); return true; } if (e.key === "l" || e.key === "L") { go("lobby"); return true; } },
    phone() { const R = S.result, places = {}, stats = {}, wins = {};
      R.order.forEach((i, place) => { const r = R.roster[i]; if (r.human) { places[r.uid] = R.winner < 0 && place === 0 ? 0 : place + 1; stats[r.uid] = {kos: R.stats[i].kos, crates: R.stats[i].crates}; wins[r.uid] = S.wins[r.uid] || 0; } });
      return Object.assign(seatInfo(), {phase: "result", winner: R.winner >= 0 ? R.roster[R.winner].name : null, places, stats, wins}); },
  };
  function nextRound() { reseat(true); if (humansSeated().length || S.cfg.cpus >= 2) go("spin"); else go("lobby"); }

  /* ================= scenes, camera and the frame ================= */
  const SCENES = {title: sTitle, lobby: sLobby, how: sHow, spin: sSpin, intro: sIntro, round: sRound, result: sResult};
  function camOf(sc, k) { return sc.camAt ? sc.camAt(k) : sc.cam; }
  function go(name) {
    const from = SCENES[S.scene], to = SCENES[name]; if (!to) return;
    if (from && from.exit) from.exit();
    const fromCam = from && from.cam ? camOf(from, S.k) : null;
    S.scene = name; S.k = 0; S.pan = null;
    if (fromCam && to.cam && Math.abs(fromCam.x - to.cam.x) > 10) { const d = Math.min(2, .9 + Math.abs(fromCam.x - to.cam.x) / 2400); S.pan = {from: fromCam, t: 0, d}; }
    if (!to.cam && from && from.cam) S.fade = 0;
    if (to.enter) to.enter();
    pushState(true);
  }
  function dim(a) { if (a > 0) { c.fillStyle = `rgba(6,8,16,${Math.min(1, a)})`; c.fillRect(0, 0, W, H); } }
  function toast(s) { S.toast = {s, t: 0}; }
  function pushState(force) {
    if (!host) return; const sc = SCENES[S.scene]; if (!sc.phone) return;
    const st = sc.phone(S.k); const js = JSON.stringify(st), now = performance.now();
    if (!force && (js === lastSent || now - sendT < 250)) return;
    lastSent = js; sendT = now; try { host.setState(Object.assign({game: "blast"}, st)); } catch (e) {}
  }
  let TT = 0, last = 0, raf = 0, cv = null, wrap = null, gameCv = null;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; TT += dt;
    const sc = SCENES[S.scene];
    if (S.pan) { S.pan.t += dt; if (S.pan.t >= S.pan.d) S.pan = null; } else S.k += dt;
    if (S.escArm > 0) S.escArm -= dt;
    if (S.scene === "title") titleTick(dt);
    if (sc.tick && !S.pan) sc.tick(dt, S.k);
    if (SCENES[S.scene] !== sc) return;      // the tick moved on to another scene
    pushState(false);
    if (S.scene === "round") { if (S.flash > 0) S.flash = 0; return; }   // game.js draws the round on its own canvas
    c = cv.getContext("2d"); const q = cv.width / W; c.setTransform(q, 0, 0, q, 0, 0);
    if (sc.paint) sc.paint(TT, dt, S.k);
    else {
      let cam = camOf(sc, S.k), a = clamp(S.k / .5);
      if (S.pan) { const u = ease(S.pan.t / S.pan.d); cam = {x: lerp(S.pan.from.x, cam.x, u), y: lerp(S.pan.from.y, cam.y, u), z: lerp(S.pan.from.z, cam.z, u)}; a = 0; }
      const o = sc.world ? sc.world(S.k) : {};
      World.draw(c, TT, cam.x, cam.y, cam.z, o);
      if (sc.draw) sc.draw(TT, dt, S.k, a);
    }
    if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash})`; c.fillRect(0, 0, W, H); S.flash = Math.max(0, S.flash - dt / .6); }
    if (S.toast) { S.toast.t += dt; const tt = S.toast.t; if (tt > 2.6) S.toast = null; else hint(S.toast.s, 640, 60, Math.min(1, tt * 5, (2.6 - tt) * 3)); }
  }

  /* ================= mounting ================= */
  function fit() {
    if (!wrap) return; const r = wrap.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H), w = Math.floor(W * k), h = Math.floor(H * k);
    for (const el of [cv, gameCv]) { el.style.width = w + "px"; el.style.height = h + "px"; el.style.left = Math.floor((r.width - w) / 2) + "px"; el.style.top = Math.floor((r.height - h) / 2) + "px"; }
    const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  function toWorld(e) { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H}; }
  function onKey(e) {
    if (!wrap) return; const sc = SCENES[S.scene];
    if (sc.key && sc.key(e)) { e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "Escape" && (S.scene === "title" || S.scene === "lobby")) { e.preventDefault(); e.stopPropagation(); if (S.scene === "lobby") go("title"); else if (host && host.exit) host.exit(); }
  }
  function onClick(e) { const sc = SCENES[S.scene]; if (sc.click && !S.pan) { const p = toWorld(e); sc.click(p.x, p.y); } }
  function onMove(e) { const sc = SCENES[S.scene], p = toWorld(e); cv.style.cursor = S.scene === "lobby" && Object.values(BAR).some(b => inBox(b, p.x, p.y)) ? "pointer" : S.scene === "title" || S.scene === "how" ? "pointer" : "default"; }
  const CSS = `.mb-wrap{position:fixed;inset:0;z-index:9000;background:#05070E;overflow:hidden}
.mb-wrap canvas{position:absolute;display:block}
.mb-wrap #game{transition:opacity .35s;opacity:0;visibility:hidden}
.mb-exit{position:absolute;top:12px;left:12px;z-index:2;border:2px solid #2A1810;background:rgba(255,244,220,.92);color:#2A1810;border-radius:12px;padding:6px 12px;font:800 14px Nunito,system-ui,sans-serif;cursor:pointer;opacity:0;transition:opacity .3s}
.mb-wrap.awake .mb-exit,.mb-exit:focus-visible{opacity:1}`;
  let wakeT = 0;
  function mount(el, h, opts = {}) {
    host = h;
    if (!document.getElementById("mb-css")) { const s = document.createElement("style"); s.id = "mb-css"; s.textContent = CSS; document.head.appendChild(s); }
    if (!document.querySelector('link[href*="Lilita+One"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;700;800;900&display=swap"; document.head.appendChild(l); }
    wrap = document.createElement("div"); wrap.className = "mb-wrap"; wrap.setAttribute("role", "application"); wrap.setAttribute("aria-label", "Monkey Blast");
    wrap.innerHTML = `<canvas class="mb-main" aria-hidden="true"></canvas><button type="button" class="mb-exit">← Back to Pip</button>`;
    cv = wrap.querySelector(".mb-main");
    gameCv = document.getElementById("game"); wrap.appendChild(gameCv);    // game.js draws the round here
    el.appendChild(wrap);
    wrap.querySelector(".mb-exit").onclick = () => { if (host && host.exit) host.exit(); };
    if (opts.exitLabel) wrap.querySelector(".mb-exit").textContent = opts.exitLabel;
    wrap.addEventListener("mousemove", () => { wrap.classList.add("awake"); clearTimeout(wakeT); wakeT = setTimeout(() => wrap && wrap.classList.remove("awake"), 2200); });
    cv.addEventListener("click", onClick); cv.addEventListener("mousemove", onMove);
    addEventListener("keydown", onKey, true); addEventListener("resize", fit);
    World.setLook(opts.look || "midnight");
    fit(); S.scene = "title"; S.k = 0; S.pan = null;
    if (host.onPlayers) host.onPlayers(onPlayers);
    pushState(true);
    last = performance.now(); cancelAnimationFrame(raf);
    (document.fonts ? document.fonts.load('40px "Lilita One"').catch(() => {}) : Promise.resolve()).finally(() => { if (wrap) raf = requestAnimationFrame(frame); });
  }
  function unmount() {
    cancelAnimationFrame(raf); raf = 0;
    try { BlastGame.stop(); } catch (e) {}
    removeEventListener("keydown", onKey, true); removeEventListener("resize", fit);
    if (gameCv) { gameCv.style.opacity = "0"; gameCv.style.visibility = "hidden"; document.body.appendChild(gameCv); gameCv.style.display = "none"; }
    if (wrap) wrap.remove(); wrap = null; host = null;
  }
  window.BlastShow = {mount, unmount, decode,
    // test hooks
    get scene() { return S.scene; }, go, S, get k() { return S.k; }, seek(k) { S.k = k; }};
})();
