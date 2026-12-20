/* Monkey Blast on a phone: pick a monkey, ready up, then the controller.
   Loaded by join.html (Pip's phone page) and by blast/pad.html (the stand-alone test page). The board decides what
   to show through the room's state (state.phase: title, lobby, how, spin, intro, play, result).

   The phone talks back with one short string on its own player entry, so no database rule changes are needed:
   "monkey|move|bombs|booms|specials|ready". move is 0..8 = (x+1)*3+(y+1), 4 = standing still; the three presses are
   counters so a press is never lost or repeated. blast/show.js reads the same format. Pip keeps the player's
   character in that same field, so it is put back when Monkey Blast ends.

   BlastPhone.render(app, ctx) is called whenever anything changes; it keeps its own screen and only updates it.
   ctx: {state, me, uid, name, send(str) -> Promise, base: folder of monkey.js}. BlastPhone.off(ctx) hands the phone back. */
(function () {
  "use strict";
  const st = {monkey: "", ix: 0, iy: 0, bombs: 0, det: 0, sp: 0, rd: 0};
  try { st.monkey = localStorage.getItem("mb-monkey") || ""; } catch (e) {}
  let root = null, C = null, mbLoading = null, orig = null, lastSent = "", picking = false, lastPhase = "", lastCount = null, wasAlive = true, lock = null;
  const enc = () => `${st.monkey || "gizmo"}|${(st.ix + 1) * 3 + (st.iy + 1)}|${st.bombs % 1000}|${st.det % 100}|${st.sp % 100}|${st.rd}`;
  const send = () => { const s = enc(); if (s === lastSent || !C) return; lastSent = s; Promise.resolve(C.send(s)).catch(() => { lastSent = ""; }); };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, ch => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[ch]));
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const TEAMC = ["#F2373F", "#2F7BF5", "#25B85A", "#F7B917", "#9145EA", "#FF7A1C"];
  const ARENA = {lab: "Gizmo's Lab", frost: "Frostbite Peaks", temple: "Temple Trouble"};

  function loadMB(base) {
    if (window.MB) return Promise.resolve();
    if (!mbLoading) mbLoading = new Promise((ok, no) => { const s = document.createElement("script"); s.src = (base || "") + "monkey.js?v=2"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return mbLoading;
  }
  const CSS = `#bp{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 20%,#1D3A6B,#0A1226 70%);color:#FFF4DC;font:800 16px/1.4 Nunito,system-ui,sans-serif;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);overscroll-behavior:none;-webkit-user-select:none;user-select:none;--tc:#F2373F}
#bp *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#bp button{font:inherit;cursor:pointer;color:inherit}
#bp .lil{font-family:'Lilita One',sans-serif;font-weight:400}
#bp .top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px 4px}
#bp .mark{font-family:'Lilita One',sans-serif;font-size:19px;line-height:.9;color:#fff;text-shadow:0 2px 0 #2A1810}
#bp .mark b{display:block;color:#F2373F;font-weight:400}
#bp .chip{display:inline-flex;align-items:center;gap:7px;background:rgba(0,0,0,.35);border:1px solid rgba(255,244,220,.15);padding:5px 12px;border-radius:999px;font-size:14px;max-width:60vw;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#bp .chip i{width:12px;height:12px;border-radius:50%;background:var(--tc);flex:0 0 auto;box-shadow:0 0 0 2px #2A1810}
#bp .body{flex:1;display:flex;flex-direction:column;padding:8px 16px 16px;gap:12px;min-height:0}
#bp h2{font-family:'Lilita One',sans-serif;font-weight:400;font-size:28px;margin:0;line-height:1.05}
#bp .sub{opacity:.78;font-size:15px;margin:0}
#bp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;overflow:auto;min-height:0;padding:2px}
#bp .pick{position:relative;border:3px solid #2A1810;border-radius:16px;background:rgba(255,255,255,.07);padding:2px 2px 6px;text-align:center}
#bp .pick canvas{width:100%;aspect-ratio:1;display:block}
#bp .pick span{font-family:'Lilita One',sans-serif;font-size:15px}
#bp .pick small{display:block;font-size:11px;opacity:.7;margin-top:-2px}
#bp .pick[aria-pressed=true]{background:#FFC83D;color:#2A1810;box-shadow:0 0 0 3px #FFC83D}
#bp .pick:disabled{opacity:.32}
#bp .pick .tk{position:absolute;top:6px;right:6px;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 2px #2A1810}
#bp .go{border:4px solid #2A1810;background:#F2373F;color:#fff;font-family:'Lilita One',sans-serif;font-size:26px;padding:10px 18px;border-radius:18px;box-shadow:0 6px 0 #2A1810;min-height:60px;width:100%}
#bp .go.y{background:#FFC83D;color:#2A1810}
#bp .go:active{transform:translateY(4px);box-shadow:0 2px 0 #2A1810}
#bp .go:disabled{opacity:.5}
#bp .q{border:2px solid rgba(255,244,220,.35);background:transparent;border-radius:14px;padding:10px 14px;min-height:46px;width:100%}
#bp .hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;min-height:0}
#bp .hero canvas{width:min(66vw,40vh);aspect-ratio:1}
#bp .ring{width:120px;height:120px;border-radius:50%;display:grid;place-items:center;font:400 58px 'Lilita One',sans-serif;color:#fff;background:conic-gradient(#FFC83D var(--a,100%),rgba(255,255,255,.1) 0);position:relative}
#bp .ring::after{content:"";position:absolute;inset:10px;border-radius:50%;background:#0F1C38}
#bp .ring span{position:relative;z-index:1}
#bp .medal{width:110px;height:110px;border-radius:50%;display:grid;place-items:center;font:400 56px 'Lilita One',sans-serif;color:#2A1810;background:radial-gradient(circle at 35% 30%,#F4F6FA,#AEB7C6);box-shadow:0 0 0 4px #2A1810,inset 0 -6px 0 rgba(0,0,0,.15)}
#bp .medal.g{background:radial-gradient(circle at 35% 30%,#FFE9A8,#E2A93A)}#bp .medal.b{background:radial-gradient(circle at 35% 30%,#F1C39A,#B9773E)}
#bp .stats{display:grid;gap:6px;width:100%}
#bp .stat{display:flex;justify-content:space-between;background:rgba(0,0,0,.28);border:1px solid rgba(255,244,220,.12);border-radius:12px;padding:9px 14px}
#bp .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}
/* the controller */
#bp .ctrl{flex:1;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:10px;min-height:0;touch-action:none;position:relative}
#bp .pad{justify-self:center;position:relative;width:min(44vw,70vh,330px);aspect-ratio:1;border-radius:50%;background:rgba(5,10,24,.7);border:4px solid #2A1810;box-shadow:inset 0 0 0 10px rgba(255,255,255,.04);touch-action:none}
#bp .pad .ar{position:absolute;width:0;height:0;border:16px solid transparent;opacity:.5}
#bp .pad .u{left:50%;top:10px;margin-left:-16px;border-bottom:22px solid #FFF4DC;border-top:0}
#bp .pad .d{left:50%;bottom:10px;margin-left:-16px;border-top:22px solid #FFF4DC;border-bottom:0}
#bp .pad .l{top:50%;left:10px;margin-top:-16px;border-right:22px solid #FFF4DC;border-left:0}
#bp .pad .r{top:50%;right:10px;margin-top:-16px;border-left:22px solid #FFF4DC;border-right:0}
#bp .pad .ar.on{opacity:1;filter:drop-shadow(0 0 6px #FFC83D)}
#bp .knob{position:absolute;left:50%;top:50%;width:34%;height:34%;margin:-17% 0 0 -17%;border-radius:50%;background:var(--tc);border:4px solid #2A1810;box-shadow:0 5px 0 #2A1810;transition:transform .05s}
#bp .btns{justify-self:center;display:grid;grid-template-columns:auto auto;gap:12px;align-items:end;justify-items:center}
#bp .b{position:relative;border:4px solid #2A1810;border-radius:50%;display:grid;place-items:center;color:#fff;font-family:'Lilita One',sans-serif;line-height:1;box-shadow:0 6px 0 #2A1810;touch-action:none}
#bp .b.pressed{transform:translateY(4px);box-shadow:0 2px 0 #2A1810}
#bp .bomb{grid-column:1/3;width:min(34vw,48vh,230px);aspect-ratio:1;background:#323A5C;font-size:clamp(20px,5.6vmin,32px)}
#bp .bomb svg{width:44%;height:auto}#bp .bomb span{position:absolute;bottom:13%}
#bp .sm{width:min(18vw,24vh,104px);aspect-ratio:1;font-size:clamp(12px,3.2vmin,16px);text-align:center;padding:6px}
#bp .det{background:#EE4A7B}#bp .spc{background:#FF7A1C}
#bp .sm.off{background:#3B3F4C;color:rgba(255,255,255,.45)}
#bp .spc .rg{position:absolute;inset:-9px;border-radius:50%;background:conic-gradient(#FFC83D calc(var(--c,0) * 1turn),rgba(255,255,255,.12) 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 0);mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 0)}
#bp .spc.ready{animation:bpPulse .7s ease-in-out infinite alternate}
#bp .glow{box-shadow:0 6px 0 #2A1810,0 0 0 6px #FFC83D,0 0 28px 8px rgba(255,200,61,.6) !important}
#bp .pad.glow{box-shadow:0 0 0 6px #FFC83D,0 0 28px 8px rgba(255,200,61,.6) !important}
@keyframes bpPulse{to{box-shadow:0 6px 0 #2A1810,0 0 0 8px rgba(255,200,61,.5)}}
#bp .over{position:absolute;inset:0;display:grid;place-items:center;background:rgba(6,10,24,.84);text-align:center;z-index:3;padding:20px;border-radius:18px}
#bp .over b{display:block;font-family:'Lilita One',sans-serif;font-size:42px;font-weight:400;color:#FFC83D}
#bp .over.count b{font-size:120px;color:#fff;text-shadow:0 6px 0 #2A1810}
#bp [hidden]{display:none !important}
@media(orientation:portrait){#bp .ctrl{grid-template-columns:1fr;grid-template-rows:1fr 1fr}#bp .pad{width:min(70vw,36vh)}#bp .bomb{width:min(40vw,20vh)}#bp .sm{width:min(22vw,11vh)}}
@media(prefers-reduced-motion:reduce){#bp .spc.ready{animation:none}}`;

  /* ---------- building the screen once ---------- */
  function build() {
    if (!document.getElementById("bp-css")) { const s = document.createElement("style"); s.id = "bp-css"; s.textContent = CSS; document.head.appendChild(s); }
    if (!document.querySelector('link[href*="Lilita+One"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Lilita+One&display=swap"; document.head.appendChild(l); }
    root = document.createElement("div"); root.id = "bp";
    root.innerHTML = `<div class="top"><div class="mark">MONKEY<b>BLAST</b></div><span class="chip"><i></i><span data-who></span></span></div>
      <div class="body" data-v="pick"><div><h2>Pick your monkey</h2><p class="sub" data-pick-sub>Each monkey can only be picked once.</p></div><div class="grid" data-grid></div><button class="go y" data-ready type="button">I'm ready</button></div>
      <div class="body" data-v="in"><div class="hero"><canvas data-hero width="400" height="400" aria-hidden="true"></canvas><h2 data-in-h>You're in!</h2><p class="sub" data-in-s>Watch the board.</p></div><div class="row2"><button class="q" data-change type="button">Change monkey</button><button class="q" data-sit type="button">Sit out</button></div></div>
      <div class="body" data-v="next"><div class="hero"><p class="sub" data-next-k>Next arena</p><h2 data-next-n>Spinning…</h2><div class="ring" data-ring><span data-count>3</span></div><p class="sub" data-next-s>Get ready</p></div></div>
      <div class="body" data-v="play"><div class="ctrl" data-ctrl>
        <div class="pad" data-pad aria-label="Move"><span class="ar u"></span><span class="ar d"></span><span class="ar l"></span><span class="ar r"></span><span class="knob"></span></div>
        <div class="btns"><button class="b sm det off" data-det type="button" aria-label="Set off remote bomb">Boom!</button><button class="b sm spc off" data-spc type="button" aria-label="Special"><span class="rg"></span>Special</button>
          <button class="b bomb" data-bomb type="button" aria-label="Drop a bomb"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="18" cy="23" r="13" fill="#fff"/><path d="M26 12 Q30 5 35 7" stroke="#FFC83D" stroke-width="4" fill="none" stroke-linecap="round"/></svg><span>Bomb</span></button></div>
        <div class="over" data-over hidden><div><b data-over-h>Knocked out!</b><span data-over-s>Cheer on the others.</span></div></div>
        <div class="over count" data-cnt hidden><div><b data-cnt-n>3</b><span>Find your monkey on the board</span></div></div>
      </div><p class="sub" data-play-s style="text-align:center"></p></div>
      <div class="body" data-v="result"><div class="hero"><div class="medal" data-medal>1</div><h2 data-res-h>You won!</h2><div class="stats" data-stats></div></div><div class="row2"><button class="q" data-change2 type="button">Change monkey</button><button class="q" data-sit2 type="button">Sit out</button></div></div>
      <div class="body" data-v="watch"><div class="hero"><h2 data-w-h>Round on</h2><p class="sub" data-w-s>Watch the board.</p></div><button class="go y" data-ready2 type="button">Play next round</button></div>`;
    document.body.appendChild(root);
    const $ = s => root.querySelector(s);
    $("[data-ready]").onclick = () => { if (!st.monkey) return; st.rd = 1; picking = false; send(); buzz(20); update(); };
    $("[data-ready2]").onclick = () => { st.rd = st.rd ? 0 : 1; send(); update(); };
    for (const k of ["[data-change]", "[data-change2]"]) $(k).onclick = () => { picking = true; update(); };
    for (const k of ["[data-sit]", "[data-sit2]"]) $(k).onclick = () => { st.rd = st.rd ? 0 : 1; send(); update(); };
    controller();
  }

  /* ---------- the monkey grid ---------- */
  let gridKey = "";
  function grid(taken, mine) {
    const key = JSON.stringify(taken) + mine + st.monkey; if (key === gridKey || !window.MB) return; gridKey = key;
    const {ORDER, SPECIES, Rig, make, render, TEAMS} = MB, g = root.querySelector("[data-grid]");
    if (!g.children.length) {
      g.innerHTML = ORDER.map(id => `<button class="pick" data-id="${id}" type="button"><canvas width="180" height="180" aria-hidden="true"></canvas><span>${esc(SPECIES[id].name)}</span><small>${esc(SPECIES[id].role || "")}</small><i class="tk" hidden></i></button>`).join("");
      g.querySelectorAll(".pick").forEach(b => b.onclick = () => { st.monkey = b.dataset.id; try { localStorage.setItem("mb-monkey", st.monkey); } catch (e) {} send(); buzz(10); gridKey = ""; update(); });
    }
    g.querySelectorAll(".pick").forEach(b => {
      const id = b.dataset.id, t = taken[id], other = t != null && id !== mine, tm = t != null ? t : (mine != null ? mine : 0);
      b.disabled = other; b.setAttribute("aria-pressed", id === st.monkey && !other);
      const tk = b.querySelector(".tk"); tk.hidden = !other; if (other) tk.style.background = TEAMC[t];
      const cv = b.querySelector("canvas"), c = cv.getContext("2d"), r = new Rig(make(id, TEAMS[other ? t : (seatOf() >= 0 ? seatOf() : 0)][1]), {turn: .15}); r.t = 0; r.update(0);
      c.clearRect(0, 0, 180, 180); render(c, r, 90, 196, .52);
    });
  }
  const seatOf = () => { const s = C && C.state; const v = s && s.seats && C.uid ? s.seats[C.uid] : undefined; return v == null ? -1 : v; };

  /* ---------- the hero monkey on the waiting screens ---------- */
  let heroRig = null, heroKey = "", raf = 0, lt = 0;
  function loop(n) {
    raf = requestAnimationFrame(loop); const dt = Math.min(.05, (n - lt) / 1000) || 0; lt = n;
    if (!root || !window.MB) return; const cv = root.querySelector("[data-hero]"); if (!cv.offsetParent) return;
    const tm = Math.max(0, seatOf()), k = (st.monkey || "gizmo") + tm;
    if (k !== heroKey) { heroKey = k; heroRig = new MB.Rig(MB.make(st.monkey || "gizmo", MB.TEAMS[tm][1]), {fid: true, turn: .12}); }
    heroRig.update(dt); const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 400, 400);
    c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(200, 384, 120, 16, 0, 0, 7); c.fill(); MB.render(c, heroRig, 200, 384, .95);
  }

  /* ---------- the controller ---------- */
  function controller() {
    const pad = root.querySelector("[data-pad]"), knob = pad.querySelector(".knob"); let pid = null;
    const setDir = (ix, iy) => { if (ix === st.ix && iy === st.iy) return; st.ix = ix; st.iy = iy; send();
      pad.querySelector(".u").classList.toggle("on", iy < 0); pad.querySelector(".d").classList.toggle("on", iy > 0); pad.querySelector(".l").classList.toggle("on", ix < 0); pad.querySelector(".r").classList.toggle("on", ix > 0); };
    BlastPhone._setDir = setDir;
    const move = e => { const r = pad.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R), d = Math.hypot(dx, dy);
      const k = Math.min(1, d / (R * .62)); knob.style.transform = `translate(${dx / (d || 1) * k * R * .5}px,${dy / (d || 1) * k * R * .5}px)`;
      if (d < R * .16) return setDir(0, 0); const ax = Math.abs(dx), ay = Math.abs(dy); let ix = 0, iy = 0;
      // mostly one direction; a clear diagonal sends both, which helps turn into side lanes
      if (ax >= ay) { ix = Math.sign(dx); if (ay > ax * .62) iy = Math.sign(dy); } else { iy = Math.sign(dy); if (ax > ay * .62) ix = Math.sign(dx); } setDir(ix, iy); };
    pad.addEventListener("pointerdown", e => { pid = e.pointerId; pad.setPointerCapture(e.pointerId); move(e); e.preventDefault(); });
    pad.addEventListener("pointermove", e => { if (e.pointerId === pid) move(e); });
    const up = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ""; setDir(0, 0); };
    pad.addEventListener("pointerup", up); pad.addEventListener("pointercancel", up);
    const press = (el, key) => { el.addEventListener("pointerdown", e => { e.preventDefault(); if (el.classList.contains("off") || !inPlay()) return; st[key]++; send(); el.classList.add("pressed"); buzz(key === "bombs" ? 18 : 35); });
      const u2 = () => el.classList.remove("pressed"); el.addEventListener("pointerup", u2); el.addEventListener("pointerleave", u2); el.addEventListener("pointercancel", u2); };
    press(root.querySelector("[data-bomb]"), "bombs"); press(root.querySelector("[data-det]"), "det"); press(root.querySelector("[data-spc]"), "sp");
    root.addEventListener("contextmenu", e => e.preventDefault());
    // a keyboard works too, for testing in a browser tab
    const held = {}, kd = () => setDir((held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0));
    addEventListener("keydown", e => { if (!root || !inPlay()) return; if (e.key.startsWith("Arrow")) { held[e.key] = 1; kd(); e.preventDefault(); } if (e.repeat) return;
      if (e.key === " ") { st.bombs++; send(); e.preventDefault(); } if (e.key === "Shift") { st.det++; send(); } if (e.key === "Enter") { st.sp++; send(); } });
    addEventListener("keyup", e => { if (e.key.startsWith("Arrow")) { held[e.key] = 0; kd(); } });
  }
  const mineInRound = () => { const s = C && C.state; return s && s.roster && C.uid ? s.roster[C.uid] : null; };
  const inPlay = () => C && C.state && C.state.phase === "play" && !!mineInRound();
  async function wake() { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch (e) {} }

  /* ---------- following the board ---------- */
  function show(v) { root.querySelectorAll("[data-v]").forEach(el => el.hidden = el.dataset.v !== v); }
  function update() {
    if (!root || !C) return; const s = C.state || {}, $ = q => root.querySelector(q), ph = s.phase || "title";
    const name = (C.me && C.me.name) || C.name || "You", seat = seatOf(), mine = mineInRound();
    const tm = mine ? mine.team : seat >= 0 ? seat : -1;
    root.style.setProperty("--tc", tm >= 0 ? TEAMC[tm] : "#8C9AAE");
    $("[data-who]").textContent = name + (st.monkey && window.MB ? " · " + MB.SPECIES[st.monkey].name : "");
    if (ph !== lastPhase) { if (ph === "play") wake(); lastPhase = ph; picking = picking && (ph === "title" || ph === "lobby" || ph === "result"); if (ph !== "play" && BlastPhone._setDir) BlastPhone._setDir(0, 0); }
    // the first time in, start from the monkey this phone had last time, unless someone has it
    const taken = s.taken || {};
    if (!st.monkey || (taken[st.monkey] != null && taken[st.monkey] !== seat)) { if (window.MB) { const free = MB.ORDER.find(m => taken[m] == null); if (!st.monkey || free) st.monkey = st.monkey && taken[st.monkey] == null ? st.monkey : free || "gizmo"; send(); } }
    if (ph === "title" || ph === "lobby") {
      if (!st.rd || picking) { show("pick"); grid(taken, seat >= 0 ? seat : null);
        $("[data-ready]").textContent = st.rd ? "Done" : "I'm ready"; $("[data-ready]").disabled = !st.monkey || (s.full && seat < 0 && !st.rd);
        $("[data-pick-sub]").textContent = s.full && seat < 0 ? "All six spots are taken. You'll get the next free one." : "Each monkey can only be picked once."; }
      else { show("in"); $("[data-in-h]").textContent = seat >= 0 ? "You're in!" : "You're ready"; $("[data-sit]").textContent = "Sit out";
        $("[data-in-s]").textContent = s.auto ? `Starting in ${s.auto}…` : seat >= 0 ? "Watch the board. The game starts from there." : s.full ? "All six spots are taken. You're next in." : "Waiting for the host to open the lobby."; }
    } else if (ph === "how") {
      show("play"); $("[data-over]").hidden = true; $("[data-cnt]").hidden = true;
      const card = s.card | 0; [["[data-pad]", 0], ["[data-bomb]", 1], ["[data-det]", 2], ["[data-spc]", 3]].forEach(([q, i]) => $(q).classList.toggle("glow", i === card));
      $("[data-det]").classList.toggle("off", card !== 2); $("[data-spc]").classList.toggle("off", card !== 3); $("[data-spc]").style.setProperty("--c", card === 3 ? 1 : 0);
      $("[data-play-s]").textContent = ["This pad moves your monkey", "This drops a bomb", "Boom! sets off remote bombs", "Special: fill the ring first"][card];
    } else if (ph === "spin" || ph === "intro") {
      show("next"); root.querySelectorAll(".glow").forEach(el => el.classList.remove("glow"));
      $("[data-next-n]").textContent = s.name || "Spinning…"; $("[data-ring]").hidden = ph !== "intro"; $("[data-count]").textContent = "3";
      $("[data-next-s]").textContent = seat >= 0 || st.rd ? (ph === "intro" ? "Get ready. Your controller is next." : "Gizmo's pulling the lever…") : "Watch the board";
      if (ph === "intro") $("[data-ring]").style.setProperty("--a", "100%");
    } else if (ph === "play") {
      root.querySelectorAll(".glow").forEach(el => el.classList.remove("glow"));
      if (!mine) { show("watch"); $("[data-w-h]").textContent = "Round on"; $("[data-w-s]").textContent = "Watch the board. Tap below to play the next one."; $("[data-ready2]").textContent = st.rd ? "You're in next round ✓" : "Play next round"; return; }
      show("play"); $("[data-play-s]").textContent = "";
      const cnt = s.count; $("[data-cnt]").hidden = !cnt; if (cnt) { $("[data-cnt-n]").textContent = cnt; if (cnt !== lastCount) buzz(cnt === 1 ? 60 : 30); } else if (lastCount) buzz(90); lastCount = cnt || null;
      const alive = mine.alive !== false; $("[data-over]").hidden = alive; if (!alive && wasAlive) buzz([80, 60, 160]); wasAlive = alive;
      $("[data-over-h]").textContent = "Knocked out!"; $("[data-over-s]").textContent = "Cheer on the others. You're back in next round.";
      $("[data-det]").classList.toggle("off", !mine.remote);
      const ch = Math.max(0, Math.min(1, mine.charge || 0)); $("[data-spc]").style.setProperty("--c", ch); $("[data-spc]").classList.toggle("off", ch < 1); $("[data-spc]").classList.toggle("ready", ch >= 1);
    } else if (ph === "result") {
      wasAlive = true; const place = s.places ? s.places[C.uid] : undefined;
      if (picking) { show("pick"); grid(taken, seat >= 0 ? seat : null); $("[data-ready]").textContent = "Done"; $("[data-ready]").disabled = !st.monkey; return; }
      if (place === undefined) { show("watch"); $("[data-w-h]").textContent = s.winner ? s.winner + " wins!" : "Draw!"; $("[data-w-s]").textContent = "Next round soon."; $("[data-ready2]").textContent = st.rd ? "You're in next round ✓" : "Play next round"; return; }
      show("result"); const m = $("[data-medal]"); m.textContent = place || "="; m.className = "medal" + (place === 1 ? " g" : place === 3 ? " b" : "");
      $("[data-res-h]").textContent = place === 1 ? "You won!" : place === 0 ? "A draw!" : `${["", "", "Second", "Third", "Fourth", "Fifth", "Sixth"][place]} place`;
      const sv = (s.stats || {})[C.uid] || {}; $("[data-stats]").innerHTML = [["Knockouts", sv.kos || 0], ["Crates smashed", sv.crates || 0], ["Wins tonight", (s.wins || {})[C.uid] || 0]].map(([a, b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join("");
      $("[data-sit2]").textContent = st.rd ? "Sit out next round" : "Play next round";
    }
  }

  window.BlastPhone = {
    render(app, ctx) {
      C = ctx;
      if (orig === null) { const a = ctx.me && ctx.me.avatar; orig = typeof a === "string" && !a.includes("|") ? a : ""; }
      if (!root) { build(); if (app) app.innerHTML = ""; lt = performance.now(); raf = requestAnimationFrame(loop); loadMB(ctx.base).then(() => { gridKey = ""; update(); }).catch(() => {}); }
      // a phone that comes back mid-game picks up where it was
      const mine = ctx.me && typeof ctx.me.avatar === "string" && ctx.me.avatar.includes("|") ? ctx.me.avatar.split("|") : null;
      if (mine && !lastSent) { st.monkey = st.monkey || mine[0]; st.bombs = +mine[2] || 0; st.det = +mine[3] || 0; st.sp = +mine[4] || 0; st.rd = mine[5] === "1" ? 1 : 0; }
      if (!lastSent) send();
      update();
    },
    off(ctx) {
      if (!root) return; cancelAnimationFrame(raf); root.remove(); root = null; gridKey = ""; lastPhase = ""; picking = false; st.rd = 0; st.ix = st.iy = 0;
      const c = ctx || C; if (c && orig) Promise.resolve(c.send(orig)).catch(() => {}); orig = null; lastSent = ""; C = null;
      try { if (lock) lock.release(); } catch (e) {}
    },
    get active() { return !!root; },
  };
})();
