/* The Grid · Quiz on the projector (Kahoot-style multiple choice, played on phones)
   Flow: setup → (lobby = the Online dialog) → for each question: ready → question → reveal → leaderboard → … → podium → summary.
   Registered in GAMES (index.html) as `quiz`. index.html hands this file what it needs through GridQuiz.init(api).
   Phones: js/quiz-phone.js, loaded by join.html.

   Live data (no rules change): the projector opens a question by putting a fresh `askKey` in the state. Each phone writes one
   answer, the shape position 0–3, to answers/<uid>/<askKey>. The database accepts it only once and only while that askKey is
   open, so the first answer locks in. The projector is the referee: it times each answer on arrival with its own clock and
   scores it; phones never send times or scores. Options are shuffled by the projector for every question.

   Scoring: right = 1000 × (1 − 0.5 × t/T), rounded (1000 flat with the speed bonus off); wrong or no answer = 0.
   Streak bonus: +100 for each right answer in a row after the first, up to +500. At the end 1st/2nd/3rd get 3/2/1 points
   on the session scoreboard, as in Skunk. */
(function () {
  "use strict";
  let G = null;                                   // the API from index.html
  const VER = "2026-11-30d";
  const READY_MS = 2200;                          // the question shows on its own for this long before the answers appear
  /* Answer shapes: shape + colour, so they work for colour-blind players. Hexes are for the phones (always dark). */
  const SHAPES = [
    {k: "tri", name: "Triangle", hex: "#FF6B5B", d: "M12 3.2L21.6 19.8H2.4Z"},
    {k: "dia", name: "Diamond", hex: "#2E9BF0", d: "M12 2.2L21.8 12L12 21.8L2.2 12Z"},
    {k: "cir", name: "Circle", hex: "#F5A524", d: "M12 2.8a9.2 9.2 0 1 0 .01 0Z"},
    {k: "sq", name: "Square", hex: "#1FB57F", d: "M3.8 3.8H20.2V20.2H3.8Z"},
  ];
  const shape = (p, cls = "qz-sh") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[p].d}"/></svg>`;
  const TICK = `<svg class="qz-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const DEF = {subject: "maths", level: "a-level", year: "both", topics: {differentiation: true}, skills: {}, n: 10, time: 20, speed: true, streak: true, diff: "any", board: "every"};

  const Q = {
    phase: "setup", cat: null, catErr: "", banks: {}, loading: false,
    setup: null, list: [], i: 0, gameId: "", key: "", openAt: 0, endsAt: 0, reason: "",
    answers: {}, seen: {}, scores: {}, results: [], prevRank: {}, awarded: "", subscribed: false,
    ticker: null, readyT: null, allInT: null, endArmed: false, podiumT: [], rootEl: null,
    readyKey: "", here: {}, prevIn: {}, all: {}, open: {},
  };

  /* ---------- small helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => G.esc(s);
  const fmt = s => G.fmt(String(s));
  const players = () => (G.live && G.live.players) || {};
  const pname = id => (players()[id] && players()[id].name) || (Q.scores[id] && Q.scores[id].name) || "?";
  const onlineIds = () => Object.keys(players()).filter(id => players()[id].online !== false);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduce = () => G.reduceMotion();
  const sting = n => { if (window.Sound) Sound.sting(n); };
  const cur = () => Q.list[Q.i];
  const T = () => Q.setup.time;
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  function loadSetup() {
    const s = G.store.get("quizSetup", null) || {};
    Q.setup = {...DEF, ...s, topics: {...(s.topics || DEF.topics)}, skills: {...(s.skills || {})}};
  }
  const saveSetup = () => G.store.set("quizSetup", Q.setup);
  function countUp(el, from, to, ms, fmtN = n => String(n)) {
    if (!el) return;
    if (reduce() || ms <= 0 || from === to || document.hidden) { el.textContent = fmtN(to); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmtN(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const later = (ms, f) => setTimeout(f, reduce() ? 0 : ms);
  /* Run once after the browser has drawn the current frame, so a CSS transition starts from it. Browsers pause frames in a
     background tab, so a timer makes sure it still happens (the projector tab may not be in front). */
  function afterPaint(fn) {
    let done = false; const run = () => { if (!done) { done = true; fn(); } };
    const t = setTimeout(run, 90); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); run(); }));
  }
  const thousands = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  /* ---------- the question bank ---------- */
  async function loadCatalogue() {
    if (Q.cat || Q.loading) return;
    Q.loading = true; Q.catErr = "";
    try {
      const r = await fetch("questions/index.json?v=" + VER); if (!r.ok) throw new Error(r.status);
      Q.cat = await r.json();
      const lvl = level(); const files = lvl ? topicsOf(lvl).filter(t => t.count > 0) : [];
      await Promise.all(files.map(t => fetch("questions/" + t.file + "?v=" + VER).then(r => r.json()).then(d => { Q.banks[t.id] = d; })));
    } catch (e) { Q.catErr = "Couldn't load the question bank. This copy of Pip may not have the questions folder, or it can't reach it."; }
    Q.loading = false;
    if (G.isCurrent() && Q.phase === "setup") G.rerender();
  }
  const subject = () => Q.cat && Q.cat.subjects.find(s => s.id === Q.setup.subject && !s.soon);
  const level = () => { const s = subject(); return s && s.levels.find(l => l.id === Q.setup.level && !l.soon); };
  const topicsOf = lvl => lvl.sections.flatMap(s => s.topics);
  /* A topic's sub-skills, each with its year: 1 = Year 1 (the AS content), 2 = Year 2, 0 = not set. */
  const skillsOf = t => { const b = Q.banks[t.id]; return b ? b.skills.map(k => typeof k === "string" ? {id: k, year: 0} : {id: k.id, year: k.year || 0}) : []; };
  const inYear = k => Q.setup.year === "both" || !k.year || String(k.year) === Q.setup.year;
  const chosen = (t, k) => { const only = Q.setup.skills[t.id]; return !only || only.includes(k.id); };
  const playable = q => q.type === "mcq" && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4
    && q.options.every(o => typeof o === "string" || (o && (o.fig || o.text)));
  /* Diagrams: SVG files under questions/ (drawn by questions/tools/svgplot.py). They're fetched when a quiz starts and
     put into the page as inline SVG, so their lines and labels follow the theme (css/maths.css). */
  const FIGS = {};
  const figPaths = q => [q.fig].concat(q.options.map(o => o && o.fig)).filter(Boolean);
  const preload = paths => Promise.all(paths.filter(p => !(p in FIGS)).map(p => fetch("questions/" + p + "?v=" + VER)
    .then(r => r.ok ? r.text() : "").catch(() => "").then(t => { FIGS[p] = t; })));
  const figAR = svg => { const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg || ""); return m ? (m[1] / m[2]).toFixed(3) : "1.6"; };
  const figHTML = (path, cls) => `<div class="qfig ${cls}" style="--ar:${figAR(FIGS[path])}">${FIGS[path] || ""}</div>`;
  const optHTML = o => typeof o === "string" ? `<span class="qz-opt">${fmt(o)}</span>`
    : `<span class="qz-opt qz-optfig">${o.text ? `<span>${fmt(o.text)}</span>` : ""}${o.fig ? figHTML(o.fig, "qz-ofig") : ""}</span>`;
  const diffOK = q => Q.setup.diff === "any" || String(q.difficulty) === String(Q.setup.diff);
  /* the questions a topic would give right now (its own tick aside) */
  function topicPool(t) {
    const b = Q.banks[t.id]; if (!b) return [];
    const ok = new Set(skillsOf(t).filter(k => inYear(k) && chosen(t, k)).map(k => k.id));
    return b.questions.filter(q => playable(q) && ok.has(q.skill) && diffOK(q)).map(q => ({...q, topic: t.title}));
  }
  function pool() {
    const lvl = level(); if (!lvl) return [];
    return topicsOf(lvl).filter(t => Q.setup.topics[t.id]).flatMap(topicPool);
  }

  /* ---------- live data ---------- */
  function push(extra) {
    if (!G.live.code || !window.Live) return;
    G.hostSetState({game: "quiz", gameId: Q.gameId, qn: Q.i + 1, total: Q.list.length, ...extra}).catch(() => {});
  }
  function subscribe() {
    if (Q.subscribed || !window.Live || !G.live.code) return;
    Q.subscribed = true;
    G.onAnswers(all => onAnswers(all || {}));
  }
  /* Every phone checks in by itself during "Get ready" (it writes "here" under that question's ready key).
     Auto-reveal waits only for phones that checked in, or answered this question or the last one, so a phone that
     has gone to sleep, or an old tab still connected, can't hold every question up until the timer runs out. */
  function onAnswers(all) {
    Q.all = all;
    if (Q.readyKey) Object.keys(all).forEach(id => { if (all[id] && all[id][Q.readyKey] != null) Q.here[id] = true; });
    if (Q.phase === "ready") return liveBits();
    if (Q.phase !== "question" || !Q.key) return;
    const now = performance.now(), n = cur().order.length;
    let fresh = false;
    for (const id of Object.keys(all)) {
      const v = all[id] && all[id][Q.key];
      if (v == null || Q.seen[id + Q.key]) continue;
      Q.seen[id + Q.key] = true;
      if (typeof v !== "number" || v < 0 || v >= n || v !== Math.floor(v)) continue;
      Q.answers[id] = {pos: v, t: Math.min(T(), Math.max(0, (now - Q.openAt) / 1000))};
      fresh = true;
    }
    liveBits(); if (fresh) checkAllIn();
  }
  const activeIds = () => onlineIds().filter(id => Q.here[id] || Q.answers[id] || Q.prevIn[id]);
  const waitingFor = () => activeIds().filter(id => !Q.answers[id]);
  function checkAllIn() {
    if (Q.phase !== "question") return;
    const ids = activeIds();
    if (ids.length && ids.every(id => Q.answers[id])) {
      if (!Q.allInT) Q.allInT = setTimeout(() => { Q.allInT = null; if (Q.phase === "question") reveal("all"); }, 350);   // let the count reach N/N first
    }
  }

  /* ---------- the game ---------- */
  function startQuiz() {
    const p = pool(); if (!p.length || !G.live.code) return;
    G.stopOthers();
    subscribe();
    Q.list = shuffle(p).slice(0, Q.setup.n).map(q => ({q, order: shuffle(q.options.map((_, k) => k))}));
    Q.gameId = Date.now().toString(36); Q.i = 0; Q.scores = {}; Q.results = []; Q.prevRank = {}; Q.awarded = ""; Q.seen = {}; Q.endArmed = false;
    Object.keys(players()).forEach(ensure);
    const go = () => goReady(0);
    Promise.all([G.clearGame().catch(() => {}), preload(Q.list.flatMap(x => figPaths(x.q)))]).then(go, go);
  }
  function ensure(id) { if (!Q.scores[id]) Q.scores[id] = {total: 0, streak: 0, best: 0, right: 0, name: pname(id)}; return Q.scores[id]; }
  function stopTimers() {
    clearInterval(Q.ticker); Q.ticker = null; clearTimeout(Q.readyT); Q.readyT = null; clearTimeout(Q.allInT); Q.allInT = null;
    Q.podiumT.forEach(clearTimeout); Q.podiumT = [];
  }
  function goReady(i) {
    stopTimers();
    const last = Q.results[Q.results.length - 1];
    Q.prevIn = {}; if (last) Object.keys(last.picks).forEach(id => { if (last.picks[id]) Q.prevIn[id] = true; });
    Q.i = i; Q.phase = "ready"; Q.key = ""; Q.answers = {}; Q.reason = ""; Q.here = {}; Q.readyKey = `g${Q.gameId}r${i}`;
    push({phase: "ready", askKey: Q.readyKey});
    show();
    Q.readyT = setTimeout(openQuestion, READY_MS);
  }
  function openQuestion() {
    if (Q.phase !== "ready") return;
    stopTimers();
    Q.phase = "question"; Q.key = `g${Q.gameId}q${Q.i}`; Q.openAt = performance.now(); Q.endsAt = Q.openAt + T() * 1000;
    push({phase: "question", askKey: Q.key, n: cur().order.length, secs: T()});
    show();
    Q.ticker = setInterval(tick, 100);
  }
  function tick() {
    if (Q.phase !== "question") return;
    const left = Math.max(0, Q.endsAt - performance.now());
    const bar = $(".qz-timer i"), num = $("#qzSecs");
    if (bar) bar.style.transform = `scaleX(${left / (T() * 1000)})`;
    if (num) { const s = Math.ceil(left / 1000); if (num.textContent !== String(s)) num.textContent = s; num.parentNode.classList.toggle("low", s <= 5); }
    if (left <= 0) reveal("time");
  }
  function score(id, a, rightPos) {
    const s = ensure(id); s.name = pname(id);
    const ok = !!a && a.pos === rightPos;
    let pts = 0;
    if (ok) {
      s.streak++; s.right++; s.best = Math.max(s.best, s.streak);
      pts = Q.setup.speed ? Math.round(1000 * (1 - 0.5 * a.t / T())) : 1000;
      if (Q.setup.streak) pts += Math.min(500, 100 * (s.streak - 1));
    } else s.streak = 0;
    s.total += pts; s.last = pts;
    return {ok, pts};
  }
  const ranking = () => { const ids = Object.keys(Q.scores).filter(id => players()[id]); const tot = id => Q.scores[id].total;
    const sorted = ids.sort((a, b) => tot(b) - tot(a) || pname(a).localeCompare(pname(b)));
    const rank = {}; sorted.forEach(id => rank[id] = 1 + sorted.filter(x => tot(x) > tot(id)).length);
    return {sorted, rank}; };
  function resState() {
    const {rank} = ranking(), res = {}, R = Q.results[Q.results.length - 1];
    Object.keys(rank).forEach(id => { const s = Q.scores[id], a = R && R.picks[id];
      res[id] = {ok: a && a.ok ? 1 : 0, a: a ? a.pos : -1, pts: s.last || 0, tot: s.total, rk: rank[id], st: s.streak, nr: s.right, best: s.best}; });
    return res;
  }
  function reveal(reason) {
    if (Q.phase !== "question") return;
    stopTimers();
    const {q, order} = cur(), rightPos = order.indexOf(q.answer);
    Q.prevRank = ranking().rank;
    Object.keys(players()).forEach(ensure);
    const picks = {}, counts = order.map(() => 0);
    Object.keys(Q.scores).forEach(id => {
      if (!players()[id]) return;
      const a = Q.answers[id]; const r = score(id, a, rightPos);
      if (a) counts[a.pos]++;
      picks[id] = a ? {pos: a.pos, t: a.t, ok: r.ok, pts: r.pts} : null;
    });
    Q.results.push({q, order, rightPos, counts, picks, reason});
    Q.phase = "reveal"; Q.reason = reason; Q.key = "";
    push({phase: "reveal", askKey: "", right: rightPos, counts, res: resState(), why: reason});
    sting(reason === "all" ? "allin" : "reveal");
    show();
  }
  const isLast = () => Q.i >= Q.list.length - 1;
  const boardDue = () => isLast() || Q.setup.board === "every" || (Q.setup.board === "three" && (Q.i + 1) % 3 === 0);
  function next() {
    if (Q.phase === "ready") return openQuestion();
    if (Q.phase === "question") return reveal("skip");
    if (Q.phase === "reveal") { if (boardDue()) return goBoard(); return goReady(Q.i + 1); }
    if (Q.phase === "board") { if (isLast()) return goPodium(); return goReady(Q.i + 1); }
    if (Q.phase === "podium") return goSummary();
  }
  function goBoard() { stopTimers(); Q.phase = "board"; push({phase: "board", askKey: "", res: resState(), final: isLast()}); show(); }
  function goPodium() {
    stopTimers(); Q.phase = "podium";
    const {sorted, rank} = ranking();
    if (Q.awarded !== Q.gameId) {                         // 3/2/1 on the session scoreboard (and their team, in Teams)
      Q.awarded = Q.gameId;
      sorted.forEach(id => { const pts = 4 - rank[id]; if (pts > 0 && Q.scores[id].total > 0) G.awardPlayer(id, pts); });
    }
    push({phase: "podium", askKey: "", res: resState()});
    show();
  }
  function goSummary() { stopTimers(); Q.phase = "summary"; push({phase: "over", askKey: "", res: resState()}); show(); }
  function endQuiz() {
    stopTimers(); Q.phase = "setup"; Q.key = ""; Q.endArmed = false;
    if (window.Live && G.live.code) { G.clearGame().catch(() => {}); G.hostSetState({phase: "lobby", game: null, locked: false}).catch(() => {}); }
    show();
  }
  function show() { if (G.isCurrent()) G.rerender(); }

  /* ---------- screens ---------- */
  function render(root) {
    Q.rootEl = root;
    if (!Q.setup) loadSetup();
    if (Q.phase !== "setup" && !G.live.code) { stopTimers(); Q.phase = "setup"; }   // the live session ended
    G.setKey(e => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") { e.preventDefault(); if (Q.phase === "setup") { if (canStart()) startQuiz(); } else if (Q.phase !== "summary") next(); }
    });
    if (Q.phase === "setup") return renderSetup(root);
    if (Q.phase === "ready" || Q.phase === "question" || Q.phase === "reveal") return renderQuestion(root);
    if (Q.phase === "board") return renderBoard(root);
    if (Q.phase === "podium") return renderPodium(root);
    if (Q.phase === "summary") return renderSummary(root);
  }
  const head = (title, right = "") => `<div class="qz-head"><div><p class="eyebrow">Quiz</p><h1>${title}</h1></div><div class="controls">${right}</div></div>`;
  const endBtn = () => `<button type="button" class="btn ghost" id="qzEnd">${Q.endArmed ? "Click again to end" : "End quiz"}</button>`;
  function wireEnd(root) {
    const b = root.querySelector("#qzEnd"); if (!b) return;
    b.onclick = () => { if (!Q.endArmed) { Q.endArmed = true; b.textContent = "Click again to end"; setTimeout(() => { Q.endArmed = false; if (b.isConnected) b.textContent = "End quiz"; }, 3000); return; } endQuiz(); };
  }

  /* --- setup ---
     Left: what to ask. Topics are rows; a topic with questions opens (chevron) to its sub-skills, grouped Year 1 / Year 2,
     each with a tick box. Topics with no questions yet are listed on one quiet line per section. The Year switch at the top
     narrows everything to Year 1 (the AS content) or Year 2. Right: how to play, who's here, and Start. */
  const canStart = () => !!G.live.code && Object.keys(players()).length > 0 && pool().length > 0;
  function seg(name, opts, val, cls = "") {
    return `<div class="seg ${cls}" role="group" aria-label="${esc(name)}">${opts.map(([v, l, dis]) => `<button type="button" data-set="${esc(name)}" data-v="${esc(v)}" class="${String(val) === String(v) ? "on" : ""}" ${dis ? "disabled title=\"Coming soon\"" : ""}>${l}</button>`).join("")}</div>`;
  }
  const CHEV = `<svg class="qz-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;
  const YEAR = {1: "Year 1", 2: "Year 2", 0: "Other"};
  function topicState(t) {                 // for the topic's tick box: all, some or none of its sub-skills (in the chosen year)
    const ks = skillsOf(t).filter(inYear), on = ks.filter(k => chosen(t, k));
    return {ks, on, all: on.length === ks.length, none: !on.length};
  }
  function setSkills(t, ids) {             // store a topic's chosen sub-skills; "everything" is stored as nothing
    const all = skillsOf(t).map(k => k.id);
    if (all.every(id => ids.includes(id))) delete Q.setup.skills[t.id]; else Q.setup.skills[t.id] = all.filter(id => ids.includes(id));
  }
  const currentIds = t => skillsOf(t).filter(k => chosen(t, k)).map(k => k.id);
  function topicSummary(t) {
    const {ks, on} = topicState(t);
    if (!Q.setup.topics[t.id]) return "Not in this quiz";
    if (!ks.length) return `No ${Q.setup.year === "1" ? "Year 1" : "Year 2"} sub-skills yet`;
    const yrs = Q.setup.year === "both" ? "Year 1 and 2" : `Year ${Q.setup.year} only`;
    if (on.length === ks.length) return `All ${ks.length} sub-skills · ${yrs}`;
    if (!on.length) return "No sub-skills chosen";
    const names = on.map(k => k.id);
    return `${on.length} of ${ks.length} sub-skills · ` + (names.length <= 3 ? names.map(n => fmt(n)).join(", ") : names.slice(0, 2).map(n => fmt(n)).join(", ") + ` and ${names.length - 2} more`);
  }
  function topicCard(t) {
    const ticked = !!Q.setup.topics[t.id], open = !!Q.open[t.id], st = topicState(t), n = ticked ? topicPool(t).length : 0;
    const qs = Q.banks[t.id].questions;
    const groups = [1, 2, 0].map(y => ({y, ks: skillsOf(t).filter(k => k.year === y && inYear(k))})).filter(g => g.ks.length);
    return `<div class="qz-tcard ${ticked ? "on" : ""} ${open ? "open" : ""}">
      <div class="qz-thead">
        <input type="checkbox" class="qz-check" data-topic="${esc(t.id)}" ${ticked && !st.none ? "checked" : ""} aria-label="Include ${esc(t.title)}">
        <button type="button" class="qz-tbtn" data-open="${esc(t.id)}" aria-expanded="${open}">
          <span class="qz-tname"><b>${esc(t.title)}</b><span class="qz-code">${esc(t.code)}</span></span>
          <span class="qz-tsum">${topicSummary(t)}</span>
          <span class="qz-tn"><b class="mono">${n}</b> ${n === 1 ? "question" : "questions"}</span>${CHEV}
        </button>
      </div>
      ${open ? `<div class="qz-tbody">${groups.map(g => {
        const allOn = g.ks.every(k => chosen(t, k)), noneOn = !g.ks.some(k => chosen(t, k));
        return `<div class="qz-yr"><div class="qz-yrh"><span>${YEAR[g.y]}</span><span class="qz-yrbtns"><button type="button" class="linkbtn" data-yall="${esc(t.id)}" data-y="${g.y}" ${allOn ? "disabled" : ""}>All</button><button type="button" class="linkbtn" data-ynone="${esc(t.id)}" data-y="${g.y}" ${noneOn ? "disabled" : ""}>None</button></span></div>
          <div class="qz-sks">${g.ks.map(k => { const c = qs.filter(q => q.skill === k.id && playable(q) && diffOK(q)).length;
            return `<label class="qz-skr ${c ? "" : "empty"}"><input type="checkbox" class="qz-check" data-skill="${esc(k.id)}" data-t="${esc(t.id)}" ${chosen(t, k) ? "checked" : ""}><span>${fmt(k.id)}</span><span class="mono">${c || "–"}</span></label>`; }).join("")}</div></div>`; }).join("")}
        <a class="qz-prev" href="questions/preview.html?topic=${encodeURIComponent(t.id)}" target="_blank" rel="noopener">Preview every question in ${esc(t.title)} ↗</a></div>` : ""}
    </div>`;
  }
  function renderSetup(root) {
    if (!Q.cat && !Q.catErr) loadCatalogue();
    const S = Q.setup, subj = subject(), lvl = level(), avail = pool().length, P = players(), ids = Object.keys(P);
    const subs = Q.cat ? Q.cat.subjects : [];
    const use = Math.min(avail, S.n);
    const sections = lvl ? lvl.sections.map(sec => {
      const ready = sec.topics.filter(t => t.count > 0 && Q.banks[t.id]), soon = sec.topics.filter(t => !(t.count > 0 && Q.banks[t.id]));
      return `<div class="qz-sec"><h3>${esc(sec.title)}</h3>${ready.map(topicCard).join("")}
        ${soon.length ? `<p class="qz-soon"><span>${ready.length ? "Coming soon" : "Coming soon"}</span>${soon.map(t => esc(t.title)).join(" · ")}</p>` : ""}</div>`; }).join("") : "";
    const who = ids.length ? `<div class="qz-who">${ids.slice(0, 30).map(id => `<span title="${esc(P[id].name || "")}" class="${P[id].online === false ? "off" : ""}">${G.AV(P[id], id, 22)}</span>`).join("")}${ids.length > 30 ? `<span class="muted">+${ids.length - 30}</span>` : ""}</div>` : "";
    const players_ = !G.live.code
      ? `<div class="qz-live warn"><p><b>Phones needed.</b> Start a live session so students can join.</p><button type="button" class="btn primary" id="qzGoLive">${G.PHONE} Go online</button></div>`
      : `<div class="qz-live"><p>${ids.length ? `<b class="mono">${ids.length}</b> ${ids.length === 1 ? "player" : "players"}` : "Nobody's joined yet"} · code <b class="mono">${esc(G.live.code)}</b></p><button type="button" class="linkbtn" id="qzGoLive">Show the code</button>${who}</div>`;
    const why = !G.live.code ? "Go online first" : !ids.length ? "Waiting for players" : !avail ? "No questions match" : "";
    const row = (label, ctl) => `<div class="qz-set"><span>${label}</span>${ctl}</div>`;
    const sw = (k, label) => `<button type="button" class="switchbtn" role="switch" aria-checked="${S[k]}" data-sw="${k}" aria-label="${label}"><i></i></button>`;
    root.innerHTML = `<section class="game fit quiz qz-setup">
      ${head("Set up the quiz")}
      <div class="qz-setup-grid">
        <div class="panel qz-pick">
          <div class="qz-pickhead">
            <div class="qz-row">${seg("subject", subs.map(s => [s.id, esc(s.title), !!s.soon]), S.subject)}${subj ? seg("level", subj.levels.map(l => [l.id, esc(l.title), !!l.soon]), S.level) : ""}</div>
            ${lvl ? `<div class="qz-row qz-yearsw"><span class="label">Content</span>${seg("year", [["1", "Year 1"], ["2", "Year 2"], ["both", "Both years"]], S.year)}</div>` : ""}
          </div>
          ${lvl ? `<p class="hint qz-spec">${esc(lvl.spec || "")}. Year 1 is the AS content. Open a topic to choose its sub-skills.</p>` : ""}
          ${Q.catErr ? `<p class="msg bad">${esc(Q.catErr)}</p>` : !Q.cat ? `<p class="muted">Loading questions…</p>` : ""}
          <div class="qz-topics">${sections}</div>
        </div>
        <div class="panel qz-opts">
          <h2 class="qz-ph">Game</h2>
          <div class="qz-sets">
            ${row("Questions", seg("n", [[10, "10"], [15, "15"], [20, "20"]], S.n, "sm"))}
            ${row("Time per question", seg("time", [[10, "10 s"], [20, "20 s"], [30, "30 s"]], S.time, "sm"))}
            ${row("Difficulty", seg("diff", [["any", "Any"], ["1", "1"], ["2", "2"], ["3", "3"]], S.diff, "sm"))}
            ${row("Leaderboard", seg("board", [["every", "Each question"], ["three", "Every 3"], ["end", "At the end"]], S.board, "sm"))}
            ${row(`Speed bonus<small>Faster right answers score more</small>`, sw("speed", "Speed bonus"))}
            ${row(`Streak bonus<small>+100 a question in a row, up to +500</small>`, sw("streak", "Streak bonus"))}
          </div>
          <h2 class="qz-ph">Players</h2>
          ${players_}
          <div class="qz-go">
            <p class="qz-avail">${avail ? `<b class="mono">${use}</b> of <b class="mono">${avail}</b> matching questions` : "No questions match these choices"}${avail && avail < S.n ? " (all of them)" : ""}</p>
            <button type="button" class="btn primary xl qz-start" id="qzStart" ${canStart() ? "" : "disabled"}>${why || "Start the quiz"} ${why ? "" : "<kbd>Space</kbd>"}</button>
          </div>
        </div>
      </div></section>`;
    const pickScroll = root.querySelector(".qz-pick");
    if (pickScroll && Q.pickScroll) pickScroll.scrollTop = Q.pickScroll;
    const redo = () => { if (pickScroll) Q.pickScroll = pickScroll.scrollTop; saveSetup(); G.rerender(); };
    root.querySelectorAll(".qz-check[data-topic]").forEach(c => {
      const t = topicsOf(lvl).find(x => x.id === c.dataset.topic), st = topicState(t);
      c.indeterminate = !!S.topics[t.id] && !st.all && !st.none;
      c.onchange = () => { if (S.topics[t.id] && st.none) { delete S.skills[t.id]; } else { S.topics[t.id] = c.checked; if (c.checked) delete S.skills[t.id]; } redo(); };
    });
    root.querySelectorAll("[data-open]").forEach(b => b.onclick = () => { Q.open[b.dataset.open] = !Q.open[b.dataset.open]; redo(); });
    root.querySelectorAll(".qz-check[data-skill]").forEach(c => c.onchange = () => {
      const t = topicsOf(lvl).find(x => x.id === c.dataset.t), list = currentIds(t).filter(id => id !== c.dataset.skill);
      if (c.checked) list.push(c.dataset.skill);
      setSkills(t, list); S.topics[t.id] = true; redo(); });
    root.querySelectorAll("[data-yall],[data-ynone]").forEach(b => b.onclick = () => {
      const t = topicsOf(lvl).find(x => x.id === (b.dataset.yall || b.dataset.ynone)), y = +b.dataset.y, yr = skillsOf(t).filter(k => k.year === y).map(k => k.id);
      const list = currentIds(t).filter(id => !yr.includes(id));
      setSkills(t, b.dataset.yall ? list.concat(yr) : list); S.topics[t.id] = true; redo(); });
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; S[k] = (k === "n" || k === "time") ? +v : v; redo(); });
    root.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { S[b.dataset.sw] = !S[b.dataset.sw]; redo(); });
    const gl = root.querySelector("#qzGoLive"); if (gl) gl.onclick = () => G.openLive();
    root.querySelector("#qzStart").onclick = () => { if (canStart()) startQuiz(); };
  }

  /* --- question, ready and reveal share one screen, so the reveal animates in place --- */
  function renderQuestion(root) {
    const k = "q" + Q.gameId + "-" + Q.i;
    const sec = root.querySelector(".qz-play");
    if (sec && sec.dataset.k === k) return syncQuestion(sec, false);
    const {q, order} = cur(), n = order.length;
    const dots = [1, 2, 3].map(d => `<i class="${d <= (q.difficulty || 1) ? "on" : ""}"></i>`).join("");
    const figOpts = q.options.some(o => o && o.fig);
    root.innerHTML = `<section class="game fit quiz qz-play n${n} ${q.fig ? "has-fig" : ""} ${figOpts ? "figopts" : ""}" data-k="${k}" data-qid="${esc(q.id || "")}">
      <div class="qz-bar">
        <div class="qz-where"><span class="qz-num mono">${Q.i + 1}<small> / ${Q.list.length}</small></span><span class="qz-skill">${esc(q.topic || "")} · ${fmt(q.skill || "")}</span><span class="qz-diff" title="Difficulty ${q.difficulty || 1}">${dots}</span></div>
        <div class="controls"><span class="qz-count" id="qzCount"><b class="mono" id="qzIn">0</b> of <b class="mono" id="qzOf">0</b> answered</span><button type="button" class="btn primary" id="qzNext"></button>${endBtn()}</div>
      </div>
      <div class="qz-q"><div class="qz-qmain"><div class="qz-text">${fmt(q.q)}</div><p class="qz-why">${q.explain ? fmt(q.explain) : ""}</p></div>${q.fig ? figHTML(q.fig, "qz-qfig") : ""}</div>
      <div class="qz-mid">
        <div class="qz-clock"><span class="mono" id="qzSecs">${T()}</span><small>s</small></div>
        <div class="qz-timer"><i></i><span class="qz-tlabel" id="qzTL"></span></div>
        <div class="qz-chart">${order.map((_, p) => `<div class="qz-col p${p}"><span class="qz-cn mono">0</span><div class="qz-cb"><i></i></div>${shape(p)}</div>`).join("")}</div>
        <div class="qz-side"><div class="qz-dots" id="qzDots"></div><p class="qz-wait" id="qzWait"></p></div>
      </div>
      <div class="qz-ans">${order.map((oi, p) => `<div class="qz-tile p${p}" data-o="${oi}" style="--d:${p * 70}ms"><span class="qz-badge">${shape(p)}</span>${optHTML(q.options[oi])}${TICK}</div>`).join("")}</div>
    </section>`;
    wireEnd(root);
    root.querySelector("#qzNext").onclick = next;
    syncQuestion(root.querySelector(".qz-play"), true);
  }
  function syncQuestion(sec, fresh) {
    const ph = Q.phase;
    sec.classList.toggle("ready", ph === "ready");
    sec.classList.toggle("open", ph !== "ready");
    const nb = sec.querySelector("#qzNext");
    nb.innerHTML = ph === "ready" ? "Show answers <kbd>Space</kbd>" : ph === "question" ? "Reveal now <kbd>Space</kbd>" : (boardDue() ? (isLast() ? "Final leaderboard" : "Leaderboard") : "Next question") + " <kbd>Space</kbd>";
    liveBits();
    if (ph === "ready") { const tl = sec.querySelector("#qzTL"); tl.textContent = "Get ready"; }
    if (ph === "question") { sec.querySelector("#qzTL").textContent = ""; tick(); }
    if (ph === "reveal" && !sec.classList.contains("rev")) doReveal(sec, fresh);
  }
  function liveBits() {
    const sec = document.querySelector(".qz-play"); if (!sec) return;
    const P = players(), ids = Object.keys(P), on = onlineIds();
    const answered = Q.phase === "reveal" ? Q.results[Q.results.length - 1].picks : Q.answers;
    const nIn = ids.filter(id => answered[id]).length, act = Q.phase === "reveal" ? [] : activeIds();
    const a = sec.querySelector("#qzIn"), b = sec.querySelector("#qzOf");
    if (a && a.textContent !== String(nIn)) { a.textContent = nIn; a.classList.remove("bump"); void a.offsetWidth; a.classList.add("bump"); }
    if (b) b.textContent = Math.max(act.length || on.length, nIn);
    const w = sec.querySelector("#qzWait");
    if (w) {
      const wait = Q.phase === "question" ? waitingFor() : [], quiet = Q.phase === "question" ? on.filter(id => !act.includes(id)).length : 0;
      w.innerHTML = (wait.length && wait.length <= 3 && nIn ? `Waiting for ${wait.map(id => `<b>${esc(pname(id))}</b>`).join(", ")}` : "")
        + (quiet ? `${wait.length && wait.length <= 3 && nIn ? " · " : ""}${quiet} ${quiet === 1 ? "phone isn't" : "phones aren't"} responding` : "");
    }
    const dots = sec.querySelector("#qzDots");
    if (dots) dots.innerHTML = ids.slice(0, 40).map(id => `<span class="${answered[id] ? "in" : ""} ${P[id].online === false ? "off" : ""}">${G.AV(P[id], id, ids.length > 24 ? 18 : 24)}</span>`).join("");
  }
  /* The reveal, about 1.8 s: timer snaps to its label → wrong answers dim and sink → the right one lifts and glows with a tick
     → the count bars grow with their numbers counting up → the explanation fades in. Reduce motion: all at once. */
  function doReveal(sec, instant) {
    const R = Q.results[Q.results.length - 1], total = Object.values(R.picks).filter(Boolean).length, max = Math.max(1, ...R.counts);
    const tl = sec.querySelector("#qzTL"), clock = sec.querySelector(".qz-clock");
    if (clock) clock.classList.remove("low");
    tl.textContent = R.reason === "all" ? "Everyone's in!" : R.reason === "time" ? "Time!" : "Answers closed";
    if (instant) sec.querySelector(".qz-timer i").style.transform = "scaleX(0)";
    sec.querySelectorAll(".qz-tile").forEach((t, p) => { t.classList.add(p === R.rightPos ? "right" : "wrong"); });
    sec.querySelectorAll(".qz-col").forEach((c, p) => { c.classList.toggle("right", p === R.rightPos); c.style.setProperty("--h", (R.counts[p] / max).toFixed(3)); });
    const go = () => {
      sec.classList.add("rev");
      if (instant || reduce()) { sec.classList.add("done"); sec.querySelectorAll(".qz-cn").forEach((el, p) => el.textContent = R.counts[p]); return; }
      setTimeout(() => sec.querySelectorAll(".qz-cn").forEach((el, p) => countUp(el, 0, R.counts[p], 650)), 700);
    };
    if (instant) go(); else afterPaint(go);
    const pctEl = sec.querySelector("#qzCount");
    if (pctEl) pctEl.innerHTML = `<b class="mono">${pct(R.counts[R.rightPos], total)}%</b> right · <b class="mono">${total}</b> answered`;
  }

  /* --- leaderboard: racing bars, top 5 --- */
  function renderBoard(root) {
    const k = "b" + Q.gameId + "-" + Q.i;
    if (root.querySelector(`.qz-board[data-k="${k}"]`)) return;
    const {sorted, rank} = ranking(), prev = Q.prevRank, top = sorted.slice(0, 5);
    const prevSorted = Object.keys(prev).filter(id => Q.scores[id] && players()[id]).sort((a, b) => prev[a] - prev[b] || ((Q.scores[b].total - Q.scores[b].last) - (Q.scores[a].total - Q.scores[a].last)));
    const prevIdx = id => { const i = prevSorted.indexOf(id); return i >= 0 && i < 5 ? i : 5; };
    const rows = Array.from(new Set(top.concat(prevSorted.slice(0, 5))));
    const max = Math.max(1, ...top.map(id => Q.scores[id].total));
    const final = isLast();
    const rowHTML = id => { const s = Q.scores[id], before = s.total - (s.last || 0), i0 = prevIdx(id), up = prev[id] && rank[id] < prev[id] ? prev[id] - rank[id] : 0;
      const tie = sorted.filter(x => Q.scores[x].total === s.total).length > 1;
      return `<div class="qz-rrow ${top.includes(id) ? "" : "gone"} ${i0 === 5 ? "enter" : ""} ${top[0] === id && s.total > 0 ? "lead" : ""}" data-id="${esc(id)}" style="--y:${i0};--w:${(before / max).toFixed(4)}">
        <span class="rk mono">${tie ? "=" : ""}${G.ordinal(rank[id])}</span>${G.AV(players()[id], id, 26)}<b class="nm">${esc(pname(id))}</b>
        <div class="qz-rbar"><i></i></div><span class="sc mono" data-from="${before}" data-to="${s.total}">${thousands(before)}</span>
        <span class="ex"><span class="gain mono">${s.last ? "+" + thousands(s.last) : ""}</span>
        <span class="up ${up ? "" : "none"}">${up ? `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2L10.5 8H1.5Z"/></svg>${up}` : ""}</span>
        <span class="stk">${s.streak >= 2 ? `${s.streak} in a row` : ""}</span></span></div>`; };
    const T2 = G.online.group === "teams" && G.onlineOn ? G.online.teams.map((t, i) => ({t, i, pts: Object.keys(Q.scores).filter(id => G.online.of[id] === i && players()[id]).reduce((a, id) => a + Q.scores[id].total, 0)})) : null;
    const tmax = T2 ? Math.max(1, ...T2.map(x => x.pts)) : 1;
    const rest = sorted.length - top.length;
    root.innerHTML = `<section class="game fit quiz qz-board" data-k="${k}">
      ${head(final ? "Final leaderboard" : "Leaderboard", `<span class="muted">After question ${Q.i + 1} of ${Q.list.length}</span><button type="button" class="btn primary" id="qzNext">${final ? "The podium" : "Next question"} <kbd>Space</kbd></button>${endBtn()}`)}
      <div class="qz-race-wrap ${T2 ? "with-teams" : ""}">
        <div class="panel qz-race"><div class="qz-rows">${rows.map(rowHTML).join("")}</div>
          ${rest > 0 ? `<p class="muted qz-rest">+${rest} more ${rest === 1 ? "player" : "players"}</p>` : ""}${sorted.length ? "" : `<p class="muted">Nobody's playing yet.</p>`}</div>
        ${T2 ? `<div class="panel qz-teams"><h2>Teams</h2>${T2.map(x => `<div class="qz-tm" style="--tc:${G.TC[x.i]};--w:${(x.pts / tmax).toFixed(4)}"><b>${esc(x.t.name)}</b><div class="qz-rbar"><i></i></div><span class="mono">${thousands(x.pts)}</span></div>`).join("")}<p class="hint">A team's total is the sum of its players' quiz points.</p></div>` : ""}
      </div></section>`;
    wireEnd(root);
    root.querySelector("#qzNext").onclick = next;
    const go = () => {
      root.querySelectorAll(".qz-rrow").forEach(r => { const id = r.dataset.id, s = Q.scores[id]; const i = top.indexOf(id);
        r.style.setProperty("--y", i >= 0 ? i : 5); r.style.setProperty("--w", (s.total / max).toFixed(4)); r.classList.add("moved");
        const sc = r.querySelector(".sc"); countUp(sc, +sc.dataset.from, +sc.dataset.to, 900, thousands); });
      root.querySelector(".qz-board").classList.add("go");
    };
    if (reduce()) go(); else afterPaint(() => setTimeout(go, 250));
  }

  /* --- podium: 3rd, then 2nd, then 1st rise --- */
  function renderPodium(root) {
    const k = "p" + Q.gameId;
    if (root.querySelector(`.qz-podium[data-k="${k}"]`)) return;
    const {sorted, rank} = ranking(), top = sorted.slice(0, 3);
    const slots = [[1, "second"], [0, "first"], [2, "third"]].filter(([i]) => top[i]);
    root.innerHTML = `<section class="game fit quiz qz-podium" data-k="${k}">
      ${head("The podium", `<button type="button" class="btn primary" id="qzNext">Summary <kbd>Space</kbd></button>${endBtn()}`)}
      <div class="qz-pods">${slots.map(([i, cls]) => { const id = top[i], s = Q.scores[id], r = rank[id];
        return `<div class="qz-pod ${cls}" data-p="${i}">
          <div class="who">${G.AV(players()[id], id, 54)}<b>${esc(pname(id))}</b><span class="mono">${thousands(s.total)}</span><small>${s.right} of ${Q.list.length} right${r <= 3 && s.total > 0 ? ` · +${4 - r} to the scoreboard` : ""}</small></div>
          <div class="col"><span class="pl">${sorted.filter(x => Q.scores[x].total === s.total).length > 1 ? "=" : ""}${G.ordinal(r)}</span></div></div>`; }).join("") || `<p class="muted">Nobody played.</p>`}</div>
    </section>`;
    wireEnd(root);
    root.querySelector("#qzNext").onclick = next;
    const order = [2, 1, 0].filter(i => top[i]), gap = [0, 1000, 1150];
    let at = 300;
    order.forEach((i, n) => { at += n ? gap[n] : 0; const when = at;
      Q.podiumT.push(later(when, () => { const el = root.querySelector(`.qz-pod[data-p="${i}"]`); if (el) el.classList.add("up"); if (i === 0) sting("prize"); })); });
  }

  /* --- summary for the teacher: hardest first, weakest sub-skills, who missed what --- */
  function renderSummary(root) {
    const R = Q.results, ids = Object.keys(Q.scores);
    const rows = R.map((r, n) => { const ans = Object.keys(r.picks), right = ans.filter(id => r.picks[id] && r.picks[id].ok);
      const missed = ans.filter(id => !(r.picks[id] && r.picks[id].ok));
      return {n, r, pc: pct(right.length, ans.length), right: right.length, of: ans.length, missed}; });
    const hard = rows.slice().sort((a, b) => a.pc - b.pc || a.n - b.n);
    const skills = {};
    rows.forEach(x => { const s = skills[x.r.q.skill] || (skills[x.r.q.skill] = {right: 0, of: 0, qs: 0}); s.right += x.right; s.of += x.of; s.qs++; });
    const weak = Object.entries(skills).map(([k, v]) => ({k, ...v, pc: pct(v.right, v.of)})).sort((a, b) => a.pc - b.pc);
    const overall = pct(rows.reduce((a, x) => a + x.right, 0), rows.reduce((a, x) => a + x.of, 0));
    const {sorted} = ranking();
    const pick = (r, id) => { const p = r.picks[id]; return p ? `${shape(p.pos, "qz-mini p" + p.pos)}` : "–"; };
    root.innerHTML = `<section class="game quiz qz-summary">
      ${head("Summary", `<button type="button" class="btn primary" id="qzAgain">Play again</button><button type="button" class="btn ghost" id="qzNew">New quiz</button>`)}
      <p class="hint qz-overall"><b class="mono">${overall}%</b> right overall · ${plural(R.length, "question")} · ${plural(sorted.length, "player")}. Hardest questions first.</p>
      <div class="qz-sum-grid">
        <div class="panel"><h2>Questions</h2><div class="qz-qlist">${hard.map(x => `
          <div class="qz-qi"><span class="no mono">Q${x.n + 1}</span>
            <div class="qt"><div class="tx">${fmt(x.r.q.q)}</div><div class="meta"><span class="qz-skilltag">${fmt(x.r.q.skill)}</span> Answer: ${shape(x.r.rightPos, "qz-mini p" + x.r.rightPos)} ${(o => typeof o === "string" ? fmt(o) : o.fig ? figHTML(o.fig, "qz-afig") : fmt(o.text || ""))(x.r.q.options[x.r.q.answer])}</div>
              ${x.missed.length ? `<div class="miss">Missed by ${x.missed.map(id => esc(pname(id))).join(", ")}</div>` : x.of ? `<div class="miss ok">Everyone got this</div>` : ""}</div>
            <div class="pc"><span class="mono">${x.pc}%</span><div class="qz-pbar ${x.pc < 50 ? "low" : ""}"><i style="width:${x.pc}%"></i></div><small>${x.right} of ${x.of}</small></div></div>`).join("")}</div></div>
        <div class="qz-side">
          <div class="panel"><h2>Sub-skills</h2>${weak.map(s => `<div class="qz-sk"><span>${fmt(s.k)}</span><div class="qz-pbar ${s.pc < 50 ? "low" : ""}"><i style="width:${s.pc}%"></i></div><span class="mono">${s.pc}%</span></div>`).join("")}<p class="hint">Weakest first, across ${plural(R.length, "question")}.</p></div>
          <div class="panel"><h2>Players</h2><div class="qz-ptable"><table><thead><tr><th>Player</th><th>Right</th>${R.map((_, n) => `<th class="q">${n + 1}</th>`).join("")}<th>Points</th></tr></thead><tbody>
            ${sorted.map(id => `<tr><td>${esc(pname(id))}</td><td class="mono">${Q.scores[id].right}/${R.length}</td>${R.map(r => `<td class="q ${r.picks[id] ? (r.picks[id].ok ? "ok" : "no") : "none"}">${r.picks[id] ? (r.picks[id].ok ? "✓" : "✗") : "·"}</td>`).join("")}<td class="mono">${thousands(Q.scores[id].total)}</td></tr>`).join("")}
          </tbody></table></div><p class="hint">✓ right, ✗ wrong, · no answer.</p></div>
        </div>
      </div></section>`;
    root.querySelector("#qzAgain").onclick = () => { if (canStart()) startQuiz(); else endQuiz(); };
    root.querySelector("#qzNew").onclick = endQuiz;
  }

  window.GridQuiz = {
    init(api) { G = api; },
    render,
    /* players joined, left or went offline: update the live count, and reveal if everyone left has answered */
    onPlayers() {
      if (!G) return;
      if (Q.phase === "question") { Object.keys(players()).forEach(ensure); liveBits(); checkAllIn(); }
      else if (Q.phase === "setup" && G.isCurrent()) G.rerender();
      else if (Q.phase === "ready" || Q.phase === "reveal") liveBits();
    },
    /* another phone game started, or the session ended */
    stop() { if (Q.phase !== "setup") { stopTimers(); Q.phase = "setup"; Q.key = ""; } },
    reset() { this.stop(); Q.subscribed = false; },
    get on() { return Q.phase !== "setup"; },
    SHAPES,
  };
})();
