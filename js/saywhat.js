/* Pip · Say What? (projector). The TV shows made-up words that sound like a famous person or phrase when read aloud.
   One team guesses from the TV; another team holds the answer on a phone, laptop or second TV and marks.
   Flow: title → setup → for each team: ready → play (one minute) → time → over → … → podium.
   Registered in GAMES (index.html) as `saywhat`; index.html hands this file what it needs through SayWhat.init(api).
   Phrases: js/saywhat-phrases.js. The mouth: js/saywhat-mouth.js. Phones: js/saywhat-phone.js.

   The whole game happens inside one mouth. A single full-screen stage (#swStage, outside #app) lives from the moment the
   box is clicked until the game is left, so the mouth can ease from pose to pose; only the words over it are swapped.
   Everything is drawn on a 1280 × 720 canvas, centred and scaled to the screen.

   Rules: a point a phrase. Three hints a turn. A phrase can be passed once its hint is showing, or once the hints have run out.
   The clock stops for the moment an answer is on show.
   Who marks: every phone on the next team round that has one. With fewer than two teams on phones, every joined phone
   is the answer screen and gets handed round. With no phones at all, the TV has a Show answer button instead.
   Marks go to answers/<uid>/<askKey> ("got", "skip", "hint", "go"). askKey moves on after each one, so the first
   phone to tap wins and a second tap on the same phrase does nothing.
   Keys: Space start / next · → got it · ← pass · H hint · A show answer · P pause. */
