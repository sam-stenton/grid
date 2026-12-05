/* Pip · Only the Few on a phone (loaded by join.html; the projector side is js/onepct.js).
   Get ready → the level → answer (letter buttons, a typed word or a number) or use your one pass → locked in → the
   reveal: still in, out, or safe with a pass. Players who are out keep answering for fun.
   The phone sends one value to answers/<uid>/<askKey>; the projector marks it. */
(function () {
  "use strict";
  const P = {pending: {}, draft: {}, passArm: null, flash: null};
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  function clock(pct) {
    let dots = "";
    for (let k = 0; k < 30; k++) { const a = (-90 - k * 12) * Math.PI / 180; dots += `<circle cx="${(100 + 84 * Math.cos(a)).toFixed(1)}" cy="${(100 + 84 * Math.sin(a)).toFixed(1)}" r="5.2"/>`; }
    return `<svg viewBox="0 0 200 200" class="op-clock"><g>${dots}</g><text x="100" y="114" text-anchor="middle">${pct}<tspan dy="-22" dx="2" font-size="26">%</tspan></text></svg>`;
  }
  function render(app, c) {
    const S = c.S, st = S.state, esc = c.esc, uid = c.Live.uid, me = st.res && st.res[uid], mine = S.answers || {};
    full(true);
    const club = me && me.c, worth = st.worth || 1;
    const tag = !me ? `<span class="op-tag watch">Watching</span>` : club ? `<span class="op-tag in">In the club</span>${me.p ? `<span class="op-tag used">Pass used</span>` : `<span class="op-tag pass">Pass ready</span>`}`
      : `<span class="op-tag crowd">In the crowd</span>`;
    const score = me ? `<span class="op-score">This game <b>${me.t || 0}</b></span>` : "";
    const head = st.phase === "intro" ? "" : `<div class="op-head"><span class="op-lv">${st.lv ? `The ${st.lv}% question` : esc(st.title || "Only the Few")}</span><span class="op-tags">${tag}${score}</span></div>`;
    let body = "";
    document.body.classList.remove("op-good", "op-bad");
    if (st.phase === "intro") {
      body = `<div class="op-box"><span class="op-kick">${esc(st.title || "")} · 15 questions</span><span class="op-title">Only the Few</span>
        <p>Stay <b>in the club</b> with no wrong answers and the points climb, up to <b>10 for the 1%</b>. One slip and you join the crowd, still scoring 1 for every right answer.</p><p>You have <b>one pass</b>: it keeps you in the club but scores nothing.</p><div class="wait" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
    } else if (st.phase === "level") {
      body = `<div class="op-box">${clock(st.lv)}<p class="op-big">One that ${st.lv}% of people should get right.</p>
        <p class="op-worth"><span>${worth >= 10 ? "The jackpot: <b>10 points</b> if you're still in the club" : `Worth <b>${worth}</b> in the club · 1 in the crowd`}</span></p></div>`;
    } else if (st.phase === "question" || st.phase === "locked") {
      const k = st.askKey, sent = k ? (mine[k] != null ? mine[k] : P.pending[k]) : P.last;
      if (st.phase === "locked" || sent != null) {
        const txt = sent === "~pass" ? "Pass used" : sent != null ? shown(st, sent) : "No answer";
        const kick = st.drum ? "Here comes the answer…" : st.phase === "locked" ? "Answers are in" : mine[k] != null ? "Locked in" : "Sending…";
        body = `<div class="op-box ${sent === "~pass" ? "passd" : "lockd"} ${st.drum ? "drum" : ""}"><span class="op-kick">${kick}</span>
          <span class="op-ans">${esc(txt)}</span><p>${sent === "~pass" ? "You're safe in the club this time." : st.phase === "locked" ? "Watch the board." : "Waiting for the others…"}</p></div>`;
      } else body = `<div class="op-worth top"><span>${club ? (worth >= 10 ? "Jackpot: <b>10 points</b> if you're right" : `Worth <b>${worth}</b> to you`) : "Worth <b>1</b> to you"}</span></div>` + input(st, me, esc);
      if (k && sent != null) P.last = sent;
    } else if (st.phase === "reveal") {
      if (!me) body = `<div class="op-box"><span class="op-kick">The answer</span><span class="op-ans">${esc(st.ans || "")}</span><p>You'll join in from the next question.</p></div>`;
      else {
        const m = me.m, was = me.w, cls = m === "pass" ? "pass" : m === "ok" ? "ok" : was ? "no" : "miss";
        const big = m === "pass" ? "Passed" : m === "ok" ? (was ? "Still in the club" : "Right!") : was ? "You've left the club" : m === "none" ? "No answer" : "Not this one";
        const sub = m === "pass" ? "Your pass kept you in the club." : m === "ok" ? `<b class="plus">+${me.g}</b>` : was ? "You're in the crowd now: 1 point for every right answer from here." : `The answer was <b>${esc(st.ans || "")}</b>.`;
        if (m !== "ok" && m !== "pass") document.body.classList.add("op-bad"); else document.body.classList.add("op-good");
        body = `<div class="op-res ${cls}"><span class="op-verdict">${big}</span><p>${sub}</p>
          ${m !== "ok" && was ? `<p class="small">The answer was <b>${esc(st.ans || "")}</b>${me.a ? ` · you said ${esc(me.a)}` : ""}</p>` : ""}
          <p class="small">${me.t || 0} ${me.t === 1 ? "point" : "points"} so far</p></div>`;
        const key = st.gameId + st.n + m; if (P.shown !== key) { P.shown = key; vib(m === "ok" || m === "pass" ? [40, 40, 90] : [200]); }
      }
    } else if (st.phase === "end") {
      const won = me && me.c;
      body = `<div class="op-box ${won ? "won" : ""}"><span class="op-kick">${won ? "You're one of the few" : "That's the 1%"}</span>
        <span class="op-title">${me ? `${me.t || 0} points` : "Thanks for watching"}</span>
        <p>${won ? "You stayed in the club all the way to the end." : me ? "Watch the board for the final scores." : ""}</p></div>`;
    } else body = `<div class="op-box"><span class="op-title">Only the Few</span><p>Watch the board.</p></div>`;
    app.innerHTML = c.top() + `<div class="op-wrap">${head}${body}</div>`;
    wire(app, c);
  }
  /* In the game the whole phone goes midnight navy, browser bar included, then back to Pip's paper after. */
  function full(on) {
    document.body.classList.toggle("op-on", on);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) { if (!m.dataset.paper) m.dataset.paper = m.content; m.content = on ? "#0D1024" : m.dataset.paper; }
  }
  function shown(st, v) {
    if (typeof v === "number" && st.kind === "mc" && st.opts) return `${"ABCD"[v]} · ${st.opts[v]}`;
    return String(v);
  }
  function input(st, me, esc) {
    const k = st.askKey, canPass = me && me.c && !me.p && st.passOK;
    const pass = canPass ? `<button type="button" class="op-pass ${P.passArm === k ? "arm" : ""}" data-pass="1"><span class="pi" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 3l7 3v6c0 4.2-2.9 7.7-7 9-4.1-1.3-7-4.8-7-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="pt"><b>${P.passArm === k ? "Tap again to pass" : "Use my pass"}</b><small>${P.passArm === k ? "You'll stay in the club, scoring 0" : "Skip this one and stay in the club"}</small></span></button>` : "";
    const flash = P.flash ? `<p class="op-flash">${esc(P.flash)}</p>` : "";
    if (st.kind === "mc") {
      const n = (st.opts || []).length;
      return `<div class="op-mc n${n}">${(st.opts || []).map((o, i) => `<button type="button" data-pick="${i}"><b>${"ABCD"[i]}</b><span>${esc(o)}</span></button>`).join("")}</div>${flash}${pass}`;
    }
    const num = st.kind === "num";
    return `<form class="op-type" id="opF" autocomplete="off"><label for="opIn">${num ? "Your answer (a number)" : "Your answer"}</label>
      <input id="opIn" ${num ? 'inputmode="numeric" pattern="[0-9]*"' : 'autocapitalize="characters" spellcheck="false" autocorrect="off"'} maxlength="${num ? 9 : 30}" value="${esc(P.draft[k] || "")}" placeholder="${num ? "0" : "Type it here"}">
      <button type="submit" class="go">Lock it in</button></form>${flash}${pass}`;
  }
  function send(c, v) {
    const st = c.S.state, k = st && st.askKey;
    if (!k || P.pending[k] != null) return;
    P.pending[k] = v; P.flash = null; P.passArm = null; c.render(); vib(30);
    c.Live.player.answer(k, v).catch(() => {
      delete P.pending[k];
      const still = c.S.state && c.S.state.askKey === k;
      if (still && c.S.answers && c.S.answers[k] != null) return c.render();
      P.flash = still ? "That didn't send. Try again." : "Too late: answers had closed.";
      c.render();
    });
  }
  function wire(app, c) {
    const st = c.S.state, k = st.askKey;
    app.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => send(c, +b.dataset.pick));
    const pb = app.querySelector("[data-pass]");
    if (pb) pb.onclick = () => { if (P.passArm === k) send(c, "~pass"); else { P.passArm = k; c.render(); setTimeout(() => { if (P.passArm === k) { P.passArm = null; c.render(); } }, 4000); } };
    const f = app.querySelector("#opF"), inp = app.querySelector("#opIn");
    if (inp) {
      inp.oninput = () => { P.draft[k] = inp.value; };
      if (P.focus === k) { inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} }
      inp.onfocus = () => { P.focus = k; };
    }
    if (f) f.onsubmit = e => {
      e.preventDefault();
      const raw = inp.value.trim();
      if (!raw) { P.flash = "Type an answer first."; return c.render(); }
      if (st.kind === "num") { const n = Number(raw.replace(/[, ]/g, "")); if (!isFinite(n)) { P.flash = "Numbers only, please."; return c.render(); } send(c, n); }
      else send(c, raw.toUpperCase().slice(0, 40));
      P.focus = null;
    };
  }
  window.OnePctPhone = {render, off: () => full(false)};
})();
