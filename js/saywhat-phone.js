/* Pip · Say What? answer screen (loaded by join.html; the projector side is js/saywhat.js).
   Shows the real phrase to the team that's marking, on a phone, a laptop or a second TV's browser. Each tap is sent as
   answers/<uid>/<askKey>; the projector applies the first one and moves askKey on. */
(function () {
  "use strict";
  const P = {sent: "", tick: null};
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const clock = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function full(on) {
    document.body.classList.toggle("swp-on", on);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m && on && m.content !== "#34164F") { m.dataset.swPaper = m.content; m.content = "#34164F"; }
    if (m && !on && m.dataset.swPaper) { m.content = m.dataset.swPaper; delete m.dataset.swPaper; }
    if (!on) { clearInterval(P.tick); P.tick = null; }
  }
  function render(app, c) {
    const st = c.S.state, esc = c.esc, chk = st.chk ? Object.values(st.chk) : [], mine = chk.includes(c.Live.uid);
    full(true); clearInterval(P.tick); P.tick = null;
    const busy = P.sent === st.askKey, dis = busy ? "disabled" : "";
    const who = `<b style="color:${esc(st.col || "#fff")}">${esc(st.team || "")}</b>`, mk = `<b style="color:${esc(st.mkCol || "#fff")}">${esc(st.mk || "")}</b>`;
    const box = (a, b, btn = "") => `<div class="swp-box"><span class="swp-logo">Say What?</span><p>${a}</p>${b ? `<p class="mu">${b}</p>` : ""}${btn}</div>`;
    let h;
    if (st.phase === "ready") h = !mine ? box(`${who}, you're guessing`, "Look at the main screen.")
      : box(st.shared ? `Hand this screen to ${mk}` : "You've got the answers", `${who} are guessing. Keep this hidden from them.`, `<button type="button" class="swp-b go" data-op="go" ${dis}>Start turn</button>`);
    else if (st.phase === "play" && mine) {
      const paused = !st.endsAt;
      h = `<div class="swp-head"><span>${who} · ${st.got || 0}</span><b class="swp-clock" id="swpClock">${paused ? "Paused" : clock(st.endsAt - Date.now())}</b></div>
        <div class="swp-main"><small>${esc(st.see || "")}</small><h1>${esc(st.real || "")}</h1><div class="swp-hint"><p>${esc(st.hint || "")}</p><button type="button" class="swp-b h" data-op="hint" ${st.hinted || paused || busy ? "disabled" : ""}>${st.hinted ? "Hint is on the TV" : "Show hint on the TV"}</button></div></div>
        <div class="swp-foot"><button type="button" class="swp-b" data-op="skip" ${paused ? "disabled" : dis}>Skip</button><button type="button" class="swp-b go" data-op="got" ${paused ? "disabled" : dis}>Got it</button></div>`;
      if (!paused) P.tick = setInterval(() => { const el = document.getElementById("swpClock"); if (!el) return; const ms = st.endsAt - Date.now(); el.textContent = clock(ms); el.classList.toggle("low", ms <= 10000); }, 200);
    } else h = st.phase === "play" ? box(`${who}, you're guessing`, "Look at the main screen.") : box("Look at the main screen", "");
    app.innerHTML = `<div class="swp">${h}</div>`;
    app.querySelectorAll("[data-op]").forEach(b => b.onclick = () => {
      if (P.sent === st.askKey) return;
      P.sent = st.askKey; vib(b.dataset.op === "got" ? [30, 30, 60] : 25);
      app.querySelectorAll("[data-op]").forEach(x => { x.disabled = true; });
      c.Live.player.answer(st.askKey, b.dataset.op).catch(() => { P.sent = ""; c.render(); });
    });
  }
  window.SayWhatPhone = {render, off: () => { if (document.body.classList.contains("swp-on")) full(false); }};
})();
