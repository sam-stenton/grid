/* Monkey Blast · the world behind the screens.
   One clearing in the jungle with three sets side by side, so the camera can travel between them:
     the workshop  (x 0 to 1280)     Gizmo's treehouse lab, where the bombs are made
     the stage     (x 1280 to 2560)  where the monkeys line up and where the winners stand
     the machine   (x 2560 to 3840)  the Arena-o-Matic, which Gizmo built to pick the arena
   Everything is drawn in plain daylight colours and then toned for the chosen look, so the three looks
   share one set of drawings. Lamps and screens are drawn untoned, so they glow. */
(() => {
"use strict";
const OL = "#2A1810", GY = 600, W = 1280, H = 720;
const SETS = {workshop: 640, stage: 1920, machine: 3200};
const LOOKS = {
  dusk:     {key: "dusk", sky: ["#1B1E45", "#4A2A5E", "#D9785A"], sun: "#FFB37A", tint: "#5B3470", amt: .42, haze: "#8A5A86", star: 40},
  midnight: {key: "midnight", sky: ["#070D1F", "#152A55", "#3B6CA8"], sun: "#E8F1FF", tint: "#1F3266", amt: .56, haze: "#3A5888", star: 110},
  jungle:   {key: "jungle", sky: ["#0A2A22", "#11483A", "#3E9A77"], sun: "#E9FFE0", tint: "#184C3B", amt: .5, haze: "#3F7F66", star: 30},
};
let L = LOOKS.dusk, t = 0;
const cache = new Map();
const hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixC = (a, b, k) => { const A = hx(a), B = hx(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
/* a daylight colour, toned for the look, then hazed by distance */
function tone(h, haze = 0) { const k = h + "|" + haze + "|" + L.key; let v = cache.get(k); if (!v) { v = mixC(mixC(h, L.tint, L.amt), L.haze, haze); cache.set(k, v); } return v; }
const rgba = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})`; };
function hash(i, j) { let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; }
const P = {grass: "#5E9E3E", grassD: "#3E7A2C", grassL: "#7DBA50", earth: "#8A6038", earthD: "#5E3F24", bark: "#7A5232", barkD: "#523420", wood: "#B07A45", woodD: "#7E5330", plank: "#C9945A",
  leaf: "#3E8A4A", leafD: "#2A6638", leafL: "#5AAE5C", stone: "#8E9488", brass: "#D4A24C", brassD: "#9C7330", tin: "#8C9AAE", tinD: "#5C6A80", canvas: "#E9DCC0", red: "#D9463E", rope: "#C9A774"};

let c;
const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function ink(w = 3) { c.lineWidth = w; c.strokeStyle = OL; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); }
function fill(col) { c.fillStyle = col; c.fill(); }
function shadow(x, y, rx, ry = 10, a = .35) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = `rgba(10,6,4,${a})`; c.fill(); }
function glow(x, y, r, col, a) { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function cog(cx, cy, r, n, rot, col) {
  c.save(); c.translate(cx, cy); c.rotate(rot); c.beginPath(); const ti = r * .2, w = Math.PI / n * .5;
  for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; const p = (rad, ang) => c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); p(r - ti, a - w * 1.25); p(r, a - w * .7); p(r, a + w * .7); p(r - ti, a + w * 1.25); }
  c.closePath(); fill(col); ink(3); c.beginPath(); c.arc(0, 0, r * .34, 0, 7); fill(tone(P.brassD)); ink(2.5); c.restore();
}

/* ---------- sky and far layers ---------- */
function sky(sunX) {
  const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, L.sky[0]); g.addColorStop(.6, L.sky[1]); g.addColorStop(1, L.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < L.star; i++) { const h = hash(i, 5), a = .2 + .35 * Math.sin(t * (1 + h % 4 * .5) + i); c.fillStyle = `rgba(255,248,235,${a})`; const s = h % 3 ? 1.6 : 2.6; c.fillRect(h % W, (h >>> 11) % 300, s, s); }
  const sx = sunX, sy = 400; glow(sx, sy, 420, L.sun, .35);
  c.beginPath(); c.arc(sx, sy, 46, 0, 7); c.fillStyle = rgba(L.sun, .9); c.fill();
  // long soft clouds across the sun
  for (let i = 0; i < 4; i++) { const y = 300 + i * 34, x = ((i * 410 + t * (4 + i)) % 1700) - 300; c.fillStyle = rgba(L.sky[1], .55); rr(x, y, 360 + i * 60, 16, 8); c.fill(); }
}
function ridge(base, amp, seed, col, x0, x1) {
  c.beginPath(); c.moveTo(x0, H + 400); c.lineTo(x0, base);
  for (let x = x0; x <= x1; x += 40) { const y = base - amp * (.5 + .3 * Math.sin(x * .004 + seed) + .2 * Math.sin(x * .011 + seed * 3)); c.lineTo(x, y); }
  c.lineTo(x1, H + 400); c.closePath(); c.fillStyle = col; c.fill();
}
function crown(x, y, r, col, colL, seed, line) {
  // a jungle tree crown: a cluster of leaf blobs, lit from above
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + seed, d = r * .55; c.moveTo(x + Math.cos(a) * d + r * .5, y + Math.sin(a) * d * .6); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, r * .5, 0, 7); }
  c.arc(x, y, r * .6, 0, 7); c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = OL; c.stroke(); c.fill(); }
  if (colL) { c.fillStyle = colL; c.beginPath(); for (let i = 0; i < 4; i++) { const a = -Math.PI * .85 + i * .45 + seed * .1; c.moveTo(x + Math.cos(a) * r * .5 + r * .3, y + Math.sin(a) * r * .45); c.arc(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .45, r * .3, 0, 7); } c.fill(); }
}
function farLayer() {
  ridge(470, 150, 1.7, tone("#6E7E8E", .72), -400, 2800);
  // a far tree line, its foot lost in the evening mist
  for (let x = -300; x < 2900; x += 70) { const h = hash(x, 2), y = 470 - h % 40; c.fillStyle = tone(P.leafD, .55); c.fillRect(x - 4, y, 8, 90); crown(x, y, 46 + h % 26, tone(P.leafD, .55), null, h % 7); }
  const m = c.createLinearGradient(0, 440, 0, 540); m.addColorStop(0, rgba(tone("#9FA8B0", .6), 0)); m.addColorStop(1, rgba(tone("#9FA8B0", .6), .9)); c.fillStyle = m; c.fillRect(-400, 440, 3400, 260);
}
function midTree(x, base, s, seed) {
  const tw = 46 * s, top = -60;
  c.beginPath(); c.moveTo(x - tw / 2, top); c.quadraticCurveTo(x - tw * .45, base - 120 * s, x - tw * 1.3, base); c.lineTo(x + tw * 1.3, base); c.quadraticCurveTo(x + tw * .45, base - 120 * s, x + tw / 2, top); c.closePath();
  fill(tone(P.barkD, .32));
  c.strokeStyle = tone("#3A2416", .32); c.lineWidth = 3; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * tw * .22, top + 40); c.quadraticCurveTo(x + k * tw * .3 + 6, base - 200, x + k * tw * .5, base - 10); c.stroke(); }
  crown(x - 40 * s, 40, 120 * s, tone(P.leafD, .3), tone(P.leaf, .3), seed); crown(x + 90 * s, 10, 100 * s, tone(P.leafD, .3), tone(P.leaf, .3), seed + 2);
  c.strokeStyle = tone(P.leafD, .3); c.lineWidth = 4; for (let k = 0; k < 3; k++) { const vx = x - 80 * s + k * 70 * s, len = 140 + hash(seed, k) % 160 + Math.sin(t * .8 + k + seed) * 6; c.beginPath(); c.moveTo(vx, 60); c.quadraticCurveTo(vx + 14, 60 + len / 2, vx + Math.sin(t * .7 + k) * 6, 60 + len); c.stroke(); }
  // ferns at its foot so it stands in the undergrowth
  for (let k = -2; k <= 2; k++) fern(x + k * 34 * s, base + 4, (.55 + (hash(seed, k + 9) % 30) / 100) * s, tone(P.leafD, .3), k < 0 ? -1 : 1);
}
function fern(x, y, s, col, dir = 1) {
  c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .42 * dir + Math.sin(t * 1.2 + x * .01 + i) * .03; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(46 * s, 0, 50 * s, 11 * s, 0, 0, 7); c.fill(); c.restore(); }
}
function midLayer() {
  // the mid-ground floor these trees stand on
  c.fillStyle = tone(P.grassD, .38); c.beginPath(); c.moveTo(-400, 572); for (let x = -400; x <= 3400; x += 60) c.lineTo(x, 566 + Math.sin(x * .02) * 4); c.lineTo(3400, H + 300); c.lineTo(-400, H + 300); c.closePath(); c.fill();
  [[-60, 1.1], [330, .8], [1040, 1.0], [1460, .75], [1880, 1.1], [2330, .85], [2760, 1.05], [3120, .8]].forEach(([x, s], i) => midTree(x, 572, s, i * 3 + 1));
}

/* ---------- the ground the sets stand on ---------- */
function ground(x0, x1) {
  c.beginPath(); c.moveTo(x0, GY - 14); for (let x = x0; x <= x1; x += 24) c.lineTo(x, GY - 14 + Math.sin(x * .05) * 2.5); c.lineTo(x1, H + 500); c.lineTo(x0, H + 500); c.closePath();
  const g = c.createLinearGradient(0, GY - 14, 0, H); g.addColorStop(0, tone(P.grass)); g.addColorStop(.35, tone(P.grassD)); g.addColorStop(1, tone("#2C4E22")); c.fillStyle = g; c.fill();
  c.lineWidth = 3; c.strokeStyle = OL; c.beginPath(); c.moveTo(x0, GY - 14); for (let x = x0; x <= x1; x += 24) c.lineTo(x, GY - 14 + Math.sin(x * .05) * 2.5); c.stroke();
  // a worn earth path through the clearing
  c.fillStyle = tone(P.earth); c.beginPath(); c.moveTo(x0, 650); for (let x = x0; x <= x1; x += 40) c.lineTo(x, 640 + Math.sin(x * .006) * 10); for (let x = x1; x >= x0; x -= 40) c.lineTo(x, 690 + Math.sin(x * .006 + 1) * 8); c.closePath(); c.fill();
  c.fillStyle = tone(P.earthD); for (let x = x0; x < x1; x += 53) { const h = hash(x, 3); if (h % 3) continue; c.beginPath(); c.ellipse(x + h % 40, 652 + h % 30, 9 + h % 6, 4, 0, 0, 7); c.fill(); }
  // grass tufts along the lip and stones scattered on the grass
  c.fillStyle = tone(P.grassL); for (let x = x0; x < x1; x += 31) { const h = hash(x, 4), y = GY - 10 + h % 20; if (h % 2) continue; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 2, y - 12); c.lineTo(x, y - 2); c.lineTo(x + 4, y - 15); c.lineTo(x + 6, y - 1); c.lineTo(x + 9, y - 9); c.lineTo(x + 10, y); c.closePath(); c.fill(); }
  for (let x = x0; x < x1; x += 97) { const h = hash(x, 6); if (h % 3) continue; const y = 615 + h % 90; c.beginPath(); c.ellipse(x, y, 9 + h % 8, 6, 0, 0, 7); fill(tone(P.stone)); ink(2.5); }
}

/* ---------- the workshop: Gizmo's treehouse lab ---------- */
function giantTree(x) {
  c.beginPath(); c.moveTo(x - 92, -80); c.bezierCurveTo(x - 96, 300, x - 110, 520, x - 190, GY); c.lineTo(x + 200, GY); c.bezierCurveTo(x + 120, 520, x + 104, 300, x + 96, -80); c.closePath(); fill(tone(P.bark)); ink(4);
  c.save(); c.clip(); c.strokeStyle = tone(P.barkD); c.lineWidth = 4;
  for (let k = 0; k < 7; k++) { const bx = x - 80 + k * 27; c.beginPath(); c.moveTo(bx, -80); c.bezierCurveTo(bx - 8, 200, bx + 10, 420, bx + (k - 3) * 22, GY); c.stroke(); }
  c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x + 40, -80, 80, 700); c.restore();
  // roots reaching out over the ground
  for (const [dx, len, dir] of [[-150, 90, -1], [-60, 70, -1], [150, 100, 1], [70, 60, 1]]) { c.beginPath(); c.moveTo(x + dx - 20 * dir, GY - 40); c.quadraticCurveTo(x + dx + len * .4 * dir, GY - 30, x + dx + len * dir, GY + 6); c.lineTo(x + dx + len * .5 * dir, GY + 6); c.quadraticCurveTo(x + dx, GY - 6, x + dx - 30 * dir, GY); c.closePath(); fill(tone(P.bark)); ink(3); }
  // a knot hole with a bird's eye view of things
  c.beginPath(); c.ellipse(x - 20, 470, 16, 22, 0, 0, 7); fill(tone("#2E1C10")); ink(3);
  crown(x - 160, -40, 220, tone(P.leafD), tone(P.leaf), 1, 7); crown(x + 170, -70, 200, tone(P.leafD), tone(P.leaf), 4, 7);
}
function planks(x, y, w, h, vertical, col, colD) {
  c.fillStyle = tone(col); c.fillRect(x, y, w, h); c.strokeStyle = tone(colD); c.lineWidth = 2.5; c.beginPath();
  if (vertical) for (let px = x + 26; px < x + w; px += 26) { c.moveTo(px, y); c.lineTo(px, y + h); } else for (let py = y + 18; py < y + h; py += 18) { c.moveTo(x, py); c.lineTo(x + w, py); }
  c.stroke(); c.fillStyle = tone(colD); for (let px = x + 13; px < x + w; px += 26) { c.fillRect(px - 1, y + 5, 2.5, 2.5); c.fillRect(px - 1, y + h - 8, 2.5, 2.5); }
  c.beginPath(); c.rect(x, y, w, h); ink(3);
}
function crate(x, y, s = 1, stencil = true) {
  const w = 70 * s; rr(x, y - w, w, w, 4); fill(tone(P.plank)); ink(3);
  c.strokeStyle = tone(P.woodD); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, y - w + 6); c.lineTo(x + w - 6, y - 6); c.stroke();
  rr(x + 3, y - w + 3, w - 6, 9, 2); fill(tone(P.wood)); ink(2); rr(x + 3, y - 12, w - 6, 9, 2); fill(tone(P.wood)); ink(2);
  if (stencil) { c.save(); c.globalAlpha = .55; c.beginPath(); c.arc(x + w * .5, y - w * .45, w * .16, 0, 7); c.fillStyle = tone("#3A2416"); c.fill(); c.lineWidth = 3; c.strokeStyle = tone("#3A2416"); c.beginPath(); c.moveTo(x + w * .58, y - w * .58); c.quadraticCurveTo(x + w * .66, y - w * .72, x + w * .74, y - w * .68); c.stroke(); c.restore(); }
}
function stringLights(x0, y0, x1, y1, sag, n) {
  c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); c.stroke();
  for (let i = 1; i < n; i++) { const u = i / n, x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * (x0 + x1) / 2 + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (Math.max(y0, y1) + sag) + u * u * y1;
    const on = .75 + .25 * Math.sin(t * 2 + i * 1.7), col = ["#FFD27A", "#FFB35C", "#FFE7A8"][i % 3];
    glow(x, y + 8, 26, col, .35 * on); c.beginPath(); c.ellipse(x, y + 8, 5, 7, 0, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 1.5; c.strokeStyle = OL; c.stroke(); }
}
function workshop(o) {
  const x = 820;
  giantTree(x);
  // stilts and braces under the platform
  for (const sx of [590, 1080]) { c.beginPath(); c.rect(sx - 9, 340, 18, GY - 340); fill(tone(P.woodD)); ink(3); }
  c.strokeStyle = OL; c.lineWidth = 9; c.beginPath(); c.moveTo(600, 470); c.lineTo(720, 352); c.moveTo(1070, 470); c.lineTo(930, 352); c.stroke(); c.strokeStyle = tone(P.woodD); c.lineWidth = 5; c.stroke();
  // the cabin
  planks(640, 168, 360, 166, true, P.wood, P.woodD);
  rr(700, 250, 50, 84, [24, 24, 0, 0]); fill(tone(P.woodD)); ink(3); c.beginPath(); c.arc(738, 296, 3.5, 0, 7); fill(tone(P.brass));
  // windows glow from inside
  const w1 = .85 + .15 * Math.sin(t * 3.1) * Math.sin(t * 1.7);
  glow(890, 240, 120, "#FFC870", .25 * w1);
  c.beginPath(); c.arc(890, 240, 34, 0, 7); c.fillStyle = `rgb(255,${200 + 20 * w1 | 0},120)`; c.fill(); c.lineWidth = 9; c.strokeStyle = tone(P.brass); c.stroke(); ink(3);
  c.beginPath(); c.arc(890, 240, 43, 0, 7); ink(3); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.arc(890 + Math.cos(a) * 38.5, 240 + Math.sin(a) * 38.5, 2.5, 0, 7); fill(tone(P.brassD)); }
  // something is being built in there: a shadow of Gizmo at work
  c.save(); c.beginPath(); c.arc(890, 240, 34, 0, 7); c.clip(); c.fillStyle = "rgba(60,30,20,.55)"; c.beginPath(); c.arc(880 + Math.sin(t * .9) * 6, 262, 20, 0, 7); c.arc(862 + Math.sin(t * .9) * 6, 252, 8, 0, 7); c.arc(898 + Math.sin(t * .9) * 6, 252, 8, 0, 7); c.fill(); c.restore();
  rr(780, 206, 56, 50, 4); fill("#FFCF86"); ink(3); c.beginPath(); c.moveTo(808, 206); c.lineTo(808, 256); c.moveTo(780, 231); c.lineTo(836, 231); ink(3);
  // tin roof, chimney with steam, a dish with a blinking light
  c.beginPath(); c.moveTo(612, 176); c.lineTo(660, 112); c.lineTo(1000, 112); c.lineTo(1030, 176); c.closePath(); fill(tone(P.tin)); ink(3.5);
  c.save(); c.clip(); c.strokeStyle = tone(P.tinD); c.lineWidth = 3; for (let rx = 640; rx < 1040; rx += 18) { c.beginPath(); c.moveTo(rx, 112); c.lineTo(rx - 22, 176); c.stroke(); } c.restore();
  c.beginPath(); c.rect(668, 52, 24, 70); fill(tone(P.tinD)); ink(3); rr(662, 46, 36, 12, 3); fill(tone(P.tin)); ink(3);
  for (let i = 0; i < 6; i++) { const u = (t * .25 + i / 6) % 1; c.beginPath(); c.arc(680 + Math.sin(u * 6 + i) * 10 + u * 30, 40 - u * 150, 10 + u * 26, 0, 7); c.fillStyle = `rgba(235,230,240,${.45 * (1 - u)})`; c.fill(); }
  c.beginPath(); c.moveTo(960, 112); c.lineTo(966, 70); ink(4); c.save(); c.translate(966, 66); c.rotate(-.5 + Math.sin(t * .5) * .15); c.beginPath(); c.ellipse(0, 0, 24, 9, 0, Math.PI, 0); fill(tone(P.tin)); ink(3); c.restore();
  const bl = Math.sin(t * 3) > .2; if (bl) glow(966, 54, 26, "#FF5A4E", .6); c.beginPath(); c.arc(966, 54, 5, 0, 7); c.fillStyle = bl ? "#FF5A4E" : tone("#7A2A24"); c.fill(); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
  // a big cog turning on the cabin wall
  cog(1004, 290, 46, 10, t * .6, tone(P.brass));
  // the platform deck, rail and rope ladder
  planks(560, 332, 560, 24, false, P.plank, P.woodD);
  for (let px = 576; px <= 1104; px += 48) { c.beginPath(); c.rect(px - 4, 300, 8, 32); fill(tone(P.woodD)); ink(2.5); }
  c.strokeStyle = tone(P.rope); c.lineWidth = 4; c.beginPath(); c.moveTo(572, 304); for (let px = 572; px <= 1108; px += 48) c.quadraticCurveTo(px + 24, 314, px + 48, 304); c.stroke();
  for (const lx of [1036, 1068]) { c.strokeStyle = tone(P.rope); c.lineWidth = 4; c.beginPath(); c.moveTo(lx, 356); c.lineTo(lx + (lx > 1050 ? 6 : -2), GY - 4); c.stroke(); }
  for (let ly = 384; ly < GY - 10; ly += 34) { c.beginPath(); c.moveTo(1036 - (ly - 356) * .004, ly); c.lineTo(1068 + (ly - 356) * .025, ly); c.lineWidth = 6; c.strokeStyle = OL; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = tone(P.wood); c.stroke(); }
  // the sign
  c.save(); c.translate(790, 380); c.rotate(-.03 + Math.sin(t * .9) * .012);
  c.strokeStyle = tone(P.rope); c.lineWidth = 3; c.beginPath(); c.moveTo(-100, -24); c.lineTo(-110, 0); c.moveTo(100, -24); c.lineTo(110, 0); c.stroke();
  rr(-150, 0, 300, 56, 8); fill(tone(P.woodD)); ink(3.5); rr(-142, 7, 284, 42, 5); c.lineWidth = 2; c.strokeStyle = rgba(tone(P.canvas), .4); c.stroke();
  c.font = '30px "Lilita One"'; c.textAlign = "center"; c.fillStyle = tone(P.canvas); c.fillText("GIZMO'S WORKSHOP", 0, 39); c.restore();
  // string lights from the roof to a pole by the crates
  c.beginPath(); c.rect(1236, 200, 10, GY - 200); fill(tone(P.woodD)); ink(3);
  stringLights(1020, 150, 1241, 206, 60, 9);
  // the workbench, with a bomb half built under a lamp
  const bx = 110, by = 498;
  if (o.atBench) o.atBench(c);   // whoever is working at the bench stands behind it
  shadow(bx + 160, GY + 4, 190, 12);
  for (const lx of [bx + 18, bx + 290]) { c.beginPath(); c.rect(lx, by + 14, 16, GY - by - 14); fill(tone(P.woodD)); ink(3); }
  c.beginPath(); c.rect(bx + 24, 560, 274, 10); fill(tone(P.woodD)); ink(2.5);
  // a front panel with two drawers, so the bench reads as a proper workbench (and hides the legs of whoever works at it)
  c.beginPath(); c.rect(bx + 10, by + 14, 304, 50); fill(tone(P.woodD)); ink(3);
  for (const dx of [bx + 24, bx + 166]) { rr(dx, by + 22, 134, 34, 4); fill(tone(P.plank)); ink(2.5); rr(dx + 52, by + 35, 30, 7, 3.5); fill(tone(P.brass || "#C8963E")); ink(2); }
  rr(bx, by, 324, 18, 3); fill(tone(P.plank)); ink(3.5);
  rr(bx + 30, by - 30, 30, 30, 3); fill(tone(P.tinD)); ink(3); rr(bx + 24, by - 38, 42, 10, 2); fill(tone(P.tin)); ink(2.5);
  c.save(); c.translate(bx + 250, by - 8); c.rotate(.3); rr(-40, -3, 50, 6, 3); fill(tone(P.tin)); ink(2.5); c.beginPath(); c.arc(14, 0, 8, .6, 5.7); ink(4); c.restore();
  c.save(); c.translate(bx + 120, by - 4); c.rotate(-.06); c.fillStyle = "#3B6FA8"; c.fillRect(-36, -6, 80, 8); c.strokeStyle = OL; c.lineWidth = 2; c.strokeRect(-36, -6, 80, 8); c.restore();
  if (o.bench !== false) MB.drawBomb(c, bx + 180, by - 22, .7, true);
  // the bench lamp
  c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.moveTo(bx + 300, by); c.lineTo(bx + 290, by - 90); c.lineTo(bx + 230, by - 120); c.stroke(); c.strokeStyle = tone(P.tinD); c.lineWidth = 3; c.stroke();
  c.save(); c.translate(bx + 222, by - 118); c.rotate(.5); c.beginPath(); c.moveTo(-18, 0); c.lineTo(18, 0); c.lineTo(12, -18); c.lineTo(-12, -18); c.closePath(); fill(tone(P.red)); ink(3); c.restore();
  const lg = c.createLinearGradient(0, by - 110, 0, by); lg.addColorStop(0, "rgba(255,220,150,.42)"); lg.addColorStop(1, "rgba(255,220,150,0)"); c.fillStyle = lg; c.beginPath(); c.moveTo(bx + 214, by - 110); c.lineTo(bx + 230, by - 116); c.lineTo(bx + 250, by); c.lineTo(bx + 120, by); c.closePath(); c.fill();
  // crates and a barrel by the pole
  shadow(1180, GY + 4, 120, 10); crate(1110, GY, 1); crate(1184, GY, 1); crate(1146, GY - 70, 1); crate(1200, GY - 70, .7, false);
  rr(1050, GY - 78, 52, 78, 10); fill(tone("#8B5A33")); ink(3); c.beginPath(); c.moveTo(1050, GY - 58); c.lineTo(1102, GY - 58); c.moveTo(1050, GY - 20); c.lineTo(1102, GY - 20); ink(3);
  fern(500, GY - 2, .9, tone(P.leaf), -1); fern(1300, GY, .8, tone(P.leaf), 1);
}

/* ---------- the stage ---------- */
const SEATX = i => 1416 + i * 202, CANY = 236;
function bamboo(x, y0, y1, w = 16) { c.beginPath(); c.rect(x - w / 2, y0, w, y1 - y0); fill(tone("#C7A86A")); ink(3); for (let y = y0 + 40; y < y1; y += 70) { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); ink(3); } }
function stage(o) {
  // the truss over the stage
  const TY = 150; bamboo(1360, 30, GY); bamboo(2480, 30, GY);
  c.beginPath(); c.rect(1340, TY, 1160, 18); fill(tone("#C7A86A")); ink(3); c.beginPath(); c.rect(1340, TY + 42, 1160, 10); fill(tone("#C7A86A")); ink(2.5);
  c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); for (let x = 1360; x < 2480; x += 40) { c.moveTo(x, TY + 18); c.lineTo(x + 20, TY + 42); c.lineTo(x + 40, TY + 18); } c.stroke();
  // bunting in the team colours
  const TC = ["#F2373F", "#2F7BF5", "#25B85A", "#F7B917", "#9145EA", "#FF7A1C"];
  for (const [x0, x1] of [[1366, 1910], [1930, 2474]]) { c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, TY + 54); c.quadraticCurveTo((x0 + x1) / 2, TY + 118, x1, TY + 54); c.stroke();
    for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, x = x0 + (x1 - x0) * u, y = TY + 54 + 64 * 2 * u * (1 - u), sw = Math.sin(t * 2 + i) * 2; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.lineTo(x + sw, y + 28); c.closePath(); fill(tone(TC[i % 6], .05)); ink(2); } }
  // the sign: wood, painted, with bulbs round the edge
  c.save(); c.translate(1920, 0);
  c.translate(0, -84); for (const px of [-150, 150]) { c.beginPath(); c.rect(px - 7, 210, 14, 30); fill(tone(P.woodD)); ink(3); }
  rr(-200, 112, 400, 104, 14); fill(tone(P.woodD)); ink(4); rr(-188, 124, 376, 80, 8); fill(tone("#3A2416")); ink(2.5);
  for (let i = 0; i < 26; i++) { const p = i / 26, per = 2 * (376 + 80); let d = p * per, bx, by; if (d < 376) { bx = -188 + d; by = 118; } else if ((d -= 376) < 80) { bx = 194; by = 124 + d; } else if ((d -= 80) < 376) { bx = 188 - d; by = 210; } else { d -= 376; bx = -194; by = 204 - d; }
    const on = (Math.floor(t * 6) + i) % 3 !== 0; if (on) glow(bx, by, 14, "#FFD27A", .5); c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fillStyle = on ? "#FFE7A8" : tone("#8A6A3A"); c.fill(); }
  c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 8; c.strokeStyle = OL;
  if (o.sign) { c.font = `${o.sign.length > 14 ? 36 : 44}px "Lilita One"`; c.strokeText(o.sign, 0, 180); c.fillStyle = "#FFE7A8"; c.fillText(o.sign, 0, 180); }
  else { c.font = '44px "Lilita One"'; c.strokeText("MONKEY", -82, 180); c.fillStyle = "#FFF4DC"; c.fillText("MONKEY", -82, 180); c.strokeText("BLAST", 98, 180); c.fillStyle = "#F2373F"; c.fillText("BLAST", 98, 180); }
  c.restore();
  // spotlight cans, one over each seat
  const cans = o.cans || [0, 1, 2, 3, 4, 5].map(SEATX); for (let i = 0; i < cans.length; i++) { const x = cans[i], on = o.lit ? !!o.lit[i] : false; c.save(); c.translate(x, TY + 52); c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(20, 34); c.lineTo(-20, 34); c.closePath(); fill(tone("#3B3F4C")); ink(3);
    c.beginPath(); c.ellipse(0, 34, 20, 6, 0, 0, 7); c.fillStyle = on ? "#FFF1C9" : tone("#22252E"); c.fill(); c.lineWidth = 2.5; c.strokeStyle = OL; c.stroke(); c.restore(); }
  // speaker stacks
  if (!o.noSpeakers) for (const sx of [1392, 2448]) { for (let k = 0; k < 2; k++) { const y = 520 - k * 96; rr(sx - 40, y - 96, 80, 96, 6); fill(tone("#2E3038")); ink(3); const thump = 1 + (o.beat ? .06 * Math.max(0, Math.sin(t * 9)) : 0);
    c.beginPath(); c.arc(sx, y - 56, 24 * thump, 0, 7); fill(tone("#4A4E5A")); ink(3); c.beginPath(); c.arc(sx, y - 56, 9, 0, 7); fill(tone("#22252E")); c.beginPath(); c.arc(sx, y - 18, 8, 0, 7); fill(tone("#4A4E5A")); ink(2); } }
  // the stage itself: a deck on crates
  c.beginPath(); c.moveTo(1336, 520); c.lineTo(2504, 520); c.lineTo(2524, 548); c.lineTo(1316, 548); c.closePath(); fill(tone(P.plank)); ink(3.5);
  c.save(); c.clip(); c.strokeStyle = tone(P.woodD); c.lineWidth = 2; for (let x = 1316; x < 2524; x += 60) { c.beginPath(); c.moveTo(x + 10, 520); c.lineTo(x, 548); c.stroke(); } c.restore();
  planks(1316, 548, 1208, GY + 6 - 548, true, P.wood, P.woodD);
  c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(1316, 548, 1208, 8);
  shadow(1920, GY + 8, 640, 12, .3);
}

/* ---------- the machine: the Arena-o-Matic ---------- */
/* the Arena-o-Matic's lever: pivot, length, and where the knob is for a pull from 0 (up) to 1 (down) */
const LEVER = {x: 3511, y: 402, len: 118, ang: p => .3 + p * 1.6, knob(p) { const a = this.ang(p); return {x: this.x + Math.sin(a) * this.len, y: this.y - Math.cos(a) * this.len}; }};
const WIN = {x: 2990, y: 204, w: 420, h: 262};
function machine(o) {
  const x0 = 2900, x1 = 3500, top = 150;
  shadow(3200, GY + 6, 360, 14);
  // feet
  for (const fx of [2940, 3460]) { rr(fx - 30, GY - 24, 60, 26, 6); fill(tone(P.brassD)); ink(3); }
  // pipes and steam behind
  c.strokeStyle = OL; c.lineWidth = 22; c.beginPath(); c.moveTo(2920, top + 40); c.lineTo(2860, top + 40); c.lineTo(2860, GY); c.stroke(); c.strokeStyle = tone("#B86B3E"); c.lineWidth = 15; c.stroke();
  for (let i = 0; i < 5; i++) { const u = (t * .35 + i / 5) % 1, k = o.spin ? 1.6 : 1; c.beginPath(); c.arc(3420 + u * 40 * k, top - 40 - u * 120 * k, 10 + u * 24, 0, 7); c.fillStyle = `rgba(235,235,245,${.45 * (1 - u)})`; c.fill(); }
  c.beginPath(); c.rect(3404, top - 60, 26, 64); fill(tone(P.tinD)); ink(3);
  // body
  rr(x0, top, x1 - x0, GY - 24 - top, [40, 40, 12, 12]); fill(tone(P.tin)); ink(4);
  c.save(); c.clip(); c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x0, top, x1 - x0, 24); c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(x1 - 70, top, 70, GY); c.restore();
  // brass trims with rivets
  for (const y of [top + 34, GY - 70]) { c.beginPath(); c.rect(x0 + 2, y, x1 - x0 - 4, 12); fill(tone(P.brass)); ink(2.5); for (let rx = x0 + 18; rx < x1; rx += 30) { c.beginPath(); c.arc(rx, y + 6, 2.2, 0, 7); fill(tone(P.brassD)); } }
  // name plate on top
  rr(3060, top - 52, 280, 60, [16, 16, 0, 0]); fill(tone(P.brass)); ink(3.5); rr(3072, top - 42, 256, 44, 10); fill(tone("#3A2416")); ink(2.5);
  c.font = '28px "Lilita One"'; c.textAlign = "center"; c.fillStyle = "#FFD27A"; c.fillText("ARENA-O-MATIC", 3200, top - 10);
  // the window with bulbs round it
  rr(WIN.x - 22, WIN.y - 22, WIN.w + 44, WIN.h + 44, 26); fill(tone(P.brass)); ink(3.5);
  for (let i = 0; i < 22; i++) { const u = i / 22, per = 2 * (WIN.w + 24 + WIN.h + 24); let d = u * per, bx, by; const X0 = WIN.x - 12, Y0 = WIN.y - 12, ww = WIN.w + 24, hh = WIN.h + 24;
    if (d < ww) { bx = X0 + d; by = Y0; } else if ((d -= ww) < hh) { bx = X0 + ww; by = Y0 + d; } else if ((d -= hh) < ww) { bx = X0 + ww - d; by = Y0 + hh; } else { d -= ww; bx = X0; by = Y0 + hh - d; }
    const on = o.spin ? (Math.floor(t * 14) + i) % 4 === 0 : (Math.floor(t * 2) + i) % 2 === 0; if (on) glow(bx, by, 14, "#FFD27A", .55); c.beginPath(); c.arc(bx, by, 4.5, 0, 7); c.fillStyle = on ? "#FFE7A8" : tone("#8A6A3A"); c.fill(); }
  rr(WIN.x, WIN.y, WIN.w, WIN.h, 12); c.fillStyle = "#0E1220"; c.fill();
  if (o.window) { c.save(); rr(WIN.x, WIN.y, WIN.w, WIN.h, 12); c.clip(); o.window(WIN); c.restore(); }
  c.save(); rr(WIN.x, WIN.y, WIN.w, WIN.h, 12); c.clip(); c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); c.moveTo(WIN.x + 40, WIN.y); c.lineTo(WIN.x + 120, WIN.y); c.lineTo(WIN.x + 20, WIN.y + WIN.h); c.lineTo(WIN.x - 60, WIN.y + WIN.h); c.closePath(); c.fill(); c.restore();
  rr(WIN.x, WIN.y, WIN.w, WIN.h, 12); ink(4);
  // the flip board under the window: the arena's name
  rr(3040, 486, 320, 44, 8); fill("#1A1410"); ink(3); c.font = '24px "Lilita One"'; c.textAlign = "center"; c.fillStyle = o.label ? "#FFD27A" : "rgba(255,210,122,.25)"; c.fillText(o.label || "· · ·", 3200, 517);
  // gauges
  for (const [gx, ph] of [[2960, 0], [3440, 1.5]]) { c.beginPath(); c.arc(gx, 508, 26, 0, 7); fill(tone(P.brass)); ink(3); c.beginPath(); c.arc(gx, 508, 18, 0, 7); fill("#F4EBD6"); ink(2);
    const a = -2.4 + (o.spin ? 1.6 + Math.sin(t * 9 + ph) * .9 : .5 + Math.sin(t * .8 + ph) * .2); c.strokeStyle = "#C33"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx, 508); c.lineTo(gx + Math.cos(a) * 14, 508 + Math.sin(a) * 14); c.stroke(); }
  if (o.atLever) o.atLever(c);   // whoever is working the lever is drawn behind it, so the knob sits in their hand
  // the lever
  const pull = o.pull || 0, ang = LEVER.ang(pull);
  rr(3494, 360, 34, 84, 8); fill(tone(P.brassD)); ink(3);
  c.save(); c.translate(LEVER.x, LEVER.y); c.rotate(ang); c.strokeStyle = OL; c.lineWidth = 14; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -LEVER.len + 8); c.stroke(); c.strokeStyle = tone(P.tin); c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(0, -LEVER.len, 20, 0, 7); fill("#E8423A"); ink(3.5); c.beginPath(); c.arc(-6, -LEVER.len - 7, 5.5, 0, 7); c.fillStyle = "rgba(255,255,255,.55)"; c.fill(); c.restore();
  c.beginPath(); c.arc(LEVER.x, LEVER.y, 9, 0, 7); fill(tone(P.brass)); ink(3);
  // cables and spare crates
  c.strokeStyle = OL; c.lineWidth = 7; c.beginPath(); c.moveTo(3480, GY - 90); c.bezierCurveTo(3560, GY - 40, 3600, GY + 10, 3700, GY - 4); c.stroke(); c.strokeStyle = tone("#2C2F38"); c.lineWidth = 4; c.stroke();
  crate(2690, GY, .9); crate(2752, GY, .9, false); crate(2720, GY - 63, .9);
  fern(2620, GY, .8, tone(P.leaf), -1); fern(3790, GY, .9, tone(P.leaf), 1);
}

/* ---------- foreground leaves between the sets ---------- */
function foreground() { [-60, 1340, 1668, 3068, 3396, 4796].forEach((x, i) => fern(x, H + 40, 2.2, tone(P.leafD, 0), i % 2 ? -1 : 1)); }

/* ---------- the camera ---------- */
function layer(cx, cy, z, f, fn) { c.save(); c.translate(W / 2, H / 2); const zf = 1 + (z - 1) * f; c.scale(zf, zf); c.translate(-(cx * f + 640 * (1 - f)), -(cy * f + 360 * (1 - f))); fn(); c.restore(); }
/* draw the world for a camera centred on (cx, cy) at zoom z. o: options for the sets, plus front(): things drawn on the set layer in front */
function draw(ctx, time, cx, cy = 360, z = 1, o = {}) {
  c = ctx; t = time;
  sky(640 + (1920 - cx) * .05);
  layer(cx, cy, z, .2, farLayer);
  layer(cx, cy, z, .55, midLayer);
  layer(cx, cy, z, 1, () => { ground(cx - 900 / z - 300, cx + 900 / z + 300); if (cx < 2200) workshop(o); if (cx > 700 && cx < 3700) stage(o); if (cx > 1900) machine(o); if (o.front) o.front(c); });
  layer(cx, cy, z, 1.35, foreground);
}
/* map a world point on the set layer to the screen, for the same camera */
function toScreen(x, y, cx, cy = 360, z = 1) { return [(x - cx) * z + W / 2, (y - cy) * z + H / 2]; }
window.World = {LEVER, draw, toScreen, SETS, SEATX, WIN, GY, LOOKS, setLook: k => { L = LOOKS[k]; }, look: () => L, tone: (h, hz) => tone(h, hz)};
})();
