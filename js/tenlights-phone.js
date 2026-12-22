/* Pip · Ten Lights on a phone (loaded by join.html; the projector side is js/tenlights.js).
   The phone that ticks (the host's, or the checking team's) sees the ten answers and taps the ones the team gets.
   Everyone else just watches the board.
   Ticks go to answers/<uid>/<askKey> a few at a time ("3+", "3-", "c7", "end"); the projector applies them and then
   moves askKey on, so the database's one-answer-per-key rule holds. Taps made while a batch is on its way wait for
   the next key, and show straight away on this phone. */
(function () {
  "use strict";
  const RAIN = ["#FF4D6D", "#FF7A45", "#FFA733", "#FFD23F", "#B5E655", "#4CD68A", "#34C6C9", "#4BA3FF", "#7C7CFF", "#C47CFF"];
  const P = {queue: [], sent: {}, gid: "", endArm: 0, tick: null, c: null};
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  function full(on) {
    document.body.classList.toggle("tlp-on", on);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) { if (!m.dataset.paper) m.dataset.paper = m.content; m.content = on ? "#0C1030" : m.dataset.paper; }
    if (!on) { clearInterval(P.tick); P.tick = null; }
  }
  /* The mask as this phone sees it: the projector's, plus taps not yet applied. */
  function mask(st) {
    const m = String(st.mask || "0000000000").split("").map(x => x === "1");
    const apply = op => { const r = /^(\d)([+-])$/.exec(op); if (r) m[+r[1]] = r[2] === "+"; };
    Object.keys(P.sent).forEach(k => { if (k === st.askKey) P.sent[k].forEach(apply); });
    P.queue.forEach(apply);
    return m;
  }
  function flush(c) {
    const st = c.S.state, k = st && st.askKey, mine = c.S.answers || {};
    if (!k || !P.queue.length || P.sent[k] || mine[k] != null) return;
    const ops = P.queue.splice(0, 8);
    P.sent[k] = ops;
    c.Live.player.answer(k, ops.join(",")).catch(() => { delete P.sent[k]; P.queue = ops.concat(P.queue); });
  }
  function send(c, op) {
    // a later tap on the same answer replaces an earlier one still waiting
    const r = /^(\d)[+-]$/.exec(op);
    if (r) P.queue = P.queue.filter(x => !x.startsWith(r[1]));
    P.queue.push(op); flush(c); c.render();
  }
  const fmt = ms => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function render(app, c) {
    P.c = c;
    const S = c.S, st = S.state, esc = c.esc, uid = c.Live.uid;
    full(true);
    if (st.gid !== P.gid) { P.gid = st.gid; P.queue = []; P.sent = {}; }
    Object.keys(P.sent).forEach(k => { if (k !== st.askKey) delete P.sent[k]; });   // the projector has moved on: those ticks are in
    flush(c);
    const chk = (st.chk || []).includes(uid), team = `<b style="color:${esc(st.col || "#FFE08A")}">${esc(st.team || "")}</b>`;
    let body;
    const rdy = st.rdy && st.rdy === uid && st.phase === "ready";
    if (rdy) body = `<div class="tlp-box"><span class="tlp-logo">TEN LIGHTS</span><p>${team}, you're up next.</p><p class="mu">Get your team together, then tap Ready to bring up your category.</p><button type="button" class="tlp-ready ${P.readySent === st.askKey ? "sent" : ""}" id="tlpReady" ${P.readySent === st.askKey ? "disabled" : ""}>${P.readySent === st.askKey ? "Starting…" : "We're ready"}</button></div>`;
    else if (st.phase === "show" && st.own === uid && !chk) {
      const can = st.pass && !st.passed && st.passEnds, sent = P.passSent === st.askKey;
      body = `<div class="tlp-box"><span class="tlp-logo">TEN LIGHTS</span><p class="mu">${team}, your category</p><h1 class="tlp-cat">${esc(st.cat || "")}</h1>
        ${can ? `<button type="button" class="tlp-pass on" id="tlpPass" ${sent ? "disabled" : ""}><span class="sw"><i></i></span><span><b>${sent ? "Passing…" : "Use your pass"}</b><small>Swap for a new category. One pass a game.</small></span></button>`
          : `<div class="tlp-pass"><span class="sw"><i></i></span><span><b>${st.passed ? "Pass used" : st.pass ? "Pass" : "Pass used"}</b><small>${st.passed ? "Here's your new category." : st.pass ? "Still yours for later." : "You've used your pass this game."}</small></span></div>`}</div>`;
    }
    else if (st.phase === "wait" || !st.team) body = `<div class="tlp-box"><span class="tlp-logo">TEN LIGHTS</span><p>Watch the board.</p></div>`;
    else if (!chk) body = `<div class="tlp-box"><span class="tlp-logo">TEN LIGHTS</span><p>${team} ${st.phase === "ready" || st.phase === "show" ? "are up next" : "are answering"}.</p><p class="mu">Watch the board.</p></div>`;
    else if (st.phase === "ready") body = `<div class="tlp-box"><span class="tlp-logo">TEN LIGHTS</span><p>${team} are up next.</p><p class="mu">You're marking their answers. The ten answers appear here as soon as their category goes up.</p></div>`;
    else if (st.phase === "show") body = `<div class="tlp-head"><span>${team} · you're marking</span></div><p class="tlp-ask big">You can begin marking when the timer starts.</p><h1 class="tlp-cat">${esc(st.cat || "")}</h1>${st.src ? `<p class="tlp-src">${esc(st.src)}</p>` : ""}
        <div class="tlp-list pre">${(st.ans || []).map((a, i) => `<div class="tlp-row" style="--c:${RAIN[i]}"><i></i><span>${esc(a)}</span></div>`).join("")}</div>`;
    else if (st.phase === "call") {
      body = `<div class="tlp-head"><span>Call it · ${team}</span></div><h1 class="tlp-cat">${esc(st.cat || "")}</h1>${st.src ? `<p class="tlp-src">${esc(st.src)}</p>` : ""}
        <p class="tlp-ask">${st.call ? `They called <b>${st.call}</b>` : "How many do they say they'll get?"}</p>
        <div class="tlp-nums">${Array.from({length: 10}, (_, i) => `<button type="button" data-call="${i + 1}" class="${st.call === i + 1 ? "on" : ""}" ${st.call ? "disabled" : ""}>${i + 1}</button>`).join("")}</div>`;
    } else {
      const m = mask(st), n = m.filter(Boolean).length, done = st.phase === "done";
      const clock = done ? "" : st.endsAt ? `<b class="tlp-clock" id="tlpClock">${fmt(st.endsAt - Date.now())}</b>` : st.paused ? `<b class="tlp-clock">Paused</b>` : "";
      body = `<div class="tlp-head"><span>${team} · ${done ? (st.ended === "hit" ? "called it" : "time's up") : "you tick"}</span>${clock}</div>
        <h1 class="tlp-cat">${esc(st.cat || "")}</h1>${st.src ? `<p class="tlp-src">${esc(st.src)}</p>` : ""}
        <div class="tlp-list">${(st.ans || []).map((a, i) => `<button type="button" class="tlp-row ${m[i] ? "on" : ""}" data-t="${i}" style="--c:${RAIN[i]}"><i></i><span>${esc(a)}</span></button>`).join("")}</div>
        <div class="tlp-foot"><span class="tlp-n"><b>${n}</b>${st.call ? `/${st.call} called` : " lit"}</span>${done ? `<span class="mu">${st.ended === "hit" ? "They reached their call. Turn over." : "Tick any they got at the buzzer."}</span>` : `<button type="button" class="tlp-end ${st.paused ? "arm" : ""}" id="tlpPause">${st.paused ? "Carry on" : "Pause"}</button>`}</div>`;
    }
    app.innerHTML = `<div class="tlp">${body}</div>`;
    app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const i = +b.dataset.t, m = mask(S.state); vib(m[i] ? 20 : [30, 30, 60]); send(c, `${i}${m[i] ? "-" : "+"}`); });
    app.querySelectorAll("[data-call]").forEach(b => b.onclick = () => { vib(40); send(c, "c" + b.dataset.call); });
    const r = app.querySelector("#tlpReady");
    if (r) r.onclick = () => { vib(40); P.readySent = st.askKey; send(c, "ready"); };
    const pz = app.querySelector("#tlpPause");
    if (pz) pz.onclick = () => { vib(30); send(c, "pause"); };
    const ps = app.querySelector("#tlpPass");
    if (ps) ps.onclick = () => { vib([30, 40, 30]); P.passSent = st.askKey; send(c, "pass"); };
    clearInterval(P.tick); P.tick = null;
    if (st.phase === "play" && st.endsAt && chk) P.tick = setInterval(() => { const el = document.getElementById("tlpClock"); if (!el) return; el.textContent = fmt(st.endsAt - Date.now()); el.classList.toggle("low", st.endsAt - Date.now() <= 10000); }, 250);
  }
  window.TenLightsPhone = {render, off: () => full(false)};
})();
