/* Pip · Say What? (projector). The TV shows made-up words that sound like a famous person or phrase when read aloud.
   One team guesses from the TV; another team holds the answer on a phone, laptop or second TV and marks.
   Flow: setup → for each team: ready → play (timer) → over → … → podium.
   Registered in GAMES (index.html) as `saywhat`; index.html hands this file what it needs through SayWhat.init(api).
   Phrases: js/saywhat-phrases.js. Phones: js/saywhat-phone.js.

   Who marks: every phone on the next team round that has one. With fewer than two teams on phones, every joined phone
   is the answer screen and gets handed round. With no phones at all, the TV has a Show answer button instead.
   Marks go to answers/<uid>/<askKey> ("got", "skip", "hint", "go"). askKey moves on after each one, so the first
   phone to tap wins and a second tap on the same phrase does nothing.
   Keys: Space start / next · → got it · ← skip · H hint · A show answer · P pause. */
(function () {
  "use strict";
  let G = null;
  const TCOL = ["#9EA0FF", "#FF9B6B", "#59D69A", "#FFC24B", "#FF8FB8", "#5BC8DB"];   // Pip's team lights, brightened for plum
  const TIMES = [[60, "1 min"], [90, "90 s"], [120, "2 min"]], TURNS = [[1, "1"], [2, "2"], [3, "3"]];
  const DEF = {time: 60, turns: 2, packs: {}};
  const T = {phase: "setup", cfg: null, gid: "", ti: 0, turnNo: 0, scores: [], deck: [], turn: null, seq: 0, listening: "", tick: null, timers: [], endArm: 0, rules: false, lastLow: 0};
  const $ = s => document.querySelector(s);
  const esc = s => G.esc(String(s == null ? "" : s));
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sfx = (n, ...a) => { try { if (window.TLSound) TLSound.play(n, ...a); } catch (e) {} };
  const teams = () => G.teams();
  const name = i => (teams()[i] || {}).name || "Team " + (i + 1);
  const tc = i => TCOL[i % TCOL.length];
  const verb = (i, one, many) => /s$/i.test(name(i)) ? many : one;
  const clock = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  /* ---------- packs ---------- */
  const PACKS = () => window.SayWhatPacks || {};
  function loadCfg() {
    const s = G.store.get("saywhat", null) || {};
    T.cfg = {...DEF, ...s, packs: {...(s.packs || {})}};
    if (!TIMES.some(t => t[0] === T.cfg.time)) T.cfg.time = DEF.time;
    if (!TURNS.some(t => t[0] === T.cfg.turns)) T.cfg.turns = DEF.turns;
  }
  const saveCfg = () => G.store.set("saywhat", T.cfg);
  /* Until someone taps a pack, everything is on except Adult, and Christmas only comes through the Christmas door. */
  const packOn = k => k in T.cfg.packs ? T.cfg.packs[k] : k === "adult" ? false : k === "christmas" ? G.bank() === "christmas" : true;
  const onPacks = () => Object.keys(PACKS()).filter(packOn);
  /* Phrases already played on this computer stay out until a pack runs dry. */
  const usedSet = () => new Set(G.store.get("saywhatUsed", []) || []);
  function markUsed(p) { const u = usedSet(); u.add(p.real); G.store.set("saywhatUsed", [...u]); }
  function buildDeck() {
    const all = onPacks().flatMap(k => PACKS()[k].list.map(([see, real, hint]) => ({see, real, hint, pack: PACKS()[k].title})));
    const u = usedSet(), now = new Set((T.turn ? T.turn.list : []).map(x => x.p.real));
    let fresh = all.filter(p => !u.has(p.real));
    if (!fresh.length) { const back = new Set(all.map(p => p.real)); G.store.set("saywhatUsed", [...u].filter(r => !back.has(r))); fresh = all.filter(p => !now.has(p.real)); }
    T.deck = shuffle(fresh.length ? fresh : all);
  }
  function draw() { if (!T.deck.length) buildDeck(); T.turn.cur = T.deck.pop(); T.turn.hint = false; T.turn.shown = false; markUsed(T.turn.cur); }

  /* ---------- phones ---------- */
  const liveOn = () => !!(window.Live && G.live && G.live.code);
  const players = () => (liveOn() && G.live.players) || {};
  const inTeams = () => liveOn() && !!G.onlineOn && !!G.online && G.online.group === "teams";
  const membersOf = k => inTeams() ? Object.keys(players()).filter(id => G.online.of[id] === k) : [];
  const phoneTeams = () => teams().map((_, i) => i).filter(i => membersOf(i).length);
  const shared = () => phoneTeams().length < 2;
  const nextTeam = i => (i + 1) % teams().length;
  /* The team that marks while team i guesses. */
  function markTeam(i) {
    if (shared()) return nextTeam(i);
    for (let k = nextTeam(i); k !== i; k = nextTeam(k)) if (membersOf(k).length) return k;
    return nextTeam(i);
  }
  const markers = () => shared() ? Object.keys(players()) : membersOf(markTeam(T.ti));
  function push() {
    if (!liveOn()) return;
    if (T.listening !== G.live.code) { T.listening = G.live.code; G.onAnswers(onAnswers); }
    const t = T.turn, on = T.phase === "ready" || T.phase === "play";
    const st = {game: "saywhat", gid: T.gid, phase: on ? T.phase : "wait", askKey: T.gid + "-" + T.seq, chk: on ? markers() : [], shared: shared() ? 1 : 0,
      team: name(T.ti), col: tc(T.ti), mk: name(markTeam(T.ti)), mkCol: tc(markTeam(T.ti))};
    if (T.phase === "play") Object.assign(st, {see: t.cur.see, real: t.cur.real, hint: t.cur.hint, hinted: t.hint ? 1 : 0, got: gotN(), endsAt: t.paused ? 0 : t.endsAt, left: t.paused ? t.left : 0});
    G.hostSetState(st).catch(() => {});
  }
  const pushIdle = () => { if (liveOn()) G.hostSetState({game: null, phase: "lobby"}).catch(() => {}); };
  function onAnswers(all) {
    if (!all || !G.isCurrent() || (T.phase !== "ready" && T.phase !== "play")) return;
    const key = T.gid + "-" + T.seq, uid = markers().find(id => all[id] && all[id][key] != null);
    if (!uid) return;
    const op = String(all[uid][key]);
    if (T.phase === "ready") { if (op === "go") beginTurn(); return; }
    if (T.turn.paused) { T.seq++; push(); return; }
    if (op === "got") mark(true); else if (op === "skip") mark(false); else if (op === "hint") showHint();
  }

  /* ---------- game ---------- */
  const gotN = () => T.turn ? T.turn.list.filter(x => x.got).length : 0;
  const lastTurn = () => T.turnNo + 1 >= teams().length * T.cfg.turns;
  function newGame() {
    if (!G.teamMode() || teams().length < 2 || !onPacks().length) return;
    G.stopOthers(); stopAll();
    T.gid = Date.now().toString(36); T.seq = 0; T.ti = 0; T.turnNo = 0; T.turn = null; T.scores = teams().map(() => 0); T.endArm = 0; T.podDone = false;
    buildDeck(); T.phase = "ready";
    if (liveOn()) G.clearGame().catch(() => {});
    G.rerender(); push();
  }
  function beginTurn() {
    if (T.phase !== "ready") return;
    T.turn = {list: [], cur: null, hint: false, shown: false, last: null, paused: false, left: 0, endsAt: Date.now() + T.cfg.time * 1000};
    T.lastLow = 0; T.phase = "play"; T.seq++; draw(); sfx("light", 4);
    clearInterval(T.tick); T.tick = setInterval(onTick, 100);
    G.rerender(); push();
  }
  const msLeft = () => T.turn.paused ? T.turn.left : Math.max(0, T.turn.endsAt - Date.now());
  function onTick() {
    if (T.phase !== "play" || T.turn.paused) return;
    const ms = msLeft(), s = Math.ceil(ms / 1000), c = $("#swClock"), b = $("#swBar");
    if (c) { c.textContent = clock(ms); c.classList.toggle("low", ms <= 10000); }
    if (b) b.style.transform = `scaleX(${(ms / (T.cfg.time * 1000)).toFixed(4)})`;
    if (s <= 10 && s > 0 && s !== T.lastLow) { T.lastLow = s; sfx("tick", s); }
    if (ms <= 0) endTurn();
  }
  function mark(got) {
    if (T.phase !== "play" || T.turn.paused) return;
    const t = T.turn; t.last = {p: t.cur, got}; t.list.push(t.last);
    sfx(got ? "light" : "dull", Math.min(9, gotN()));
    T.seq++; draw(); G.rerender(); push();
  }
  function showHint() { if (T.phase !== "play" || T.turn.hint || T.turn.paused) return; T.turn.hint = true; T.seq++; sfx("upnext"); G.rerender(); push(); }
  function showAnswer() { if (T.phase !== "play" || T.turn.shown || T.turn.paused || markers().length) return; T.turn.shown = true; G.rerender(); }
  function togglePause() {
    if (T.phase !== "play") return;
    const t = T.turn;
    if (t.paused) { t.endsAt = Date.now() + t.left; t.paused = false; } else { t.left = msLeft(); t.paused = true; }
    G.rerender(); push();
  }
  function endTurn() {
    clearInterval(T.tick); const t = T.turn;
    t.list.push({p: t.cur, got: false}); t.cur = null; T.phase = "over"; T.seq++; sfx("timeup"); G.rerender(); push();
  }
  function nextTurn() {
    if (T.phase !== "over") return;
    T.scores[T.ti] += gotN();
    if (lastTurn()) { T.phase = "win"; T.turn = null; G.rerender(); push(); showPodium(); return; }
    T.turnNo++; T.ti = T.turnNo % teams().length; T.turn = null; T.phase = "ready"; T.seq++; G.rerender(); push();
  }
  function showPodium() {
    if (T.podDone) return; T.podDone = true;
    G.podium({theme: "saywhat", title: "Say What?", heading: "The podium", unit: "phrases", scores: T.scores.slice(), againLabel: "Play again", exitLabel: "Finish Say What?", onAgain: newGame, onExit: quit});
  }
  function stopAll() { clearInterval(T.tick); T.timers.forEach(clearTimeout); T.timers = []; }
  function quit() { stopAll(); T.phase = "setup"; T.turn = null; T.endArm = 0; G.rerender(); pushIdle(); }
  function leave() { stopAll(); if (T.phase !== "setup") pushIdle(); T.phase = "setup"; T.turn = null; T.endArm = 0; T.rules = false; document.body.classList.remove("sw-on"); }

  /* ---------- views ---------- */
  const key = k => `<kbd>${k}</kbd>`;
  const logo = `<span class="sw-logo">Say What?</span>`;
  const seg = (k, opts, cur) => `<div class="sw-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${k}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join("")}</div>`;
  const stage = inner => `<div class="sw-stage"><header class="sw-top">${logo}<button type="button" class="sw-x" id="swExit">${T.endArm ? "End the game?" : "End"}</button></header>${inner}</div>`;
  function rules() {
    return `<div class="sw-rules" role="dialog" aria-modal="true" aria-labelledby="swRh"><div><h2 id="swRh">How to play</h2><ol>
      <li>Your team reads the words on this screen out loud. Said fast, they turn into a famous person or phrase.</li>
      <li>The other team has the answer on a phone, or on a second TV. They tap Got it when you say it.</li>
      <li>Stuck? Ask for a hint and it appears here. Or skip and move on.</li>
      <li>Most phrases wins.</li></ol><button type="button" class="sw-btn" id="swRulesX">Close</button></div></div>`;
  }
  function vSetup() {
    const ok = G.teamMode() && teams().length >= 2, n = teams().length, any = onPacks().length, joined = Object.keys(players()).length;
    return `<section class="game fit sw-shell"><div class="sw-setup"><div class="sw-shead">${logo}<button type="button" class="sw-link" id="swRules">How to play</button></div>
      <div class="sw-card">
        <div class="sw-f"><span>Packs</span><div class="sw-packs">${Object.entries(PACKS()).map(([k, p]) => `<button type="button" data-pack="${k}" aria-pressed="${packOn(k)}">${p.title}</button>`).join("")}</div></div>
        <div class="sw-two"><div class="sw-f"><span>Time</span>${seg("time", TIMES, T.cfg.time)}</div><div class="sw-f"><span>Turns each</span>${seg("turns", TURNS, T.cfg.turns)}</div></div>
        <div class="sw-f"><span>Answer screen</span><div class="sw-ans"><b>${joined ? `${plural(joined, "screen")} joined` : "None joined"}</b><button type="button" class="sw-link" id="swLive">${liveOn() ? "Show the code" : "Connect a phone or second TV"}</button></div></div>
        <div class="sw-foot"><span>${!ok ? (G.teamMode() ? "Add another team to play" : G.onlineOn ? "Switch to Teams in the bar below" : "Press Show teams in the bar below") : !any ? "Pick a pack" : `<b>${plural(n, "team")}</b> · ${esc(name(0))} ${verb(0, "goes", "go")} first`}</span><button type="button" class="sw-btn" id="swStart" ${ok && any ? "" : "disabled"}>Start game</button></div>
      </div></div></section>`;
  }
  const scoresRow = () => `<div class="sw-scores">${teams().map((t, i) => `<span class="${i === T.ti ? "on" : ""}" style="--tc:${tc(i)}">${esc(t.name)} <b>${(T.scores[i] || 0) + (i === T.ti ? gotN() : 0)}</b></span>`).join("")}</div>`;
  function vReady() {
    const m = markTeam(T.ti), ph = markers().length;
    return stage(`<main class="sw-mid"><h1 style="--tc:${tc(T.ti)}"><b>${esc(name(T.ti))}</b> ${verb(T.ti, "guesses", "guess")}</h1>
      <p>${ph ? (shared() ? `Hand the answer screen to ${esc(name(m))}.` : `${esc(name(m))} ${verb(m, "has", "have")} the answers.`) : "Read it out loud, fast."}</p>
      <button type="button" class="sw-btn big" id="swGo">Start turn ${key("Space")}</button></main>${scoresRow()}`);
  }
  function vPlay() {
    const t = T.turn, ph = markers().length > 0, len = t.cur.see.length, size = len > 28 ? "s" : len > 17 ? "m" : "l";
    const btns = t.paused ? `<button type="button" class="sw-btn" id="swPause">Carry on</button>`
      : ph ? `<button type="button" class="sw-btn q" id="swPause">Pause</button>`
      : t.shown ? `<button type="button" class="sw-btn q" id="swSkip">Missed it ${key("←")}</button><button type="button" class="sw-btn" id="swGot">Got it ${key("→")}</button>`
      : `<button type="button" class="sw-btn q" id="swPause">Pause</button><button type="button" class="sw-btn q" id="swHint" ${t.hint ? "disabled" : ""}>Hint ${key("H")}</button><button type="button" class="sw-btn" id="swAns">Show answer ${key("A")}</button>`;
    return stage(`<div class="sw-bar"><i id="swBar" style="transform:scaleX(${(msLeft() / (T.cfg.time * 1000)).toFixed(4)})"></i></div>
      <main class="sw-mid"><div class="sw-bubble" style="--tc:${tc(T.ti)}"><small>${esc(t.cur.pack)}</small><div class="sw-see ${size}">${t.paused ? "Paused" : esc(t.cur.see)}</div>
        <div class="sw-under" aria-live="polite">${t.paused ? "" : t.shown ? `<b>${esc(t.cur.real)}</b>` : t.hint ? `<span>${esc(t.cur.hint)}</span>` : ""}</div></div></main>
      <footer class="sw-pfoot"><div class="sw-who"><b style="color:${tc(T.ti)}">${esc(name(T.ti))}</b><span class="sw-n">${gotN()}</span></div>
        <div class="sw-last ${t.last && t.last.got ? "got" : ""}">${t.last && !t.shown ? `<small>${t.last.got ? "Got it" : "Skipped"}</small>${esc(t.last.p.real)}` : ""}</div>
        <span class="sw-clock ${msLeft() <= 10000 ? "low" : ""}" id="swClock">${clock(msLeft())}</span><div class="sw-acts">${btns}</div></footer>`);
  }
  function vOver() {
    const t = T.turn;
    return stage(`<main class="sw-mid over"><h1 style="--tc:${tc(T.ti)}"><b>${esc(name(T.ti))}</b> got ${gotN()}</h1>
      <div class="sw-list ${t.list.length > 12 ? "tight" : ""}">${t.list.map((x, i) => `<button type="button" data-flip="${i}" aria-pressed="${x.got}" aria-label="${esc(x.p.real)}, ${x.got ? "got it" : "missed"}. Change"><i></i><span>${esc(x.p.see)}</span><b>${esc(x.p.real)}</b></button>`).join("")}</div>
      <button type="button" class="sw-btn big" id="swNext">${lastTurn() ? "See the podium" : "Next team"} ${key("Space")}</button></main>${scoresRow()}`);
  }
  const vWin = () => stage(`<main class="sw-mid"><h1>That's the game</h1><div class="sw-row"><button type="button" class="sw-btn q" id="swDone">Finish</button><button type="button" class="sw-btn" id="swStart">Play again</button></div></main>${scoresRow()}`);

  function render(root) {
    if (!T.cfg) loadCfg();
    document.body.classList.toggle("sw-on", T.phase !== "setup");
    root.innerHTML = ({setup: vSetup, ready: vReady, play: vPlay, over: vOver, win: vWin})[T.phase]() + (T.rules ? rules() : "");
    const on = (id, f) => { const el = root.querySelector("#" + id); if (el) el.onclick = f; };
    on("swStart", newGame); on("swGo", beginTurn); on("swNext", nextTurn); on("swDone", quit); on("swLive", () => G.openLive());
    on("swGot", () => mark(true)); on("swSkip", () => mark(false)); on("swHint", showHint); on("swAns", showAnswer); on("swPause", togglePause);
    on("swRules", () => { T.rules = true; G.rerender(); }); on("swRulesX", () => { T.rules = false; G.rerender(); });
    on("swExit", () => {
      if (T.endArm || T.phase === "win") return quit();
      T.endArm = 1; G.rerender(); T.timers.push(setTimeout(() => { if (T.endArm) { T.endArm = 0; if (G.isCurrent()) G.rerender(); } }, 3000));
    });
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { T.cfg[b.dataset.set] = +b.dataset.v; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-pack]").forEach(b => b.onclick = () => { T.cfg.packs[b.dataset.pack] = !packOn(b.dataset.pack); saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-flip]").forEach(b => b.onclick = () => { const x = T.turn.list[+b.dataset.flip]; x.got = !x.got; G.rerender(); });
    G.setKey(onKey);
  }
  function onKey(e) {
    const k = e.key.toLowerCase(), go = f => { e.preventDefault(); f(); };
    if (T.rules) { if (k === "escape" || k === " " || k === "enter") go(() => { T.rules = false; G.rerender(); }); return; }
    if (k === " " || k === "enter") {
      if (T.phase === "ready") return go(beginTurn);
      if (T.phase === "over") return go(nextTurn);
      if (T.phase === "play") e.preventDefault();
      return;
    }
    if (T.phase !== "play") return;
    if (k === "arrowright") go(() => mark(true)); else if (k === "arrowleft") go(() => mark(false));
    else if (k === "h") go(showHint); else if (k === "a") go(showAnswer); else if (k === "p") go(togglePause);
  }

  window.SayWhat = {
    init(api) { G = api; }, render, leave,
    onPlayers() { if (!G || !G.isCurrent()) return; if (T.phase === "setup" || T.phase === "ready") G.rerender(); if (T.phase !== "setup") push(); },
    _T: T,
  };
})();
