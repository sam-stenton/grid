/* Monkey Blast · Gizmo's one-off moves.
   Gizmo is the only monkey who lives in the world around the game: at the workbench on the title screen, writing
   names on the chalkboard, teaching on the blueprint and working the Arena-o-Matic. These moves are his alone, so they
   are added to the rig here rather than in monkey.js. Hand targets are relative to the shoulder (y down);
   x is screen-right in the front view and forward in the side view. */
(function () {
  "use strict";
  const {ANIM, H} = MB, {A, ease, lerp, steps, eob, bump, TAU} = H;
  const clamp = u => Math.max(0, Math.min(1, u));

  /* at the bench, front view, standing behind it: the left hand steadies the bomb, the right taps at it with a wrench.
     Every few taps he stops to look closer. r.ev.tap counts the hits so the scene can throw sparks off the bench. */
  ANIM.tinker = (p, t, r) => {
    ANIM.idle(p, t, r); p.x = 0;
    const P = .62, k = Math.floor(t / P), u = (t % P) / P, rest = k % 6 === 5;
    p.aL = {x: -30, y: 42 + Math.sin(t * 2) * 1.5, h: "open", st: 1.08};
    p.eye.ly = .85; p.eye.lx = -.05; p.hy = 4; p.tilt = -.03; p.brow.l = .32; p.brow.r = .18; p.brow.lift = 0;
    if (rest) {   // a closer look: lean in, squint, a little nod
      const w = Math.sin(u * Math.PI); p.aR = {x: 22, y: 30, h: "fist"}; p.aR.prop = {k: "wrench", a: -.6, s: 1};
      p.hy = 8 * w; p.lean = .05 * w; p.eye.type = u > .3 && u < .8 ? "squeeze" : "n"; p.mouth = {type: "smirk"}; return;
    }
    // wind up slowly, strike fast, a small bounce off the metal
    const up = u < .62 ? ease(u / .62) : 1 - eob(clamp((u - .62) / .12)) * 1, y = lerp(36, -30, Math.max(0, Math.min(1.08, up)));
    p.aR = {x: 14 + 6 * up, y, h: "fist"}; p.aR.prop = {k: "wrench", a: -1.1 - .5 * up, s: 1};
    p.snap = u > .6 && u < .7 ? 1 : 0;
    const hit = u > .7 && u < .8; p.mouth = {type: hit ? "grit" : "smirk"}; p.sy = 1 - (hit ? .02 : 0); p.y = hit ? 1.5 : 0;
    if (u > .72 && r.ev.tap !== k) { r.ev.tap = k; r.tapped = (r.tapped || 0) + 1;
      for (let i = 0; i < 7; i++) r.fx.add({k: "spark", x: 10 + Math.random() * 8, y: -88, vx: (Math.random() - .5) * 260, vy: -80 - Math.random() * 180, g: 520, life: .35 + Math.random() * .2, b: false}); }
  };

  /* lift the bomb off the bench, turn it in the light, a pleased nod, put it back. 3.6 s. The scene hides the bench bomb
     while p.bomb is in his hands. */
  ANIM.inspect = (p, t, r) => {
    ANIM.idle(p, t, r); p.x = 0;
    const u = clamp(t / 3.6), lift = ease(clamp(u / .2)) * (1 - ease(clamp((u - .84) / .14)));
    const rot = u > .22 && u < .8 ? Math.sin((u - .22) / .58 * Math.PI * 2) * .6 : 0;
    p.aR = {x: lerp(-10, 92, lift), y: lerp(40, -26, lift), h: "hold", st: lerp(1, 1.5, lift)}; p.bomb = {at: "R", rot};
    p.aL = {x: -30, y: 44, h: "open", st: 1.08};
    p.eye.lx = lerp(-.05, .95, lift); p.eye.ly = lerp(.85, -.2, lift); p.hy = lerp(4, -1, lift); p.tilt = .07 * lift;
    if (u > .28 && u < .56) { p.eye.l = 0; p.brow.l = -.2; p.brow.r = .25; p.brow.lift = 6; p.mouth = {type: "o"}; }   // one eye shut, the other on the fuse
    else if (u > .56 && u < .82) { const n = Math.sin((u - .56) / .26 * Math.PI * 4); p.hy = 1 + 4 * n; p.eye.type = "happy"; p.mouth = {type: "grin"}; p.brow.lift = 5; }
    else { p.mouth = {type: "smirk"}; p.brow.l = .2; }
    p.done = u >= 1;
  };

  /* wipe the brow with the back of a glove, then push the goggles up. 2.2 s */
  ANIM.phew = (p, t, r) => {
    ANIM.idle(p, t, r);
    const u = clamp(t / 2.2), a = bump(u, 0, .55), b = bump(u, .5, 1);
    if (u < .52) { const sw = ease(clamp((u - .12) / .3)); A(p, "aR", ease(clamp(u / .15)) * (1 - ease(clamp((u - .42) / .1))), lerp(14, -44, sw), -122, "open", 1.35); p.eye.type = "closed"; p.mouth = {type: "o"}; p.brow.lift = 6; p.hy = -2 * a; }
    else { A(p, "aL", b, -34, -196, "open", 1.7); A(p, "aR", b, 34, -196, "open", 1.7); p.mouth = {type: "grin"}; p.brow.lift = 4 + 4 * b; p.hy = -3 * b; p.y = -4 * b; }
    p.armsFront = true; p.done = u >= 1;
  };

  /* an unhurried walk, in the side view (set r.view = "side" and r.face). The feet are planted, so move the body at
     walkSpeed(scale) pixels a second to keep them from sliding. */
  const WALK = .74;
  ANIM.walk = (p, t, r) => { ANIM.runS(p, t * WALK, r); p.lean *= .35; p.crouch *= .55; p.y *= .6; p.mouth = {type: "smirk"}; p.brow.lift = 2; p.tailAmp = .8;
    p.aL.y += 6; p.aR.y += 6; };
  MB.walkSpeed = s => 52 / (.4 * .48) * WALK * s;

  /* writing on the chalkboard: side view facing it, the right arm up at the board, small loops of chalk. r.writeY
     (-1 high .. 1 low) picks the line. Chalk dust falls from the hand. */
  ANIM.write = (p, t, r) => {
    ANIM.idle(p, t, r); p.x = 0;
    const ly = r.writeY || 0, w = t * 13, sx = Math.sin(w) * 5, sy = Math.cos(w * .5) * 4;
    p.aR = {x: 92 + sx, y: (r.writeDY != null ? r.writeDY : -44 + ly * 26) + sy, h: "fist", st: 1.6};
    if (r.shuffle) steps(p, t * 16, 5); p.aL = {x: -6, y: 50, h: "fist"};
    p.eye.lx = 1; p.eye.ly = .1 + ly * .3; p.mouth = {type: Math.sin(t * 2) > .6 ? "o" : "smirk"}; p.brow.l = .25; p.tilt = .03;
    p.lean = .05; p.hx = 3;
    if (Math.random() < .25) r.fx.add({k: "dust", x: 96, y: -150 + ly * 22, vx: (Math.random() - .5) * 20, vy: 40, r: 2.5, life: .5, b: false});
  };

  /* hanging from the lever's knob: both hands up together, legs dangling and kicking a little. */
  ANIM.hang = (p, t, r) => {
    ANIM.idle(p, t, r); p.x = 0;
    const sw = Math.sin(t * 5); p.aR = {x: 46, y: -178, h: "open", st: 1.85}; p.aL = {x: -78 + 10 * sw, y: -40 + 16 * sw, h: "open", st: 1.4}; p.armsFront = true;
    const k = Math.sin(t * 9);
    p.lL = {x: -18, y: -8 - 6 * Math.max(0, k), b: 14, r: -.15}; p.lR = {x: 18, y: -8 - 6 * Math.max(0, -k), b: 14, r: .15};
    p.sy = 1.05; p.sx = .97; p.crouch = 0; p.hy = 3; p.eye.type = "squeeze"; p.mouth = {type: "grit"}; p.brow.l = p.brow.r = .3; p.tail = t * 4; p.tailAmp = 1.4;
  };

  /* getting ready to jump: crouch with the arms back */
  ANIM.crouch = (p, t, r) => { ANIM.idle(p, t, r); const e = ease(clamp(t / .35)); p.crouch = 22 * e; p.sy = 1 - .06 * e; p.y = 0;
    p.aL = {x: -40, y: 40, h: "fist"}; p.aR = {x: 40, y: 40, h: "fist"}; p.eye.ly = -.8; p.eye.lx = -.5; p.mouth = {type: "grit"}; p.brow.l = p.brow.r = .35; p.hy = -2; };

  /* in the air on the way up, reaching for the knob */
  ANIM.leap = (p, t, r) => { ANIM.idle(p, t, r); p.x = 0; p.aR = {x: 52, y: -172, h: "open", st: 1.85}; p.aL = {x: -70, y: -60, h: "open", st: 1.4}; p.armsFront = true;
    p.lL = {x: -22, y: -16, b: 18, r: -.2}; p.lR = {x: 20, y: -4, b: 6, r: .1}; p.sy = 1.06; p.sx = .96; p.eye.ly = -1; p.eye.lx = -.6; p.mouth = {type: "o"}; p.brow.lift = 8; p.ears = 3; };

  /* landing: squash, then straighten, dust off the hands */
  ANIM.land = (p, t, r) => {
    ANIM.idle(p, t, r); const u = clamp(t / 1.4);
    if (u < .2) { const v = u / .2; p.crouch = 20 * (1 - v); p.sy = .9 + .1 * v; p.sx = 1.06 - .06 * v; p.eye.type = "squeeze"; p.mouth = {type: "grit"};
      if (!r.ev.land) { r.ev.land = 1; r.fx.add({k: "dust", x: -40, y: -4, vx: -80, vy: -14, r: 14, life: .5}); r.fx.add({k: "dust", x: 40, y: -4, vx: 80, vy: -14, r: 14, life: .5}); } }
    else { const v = (u - .2) / .8, cl = Math.abs(Math.sin(v * Math.PI * 3)); A(p, "aL", bump(v, 0, 1), 26 - 8 * cl, 20, "open"); A(p, "aR", bump(v, 0, 1), -26 + 8 * cl, 20, "open");
      p.mouth = {type: "grin"}; p.eye.ly = .4; p.brow.lift = 3; }
    p.done = u >= 1;
  };

  /* watching the reel spin: head tipped up at the window, bouncing on the toes, fists ready */
  ANIM.watch = (p, t, r) => { ANIM.idle(p, t, r); const b = Math.abs(Math.sin(t * 7));
    p.y = -5 * b; p.eye.ly = -.75; p.eye.lx = -.7; p.hy = -4; p.tilt = -.06; p.aL = {x: -22, y: 30 - 4 * b, h: "fist"}; p.aR = {x: 22, y: 30 - 4 * b, h: "fist"};
    p.mouth = {type: Math.sin(t * 3) > 0 ? "o" : "grit"}; p.brow.l = p.brow.r = -.05; p.brow.lift = 6; };

  /* pointing at something to the left (the machine's window, the blueprint): arm out, a nod */
  ANIM.point = (p, t, r) => { ANIM.idle(p, t, r); const e = eob(clamp(t / .4)); A(p, "aL", e, -86, -46, "open", 1.45); p.armsFront = true;
    p.eye.lx = -.9; p.eye.ly = -.3; p.mouth = {type: "grin"}; p.brow.lift = 5; p.hy = Math.sin(t * 6) * 1.5; p.tilt = -.05; };

  /* the hand that ends up on a target: rig.lastPose keeps the last drawn pose, so a scene can line a hand up with a
     thing in the world (the lever's knob) */
  const Rig = MB.Rig, pose = Rig.prototype.pose;
  Rig.prototype.pose = function () { const p = pose.call(this); this.lastPose = p; return p; };
})();
