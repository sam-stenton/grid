/* Pip · Hot Seat (projector only)
   One player sits with their back to the screen; their team describes the word on screen without saying it.
   Flow: setup → for each team: ready → play (timer) → turn over → … → round over → play another round or finish.
   Registered in GAMES (index.html) as `hotseat`; index.html hands this file what it needs through HotSeat.init(api).
   Words: js/hotseat-words.js. Words that have come up stay out for the rest of the session; leaving Hot Seat resets it.
   Pictures: optional. A word shows a picture when one exists for it: built-in pictures listed in HotSeatPictures
   (img/hotseat/<slug>.png), or pictures the teacher adds on this computer (kept in this browser's IndexedDB).
   Keys: Space start / next · → Enter PageDown got it · ← PageUp pass · W rule break (yellow, then red card) · P pause.
   Look: "Spotlight" (css/hotseat.css). Title and setup sit in the page; a game fills the screen (body.hs-on).
   Start on the title card plays the opening (curtains, spotlight, the chair drops in); How to play is a rule book whose
   pages turn; Finish Hot Seat opens the Spotlight podium (index.html, POD_THEMES.hotseat). */
(function () {
  "use strict";
  let G = null;
  const DEF = {banks: {christmas: true, general: false}, diff: "mixed", family: false, pics: true, time: 60, passes: 3, penalty: "p5", points: 1};
  const TIMES = [[30, "30 s"], [45, "45 s"], [60, "1 min"], [90, "90 s"]];
  const PASSES = [[0, "None"], [1, "1"], [2, "2"], [3, "3"], [5, "5"], [-1, "Unlimited"]];
  const PENALTY = [["word", "Lose the word"], ["wordpoint", "Lose the word and a point"], ["p3", "3 s penalty"], ["p5", "5 s penalty"]];
  const POINTS = [1, 2, 3, 5];
  const DIFF = [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["mixed", "Mixed"]];
  const TIER = {easy: [1], medium: [2], hard: [3], mixed: [1, 2, 3]};
  const H = {
    phase: "title", cfg: null, used: new Set(), deck: [], round: 1, ti: 0, scores: [], turn: null, word: null,
    endsAt: 0, pausedLeft: 0, paused: false, ticker: null, overlay: null, overlayT: null, lastTick: -1, rules: false, msg: "", endArm: 0, penEnds: 0, penSecs: 0,
    intro: null, introT: 0, page: 0, bookFresh: false, bookTouched: false,
  };

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => G.esc(s);
  const sting = n => { if (window.Sound) Sound.sting(n); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slug = w => String(w).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const teams = () => G.teams();
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  function loadCfg() { const s = G.store.get("hotseat", null) || {}; H.cfg = {...DEF, ...s, banks: {...DEF.banks, ...(s.banks || {})}}; if (!PENALTY.some(p => p[0] === H.cfg.penalty)) H.cfg.penalty = DEF.penalty; }
  const saveCfg = () => G.store.set("hotseat", H.cfg);
  const bankKey = () => { const k = G.bank ? G.bank() : "christmas"; return (window.HotSeatWords || {})[k] ? k : "christmas"; };
  const bank = () => (window.HotSeatWords || {})[bankKey()] || {title: "", words: []};
  const hasPic = w => PIC.built.has(slug(w)) || PIC.mine.has(slug(w));
  const bankHasPics = () => bank().words.some(x => hasPic(x.w));
  const allWords = () => bankHasPics() ? bank().words.filter(x => hasPic(x.w)) : bank().words;   // never show a word without its picture
  const pool = () => allWords().filter(x => !H.used.has(x.w));
  const left = () => H.phase === "setup" ? pool().length : H.deck.length + (H.word ? 1 : 0);
  const passesLeft = () => H.cfg.passes < 0 ? Infinity : Math.max(0, H.cfg.passes - H.turn.passes);
  const turnPts = t => t.got.length * t.points - t.minus;
  const msLeft = () => H.paused ? H.pausedLeft : Math.max(0, H.endsAt - Date.now());
  const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  /* ---------- pictures ---------- */
  const PIC = {built: new Set((window.HotSeatPictures || []).map(slug)), mine: new Map(), urls: new Map(), loaded: false, busy: ""};
  function db() {
    return new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error("no idb"));
      const r = indexedDB.open("pip-hotseat", 1); r.onupgradeneeded = () => r.result.createObjectStore("pics"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  async function loadMine() {
    try {
      const d = await db(), tx = d.transaction("pics"), st = tx.objectStore("pics");
      await new Promise(res => { const c = st.openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return res(); PIC.mine.set(k.key, k.value); k.continue(); }; c.onerror = res; });
    } catch (e) {}
    PIC.loaded = true; if (G.isCurrent() && H.phase === "setup") G.rerender();
  }
  async function saveMine(entries) {
    const d = await db(), tx = d.transaction("pics", "readwrite"), st = tx.objectStore("pics");
    entries.forEach(([k, blob]) => { st.put(blob, k); PIC.mine.set(k, blob); const u = PIC.urls.get(k); if (u) { URL.revokeObjectURL(u); PIC.urls.delete(k); } });
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  }
  async function clearMine() {
    try { const d = await db(), tx = d.transaction("pics", "readwrite"); tx.objectStore("pics").clear(); await new Promise(r => tx.oncomplete = r); } catch (e) {}
    PIC.urls.forEach(u => URL.revokeObjectURL(u)); PIC.urls.clear(); PIC.mine.clear();
  }
  /* Pictures load in the background as soon as Hot Seat opens (6 at a time), so each one is ready before its word
     is dealt. A picture that fails is tried once more; a word is only dealt once its picture is ready (see draw). */
  const PRE = new Map();          // slug -> {state: "loading" | "ok" | "err", img, tries}
  let preQueue = [], preBusy = 0;
  function preload(words) {
    words.forEach(x => { const k = slug(x.w); if (!PRE.has(k) && picURL(x.w)) { PRE.set(k, {state: "queued", tries: 0}); preQueue.push(x.w); } });
    pump();
  }
  function pump() {
    while (preBusy < 6 && preQueue.length) {
      const w = preQueue.shift(), k = slug(w), rec = PRE.get(k), img = new Image();
      preBusy++; rec.state = "loading"; rec.img = img;
      img.onload = () => { preBusy--; rec.state = "ok"; pump(); if (H.phase === "ready" && G.isCurrent() && !picsWaiting()) G.rerender(); };
      img.onerror = () => { preBusy--; rec.tries++; if (rec.tries < 2) { rec.state = "queued"; setTimeout(() => { preQueue.push(w); pump(); }, 1500); } else rec.state = "err"; pump(); };
      img.src = picURL(w);
    }
  }
  function prioritise() {                            // load the next words in the pile first
    const want = H.deck.slice(0, 40).map(x => x.w).filter(w => (PRE.get(slug(w)) || {}).state === "queued");
    if (!want.length) return;
    const set = new Set(want); preQueue = want.concat(preQueue.filter(w => !set.has(w))); pump();
  }
  const readyAhead = () => H.deck.slice(0, 12).filter(x => picReady(x.w)).length;
  const picsWaiting = () => bankHasPics() && readyAhead() < Math.min(8, H.deck.length);
  const picReady = w => { const r = PRE.get(slug(w)); return !picURL(w) || (r && r.state === "ok"); };
  const picFailed = w => { const r = PRE.get(slug(w)); return r && r.state === "err"; };
  function picURL(w) {
    const k = slug(w);
    if (PIC.mine.has(k)) { if (!PIC.urls.has(k)) PIC.urls.set(k, URL.createObjectURL(PIC.mine.get(k))); return PIC.urls.get(k); }
    return PIC.built.has(k) ? "img/hotseat/" + k + ".webp?v=cut1" : "";   // cut1: the pictures now have see-through backgrounds
  }
  /* A small zip reader (stored and deflate entries), so a whole folder of pictures can be added as one .zip. */
  async function unzip(file) {
    const buf = await file.arrayBuffer(), dv = new DataView(buf), out = [];
    let e = buf.byteLength - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("not a zip");
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + xl + cl;
      if (!/\.(png|jpe?g|gif|webp|svg)$/i.test(name) || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
      const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true), data = new Uint8Array(buf, off + 30 + lnl + lxl, size);
      let bytes = data;
      if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      else if (method !== 0) continue;
      out.push([name.split("/").pop(), new Blob([bytes], {type: mime(name)})]);
    }
    return out;
  }
  const mime = n => ({png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml"})[n.split(".").pop().toLowerCase()] || "image/png";
  async function addPictures(files) {
    PIC.busy = "Adding pictures…"; G.rerender();
    try {
      let list = [];
      for (const f of files) {
        if (/\.zip$/i.test(f.name)) list = list.concat(await unzip(f));
        else if (/^image\//.test(f.type)) list.push([f.name, f]);
      }
      const entries = list.map(([name, blob]) => [slug(name.replace(/\.[a-z0-9]+$/i, "")), blob]);
      await saveMine(entries);
      const known = new Set(Object.values(window.HotSeatWords || {}).flatMap(b => b.words.map(x => slug(x.w))));
      const matched = entries.filter(([k]) => known.has(k)).length;
      PIC.busy = `Added ${plural(entries.length, "picture")}. ${matched} match words in the banks${entries.length - matched ? `; ${entries.length - matched} don't (name each file after its word)` : ""}.`;
    } catch (e) { PIC.busy = "Couldn't read those files. Choose pictures, or a .zip of pictures."; }
    G.rerender();
  }

  /* ---------- game flow ---------- */
  function start() {
    if (!G.teamMode() || teams().length < 2) return;
    H.used = H.used || new Set(); H.round = 1; H.ti = 0; H.scores = teams().map(() => 0);
    H.deck = shuffle(pool()); prioritise(); H.phase = "ready"; H.msg = ""; H.endArm = 0;
    G.rerender();
  }
  function nextRound() { H.round++; H.ti = 0; H.deck = shuffle(pool()); prioritise(); H.phase = "ready"; G.rerender(); }
  function finish() {
    stopTimer(); const scored = H.scores.some(x => x > 0);
    H.phase = "setup"; H.msg = finalMsg(); H.endArm = 0; H.turn = null; H.word = null; H.overlay = null; G.rerender();
    if (scored && G.podium) G.podium({});            // the Spotlight podium (POD_THEMES.hotseat in index.html)
  }
  function finalMsg() {
    if (!H.scores.length) return "";
    const best = Math.max(...H.scores), w = teams().filter((t, i) => H.scores[i] === best).map(t => t.name);
    return best > 0 ? `${w.join(" and ")} won Hot Seat with ${plural(best, "point")}.` : "";
  }
  function draw() {
    H.deck = H.deck.filter(x => !picFailed(x.w));     // a picture that won't load: leave that word out
    if (!H.deck.length) H.deck = shuffle(pool().filter(x => !picFailed(x.w)));   // every word used: start the pile again
    let i = H.deck.findIndex(x => picReady(x.w));     // the first word whose picture is ready…
    if (i < 0) i = 0;                                 // …or, if none is ready yet (a cold start), the top one
    H.word = H.deck.splice(i, 1)[0] || null;
    prioritise();
  }
  function beginTurn() {
    H.turn = {team: H.ti, got: [], missed: [], passes: 0, breaks: 0, minus: 0, points: H.cfg.points, ended: ""};
    H.phase = "play"; H.paused = false; H.overlay = null; H.endsAt = Date.now() + H.cfg.time * 1000; H.lastTick = -1;
    draw(); startTimer(); G.rerender();
  }
  function startTimer() {
    stopTimer();
    H.ticker = setInterval(() => {
      if (H.phase !== "play" || H.paused) return;
      const ms = msLeft(); paintClock();
      const s = Math.ceil(ms / 1000);
      if (s <= 10 && s > 0 && s !== H.lastTick) { H.lastTick = s; sting("hsTick"); }
      if (ms <= 0) endTurn("time");
    }, 100);
  }
  function stopTimer() { clearInterval(H.ticker); H.ticker = null; clearTimeout(H.overlayT); }
  function paintClock() {
    const ms = msLeft(), low = ms <= 10000, c = $("#hsClock"), b = $("#hsBar");
    if (c) { c.textContent = clock(ms); c.classList.toggle("low", low); }
    if (b) { b.style.width = (100 * ms / (H.cfg.time * 1000)).toFixed(2) + "%"; b.classList.toggle("low", low); }
    const r = $("#hsPen");
    if (r && H.penEnds) {
      const left = Math.max(0, H.penEnds - Date.now()), secs = H.penSecs * 1000;
      r.querySelector("b").textContent = Math.ceil(left / 1000);
      r.style.setProperty("--p", (left / secs).toFixed(3));
    }
  }
  function endTurn(why) {
    stopTimer(); H.overlay = null; H.penEnds = 0;
    if (H.word) H.deck.push(H.word);                  // the word on screen at the buzzer goes back in the pile
    H.word = null; H.turn.ended = why; H.phase = "turn"; H.endArm = 0;
    sting(why === "time" ? "hsTime" : "hsWarn"); G.rerender();
  }
  function got() {
    if (H.phase !== "play" || H.overlay || H.paused || !H.word) return;
    H.turn.got.push(H.word.w); H.used.add(H.word.w); sting("hsGot"); draw(); G.rerender();
  }
  function pass() {
    if (H.phase !== "play" || H.overlay || H.paused || !H.word || passesLeft() <= 0) return;
    H.turn.passes++; H.turn.missed.push({w: H.word.w, why: "pass"}); H.deck.push(H.word); sting("hsPass"); draw(); G.rerender();
  }
  /* First rule break in a turn: a yellow card. The word is thrown out and, depending on setup, a point comes off or the
     team sits out a few seconds while the clock keeps running. The second: a red card, and the turn is over. */
  const penSecs = () => H.cfg.penalty === "p3" ? 3 : H.cfg.penalty === "p5" ? 5 : 0;
  function ruleBreak() {
    if (H.phase !== "play" || H.overlay || H.paused || !H.word) return;
    const t = H.turn; t.breaks++;
    H.used.add(H.word.w);
    if (t.breaks === 1) {
      t.missed.push({w: H.word.w, why: "yellow"});
      if (H.cfg.penalty === "wordpoint") t.minus += t.points;
      const s = penSecs(); H.penSecs = s; H.penEnds = s ? Date.now() + s * 1000 : 0;
      H.overlay = "yellow"; H.word = null; sting("hsWarn"); G.rerender();
      H.overlayT = setTimeout(() => { H.overlay = null; H.penEnds = 0; if (H.phase === "play") { draw(); G.rerender(); } }, s ? s * 1000 : 2500);
    } else {
      t.missed.push({w: H.word.w, why: "red"});
      H.overlay = "red"; H.word = null; sting("hsWarn");
      clearInterval(H.ticker); H.ticker = null; H.pausedLeft = msLeft(); H.paused = true;   // the clock stops on a red card
      G.rerender();
      H.overlayT = setTimeout(() => { H.overlay = null; H.paused = false; endTurn("red"); }, 2800);
    }
  }
  function pause() {
    if (H.phase !== "play" || H.overlay) return;
    if (!H.paused) { H.pausedLeft = msLeft(); H.paused = true; } else { H.endsAt = Date.now() + H.pausedLeft; H.paused = false; }
    G.rerender();
  }
  function commitTurn() {
    const t = H.turn, pts = turnPts(t);
    H.scores[t.team] = (H.scores[t.team] || 0) + pts;
    if (pts) G.award(t.team, pts);
    H.ti++; H.turn = null;
    H.phase = H.ti >= teams().length ? "round" : "ready";
    G.rerender();
  }
  const fixed = why => why === "yellow" || why === "red";
  function toggleGot(i) { const t = H.turn; const w = t.got.splice(i, 1)[0]; if (w) { t.missed.unshift({w, why: "undo"}); H.used.delete(w); } G.rerender(); }
  function restore(i) { const t = H.turn; const m = t.missed[i]; if (m && !fixed(m.why)) { t.missed.splice(i, 1); t.got.push(m.w); H.used.add(m.w); H.deck = H.deck.filter(x => x.w !== m.w); } G.rerender(); }
  function leave() {
    stopTimer(); endIntro(true); document.body.classList.remove("hs-on");
    Object.assign(H, {phase: "title", used: new Set(), deck: [], turn: null, word: null, overlay: null, paused: false, rules: false, msg: "", endArm: 0, penEnds: 0});
  }

  /* ---------- views ---------- */
  const CHAIR = (back = "#FFC450", seat = "#E8452C", cls = "") => `<svg class="hs-chair ${cls}" viewBox="0 0 160 200" aria-hidden="true"><rect x="30" y="8" width="100" height="92" rx="14" fill="${back}"/><rect x="18" y="104" width="124" height="26" rx="10" fill="${seat}"/><rect x="30" y="130" width="14" height="64" rx="5" fill="${seat}"/><rect x="116" y="130" width="14" height="64" rx="5" fill="${seat}"/></svg>`;
  const brand = (back, seat) => `<div class="hs-brand">${CHAIR(back, seat)}<span>HOT SEAT</span></div>`;
  const cone = (cls = "") => `<div class="hs-cone ${cls}" aria-hidden="true"></div>`;
  const kc = k => `<span class="hs-kc">${k}</span>`;
  const seg = (name, opts, cur) => `<div class="hs-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const exitBtn = () => `<button type="button" class="hs-x ${H.endArm ? "arm" : ""}" id="hsExit" aria-label="End Hot Seat">${H.endArm ? "End Hot Seat?" : "×"}</button>`;
  const stage = (inner, cls = "", style = "") => `<div class="hs-stage ${cls}" style="${style}">${exitBtn()}${inner}</div>`;
  const tc = i => `--tc:var(--t${i % 6});--tci:${i % 6 === 3 ? "#1D1D27" : "#FFFFFF"}`;
  const timeLabel = () => H.cfg.time === 60 ? "1 min" : H.cfg.time + " s";
  const passLabel = () => H.cfg.passes < 0 ? "unlimited passes" : H.cfg.passes === 0 ? "no passes" : plural(H.cfg.passes, "pass").replace("passs", "passes");
  const goesFirst = n => `${esc(n)} ${/s$/i.test(n) ? "go" : "goes"} first`;

  function vTitle() {
    return `<section class="game fit hs-shell"><div class="hs-title">
      ${cone()}<div class="hs-pool" aria-hidden="true"></div>
      <span class="hs-pill">${esc(bank().title || "Christmas")} edition</span>
      <button type="button" class="hs-link hs-howto" id="hsRules">How to play</button>
      ${CHAIR("#FFC450", "#E8452C", "big")}
      <h1 class="hs-logo">HOT SEAT</h1>
      <p class="hs-tag">Say it without saying it</p>
      <button type="button" class="hs-btn hs-corner" id="hsToSetup">Start${kc("Space")}</button>
    </div></section>`;
  }
  function vSetup() {
    const C = H.cfg, n = pool().length, tm = G.teamMode() && teams().length >= 2;
    return `<section class="game fit hs-shell"><div class="hs-setup">
      ${cone("soft")}
      <div class="hs-head"><div class="hs-headl">${CHAIR()}<div><h1>HOT SEAT</h1><span>${esc(bank().title || "Christmas")} edition</span></div></div>
        <button type="button" class="hs-link" id="hsRules">How to play</button></div>
      ${H.msg ? `<p class="hs-msg">${esc(H.msg)}</p>` : ""}
      ${tm ? "" : `<p class="hs-msg warn">Hot Seat is a team game. ${G.onlineOn() ? "Switch the bottom bar to <b>Teams</b>." : "Press <b>Show teams</b> in the bottom bar."}</p>`}
      <div class="hs-card">
        <div class="hs-field"><span>Time per turn</span>${seg("time", TIMES, C.time)}</div>
        <div class="hs-field"><span>Passes</span>${seg("passes", PASSES, C.passes)}</div>
        <div class="hs-field"><span>A yellow card means</span>${seg("penalty", PENALTY, C.penalty)}</div>
        <div class="hs-field"><span>Points per word</span>${seg("points", POINTS.map(p => [p, p]), C.points)}</div>
        <div class="hs-foot"><span>${tm ? `<b>${plural(teams().length, "team")}</b> · ${goesFirst(teams()[0].name)}` : "Hot Seat needs teams"}</span>
          <button type="button" class="hs-btn" id="hsStart" ${tm && n ? "" : "disabled"}>Start game${kc("Space")}</button></div>
      </div>
    </div></section>`;
  }
  function vReady() {
    const i = H.ti, T = teams(), dark = `color-mix(in srgb,var(--tc) 38%,#000)`;
    return stage(`
      <div class="hs-cone white" aria-hidden="true"></div>
      <div class="hs-tbrand">${CHAIR("#FFFFFF", dark)}<span>HOT SEAT</span></div>
      <div class="hs-intro">
        ${CHAIR("#FFFFFF", dark, "big")}
        <div class="hs-introtx"><span>Next in the Hot Seat</span><b class="hs-tname">${esc(T[i].name)}</b>
          <span>Round ${H.round} · ${timeLabel()} · ${passLabel()}${H.cfg.points > 1 ? ` · ${H.cfg.points} points a word` : ""}</span></div>
      </div>
      <p class="hs-order">${T.map((t, j) => `<span class="${j === i ? "cur" : j < i ? "done" : ""}">${esc(t.name)}</span>`).join("<i>·</i>")}</p>
      ${picsWaiting() ? `<button type="button" class="hs-btn white hs-corner" disabled>Getting pictures ready…</button>` : `<button type="button" class="hs-btn white hs-corner" id="hsBegin">Start the clock${kc("Space")}</button>`}`,
      "intro", tc(i));
  }
  const cardsRow = t => {
    if (!t.breaks) return `<span class="hs-mini empty"></span>`;
    return `<span class="hs-mini y"></span>${t.breaks > 1 ? `<span class="hs-mini r"></span>` : ""}`;
  };
  function vPlay() {
    const t = H.turn, i = t.team, T = teams(), ms = msLeft(), low = ms <= 10000;
    const pl = passesLeft(), unlimited = H.cfg.passes < 0;
    const dots = unlimited || H.cfg.passes === 0 ? "" : `<div class="hs-dots">${Array.from({length: H.cfg.passes}, (_, k) => `<span class="${k < t.passes ? "used" : ""}"></span>`).join("")}</div>`;
    const W = H.word, pic = W ? picURL(W.w) : "", pics = bankHasPics();
    let mid;
    if (H.overlay) {
      const red = H.overlay === "red", s = H.penEnds ? H.penSecs : 0;
      const sub = red ? "" : H.cfg.penalty === "wordpoint" ? `Word lost and ${plural(t.points, "point")} off` : s ? `Word lost · wait ${s} seconds` : "Word lost";
      mid = `<div class="hs-pen ${red ? "red" : "yellow"}">${cone(red ? "red" : "")}<div class="hs-penglow" aria-hidden="true"></div>
        <div class="hs-penin">
          <div class="hs-bigcardbox"><div class="hs-pool sm" aria-hidden="true"></div><span class="hs-bigcard"></span>${s ? `<div class="hs-ring" id="hsPen" style="--p:1"><b>${s}</b></div>` : ""}</div>
          <div class="hs-penh"><span class="hs-pent">${red ? "RED CARD" : "YELLOW CARD"}</span>${red ? `<span class="hs-pens">TURN OVER</span>` : ""}</div>
          ${sub ? `<p class="hs-pensub">${sub}</p>` : ""}
          <div class="hs-track2"><div><span class="hs-tcard y"></span><b>Yellow card</b></div><div class="${red ? "" : "next"}"><span class="hs-tcard r ${red ? "" : "dash"}"></span>${red ? "<b>Red card · turn over</b>" : "<span>Next: Red card · turn over</span>"}</div></div>
        </div></div>`;
    } else if (H.paused) {
      mid = `<div class="hs-word"><div class="hs-paused"><span class="hs-pent">PAUSED</span><p>Press P or click the clock to carry on.</p></div></div>`;
    } else {
      mid = `<div class="hs-word ${pics ? "" : "textonly"}">
        ${pics ? `<div class="hs-picbox"><div class="hs-pool sm" aria-hidden="true"></div>${W && pic ? `<img src="${esc(pic)}" alt="" class="hs-pic" onerror="this.remove()">` : ""}</div>` : ""}
        <div class="hs-textbox"><span class="hs-text">${W ? esc(W.w) : ""}</span></div></div>`;
    }
    return stage(`
      <aside class="hs-side" style="${tc(i)}">
        <span class="hs-lb">In the Hot Seat</span><b class="hs-sname">${esc(T[i].name)}</b>
        <span class="hs-lb gap">Words got</span><b class="hs-got">${t.got.length}${t.minus ? `<em>−${t.minus}</em>` : ""}</b>
        <span class="hs-lb gap">Passes · ${unlimited ? "unlimited" : H.cfg.passes === 0 ? "none" : pl + " left"}</span>${dots}
        <span class="hs-lb gap">Cards</span><div class="hs-minis">${cardsRow(t)}</div>
        <span class="hs-sp"></span><span class="hs-lb dim">Round ${H.round}${t.points > 1 ? ` · ${t.points} points a word` : ""}</span>
      </aside>
      <div class="hs-col">
        ${H.overlay ? "" : cone()}
        <div class="hs-top">${brand()}<button type="button" class="hs-clock ${low ? "low" : ""}" id="hsClock" title="Pause (P)">${clock(ms)}</button></div>
        ${mid}
        <div class="hs-bottom">
          <div class="hs-track"><div class="hs-bar ${low ? "low" : ""}" id="hsBar" style="width:${(100 * ms / (H.cfg.time * 1000)).toFixed(2)}%"></div></div>
          <button type="button" class="hs-btn" id="hsGot">Got it${kc("→")}</button>
          <button type="button" class="hs-btn dk" id="hsPass" ${pl > 0 ? "" : "disabled"}>${pl > 0 ? "Pass" : "No passes"}${kc("←")}</button>
          <button type="button" class="hs-btn dk" id="hsBreak">Rule break${kc("W")}</button>
        </div>
      </div>`, "play" + (H.overlay ? " over-" + H.overlay : ""));
  }
  function vTurn() {
    const t = H.turn, T = teams(), i = t.team, pts = turnPts(t), nxt = H.ti + 1 < T.length ? T[H.ti + 1] : null;
    const why = {pass: "Pass", yellow: H.cfg.penalty === "wordpoint" ? `Yellow card · −${t.points}` : "Yellow card", red: "Red card", undo: "Taken back"};
    return stage(`
      <div class="hs-banner" style="${tc(i)}"><div><span>${esc(T[i].name)}${t.minus ? ` · ${plural(t.got.length, "word")}, ${t.minus} off` : ""}</span><b>${t.ended === "red" ? "RED CARD" : "TIME'S UP"}</b></div>
        <span class="hs-plus">${pts >= 0 ? "+" : "−"}${Math.abs(pts)}</span></div>
      <div class="hs-lists">
        <div class="hs-list got"><div class="hs-lh"><span>Words got · ${t.got.length}</span><em>Click a word to take it back</em></div>
          <div class="hs-chips">${t.got.map((w, k) => `<button type="button" data-ungot="${k}">${esc(w)}</button>`).join("") || `<p class="hs-none">None this time.</p>`}</div></div>
        <div class="hs-list miss"><div class="hs-lh"><span>Missed · ${t.missed.length}</span><em>Click a pass to count it</em></div>
          <div class="hs-chips">${t.missed.map((m, k) => `<button type="button" class="${m.why}" data-regot="${k}" ${fixed(m.why) ? "disabled" : ""}><s>${esc(m.w)}</s><span>${why[m.why]}</span></button>`).join("") || `<p class="hs-none">Nothing missed.</p>`}</div></div>
      </div>
      <div class="hs-foot2">${brand()}<div class="hs-nextup">${nxt ? `<span>Next up <b style="${tc(H.ti + 1)}">${esc(nxt.name)}</b></span>` : `<span>That's the round</span>`}
        <button type="button" class="hs-btn" id="hsNext">${nxt ? "Next team" : "See the round"}${kc("Space")}</button></div></div>`, "turn");
  }
  function vRound() {
    const T = teams(), best = Math.max(1, ...H.scores);
    const rows = T.map((t, i) => ({i, name: t.name, s: H.scores[i] || 0})).sort((a, b) => b.s - a.s);
    return stage(`${cone("soft")}
      <div class="hs-top">${brand()}<span class="hs-left">${plural(pool().length, "word")} left</span></div>
      <h1 class="hs-rh">ROUND ${H.round} OVER</h1>
      <div class="hs-stand">${rows.map(r => { const rk = 1 + rows.filter(x => x.s > r.s).length; return `<div style="${tc(r.i)}"><span class="rk ${rk === 1 ? "top" : ""}">${rk}</span><b>${esc(r.name)}</b><i><u style="width:${(100 * Math.max(0, r.s) / best).toFixed(1)}%"></u></i><span class="sc">${r.s}</span></div>`; }).join("")}</div>
      <div class="hs-rfoot"><div class="hs-field row"><span>Points per word next round</span>${seg("points", POINTS.map(p => [p, p]), H.cfg.points)}</div>
        <span class="hs-sp"></span>
        <button type="button" class="hs-btn dk" id="hsFinish">Finish Hot Seat</button>
        <button type="button" class="hs-btn" id="hsAgain">Play round ${H.round + 1}${kc("Space")}</button></div>`, "round");
  }
  /* ---------- the opening ----------
     Start on the title card plays it: the curtains part, the spotlight snaps on, the chair drops onto the stage and
     HOT SEAT slams in letter by letter over a row of footlights. About five seconds; any key or click skips it.
     Then setup, with the rule book the first time in a session. Pip's own Reduce motion switch skips it. */
  const calm = () => !!(window.GridSettings && GridSettings.get("motion") === "reduce");
  function intro() {
    if (H.phase !== "title" || H.intro) return;
    if (calm()) return afterIntro();
    try { const de = document.documentElement; if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen().catch(() => {}); } catch (e) {}
    const el = document.createElement("div");
    el.className = "hs-open"; el.setAttribute("aria-hidden", "true");
    const letters = [..."HOT SEAT"].map((ch, i) => ch === " " ? `<span class="sp"></span>` : `<span style="--d:${(2.7 + i * 0.11).toFixed(2)}s">${ch}</span>`).join("");
    const lights = Array.from({length: 18}, (_, i) => `<i style="--d:${(4 + Math.abs(i - 8.5) * 0.05).toFixed(2)}s"></i>`).join("");
    const dust = Array.from({length: 16}, () => `<i style="left:${(38 + Math.random() * 24).toFixed(1)}%;top:${(25 + Math.random() * 55).toFixed(1)}%;animation-delay:${(2 + Math.random() * 6).toFixed(1)}s"></i>`).join("");
    el.innerHTML = `<div class="hs-ofloor"></div><div class="hs-ocone"></div><div class="hs-odust">${dust}</div><div class="hs-opool"></div>
      <div class="hs-ochair">${CHAIR()}</div><h1 class="hs-ologo">${letters}</h1><p class="hs-otag">Say it without saying it</p>
      <div class="hs-lights">${lights}</div><div class="hs-val"></div><div class="hs-cur l"></div><div class="hs-cur r"></div>`;
    el.onclick = afterIntro;
    document.body.appendChild(el);
    H.intro = el; H.introT = setTimeout(afterIntro, 6000);
  }
  function endIntro(now) {
    clearTimeout(H.introT); const el = H.intro; H.intro = null; if (!el) return;
    if (now) el.remove(); else { el.classList.add("out"); setTimeout(() => el.remove(), 500); }
  }
  function afterIntro() {
    endIntro();
    if (H.phase !== "title") return;
    H.phase = "setup";
    let seen = false; try { seen = sessionStorage.getItem("hs:guide") === "1"; } catch (e) {}
    if (!seen) { openBook(); try { sessionStorage.setItem("hs:guide", "1"); } catch (e) {} }
    G.rerender();
  }

  /* ---------- How to play: a rule book whose pages turn ----------
     Eight pages on three leaves: a cover, six steps and "Ready?" with Start game. The words follow the setup (time,
     passes, what a yellow card costs). Pages turn in place without a redraw; H.page remembers where you are. */
  const LEAVES = 3;
  const canStart = () => G.teamMode() && teams().length >= 2 && pool().length > 0;
  const timeWords = () => H.cfg.time === 60 ? "one minute" : H.cfg.time === 90 ? "90 seconds" : H.cfg.time + " seconds";
  const yellowWords = () => ({word: "the word is thrown out", wordpoint: `the word is thrown out and ${H.cfg.points > 1 ? "its points come" : "a point comes"} off`, p3: "a 3 second penalty", p5: "a 5 second penalty"})[H.cfg.penalty];
  const passWords = () => H.cfg.passes === 0 ? "No passes this game." : `<b>Pass</b> skips: ${passLabel()} a turn.`;
  const XI = `<svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="#E8452C"/><path d="M7 7l8 8M15 7l-8 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  function pages() {
    const xmas = bankKey() === "christmas", what = bankHasPics() ? "the picture" : "the word";
    const ex = xmas ? [["It's cold and white…", "You build it in the garden", "Carrot for a nose!"], "SNOWMAN!"] : [["Huge and grey…", "It has a trunk", "Never forgets!"], "ELEPHANT!"];
    const T = teams(), first = G.teamMode() && T.length >= 2 ? `<b>${esc(T[0].name)}</b> take${/s$/i.test(T[0].name) ? "" : "s"} the seat first.` : "Pick your teams, then take your seats.";
    const go = H.phase === "setup" && canStart() ? "Start game" : "Let's play";
    const chairArt = `<g transform="translate(40,52) scale(.5)"><rect x="30" y="8" width="100" height="92" rx="14" fill="#FFC450"/><rect x="18" y="104" width="124" height="26" rx="10" fill="#E8452C"/><rect x="30" y="130" width="14" height="64" rx="5" fill="#E8452C"/><rect x="116" y="130" width="14" height="64" rx="5" fill="#E8452C"/></g>`;
    return {
      L0: `<div class="hs-bcov">${CHAIR()}<h3>HOT SEAT</h3><span class="hs-bkick">How to play</span><span class="hs-bed">${esc(bank().title || "Christmas")} edition</span></div><span class="hs-pn">i</span>`,
      R0: `<span class="hs-stepn">1</span><h3>Take the seat</h3><p>One player sits in the <b>hot seat</b> with their back to the screen. <b>No peeking</b>, not even a glance.</p>
        <div class="hs-ill"><svg viewBox="0 0 380 190" preserveAspectRatio="xMidYMid meet"><rect x="226" y="16" width="138" height="92" rx="8" fill="#0E1024" stroke="#FFC450" stroke-width="4"/><circle cx="295" cy="50" r="17" fill="#9AA0C8"/><rect x="262" y="76" width="66" height="13" rx="4" fill="#FFF3DC"/>
          ${chairArt}<circle cx="80" cy="44" r="19" fill="#E8452C"/><text x="80" y="18" text-anchor="middle" font-size="12" font-weight="800" fill="#FFC450" font-family="Plus Jakarta Sans,sans-serif">NO PEEKING</text>
          <g fill="#59D69A"><circle cx="200" cy="138" r="16"/><circle cx="250" cy="146" r="16"/><circle cx="300" cy="138" r="16"/><rect x="186" y="156" width="28" height="34" rx="10"/><rect x="236" y="164" width="28" height="30" rx="10"/><rect x="286" y="156" width="28" height="34" rx="10"/></g></svg></div><span class="hs-pn">1</span>`,
      L1: `<span class="hs-stepn">2</span><h3>Describe it</h3><p>Their team describes ${what} on screen. The player in the seat guesses <b>as many as they can</b>.</p>
        <div class="hs-ill"><span class="hs-bub" style="left:6%;top:12%;--d:.2s">${ex[0][0]}</span><span class="hs-bub" style="left:34%;top:38%;--d:1.2s">${ex[0][1]}</span><span class="hs-bub" style="left:9%;top:64%;--d:2.2s">${ex[0][2]}</span><span class="hs-bub win" style="right:6%;bottom:9%;--d:3.4s">${ex[1]}</span></div><span class="hs-pn">2</span>`,
      R1: `<span class="hs-stepn">3</span><h3>Words only</h3><p>Describing words only. <b>Never:</b></p>
        <div class="hs-ban">${["Say the word", "Letters or spelling", "Names", "Actions", "Opposites", "Sounds like"].map((t, i) => `<span style="--d:${(0.2 + i * 0.1).toFixed(1)}s">${XI}${t}</span>`).join("")}</div><span class="hs-pn">3</span>`,
      L2: `<span class="hs-stepn">4</span><h3>Beat the clock</h3><p>Each team gets <b>${timeWords()}</b>. <b>Got it</b> scores. ${passWords()} Then the next team takes the seat, in order.</p>
        <div class="hs-ill hs-iclock"><span class="hs-gb got">Got it</span>${H.cfg.passes === 0 ? "" : `<span class="hs-gb">Pass</span>`}<b class="hs-bclock">${clock(H.cfg.time * 1000)}</b><i class="hs-bbar"><u></u></i></div><span class="hs-pn">4</span>`,
      R2: `<span class="hs-stepn">5</span><h3>Cards</h3><p>Break a rule: <b>yellow card</b>, ${yellowWords()}. Break another: <b>red card</b>, turn over. Other teams: <b>no shouting clues</b>.</p>
        <div class="hs-ill"><span class="hs-bcard y">YELLOW</span><span class="hs-bcard r">RED</span></div><span class="hs-pn">5</span>`,
      L3: `<span class="hs-stepn">6</span><h3>Take the crown</h3><p>Every team plays each round, and you can play as many rounds as you like. <b>Most points</b> wins.</p>
        <div class="hs-ill bars">${[100, 80, 58, 36].map((h, i) => `<i style="height:${h}%;background:var(--t${i});--d:${(0.8 + i * 0.15).toFixed(2)}s"></i>`).join("")}</div><span class="hs-pn">6</span>`,
      R3: `<div class="hs-bcov ready">${CHAIR()}<h3>READY?</h3><p>${first}</p><button type="button" class="hs-btn" id="hsBookGo">${go}${kc("Space")}</button></div><span class="hs-pn">7</span>`,
    };
  }
  const RULES = () => { const P = pages(); return `<div class="hs-book" id="hsRulesBox" role="dialog" aria-modal="true" aria-label="How to play Hot Seat">
    ${cone("soft")}<div class="hs-val slim" aria-hidden="true"></div>
    <button type="button" class="hs-bx" id="hsRulesX" aria-label="Close">×</button>
    <div class="hs-bk" id="hsBk"><div class="hs-bcover" aria-hidden="true"></div>
      <div class="hs-pg l">${P.L0}</div><div class="hs-pg r">${P.R3}</div>
      <div class="hs-leaf"><div class="hs-pg r">${P.R2}</div><div class="hs-pg l">${P.L3}</div></div>
      <div class="hs-leaf"><div class="hs-pg r">${P.R1}</div><div class="hs-pg l">${P.L2}</div></div>
      <div class="hs-leaf"><div class="hs-pg r">${P.R0}</div><div class="hs-pg l">${P.L1}</div></div>
    </div>
    <button type="button" class="hs-bnav prev" id="hsBPrev" aria-label="Previous page">‹</button><button type="button" class="hs-bnav next" id="hsBNext" aria-label="Next page">›</button>
    <div class="hs-bdots">${Array.from({length: LEAVES + 1}, (_, i) => `<button type="button" data-bpage="${i}" aria-label="Page ${i + 1}"></button>`).join("")}</div>
  </div>`; };
  function openBook() { H.rules = true; H.page = 0; H.bookFresh = true; H.bookTouched = false; }
  function closeBook() { H.rules = false; G.rerender(); }
  function bookGo() { if (H.phase === "setup" && canStart()) { H.rules = false; start(); } else closeBook(); }
  function applyBook(still) {
    const bk = document.querySelector("#hsBk"); if (!bk) return;
    const leaves = [...bk.querySelectorAll(".hs-leaf")].reverse();          // the first page's leaf first
    leaves.forEach((l, i) => {
      const f = i < H.page, z = f ? 10 + i : 10 - i;
      l.classList.toggle("f", f); l.classList.toggle("peek", !H.bookTouched && i === 0);
      if (still) l.style.zIndex = z; else setTimeout(() => { l.style.zIndex = z; }, f ? 450 : 500);   // swap sides halfway through the turn
    });
    const b = bk.closest(".hs-book");
    b.querySelector("#hsBPrev").disabled = H.page === 0; b.querySelector("#hsBNext").disabled = H.page === LEAVES;
    b.querySelectorAll("[data-bpage]").forEach((d, i) => d.classList.toggle("on", i === H.page));
  }
  function turnPage(d) { const n = Math.max(0, Math.min(LEAVES, H.page + d)); if (n === H.page) return; H.page = n; H.bookTouched = true; applyBook(false); }
  function initBook(root) {
    const bk = root.querySelector("#hsBk"); if (!bk) return;
    bk.classList.add("still"); applyBook(true); void bk.offsetWidth; bk.classList.remove("still");
    if (H.bookFresh) { bk.classList.add("enter"); H.bookFresh = false; }
    bk.onclick = e => { if (e.target.closest("#hsBookGo")) return; const r = bk.getBoundingClientRect(); turnPage(e.clientX > r.left + r.width / 2 ? 1 : -1); };
    root.querySelector("#hsBPrev").onclick = () => turnPage(-1); root.querySelector("#hsBNext").onclick = () => turnPage(1);
    root.querySelectorAll("[data-bpage]").forEach(d => d.onclick = () => turnPage(+d.dataset.bpage - H.page));
    const g = root.querySelector("#hsBookGo"); if (g) g.onclick = bookGo;
  }

  /* Shrink the word until it fits its box (two lines at most). */
  function fitWord(root) {
    const el = root.querySelector(".hs-text"); if (!el || !el.textContent) return;
    const box = el.parentElement; el.style.fontSize = "";
    let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
    while (n++ < 40 && fs > 24 && (el.scrollWidth > box.clientWidth + 1 || el.offsetHeight > box.clientHeight + 1)) { fs *= 0.93; el.style.fontSize = fs + "px"; }
  }

  let lastSig = "";
  function render(root) {
    if (!H.cfg) loadCfg();
    preload(bank().words);
    if (!PIC.loaded) loadMine();
    const inGame = !["title", "setup"].includes(H.phase);
    if (inGame && (!G.teamMode() || teams().length < 2)) { stopTimer(); H.phase = "setup"; }
    if (H.turn && H.turn.team >= teams().length) { stopTimer(); H.phase = "setup"; H.turn = null; }
    const v = {title: vTitle, setup: vSetup, ready: vReady, play: vPlay, turn: vTurn, round: vRound}[H.phase] || vTitle;
    document.body.classList.toggle("hs-on", !["title", "setup"].includes(H.phase));
    const html = v() + (H.rules ? RULES() : "");
    const sig = html.replace(/id="hsClock"[^>]*>[^<]*</, "").replace(/id="hsBar"[^>]*>/, "").replace(/id="hsPen"[^>]*><b>[^<]*/, "");   // the clock is painted separately
    if (sig === lastSig && root.querySelector(".hs-shell,.hs-stage")) { G.setKey(onKey); return; }   // nothing changed: keep the screen (and its picture) as it is
    lastSig = sig;
    root.innerHTML = html;
    bind(root);
    fitWord(root);
    const img = root.querySelector(".hs-pic"); if (img && !img.complete) img.onload = () => fitWord(root);
    G.setKey(onKey);
  }
  window.addEventListener("resize", () => { const r = document.querySelector(".hs-stage"); if (r) fitWord(r); });
  function bind(root) {
    const on = (id, f) => { const el = root.querySelector("#" + id); if (el) el.onclick = f; };
    on("hsToSetup", intro); on("hsStart", start); on("hsBegin", beginTurn); on("hsGot", got); on("hsPass", pass); on("hsBreak", ruleBreak); on("hsClock", pause);
    on("hsNext", commitTurn); on("hsAgain", nextRound); on("hsFinish", finish);
    on("hsRules", () => { openBook(); G.rerender(); }); on("hsRulesX", closeBook);
    on("hsExit", () => {
      if (H.endArm) { H.endArm = 0; finish(); return; }
      H.endArm = 1; G.rerender(); setTimeout(() => { if (H.endArm) { H.endArm = 0; G.rerender(); } }, 3000);
    });
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; H.cfg[k] = k === "penalty" ? v : +v; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-ungot]").forEach(b => b.onclick = () => toggleGot(+b.dataset.ungot));
    root.querySelectorAll("[data-regot]").forEach(b => b.onclick = () => restore(+b.dataset.regot));
    const rb = root.querySelector("#hsRulesBox"); if (rb) { rb.onclick = e => { if (e.target === rb) closeBook(); }; initBook(root); }
  }
  function onKey(e) {
    const k = e.key;
    if (H.intro) { e.preventDefault(); afterIntro(); return; }
    if (H.rules) {
      if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") { e.preventDefault(); if (H.page < LEAVES) turnPage(1); else bookGo(); }
      else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); turnPage(-1); }
      else if (k === "Escape") { e.preventDefault(); closeBook(); }
      return;
    }
    const go = f => { e.preventDefault(); f(); };
    if (k === "Escape" && H.endArm) return go(() => { H.endArm = 0; G.rerender(); });
    if (H.phase === "title") { if (k === " " || k === "Enter") go(intro); return; }
    if (H.phase === "setup") { if (k === " " && G.teamMode() && pool().length) go(start); return; }
    if (H.phase === "ready") { if ((k === " " || k === "Enter" || k === "PageDown" || k === "ArrowRight") && !picsWaiting()) go(beginTurn); return; }
    if (H.phase === "play") {
      if (k === "ArrowRight" || k === "PageDown" || k === "Enter") return go(got);
      if (k === "ArrowLeft" || k === "PageUp") return go(pass);
      if (k === "w" || k === "W") return go(ruleBreak);
      if (k === "p" || k === "P") return go(pause);
      return;
    }
    if (H.phase === "turn") { if (k === " " || k === "PageDown" || k === "ArrowRight") go(commitTurn); return; }
    if (H.phase === "round") { if (k === " ") go(nextRound); }
  }

  window.HotSeat = {
    init(api) { G = api; },
    render, leave,
    get playing() { return H.phase === "play"; },
    _state: H,                                       // for tests
  };
})();
