/* The Grid · Quiz on a phone (loaded by join.html; the projector side is js/quiz.js)
   Waiting → four shape buttons → "Locked in" (the first answer counts, no changing) → right or wrong, points, rank and streak.
   The phone only sends which shape was pressed (0–3) to answers/<uid>/<askKey>. The projector times and scores it. */
(function () {
  "use strict";
  const SHAPES = [
    {name: "Triangle", hex: "#FF6B5B", d: "M12 3.2L21.6 19.8H2.4Z"},
    {name: "Diamond", hex: "#2E9BF0", d: "M12 2.2L21.8 12L12 21.8L2.2 12Z"},
    {name: "Circle", hex: "#F5A524", d: "M12 2.8a9.2 9.2 0 1 0 .01 0Z"},
    {name: "Square", hex: "#1FB57F", d: "M3.8 3.8H20.2V20.2H3.8Z"},
  ];
  const P = {pending: {}, shown: {}, here: {}, flash: null};
  const glyph = (i, cls = "qp-g") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[i].d}"/></svg>`;
  const TICK = `<svg class="qp-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const CROSS = `<svg class="qp-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>`;
  const thousands = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el, to, ms) {
    if (!el) return;
    if (reduce() || !to) { el.textContent = "+" + thousands(to); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = "+" + thousands(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function render(app, c) {
    const S = c.S, st = S.state, uid = c.Live.uid, me = st.res && st.res[uid], mine = S.answers || {};
    const ord = c.ordinal, esc = c.esc, nPlayers = st.res ? Object.keys(st.res).length : 0;
    const tie = me && st.res && Object.values(st.res).filter(r => r.rk === me.rk).length > 1;
    const place = me ? (tie ? "=" : "") + ord(me.rk) : "";
    const qline = `<p class="qp-q">Question <b>${st.qn}</b> of ${st.total}</p>`;
    let body = "";
    document.body.classList.remove("qp-ok", "qp-no");
    if (st.phase === "ready" && st.askKey && !P.here[st.askKey]) {      // check in, so the projector knows this phone is awake
      P.here[st.askKey] = true; c.Live.player.answer(st.askKey, "here").catch(() => {});
    }
    if (st.phase === "ready") {
      body = `<div class="qp-box"><span class="label">Question ${st.qn} of ${st.total}</span><span class="qp-big">Get ready</span><p class="sub">Read the question on the board. The shapes appear in a moment.</p><div class="wait" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
    } else if (st.phase === "question") {
      const k = st.askKey, picked = mine[k] != null ? mine[k] : P.pending[k];
      if (picked != null && SHAPES[picked]) {
        body = `${qline}<div class="qp-box qp-locked" style="--qc:${SHAPES[picked].hex}">${glyph(picked, "qp-g big")}<span class="qp-big">Locked in</span><p class="sub">${mine[k] != null ? "Waiting for the others…" : "Sending…"}</p></div>`;
      } else {
        const n = Math.max(2, Math.min(4, st.n || 4));
        body = `${qline}<div class="qp-pad n${n}">${SHAPES.slice(0, n).map((s, i) => `<button type="button" class="qp-btn" data-pick="${i}" style="--qc:${s.hex}" aria-label="${s.name}">${glyph(i)}</button>`).join("")}</div>
          <p class="flash ${P.flash ? "bad" : "tip"}">${P.flash ? esc(P.flash) : "Tap the shape of your answer. Your first tap counts."}</p>`;
      }
    } else if (st.phase === "reveal") {
      const key = st.gameId + ":" + st.qn, first = !P.shown[key];
      P.shown[key] = true;
      if (!me) body = `${qline}<div class="qp-box"><span class="qp-big">Watch the board</span><p class="sub">You'll play from the next question.</p></div>`;
      else {
        const ok = me.ok === 1, none = me.a < 0, right = st.right;
        document.body.classList.add(ok ? "qp-ok" : "qp-no");
        body = `<div class="qp-res ${ok ? "ok" : "no"} ${first ? "anim" : ""}">
          ${ok ? TICK : CROSS}
          <span class="qp-verdict">${ok ? "Correct!" : none ? "No answer" : "Not this time"}</span>
          <span class="qp-pts mono" id="qpPts">${first && ok ? "+0" : "+" + thousands(me.pts)}</span>
          ${!ok && right != null && SHAPES[right] ? `<span class="qp-was" style="--qc:${SHAPES[right].hex}">The answer was ${glyph(right, "qp-g inline")} ${SHAPES[right].name.toLowerCase()}</span>` : ""}
          <span class="qp-rank">${place} of ${nPlayers}${me.st >= 2 ? ` · <b>${me.st} in a row</b>` : ""}</span>
        </div>`;
        if (first && ok) { setTimeout(() => countUp(document.getElementById("qpPts"), me.pts, 900), 250); try { navigator.vibrate && navigator.vibrate([60, 40, 120]); } catch (e) {} }
      }
    } else if (st.phase === "board") {
      body = me ? `<div class="qp-box ${me.rk <= 3 && me.tot > 0 ? "top" : ""}"><span class="label">${st.final ? "Final leaderboard" : `After question ${st.qn} of ${st.total}`}</span>
          <span class="qp-place mono">${place}</span><p class="sub">of ${nPlayers} · <b class="mono">${thousands(me.tot)}</b> points</p>
          ${me.st >= 2 ? `<p class="qp-streak">${me.st} in a row</p>` : ""}</div>`
        : `<div class="qp-box"><span class="qp-big">Leaderboard</span><p class="sub">Watch the board.</p></div>`;
    } else if (st.phase === "podium") {
      body = `<div class="qp-box"><span class="label">The podium</span><span class="qp-big">Eyes on the board…</span><div class="wait" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
    } else if (st.phase === "over") {
      const top = me && me.rk <= 3 && me.tot > 0;
      body = me ? `<div class="qp-box ${top ? "top" : ""}"><span class="label">Quiz over</span><span class="qp-place mono">${place}</span>
          <p class="sub">with <b class="mono">${thousands(me.tot)}</b> points · ${me.nr} of ${st.total} right${me.best >= 2 ? ` · best streak ${me.best}` : ""}</p>
          ${top ? `<p class="qp-streak">+${4 - me.rk} on the scoreboard</p>` : ""}</div>`
        : `<div class="qp-box"><span class="qp-big">Quiz over</span><p class="sub">Thanks for playing.</p></div>`;
    }
    app.innerHTML = c.top() + body;
    app.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => pick(+b.dataset.pick, c));
  }
  function pick(i, c) {
    const st = c.S.state, k = st && st.askKey; if (!k || P.pending[k] != null) return;
    P.pending[k] = i; P.flash = null; c.render();
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
    c.Live.player.answer(k, i).catch(() => {
      delete P.pending[k];
      const still = c.S.state && c.S.state.askKey === k;
      if (still && c.S.answers && c.S.answers[k] != null) return c.render();        // it did arrive (a retry after a blip)
      P.flash = still ? "That didn't send. Tap again." : "Too late: answers had closed.";
      c.render();
    });
  }
  window.QuizPhone = {render};
})();
