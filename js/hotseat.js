/* Pip · Hot Seat (projector only)
   One player sits with their back to the screen; their team describes the word on screen without saying it.
   Flow: setup → for each team: ready → play (timer) → turn over → … → round over → play another round or finish.
   Registered in GAMES (index.html) as `hotseat`; index.html hands this file what it needs through HotSeat.init(api).
   Words: js/hotseat-words.js. Words that have come up stay out for the rest of the session; leaving Hot Seat resets it.
   Pictures: optional. A word shows a picture when one exists for it: built-in pictures listed in HotSeatPictures
   (img/hotseat/<slug>.png), or pictures the teacher adds on this computer (kept in this browser's IndexedDB).
   Keys: Space start / next · → Enter PageDown got it · ← PageUp pass · W rule break · P pause. */
(function () {
  "use strict";
  let G = null;
  const DEF = {banks: {christmas: true, general: false}, diff: "mixed", family: false, pics: true, time: 60, passes: 3, penalty: "wordpoint", points: 1};
  const TIMES = [[30, "30 s"], [45, "45 s"], [60, "1 min"], [90, "90 s"]];
  const PASSES = [[0, "None"], [1, "1"], [2, "2"], [3, "3"], [5, "5"], [-1, "Unlimited"]];
  const PENALTY = [["word", "Lose the word"], ["wordpoint", "Lose the word and points"], ["end", "End the turn"]];
  const POINTS = [1, 2, 3, 5];
  const DIFF = [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["mixed", "Mixed"]];
  const TIER = {easy: [1], medium: [2], hard: [3], mixed: [1, 2, 3]};
  const H = {
    phase: "setup", cfg: null, used: new Set(), deck: [], round: 1, ti: 0, scores: [], turn: null, word: null,
    endsAt: 0, pausedLeft: 0, paused: false, ticker: null, overlay: null, overlayT: null, lastTick: -1, rules: false, msg: "",
  };

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => G.esc(s);
  const sting = n => { if (window.Sound) Sound.sting(n); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slug = w => String(w).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const teams = () => G.teams();
  const tcol = i => `var(--t${i % 6});--tci:${i % 6 === 3 ? "#1D1D27" : "#FFFFFF"}`;   // gold (Team 4) fails with white text, so it gets ink
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  function loadCfg() { const s = G.store.get("hotseat", null) || {}; H.cfg = {...DEF, ...s, banks: {...DEF.banks, ...(s.banks || {})}}; }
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
    return PIC.built.has(k) ? "img/hotseat/" + k + ".webp" : "";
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
    H.deck = shuffle(pool()); prioritise(); H.phase = "ready"; H.msg = "";
    G.rerender();
  }
  function nextRound() { H.round++; H.ti = 0; H.deck = shuffle(pool()); prioritise(); H.phase = "ready"; G.rerender(); }
  function finish() { stopTimer(); H.phase = "setup"; H.msg = finalMsg(); G.rerender(); }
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
    H.phase = "play"; H.paused = false; H.endsAt = Date.now() + H.cfg.time * 1000; H.lastTick = -1;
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
    const ms = msLeft(), c = $("#hsClock"), b = $("#hsBar");
    if (c) c.textContent = clock(ms);
    if (b) { b.style.width = (100 * ms / (H.cfg.time * 1000)).toFixed(2) + "%"; b.classList.toggle("low", ms <= 10000); }
    const card = $(".hs-word"); if (card) card.classList.toggle("low", ms <= 10000);
  }
  function endTurn(why) {
    stopTimer(); H.overlay = null;
    if (H.word) H.deck.push(H.word);                  // the word on screen at the buzzer goes back in the pile
    H.word = null; H.turn.ended = why; H.phase = "turn";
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
  function ruleBreak() {
    if (H.phase !== "play" || H.overlay || H.paused || !H.word) return;
    const t = H.turn; t.breaks++;
    H.used.add(H.word.w);
    if (t.breaks === 1) { t.missed.push({w: H.word.w, why: "warn"}); H.overlay = "warn"; }
    else {
      t.missed.push({w: H.word.w, why: "pen"});
      if (H.cfg.penalty === "wordpoint") t.minus += t.points;
      H.overlay = H.cfg.penalty === "end" ? "end" : "pen";
    }
    H.word = null; sting("hsWarn"); G.rerender();
    if (H.overlay === "end") { H.overlayT = setTimeout(() => { H.overlay = null; endTurn("rule"); }, 2600); return; }
    H.overlayT = setTimeout(() => { H.overlay = null; if (H.phase === "play") { draw(); G.rerender(); } }, 3000);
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
  function toggleGot(i) { const t = H.turn; const w = t.got.splice(i, 1)[0]; if (w) { t.missed.unshift({w, why: "undo"}); H.used.delete(w); } G.rerender(); }
  function restore(i) { const t = H.turn; const m = t.missed[i]; if (m && m.why !== "warn" && m.why !== "pen") { t.missed.splice(i, 1); t.got.push(m.w); H.used.add(m.w); H.deck = H.deck.filter(x => x.w !== m.w); } G.rerender(); }
  function leave() { stopTimer(); Object.assign(H, {phase: "setup", used: new Set(), deck: [], turn: null, word: null, overlay: null, paused: false, rules: false, msg: ""}); }

  /* ---------- views ---------- */
  const seg = (name, opts, cur) => `<div class="seg hs-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const keyHint = k => `<kbd>${k}</kbd>`;
  function vSetup() {
    const C = H.cfg, n = pool().length, tm = G.teamMode() && teams().length >= 2;
    return `<section class="game fit hotseat hs-setup">
      <div class="hs-shead"><div><h1>Hot Seat</h1><p class="hs-lead">${esc(bank().title)} edition</p></div>
        <button type="button" class="linkbtn" id="hsRules">How to play</button></div>
      ${H.msg ? `<p class="hs-msg">${esc(H.msg)}</p>` : ""}
      ${tm ? "" : `<p class="hs-msg warn">Hot Seat is a team game. ${G.onlineOn() ? "Switch the bottom bar to <b>Teams</b>." : "Press <b>Show teams</b> in the bottom bar."}</p>`}
      <div class="panel hs-setcard">
        <div class="hs-field"><span>Time per turn</span>${seg("time", TIMES, C.time)}</div>
        <div class="hs-field"><span>Passes per turn</span>${seg("passes", PASSES, C.passes)}</div>
        <div class="hs-field"><span>After a warning, a rule break means</span>${seg("penalty", PENALTY, C.penalty)}</div>
        <div class="hs-field"><span>Points per correct answer</span>${seg("points", POINTS.map(p => [p, p]), C.points)}</div>
        <div class="hs-foot"><span>${tm ? `<b>${plural(teams().length, "team")}</b> · ${esc(teams()[0].name)} ${/s$/i.test(teams()[0].name) ? "go" : "goes"} first` : "Hot Seat needs teams"}</span>
          <button type="button" class="btn primary hs-startbtn" id="hsStart" ${tm && n ? "" : "disabled"}>Start game</button></div>
      </div>
    </section>`;
  }
  const chips = () => `<div class="hs-chips">${[`${clockLabel()}`, H.cfg.passes < 0 ? "Unlimited passes" : plural(H.cfg.passes, "pass").replace("passs", "passes"), "1 warning", H.cfg.points > 1 ? `${H.cfg.points} points a word` : "1 point a word"].map(c => `<span>${c}</span>`).join("")}</div>`;
  const clockLabel = () => H.cfg.time === 60 ? "1 minute" : H.cfg.time + " seconds";
  const roundLine = () => `Round ${H.round} · turn ${H.ti + 1} of ${teams().length} · ${plural(left(), "word")} left`;
  function vReady() {
    const i = H.ti, T = teams();
    return `<section class="game fit hotseat hs-ready">
      <p class="hs-meta">${roundLine()}</p>
      <div class="hs-up" style="--tc:${tcol(i)}"><span class="eb">Next up</span><h1>${esc(T[i].name)}</h1>
        <p>Choose who goes in the hot seat. They sit with their back to the screen.</p>${chips()}</div>
      ${picsWaiting() ? `<button type="button" class="btn primary xl hs-go" disabled>Getting pictures ready…</button>` : `<button type="button" class="btn primary xl hs-go" id="hsBegin">Start the clock${keyHint("Space")}</button>`}
      <p class="hs-order">${T.map((t, j) => `<span class="${j === i ? "cur" : j < i ? "done" : ""}" style="--tc:${tcol(j)}">${esc(t.name)}</span>`).join("<i>→</i>")}</p>
    </section>`;
  }
  function vPlay() {
    const t = H.turn, i = t.team, T = teams(), ms = msLeft(), low = ms <= 10000;
    const pl = passesLeft(), unlimited = H.cfg.passes < 0;
    const tokens = unlimited ? `<span class="hs-tok inf">Unlimited</span>` : H.cfg.passes === 0 ? `<span class="hs-tok none">No passes</span>` :
      Array.from({length: H.cfg.passes}, (_, k) => `<span class="hs-tok ${k < t.passes ? "used" : ""}">Pass</span>`).join("");
    const cards = t.breaks === 0 ? `<span class="hs-card empty"></span>` : `<span class="hs-card warn"></span>${t.breaks > 1 ? Array.from({length: t.breaks - 1}, () => `<span class="hs-card pen"></span>`).join("") : ""}`;
    const breakTxt = t.breaks === 0 ? "None" : t.breaks === 1 ? "Warning" : "Penalty";
    const nextTxt = t.breaks === 0 ? "One warning, then " + penaltyText() + "." : "Next rule break: " + penaltyText() + ".";
    const W = H.word, pic = W ? picURL(W.w) : "";
    let over = "";
    if (H.overlay) {
      const pen = H.overlay !== "warn";
      over = `<div class="hs-over"><div class="hs-pop ${pen ? "pen" : "warn"}"><span class="hs-bigcard"></span><div>
        <span class="eb">${pen ? "Rule break again" : "Rule break"} · ${esc(T[i].name)}</span>
        <h2>${pen ? (H.overlay === "end" ? "That ends your turn" : H.cfg.penalty === "wordpoint" ? `Word lost, minus ${plural(t.points, "point")}` : "Word lost") : "That's your warning"}</h2>
        <p>${pen ? (H.overlay === "end" ? "You'd had your warning, so the turn is over." : "You'd had your warning, so the word is thrown out" + (H.cfg.penalty === "wordpoint" ? " and points come off this turn." : ".")) : `The word is thrown out, with no point. Break the rules again this turn and ${penaltyText()}.`}</p>
        <small>${H.overlay === "end" ? "" : "The clock keeps running. A new word appears in 3 seconds."}</small></div></div></div>`;
    } else if (H.paused) over = `<div class="hs-over"><div class="hs-pop"><div><span class="eb">Paused</span><h2>Clock stopped at ${clock(ms)}</h2><p>Press P or the button to carry on.</p></div></div></div>`;
    return `<section class="game fit hotseat hs-play">
      <p class="hs-meta">${roundLine()}</p>
      <div class="hs-main">
        <aside class="panel hs-side" style="--tc:${tcol(i)}">
          <div class="hs-team"><span class="eb">In the hot seat</span><b>${esc(T[i].name)}</b></div>
          <div class="hs-stats">
            <div class="hs-row"><span>Got this turn</span><b class="hs-n">${t.got.length}${t.minus ? ` <em>−${t.minus}</em>` : ""}</b></div>
            ${t.points > 1 ? `<div class="hs-row sm"><span>Points a word</span><b>${t.points}</b></div>` : ""}
            <div class="hs-blk"><div class="hs-row"><span>Passes</span><b>${unlimited ? "Unlimited" : H.cfg.passes === 0 ? "None" : pl + " left"}</b></div><div class="hs-toks">${tokens}</div></div>
            <div class="hs-blk"><div class="hs-row"><span>Rule breaks</span><b class="${t.breaks ? t.breaks > 1 ? "pen" : "warn" : ""}">${breakTxt}</b></div><div class="hs-cards">${cards}<span class="hs-rule">${nextTxt}</span></div></div>
          </div>
        </aside>
        <div class="hs-stage">
          <div class="panel hs-word ${low ? "low" : ""}" style="--tc:${tcol(i)}">
            <div class="hs-track"><div class="hs-bar ${low ? "low" : ""}" id="hsBar" style="width:${(100 * ms / (H.cfg.time * 1000)).toFixed(2)}%"></div></div>
            <div class="hs-top"><span class="hs-clock" id="hsClock">${clock(ms)}</span></div>
            <div class="hs-w ${bankHasPics() ? "" : "textonly"}">${bankHasPics() ? `<div class="hs-picslot">${W && pic ? `<img src="${esc(pic)}" alt="" class="hs-pic" onerror="this.remove()">` : ""}</div>` : ""}<div class="hs-textbox">${W ? `<div class="hs-text">${esc(W.w)}</div>` : ""}</div></div>
            ${over}
          </div>
          <div class="hs-btns">
            <button type="button" class="btn hs-b" id="hsPass" ${pl > 0 ? "" : "disabled"}>${unlimited ? "Pass" : pl > 0 ? `Pass · ${pl} left` : "No passes left"}${keyHint("←")}</button>
            <button type="button" class="btn hs-b rb" id="hsBreak">Rule break${keyHint("W")}</button>
            <button type="button" class="btn hs-b" id="hsPause">${H.paused ? "Carry on" : "Pause"}${keyHint("P")}</button>
            <button type="button" class="btn primary hs-b got" id="hsGot">Got it${keyHint("→")}</button>
          </div>
        </div>
      </div>
    </section>`;
  }
  const penaltyText = () => H.cfg.penalty === "word" ? "the word is lost" : H.cfg.penalty === "end" ? "the turn ends" : `the word is lost and ${H.cfg.points > 1 ? "points come" : "a point comes"} off`;
  function vTurn() {
    const t = H.turn, T = teams(), i = t.team, pts = turnPts(t), nxt = H.ti + 1 < T.length ? T[H.ti + 1] : null;
    const why = {pass: "Pass", warn: "Warning", pen: H.cfg.penalty === "wordpoint" ? `−${t.points}` : "Rule break", undo: "Taken back"};
    return `<section class="game fit hotseat hs-turn">
      <div class="hs-banner" style="--tc:${tcol(i)}"><div><span class="eb">${t.ended === "rule" ? "Turn over" : "Time's up"} · ${esc(T[i].name)}</span>
        <b>${plural(t.got.length, "word")}, ${plural(pts, "point")}</b></div>
        <span class="hs-sum">${t.points > 1 ? `${t.points} points a word` : ""}${t.minus ? `${t.points > 1 ? " · " : ""}${t.minus} off for rule breaks` : ""}</span><span class="hs-plus">${pts >= 0 ? "+" : "−"}${Math.abs(pts)}</span></div>
      <div class="hs-lists">
        <div class="panel"><div class="hs-lh"><h2>Got it</h2><span>Click a word to take it back</span></div>
          <div class="hs-got">${t.got.map((w, k) => `<button type="button" data-ungot="${k}">✓ ${esc(w)}</button>`).join("") || `<p class="hs-note">None this time.</p>`}</div></div>
        <div class="panel"><div class="hs-lh"><h2>Missed</h2><span>Click a pass to count it</span></div>
          <div class="hs-miss">${t.missed.map((m, k) => `<button type="button" class="${m.why}" data-regot="${k}" ${m.why === "warn" || m.why === "pen" ? "disabled" : ""}><s>${esc(m.w)}</s><span>${why[m.why]}</span></button>`).join("") || `<p class="hs-note">Nothing missed.</p>`}</div>
          <p class="hs-note">Passed words go back in the pile for later.</p></div>
      </div>
      <div class="hs-next"><span>${nxt ? "Next up" : "That's the round"}</span><button type="button" class="btn primary xl" id="hsNext" style="${nxt ? `--tc:${tcol(H.ti + 1)}` : ""}" ${nxt ? 'data-team="1"' : ""}>${nxt ? esc(nxt.name) : "See the round"}${keyHint("Space")}</button></div>
    </section>`;
  }
  function vRound() {
    const T = teams(), best = Math.max(1, ...H.scores);
    const rows = T.map((t, i) => ({i, name: t.name, s: H.scores[i] || 0})).sort((a, b) => b.s - a.s);
    const top = rows.filter(r => r.s === rows[0].s);
    const head = rows[0].s === 0 ? "No points yet" : top.length > 1 ? `${top.map(r => esc(r.name)).join(" and ")} are level` : `${esc(rows[0].name)} ${/s$/i.test(rows[0].name) ? "are" : "is"} in front`;
    return `<section class="game fit hotseat hs-round">
      <div class="hs-lists">
        <div class="panel"><span class="eb">Round ${H.round} complete · Hot Seat points</span><h1>${head}</h1>
          <div class="hs-stand">${rows.map(r => `<div style="--tc:${tcol(r.i)}"><span class="rk">${1 + rows.filter(x => x.s > r.s).length}</span><b>${esc(r.name)}</b><i><u style="width:${(100 * Math.max(0, r.s) / best).toFixed(1)}%"></u></i><span class="sc">${r.s}</span></div>`).join("")}</div></div>
        <div class="panel hs-again"><h2>Play another round?</h2>
          <p class="hs-note">${plural(pool().length, "word")} left. Words from earlier rounds won't come up again.</p>
          <div class="hs-field"><span>Points per correct answer this round</span>${seg("points", POINTS.map(p => [p, p]), H.cfg.points)}${H.cfg.points > 1 ? `<b class="hs-x">${["", "", "Double", "Triple", "", "Five-point"][H.cfg.points]} points round</b>` : ""}</div>
          <span class="sp"></span>
          <button type="button" class="btn primary xl" id="hsAgain">Play round ${H.round + 1}${keyHint("Space")}</button>
          <button type="button" class="btn" id="hsFinish">Finish Hot Seat</button>
          <p class="hs-note c">Leave Hot Seat and it starts fresh next time, with every word back.</p></div>
      </div>
    </section>`;
  }
  const RULES = () => `<div class="hs-rules" id="hsRulesBox" role="dialog" aria-modal="true" aria-label="Hot Seat rules"><div class="panel">
    <h2>How to play</h2>
    <ol><li>One player sits in the hot seat with their back to the screen.</li><li>Their team describes the word on screen. The player in the hot seat tries to guess as many as they can before the time runs out.</li><li>Then the next team has a turn.</li></ol>
    <h2>The rules</h2>
    <ul><li>No saying the word on the screen, or any part of it.</li><li>No actions, letters, spelling or "sounds like".</li><li>No names, opposites or rhymes: describe it.</li><li>The player in the hot seat can't look at the screen.</li><li>Other teams must not shout out clues.</li></ul>
    <p class="hs-note">Break a rule and the host presses <b>Rule break</b>. The first is a warning; after that, ${penaltyText()}.</p>
    <button type="button" class="btn primary" id="hsRulesX">Got it</button></div></div>`;

  let lastSig = "";
  function render(root) {
    if (!H.cfg) loadCfg();
    preload(bank().words);
    if (!PIC.loaded) loadMine();
    if (H.phase !== "setup" && (!G.teamMode() || teams().length < 2)) { stopTimer(); H.phase = "setup"; }
    if (H.turn && H.turn.team >= teams().length) { stopTimer(); H.phase = "setup"; H.turn = null; }
    const v = {setup: vSetup, ready: vReady, play: vPlay, turn: vTurn, round: vRound}[H.phase] || vSetup;
    const html = v() + (H.rules ? RULES() : "");
    const sig = html.replace(/id="hsClock">[^<]*</, "").replace(/id="hsBar"[^>]*>/, "").replace(/hs-word[^"]*"/, "");   // the clock is painted separately
    if (sig === lastSig && root.querySelector(".hotseat")) { G.setKey(onKey); return; }   // nothing changed: keep the screen (and its picture) as it is
    lastSig = sig;
    root.innerHTML = html;
    bind(root);
    G.setKey(onKey);
  }
  function bind(root) {
    const on = (id, f) => { const el = root.querySelector("#" + id); if (el) el.onclick = f; };
    on("hsStart", start); on("hsBegin", beginTurn); on("hsGot", got); on("hsPass", pass); on("hsBreak", ruleBreak); on("hsPause", pause);
    on("hsNext", commitTurn); on("hsAgain", nextRound); on("hsFinish", finish);
    on("hsRules", () => { H.rules = true; G.rerender(); }); on("hsRulesX", () => { H.rules = false; G.rerender(); });
    on("hsClear", async () => { await clearMine(); PIC.busy = "Your pictures were removed from this computer."; G.rerender(); });
    const f = root.querySelector("#hsFiles"); if (f) f.onchange = () => { if (f.files.length) addPictures([...f.files]); };
    root.querySelectorAll("[data-set]").forEach(b => b.onclick = () => { const k = b.dataset.set, v = b.dataset.v; H.cfg[k] = k === "diff" || k === "penalty" ? v : +v; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-bank]").forEach(c => c.onchange = () => { H.cfg.banks[c.dataset.bank] = c.checked; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-flag]").forEach(c => c.onchange = () => { H.cfg[c.dataset.flag] = c.checked; saveCfg(); G.rerender(); });
    root.querySelectorAll("[data-ungot]").forEach(b => b.onclick = () => toggleGot(+b.dataset.ungot));
    root.querySelectorAll("[data-regot]").forEach(b => b.onclick = () => restore(+b.dataset.regot));
    const rb = root.querySelector("#hsRulesBox"); if (rb) rb.onclick = e => { if (e.target === rb) { H.rules = false; G.rerender(); } };
  }
  function onKey(e) {
    const k = e.key;
    if (H.rules) { if (k === "Escape" || k === "Enter" || k === " ") { e.preventDefault(); H.rules = false; G.rerender(); } return; }
    const go = f => { e.preventDefault(); f(); };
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
