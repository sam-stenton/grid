/* Pip · 100:1 (projector; it was called Only the Few, and keeps the id `onepct`). A 1% Club-style round: 15 questions
   from the 90% question down to the 1% question. Nobody leaves. Everyone answers every question. Until your first
   wrong answer you're IN THE CLUB, where a right answer is worth more as the questions get harder (1, then 2, then 3,
   and 10 for the 1%). After a wrong answer you're in THE CROWD and every right answer scores 1. A pass (one each, not
   on the last question) keeps you in the club but scores nothing.
   The show: a title in the page (lit blue), an opening where the lights go out to the dark of the game, a navy rule
   book, then full screen: a round card between questions, the question with the club along the bottom, and a reveal
   where a light scans the answers and settles on the right one. At the end, team play goes to Pip's podium (dressed as
   100:1, with each paper team's run of dots), which adds the places to the team scores; players on their own get the
   100:1 podium, which slides aside for the scoreboard with their points ÷ 5 added.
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
  /* Each game draws one question per level from the chosen pool, skipping ones already played this session
     (sessionStorage, so a refresh or a new day starts fresh) until that level runs dry.
     Levels learn: every question's results are kept on this laptop (G.store "onepct:stats": n answers, r right), and a
     question with results moves to the level nearest to how many really got it right, blended with the level it was
     written for so one odd group can't throw it far. */
  const POOLS = [["xmas", "Christmas", "Festive puzzles: reindeer, crackers, carols and calendars."],
    ["classic", "Classic", "Logic, words and pictures in the style of the show."],
    ["mix", "Mixed", "Both, shuffled together at every level."]];
  const STATS = () => G.store.get("onepct:stats", {});
  const PRIOR = 6;                                                               // the written level counts as 6 answers
  function measured(q, st = STATS()[q.id]) { return st && st.n ? Math.round((q.lv * PRIOR + 100 * st.r) / (PRIOR + st.n)) : null; }
  function levelOf(q, all) { const m = measured(q, all && all[q.id]); return m == null ? q.lv : LV().reduce((b, lv) => Math.abs(lv - m) < Math.abs(b - m) ? lv : b, LV()[0]); }
  function record(q, marks) {
    const n = marks.filter(m => m === "ok" || m === "no").length; if (!n || !q || !q.id) return;
    const all = STATS(), st = all[q.id] || {n: 0, r: 0};
    st.n += n; st.r += marks.filter(m => m === "ok").length; all[q.id] = st; G.store.set("onepct:stats", all);
  }
  function pool(kind = O.cfg.pool) {
    const by = {}, all = STATS();
    const put = q => { const lv = levelOf(q, all); (by[lv] = by[lv] || []).push(q); };
    LV().forEach(lv => by[lv] = []);
    if (kind !== "classic") SETS().forEach(st => st.qs.forEach(put));
    if (kind !== "xmas" && window.OnePctBank) OnePctBank.qs.forEach(put);
    if (kind === "xmas" && window.OnePctBank)                                    // a level with no Christmas question yet borrows Classic ones
      LV().forEach(lv => { if (!by[lv].length) by[lv] = OnePctBank.qs.filter(q => levelOf(q, all) === lv); });
    return by;
  }
  const usedIds = () => { try { return new Set(JSON.parse(sessionStorage.getItem("op:used") || "[]")); } catch (e) { return new Set(); } };
  const saveUsed = u => { try { sessionStorage.setItem("op:used", JSON.stringify([...u])); } catch (e) {} };
  const fresh = (kind = O.cfg.pool) => { const u = usedIds(), by = pool(kind); return Math.min(...LV().map(lv => by[lv].filter(q => !u.has(q.id)).length)); };
  function draw15() {
    const by = pool(), u = usedIds(), tricks = new Set();
    const qs = LV().map(lv => {
      const all = by[lv], left = all.filter(q => !u.has(q.id));
      if (!left.length) all.forEach(q => u.delete(q.id));                         // that level has run dry: start it again
      const base = left.length ? left : all, other = base.filter(q => !q.trick || !tricks.has(q.trick));
      const from = other.length ? other : base, q = from[Math.floor(Math.random() * from.length)];   // one question per trick per game
      if (q.trick) tricks.add(q.trick);
      u.add(q.id); return q;
    });
    saveUsed(u);
    return {title: (POOLS.find(p => p[0] === O.cfg.pool) || POOLS[0])[1], qs};
  }
  const VAL = [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 10];     // a right answer in the club; the crowd always scores 1
  const TIMES = [20, 30, 45, 60];
  const LEVEL_MS = 6200, FINAL_MS = 9800, RISE = 3.2;                              // the gap between rounds; the reveal's drum-roll
  const O = {
    phase: "title", cfg: {pool: "mix", mode: "phones", time: 30, passes: true}, run: null,
    gameId: "", i: 0, ppl: {}, order: [], marks: {}, answers: [], acc: [], key: "", seen: {}, endsAt: 0,
    tick: null, autoT: null, timers: [], rvAnim: false, waitUntil: 0, tl: null, awarded: null, endArm: 0, root: null, lastHTML: "",
    rules: false, page: 0, bookFresh: false, bookTouched: false, introEl: null, introT: [], endStep: 1, podPip: false, fxDone: "",
  };
  const esc = s => G.esc(String(s));
  const M = () => window.OnePctMusic || {};
  const music = (k, ...a) => { try { const f = M()[k]; if (f) f(...a); } catch (e) {} };
  const set = () => O.run || {title: "", qs: LV().map(lv => (pool()[lv] || [])[0])};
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

  function loadCfg() { const s = G.store.get("onepct", null); if (s) Object.assign(O.cfg, s); if (!POOLS.some(p => p[0] === O.cfg.pool)) O.cfg.pool = "mix"; delete O.cfg.set; }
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
    if (!phones() || O.phase === "title" || O.phase === "setup") return;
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
      const each = rows.map(() => []);
      O.order.forEach(id => { const tm = teamOf(id); if (!tm || !rows[tm.i]) return; const s = state(id, upto); each[tm.i].push(s.pts); rows[tm.i].n++; if (s.club) rows[tm.i].club++; });
      const k = Math.min(...rows.filter(r => r.n).map(r => r.n));   // a smaller team isn't behind: every team counts its best k players
      rows.forEach(r => { r.counted = Math.min(r.n, k); r.pts = each[r.i].sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0); });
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
  const mcTxt = (q, a) => optText(q.opts[a]) === letter(a) ? letter(a) : `${letter(a)} · ${optText(q.opts[a])}`;
  function showAns(q, a) { if (q.kind === "mc") return q.opts[a] != null ? mcTxt(q, a) : "?"; return q.kind === "num" ? String(a) : String(a).toUpperCase(); }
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

  /* ---------- the game ---------- */
  const calm = () => !!(G.reduceMotion && G.reduceMotion());
  const levelMs = () => isLast() ? FINAL_MS : LEVEL_MS;
  function begin() {
    if (phones() && !G.live.code) return G.openLive();
    G.stopOthers && G.stopOthers(); stopTimers(); closeIntro(true);
    O.rules = false; O.gameId = "op" + Date.now().toString(36); O.i = 0; O.answers = []; O.acc = []; O.awarded = null; O.endArm = 0; O.tl = null;
    O.endStep = 1; O.podPip = false; O.fxDone = ""; O.run = draw15();
    snapshot();
    if (phones()) { subscribe(); G.clearGame().catch(() => {}); }
    goLevel();
  }
  function goLevel() {
    stopTimers();
    if (O.i === 0) snapshot();
    O.phase = "level"; O.key = ""; O.seen = {}; O.rvAnim = false; O.waitUntil = performance.now() + levelMs();
    push({phase: "level", res: resState()});
    draw(); music("level", O.i);
    O.autoT = setTimeout(() => { if (O.phase === "level") ask(); }, levelMs());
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
  /* The reveal: a light scans the answers, slowing down, and settles on the right one at --ta; the answer card follows;
     at --tr the seats change (out, pass, points); at --tn Next unlocks. */
  function reveal() {
    if (O.phase !== "locked") return;
    stopTimers();
    markLevel();
    O.phase = "reveal"; O.rvAnim = true;
    const q = Q(), sd = q.stim ? stimDur(window.OnePctArt.stim(q.stim)) : 1.2;
    const ta = RISE + sd, tr = ta + 1.9, tn = tr + 1.6;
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
  function redrawReveal() { O.rvAnim = false; stopTimers(); push({phase: "reveal", askKey: "", ans: answerText(Q()), res: resState(true)}); draw(); }
  function next() {
    if (performance.now() < O.waitUntil) return;
    stopTimers();
    record(Q(), O.order.map(id => (O.marks[id] || [])[O.i]));
    if (isLast()) return finish();
    O.i++; goLevel();
  }
  /* The end. Team play goes to Pip's own podium (dressed as 100:1), which then adds the places to the team scores.
     Players on their own get the 100:1 podium, then it slides aside for the scoreboard with this game added. */
  function finish() {
    stopTimers(); O.phase = "end"; O.endStep = 1; O.fxDone = ""; O.waitUntil = performance.now() + 2500;
    if (!O.awarded && tracked()) O.awarded = award();
    push({phase: "end", askKey: "", res: resState(true), few: clubIds(14).length});
    O.podPip = teamPlay() && !!G.podium && !!(G.podOn && G.podOn());
    draw(); music("finale", clubIds(14).length > 0);
    if (O.podPip) later(1400, pipPodium);
    else if (tracked() && !teamPlay()) later(calm() ? 2500 : 10500, toScores);
  }
  function pipPodium() {
    if (O.phase !== "end") return;
    const T = G.teams(), scores = T.map(() => null);
    board(14).forEach(r => { if (r.n || paperTeams()) scores[r.i] = r.pts; });
    G.podium({scores, title: "100:1", heading: "The final podium", unit: "points",
      badge: i => paperTeams() && O.ppl["t" + i] ? journey("t" + i) : "",
      againLabel: "Play again", onAgain: () => { leave("setup"); draw(); }});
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
  function leave(to = "title") {
    const live = !["title", "setup"].includes(O.phase);
    stopTimers(); closeIntro(true); music("stopAll"); O.phase = to; O.endArm = 0; O.lastHTML = ""; O.rules = false;
    document.body.classList.remove("of-on");
    if (live && phones() && window.Live && G.live.code) { G.clearGame().catch(() => {}); G.hostSetState({phase: "lobby", game: null, locked: false}).catch(() => {}); }
  }
  function stopTimers() { clearInterval(O.tick); clearTimeout(O.autoT); O.timers.forEach(clearTimeout); O.timers = []; O.tick = O.autoT = null; }

  /* ---------- the look: 100:1 "Spotlight" ----------
     The logo is 100, a colon of two lit dots and a gold 1. Behind the show screens, turning rings and a ring of 100
     lights; behind anything you read, the same rings very faint. Gold for every level, black and gold for the 1%. */
  const EDITION = "Christmas";                                     // every set so far is a Christmas set
  const SLOGAN = "It all comes down to one.";
  const LOGO = (cls = "") => `<span class="op-logo ${cls}" aria-label="100 to 1"><span class="h">100</span><span class="co"><i></i><i></i></span><span class="o">1</span></span>`;
  const KC = k => `<span class="op-kc">${k}</span>`;
  const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ringCache = {};
  function rings(lights = false) {
    const key = lights ? "l" : "r";
    if (ringCache[key]) return ringCache[key];
    let s = `<svg class="op-rings" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
    for (let i = 5; i >= 0; i--) {
      const rx = 210 + i * 150, ry = rx * 0.5;
      s += `<ellipse cx="640" cy="370" rx="${rx}" ry="${ry}" class="${i % 2 ? "fA" : "fB"}"/><ellipse cx="640" cy="370" rx="${rx}" ry="${ry}" class="r ${i % 2 ? "dots" + (i % 4 === 1 ? " rev" : "") : "solid"}"/>`;
    }
    if (lights) {
      s += `<g class="lts">`;
      for (let i = 0; i < 100; i++) { const a = -Math.PI / 2 + i / 100 * Math.PI * 2; s += `<circle class="lt" style="--i:${i}" cx="${(640 + Math.cos(a) * 600).toFixed(1)}" cy="${(370 + Math.sin(a) * 300).toFixed(1)}" r="6"/>`; }
      s += `</g>`;
    }
    return (ringCache[key] = s + `</svg>`);
  }
  const bg = (kind, lights = false) => `<div class="op-bg ${kind}">${rings(lights)}</div><div class="op-glow"></div>${kind === "round" ? `<div class="op-plate"></div>` : ""}<div class="op-vig"></div>`;

  /* ---------- the title, the opening and setup (in the page, like Pip's other shows) ---------- */
  function vTitle() {
    return `<section class="game fit op-shell"><div class="op-title op-blue">
      ${bg("show lit", true)}
      <span class="op-pill">${EDITION} edition</span>
      <button type="button" class="op-link op-howto" id="opRules">How to play</button>
      <div class="op-hero">${LOGO("xl")}<p class="op-slogan">${SLOGAN}</p></div>
      <button type="button" class="op-btn op-corner" id="opGo">Start${KC("Space")}</button>
    </div></section>`;
  }
  /* The opening: the studio is lit blue, the ring of lights fills, then the lights go out one by one until a single
     gold light is left and the room drops to the dark of the game. The logo comes up, the ring refills in gold. */
  function playIntro() {
    if (O.phase !== "title" || O.introEl) return;
    if (calm()) return afterIntro();
    try { const de = document.documentElement; if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen().catch(() => {}); } catch (e) {}
    music("intro");
    const el = document.createElement("div");
    el.className = "op-open"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="op-day"></div>${bg("show", true)}<div class="op-ohero">${LOGO("xl")}<p class="op-slogan">${SLOGAN}</p></div><span class="op-skip">Click to skip</span>`;
    el.onclick = afterIntro;
    document.body.appendChild(el); O.introEl = el;
    const L = [...el.querySelectorAll(".lt")], at = (ms, f) => O.introT.push(setTimeout(f, ms));
    L.forEach((e, i) => at(300 + i * 14, () => e.classList.add("on")));
    const order = L.slice(1).map((_, i) => i + 1).sort(() => Math.random() - 0.5);
    order.forEach((k, j) => at(2000 + j * 13, () => L[k].classList.remove("on")));
    at(2000 + 99 * 13, () => { L[0].classList.add("gold"); el.classList.add("dark"); });
    at(3900, () => el.classList.add("logo"));
    at(5000, () => el.classList.add("slogan"));
    at(5600, () => L.forEach((e, i) => at(i * 16, () => e.classList.add("on"))));
    at(7300, () => el.classList.add("chase"));
    at(9000, afterIntro);
  }
  function closeIntro(now) {
    O.introT.forEach(clearTimeout); O.introT = [];
    const el = O.introEl; O.introEl = null; if (!el) return;
    if (now) el.remove(); else { el.classList.add("out"); setTimeout(() => el.remove(), 700); }
  }
  function afterIntro() {
    closeIntro();
    if (O.phase !== "title") return;
    O.phase = "setup";
    let seen = false; try { seen = sessionStorage.getItem("op:guide") === "1"; } catch (e) {}
    if (!seen) { openBook(); try { sessionStorage.setItem("op:guide", "1"); } catch (e) {} }
    draw();
  }
  const canStart = () => !phones() || !!(G.live.code && Object.keys(players()).length);
  function vSetup() {
    const C = O.cfg, P = players(), ids = Object.keys(P);
    const seg = (name, opts, cur) => `<div class="op-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
    const who = phones() ? (!G.live.code
      ? `<span><b>Phones needed.</b> Go online so players can join.</span><button type="button" class="op-link" id="ofLive">${G.PHONE} Go online</button>`
      : `<span>${ids.length ? `<b>${plural(ids.length, "player")}</b> joined` : "Nobody's joined yet"} · code <b class="mono">${esc(G.live.code)}</b></span><button type="button" class="op-link" id="ofLive">Show the code</button>`)
      : paperTeams() ? `<span><b>${plural(G.teams().length, "team")}</b> on paper. You'll tap the teams that get each one wrong.</span>` : `<span>Everyone plays on paper. Show teams in the bottom bar to keep score.</span>`;
    const teamsOn = paperTeams() || (phones() && G.online && G.online.group === "teams");
    return `<section class="game fit op-shell"><div class="op-setup">
      ${bg("read")}
      <div class="op-head"><div class="op-headl">${LOGO("sm")}<span class="op-pill">${EDITION} edition</span></div><button type="button" class="op-link" id="opRules">How to play</button></div>
      <div class="op-card">
        <div class="op-sets">${POOLS.map(([k, t, b]) => { const by = pool(k), n = LV().reduce((a, lv) => a + by[lv].length, 0), f = fresh(k);
          return `<button type="button" class="op-set ${k === C.pool ? "on" : ""}" data-pick="${k}"><span class="ttl">${t}</span><span class="bl">${b}</span><span class="mx">${n} questions · ${f ? `${plural(f, "game")} before any repeats` : "all played: repeats from here"}</span></button>`; }).join("")}</div>
        <div class="op-fields">
          <div class="op-field"><span>Answers</span>${seg("mode", [["phones", "On phones"], ["paper", "On paper"]], C.mode)}</div>
          <div class="op-field"><span>Time per question</span>${seg("time", TIMES.map(t => [t, t + " s"]), C.time)}</div>
          <div class="op-field"><span>One pass each</span>${seg("passes", [["true", "On"], ["false", "Off"]], C.passes)}</div>
        </div>
        <p class="op-rules">${teamsOn ? "Teams go on the podium afterwards." : "Everyone's points ÷ 5 go on the scoreboard afterwards."}</p>
        <div class="op-foot"><span class="who">${who}</span>${usedIds().size ? `<button type="button" class="op-link" id="ofFresh" title="Let every question be drawn again">Reset played questions</button>` : ""}<button type="button" class="op-link" id="ofSound">Sound check</button><button type="button" class="op-btn" id="ofStart" ${canStart() ? "" : "disabled"}>Start${KC("Space")}</button></div>
      </div>
    </div></section>`;
  }

  /* ---------- How to play: a navy rule book with a gold rim, whose pages turn ---------- */
  const LEAVES = 3;
  function pages() {
    const n = O.order.length || (phones() ? Object.keys(players()).length : paperTeams() ? G.teams().length : 0);
    const who = paperTeams() ? plural(n, "team") : plural(n, "player");
    const mini = (t, gold) => `<span class="op-mini ${gold ? "g" : ""}">${t}</span>`;
    const face = (c, out) => `<span class="op-bseat ${out ? "out" : ""}"><i style="background:${c}"></i>${out ? "<em>OUT</em>" : ""}</span>`;
    const go = O.phase === "setup" && canStart() ? "Start game" : "Let's play";
    return {
      L0: `<div class="op-bcov">${LOGO("bk")}<span class="op-bkick">How to play</span><span class="op-pill">${EDITION} edition</span></div><span class="op-pn">i</span>`,
      R0: `<span class="op-stepn">1</span><h3>${phones() ? "Answer on your phone" : "Write it down"}</h3><p>Everyone answers <b>every question</b>: pick A, B, C or D, or type a word or a number, before the clock runs out.</p>
        <div class="op-ill">${["A", "B", "C", "D"].map((l, i) => mini(l, i === 2)).join("")}</div><span class="op-pn">1</span>`,
      L1: `<span class="op-stepn">2</span><h3>Wrong means out</h3><p>Get one wrong and you <b>leave the club</b>. You still answer from the crowd and <b>keep scoring</b>.</p>
        <div class="op-ill">${["#FF7A8A", "#58C4FF", "#FFC450", "#7CE0A0"].map((c, i) => face(c, i === 1)).join("")}</div><span class="op-pn">2</span>`,
      R1: O.cfg.passes ? `<span class="op-stepn">3</span><h3>One pass each</h3><p>Not sure? <b>Use your pass</b> to skip a question and stay in the club. It scores nothing, and you only get one.</p>
        <div class="op-ill"><span class="op-bpass"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L88 22V50C88 72 70 88 50 94C30 88 12 72 12 50V22Z" fill="#fff3" stroke="#fff" stroke-width="6"/></svg><span><b>Use my pass</b><small>Stay in the club</small></span></span></div><span class="op-pn">3</span>`
        : `<span class="op-stepn">3</span><h3>No passes</h3><p>Passes are <b>off</b> this game. Every question counts, so trust your first answer.</p><div class="op-ill">${mini("?", true)}</div><span class="op-pn">3</span>`,
      L2: `<span class="op-stepn">4</span><h3>Down to the 1%</h3><p>Each % is how many people get it right. Fifteen questions, from <b>90%</b> all the way down to <b>the 1%</b>.</p>
        <div class="op-ill">${[90, 60, 40, 25, 10, 1].map(p => mini(p + "%", p === 1)).join("")}</div><span class="op-pn">4</span>`,
      R2: `<span class="op-stepn">5</span><h3>Points</h3><p>In the club, a right answer scores more as the % falls. <b>The 1% is worth 10.</b> In the crowd, every right answer scores 1.</p>
        <div class="op-ill">${[["90–60", 1], ["50–30", 2], ["25–5", 3], ["1%", 10]].map(([a, b], i) => `<span class="op-pts">${mini(b, i === 3)}<small>${a}</small></span>`).join("")}</div><span class="op-pn">5</span>`,
      L3: `<div class="op-bcov"><span class="op-orb"></span><h3>Most points wins</h3><p>${teamPlay() || (phones() && G.online && G.online.group === "teams") ? "Team points add up, counting the same number of players from every team, so a smaller team isn't behind." : "The top three go on the podium."} Staying in the club to <b>the 1%</b> is a win in itself.</p></div><span class="op-pn">6</span>`,
      R3: `<div class="op-bcov ready">${LOGO("bk")}<h3>Ready?</h3><p>${n ? `${who} ${n === 1 ? "is" : "are"} in the club.` : "Everyone starts in the club."}</p><button type="button" class="op-btn" id="opBookGo">${go}${KC("Space")}</button></div><span class="op-pn">7</span>`,
    };
  }
  const RULES = () => { const P = pages(); return `<div class="op-book" id="opBook" role="dialog" aria-modal="true" aria-label="How to play 100:1">
    ${bg("read")}
    <button type="button" class="op-bx" id="opBookX" aria-label="Close">×</button>
    <div class="op-bk" id="opBk"><div class="op-bcover" aria-hidden="true"></div>
      <div class="op-pg l">${P.L0}</div><div class="op-pg r">${P.R3}</div>
      <div class="op-leaf"><div class="op-pg r">${P.R2}</div><div class="op-pg l">${P.L3}</div></div>
      <div class="op-leaf"><div class="op-pg r">${P.R1}</div><div class="op-pg l">${P.L2}</div></div>
      <div class="op-leaf"><div class="op-pg r">${P.R0}</div><div class="op-pg l">${P.L1}</div></div>
    </div>
    <button type="button" class="op-bnav prev" id="opBPrev" aria-label="Previous page">‹</button><button type="button" class="op-bnav next" id="opBNext" aria-label="Next page">›</button>
    <div class="op-bdots">${Array.from({length: LEAVES + 1}, (_, i) => `<button type="button" data-bpage="${i}" aria-label="Page ${i + 1}"></button>`).join("")}</div>
  </div>`; };
  function openBook() { O.rules = true; O.page = 0; O.bookFresh = true; O.bookTouched = false; }
  function closeBook() { O.rules = false; draw(); }
  function bookGo() { if (O.phase === "setup" && canStart()) { O.rules = false; begin(); } else if (O.phase === "title") { O.rules = false; playIntro(); draw(); } else closeBook(); }
  function applyBook(still) {
    const bk = document.querySelector("#opBk"); if (!bk) return;
    const leaves = [...bk.querySelectorAll(".op-leaf")].reverse();
    leaves.forEach((l, i) => {
      const f = i < O.page, z = f ? 10 + i : 10 - i;
      l.classList.toggle("f", f); l.classList.toggle("peek", !O.bookTouched && i === 0);
      if (still) l.style.zIndex = z; else setTimeout(() => { l.style.zIndex = z; }, f ? 450 : 500);
    });
    const b = bk.closest(".op-book");
    b.querySelector("#opBPrev").disabled = O.page === 0; b.querySelector("#opBNext").disabled = O.page === LEAVES;
    b.querySelectorAll("[data-bpage]").forEach((d, i) => d.classList.toggle("on", i === O.page));
  }
  function turnPage(d) { const n = Math.max(0, Math.min(LEAVES, O.page + d)); if (n === O.page) return; O.page = n; O.bookTouched = true; applyBook(false); }
  function initBook(root) {
    const bk = root.querySelector("#opBk"); if (!bk) return;
    bk.classList.add("still"); applyBook(true); void bk.offsetWidth; bk.classList.remove("still");
    if (O.bookFresh) { bk.classList.add("enter"); O.bookFresh = false; }
    bk.onclick = e => { if (e.target.closest("#opBookGo")) return; const r = bk.getBoundingClientRect(); turnPage(e.clientX > r.left + r.width / 2 ? 1 : -1); };
    root.querySelector("#opBPrev").onclick = () => turnPage(-1); root.querySelector("#opBNext").onclick = () => turnPage(1);
    root.querySelectorAll("[data-bpage]").forEach(d => d.onclick = () => turnPage(+d.dataset.bpage - O.page));
    const g = root.querySelector("#opBookGo"); if (g) g.onclick = bookGo;
    const x = root.querySelector("#opBookX"); if (x) x.onclick = closeBook;
    const box = root.querySelector("#opBook"); if (box) box.onclick = e => { if (e.target === box) closeBook(); };
  }

  /* ---------- drawing the show ---------- */
  function clockSVG(label, lit) {                                  // thirty lights round the seconds left
    let dots = "";
    for (let k = 0; k < 30; k++) {
      const a = (-90 - k * 12) * Math.PI / 180, x = 100 + 84 * Math.cos(a), y = 100 + 84 * Math.sin(a);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="${k < 30 - lit ? "off" : ""}" style="--k:${29 - k}"/>`;
    }
    return `<svg viewBox="0 0 200 200" class="of-clock"><circle cx="100" cy="100" r="84" class="track"/><g class="lights">${dots}</g><text x="100" y="102" text-anchor="middle" dominant-baseline="central" class="secs" id="ofSecT">${label}</text></svg>`;
  }
  function updClock(ms) {
    const el = document.getElementById("ofClockLights"), t = document.getElementById("ofSecT");
    const lit = Math.max(0, Math.ceil(ms / (O.cfg.time * 1000) * 30));
    if (el) { el.querySelectorAll(".lights circle").forEach((c, k) => c.classList.toggle("off", k < 30 - lit)); el.classList.toggle("low", ms <= 5500); }
    if (t) { const v = String(Math.max(0, Math.ceil(ms / 1000))); if (t.textContent !== v) { t.textContent = v; t.classList.remove("beat"); void t.getBBox(); t.classList.add("beat"); } }
  }
  const exitBtn = () => `<button type="button" class="of-x ${O.endArm ? "arm" : ""}" id="ofExit" aria-label="End the game">${O.endArm ? "End the game?" : "×"}</button>`;
  const pctNum = (p, cls = "") => `<span class="op-num ${cls}">${p}<small>%</small></span>`;

  /* Between questions: ten lights fill to the level, the % comes up in gold, then what it's worth. The 1% has its own:
     a ring of 100 lights goes out until one is left, "It all comes down to one", then the 1%. */
  function vLevel() {
    const lv = LV()[O.i], v = VAL[O.i], n = clubIds(O.i - 1).length, unit = paperTeams() ? "team" : "player";
    if (isLast()) {
      let dots = "";
      for (let i = 0; i < 100; i++) {
        const a = -Math.PI / 2 + i / 100 * Math.PI * 2, x = 50 + Math.cos(a) * 33.6, y = 46 + Math.sin(a) * 34.7;
        dots += `<i class="op-fd ${i ? "" : "one"}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--on:${(i * 0.016).toFixed(3)}s;--off:${(3.6 + Math.random() * 1.4).toFixed(2)}s"></i>`;
      }
      return `<div class="of-stage op-final level">${exitBtn()}${bg("round")}<div class="op-fds">${dots}</div><div class="op-bloom"></div>
        <div class="op-fdown"><p class="op-slogan">It all comes down to</p><span class="op-num op-one">ONE</span></div>
        <div class="op-f1">${pctNum(1, "huge")}</div>
        <div class="op-fsub"><p class="op-slogan">The final question</p><p>Worth <b>10 points</b> in the club${tracked() ? ` · <b>${n}</b> ${n === 1 ? unit : unit + "s"} still in the club` : ""}</p></div></div>`;
    }
    const lit = Math.max(1, Math.ceil(lv / 10)), gap = (1.5 / lit).toFixed(3);
    return `<div class="of-stage op-gold level">${exitBtn()}${bg("round")}
      <div class="op-round" style="--gap:${gap}s">
        <div class="op-l10">${Array.from({length: 10}, (_, k) => `<i class="${k < lit ? "on" : ""}" style="--k:${k}"></i>`).join("")}</div>
        ${pctNum(lv, "big")}
        <p class="op-got">got this one right</p>
        <div class="op-chips"><span class="op-chip">Worth <b>${v}</b> ${v === 1 ? "point" : "points"}</span>${tracked() ? `<span class="op-chip"><b>${n}</b> in the club</span>` : ""}</div>
      </div></div>`;
  }
  /* The club, in a row along the bottom: a seat per player (or team on paper). A tick lands as each answer comes in.
     At the reveal, leavers fade out of the club, passes glow violet and points float up. */
  function seatsRow() {
    if (!tracked()) return `<div class="op-paper">${O.phase === "question" ? "Write your answer down" : "On paper: tick your own answers"}</div>`;
    const rv = O.phase === "reveal", upto = rv ? O.i : O.i - 1, wait = O.phase === "question" || O.phase === "locked";
    const total = O.order.length, size = total <= 10 ? 52 : total <= 16 ? 44 : total <= 24 ? 38 : total <= 36 ? 32 : 26;
    const A = O.answers[O.i] || {};
    const seats = O.order.map((id, k) => {
      const now = state(id, upto), was = state(id, O.i - 1), m = (O.marks[id] || [])[O.i];
      let cls = now.club ? "in" : "crowd", tag = "";
      if (rv && m === "pass") { cls = "in pass"; tag = `<em class="pt">PASS</em>`; }
      if (rv && was.club && !now.club) { cls = "crowd left"; tag = `<em class="ot">OUT</em>`; }
      const gain = rv && now.last && now.last.got ? `<i class="gain ${was.club ? "" : "cr"}">+${now.last.got}</i>` : "";
      const tick = wait && A[id] != null ? " ans" : "";
      return `<button type="button" class="seat ${cls}${tick}" data-id="${esc(id)}" data-tog="${esc(id)}" style="--k:${k}" ${rv ? "" : "tabindex=-1"}>
        <span class="av">${av(id, size)}<i class="tk"></i></span><span class="nm">${esc(nameOf(id))}</span>${tag}${gain}</button>`;
    }).join("");
    return `<div class="of-seats" style="--sz:${size}px">${seats}</div>`;
  }
  function optsHTML(q) {
    if (q.kind !== "mc") return "";
    const rv = O.phase === "reveal", counts = q.opts.map(() => 0), A = O.answers[O.i] || {};
    if (rv) Object.values(A).forEach(a => { if (typeof a === "number" && counts[a] != null) counts[a]++; });
    const pics = q.opts.some(o => o.pic || o.svg || o.img);
    return `<div style="--n:${q.opts.length}" class="of-opts n${q.opts.length} ${pics ? "pics" : ""} ${rv ? "rv" : ""} ${rv && !O.rvAnim ? "fin" : ""}">${q.opts.map((o, k) => {
      const t = optText(o), hl = typeof o === "object" && o.hl;
      let label = typeof o === "object" && o.img && t === letter(k) ? "" : esc(t);      // a bank picture whose label is just its letter
      if (hl && rv) label = t.includes(hl) ? esc(t).replace(hl, `<mark>${hl}</mark>`) : [...t].map(c => hl.includes(c) ? `<mark>${c}</mark>` : esc(c)).join("");
      return `<div class="of-opt ${rv ? (k === q.ans ? "right" : "wrong") : ""}" style="--d:${(k * .08).toFixed(2)}s">
        <span class="lt">${letter(k)}</span>${typeof o === "object" ? window.OnePctArt.optPic(o) : ""}<span class="tx">${label}</span>
        ${rv && phones() ? `<span class="bar" style="--w:${(counts[k] / (Object.keys(A).length || 1)).toFixed(3)}"><i></i><b class="mono">${counts[k]}</b></span>` : ""}
        ${rv && k === q.ans ? `<span class="tk">${TICK}</span>` : ""}</div>`;
    }).join("")}</div>`;
  }
  function others(q) {                                             // typed answers marked wrong: tap one to allow it
    if (q.kind === "mc" || !phones()) return "";
    const c = {}, A = O.answers[O.i] || {};
    Object.values(A).forEach(a => { if (a == null || a === "~pass" || correct(q, a)) return; const k = norm(a); if (!k) return; c[k] = c[k] || {n: 0, show: showAns(q, a)}; c[k].n++; });
    const list = Object.entries(c).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
    return list.length ? `<p class="of-others">Marked wrong: ${list.map(([k, v]) => `<button type="button" class="of-acc" data-acc="${esc(k)}" title="Allow this answer">${esc(v.show)}${v.n > 1 ? ` ×${v.n}` : ""}</button>`).join("")}<span>Tap one to allow it</span></p>` : "";
  }
  function vStage() {
    if (O.phase === "level") return vLevel();
    if (O.phase === "end") return vEnd();
    const q = Q(), lv = LV()[O.i], v = VAL[O.i], fin = isLast();
    const rv = O.phase === "reveal", wait = O.phase === "question", locked = O.phase === "locked";
    const stim = q.stim ? {...q.stim} : null;
    if (stim && stim.t === "seq" && q.kind === "mc") stim._ans = q.opts[q.ans].svg;
    const A = O.answers[O.i] || {}, got = Object.keys(A).length, nAll = O.order.filter(id => players()[id]).length;
    const ansTxt = q.kind === "mc" ? mcTxt(q, q.ans) : answerText(q);
    const answer = rv ? `<div class="of-answer ${O.rvAnim ? "" : "fin"}"><span class="op-num">${esc(ansTxt)}</span><div><p>${esc(q.why)}</p>${others(q)}</div></div>` : "";
    const hint = !rv && q.kind !== "mc" ? `<p class="of-hint">${q.kind === "num" ? "Answer with a number" : "Type your answer"}${phones() ? " on your phone" : ""}</p>` : "";
    const tl = O.tl || {ta: 4.4, tr: 6.3, tn: 7.9};
    const ctl = locked ? `<button type="button" class="op-btn sm" id="ofReveal">Reveal${KC("Space")}</button>`
      : rv ? `<button type="button" class="op-btn sm next" id="ofNext">${fin ? "Final scores" : `The ${LV()[O.i + 1]}%`}${KC("Space")}</button>`
      : !phones() ? `<button type="button" class="op-btn sm ghost" id="ofLock">Time's up${KC("Space")}</button>` : "";
    const under = wait ? (phones() ? `<span class="of-answered" id="ofIn"><b>${got}</b> of ${nAll} answered</span>` : "")
      : locked ? `<span class="of-answered">Answers locked</span>` : rv && tracked() ? `<span class="of-answered tap">${phones() ? "Tap a seat to change a result" : "Tap the teams that got it wrong"}</span>` : "";
    const n = clubIds(rv ? O.i : O.i - 1).length, before = clubIds(O.i - 1).length;
    return `<div class="of-stage ${fin ? "op-final" : "op-gold"} play ${O.phase} ${rv && O.rvAnim ? "anim" : ""}" style="--rise:${RISE}s;--ta:${tl.ta}s;--tr:${tl.tr}s;--tn:${tl.tn}s">${exitBtn()}${bg("read")}
      <header class="op-top">
        <div class="of-clockw" id="ofClockLights">${clockSVG(wait ? O.cfg.time : locked ? "0" : "", wait ? 30 : rv && !O.rvAnim ? 30 : 0)}</div>
        <div class="op-lv">${pctNum(lv)}<span class="op-worth"><span>Worth <b>${v}</b> ${v === 1 ? "point" : "points"}</span><small>${fin ? "the final question" : "in the club"}</small></span></div>
        <div class="op-club">${tracked() ? `<b class="op-cnum" id="ofLeft" data-from="${before}" data-to="${n}">${rv && O.rvAnim ? before : n}</b><span>in the club</span>` : ""}</div>
      </header>
      <section class="of-board ${q.stim ? "has-stim" : "no-stim"} k-${q.kind} ${q.opts && q.opts.some(o => o.pic || o.svg || o.img) ? "picopts" : ""}">
        <h2 class="of-q">${esc(q.q)}</h2>
        <div class="of-body">${stim ? `<div class="of-stimbox">${window.OnePctArt.stim(stim, rv && !O.rvAnim)}</div>` : ""}${optsHTML(q)}${hint}</div>
        ${answer}
      </section>
      <footer class="op-bottom">${seatsRow()}<div class="op-ctl">${under}${ctl}</div></footer>
    </div>`;
  }
  /* The scan: a light runs over the answers, slowing down, and lands on the right one; the others fade. */
  function scan(root) {
    const q = Q(); if (q.kind !== "mc") return;
    const opts = [...root.querySelectorAll(".of-opt")], n = opts.length; if (!n) return;
    const gaps = [240, 260, 290, 330, 380, 440, 520, 620, 740], end = O.tl.ta * 1000, k = Math.max(0.45, (end - 1000) / 3820);
    const t0 = O.revealAt, now = performance.now();
    let t = 400;
    gaps.forEach((g, j) => {
      t += g * k;
      const idx = ((q.ans - (gaps.length - 1 - j)) % n + n * 10) % n, at = t0 + t - now;
      if (at > 0) later(at, () => { opts.forEach(o => o.classList.remove("scan")); opts[idx].classList.add("scan"); });
    });
    later(Math.max(0, t0 + end - now), () => opts.forEach((o, i) => { o.classList.remove("scan"); o.classList.add(i === q.ans ? "win" : "dim"); }));
  }

  /* ---------- the end ---------- */
  function journey(id) {                                           // a dot per question: gold right in the club, pale gold right in the crowd, violet a pass, empty a miss
    const m = O.marks[id] || [];
    return `<div class="op-jr">${LV().map((_, k) => {
      const mk = m[k], was = state(id, k - 1).club, c = mk === "ok" ? (was ? "r" : "c") : mk === "pass" ? "p" : "x";
      return `<i class="${c}${k === LV().length - 1 ? " last" : ""}"></i>`;
    }).join("")}</div>`;
  }
  const cracked = id => (O.marks[id] || [])[14] === "ok" && state(id, 13).club;
  function vEnd() {
    if (!tracked() || O.podPip) return vBack();
    return vPodium();
  }
  const endBtns = () => `<button type="button" class="op-link" id="ofAgain">Back to setup</button><button type="button" class="op-btn" id="ofReplay">Play again: new questions</button>`;
  function vBack() {                                                // behind Pip's podium (teams), or on paper with no teams
    const few = clubIds(14), rows = ranked(board(14));
    const sub = !tracked() ? `Count up your points. In the club: 1 a question to the 60%, 2 to the 30%, 3 to the 5% and 10 for the 1%. In the crowd: 1 for each right answer.`
      : few.length ? `${few.length === 1 ? esc(nameOf(few[0])) + " stayed" : plural(few.length, paperTeams() ? "team" : "player") + " stayed"} in the club all the way.` : rows[0] ? `${esc(rows[0].name)} top the scores with ${ptsTxt(rows[0].pts)}.` : "";
    return `<div class="of-stage op-win end back">${exitBtn()}${bg("show lit", true)}
      <div class="op-hero">${LOGO("xl")}<p class="op-slogan">That's the 1%</p><p class="op-sum">${sub}</p></div>
      <footer class="op-pfoot">${O.podPip ? `<button type="button" class="op-link" id="opPodAgain">Show the podium</button>` : ""}${endBtns()}</footer></div>`;
  }
  function podList() {                                             // who goes on the podium: players, or teams if the podium is ours
    if (teamPlay()) {
      return ranked(board(14)).map(r => { const pid = paperTeams() ? "t" + r.i : null;
        return {key: "t" + r.i, name: r.name, pts: r.pts, rank: r.rank, avh: `<span class="of-tdot" style="--tc:${G.TC[r.i % G.TC.length]}"></span>`, dots: pid ? journey(pid) : "", medal: pid ? cracked(pid) : false}; });
    }
    return ranked(O.order.map(id => ({id, ...state(id, 14)})).sort((a, b) => b.pts - a.pts)).map(r =>
      ({key: r.id, name: nameOf(r.id), pts: r.pts, rank: r.rank, avh: av(r.id, 96), dots: journey(r.id), medal: cracked(r.id)}));
  }
  function vPodium() {
    const L = podList(), two = O.endStep === 2, step = pl => L.filter(x => x.rank === pl).slice(0, 2);
    const cols = [2, 1, 3].map(pl => {
      const g = step(pl), d = {1: 1.8, 2: 1, 3: 0.4}[pl];
      return `<div class="op-pcol p${pl}" style="--d:${d}s">${g.map(x => `<div class="op-who"><span class="op-pav">${x.avh}${x.medal ? `<span class="op-medal">1%</span>` : ""}</span><b>${esc(x.name)}</b><span>${ptsTxt(x.pts)}</span>${x.dots}</div>`).join("")}
        <div class="op-blk ${g.length ? "" : "ghost"}"><span>${g.length ? pl : ""}</span></div></div>`;
    }).join("");
    const rest = L.filter(x => x.rank > 3).slice(0, 6);
    return `<div class="of-stage op-win end pod ${two ? "two still" : ""}">${exitBtn()}${bg("round")}<canvas class="op-fx" id="opFx"></canvas>
      <header class="op-phead"><span class="op-num">BEAT THE ODDS</span></header>
      <div class="op-pmain"><div class="op-podwrap"><div class="op-podium" id="opPod">${cols}</div>
        ${rest.length ? `<div class="op-rest">${rest.map(x => `<span><em>${G.ordinal(x.rank)}</em> ${esc(x.name)} · ${x.pts}</span>`).join("")}</div>` : ""}</div>
        <div class="op-board" id="opBoard">${two ? boardHTML(scoreRows(), "after") : ""}</div></div>
      <footer class="op-pfoot">${two || teamPlay() ? endBtns() : `<span class="op-note">Next: this game goes on the scoreboard</span><button type="button" class="op-btn" id="opScores">The scores${KC("Space")}</button>`}</footer></div>`;
  }
  function scoreRows() {                                           // players' overall points, before and after this game
    const aw = O.awarded || {};
    return O.order.filter(id => players()[id]).map(id => {
      const gotP = aw[id] || 0, after = G.playerPts ? G.playerPts(id) : state(id, 14).pts;
      return {id, name: nameOf(id), got: gotP, after, before: after - gotP};
    }).sort((a, b) => b.after - a.after).slice(0, 8);
  }
  function boardHTML(rows, when, lead) {
    const max = Math.max(1, ...rows.map(r => r.after)), list = rows.slice().sort((a, b) => b[when] - a[when]);
    return `<h3>${when === "after" ? "The scores" : "The scores so far"}</h3><div class="op-rows">${list.map((r, k) => `<div class="op-row ${when === "after" && k === 0 ? "lead" : ""}" data-row="${esc(r.id)}">
      <em>${k + 1}</em><span class="nm">${av(r.id, 30)}<b>${esc(r.name)}</b></span><span class="op-bar"><i style="width:${(100 * Math.max(0, r[when]) / max).toFixed(1)}%"></i></span><strong>${r[when]}</strong></div>`).join("")}</div>`;
  }
  function toScores() {
    if (O.phase !== "end" || O.endStep !== 1 || O.podPip || teamPlay() || !O.root) return;
    const st = O.root.querySelector(".of-stage.pod"); if (!st) return;
    O.endStep = 2; O.lastHTML = "";                                   // the next redraw shows this step as it ends
    const pod = st.querySelector(".op-podwrap"), was = pod.getBoundingClientRect(), rows = scoreRows(), brd = st.querySelector("#opBoard");
    brd.innerHTML = boardHTML(rows, "before");
    st.classList.add("two", "still");
    const now = pod.getBoundingClientRect();
    if (!calm() && now.width) pod.animate([{transform: `translate(${was.left - now.left}px,${was.top - now.top}px) scale(${was.width / now.width})`, transformOrigin: "0 0"}, {transform: "none", transformOrigin: "0 0"}], {duration: 900, easing: "cubic-bezier(.3,1,.4,1)"});
    st.querySelector(".op-pfoot").innerHTML = `<span class="op-note">Adding this game to the scores…</span>`;
    const max = Math.max(1, ...rows.map(r => r.after)), seq = rows.slice().sort((a, b) => a.after - b.after).filter(r => r.got), gap = calm() ? 0 : 450, t0 = calm() ? 0 : 1200;
    seq.forEach((r, k) => later(t0 + k * gap, () => {
      const row = brd.querySelector(`[data-row="${CSS.escape(r.id)}"]`); if (!row) return;
      row.classList.add("hit"); row.insertAdjacentHTML("beforeend", `<i class="op-plus">+${r.got}</i>`);
      row.querySelector(".op-bar i").style.width = (100 * Math.max(0, r.after) / max).toFixed(1) + "%";
      const s = row.querySelector("strong"); let v = r.before;
      const stepUp = () => { v += Math.sign(r.after - v); s.textContent = v; if (v !== r.after) later(70, stepUp); }; stepUp();
    }));
    const tR = t0 + seq.length * gap + 900;
    later(tR, () => {
      const top = {}; brd.querySelectorAll(".op-row").forEach(el => top[el.dataset.row] = el.getBoundingClientRect().top);
      brd.innerHTML = boardHTML(rows, "after");
      if (!calm()) brd.querySelectorAll(".op-row").forEach(el => { const dy = (top[el.dataset.row] || 0) - el.getBoundingClientRect().top; if (dy) el.animate([{transform: `translateY(${dy}px)`}, {transform: "none"}], {duration: 1000, easing: "cubic-bezier(.3,.9,.3,1)"}); });
      st.querySelector(".op-pfoot").innerHTML = endBtns(); wire(O.root);
    });
  }
  /* a little gold confetti when the winner lands (not with Reduce motion) */
  function confetti(root) {
    const cv = root.querySelector("#opFx"); if (!cv || calm()) return;
    const W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight, cx = cv.getContext("2d"), cols = ["#FFC845", "#FFE48A", "#FFFFFF", "#C98A12"];
    let P = [], n = 0, raf = 0;
    const add = () => { for (let i = 0; i < 4; i++) P.push({x: Math.random() * W, y: -20, vx: (Math.random() - .5) * 1.4, vy: 1.2 + Math.random() * 1.6, r: Math.random() * 6, vr: (Math.random() - .5) * .12, s: 4 + Math.random() * 4, l: 520, c: cols[Math.random() * 4 | 0]}); };
    const loop = () => {
      if (!document.body.contains(cv)) return;
      cx.clearRect(0, 0, W, H); P = P.filter(p => p.l > 0 && p.y < H + 20);
      P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .012; p.r += p.vr; p.l--; cx.save(); cx.globalAlpha = Math.min(1, p.l / 40); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); cx.restore(); });
      raf = P.length || n < 24 ? requestAnimationFrame(loop) : 0;
    };
    const iv = setInterval(() => { add(); if (++n >= 24) clearInterval(iv); }, 160); O.timers.push(iv);
    raf = requestAnimationFrame(loop);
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
    const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  /* Only rebuild the page when it would change, so a redraw from elsewhere never cuts an animation short. */
  function render(root) {
    O.root = root;
    if (!G) return;
    const pre = O.phase === "title" || O.phase === "setup";
    if (!pre && phones() && !G.live.code) { stopTimers(); music("stopAll"); O.phase = "setup"; }
    const shell = O.phase === "title" || O.phase === "setup";
    const html = shell ? (O.phase === "title" ? vTitle() : vSetup()) + (O.rules ? RULES() : "") : vStage();
    G.setKey(onKey);
    document.body.classList.toggle("of-on", !shell);
    if (html === O.lastHTML && root.querySelector(".of-stage, .op-shell")) return;
    O.lastHTML = html;
    const flip = O.phase === "reveal" && O.rvAnim && O.shown === "locked" ? measure(root) : null;
    root.innerHTML = html;
    O.shown = O.phase;
    wire(root);
    if (O.rules) initBook(root);
    if (O.phase === "question") updClock(O.endsAt - performance.now());
    fitStim(); if (!flip) requestAnimationFrame(fitStim);
    if (flip) makeRoom(root, flip);
    if (O.phase === "reveal" && O.rvAnim) {
      countDown(); scan(root);
      const rise = Math.max(0, O.revealAt + RISE * 1000 - performance.now());
      later(rise, () => { const s = root.querySelector(".of-stimw"); if (s) s.classList.add("rv"); });
    }
    if (O.phase === "end" && O.endStep === 1 && !O.podPip && tracked() && O.fxDone !== O.gameId) { O.fxDone = O.gameId; later(calm() ? 0 : 2700, () => confetti(root)); }
    else if (O.phase === "end" && O.fxDone === O.gameId) root.querySelector(".of-stage").classList.add("still");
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
  window.addEventListener("resize", () => { if (O.phase !== "setup" && O.phase !== "title") fitStim(); });
  const draw = () => { if (O.root && G.isCurrent()) render(O.root); };
  function wire(root) {
    const on = (id, fn) => { const el = root.querySelector("#" + id); if (el) el.onclick = fn; };
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; O.cfg[k] = k === "time" ? +v : k === "passes" ? v === "true" : v; saveCfg(); draw(); });
    root.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { O.cfg.pool = b.dataset.pick; saveCfg(); draw(); });
    root.querySelectorAll("[data-tog]").forEach(b => b.onclick = () => toggle(b.dataset.tog));
    root.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => accept(b.dataset.acc));
    on("opGo", playIntro);
    on("opRules", () => { openBook(); draw(); });
    on("ofLive", () => G.openLive());
    on("ofStart", begin);
    on("ofSound", () => { music("intro"); setTimeout(() => music("bedStart", 9, 6), 3200); setTimeout(() => music("timeUp"), 9300); });
    on("ofNext", () => O.phase === "reveal" ? next() : null);
    on("ofLock", lock); on("ofReveal", reveal);
    on("opScores", toScores);
    on("opPodAgain", pipPodium);
    on("ofAgain", () => { leave("setup"); draw(); });
    on("ofFresh", () => { saveUsed(new Set()); draw(); });
    on("ofReplay", () => { leave("setup"); begin(); });
    on("ofExit", () => {
      if (O.phase === "end" || O.endArm) { leave("setup"); draw(); return; }
      O.endArm = 1; draw(); setTimeout(() => { if (O.endArm) { O.endArm = 0; draw(); } }, 3000);
    });
  }
  function onKey(e) {
    const k = e.key, go = f => { e.preventDefault(); f(); };
    if (O.introEl) return go(afterIntro);
    if (O.rules) {
      if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") go(() => { if (O.page < LEAVES) turnPage(1); else bookGo(); });
      else if (k === "ArrowLeft" || k === "PageUp") go(() => turnPage(-1));
      else if (k === "Escape") go(closeBook);
      return;
    }
    if (e.target && e.target.closest && e.target.closest("button,input,textarea,select") && (k === " " || k === "Enter")) return;   // a focused button handles its own key
    if (O.phase === "title") { if (k === " " || k === "Enter") go(playIntro); return; }
    if (O.phase === "setup") { if (k === " " && canStart()) go(begin); return; }
    if (k === "Escape" && O.endArm) return go(() => { O.endArm = 0; draw(); });
    if (![" ", "Enter", "ArrowRight", "PageDown"].includes(k) || e.repeat) return;
    e.preventDefault();
    if (O.phase === "question" && !phones()) lock();               // on phones answers lock themselves when all are in, or at zero
    else if (O.phase === "locked") reveal();
    else if (O.phase === "reveal") next();                          // waits for the reveal to finish
    else if (O.phase === "end" && O.endStep === 1) toScores();
  }
  function onPlayers() { if (O.phase === "setup" && G && G.isCurrent()) draw(); else if (O.phase === "question") { addLate(); liveBits(); } }
  window.OnePct = {measured, levelOf: q => levelOf(q, STATS()), stats: STATS, init(api) { G = api; loadCfg(); }, render, leave, onPlayers, _O: O, _state: state, _board: board, VAL};
})();
