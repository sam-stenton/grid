/* Monkey Blast prototype · how the board and the phones talk.
   Normally this goes through Pip's live connection (js/live.js, Firebase). Each phone sends its controller as one
   short string on its own player entry ("monkey|move|bombs"), so no database rule changes are needed.
   Add ?local to both pages to test in one browser without Firebase: the tabs talk through a BroadcastChannel. */
(function () {
  "use strict";
  const LOCAL = /[?&]local(=|&|$)/.test(location.search);
  const rid = () => Math.random().toString(36).slice(2, 10);

  /* ---------- local test transport ---------- */
  function localNet() {
    const bc = new BroadcastChannel("mb-local");
    const host = {
      code: null, players: {}, state: null, _pcb: null,
      async create() {
        this.code = "TEST";
        bc.onmessage = e => {
          const m = e.data; if (!m || m.code !== this.code) return;
          if (m.t === "join") { this.players[m.id] = {name: m.name, online: true, avatar: ""}; this._emit(); bc.postMessage({t: "state", code: this.code, state: this.state}); }
          else if (m.t === "av" && this.players[m.id]) { this.players[m.id].avatar = m.avatar; this._emit(); }
          else if (m.t === "bye" && this.players[m.id]) { this.players[m.id].online = false; this._emit(); }
        };
        return this.code;
      },
      _emit() { if (this._pcb) this._pcb(JSON.parse(JSON.stringify(this.players))); bc.postMessage({t: "players", code: this.code, players: this.players}); },
      onPlayers(cb) { this._pcb = cb; cb({...this.players}); },
      setState(s) { this.state = s; bc.postMessage({t: "state", code: this.code, state: s}); return Promise.resolve(); },
      kick(id) { delete this.players[id]; this._emit(); return Promise.resolve(); },
      end() { return Promise.resolve(); },
    };
    const pad = {
      id: rid(), code: null, _s: null, _m: null,
      async join(code, name) {
        this.code = String(code || "").toUpperCase();
        bc.onmessage = e => {
          const m = e.data; if (!m || m.code !== this.code) return;
          if (m.t === "state" && this._s) this._s(m.state);
          if (m.t === "players" && this._m) this._m(m.players[this.id] || null);
        };
        bc.postMessage({t: "join", code: this.code, id: this.id, name});
        addEventListener("pagehide", () => bc.postMessage({t: "bye", code: this.code, id: this.id}));
        return this.id;
      },
      send(s) { bc.postMessage({t: "av", code: this.code, id: this.id, avatar: s}); return Promise.resolve(); },
      onState(cb) { this._s = cb; },
      onMe(cb) { this._m = cb; },
    };
    return {local: true, ready: Promise.resolve(), host, pad};
  }

  /* ---------- the real thing: Pip's live connection ---------- */
  function liveNet() {
    const L = window.Live;
    const host = {
      get code() { return L.host.code; },
      create(prefer) { return L.host.create(prefer); },
      onPlayers(cb) { L.host.onPlayers(cb); },
      setState(s) { return L.host.setState(s); },
      kick(id) { return L.host.kick(id); },
      end() { return L.host.end(); },
    };
    const pad = {
      get id() { return L.uid; },
      join(code, name) { return L.player.join(code, name); },
      send(s) { return L.player.setAvatar(s); },
      onState(cb) { L.player.onState(cb); },
      onMe(cb) { L.player.onMe(cb); },
    };
    return {local: false, get ready() { return L.start(); }, host, pad};
  }

  window.BlastNet = LOCAL ? localNet() : liveNet();
  window.BlastNet.LOCAL = LOCAL;
  /* the controller string: "monkey|move|bombs|detonates|specials". move is 0..8 = (x+1)*3+(y+1), so 4 means "standing still";
     the other three are press counters, so a press is never lost or repeated */
  window.BlastNet.encode = (monkey, ix, iy, bombs, det, sp) => `${monkey}|${(ix + 1) * 3 + (iy + 1)}|${bombs % 1000}|${det % 100}|${sp % 100}`;
  window.BlastNet.decode = s => {
    const [m, d, b, r, x] = String(s || "").split("|"), n = parseInt(d, 10), ok = n >= 0 && n <= 8;
    return {monkey: m || "", ix: ok ? Math.floor(n / 3) - 1 : 0, iy: ok ? (n % 3) - 1 : 0, bombs: +b || 0, det: +r || 0, sp: +x || 0};
  };
})();
