/* Pip · Only the Few (projector). A 1% Club-style round: 15 questions from the 90% question down to the 1% question.
   Nobody leaves. Everyone answers every question. Until your first wrong answer you're IN THE CLUB, where a right answer
   is worth more as the questions get harder (1, then 2, then 3, and 10 for the 1% jackpot). After a wrong answer you're
   in THE CROWD and every right answer scores 1. A pass (one each, not on the last question) keeps you in the club but
   scores nothing. At the end, individuals get their points ÷ 5 on Pip's scoreboard; in team play the teams' totals are
   ranked and the top three teams get 3, 2 and 1.
   Registered in GAMES (index.html) as `onepct`, which hands this file what it needs through OnePct.init(api).
   Questions: js/onepct-questions.js. Drawings: js/onepct-art.js + css/onepct.css. Music: js/onepct-music.js.
   Phones: js/onepct-phone.js. Live data: a fresh `askKey` per question; each phone writes one answer to
   answers/<uid>/<askKey> (an option index, a number, a word of 40 letters at most, or "~pass").
   Show pacing: the gap between rounds and the reveal run to time and can't be skipped. */
(function () {
  "use strict";
  let G = null;
  const SETS = () => window.OnePctSets ? OnePctSets.sets : [];
  const LV = () => window.OnePctSets ? OnePctSets.LV : [];
  const VAL = [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 10];     // a right answer in the club; the crowd always scores 1
  const TIMES = [20, 30, 45, 60];
  const LEVEL_MS = 4800, RISE = 1.6;                                // the gap between rounds; the reveal's drum-roll
  const O = {
    phase: "setup", cfg: {set: 0, mode: "phones", time: 30, passes: true},
    gameId: "", i: 0, ppl: {}, order: [], marks: {}, answers: [], acc: [], key: "", seen: {}, endsAt: 0,
    tick: null, autoT: null, timers: [], rvAnim: false, waitUntil: 0, tl: null, awarded: null, endArm: 0, root: null, lastHTML: "",
  };
  const esc = s => G.esc(String(s));
  const M = () => window.OnePctMusic || {};
  const music = (k, ...a) => { try { const f = M()[k]; if (f) f(...a); } catch (e) {} };
  const set = () => SETS()[O.cfg.set] || SETS()[0];
  const Q = (i = O.i) => set().qs[i];
  const isLast = () => O.i >= set().qs.length - 1;
  const players = () => (G.live && G.live.players) || {};
  const phones = () => O.cfg.mode === "phones";
  const paperTeams = () => !phones() && G.teamMode() && G.teams().length > 0;
  const tracked = () => phones() || paperTeams();
  const onlineTeams = () => phones() && G.onlineOn && G.online && G.online.group === "teams" ? G.online.teams : null;
  const teamPlay = () => paperTeams() || !!onlineTeams();
  const norm = v => String(v == null ? "" : v).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const letter = k => "ABCD"[k];
  const optText = o => typeof o === "string" ? o : o.t;
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;
  const ptsTxt = n => `${n} ${n === 1 ? "pt" : "pts"}`;
  const later = (ms, fn) => { const t = setTimeout(fn, ms); O.timers.push(t); return t; };

  function loadCfg() { const s = G.store.get("onepct", null); if (s) Object.assign(O.cfg, s); if (!SETS()[O.cfg.set]) O.cfg.set = 0; }
  const saveCfg = () => G.store.set("onepct", O.cfg);

  /* ---------- who's playing ---------- */
  function teamOf(id) {
    const p = O.ppl[id];
    if (p && p.team != null) return {i: p.team, name: (G.teams()[p.team] || {}).name || "Team " + (p.team + 1), col: G.TC[p.team % G.TC.length]};
    const T = onlineTeams(), on = G.online;
    if (!T || on.of[id] == null || !T[on.of[id]]) return null;
    return {i: on.of[id], name: T[on.of[id]].name, col: G.TC[on.of[id] % G.TC.length]};
  }
  function snapshot() {
    O.ppl = {}; O.order = []; O.marks = {};
    if (phones()) {
      const P = players();
      Object.keys(P).sort((a, b) => (P[a].joined || 0) - (P[b].joined || 0)).forEach(id => { O.ppl[id] = {from: 0}; O.order.push(id); O.marks[id] = []; });
    } else if (paperTeams()) {
      G.teams().forEach((t, i) => { const id = "t" + i; O.ppl[id] = {from: 0, team: i}; O.order.push(id); O.marks[id] = []; });
    }
  }
  function addLate() {                                             // phones that join mid-game start in the crowd
    if (!phones() || O.phase === "setup" || O.phase === "intro") return;
    Object.keys(players()).forEach(id => { if (!O.ppl[id]) { O.ppl[id] = {from: O.i, late: true}; O.order.push(id); O.marks[id] = []; } });
  }
  function nameOf(id) { const p = O.ppl[id]; if (p && p.team != null) return teamOf(id).name; const P = players()[id]; return P ? P.name : "Player"; }
  const av = (id, size) => {
    const p = O.ppl[id];
    if (p && p.team != null) return `<span class="of-tdot" style="--tc:${G.TC[p.team % G.TC.length]};width:${size}px;height:${size}px"></span>`;
    return G.AV(players()[id], id, size);
  };

  /* ---------- scoring: everything is replayed from each player's marks ("ok" | "no" | "none" | "pass") ---------- */
  function state(id, upto = O.i) {                                  // after the levels up to and including `upto`
    const p = O.ppl[id] || {}, m = O.marks[id] || [];
    const s = {club: !p.late, pass: false, pts: 0, right: 0, leftAt: p.late ? -1 : null, last: null, wasClub: !p.late};
    for (let k = 0; k <= upto && k < 15; k++) {
      const mk = m[k];
      s.wasClub = s.club;
      if (mk == null) { s.last = null; continue; }
      let got = 0;
      if (mk === "pass" && s.club && !s.pass) { s.pass = true; }
      else if (mk === "ok") { got = s.club ? VAL[k] : 1; s.right++; }
      else if (s.club) { s.club = false; s.leftAt = k; }
      s.pts += got; s.last = {mk, got};
    }
    return s;
  }
  const clubIds = (upto = O.i) => O.order.filter(id => state(id, upto).club);
  function levelStats(k) {                                         // for the ladder: who stayed in the club, who left at k
    let stay = 0, left = 0;
    O.order.forEach(id => { const s = state(id, k); if (s.club) stay++; else if (s.leftAt === k) left++; });
    return {stay, left};
  }
  function board(upto = O.i) {                                     // leaders: teams in team play, otherwise players
    if (teamPlay()) {
      const T = paperTeams() ? G.teams() : onlineTeams(), rows = T.map((t, i) => ({i, name: t.name, pts: 0, club: 0, n: 0}));
      O.order.forEach(id => { const tm = teamOf(id); if (!tm || !rows[tm.i]) return; const s = state(id, upto); rows[tm.i].pts += s.pts; rows[tm.i].n++; if (s.club) rows[tm.i].club++; });
      return rows.sort((a, b) => b.pts - a.pts);
    }
    return O.order.map(id => ({id, name: nameOf(id), ...state(id, upto)})).sort((a, b) => b.pts - a.pts);
  }
  const ranked = rows => { let r = 0, prev = null; return rows.map((x, k) => { if (x.pts !== prev) { r = k + 1; prev = x.pts; } return {...x, rank: r}; }); };

  /* ---------- live data ---------- */
  function push(extra) {
    if (!phones() || !G.live.code || !window.Live) return;
    G.hostSetState({game: "onepct", gameId: O.gameId, n: O.i + 1, total: set().qs.length, lv: LV()[O.i] || 0, worth: VAL[O.i], title: set().title, ...extra}).catch(() => {});
  }
  function resState(show) {
    const r = {}, q = Q();
    O.order.forEach(id => {
      if (!players()[id]) return;
      const s = state(id, show ? O.i : O.i - 1), x = {c: s.club ? 1 : 0, p: s.pass ? 1 : 0, t: s.pts};
      if (show) { x.w = s.wasClub ? 1 : 0; x.m = (O.marks[id] || [])[O.i] || "none"; x.g = s.last ? s.last.got : 0; const a = (O.answers[O.i] || {})[id]; if (a != null && a !== "~pass") x.a = String(showAns(q, a)).slice(0, 40); }
      r[id] = x;
    });
    return r;
  }
  let subscribed = false;
  function subscribe() { if (subscribed || !window.Live || !G.live.code) return; subscribed = true; G.onAnswers(all => onAnswers(all || {})); }
  function onAnswers(all) {
    if (O.phase !== "question" || !O.key) return;
    let fresh = false;
    for (const id of Object.keys(all)) {
      const v = all[id] && all[id][O.key];
      if (v == null || O.seen[id]) continue;
      O.seen[id] = true; addLate();
      if (!O.ppl[id]) continue;
      if (v === "~pass") { const s = state(id, O.i - 1); if (!s.club || s.pass || !passOK()) continue; }
      (O.answers[O.i] = O.answers[O.i] || {})[id] = v; fresh = true;
    }
    if (fresh) {
      liveBits();
      const ids = O.order.filter(id => players()[id] && players()[id].online !== false);
      if (ids.length && ids.every(id => (O.answers[O.i] || {})[id] != null)) { clearTimeout(O.autoT); O.autoT = setTimeout(() => { if (O.phase === "question") lock(); }, 600); }
    }
  }
  const passOK = () => O.cfg.passes && !isLast();

  /* ---------- marking ---------- */
  function correct(q, a, k = O.i) {
    if (q.kind === "mc") return Number(a) === q.ans;
    if (q.kind === "num") return a !== "" && Number(String(a).replace(/[, ]/g, "")) === q.ans;
    return [q.ans].concat(q.accept || []).map(norm).includes(norm(a)) || (O.acc[k] || []).includes(norm(a));
  }
  function showAns(q, a) { if (q.kind === "mc") return q.opts[a] != null ? `${letter(a)} · ${optText(q.opts[a])}` : "?"; return q.kind === "num" ? String(a) : String(a).toUpperCase(); }
  const answerText = q => q.kind === "mc" ? optText(q.opts[q.ans]) : String(q.ans);
  function markLevel() {                                           // phones: from the answers; paper: everyone right until tapped
    const q = Q(), A = O.answers[O.i] || {};
    O.order.forEach(id => {
      const m = O.marks[id], a = A[id];
      if (!phones()) { if (m[O.i] == null) m[O.i] = "ok"; return; }
      if (a === "~pass") { const s = state(id, O.i - 1); m[O.i] = s.club && !s.pass ? "pass" : "none"; }
      else m[O.i] = a == null ? "none" : correct(q, a) ? "ok" : "no";
    });
  }

  /* ---------- the game ---------- */
  function begin() {
    if (phones() && !G.live.code) return G.openLive();
    G.stopOthers && G.stopOthers(); stopTimers();
    O.gameId = "op" + Date.now().toString(36); O.i = 0; O.answers = []; O.acc = []; O.awarded = null; O.endArm = 0; O.tl = null;
    snapshot(); O.phase = "intro";
    if (phones()) { subscribe(); G.clearGame().catch(() => {}); push({phase: "intro", res: resState()}); }
    draw(); music("intro");
  }
  function goLevel() {
    stopTimers();
    if (O.i === 0) snapshot();
    O.phase = "level"; O.key = ""; O.seen = {}; O.rvAnim = false; O.waitUntil = performance.now() + LEVEL_MS;
    push({phase: "level", res: resState()});
    draw(); music("level", O.i);
    O.autoT = setTimeout(() => { if (O.phase === "level") ask(); }, LEVEL_MS);
  }
  function ask() {
    stopTimers();
    const q = Q();
    O.phase = "question"; O.key = O.gameId + "q" + O.i; O.answers[O.i] = O.answers[O.i] || {}; O.seen = {};
    O.endsAt = performance.now() + O.cfg.time * 1000;
    push({phase: "question", askKey: O.key, kind: q.kind, opts: q.kind === "mc" ? q.opts.map(optText) : null, passOK: passOK(), secs: O.cfg.time, res: resState()});
    draw(); updClock(O.cfg.time * 1000);
    music("bedStart", O.i, O.cfg.time);
    O.tick = setInterval(tick, 200);
  }
  function tick() {
    if (O.phase !== "question") return;
    const ms = O.endsAt - performance.now();
    updClock(ms);
    if (ms <= 0) lock();
  }
  function lock() {
    if (O.phase !== "question") return;
    stopTimers(); O.phase = "locked"; music("timeUp");
    push({phase: "locked", askKey: "", res: resState()});
    draw();
  }
  function stimDur(html) {                                         // how long the picture's own reveal takes
    let m = 0; String(html).replace(/--d:(\d+(?:\.\d+)?)s/g, (_, x) => { m = Math.max(m, +x); return _; });
    return Math.min(5, Math.max(0.9, m + 0.9));
  }
  function reveal() {
    if (O.phase !== "locked") return;
    stopTimers();
    markLevel();
    O.phase = "reveal"; O.rvAnim = true;
    const q = Q(), sd = q.stim ? stimDur(window.OnePctArt.stim(q.stim)) : 0.6;
    const ta = RISE + (q.stim ? sd : 0.9), tr = ta + 1.5, tn = tr + 1.8;
    O.tl = {ta, tr, tn}; O.waitUntil = performance.now() + tn * 1000; O.revealAt = performance.now();
    push({phase: "locked", askKey: "", res: resState(), drum: 1});
    draw();
    music("reveal", RISE);
    later(ta * 1000, () => push({phase: "reveal", askKey: "", ans: answerText(q), res: resState(true)}));
    const st = levelStats(O.i);
    later(tr * 1000, () => music("outcome", st.left > 0));
    later(tn * 1000, () => { if (O.phase === "reveal" && O.rvAnim) { O.rvAnim = false; draw(); } });   // settle into the final picture
  }
  /* The host can change a result: tap a name (phones) or a team (paper), or allow a typed answer for everyone. */
  function toggle(id) {
    if (O.phase !== "reveal" || (O.rvAnim && performance.now() < O.revealAt + O.tl.tr * 1000)) return;
    const m = O.marks[id]; if (!m) return;
    const cur = m[O.i], before = state(id, O.i - 1);
    if (phones()) m[O.i] = cur === "ok" ? "no" : "ok";
    else m[O.i] = cur === "ok" ? "no" : cur === "no" && before.club && !before.pass && passOK() ? "pass" : "ok";
    redrawReveal();
  }
  function accept(a) {
    if (O.phase !== "reveal") return;
    (O.acc[O.i] = O.acc[O.i] || []).push(a);
    const A = O.answers[O.i] || {};
    O.order.forEach(id => { if (A[id] != null && A[id] !== "~pass" && norm(A[id]) === a) O.marks[id][O.i] = "ok"; });
    redrawReveal();
  }
  function redrawReveal() { O.rvAnim = false; push({phase: "reveal", askKey: "", ans: answerText(Q()), res: resState(true)}); draw(); }
  function next() {
    if (performance.now() < O.waitUntil) return;
    stopTimers();
    if (isLast()) return finish();
    O.i++; goLevel();
  }
  function finish() {
    stopTimers(); O.phase = "end"; O.waitUntil = performance.now() + 2500;
    if (!O.awarded && tracked()) O.awarded = award();
    push({phase: "end", askKey: "", res: resState(true), few: clubIds(14).length});
    draw(); music("finale", clubIds(14).length > 0);
  }
  function award() {                                               // what goes on Pip's scoreboard
    const got = {};
    if (teamPlay()) {
      ranked(board(14)).forEach(r => { const pts = r.pts > 0 && r.rank <= 3 ? 4 - r.rank : 0; got["t" + r.i] = pts; if (!pts) return; if (paperTeams()) G.award(r.i, pts); else G.awardTeam(r.i, pts); });
    } else {
      O.order.forEach(id => { const pts = Math.round(state(id, 14).pts / 5); got[id] = pts; if (pts > 0 && players()[id]) G.awardPlayer(id, pts); });
    }
    return got;
  }
  function leave() {
    const live = O.phase !== "setup";
    stopTimers(); music("stopAll"); O.phase = "setup"; O.endArm = 0; O.lastHTML = "";
    if (live && phones() && window.Live && G.live.code) { G.clearGame().catch(() => {}); G.hostSetState({phase: "lobby", game: null, locked: false}).catch(() => {}); }
  }
  function stopTimers() { clearInterval(O.tick); clearTimeout(O.autoT); O.timers.forEach(clearTimeout); O.timers = []; O.tick = O.autoT = null; }

  /* ---------- drawing ---------- */
  function clockSVG(label, lit, cls = "", pct = true) {     // label: the level (with %) or the seconds left
    let dots = "";
    for (let k = 0; k < 30; k++) {
      const a = (-90 - k * 12) * Math.PI / 180, x = 100 + 84 * Math.cos(a), y = 100 + 84 * Math.sin(a);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" class="${k < 30 - lit ? "off" : ""}" style="--k:${29 - k}"/>`;
    }
    const txt = label === "" ? "" : pct ? `<text x="100" y="101" text-anchor="middle" dominant-baseline="central" class="pct">${label}<tspan class="pc" dy="-0.55em" dx="1">%</tspan></text>`
      : `<text x="100" y="101" text-anchor="middle" dominant-baseline="central" class="secs" id="ofSecT">${label}</text>`;
    return `<svg viewBox="0 0 200 200" class="of-clock ${cls}"><circle cx="100" cy="100" r="84" class="track"/><g class="lights">${dots}</g>${txt}</svg>`;
  }
  function updClock(ms) {
    const el = document.getElementById("ofClockLights"), t = document.getElementById("ofSecT");
    const lit = Math.max(0, Math.ceil(ms / (O.cfg.time * 1000) * 30));
    if (el) { el.querySelectorAll(".lights circle").forEach((c, k) => c.classList.toggle("off", k < 30 - lit)); el.classList.toggle("low", ms <= 5500); }
    if (t) { const v = String(Math.max(0, Math.ceil(ms / 1000))); if (t.textContent !== v) { t.textContent = v; t.classList.remove("beat"); void t.getBBox(); t.classList.add("beat"); } }
  }
  function ladder() {
    const lv = LV(), cur = O.phase === "end" ? lv.length : O.i, rv = O.phase === "reveal";
    return `<ol class="of-ladder" aria-label="Levels">${lv.map((p, k) => {
      const done = k < cur || (k === cur && rv), st = done ? "past" : k === cur ? "cur" : "next";
      const tier = VAL[k] >= 10 ? "t4" : "t" + VAL[k];
      let sub = `<em class="val">${VAL[k] >= 10 ? "+10" : "+" + VAL[k]}</em>`;
      if (done && tracked()) { const h = levelStats(k); sub = `<span class="rem ${k === cur ? "now" : ""}" title="${h.stay} still in the club">${h.stay}${h.left ? `<small>−${h.left}</small>` : ""}</span>`; }
      return `<li class="${st} ${tier}"><b>${p}<small>%</small></b>${sub}</li>`;
    }).join("")}</ol>`;
  }
  /* The club: a seat per player (their own avatar, name below), in a fixed order like podiums on a stage.
     While answering, a tick lands on each seat as its answer comes in. At the reveal, players who used their pass
     glow violet; players who left the club flash red, then fade into the crowd. */
  function clubPanel(ctl = "") {
    if (!tracked()) return `<div class="of-club paper">${ctl ? `<div class="of-ctlrow">${ctl}</div>` : ""}<span class="lbl">On paper</span><p>You're in the club until your first wrong answer: 1 point a question to the 60%, 2 to the 30%, 3 to the 5% and 10 for the 1%. In the crowd, 1 point a right answer.</p></div>`;
    const rv = O.phase === "reveal", upto = rv ? O.i : O.i - 1, wait = O.phase === "question";
    const n = clubIds(upto).length, before = clubIds(O.i - 1).length, total = O.order.length;
    const cols = total <= 12 ? 4 : total <= 25 ? 5 : 6, size = total <= 12 ? 44 : total <= 25 ? 36 : 28;
    const A = O.answers[O.i] || {};
    const seats = O.order.map((id, k) => {
      const now = state(id, upto), was = state(id, O.i - 1), m = (O.marks[id] || [])[O.i];
      let cls = now.club ? "in" : "crowd", tag = "";
      if (rv && m === "pass") { cls = "in pass"; tag = `<em class="pt">PASS</em>`; }
      if (rv && was.club && !now.club) { cls = "crowd left"; tag = `<em class="ot">OUT</em>`; }
      const gain = rv && now.last && now.last.got ? `<i class="gain ${was.club ? "" : "cr"}">+${now.last.got}</i>` : "";
      const tick = (wait || O.phase === "locked") && A[id] != null ? " ans" : "";
      return `<button type="button" class="seat ${cls}${tick}" data-id="${esc(id)}" data-tog="${esc(id)}" style="--k:${k}" ${rv ? "" : "tabindex=-1"}>
        <span class="av">${av(id, size)}<i class="tk"></i></span><span class="nm">${esc(nameOf(id))}</span>${tag}${gain}</button>`;
    }).join("");
    return `<div class="of-club">
      <div class="of-chead"><span class="lbl">In the club</span>${ctl ? `<span class="of-ctlslot">${ctl}</span>` : ""}<span class="of-big mono" id="ofLeft" data-from="${before}" data-to="${n}">${rv && O.rvAnim ? before : n}</span><span class="of-of">of ${total}</span></div>
      <div class="of-seats" style="--cols:${cols};--sz:${size}px">${seats}</div>
      ${rv ? `<p class="of-tap">${phones() ? "Tap a seat to change a result" : "Tap the teams that got it wrong"}</p>` : ""}</div>`;
  }

  function optsHTML(q) {
    if (q.kind !== "mc") return "";
    const rv = O.phase === "reveal", counts = q.opts.map(() => 0), A = O.answers[O.i] || {};
    if (rv) Object.values(A).forEach(a => { if (typeof a === "number" && counts[a] != null) counts[a]++; });
    const tot = counts.reduce((a, b) => a + b, 0) || 1, pics = q.opts.some(o => o.pic || o.svg);
    return `<div style="--n:${q.opts.length}" class="of-opts n${q.opts.length} ${pics ? "pics" : ""} ${rv ? "rv" : ""} ${rv && !O.rvAnim ? "fin" : ""}">${q.opts.map((o, k) => {
      const t = optText(o), hl = typeof o === "object" && o.hl;
      let label = esc(t);
      if (hl && rv) label = t.includes(hl) ? esc(t).replace(hl, `<mark>${hl}</mark>`) : [...t].map(c => hl.includes(c) ? `<mark>${c}</mark>` : esc(c)).join("");
      return `<div class="of-opt ${rv ? (k === q.ans ? "right" : "wrong") : ""}" style="--d:${(k * .35).toFixed(2)}s">
        <span class="lt">${letter(k)}</span>${typeof o === "object" ? window.OnePctArt.optPic(o) : ""}<span class="tx">${label}</span>
        ${rv && phones() ? `<span class="bar" style="--w:${(counts[k] / tot).toFixed(3)}"><i></i><b class="mono">${counts[k]}</b></span>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function others(q) {                                             // typed answers marked wrong: tap one to allow it
    if (q.kind === "mc" || !phones()) return "";
    const c = {}, A = O.answers[O.i] || {};
    Object.values(A).forEach(a => { if (a == null || a === "~pass" || correct(q, a)) return; const k = norm(a); if (!k) return; c[k] = c[k] || {n: 0, show: showAns(q, a)}; c[k].n++; });
    const list = Object.entries(c).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
    return list.length ? `<p class="of-others">Marked wrong: ${list.map(([k, v]) => `<button type="button" class="of-acc" data-acc="${esc(k)}" title="Allow this answer">${esc(v.show)}${v.n > 1 ? ` ×${v.n}` : ""}</button>`).join("")}<span>Tap one to allow it</span></p>` : "";
  }
  function vSetup() {
    const C = O.cfg, P = players(), ids = Object.keys(P), sets = SETS();
    const seg = (name, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
    const kinds = s => { const k = {mc: 0, word: 0, num: 0, pic: 0}; s.qs.forEach(q => { k[q.kind]++; if (q.stim || (q.opts && q.opts.some(o => o.pic || o.svg))) k.pic++; }); return `${k.pic} with pictures · ${k.word} words · ${k.num} numbers`; };
    const who = phones() ? (!G.live.code
      ? `<span><b>Phones needed.</b> Start a live session so players can join.</span><button type="button" class="linkbtn" id="ofLive">${G.PHONE} Go online</button>`
      : `<span>${ids.length ? `<b>${plural(ids.length, "player")}</b> joined` : "Nobody's joined yet"} · code <b class="mono">${esc(G.live.code)}</b></span><button type="button" class="linkbtn" id="ofLive">Show the code</button>`)
      : paperTeams() ? `<span><b>${plural(G.teams().length, "team")}</b> on paper. You'll tap the teams that get each one wrong.</span>` : `<span>Everyone plays on paper. Show teams in the bottom bar to keep score.</span>`;
    const can = !phones() || (G.live.code && ids.length);
    const teamsOn = paperTeams() || (phones() && G.online && G.online.group === "teams");
    return `<section class="game fit onepct of-setup">
      <div class="of-shead"><div><h1>Only the Few</h1><p>Fifteen questions, from one 90% of people should get right down to one only 1% can. Everyone plays all fifteen: stay in the club for big points, or score from the crowd.</p></div></div>
      <div class="panel of-setcard">
        <div class="of-sets">${sets.map((s, k) => `<button type="button" class="of-setbtn ${k === C.set ? "on" : ""}" data-pick="${k}"><span class="ttl">${esc(s.title)}</span><span class="bl">${esc(s.blurb)}</span><span class="mx">${kinds(s)}</span></button>`).join("")}</div>
        <div class="of-field"><span>Answers</span>${seg("mode", [["phones", "On phones"], ["paper", "On paper"]], C.mode)}</div>
        <div class="of-field"><span>Time per question</span>${seg("time", TIMES.map(t => [t, t + " s"]), C.time)}</div>
        <div class="of-field"><span>One pass each</span>${seg("passes", [["true", "On"], ["false", "Off"]], C.passes)}</div>
        <p class="of-rules"><b>Scoring.</b> In the club (no wrong answers yet): 1 point a question to the 60%, 2 to the 30%, 3 to the 5% and <b>10 for the 1%</b>. In the crowd: 1 point a right answer. A pass keeps you in the club but scores 0. Afterwards ${teamsOn ? "the top three teams by total get 3, 2 and 1 on the scoreboard" : "everyone's points ÷ 5 go on the scoreboard"}.</p>
        <div class="of-foot">${who}<button type="button" class="linkbtn" id="ofSound">Sound check</button><button type="button" class="btn primary of-startbtn" id="ofStart" ${can ? "" : "disabled"}>Start ${esc(set().title)}</button></div>
      </div>
    </section>`;
  }
  function vStage() {
    const q = Q(), lv = LV()[O.i];
    const exit = `<button type="button" class="of-x ${O.endArm ? "arm" : ""}" id="ofExit" aria-label="End the game">${O.endArm ? "End the game?" : "×"}</button>`;
    if (O.phase === "intro") {
      const n = O.order.length || (phones() ? Object.keys(players()).length : 0);
      return `<div class="of-stage intro">${exit}${ladder()}
        <div class="of-hero"><span class="of-kick">${esc(set().title)} · 15 questions</span><h1>Only the Few</h1>
          <p>Fifteen questions, from one 90% of people should get right down to one only 1% can. Stay <b>in the club</b> with no wrong answers and the points climb, up to <b>10 for the 1%</b>. One slip and you join the crowd, still scoring a point for every right answer.${O.cfg.passes ? " Everyone has <b>one pass</b>." : ""}</p>
          <div class="of-intro-who">${tracked() ? `<b class="mono">${n}</b> ${paperTeams() ? (n === 1 ? "team" : "teams") : (n === 1 ? "player" : "players")} ready` : "Pens and paper ready"}</div>
          <button type="button" class="btn primary xl of-go" id="ofNext">The 90% question <kbd>Space</kbd></button></div></div>`;
    }
    if (O.phase === "level") {
      const v = VAL[O.i];
      return `<div class="of-stage level">${exit}${ladder()}
        <div class="of-levelup">${clockSVG(lv, 30, "big fill", true)}<p>One that <b>${lv}%</b> of people should get right.</p>
          <span class="of-worth ${v >= 10 ? "jack" : ""}">${v >= 10 ? "The jackpot: <b>10 points</b> to anyone still in the club" : `Worth <b>${ptsTxt(v)}</b> in the club · 1 in the crowd`}</span>
          ${tracked() ? `<span class="of-still">${plural(clubIds(O.i - 1).length, paperTeams() ? "team" : "player")} still in the club</span>` : ""}</div></div>`;
    }
    if (O.phase === "end") return vEnd(exit);
    const rv = O.phase === "reveal", wait = O.phase === "question", locked = O.phase === "locked";
    const stim = q.stim ? {...q.stim} : null;
    if (stim && stim.t === "seq" && q.kind === "mc") stim._ans = q.opts[q.ans].svg;
    const A = O.answers[O.i] || {}, got = Object.keys(A).length, nAll = O.order.filter(id => players()[id]).length;
    const answer = rv ? `<div class="of-answer ${O.rvAnim ? "" : "fin"}"><span class="lbl">The answer</span><b>${esc(answerText(q))}</b><p>${esc(q.why)}</p>${others(q)}</div>` : "";
    const hint = !rv && q.kind !== "mc" ? `<p class="of-hint">${q.kind === "num" ? "Answer with a number" : "Type your answer"}${phones() ? " on your phone" : ""}</p>` : "";
    const tl = O.tl || {ta: 3, tr: 4.5, tn: 6.3};
    const chev = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const ctl = locked ? `<button type="button" class="of-ctl gold" id="ofReveal">Reveal${chev}</button>`
      : rv ? `<button type="button" class="of-ctl gold next" id="ofNext">${isLast() ? "Final scores" : `The ${LV()[O.i + 1]}%`}${chev}</button>` : "";
    const under = wait ? (phones() ? `<span class="of-answered" id="ofIn"><b>${got}</b> of ${nAll} answered</span>` : `<span class="of-answered">Write your answer down</span>`)
      : locked ? `<span class="of-answered">Time's up</span>` : `<span class="of-answered">&nbsp;</span>`;
    return `<div class="of-stage play ${O.phase} ${rv && O.rvAnim ? "anim" : ""}" style="--rise:${RISE}s;--ta:${tl.ta}s;--tr:${tl.tr}s;--tn:${tl.tn}s">${exit}${ladder()}
      <div class="of-main">
        <aside class="of-side"><div class="of-clockw" id="ofClockLights">${clockSVG(wait ? O.cfg.time : locked ? "0" : "", wait ? 30 : rv && !O.rvAnim ? 30 : 0, "", false)}</div>
          ${under}
          ${clubPanel(ctl)}</aside>
        <section class="of-board ${q.stim ? "has-stim" : "no-stim"} k-${q.kind} ${q.opts && q.opts.some(o => o.pic || o.svg) ? "picopts" : ""}">
          <h2 class="of-q">${esc(q.q)}</h2>
          <div class="of-body">${stim ? `<div class="of-stimbox">${window.OnePctArt.stim(stim, rv && !O.rvAnim)}</div>` : ""}${optsHTML(q)}${hint}</div>
          ${answer}
        </section>
      </div></div>`;
  }
  function vEnd(exit) {
    const few = clubIds(14), rows = ranked(board(14)), aw = O.awarded || {};
    const head = !tracked() ? `<span class="of-kick">That's the 1%</span><h1>Count up your points</h1><p>Club: 1 a question to the 60%, 2 to the 30%, 3 to the 5%, 10 for the 1%. Crowd: 1 a right answer.</p>`
      : few.length ? `<span class="of-kick">Only the few</span><h1>${few.length === 1 ? esc(nameOf(few[0])) + " stayed in the club" : plural(few.length, paperTeams() ? "team" : "player") + " stayed in the club"}</h1>
        <div class="of-winners">${few.slice(0, 12).map((id, k) => `<span style="--k:${k}">${av(id, 64)}<b>${esc(nameOf(id))}</b></span>`).join("")}</div>`
      : `<span class="of-kick">Nobody stayed in the club</span><h1>${rows[0] ? `${esc(rows[0].name)} tops the scores` : "That's the 1%"}</h1>`;
    const leftTxt = s => s.club ? `<span class="tag club">In the club to the end</span>` : s.leftAt != null && s.leftAt >= 0 ? `<span class="tag">Left at the ${LV()[s.leftAt]}%</span>` : `<span class="tag">Joined late</span>`;
    const eq = (list, r) => list.filter(x => x.rank === r.rank).length > 1 ? "=" : "";
    const players15 = () => ranked(O.order.map(id => ({id, name: nameOf(id), ...state(id, 14)})).sort((a, b) => b.pts - a.pts));
    const table = !tracked() ? "" : teamPlay()
      ? `<div class="panel of-stand"><h2>Team totals</h2>${rows.map(r => `<div class="of-row"><span class="rk mono">${eq(rows, r)}${G.ordinal(r.rank)}</span><span class="tdot" style="--tc:${G.TC[r.i % G.TC.length]}"></span><span class="who"><b>${esc(r.name)}</b>${r.club ? `<span class="tag club">${paperTeams() ? "In the club to the end" : r.club + " in the club"}</span>` : ""}</span><span class="got mono">${ptsTxt(r.pts)}</span>${aw["t" + r.i] ? `<span class="pts">+${aw["t" + r.i]}</span>` : ""}</div>`).join("")}<p class="hint">The top three teams get 3, 2 and 1 on the scoreboard (green).</p></div>
        ${phones() ? `<div class="panel of-stand"><h2>Players</h2>${(P15 => P15.slice(0, 10).map(r => `<div class="of-row"><span class="rk mono">${eq(P15, r)}${G.ordinal(r.rank)}</span><span class="who"><span>${av(r.id, 26)}${esc(r.name)}</span>${leftTxt(r)}</span><span class="got mono">${ptsTxt(r.pts)}</span></div>`).join(""))(players15())}</div>` : ""}`
      : `<div class="panel of-stand"><h2>Final scores</h2>${rows.slice(0, 10).map(r => `<div class="of-row"><span class="rk mono">${eq(rows, r)}${G.ordinal(r.rank)}</span><span class="who"><span>${av(r.id, 26)}${esc(r.name)}</span>${leftTxt(r)}</span><span class="got mono">${ptsTxt(r.pts)}</span>${aw[r.id] ? `<span class="pts">+${aw[r.id]}</span>` : ""}</div>`).join("")}<p class="hint">Points ÷ 5 go on the scoreboard (green).</p></div>`;
    return `<div class="of-stage end">${exit}${ladder()}
      <div class="of-final"><div class="of-fhead">${head}</div><div class="of-fgrid">${table}</div>
        <div class="of-fbtns"><button type="button" class="btn" id="ofAgain">Choose another set</button><button type="button" class="btn primary" id="ofReplay">Play ${esc(SETS()[(O.cfg.set + 1) % SETS().length].title)} next</button></div></div></div>`;
  }
  function liveBits() {
    const el = document.getElementById("ofIn"); if (!el) return;
    const got = Object.keys(O.answers[O.i] || {}).length, nAll = O.order.filter(id => players()[id]).length;
    el.innerHTML = `<b>${got}</b> of ${nAll} answered`;
    Object.keys(O.answers[O.i] || {}).forEach(id => { const seat = O.root && O.root.querySelector(`.seat[data-id="${CSS.escape(id)}"]`); if (seat) seat.classList.add("ans"); });
  }
  function countDown() {                                           // "in the club" ticks down when the results land
    const el = document.getElementById("ofLeft");
    if (!el || !O.rvAnim) return;
    const from = +el.dataset.from, to = +el.dataset.to;
    if (from === to) return;
    const t0 = O.revealAt + (O.tl ? O.tl.tr * 1000 : 0), dur = 1100;
    const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); else el.classList.add("land"); };
    requestAnimationFrame(step);
  }
  /* Only rebuild the page when it would change, so a redraw from elsewhere never cuts an animation short. */
  function render(root) {
    O.root = root;
    if (!G) return;
    if (O.phase !== "setup" && phones() && !G.live.code) { stopTimers(); music("stopAll"); O.phase = "setup"; }
    const html = O.phase === "setup" ? vSetup() : vStage();
    G.setKey(onKey);
    document.body.classList.toggle("of-on", O.phase !== "setup");
    if (html === O.lastHTML && root.querySelector(".of-stage, .of-setup")) return;
    O.lastHTML = html;
    const flip = O.phase === "reveal" && O.rvAnim && O.shown === "locked" ? measure(root) : null;
    root.innerHTML = html;
    O.shown = O.phase;
    wire(root);
    if (O.phase === "question") updClock(O.endsAt - performance.now());
    fitStim(); if (!flip) requestAnimationFrame(fitStim);
    if (flip) makeRoom(root, flip);
    if (O.phase === "reveal" && O.rvAnim) {
      countDown();
      const rise = Math.max(0, O.revealAt + RISE * 1000 - performance.now());
      later(rise, () => { const s = root.querySelector(".of-stimw"); if (s) s.classList.add("rv"); });
    }
  }
  /* While answering, a question spreads across the board. When the answer comes in, the picture eases smaller and
     the options glide up to make room for it (measured before and after the redraw, then animated between). */
  function measure(root) {
    const box = root.querySelector(".of-stimbox"), el = box && box.querySelector(".of-stimw>*"), opts = root.querySelector(".of-opts");
    return {h: box ? box.offsetHeight : 0, fit: el ? el.style.getPropertyValue("--fit") || "1" : "1", top: opts ? opts.getBoundingClientRect().top : null};
  }
  function makeRoom(root, was) {
    const box = root.querySelector(".of-stimbox"), el = box && box.querySelector(".of-stimw>*"), opts = root.querySelector(".of-opts");
    const h1 = box ? box.offsetHeight : 0, fit1 = el ? el.style.getPropertyValue("--fit") || "1" : "1";
    if (box && was.h) { box.style.flex = "none"; box.style.height = was.h + "px"; if (el) el.style.setProperty("--fit", was.fit); }
    let dy = 0;
    if (opts && was.top != null) { dy = was.top - opts.getBoundingClientRect().top; opts.style.transform = `translateY(${dy}px)`; }
    const at = Math.max(0, (O.tl ? O.tl.ta : 3) * 1000 - 350), ease = "cubic-bezier(.45,0,.2,1)";
    later(at, () => {
      if (box && was.h) { box.style.transition = `height .9s ${ease}`; box.style.height = h1 + "px"; if (el) { el.style.transition = `transform .9s ${ease}`; el.style.setProperty("--fit", fit1); } }
      if (opts && dy) { opts.style.transition = `transform .9s ${ease}`; opts.style.transform = "none"; }
    });
    later(at + 1000, () => { if (box) { box.style.flex = ""; box.style.height = ""; box.style.transition = ""; } if (el) el.style.transition = ""; if (opts) { opts.style.transition = ""; opts.style.transform = ""; } fitStim(); });
  }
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
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; O.cfg[k] = k === "time" ? +v : k === "passes" ? v === "true" : v; saveCfg(); draw(); });
    root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { O.cfg.set = +b.dataset.pick; saveCfg(); draw(); });
    root.querySelectorAll("[data-tog]").forEach(b => b.onclick = () => toggle(b.dataset.tog));
    root.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => accept(b.dataset.acc));
    on("ofLive", () => G.openLive());
    on("ofStart", begin);
    on("ofSound", () => { music("intro"); setTimeout(() => music("bedStart", 9, 6), 3200); setTimeout(() => music("timeUp"), 9300); });
    on("ofNext", () => O.phase === "intro" ? goLevel() : O.phase === "reveal" ? next() : null);
    on("ofLock", lock); on("ofReveal", reveal);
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
    else if (O.phase === "question" && !phones()) lock();         // on phones answers lock themselves when all are in, or at zero
    else if (O.phase === "locked") reveal();
    else if (O.phase === "reveal") next();                          // waits for the reveal to finish
  }
  function onPlayers() { if (O.phase === "setup" && G && G.isCurrent()) draw(); else if (O.phase === "question") { addLate(); liveBits(); } }
  window.OnePct = {init(api) { G = api; loadCfg(); }, render, leave, onPlayers, _O: O, _state: state, VAL};
})();