(function () {
  "use strict";
  let G = null;
  const {POSES, draw: drawMouth} = window.SayWhatMouth;
  const TIME = 60, HINTS = 3, SHOW = 1150, TURNS = [1, 2, 3], DEF = {turns: 2, packs: {}};
  const T = {phase: "title", cfg: null, gid: "", ti: 0, turnNo: 0, scores: [], deck: [], turn: null, seq: 0, listening: "", tick: null, timers: [], endArm: 0, rules: false, lastLow: 0};
  const $ = s => document.querySelector(s);
  const esc = s => G.esc(String(s == null ? "" : s));
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const teams = () => G.teams();
  const name = i => (teams()[i] || {}).name || "Team " + (i + 1);
  const verb = (i, one, many) => /s$/i.test(name(i)) ? many : one;
  const clock = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const later = (ms, f) => T.timers.push(setTimeout(f, ms));
  const playing = () => T.phase === "play" && !T.turn.paused && !T.turn.reveal;

  /* ---------- sound ---------- */
  function tone(a, f, at, len, vol = .18, type = "sine", f2 = f) {
    const o = a.ctx.createOscillator(), g = a.ctx.createGain(), t = a.ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(a.master); o.start(t); o.stop(t + len + .02);
  }
  const SOUNDS = {
    pop: (a, n) => tone(a, 260 + n * 50, 0, .13, .3, "sine", 620 + n * 60),
    gold: (a, n) => [0, 4, 7].forEach((s, i) => tone(a, 523 * Math.pow(2, (s + Math.min(n, 8)) / 12), i * .06, .32, .13, "triangle")),
    pass: a => tone(a, 240, 0, .2, .16, "sine", 150),
    hint: a => tone(a, 200, 0, .34, .24, "sine", 430),
    tick: a => tone(a, 880, 0, .05, .08, "square"),
    snap: a => { tone(a, 150, 0, .16, .5, "triangle", 50); tone(a, 1800, 0, .03, .12, "square"); },
  };
  function sfx(k, n = 0) {
    if (window.GridSettings && GridSettings.get("fx") === false) return;
    try { const a = window.Sound && Sound.audio ? Sound.audio() : null; if (a) SOUNDS[k](a, n); } catch (e) {}
  }

  /* ---------- packs ---------- */
  const PACKS = () => window.SayWhatPacks || {};
  function loadCfg() {
    const s = G.store.get("saywhat", null) || {};
    T.cfg = {turns: TURNS.includes(s.turns) ? s.turns : DEF.turns, packs: {...(s.packs || {})}};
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
  function draw() { if (!T.deck.length) buildDeck(); T.turn.cur = T.deck.pop(); T.turn.hint = false; T.turn.shown = false; T.turn.fresh = true; markUsed(T.turn.cur); }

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
    if (!liveOn() || T.phase === "title") return;
    if (T.listening !== G.live.code) { T.listening = G.live.code; G.onAnswers(onAnswers); }
    const t = T.turn, on = T.phase === "ready" || T.phase === "play";
    const st = {game: "saywhat", gid: T.gid, phase: {ready: "ready", play: "play", time: "time", win: "done"}[T.phase] || "wait", askKey: T.gid + "-" + T.seq, chk: on ? markers() : [], shared: shared() ? 1 : 0};
    if (on || T.phase === "time") Object.assign(st, {team: name(T.ti), col: G.tcol(T.ti), mk: name(markTeam(T.ti))});
    if (T.phase === "play") {
      const p = t.reveal ? t.reveal.p : t.cur, frozen = t.paused || t.reveal;
      Object.assign(st, {see: p.see, real: p.real, hint: p.hint, hinted: t.hint ? 1 : 0, hints: HINTS - t.used, pass: canPass() ? 1 : 0, rev: t.reveal ? (t.reveal.got ? 2 : 1) : 0, got: gotN(), endsAt: frozen ? 0 : t.endsAt, left: frozen ? t.left : 0});
    }
    if (T.phase === "win") st.rank = T.scores.map(s => ({s, p: 1 + T.scores.filter(x => x > s).length}));
    G.hostSetState(st).catch(() => {});
  }
  const pushIdle = () => { if (liveOn()) G.hostSetState({game: null, phase: "lobby"}).catch(() => {}); };
  function onAnswers(all) {
    if (!all || !G.isCurrent() || (T.phase !== "ready" && T.phase !== "play")) return;
    const key = T.gid + "-" + T.seq, uid = markers().find(id => all[id] && all[id][key] != null);
    if (!uid) return;
    const op = String(all[uid][key]);
    if (T.phase === "ready") { if (op === "go") beginTurn(); return; }
    const was = T.seq;
    if (op === "got") mark(true); else if (op === "skip") mark(false); else if (op === "hint") showHint();
    if (T.seq === was) { T.seq++; push(); }   // the tap changed nothing (paused, or no hints left): move on so that phone can tap again
  }

  /* ---------- game ---------- */
  const gotN = () => T.turn ? T.turn.list.filter(x => x.got).length : 0;
  const lastTurn = () => T.turnNo + 1 >= teams().length * T.cfg.turns;
  const canPass = () => !!T.turn && (T.turn.hint || T.turn.shown || T.turn.used >= HINTS);
  const canStart = () => G.teamMode() && teams().length >= 2 && !!onPacks().length;
  function newGame() {
    if (!canStart()) return;
    G.stopOthers(); stopAll();
    T.gid = Date.now().toString(36); T.seq = 0; T.ti = 0; T.turnNo = 0; T.turn = null; T.scores = teams().map(() => 0); T.endArm = 0; T.podDone = false; T.rules = false;
    buildDeck(); T.phase = "ready";
    if (liveOn()) G.clearGame().catch(() => {});
    show(); push();
  }
  function beginTurn() {
    if (T.phase !== "ready") return;
    T.turn = {list: [], cur: null, hint: false, used: 0, shown: false, reveal: null, paused: false, left: 0, endsAt: Date.now() + TIME * 1000};
    T.lastLow = 0; T.phase = "play"; T.seq++; draw(); sfx("pop", 3);
    clearInterval(T.tick); T.tick = setInterval(onTick, 100);
    show(); push();
  }
  const msLeft = () => T.turn.paused || T.turn.reveal ? T.turn.left : Math.max(0, T.turn.endsAt - Date.now());
  const isLow = () => msLeft() <= 10000;
  function onTick() {
    if (!playing()) return;
    const ms = msLeft(), s = Math.ceil(ms / 1000), c = $("#swClock");
    if (c && c.textContent !== clock(ms)) { c.textContent = clock(ms); c.classList.toggle("low", isLow()); }
    if (s <= 10 && s > 0 && s !== T.lastLow) { if (!T.lastLow) ease(pose(), 900); T.lastLow = s; sfx("tick"); }
    if (ms <= 0) endTurn();
  }
  /* Got it or Pass: the real answer shows for a moment with the clock stopped, then the next phrase. */
  function mark(got) {
    if (!playing() || (!got && !canPass())) return;
    const t = T.turn; t.left = msLeft(); t.reveal = {p: t.cur, got}; t.list.push({p: t.cur, got}); T.seq++;
    sfx(got ? "gold" : "pass", gotN());
    show(); push();
    later(SHOW, () => {
      if (T.phase !== "play" || T.turn !== t || !t.reveal) return;
      t.reveal = null; t.endsAt = Date.now() + t.left; T.seq++; draw(); show(); push();
    });
  }
  function showHint() { const t = T.turn; if (!playing() || t.hint || t.shown || t.used >= HINTS) return; t.hint = true; t.used++; T.seq++; sfx("hint"); show(); push(); }
  function showAnswer() { if (!playing() || T.turn.shown || markers().length) return; T.turn.shown = true; show(); }
  function togglePause() {
    const t = T.turn; if (T.phase !== "play" || t.reveal) return;
    if (t.paused) { t.endsAt = Date.now() + t.left; t.paused = false; } else { t.left = msLeft(); t.paused = true; }
    T.endArm = 0; show(); push();
  }
  function endTurn() {
    clearInterval(T.tick); const t = T.turn;
    t.list.push({p: t.cur, got: false}); t.cur = null; T.phase = "time"; T.seq++; sfx("snap"); show(); push();
    later(1700, () => { if (T.phase === "time") { T.phase = "over"; show(); push(); } });
  }
  function nextTurn() {
    if (T.phase !== "over") return;
    T.scores[T.ti] += gotN(); T.endArm = 0;
    if (lastTurn()) { T.phase = "win"; T.turn = null; show(); push(); showPodium(); return; }
    T.turnNo++; T.ti = T.turnNo % teams().length; T.turn = null; T.phase = "ready"; T.seq++; show(); push();
  }
  function showPodium() {
    if (T.podDone) return; T.podDone = true;
    G.podium({theme: "saywhat", title: "Say What?", heading: "The podium", unit: "phrases", scores: T.scores.slice(), againLabel: "Play again", exitLabel: "Finish Say What?", onAgain: newGame, onExit: quit});
  }
  function stopAll() { clearInterval(T.tick); T.timers.forEach(clearTimeout); T.timers = []; }
  function quit() { stopAll(); T.phase = "setup"; T.turn = null; T.endArm = 0; show(); push(); }
  function leave() { stopAll(); if (T.phase !== "title") pushIdle(); T.phase = "title"; T.turn = null; T.endArm = 0; T.rules = false; closeStage(); }
  function end() {
    if (T.endArm || T.phase === "win") return quit();
    T.endArm = 1; show(); later(3000, () => { if (T.endArm) { T.endArm = 0; show(); } });
  }

  /* ---------- the stage ---------- */
  const S = {el: null, world: null, inner: null, svg: null, words: null, ro: null, W: 1280, H: 720, k: 1, cur: null, poseName: "", raf: 0, view: "", swap: 0, idle: 0};
  function openStage() {
    if (S.el) return;
    const el = document.createElement("div"); el.className = "sw-stage"; el.id = "swStage";
    el.innerHTML = `<div class="sw-world"><div class="sw-inner"><svg class="sw-mouth" aria-hidden="true"></svg><div class="sw-words"></div></div></div>`;
    document.body.appendChild(el); document.body.classList.add("sw-on");
    Object.assign(S, {el, world: el.firstChild, inner: el.querySelector(".sw-inner"), svg: el.querySelector("svg"), words: el.querySelector(".sw-words"), cur: {...POSES.title}, poseName: "title", view: ""});
    el.addEventListener("click", onClick);
    el.addEventListener("pointermove", () => { el.classList.add("moving"); clearTimeout(S.idle); S.idle = setTimeout(() => el.classList.remove("moving"), 2500); });
    S.ro = new ResizeObserver(fitStage); S.ro.observe(el); const bar = $("#scoreboard"); if (bar) S.ro.observe(bar);
    fitStage();
  }
  function closeStage() {
    document.body.classList.remove("sw-on"); if (!S.el) return;
    cancelAnimationFrame(S.raf); clearTimeout(S.swap); clearTimeout(S.idle); S.ro.disconnect(); S.el.remove(); S.el = null;
  }
  /* Setup leaves Pip's team bar showing underneath, so teams can be named and added. Everything else fills the screen. */
  function fitStage() {
    if (!S.el) return;
    const bar = $("#scoreboard"); S.el.style.bottom = (T.phase === "setup" && !T.rules && bar ? bar.offsetHeight : 0) + "px";
    const w = S.el.clientWidth, h = S.el.clientHeight; if (!w || !h) return;
    S.k = Math.min(w / 1280, h / 720); S.W = w / S.k; S.H = h / S.k;
    const x = (S.W - 1280) / 2, y = (S.H - 720) / 2;
    S.world.style.cssText = `width:${S.W}px;height:${S.H}px;transform:scale(${S.k});--x:${-x}px;--y:${-y}px`;
    S.words.style.left = x + "px"; S.words.style.top = y + "px";
    S.svg.setAttribute("viewBox", `${-x} ${-y} ${S.W} ${S.H}`);
  }
  const gold = () => T.phase === "play" || T.phase === "over" ? gotN() : 0;
  const paint = () => { if (S.svg) S.svg.innerHTML = drawMouth(S.cur, gold(), "swLive"); };
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, springy = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  function ease(to, ms = 620, curve = inOut) {
    const goal = typeof to === "string" ? POSES[to] : to; S.poseName = typeof to === "string" ? to : "";
    cancelAnimationFrame(S.raf);
    if (G.calm()) { S.cur = {...goal}; return paint(); }
    const from = {...S.cur}, t0 = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, now - t0) / ms), e = curve(t);
      for (const k in goal) S.cur[k] = from[k] + (goal[k] - from[k]) * e;
      paint(); if (t < 1 && S.el) S.raf = requestAnimationFrame(step);
    };
    S.raf = requestAnimationFrame(step);
  }
  function pose() {
    if (T.rules) return "rules";
    if (T.phase !== "play") return T.phase === "win" ? "ready" : T.phase;
    const t = T.turn;
    return t.paused ? "time" : t.reveal ? "play" : isLow() ? (t.hint && !t.shown ? "lowhint" : "low") : t.hint && !t.shown ? "hint" : "play";
  }

  /* ---------- the opening: the box grows off the shelf to fill the TV, then the mouth says the name ---------- */
  function openFrom(art) {
    const r = art.getBoundingClientRect(); T.phase = "title"; openStage(); S.view = "title"; put(); paint();
    if (!G.calm()) {
      const k = Math.min(r.width / 1200, r.height / 640) / S.k, x = (r.left + r.width / 2) / S.k - (S.W / 2) * k, y = (r.top + r.height / 2) / S.k - (S.H / 2 - 10) * k;
      const o = {duration: 820, easing: "cubic-bezier(.7,0,.2,1)"};
      S.inner.animate([{transform: `translate(${x}px,${y}px) scale(${k})`}, {transform: "none"}], o);
      S.el.animate([{clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 16px)`}, {clipPath: "inset(0px 0px 0px 0px round 0px)"}], o);
    }
    const p = S.words.querySelector("p"); if (p) p.style.opacity = 0;
    later(560, () => sayName(260)); later(860, () => { location.hash = "#saywhat"; });
  }
  function sayName(wait) {
    const q = s => S.words && S.words.querySelector(s), on = (s, v) => { const el = q(s); if (el) el.style.opacity = v; };
    if (G.calm()) { ["p", ".say", ".what"].forEach(s => on(s, 1)); later(1800, toSetup); return; }
    [".say", ".what", "p"].forEach(s => on(s, 0)); ease("shut", 220);
    later(wait + 260, () => { sfx("pop", 0); ease({...POSES.title, it: 120, ib: 150, th: 36, tg: 58}, 240, springy); on(".say", 1); });
    later(wait + 620, () => ease({...POSES.title, it: 60, ib: 70, th: 20, tg: 20}, 170));
    later(wait + 800, () => { sfx("pop", 4); ease("title", 340, springy); on(".what", 1); on("p", 1); });
    later(wait + 2900, toSetup);
  }
  function toSetup() { if (T.phase !== "title" || !G.isCurrent()) return; stopAll(); T.phase = "setup"; show(); push(); }
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href="#saywhat"]'), art = a && a.querySelector(".sw-boxart");
    if (!art || !G || S.el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); openFrom(art);
  });

  /* ---------- views (on the 1280 × 720 canvas) ---------- */
  const btn = (act, label, cls = "", more = "") => `<button type="button" class="${cls || "sw-b"}" data-act="${act}" ${more}>${label}</button>`;
  const dot = i => `<i class="sw-dot" style="--t:${G.tcol(i)}"></i>`;
  const tooth = on => `<svg width="34" height="38" viewBox="0 0 34 38" aria-hidden="true"><path d="M3 5Q3 1 8 1H26Q31 1 31 5V24Q31 37 17 37Q3 37 3 24Z" fill="${on ? "#FFC02E" : "#F6DDD8"}"/>${on ? '<path d="M10 6V20" stroke="#FFE39A" stroke-width="4" stroke-linecap="round"/>' : ""}</svg>`;
  const endBtn = () => btn("end", T.endArm ? "End the game?" : "End game", "sw-quiet end");
  /* .sw-t is a box of words that must fit: fitText() shrinks the type until it does. */
  const words = (cls, size, text, style = "") => `<div class="sw-t ${cls}" style="font-size:${size}px;${style}"><span>${text}</span></div>`;
  const size = s => s.length <= 12 ? 168 : s.length <= 17 ? 138 : s.length <= 24 ? 116 : s.length <= 32 ? 98 : 84;
  const V = {
    title: () => `<h1 class="sw-d sw-title"><span class="say">Say</span> <span class="what">What?</span></h1><p class="sw-tag">Say it out loud. Said fast, it makes sense.</p>`,
    setup() {
      const n = teams().length, joined = Object.keys(players()).length, ok = G.teamMode() && n >= 2, any = onPacks().length;
      const need = !ok ? (G.teamMode() ? "Add another team below" : G.onlineOn ? "Switch to Teams below" : "Press Show teams below") : !any ? "Pick some phrases" : "";
      return `${btn("back", "Back", "sw-quiet back")}<div class="sw-d sw-name">Say What?</div>
        <div class="sw-side"><p>${ok ? `${plural(n, "team")} · ${esc(name(0))} ${verb(0, "goes", "go")} first` : "Say it out loud, fast"}</p>${btn("rules", "How to play", "sw-link")}</div>
        <div class="sw-card sw-set"><span class="sw-f">Phrases</span><div class="sw-chips">${Object.entries(PACKS()).map(([k, p]) => btn("pack", p.title, " ", `data-v="${k}" aria-pressed="${packOn(k)}"`)).join("")}</div>
          <span class="sw-f">Turns each</span><div class="sw-chips num">${TURNS.map(v => btn("turns", v, " ", `data-v="${v}" aria-pressed="${v === T.cfg.turns}"`)).join("")}</div>
          <span class="sw-f">Answer screen</span><div class="sw-ans"><b>${joined ? `${plural(joined, "phone")} joined` : "No phones yet"}</b>${btn("live", liveOn() ? "Show the code" : "Connect a phone", "sw-link")}</div>
          <div class="sw-foot"><span class="${need ? "need" : ""}">${need || `About ${Math.max(5, Math.round(n * T.cfg.turns * 1.75 / 5) * 5)} minutes`}</span>${btn("start", "Start game", "", need ? "disabled" : "")}</div></div>`;
    },
    rules() {
      const box = (art, h, p) => `<div class="sw-card sw-rule"><div class="art">${art}</div><h2 class="sw-d">${h}</h2><p>${p}</p></div>`;
      const mouth = window.SayWhatMouth.svg({cx: 186, cy: 130, w: 900, ht: 400, hb: 400, iw: 330, it: 92, ib: 98, r: .7, s: 0, bow: 8, th: 20, tg: 24}, 0, "0 0 373 262");
      return `<b class="sw-d sw-rname">Say What?</b><div class="sw-rules">
        ${box(`${mouth}<b class="sw-d one">Canned elf</b>`, "Read it out loud", "Fast, and as many times as you like. Everyone on the team can shout.")}
        ${box(`<div class="two"><b class="sw-d">Gandalf</b><span>Got it</span></div>`, "They hold the answer", "Another team has it on a phone and taps Got it. One point each.")}
        ${box(`<div class="three"></div><b class="tip">You shall not pass</b>`, "Three hints a turn", "They come out on the tongue. Take the hint before you can pass.")}</div>${btn("rulesx", "Got that", "sw-b got")}`;
    },
    ready() {
      const m = markTeam(T.ti), ph = markers().length;
      return `${endBtn()}${words("sw-d sw-team", 168, esc(name(T.ti)))}
        <p class="sw-who">${!ph ? "Read it out loud, fast" : shared() ? `Hand the phone to ${dot(m)}${esc(name(m))}` : `${dot(m)}${esc(name(m))} ${verb(m, "has", "have")} the answers`}</p><div class="sw-go">${btn("go", "Start turn")}</div>`;
    },
    corners(foot) {
      const t = T.turn;
      return `<div class="sw-score"><b class="${name(T.ti).length > 13 ? "long" : ""}">${dot(T.ti)}${esc(name(T.ti))}</b><span class="sw-d" id="swScore">${gotN()}</span></div><div class="sw-d sw-clock ${isLow() ? "low" : ""}" id="swClock">${clock(msLeft())}</div>
        <div class="sw-pack">${esc((t.reveal ? t.reveal.p : t.cur).pack)}</div><div class="sw-right">${foot}</div>
        <div class="sw-ctl ${t.paused ? "on" : ""}">${t.paused ? btn("pause", "Carry on", "sw-b w") : btn("pause", "Pause", " ")}${btn("end", T.endArm ? "End the game?" : "End game", t.paused ? "sw-b w" : " ")}</div>`;
    },
    play() {
      const t = T.turn, left = HINTS - t.used, phones = markers().length > 0;
      const count = `<span class="sw-hints" aria-label="${plural(left, "hint")} left">Hints ${[0, 1, 2].map(k => `<i class="${k < left ? "on" : ""}"></i>`).join("")}</span>`;
      if (t.paused) return V.corners(count) + `<h1 class="sw-d sw-big">Paused</h1>`;
      if (t.reveal) return V.corners(phones ? count : "") + answer(t.reveal.p, t.reveal.got ? "gold pop" : "pop");
      if (t.shown) return V.corners(btn("skip", "Missed it", "sw-b w") + btn("got", "Got it", "sw-b g")) + answer(t.cur, "");
      const pop = t.fresh ? "pop" : ""; t.fresh = false;
      return V.corners(phones ? count : (t.hint || !left ? btn("skip", "Pass", "sw-b w") : btn("hint", `Hint, ${left} left`, "sw-b w")) + btn("answer", "Show answer", "sw-b g"))
        + words(`sw-d sw-see ${pop} ${t.hint ? "up" : ""}`, size(t.cur.see) * (t.hint && t.cur.see.length > 17 ? .86 : 1), esc(t.cur.see))
        + (t.hint ? words("sw-tongue pop", 37, esc(t.cur.hint)) : "");
    },
    time: () => `<h1 class="sw-d sw-big">Time!</h1>`,
    over() {
      const L = T.turn.list, two = L.length > 7;
      return `${endBtn()}<div class="sw-res">${words("sw-d", 66, `${esc(name(T.ti))} got ${gotN()}`)}<div class="tot">${teams().map((t, i) => `<span>${dot(i)}<em>${esc(t.name)}</em> <b>${(T.scores[i] || 0) + (i === T.ti ? gotN() : 0)}</b></span>`).join("")}</div></div>
        <div class="sw-card sw-list ${two ? "two" : ""}">${L.map((x, i) => btn("flip", `${tooth(x.got)}<b class="sw-d">${esc(x.p.real)}</b><span>${esc(x.p.see)}</span>`, x.got ? "got" : "no", `data-v="${i}" aria-pressed="${x.got}" aria-label="${esc(x.p.real)}, ${x.got ? "got it" : "missed"}. Change"`)).join("")}</div>${btn("next", lastTurn() ? "See the podium" : "Next team", "sw-b nx")}`;
    },
    win: () => `${words("sw-d sw-team", 130, "That's the game")}<div class="sw-go">${btn("quit", "Finish", "sw-b k")}${btn("start", "Play again")}</div>`,
  };
  const answer = (p, cls) => `<div class="sw-real ${cls}"><small>${esc(p.see)}</small>${words("sw-d", size(p.real) * .94, esc(p.real))}</div>`;
  function fitText() {
    S.words.querySelectorAll(".sw-t").forEach(el => {
      const t = el.firstElementChild; let n = parseFloat(el.style.fontSize);
      while (n > 18 && (t.offsetWidth > el.clientWidth || t.scrollWidth > el.clientWidth || t.offsetHeight > el.clientHeight)) { n -= Math.max(1, n * .04); el.style.fontSize = n + "px"; }
    });
  }
  const viewName = () => T.rules ? "rules" : T.phase;
  function put() {
    const v = viewName(), list = S.words.querySelector(".sw-list"), top = list ? list.scrollTop : 0, f = S.words.contains(document.activeElement) ? document.activeElement.dataset : null;
    S.words.className = "sw-words v-" + v; S.words.innerHTML = V[v](); fitText();
    if (top) { const l = S.words.querySelector(".sw-list"); if (l) l.scrollTop = top; }
    if (f && f.act) { const b = S.words.querySelector(`[data-act="${f.act}"]${f.v ? `[data-v="${f.v}"]` : ""}`); if (b) b.focus({preventScroll: true}); }
  }
  /* Bring the stage up to date. A new view fades its words in as the mouth moves; the same view just swaps them. */
  function show() {
    if (!S.el) return;
    const v = viewName(), p = pose(), fresh = v !== S.view;
    fitStage(); clearTimeout(S.swap);
    if (fresh && !G.calm()) { S.view = v; S.words.classList.add("out"); S.swap = setTimeout(() => { if (S.el) put(); }, v === "time" ? 60 : 230); }
    else { S.view = v; if (!S.words.classList.contains("out") || G.calm()) put(); else S.swap = setTimeout(() => { if (S.el) put(); }, 60); }
    if (p !== S.poseName) ease(p, v === "time" ? 240 : fresh ? 620 : 420, v === "play" ? springy : inOut); else paint();
    if (T.phase === "play" && T.turn.reveal && T.turn.reveal.got && !G.calm()) { S.cur = {...S.cur, th: 88}; ease("play", 420, springy); }   // the teeth jump as one turns gold
  }
  function render(root) {
    if (!T.cfg) loadCfg();
    if (!root.querySelector(".sw-shell")) root.innerHTML = `<section class="game fit sw-shell"></section>`;
    if (["ready", "play", "time", "over"].includes(T.phase) && (!G.teamMode() || teams().length !== T.scores.length)) { stopAll(); T.phase = "setup"; T.turn = null; }
    G.setKey(onKey);
    if (!S.el) { openStage(); if (T.phase === "title") { S.view = "title"; put(); sayName(0); } }
    if (T.phase !== "title") show();
  }
  function onClick(e) {
    if (T.phase === "title") { if (G.isCurrent()) toSetup(); return; }
    const b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
    const v = b.dataset.v;
    ({
      back: () => { location.hash = G.shelf(); }, rules: () => { T.rules = true; show(); }, rulesx: closeRules, live: () => G.openLive(), start: newGame, go: beginTurn, next: nextTurn, end, quit,
      pack: () => { T.cfg.packs[v] = !packOn(v); saveCfg(); show(); }, turns: () => { T.cfg.turns = +v; saveCfg(); show(); },
      got: () => mark(true), skip: () => mark(false), hint: showHint, answer: showAnswer, pause: togglePause,
      flip: () => { const x = T.turn.list[+v]; x.got = !x.got; show(); },
    })[b.dataset.act]();
  }
  function closeRules() { T.rules = false; show(); }
  function onKey(e) {
    const k = e.key.toLowerCase(), go = f => { e.preventDefault(); f(); }, enter = k === " " || k === "enter";
    if (T.phase === "title") { if (enter || k === "escape") go(toSetup); return; }
    if (T.rules) { if (enter || k === "escape") go(closeRules); return; }
    if (enter) {
      if (k === "enter" && e.target.closest && e.target.closest("button,a,[role=button]")) return;   // Enter presses whatever has the focus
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
    onPlayers() { if (!G || !G.isCurrent() || T.phase === "title") return; if (T.phase === "setup" || T.phase === "ready") show(); push(); },
    _T: T,
  };
})();
