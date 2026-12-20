/* Monkey Blast in Pip (the projector). The game itself lives in blast/ (monkey.js, engine.js, game.js, world.js,
   gizmo.js, show.js) and is only loaded when someone opens it, so the rest of Pip stays quick.
   It reaches the rest of Pip only through BlastPip.init({...}), like the other games. */
(function () {
  "use strict";
  const FILES = ["monkey.js?v=2", "engine.js?v=4", "game.js?v=6", "world.js?v=2", "gizmo.js?v=1", "show.js?v=1"];
  let G = null, loading = null, on = false, playersCb = null, err = "";
  function script(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("load " + src)); document.head.appendChild(s); }); }
  function load() {
    if (window.BlastShow) return Promise.resolve();
    if (!loading) {
      if (!document.getElementById("game")) { const cv = document.createElement("canvas"); cv.id = "game"; cv.width = 1280; cv.height = 720; cv.style.display = "none"; cv.setAttribute("aria-label", "Monkey Blast round"); document.body.appendChild(cv); }
      loading = FILES.reduce((p, f) => p.then(() => script("blast/" + f)), Promise.resolve()).catch(e => { loading = null; throw e; });
    }
    return loading;
  }
  const host = {
    onPlayers(cb) { playersCb = cb; cb(G.players()); },
    setState(o) { if (G.liveCode()) G.hostSetState(o); },
    kick(id) { if (window.Live && G.liveCode()) Live.host.kick(id); },
    join() { const c = G.liveCode(); return c ? {code: c, url: G.joinURL(c)} : null; },
    award(uid, n) { if (G.liveCode()) G.awardPlayer(uid, n); },
    exit,
  };
  async function launch() {
    err = ""; const btn = document.getElementById("mbGo"); if (btn) { btn.disabled = true; btn.textContent = "Loading…"; }
    try {
      if (!G.liveCode()) { try { await G.goLive(); } catch (e) {} }
      await load();
      try { if (document.documentElement.requestFullscreen && !document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch (e) {}
      document.getElementById("game").style.display = "";
      if (window.Sound) Sound.scene(null);
      BlastShow.mount(document.body, host, {look: "midnight"}); on = true;
    } catch (e) { err = "Monkey Blast didn't load. Check the connection and try again."; G.rerender(); }
  }
  function exit() {
    if (!on) return; on = false; playersCb = null;
    try { BlastShow.unmount(); } catch (e) {}
    if (G.liveCode()) G.hostSetState({phase: "lobby", game: null});
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    if (window.Sound) Sound.scene("focus");
    G.rerender();
  }
  function render(root) {
    G.setKey(null);
    const live = !!G.liveCode(), n = Object.values(G.players() || {}).filter(p => p && p.online !== false).length;
    root.innerHTML = `<div class="mb-launch">
      <div class="mb-art"><img src="img/monkey-blast/banner.webp" alt="Monkey Blast"></div>
      <div class="mb-side">
        <h2>Monkey Blast</h2>
        <p>An arena battle on the board for two to six players. Everyone picks a monkey on their phone, which becomes the controller. Drop bombs, smash crates, grab power-ups and be the last monkey standing.</p>
        <ol><li>Phones join Pip as usual${live ? ` with the code <b>${G.esc(G.liveCode())}</b>` : ""}.</li><li>Each player picks a monkey and taps <b>I'm ready</b>.</li><li>Gizmo spins the Arena-o-Matic and the round begins.</li></ol>
        <p class="hint">${live ? `${n} phone${n === 1 ? "" : "s"} connected. Computer monkeys fill any empty spots.` : "Starting it opens a live session so phones can join."} Esc steps back, and <b>Back to Pip</b> is in the top corner.</p>
        ${err ? `<p class="hint" style="color:#C0392B">${G.esc(err)}</p>` : ""}
        <button type="button" class="btn primary" id="mbGo">Start Monkey Blast</button>
      </div></div>`;
    document.getElementById("mbGo").onclick = launch;
  }
  const CSS = `.mb-launch{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:28px;align-items:center;max-width:1100px;margin:24px auto}
.mb-art{border-radius:18px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.18);aspect-ratio:16/9;background:#0A1226}
.mb-art img{width:100%;height:100%;object-fit:cover;display:block}
.mb-side h2{margin:0 0 8px;font-size:34px}.mb-side ol{padding-left:20px;line-height:1.7}.mb-side .btn{margin-top:10px;font-size:18px;padding:12px 22px}
@media(max-width:860px){.mb-launch{grid-template-columns:1fr}}`;
  window.BlastPip = {
    init(g) { G = g; if (!document.getElementById("mb-launch-css")) { const s = document.createElement("style"); s.id = "mb-launch-css"; s.textContent = CSS; document.head.appendChild(s); } },
    render, onPlayers(p) { if (on && playersCb) playersCb(p || {}); }, get on() { return on; }, launch,
  };
})();
