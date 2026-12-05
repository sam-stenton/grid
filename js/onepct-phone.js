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
    const lvTxt = `The ${st.lv}% question`;
    const isIn = me && me.s === "in";
    const tag = !me ? `<span class="op-tag watch">Watching</span>` : isIn ? `<span class="op-tag in">Still in</span>${me.p ? `<span class="op-tag used">Pass used</span>` : `<span class="op-tag pass">Pass ready</span>`}`
      : `<span class="op-tag out">${me.s === "late" ? "Joined late" : "Out"} · playing for fun</span>`;
    const head = st.phase === "intro" ? "" : `<div class="op-head"><span class="op-lv">${st.lv ? lvTxt : esc(st.title || "Only the Few")}</span><span class="op-tags">${tag}</span></div>`;
    let body = "";
    document.body.classList.remove("op-good", "op-bad");
    if (st.phase === "intro") {
      body = `<div class="op-box"><span class="op-kick">${esc(st.title || "")} · 15 questions</span><span class="op-title">Only the Few</span>
        <p>Get one wrong and you're out. You have <b>one pass</b> to skip a question you can't answer (not the last one).</p><div class="wait" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
    } else if (st.phase === "level") {
      body = `<div class="op-box">${clock(st.lv)}<p class="op-big">One that ${st.lv}% of people should get right.</p></div>`;
    } else if (st.phase === "question" || st.phase === "locked") {
      const k = st.askKey, sent = k ? (mine[k] != null ? mine[k] : P.pending[k]) : null;
      if (st.phase === "locked" || sent != null) {
        const txt = sent === "~pass" ? "Pass used" : sent != null ? shown(st, sent) : "No answer";
        body = `<div class="op-box ${sent === "~pass" ? "passd" : "lockd"}"><span class="op-kick">${st.phase === "locked" ? "Answers are in" : mine[k] != null ? "Locked in" : "Sending…"}</span>
          <span class="op-ans">${esc(txt)}</span><p>${sent === "~pass" ? "You're safe this time. Watch the board." : st.phase === "locked" ? "Watch the board for the answer." : "Waiting for the others…"}</p></div>`;
      } else body = input(st, me, esc);
    } else if (st.phase === "reveal") {
      const r = me ? me.r : null, wentNow = me && me.s === "out" && me.o === st.n - 1, fun = me && !wentNow && me.s !== "in";
      if (!me) body = `<div class="op-box"><span class="op-kick">The answer</span><span class="op-ans">${esc(st.ans || "")}</span><p>You'll play along from the next question.</p></div>`;
      else if (fun) body = `<div class="op-box"><span class="op-kick">For fun</span><span class="op-verdict">${r === "ok" ? "You'd have got it" : r === "none" ? "No answer" : "Not this one"}</span><p>The answer: <b>${esc(st.ans || "")}</b></p></div>`;
      else {
        const good = me.s === "in", pass = r === "pass";
        document.body.classList.add(good ? "op-good" : "op-bad");
        body = `<div class="op-res ${good ? (pass ? "pass" : "ok") : "no"}">
          <span class="op-verdict">${pass ? "Passed" : good ? "Still in!" : r === "none" ? "No answer" : "You're out"}</span>
          <p>${pass ? "Your pass kept you safe." : good ? `${me.g} right so far.` : `The answer was <b>${esc(st.ans || "")}</b>.`}</p>
          ${!good && me.a ? `<p class="small">You said ${esc(me.a)}</p>` : ""}
          ${!good ? `<p class="small">Keep answering for fun.</p>` : ""}</div>`;
        const key = st.gameId + st.n; if (!P.shown || P.shown !== key) { P.shown = key; vib(good ? [40, 40, 90] : [200]); }
      }
    } else if (st.phase === "end") {
      const won = me && me.s === "in";
      body = `<div class="op-box ${won ? "won" : ""}"><span class="op-kick">${won ? "You're one of the few" : "Game over"}</span>
        <span class="op-title">${won ? "You made it!" : me ? `${me.g} right` : "Thanks for watching"}</span>
        <p>${won ? "All the way to the 1% question." : me && me.g ? `You reached the ${[90, 80, 70, 60, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 1][me.g - 1]}% question.` : "Watch the board."}</p></div>`;
    } else body = `<div class="op-box"><span class="op-title">Only the Few</span><p>Watch the board.</p></div>`;
    app.innerHTML = c.top() + `<div class="op-wrap">${head}${body}</div>`;
    wire(app, c);
  }
  function shown(st, v) {
    if (typeof v === "number" && st.kind === "mc" && st.opts) return `${"ABCD"[v]} · ${st.opts[v]}`;
    return String(v);
  }
  function input(st, me, esc) {
    const k = st.askKey, canPass = me && me.s === "in" && !me.p && st.passOK;
    const pass = canPass ? `<button type="button" class="op-pass ${P.passArm === k ? "arm" : ""}" data-pass="1">${P.passArm === k ? "Tap again to use your pass" : "Use my pass"}</button>` : "";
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
  window.OnePctPhone = {render};
})();
