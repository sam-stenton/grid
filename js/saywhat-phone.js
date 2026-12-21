/* Pip · Say What? answer screen (loaded by join.html; the projector side is js/saywhat.js, the mouth is js/saywhat-mouth.js).
   Shows the real phrase to the team that's marking, on a phone, a laptop or a second TV's browser. Each tap is sent as
   answers/<uid>/<askKey>; the projector applies the first one and moves askKey on. */
(function () {
  "use strict";
  const P = {sent: "", tick: null}, BG = {pale: "#FFD2CC", dark: "#33050F", red: "#E5233F"};
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const clock = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const place = n => ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth"][n] || "Next";
  function full(look) {
    document.body.classList.toggle("swp-on", !!look);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m && look) { if (!m.dataset.swPaper) m.dataset.swPaper = m.content; m.content = BG[look]; }
    if (m && !look && m.dataset.swPaper) { m.content = m.dataset.swPaper; delete m.dataset.swPaper; }
    if (!look) { clearInterval(P.tick); P.tick = null; }
  }
  /* The mouth on a phone: shut while the team hides the answers, open to say hello, grinning at the end. */
  const LIPS = {cx: 195, cy: 100, w: 330, ht: 52, hb: 64, iw: 282, it: 2, ib: 4, r: .3, s: 12, bow: 11, th: 0, tg: 0};
  const FACE = {
    shut: [LIPS, 0], open: [{...LIPS, ht: 88, hb: 108, it: 56, ib: 72, r: .4, s: 4, th: 18, tg: 26}, 0],
    grin: [{...LIPS, ht: 76, hb: 104, it: 36, ib: 72, r: .4, s: 22, bow: 10, th: 34, tg: 18}, 4],
    wide: [{...LIPS, w: 1200, ht: 600, hb: 600, iw: 352, it: 90, ib: 98, r: .6, s: 0, bow: 12, th: 24, tg: 26}, 0],
    time: [{...LIPS, w: 1200, ht: 700, hb: 700, iw: 310, s: 22}, 0],
  };
  const face = (k, text = "") => `<div class="swp-face ${k}">${window.SayWhatMouth.svg(FACE[k][0], FACE[k][1], "0 0 390 210")}${text ? `<b>${text}</b>` : ""}</div>`;
  function render(app, c) {
    const st = c.S.state, esc = c.esc, uid = c.Live.uid, mine = (st.chk ? Object.values(st.chk) : []).includes(uid);
    const tms = st.teams || {}, own = tms.of ? tms.of[uid] : null, myName = own != null && tms.names ? tms.names[own] : "";
    const busy = P.sent === st.askKey, team = esc(st.team || "");
    clearInterval(P.tick); P.tick = null;
    const box = (...parts) => `<div class="swp-box">${parts.join("")}</div>`, btn = (op, label, cls, off) => `<button type="button" class="swp-b ${cls}" data-op="${op}" ${off ? "disabled" : ""}>${label}</button>`;
    let look = "pale", h;
    if (st.phase === "ready" && mine) h = box(`<h1>${st.shared ? `Hand this to ${esc(st.mk || "")}` : "You've got the answers"}</h1>`, face("shut"), `<p>${team} ${/s$/i.test(st.team || "") ? "are" : "is"} guessing.<br>Keep this screen hidden.</p>`, btn("go", "Start their turn", "go", busy));
    else if (st.phase === "play" && mine) {
      look = "dark";
      const off = !st.endsAt || busy, left = st.hints || 0;
      h = `<div class="swp-head"><span><i style="background:${esc(st.col || "#fff")}"></i>${team} · ${st.got || 0}</span><b id="swpClock">${clock(st.endsAt ? st.endsAt - Date.now() : st.left || 0)}</b></div>
        <div class="swp-main ${st.rev === 2 ? "got" : ""}"><p>${esc(st.see || "")}</p><h1 class="${(st.real || "").length > 20 ? "s" : (st.real || "").length > 11 ? "m" : ""}">${esc(st.real || "")}</h1></div>
        <div class="swp-keys">${btn("hint", `<span>${esc(st.hint || "")}</span>${st.hinted ? "Hint is on the TV" : left ? `Send hint, ${left} left` : "No hints left"}`, `hint ${st.hinted ? "sent" : ""}`, off || st.hinted || !left)}
          ${btn("skip", "Pass", "pass", off || !st.pass)}${btn("got", !st.endsAt && !st.rev ? "Paused" : "Got it", "got", off)}</div>`;
      if (st.endsAt && !busy) P.tick = setInterval(() => { const el = document.getElementById("swpClock"); if (!el) return; const ms = st.endsAt - Date.now(); el.textContent = clock(ms); el.classList.toggle("low", ms <= 10000); }, 200);
    } else if (st.phase === "play" || st.phase === "ready") { look = "red"; h = box(`<p>${myName && myName !== st.team ? `${team}'s turn` : `Your turn, ${team}`}</p>`, face("wide", myName && myName !== st.team ? "Watch<br>the TV" : "Eyes up,<br>shout it out")); }
    else if (st.phase === "time") { look = "red"; h = box("<h1 class=\"big\">Time!</h1>", face("time")); }
    else if (st.phase === "done") {
      const me = own != null && st.rank ? st.rank[own] : null;
      h = box(face("grin"), `<h1>${me ? `${place(me.p)} place` : "That's the game"}</h1>`, me ? `<p>${esc(myName)}, ${me.s} ${me.s === 1 ? "phrase" : "phrases"}</p>` : "");
    } else h = box(face("open", "Say What?"), `<p>${myName ? `You're in, ${esc(myName)}.` : "You're in."}<br>Watch the TV.</p>`);
    full(look);
    app.innerHTML = `<div class="swp ${look}">${h}</div>`;
    app.querySelectorAll("[data-op]").forEach(b => b.onclick = () => {
      if (P.sent === st.askKey) return;
      P.sent = st.askKey; vib(b.dataset.op === "got" ? [30, 30, 60] : 25); clearInterval(P.tick); P.tick = null;
      app.querySelectorAll("[data-op]").forEach(x => { x.disabled = true; });
      c.Live.player.answer(st.askKey, b.dataset.op).catch(() => { P.sent = ""; c.render(); });
    });
  }
  window.SayWhatPhone = {render, off: () => { if (document.body.classList.contains("swp-on")) full(""); }};
})();
