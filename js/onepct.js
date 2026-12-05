/* Pip · Only the Few (projector). A 1% Club-style elimination round: 15 questions from the 90% question down to the
   1% question. Get one wrong and you're out; everyone has one pass. Registered in GAMES (index.html) as `onepct`,
   which hands this file what it needs through OnePct.init(api). Questions: js/onepct-questions.js. Drawings and
   reveal animations: js/onepct-art.js + css/onepct.css. Phones: js/onepct-phone.js (loaded by join.html).

   Live data (no database rules change): the projector puts a fresh `askKey` in the state for each question. Each phone
   writes one answer to answers/<uid>/<askKey>: the option index (multiple choice), a number, a word (40 letters at
   most) or "~pass". The projector marks it. Players who are already out can still answer, just for fun.
   Paper mode: no phones. Everyone writes on paper; if Pip's teams are showing, the host taps the teams that are out. */
(function () {
  "use strict";
  let G = null;
  const SETS = () => window.OnePctSets ? OnePctSets.sets : [];
  const LV = () => window.OnePctSets ? OnePctSets.LV : [];
  const TIMES = [20, 30, 45, 60];
  const O = {
    phase: "setup", cfg: {set: 0, mode: "phones", time: 30, passes: true},
    gameId: "", i: 0, ppl: {}, order: [], hist: [], ans: {}, key: "", seen: {}, endsAt: 0, tick: null, autoT: null,
    rvAnim: false, fun: false, awarded: false, endArm: 0, lastLeft: 0, root: null,
  };
  const esc = s => G.esc(String(s));
  const snd = k => { try { if (window.Sound && Sound[k]) Sound[k](); } catch (e) {} };
  const set = () => SETS()[O.cfg.set] || SETS()[0];
  const Q = () => set().qs[O.i];
  const isLast = () => O.i >= set().qs.length - 1;
  const players = () => (G.live && G.live.players) || {};
  const phones = () => O.cfg.mode === "phones";
  const paperTeams = () => !phones() && G.teamMode() && G.teams().length > 0;
  const tracked = () => phones() || paperTeams();
  const norm = v => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const letter = k => "ABCD"[k];
  const optText = o => typeof o === "string" ? o : o.t;
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;

  function loadCfg() { const s = G.store.get("onepct", null); if (s) Object.assign(O.cfg, s); if (!SETS()[O.cfg.set]) O.cfg.set = 0; }
  const saveCfg = () => G.store.set("onepct", O.cfg);

  /* ---------- who's playing ---------- */
  function teamOf(id) {
    if (!phones()) return null;
    const on = G.online;
    if (!G.onlineOn || !on || on.group !== "teams" || on.of[id] == null || !on.teams[on.of[id]]) return null;
    return {i: on.of[id], name: on.teams[on.of[id]].name, col: G.TC[on.of[id] % G.TC.length]};
  }
  function snapshot() {                         // everyone in the room (or every Pip team, on paper) starts in
    O.ppl = {}; O.order = [];
    if (phones()) {
      const P = players();
      Object.keys(P).sort((a, b) => (P[a].joined || 0) - (P[b].joined || 0)).forEach(id => { O.ppl[id] = {st: "in", pass: false, got: 0, outAt: -1}; O.order.push(id); });
    } else if (paperTeams()) {
      G.teams().forEach((t, i) => { const id = "t" + i; O.ppl[id] = {st: "in", pass: false, got: 0, outAt: -1, team: i}; O.order.push(id); });
    }
  }
  function nameOf(id) {
    const p = O.ppl[id];
    if (p && p.team != null) { const t = G.teams()[p.team]; return t ? t.name : "Team " + (p.team + 1); }
    const P = players()[id]; return P ? P.name : "Player";
  }
  const av = (id, size) => {
    const p = O.ppl[id];
    if (p && p.team != null) return `<span class="of-tdot" style="--tc:${G.TC[p.team % G.TC.length]};width:${size}px;height:${size}px"></span>`;
    return G.AV(players()[id], id, size);
  };
  const inIds = () => O.order.filter(id => O.ppl[id].st === "in");
  function addLate() {                          // phones that join after the first question watch and play for fun
    if (!phones()) return;
    Object.keys(players()).forEach(id => { if (!O.ppl[id]) { O.ppl[id] = {st: "late", pass: true, got: 0, outAt: -1}; O.order.push(id); } });
  }

  /* ---------- live data ---------- */
  function push(extra) {
    if (!phones() || !G.live.code || !window.Live) return;
    G.hostSetState({game: "onepct", gameId: O.gameId, n: O.i + 1, total: set().qs.length, lv: LV()[O.i] || 0, title: set().title, ...extra}).catch(() => {});
  }
  function resState() {
    const r = {}, q = Q();
    O.order.forEach(id => {
      if (!players()[id]) return;
      const p = O.ppl[id], a = O.ans[id];
      r[id] = {s: p.st, p: p.pass ? 1 : 0, g: p.got, o: p.outAt};
      if (O.phase === "reveal" || O.phase === "end") {
        r[id].r = p.res || (a == null ? "none" : a === "~pass" ? "pass" : correct(q, a) ? "ok" : "no");
        if (a != null && a !== "~pass") r[id].a = String(showAns(q, a)).slice(0, 40);
      }
    });
    return r;
  }
  let subscribed = false;
  function subscribe() {
    if (subscribed || !window.Live || !G.live.code) return;
    subscribed = true;
    G.onAnswers(all => onAnswers(all || {}));
  }
  function onAnswers(all) {
    if (O.phase !== "question" || !O.key) return;
    let fresh = false;
    for (const id of Object.keys(all)) {
      const v = all[id] && all[id][O.key];
      if (v == null || O.seen[id]) continue;
      O.seen[id] = true;
      addLate();
      if (!O.ppl[id]) continue;
      if (v === "~pass") { if (O.ppl[id].st !== "in" || O.ppl[id].pass || !passOK()) continue; }
      O.ans[id] = v; fresh = true;
    }
    if (fresh) { liveBits(); const ids = inIds().filter(id => players()[id] && players()[id].online !== false);
      if (ids.length && ids.every(id => O.ans[id] != null)) { clearTimeout(O.autoT); O.autoT = setTimeout(() => { if (O.phase === "question") lock(); }, 500); } }
  }
  const passOK = () => O.cfg.passes && !isLast();

  /* ---------- marking ---------- */
  function correct(q, a) {
    if (q.kind === "mc") return Number(a) === q.ans;
    if (q.kind === "num") return a !== "" && Number(String(a).replace(/[, ]/g, "")) === q.ans;
    return [q.ans].concat(q.accept || []).map(norm).includes(norm(a));
  }
  function showAns(q, a) {
    if (q.kind === "mc") return q.opts[a] != null ? `${letter(a)} · ${optText(q.opts[a])}` : "?";
    return q.kind === "num" ? String(a) : String(a).toUpperCase();
  }
  const answerText = q => q.kind === "mc" ? optText(q.opts[q.ans]) : String(q.ans);

  /* ---------- the game ---------- */
  function begin() {
    if (phones() && !G.live.code) return G.openLive();
    G.stopOthers && G.stopOthers();
    O.gameId = "op" + Date.now().toString(36); O.i = 0; O.hist = []; O.fun = false; O.awarded = false; O.endArm = 0;
    snapshot(); O.phase = "intro";
    if (phones()) { subscribe(); G.clearGame().catch(() => {}); push({phase: "intro", res: resState()}); }
    draw(); snd("hsTime");
  }
  function goLevel() {
    stopTimers();
    if (O.i === 0 && O.phase === "intro") { snapshot(); O.lastLeft = inIds().length; }
    O.phase = "level"; O.ans = {}; O.seen = {}; O.key = ""; O.rvAnim = false;
    push({phase: "level", res: resState()});
    draw();
    O.autoT = setTimeout(() => { if (O.phase === "level") ask(); }, G.reduceMotion() ? 1200 : 2900);
  }
  function ask() {
    stopTimers();
    const q = Q();
    O.phase = "question"; O.key = O.gameId + "q" + O.i; O.ans = {}; O.seen = {};
    O.endsAt = performance.now() + O.cfg.time * 1000;
    push({phase: "question", askKey: O.key, kind: q.kind, opts: q.kind === "mc" ? q.opts.map(optText) : null, passOK: passOK(), secs: O.cfg.time, res: resState()});
    draw();
    O.tick = setInterval(tick, 200);
  }
  function tick() {
    if (O.phase !== "question") return;
    const ms = O.endsAt - performance.now();
    updClock(ms);
    const s = Math.ceil(ms / 1000);
    if (s !== O.lastTick) { O.lastTick = s; if (s <= 5 && s > 0) snd("hsTick"); }
    if (ms <= 0) { snd("hsTime"); lock(); }
  }
  function lock() {
    if (O.phase !== "question") return;
    stopTimers(); O.phase = "locked";
    push({phase: "locked", askKey: "", res: resState()});
    draw();
  }
  function reveal() {
    stopTimers();
    const q = Q(), lv = O.i;
    O.lastLeft = inIds().length;
    let stay = 0, out = 0, passed = 0;
    O.order.forEach(id => {
      const p = O.ppl[id]; p.res = null;
      if (p.st !== "in") return;
      if (!tracked()) return;
      if (!phones()) { stay++; p.got++; return; }       // paper: the host taps the teams that are out
      const a = O.ans[id];
      if (a === "~pass") { p.pass = true; p.passAt = lv; p.got++; passed++; stay++; }
      else if (a != null && correct(q, a)) { p.got++; stay++; }
      else { p.st = "out"; p.outAt = lv; out++; }
    });
    O.hist[lv] = {stay, out, passed};
    O.phase = "reveal"; O.rvAnim = true;
    push({phase: "reveal", askKey: "", ans: answerText(q), res: resState()});
    draw();
    snd(out && !stay ? "hsWarn" : "hsGot");
  }
  /* The host can change a result: a misspelt answer they'll allow, or (on paper) a team that got it wrong. */
  function toggle(id) {
    if (O.phase !== "reveal") return;
    const p = O.ppl[id], lv = O.i, h = O.hist[lv];
    if (!p || p.st === "late") return;
    if (phones()) {                               // put a player back in (a spelling the host will allow)
      if (!(p.st === "out" && p.outAt === lv)) return;
      p.st = "in"; p.outAt = -1; p.got++; h.out--; h.stay++; p.res = "ok";
    } else {                                      // paper: in → out → pass (if it still has one) → in
      const mark = p.outAt === lv ? "out" : p.passAt === lv ? "pass" : p.st === "in" ? "in" : null;
      if (!mark) return;
      if (mark === "out") { p.st = "in"; p.outAt = -1; p.got++; h.out--; h.stay++; }
      if (mark === "pass") { p.pass = false; p.passAt = -1; h.passed--; }
      const canPass = O.cfg.passes && !p.pass && !isLast();
      const nx = mark === "in" ? "out" : mark === "out" && canPass ? "pass" : "in";
      if (nx === "out") { p.st = "out"; p.outAt = lv; p.got--; h.out++; h.stay--; }
      if (nx === "pass") { p.pass = true; p.passAt = lv; h.passed++; }
    }
    O.rvAnim = false;
    push({phase: "reveal", askKey: "", ans: answerText(Q()), res: resState()});
    draw();
  }
  function next() {
    stopTimers();
    if (isLast() || (!inIds().length && tracked() && !O.fun)) return finish();
    O.i++; goLevel();
  }
  function playOn() { O.fun = true; O.i++; goLevel(); }
  function finish() {
    stopTimers(); O.phase = "end";
    if (!O.awarded && tracked()) {
      O.awarded = true;
      standings().forEach(r => { if (r.pts) r.ids.forEach(id => { const p = O.ppl[id]; if (p.team != null) G.award(p.team, r.pts); else if (players()[id]) G.awardPlayer(id, r.pts); }); });
    }
    push({phase: "end", askKey: "", res: resState(), win: O.order.filter(id => O.ppl[id].st === "in").length});
    draw(); snd("hsTime");
  }
  function standings() {                         // groups of equal progress, best first, with 3 / 2 / 1 points
    const ids = O.order.filter(id => O.ppl[id].st !== "late");
    const byGot = {}; ids.forEach(id => { const g = O.ppl[id].got; (byGot[g] = byGot[g] || []).push(id); });
    let rank = 1;
    return Object.keys(byGot).map(Number).sort((a, b) => b - a).map(g => { const r = {got: g, ids: byGot[g], rank, pts: g > 0 && rank <= 3 ? 4 - rank : 0}; rank += byGot[g].length; return r; });
  }
  function leave() {
    const live = O.phase !== "setup";
    stopTimers(); O.phase = "setup"; O.endArm = 0;
    if (live && phones() && window.Live && G.live.code) { G.clearGame().catch(() => {}); G.hostSetState({phase: "lobby", game: null, locked: false}).catch(() => {}); }
  }
  function stopTimers() { clearInterval(O.tick); clearTimeout(O.autoT); O.tick = O.autoT = null; }

  /* ---------- drawing ---------- */
  function clockSVG(pct, lit, cls = "") {
    let dots = "";
    for (let k = 0; k < 30; k++) {
      const a = (-90 - k * 12) * Math.PI / 180, x = 100 + 84 * Math.cos(a), y = 100 + 84 * Math.sin(a);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" class="${k < 30 - lit ? "off" : ""}"/>`;
    }
    return `<svg viewBox="0 0 200 200" class="of-clock ${cls}"><circle cx="100" cy="100" r="84" class="track"/><g class="lights">${dots}</g>
      <text x="100" y="112" text-anchor="middle" class="pct">${pct}<tspan class="pc" dy="-22" dx="2">%</tspan></text></svg>`;
  }
  function updClock(ms) {
    const el = document.getElementById("ofClockLights"), s = document.getElementById("ofSecs");
    const lit = Math.max(0, Math.ceil(ms / (O.cfg.time * 1000) * 30));
    if (el) el.querySelectorAll("circle").forEach((c, k) => c.classList.toggle("off", k < 30 - lit));
    if (s) { const v = Math.max(0, Math.ceil(ms / 1000)); s.textContent = v; s.classList.toggle("low", v <= 5); }
  }
  function ladder() {
    const lv = LV(), cur = O.phase === "end" ? lv.length : O.i;
    return `<ol class="of-ladder" aria-label="Levels">${lv.map((p, k) => {
      const h = O.hist[k], st = k < cur || (k === cur && h && O.phase === "reveal") ? "past" : k === cur ? "cur" : "next";
      return `<li class="${st}"><b>${p}<small>%</small></b>${h && tracked() ? `<span class="ct"><i class="g" title="Stayed in">${h.stay}</i>${h.out ? `<i class="r" title="Went out">${h.out}</i>` : ""}</span>` : ""}</li>`;
    }).join("")}</ol>`;
  }
  function leftPanel() {
    if (!tracked()) return `<div class="of-left paper"><span class="lbl">On paper</span><p>Write your answer down. Get one wrong and you're out.</p></div>`;
    const n = inIds().length, total = O.order.filter(id => O.ppl[id].st !== "late").length;
    const T = phones() && G.onlineOn && G.online && G.online.group === "teams" ? G.online.teams : null;
    const teams = T ? `<div class="of-tleft">${T.map((t, i) => { const mine = O.order.filter(id => O.ppl[id].st !== "late" && (teamOf(id) || {}).i === i), lft = mine.filter(id => O.ppl[id].st === "in").length;
      return `<span style="--tc:${G.TC[i % G.TC.length]}"><b>${esc(t.name)}</b><em>${lft}</em></span>`; }).join("")}</div>` : "";
    const dots = O.order.filter(id => O.ppl[id].st !== "late").slice(0, 60).map(id => `<span class="${O.ppl[id].st === "in" ? "in" : "gone"}" title="${esc(nameOf(id))}">${av(id, total > 30 ? 18 : 24)}</span>`).join("");
    return `<div class="of-left"><span class="lbl">${paperTeams() ? "Teams left" : "Still in"}</span>
      <span class="of-big mono" id="ofLeft" data-from="${O.rvAnim ? O.lastLeft : n}" data-to="${n}">${O.rvAnim ? O.lastLeft : n}</span><span class="of-of">of ${total}</span>
      ${teams}<div class="of-dots">${dots}</div></div>`;
  }
  function optsHTML(q) {
    if (q.kind !== "mc") return "";
    const rv = O.phase === "reveal", counts = q.opts.map(() => 0);
    if (rv) O.order.forEach(id => { const a = O.ans[id]; if (typeof a === "number" && counts[a] != null && O.ppl[id].st !== "late") counts[a]++; });
    const tot = counts.reduce((a, b) => a + b, 0) || 1, pics = q.opts.some(o => o.pic || o.svg);
    return `<div style="--n:${q.opts.length}" class="of-opts n${q.opts.length} ${pics ? "pics" : ""} ${rv ? "rv" : ""} ${rv && !O.rvAnim ? "fin" : ""}">${q.opts.map((o, k) => {
      const t = optText(o), hl = typeof o === "object" && o.hl;
      let label = esc(t);
      if (hl && rv) label = t.includes(hl) ? esc(t).replace(hl, `<mark>${hl}</mark>`) : [...t].map(c => hl.includes(c) ? `<mark>${c}</mark>` : esc(c)).join("");
      return `<div class="of-opt ${rv ? (k === q.ans ? "right" : "wrong") : ""}" style="--d:${(0.15 + k * .12).toFixed(2)}s">
        <span class="lt">${letter(k)}</span>${typeof o === "object" ? ART.optPic(o) : ""}<span class="tx">${label}</span>
        ${rv && phones() ? `<span class="bar" style="--w:${(counts[k] / tot).toFixed(3)}"><i></i><b class="mono">${counts[k]}</b></span>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function others(q) {                           // the wrong answers typed in, so the host can allow a spelling
    if (q.kind === "mc" || !phones()) return "";
    const c = {};
    O.order.forEach(id => { const a = O.ans[id]; if (a == null || a === "~pass" || correct(q, a) || O.ppl[id].st === "late") return; const k = showAns(q, a); c[k] = (c[k] || 0) + 1; });
    const list = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return list.length ? `<p class="of-others">Other answers: ${list.map(([a, n]) => `<b>${esc(a)}</b>${n > 1 ? ` ×${n}` : ""}`).join(" · ")}</p>` : "";
  }
  function resultsStrip() {
    if (!tracked()) return "";
    const lv = O.i, outs = O.order.filter(id => O.ppl[id].outAt === lv), passes = O.order.filter(id => O.ppl[id].passAt === lv);
    const stay = O.order.filter(id => O.ppl[id].st === "in" && O.ppl[id].passAt !== lv);
    const chip = (id, cls, k) => `<button type="button" class="of-chip ${cls}" data-tog="${esc(id)}" style="--d:${(0.6 + k * .12).toFixed(2)}s">${av(id, 22)}<span>${esc(nameOf(id))}</span></button>`;
    const paperIn = !phones() ? stay.map((id, k) => chip(id, "in", k)).join("") : "";
    return `<div class="of-res ${O.rvAnim ? "" : "fin"}">
      <div class="grp stay"><span class="h"><i></i>${phones() ? "Stayed in" : "Still in"} <b class="mono">${stay.length + passes.length}</b></span>${paperIn || `<div class="mini">${stay.slice(0, 24).map(id => av(id, 20)).join("")}${stay.length > 24 ? `<em>+${stay.length - 24}</em>` : ""}</div>`}</div>
      ${passes.length || O.cfg.passes ? `<div class="grp pass"><span class="h"><i></i>Used their pass <b class="mono">${passes.length}</b></span><div class="chips">${passes.map((id, k) => chip(id, "pass", k)).join("") || `<em class="none">Nobody this time</em>`}</div></div>` : ""}
      <div class="grp out"><span class="h"><i></i>Out <b class="mono">${outs.length}</b></span><div class="chips">${outs.map((id, k) => chip(id, "out", k)).join("") || `<em class="none">Nobody this time</em>`}</div></div>
      <p class="of-tap">${phones() ? "Tap a name to change their result." : "Tap a team that got it wrong. Tap again to use its pass."}</p></div>`;
  }
  function vSetup() {
    const C = O.cfg, P = players(), ids = Object.keys(P), sets = SETS();
    const seg = (name, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
    const kinds = s => { const k = {mc: 0, word: 0, num: 0, pic: 0}; s.qs.forEach(q => { k[q.kind]++; if (q.stim || (q.opts && q.opts.some(o => o.pic || o.svg))) k.pic++; }); return `${k.pic} with pictures · ${k.word} words · ${k.num} numbers`; };
    const who = phones() ? (!G.live.code
      ? `<span><b>Phones needed.</b> Start a live session so players can join.</span><button type="button" class="linkbtn" id="ofLive">${G.PHONE} Go online</button>`
      : `<span>${ids.length ? `<b>${plural(ids.length, "player")}</b> joined` : "Nobody's joined yet"} · code <b class="mono">${esc(G.live.code)}</b></span><button type="button" class="linkbtn" id="ofLive">Show the code</button>`)
      : paperTeams() ? `<span><b>${plural(G.teams().length, "team")}</b> on paper. You'll tap the teams that go out.</span>` : `<span>Everyone plays on paper. Show teams in the bottom bar to track who's still in.</span>`;
    const can = !phones() || (G.live.code && ids.length);
    return `<section class="game fit onepct of-setup">
      <div class="of-shead"><div><h1>Only the Few</h1><p>Fifteen questions, from one 90% of people should get right down to one only 1% can. One wrong answer and you're out.</p></div></div>
      <div class="panel of-setcard">
        <div class="of-sets">${sets.map((s, k) => `<button type="button" class="of-setbtn ${k === C.set ? "on" : ""}" data-pick="${k}"><span class="ttl">${esc(s.title)}</span><span class="bl">${esc(s.blurb)}</span><span class="mx">${kinds(s)}</span></button>`).join("")}</div>
        <div class="of-field"><span>Answers</span>${seg("mode", [["phones", "On phones"], ["paper", "On paper"]], C.mode)}</div>
        <div class="of-field"><span>Time per question</span>${seg("time", TIMES.map(t => [t, t + " s"]), C.time)}</div>
        <div class="of-field"><span>One pass each</span>${seg("passes", [["true", "On"], ["false", "Off"]], C.passes)}</div>
        <div class="of-foot">${who}<button type="button" class="btn primary of-startbtn" id="ofStart" ${can ? "" : "disabled"}>Start ${esc(set().title)}</button></div>
      </div>
    </section>`;
  }
  function vStage() {
    const q = Q(), lv = LV()[O.i];
    const exit = `<button type="button" class="of-x ${O.endArm ? "arm" : ""}" id="ofExit" aria-label="End the game">${O.endArm ? "End the game?" : "×"}</button>`;
    if (O.phase === "intro") {
      const n = phones() ? Object.keys(players()).length : O.order.length;
      return `<div class="of-stage intro">${exit}${ladder()}
        <div class="of-hero"><span class="of-kick">${esc(set().title)} · 15 questions</span><h1>Only the Few</h1>
          <p>Fifteen questions, from one 90% of people should get right down to one only 1% can. Get one wrong and you're out.${O.cfg.passes ? " Everyone has <b>one pass</b>, but not on the last question." : ""}</p>
          <div class="of-intro-who">${tracked() ? `<b class="mono">${n}</b> ${phones() ? (n === 1 ? "player" : "players") : (n === 1 ? "team" : "teams")} ready` : "Pens and paper ready"}</div>
          <button type="button" class="btn primary xl of-go" id="ofNext">The 90% question <kbd>Space</kbd></button></div></div>`;
    }
    if (O.phase === "level") {
      return `<div class="of-stage level">${exit}${ladder()}
        <div class="of-levelup">${clockSVG(lv, 30, "big")}<p>One that <b>${lv}%</b> of people should get right.</p>${tracked() ? `<span class="of-still">${plural(inIds().length, phones() ? "player" : "team")} still in</span>` : ""}</div></div>`;
    }
    if (O.phase === "end") return vEnd(exit);
    const rv = O.phase === "reveal", wait = O.phase === "question";
    const ms = wait ? O.endsAt - performance.now() : 0, lit = wait ? Math.max(0, Math.ceil(ms / (O.cfg.time * 1000) * 30)) : 0;
    const stim = q.stim ? {...q.stim} : null;
    if (stim && stim.t === "seq" && q.kind === "mc") stim._ans = q.opts[q.ans].svg;
    const nIn = inIds().filter(id => !phones() || players()[id]).length, got = Object.keys(O.ans).filter(id => O.ppl[id] && O.ppl[id].st === "in").length;
    const status = !phones() ? (wait ? "Write your answer down" : rv ? "" : "Pens down") : wait ? `<span id="ofIn"><b class="mono">${got}</b> of ${nIn} answered</span>` : rv ? "" : "Answers are in";
    const btn = wait ? ["Lock answers", "ofLock"] : O.phase === "locked" ? ["Reveal the answer", "ofReveal"] : isLast() ? ["See who made it", "ofNext"] : !inIds().length && tracked() && !O.fun ? ["See the results", "ofNext"] : [`The ${LV()[O.i + 1]}% question`, "ofNext"];
    const answer = rv ? `<div class="of-answer ${O.rvAnim ? "" : "fin"}"><span class="lbl">The answer</span><b>${esc(answerText(q))}</b><p>${esc(q.why)}</p>${others(q)}</div>` : "";
    const hint = !rv && q.kind !== "mc" ? `<p class="of-hint">${q.kind === "num" ? "Answer with a number" : "Type your answer"}${phones() ? " on your phone" : ""}</p>` : "";
    return `<div class="of-stage play ${O.phase}">${exit}${ladder()}
      <div class="of-main">
        <aside class="of-side"><div class="of-clockw" id="ofClockLights">${clockSVG(lv, lit)}</div>
          ${wait ? `<span class="of-secs mono" id="ofSecs">${Math.max(0, Math.ceil(ms / 1000))}</span>` : `<span class="of-secs done">${rv ? "" : "Time"}</span>`}
          ${leftPanel()}</aside>
        <section class="of-board ${q.stim ? "has-stim" : "no-stim"} k-${q.kind}">
          <h2 class="of-q">${esc(q.q)}</h2>
          ${stim ? `<div class="of-stimbox">${ART.stim(stim, rv && !O.rvAnim)}</div>` : ""}
          ${optsHTML(q)}${hint}${answer}
          ${rv ? resultsStrip() : ""}
        </section>
      </div>
      <footer class="of-foot2"><span class="of-status">${status}</span>
        ${rv && !inIds().length && tracked() && !O.fun && !isLast() ? `<button type="button" class="btn ghost" id="ofFun">Keep playing for fun</button>` : ""}
        <button type="button" class="btn primary of-nextbtn" id="${btn[1]}">${btn[0]} <kbd>Space</kbd></button></footer></div>`;
  }
  function vEnd(exit) {
    const st = standings(), winners = O.order.filter(id => O.ppl[id].st === "in");
    const furthest = st[0], lv = LV();
    const reached = g => g >= lv.length ? "all 15" : g === 0 ? "none" : `${g} · to the ${lv[g - 1]}%`;
    let head;
    if (!tracked()) head = `<h1>That's the 1%</h1><p>Anyone who got all fifteen is one of the few.</p>`;
    else if (winners.length) head = `<span class="of-kick">The few</span><h1>${winners.length === 1 ? esc(nameOf(winners[0])) + " made it" : plural(winners.length, phones() ? "player" : "team") + " made it"}</h1>
      <div class="of-winners">${winners.slice(0, 12).map(id => `<span>${av(id, 64)}<b>${esc(nameOf(id))}</b></span>`).join("")}</div>`;
    else head = `<span class="of-kick">Nobody reached the 1%</span><h1>${furthest && furthest.got ? `Furthest: the ${lv[furthest.got - 1]}% question` : "Nobody got one right"}</h1>`;
    const T = phones() && G.onlineOn && G.online && G.online.group === "teams" ? G.online.teams.map((t, i) => {
      const ids = O.order.filter(id => (teamOf(id) || {}).i === i && O.ppl[id].st !== "late"); const avg = ids.length ? ids.reduce((a, id) => a + O.ppl[id].got, 0) / ids.length : 0;
      return {t, i, avg, n: ids.length}; }).sort((a, b) => b.avg - a.avg) : null;
    const rows = tracked() ? st.slice(0, 8).map(r => `<div class="of-row"><span class="rk mono">${r.ids.length > 1 ? "=" : ""}${G.ordinal(r.rank)}</span><span class="who">${r.ids.slice(0, 8).map(id => `<span>${av(id, 26)}${esc(nameOf(id))}</span>`).join("")}${r.ids.length > 8 ? `<em>+${r.ids.length - 8}</em>` : ""}</span><span class="got">${r.got} right</span>${r.pts ? `<span class="pts">+${r.pts}</span>` : ""}</div>`).join("") : "";
    return `<div class="of-stage end">${exit}${ladder()}
      <div class="of-final"><div class="of-fhead">${head}</div>
        ${tracked() ? `<div class="of-fgrid"><div class="panel of-stand"><h2>How far everyone got</h2>${rows}<p class="hint">The top three score 3, 2 and 1 on the scoreboard.</p></div>
          ${T ? `<div class="panel of-stand"><h2>Teams</h2>${T.map(x => `<div class="of-row"><span class="tdot" style="--tc:${G.TC[x.i % G.TC.length]}"></span><span class="who"><b>${esc(x.t.name)}</b></span><span class="got">${x.avg.toFixed(1)} right on average</span></div>`).join("")}<p class="hint">Average questions survived per player.</p></div>` : ""}</div>` : ""}
        <div class="of-fbtns"><button type="button" class="btn" id="ofAgain">Choose another set</button><button type="button" class="btn primary" id="ofReplay">Play ${esc(SETS()[(O.cfg.set + 1) % SETS().length].title)} next</button></div></div></div>`;
  }
  function liveBits() {
    const el = document.getElementById("ofIn");
    if (!el) return;
    const nIn = inIds().filter(id => players()[id]).length, got = Object.keys(O.ans).filter(id => O.ppl[id] && O.ppl[id].st === "in").length;
    el.innerHTML = `<b class="mono">${got}</b> of ${nIn} answered`;
  }
  function countDown() {                          // the big "still in" number ticks down after a reveal
    const el = document.getElementById("ofLeft");
    if (!el || !O.rvAnim) return;
    const from = +el.dataset.from, to = +el.dataset.to;
    if (from === to) return;
    const t0 = performance.now() + 900, dur = 1100;
    const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); else el.classList.add("land"); };
    requestAnimationFrame(step);
  }

  function render(root) {
    O.root = root;
    if (!G) return;
    if (O.phase !== "setup" && phones() && !G.live.code) { stopTimers(); O.phase = "setup"; }   // the live session ended
    root.innerHTML = O.phase === "setup" ? vSetup() : vStage();
    document.body.classList.toggle("of-on", O.phase !== "setup");
    wire(root);
    fitStim(); requestAnimationFrame(fitStim);
    if (O.phase === "reveal" && O.rvAnim) setTimeout(() => { O.rvAnim = false; }, 60);
    if (O.phase === "reveal") { countDown(); if (O.rvAnim) requestAnimationFrame(() => requestAnimationFrame(() => { const s = root.querySelector(".of-stimw"); if (s) s.classList.add("rv"); })); }
    G.setKey(onKey);
  }
  /* Shrink a question's picture to fit the space left for it (the answer and results take room at the reveal). */
  function fitStim() {
    const box = O.root && O.root.querySelector(".of-stimbox"), el = box && box.querySelector(".of-stimw>*");
    if (!el) return;
    el.style.setProperty("--fit", 1);
    const grow = el.classList.contains("of-count") ? 1 : 1.6;
    const k = Math.min(grow, (box.clientWidth - 8) / Math.max(1, el.scrollWidth, el.offsetWidth), (box.clientHeight - 8) / Math.max(1, el.scrollHeight, el.offsetHeight));
    el.style.setProperty("--fit", Math.max(.3, k).toFixed(3));
  }
  window.addEventListener("resize", () => { if (O.phase !== "setup") fitStim(); });
  const draw = () => { if (O.root && G.isCurrent()) render(O.root); };
  function wire(root) {
    const on = (id, fn) => { const el = root.querySelector("#" + id); if (el) el.onclick = fn; };
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => {
      const k = b.dataset.set, v = b.dataset.v; O.cfg[k] = k === "time" ? +v : k === "passes" ? v === "true" : v; saveCfg(); draw(); });
    root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { O.cfg.set = +b.dataset.pick; saveCfg(); draw(); });
    root.querySelectorAll("[data-tog]").forEach(b => b.onclick = () => toggle(b.dataset.tog));
    on("ofLive", () => G.openLive());
    on("ofStart", begin);
    on("ofNext", () => O.phase === "intro" ? goLevel() : O.phase === "reveal" ? next() : null);
    on("ofLock", lock); on("ofReveal", reveal); on("ofFun", playOn);
    on("ofAgain", () => { leave(); draw(); });
    on("ofReplay", () => { O.cfg.set = (O.cfg.set + 1) % SETS().length; saveCfg(); leave(); begin(); });
    on("ofExit", () => {
      if (O.phase === "end" || O.endArm) { leave(); draw(); return; }
      O.endArm = 1; draw(); setTimeout(() => { if (O.endArm) { O.endArm = 0; draw(); } }, 3000);
    });
  }
  function onKey(e) {
    if (O.phase === "setup") return;
    if (e.code === "Escape" && O.endArm) { O.endArm = 0; draw(); return; }
    if (!["Space", "Enter", "ArrowRight", "PageDown"].includes(e.code) || e.repeat) return;
    e.preventDefault();
    if (O.phase === "intro") goLevel();
    else if (O.phase === "level") ask();
    else if (O.phase === "question") lock();
    else if (O.phase === "locked") reveal();
    else if (O.phase === "reveal") next();
  }
  const ART = window.OnePctArt;
  function onPlayers() { if (O.phase === "setup" && G && G.isCurrent()) draw(); else if (O.phase === "question") liveBits(); }
  window.OnePct = {init(api) { G = api; loadCfg(); }, render, leave, onPlayers, _O: O};
})();
