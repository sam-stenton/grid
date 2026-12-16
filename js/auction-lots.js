/* Auction House lot bank.
   Each lot type is a template: make(r) picks fresh numbers and returns the lot's text and its payout
   distribution as exact fractions, so E(X) is always worked out, never typed in.
   r is a seeded random source: the same seed always gives the same lot. */
(function () {
'use strict';

/* ---------- exact fractions ---------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const Fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return {n: n / g, d: d / g}; };
const add = (a, b) => Fr(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a, b) => Fr(a.n * b.n, a.d * b.d);
const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
const texF = (f, dec) => dec ? String(+(f.n / f.d).toFixed(4)) : f.d === 1 ? String(f.n) : `${f.n < 0 ? '-' : ''}\\tfrac{${Math.abs(f.n)}}{${f.d}}`;
const fmtNum = x => Number.isInteger(x) ? String(x) : (Math.round(x * 100) / 100).toString();

/* ---------- seeded random ---------- */
function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), pick: arr => arr[Math.floor(next() * arr.length)]};
  return r;
}
/* a prize W for an event of probability p, so that E(X) = W·p is a whole number between lo and hi */
function prize(r, p, lo = 8, hi = 40, cap = 300) {
  const opts = [];
  for (let e = lo; e <= hi; e++) { const w = e * p.d / p.n; if (Number.isInteger(w) && w <= cap && w > e) opts.push(w); }
  if (opts.length) return r.pick(opts);
  return Math.max(10, Math.round(r.int(lo, hi) * p.d / p.n / 5) * 5);
}
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const w = n => words[n] || String(n);
const sumWays = t => 6 - Math.abs(t - 7);                 // ways to make total t with two dice


/* ---------- playing it out: dice, coins and cards for the lots that show them ---------- */
const d6 = () => 1 + Math.floor(Math.random() * 6);
const flip = () => Math.random() < .5 ? 'H' : 'T';
const flips = n => Array.from({length: n}, flip);
const words3 = c => c.map(f => f === 'H' ? 'heads' : 'tails').join(', ').replace(/, ([^,]*)$/, ' and $1');
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['\u2660', '\u2665', '\u2666', '\u2663'];
const RNAME = {A: 'ace', J: 'jack', Q: 'queen', K: 'king'}, SNAME = {'\u2660': 'spades', '\u2665': 'hearts', '\u2666': 'diamonds', '\u2663': 'clubs'};
function deal(n, out = []) {                       // n different cards from a full deck, leaving out the cards named in out
  const deck = []; SUITS.forEach(s => RANKS.forEach((r, i) => { if (!out.includes(r + s)) deck.push({r, s, v: i + 1, name: `the ${RNAME[r] || r} of ${SNAME[s]}`}); }));
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck.slice(0, n);
}

/* ---------- topics ---------- */
const TOPICS = {
  dice: 'Dice', coins: 'Coins', cards: 'Cards', wheels: 'Wheels', pegs: 'Plinko', bags: 'Bags and draws',
  fair: 'Fairground', sport: 'Sport', space: 'Space and science', weather: 'Weather and nature',
  shows: 'Game shows', tickets: 'Raffles and tickets', risky: 'Risky lots', geom: 'Shapes and areas',
  life: 'Everyday life', history: 'History and myth',
};
const LEVELS = ['Foundation', 'Higher', 'Stretch'];

/* ---------- the lots ---------- */
/* fields: id, topic, level (0-2), plays (the animation it uses), name, vars (how many number sets), make(r) -> {t, out: [[x, Fr]], dec?} */
const L = [];
const lot = o => L.push(o);

/* dice */
lot({id: 'lucky-total', topic: 'dice', level: 0, plays: 'dice', name: 'Lucky number', make: r => {
  const t = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), p = Fr(sumWays(t), 36), W = prize(r, p, 5, 30);
  return {vis: {kind: 'dice', n: 2}, sim: () => { const a = d6(), b = d6(); return {x: a + b === t ? W : 0, detail: `${a} + ${b} = ${a + b}`, show: {dice: [a, b]}}; }, name: t === 7 ? 'Lucky seven' : t === 12 ? 'Boxcars' : t === 2 ? 'Snake eyes' : `Lucky ${w(t)}`, t: `Roll two dice. A total of ${t} wins ${W}.`, out: [[W, p], [0, Fr(36 - sumWays(t), 36)]]};
}});
lot({id: 'doubles', topic: 'dice', level: 0, plays: 'dice', name: 'Seeing double', make: r => {
  const W = r.pick([36, 48, 60, 72, 90, 120]); return {vis: {kind: 'dice', n: 2}, sim: () => { const a = d6(), b = d6(); return {x: a === b ? W : 0, detail: a === b ? `Double ${a}` : `${a} and ${b}`, show: {dice: [a, b]}}; }, t: `Roll two dice. Any double wins ${W}.`, out: [[W, Fr(1, 6)], [0, Fr(5, 6)]]};
}});
lot({id: 'high-roller', topic: 'dice', level: 0, plays: 'dice', name: 'High roller', make: r => {
  const k = r.int(3, 6), p = Fr(7 - k, 6), W = prize(r, p, 6, 30);
  return {vis: {kind: 'dice', n: 1}, sim: () => { const a = d6(); return {x: a >= k ? W : 0, detail: `Rolls a ${a}`, show: {dice: [a]}}; }, t: k === 6 ? `Roll one die. A six wins ${W}.` : `Roll one die. A ${k} or higher wins ${W}.`, out: [[W, p], [0, Fr(k - 1, 6)]]};
}});
lot({id: 'face-value', topic: 'dice', level: 0, plays: 'dice', name: 'Face value', make: r => {
  const m = r.pick([2, 4, 5, 6, 10]); return {vis: {kind: 'dice', n: 1}, sim: () => { const a = d6(); return {x: a * m, detail: `Rolls a ${a}`, show: {dice: [a]}}; }, t: `Roll one die. It pays ${m} times the number on top.`, out: [1, 2, 3, 4, 5, 6].map(n => [n * m, Fr(1, 6)])};
}});
lot({id: 'beat-the-house', topic: 'dice', level: 1, plays: 'dice', name: 'Beat the auctioneer', make: r => {
  const W = r.pick([36, 48, 60, 72]); return {vis: {kind: 'dice', n: 2}, sim: () => { const a = d6(), b = d6(); return {x: a > b ? W : 0, detail: `${a} against the auctioneer\u2019s ${b}`, show: {dice: [a, b]}}; }, t: `You and the auctioneer each roll a die. Roll higher and you win ${W}. A tie or lower wins nothing.`, out: [[W, Fr(15, 36)], [0, Fr(21, 36)]]};
}});
lot({id: 'all-different', topic: 'dice', level: 2, plays: 'dice', name: 'Odd ones out', make: r => {
  const W = r.pick([18, 27, 36, 45]); return {vis: {kind: 'dice', n: 3}, sim: () => { const a = d6(), b = d6(), c = d6(); return {x: a !== b && b !== c && a !== c ? W : 0, detail: `${a}, ${b} and ${c}`, show: {dice: [a, b, c]}}; }, t: `Roll three dice. If all three show different numbers, win ${W}.`, out: [[W, Fr(120, 216)], [0, Fr(96, 216)]]};
}});
lot({id: 'triple', topic: 'dice', level: 1, plays: 'dice', name: 'Triple trouble', make: r => {
  const W = r.pick([360, 540, 720]); return {vis: {kind: 'dice', n: 3}, sim: () => { const a = d6(), b = d6(), c = d6(); return {x: a === b && b === c ? W : 0, detail: `${a}, ${b} and ${c}`, show: {dice: [a, b, c]}}; }, t: `Roll three dice. Three of the same number wins ${W}.`, out: [[W, Fr(6, 216)], [0, Fr(210, 216)]]};
}});
lot({id: 'even-product', topic: 'dice', level: 1, plays: 'dice', name: 'Even stevens', make: r => {
  const W = r.pick([20, 24, 32, 40]); return {vis: {kind: 'dice', n: 2}, sim: () => { const a = d6(), b = d6(); return {x: a * b % 2 ? 0 : W, detail: `${a} \u00d7 ${b} = ${a * b}`, show: {dice: [a, b]}}; }, t: `Roll two dice and multiply. An even answer wins ${W}.`, out: [[W, Fr(27, 36)], [0, Fr(9, 36)]]};
}});
lot({id: 'over-seven', topic: 'dice', level: 1, plays: 'dice', name: 'Over the top', make: r => {
  const k = r.pick([7, 8, 9, 10]); let n = 0; for (let t = k + 1; t <= 12; t++) n += sumWays(t);
  const p = Fr(n, 36), W = prize(r, p, 8, 30); return {vis: {kind: 'dice', n: 2}, sim: () => { const a = d6(), b = d6(); return {x: a + b > k ? W : 0, detail: `${a} + ${b} = ${a + b}`, show: {dice: [a, b]}}; }, t: `Roll two dice. A total over ${k} wins ${W}.`, out: [[W, p], [0, Fr(36 - n, 36)]]};
}});
lot({id: 'two-prizes-dice', topic: 'dice', level: 1, plays: 'dice', name: 'Double six, double one', make: r => {
  const a = r.pick([72, 108, 144]), b = r.pick([36, 72]);
  return {vis: {kind: 'dice', n: 2}, sim: () => { const u = d6(), v = d6(); return {x: u === 6 && v === 6 ? a : u === 1 && v === 1 ? b : 0, detail: `${u} and ${v}`, show: {dice: [u, v]}}; }, t: `Roll two dice. Double six wins ${a}. Double one wins ${b}. Anything else wins nothing.`, out: [[a, Fr(1, 36)], [b, Fr(1, 36)], [0, Fr(34, 36)]]};
}});

/* coins */
lot({id: 'same-way', topic: 'coins', level: 0, plays: 'coins', name: 'Three of a kind', make: r => {
  const n = r.pick([2, 3, 4]), p = Fr(2, 2 ** n), W = prize(r, p, 5, 25);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = flips(n); return {x: c.every(f => f === c[0]) ? W : 0, detail: words3(c), show: {coins: c}}; }, name: n === 2 ? 'Matching pair' : n === 3 ? 'Three of a kind' : 'Four of a kind', t: `Flip ${w(n)} coins. Win ${W} if they all land the same way up.`, out: [[W, p], [0, Fr(2 ** n - 2, 2 ** n)]]};
}});
lot({id: 'all-heads', topic: 'coins', level: 0, plays: 'coins', name: 'Heads up', make: r => {
  const n = r.pick([2, 3, 4, 5]), p = Fr(1, 2 ** n), W = prize(r, p, 5, 20);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = flips(n); return {x: c.every(f => f === 'H') ? W : 0, detail: words3(c), show: {coins: c}}; }, t: `Flip ${w(n)} coins. All heads wins ${W}.`, out: [[W, p], [0, Fr(2 ** n - 1, 2 ** n)]]};
}});
lot({id: 'per-head', topic: 'coins', level: 1, plays: 'coins', name: 'Pay per head', make: r => {
  const n = r.pick([3, 4, 5]), m = r.pick([4, 5, 6, 8, 10]);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = flips(n), h = c.filter(f => f === 'H').length; return {x: h * m, detail: `${h} head${h === 1 ? '' : 's'}`, show: {coins: c}}; }, t: `Flip ${w(n)} coins. Every head pays ${m}.`, out: Array.from({length: n + 1}, (_, k) => [k * m, Fr(C(n, k), 2 ** n)]).reverse()};
}});
lot({id: 'at-least-one', topic: 'coins', level: 1, plays: 'coins', name: 'Just one head', make: r => {
  const n = r.pick([2, 3, 4]), p = Fr(2 ** n - 1, 2 ** n), W = prize(r, p, 10, 40);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = flips(n); return {x: c.includes('H') ? W : 0, detail: words3(c), show: {coins: c}}; }, t: `Flip ${w(n)} coins. At least one head wins ${W}.`, out: [[W, p], [0, Fr(1, 2 ** n)]]};
}});
lot({id: 'exactly-k', topic: 'coins', level: 2, plays: 'coins', name: 'Exactly right', make: r => {
  const n = r.pick([4, 5, 6]), k = r.int(1, n - 1), p = Fr(C(n, k), 2 ** n), W = prize(r, p, 8, 30);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = flips(n), h = c.filter(f => f === 'H').length; return {x: h === k ? W : 0, detail: `${h} head${h === 1 ? '' : 's'}`, show: {coins: c}}; }, t: `Flip ${w(n)} coins. Exactly ${w(k)} head${k > 1 ? 's' : ''} wins ${W}.`, out: [[W, p], [0, Fr(2 ** n - C(n, k), 2 ** n)]]};
}});
lot({id: 'streak', topic: 'coins', level: 2, plays: 'coins', name: 'Double up', make: r => {
  const n = r.pick([3, 4]), s = r.pick([5, 10]);
  const out = [[0, Fr(1, 2)]]; for (let k = 1; k < n; k++) out.push([s * 2 ** (k - 1), Fr(1, 2 ** (k + 1))]); out.push([s * 2 ** (n - 1), Fr(1, 2 ** n)]);
  return {vis: {kind: 'coins', n: n}, sim: () => { const c = []; while (c.length < n) { const f = flip(); c.push(f); if (f === 'T') break; } const h = c.filter(f => f === 'H').length; return {x: h ? s * 2 ** (h - 1) : 0, detail: h === n ? `${w(n)} heads in a row` : `${h} head${h === 1 ? '' : 's'}, then a tail`, show: {coins: c}}; }, t: `Flip a coin up to ${w(n)} times. Stop at the first tail. One head pays ${s}, and every extra head doubles it.`, out: out.reverse()};
}});

/* cards */
lot({id: 'higher-lower', topic: 'cards', level: 1, plays: 'cards', name: 'Higher or lower', make: r => {
  const v = r.pick([3, 4, 5, 6, 9, 10, 11]), names = {11: 'jack'}, hi = 4 * (14 - v), lo = 4 * (v - 2), best = Math.max(hi, lo), p = Fr(best, 51), W = r.pick([40, 51, 60, 80]);
  return {vis: {kind: 'cards', up: {r: RANKS[v - 1], s: '\u2660'}, call: true, best: hi >= lo ? 'higher' : 'lower'}, sim: call => { const c = deal(1, [`${RANKS[v - 1]}\u2660`])[0], nv = c.v === 1 ? 14 : c.v; call = call || (hi >= lo ? 'higher' : 'lower'); const ok = call === 'higher' ? nv > v : nv < v; return {x: ok ? W : 0, detail: `Called ${call}: ${c.name}`, show: {cards: [c]}, call}; }, t: `The card showing is ${v === 11 ? 'a jack' : `a ${v}`}. Aces are high. Call higher or lower on the next card. A right call wins ${W}. A tie loses.`, out: [[W, p], [0, Fr(51 - best, 51)]], note: `Best call: ${hi >= lo ? 'higher' : 'lower'}`};
}});
lot({id: 'picture-card', topic: 'cards', level: 0, plays: 'cards', name: 'Royal portrait', make: r => {
  const W = r.pick([39, 52, 65, 78]); return {vis: {kind: 'cards', n: 1}, sim: () => { const c = deal(1)[0]; return {x: c.v > 10 ? W : 0, detail: c.name, show: {cards: [c]}}; }, t: `Pick a card from a full deck. A jack, queen or king wins ${W}.`, out: [[W, Fr(12, 52)], [0, Fr(40, 52)]]};
}});
lot({id: 'ace', topic: 'cards', level: 0, plays: 'cards', name: 'Ace in the hole', make: r => {
  const W = r.pick([104, 130, 156, 195]); return {vis: {kind: 'cards', n: 1}, sim: () => { const c = deal(1)[0]; return {x: c.v === 1 ? W : 0, detail: c.name, show: {cards: [c]}}; }, t: `Pick a card from a full deck. Any ace wins ${W}.`, out: [[W, Fr(4, 52)], [0, Fr(48, 52)]]};
}});
lot({id: 'suit', topic: 'cards', level: 0, plays: 'cards', name: 'Queen of hearts', make: r => {
  const W = r.pick([40, 60, 80]), b = r.pick([260, 520]);
  return {vis: {kind: 'cards', n: 1}, sim: () => { const c = deal(1)[0]; return {x: c.s === '\u2665' ? (c.v === 12 ? b : W) : 0, detail: c.name, show: {cards: [c]}}; }, t: `Pick a card. Any heart wins ${W}. The queen of hearts wins ${b} instead.`, out: [[b, Fr(1, 52)], [W, Fr(12, 52)], [0, Fr(39, 52)]]};
}});
lot({id: 'card-value', topic: 'cards', level: 1, plays: 'cards', name: 'Face the music', make: r => {
  const m = r.pick([2, 3, 4]);
  return {vis: {kind: 'cards', n: 1}, sim: () => { const c = deal(1)[0]; return {x: Math.min(10, c.v) * m, detail: c.name, show: {cards: [c]}}; }, t: `Pick a card. It pays ${m} times its value: ace is 1, picture cards are 10.`, out: [[10 * m, Fr(16, 52)], ...[9, 8, 7, 6, 5, 4, 3, 2, 1].map(v => [v * m, Fr(4, 52)])]};
}});
lot({id: 'same-suit', topic: 'cards', level: 2, plays: 'cards', name: 'Suited', make: r => {
  const W = r.pick([51, 68, 85, 102]); return {vis: {kind: 'cards', n: 2}, sim: () => { const c = deal(2); return {x: c[0].s === c[1].s ? W : 0, detail: `${c[0].name} and ${c[1].name}`, show: {cards: c}}; }, t: `Deal two cards. If they are the same suit, win ${W}.`, out: [[W, Fr(12, 51)], [0, Fr(39, 51)]]};
}});
lot({id: 'pair', topic: 'cards', level: 2, plays: 'cards', name: 'Pocket pair', make: r => {
  const W = r.pick([170, 255, 340]); return {vis: {kind: 'cards', n: 2}, sim: () => { const c = deal(2); return {x: c[0].v === c[1].v ? W : 0, detail: `${c[0].name} and ${c[1].name}`, show: {cards: c}}; }, t: `Deal two cards. A pair wins ${W}.`, out: [[W, Fr(3, 51)], [0, Fr(48, 51)]]};
}});
lot({id: 'red-black', topic: 'cards', level: 0, plays: 'cards', name: 'Red or black', make: r => {
  const a = r.pick([20, 30, 40]), b = r.pick([5, 10]); return {vis: {kind: 'cards', n: 1}, sim: () => { const c = deal(1)[0], red = c.s === '\u2665' || c.s === '\u2666'; return {x: red ? a : b, detail: c.name, show: {cards: [c]}}; }, t: `Pick a card. Red pays ${a}. Black pays ${b}.`, out: [[a, Fr(1, 2)], [b, Fr(1, 2)]]};
}});

/* wheels */
lot({id: 'equal-wheel', topic: 'wheels', level: 0, plays: 'wheel', name: 'Wheel of fortune', make: r => {
  const n = r.pick([4, 5, 6, 8]), vals = Array.from({length: n}, () => r.pick([0, 0, 5, 10, 10, 20, 25, 40, 50, 80, 100]));
  const tally = {}; vals.forEach(v => tally[v] = (tally[v] || 0) + 1);
  return {t: `A wheel with ${w(n)} equal sections: ${vals.join(', ')}. Spin once and win the number it lands on.`, out: Object.keys(tally).map(Number).sort((a, b) => b - a).map(v => [v, Fr(tally[v], n)])};
}});
lot({id: 'split-wheel', topic: 'wheels', level: 1, plays: 'wheel', name: 'Mystery wheel', make: r => {
  const a = r.pick([5, 10, 15]), b = r.pick([30, 40, 50]), c = r.pick([80, 100, 120]);
  return {t: `Spin the wheel: a $\\tfrac12$ chance of ${a}, a $\\tfrac14$ chance of ${b} and a $\\tfrac14$ chance of ${c}.`, out: [[c, Fr(1, 4)], [b, Fr(1, 4)], [a, Fr(1, 2)]]};
}});
lot({id: 'bankrupt', topic: 'wheels', level: 2, plays: 'wheel', name: 'Bankrupt', make: r => {
  const n = r.pick([6, 8, 10]), big = r.pick([60, 80, 100]), loss = r.pick([20, 30, 40]), nb = r.int(1, 2);
  return {t: `A wheel with ${w(n)} equal sections. ${w(nb)[0].toUpperCase() + w(nb).slice(1)} say${nb > 1 ? '' : 's'} BANKRUPT: you pay ${loss}. One pays ${big}. The rest pay 10.`, out: [[big, Fr(1, n)], [10, Fr(n - 1 - nb, n)], [-loss, Fr(nb, n)]]};
}});
lot({id: 'roulette', topic: 'wheels', level: 1, plays: 'wheel', name: 'Green zero', make: r => {
  const W = r.pick([36, 72, 108]); return {t: `A roulette wheel has 37 pockets, numbered 0 to 36. Your number wins ${W}.`, out: [[W, Fr(1, 37)], [0, Fr(36, 37)]]};
}});

/* plinko */
lot({id: 'plinko', topic: 'pegs', level: 2, plays: 'plinko', name: 'Plinko', make: r => {
  const n = r.pick([4, 5, 6]), edge = r.pick([64, 96, 128]), next = r.pick([16, 24, 32]);
  const out = []; for (let k = 0; k <= n; k++) { const x = k === 0 || k === n ? edge : k === 1 || k === n - 1 ? next : 0; out.push([x, Fr(C(n, k), 2 ** n)]); }
  const tally = {}; out.forEach(([x, p]) => { tally[x] = tally[x] ? add(tally[x], p) : p; });
  return {vis: {kind: 'plinko', rows: n, pay: Array.from({length: n + 1}, (_, k) => k === 0 || k === n ? edge : k === 1 || k === n - 1 ? next : 0)}, sim: () => { const path = Array.from({length: n}, () => Math.random() < .5 ? 1 : 0), k = path.reduce((s, d) => s + d, 0), x = k === 0 || k === n ? edge : k === 1 || k === n - 1 ? next : 0; return {x, detail: `It drops into ${x ? `a ${x}` : 'a 0'} slot`, show: {path}}; }, t: `Drop a ball through ${w(n)} rows of pegs. The outside slots pay ${edge}, the next ones ${next}, the middle nothing.`, out: Object.keys(tally).map(Number).sort((a, b) => b - a).map(x => [x, tally[x]])};
}});
lot({id: 'coin-drop', topic: 'pegs', level: 1, plays: 'plinko', name: 'Penny falls', make: r => {
  const vals = [r.pick([0, 5]), r.pick([10, 20]), r.pick([40, 50, 60]), r.pick([10, 20]), r.pick([0, 5])];
  return {vis: {kind: 'plinko', rows: 4, pay: vals}, sim: () => { const path = Array.from({length: 4}, () => Math.random() < .5 ? 1 : 0), k = path.reduce((s, d) => s + d, 0); return {x: vals[k], detail: `It drops into the ${vals[k]} slot`, show: {path}}; }, t: `A coin drops through four rows of pegs into five slots paying ${vals.join(', ')}.`, out: Object.entries(vals.reduce((t, v, k) => { t[v] = t[v] ? add(t[v], Fr(C(4, k), 16)) : Fr(C(4, k), 16); return t; }, {})).map(([x, p]) => [+x, p]).sort((a, b) => b[0] - a[0])};
}});

/* bags and draws */
lot({id: 'red-ball', topic: 'bags', level: 0, plays: 'bag', name: 'Lucky dip', make: r => {
  const red = r.int(1, 5), blue = r.int(3, 9), p = Fr(red, red + blue), W = prize(r, p, 6, 30);
  return {t: `A bag holds ${w(red)} red and ${w(blue)} blue balls. Draw one. Red wins ${W}.`, out: [[W, p], [0, Fr(blue, red + blue)]]};
}});
lot({id: 'two-reds', topic: 'bags', level: 2, plays: 'bag', name: 'Two in a row', make: r => {
  const red = r.int(3, 5), blue = r.int(2, 5), n = red + blue, p = Fr(red * (red - 1), n * (n - 1)), W = prize(r, p, 8, 30);
  return {t: `A bag holds ${w(red)} red and ${w(blue)} blue balls. Draw two without putting the first back. Two reds wins ${W}.`, out: [[W, p], [0, Fr(n * (n - 1) - red * (red - 1), n * (n - 1))]]};
}});
lot({id: 'golden-ticket', topic: 'bags', level: 1, plays: 'bag', name: 'Golden ticket', make: r => {
  const n = r.pick([10, 12, 20]), g = r.pick([100, 120, 200]), s = r.int(2, 4), sv = r.pick([20, 25, 30]);
  return {t: `${n} tickets in a hat: one gold ticket pays ${g}, ${w(s)} silver tickets pay ${sv} each, the rest are blank.`, out: [[g, Fr(1, n)], [sv, Fr(s, n)], [0, Fr(n - 1 - s, n)]]};
}});
lot({id: 'marble-values', topic: 'bags', level: 1, plays: 'bag', name: 'Marble jar', make: r => {
  const a = r.int(1, 3), b = r.int(2, 5), c = r.int(3, 8), n = a + b + c, va = r.pick([50, 60, 80]), vb = r.pick([20, 25, 30]), vc = r.pick([0, 5]);
  return {t: `A jar holds ${w(a)} gold marbles worth ${va}, ${w(b)} silver worth ${vb} and ${w(c)} glass marbles worth ${vc}. Draw one.`, out: [[va, Fr(a, n)], [vb, Fr(b, n)], [vc, Fr(c, n)]]};
}});

/* fairground */
lot({id: 'hook-a-duck', topic: 'fair', level: 0, plays: 'pick', name: 'Hook a duck', make: r => {
  const n = r.pick([10, 12, 15, 20]), k = r.int(1, 3), p = Fr(k, n), W = prize(r, p, 6, 25);
  return {t: `${n} ducks float past. ${w(k)[0].toUpperCase() + w(k).slice(1)} ha${k > 1 ? 've' : 's'} a star underneath. Hook a star duck and win ${W}.`, out: [[W, p], [0, Fr(n - k, n)]]};
}});
lot({id: 'coconut-shy', topic: 'fair', level: 2, plays: 'throw', name: 'Coconut shy', make: r => {
  const t = r.pick([2, 3]), q = r.pick([[1, 4], [1, 3], [1, 5]]), miss = Fr((q[1] - q[0]) ** t, q[1] ** t), p = Fr(q[1] ** t - (q[1] - q[0]) ** t, q[1] ** t), W = prize(r, p, 8, 30);
  return {t: `You get ${w(t)} throws. Each throw has a $\\tfrac{${q[0]}}{${q[1]}}$ chance of knocking a coconut down. Knock one down and win ${W}.`, out: [[W, p], [0, miss]]};
}});
lot({id: 'tombola', topic: 'fair', level: 0, plays: 'pick', name: 'Tombola', make: r => {
  const n = 100, rule = r.pick([['ending in 0 or 5', 20], ['ending in 7', 10], ['ending in 0', 10], ['that is a multiple of 4', 25]]), p = Fr(rule[1], n), W = prize(r, p, 5, 25);
  return {t: `Tickets 1 to 100 go in the drum. Draw one. A ticket ${rule[0]} wins ${W}.`, out: [[W, p], [0, Fr(n - rule[1], n)]]};
}});
lot({id: 'ring-toss', topic: 'fair', level: 1, plays: 'throw', name: 'Ring toss', make: r => {
  const a = r.pick([1, 2]), b = r.pick([3, 4, 5]), c = 20 - a - b, va = r.pick([80, 100]), vb = r.pick([20, 30]);
  return {t: `20 pegs. A ring lands on one at random. ${w(a)[0].toUpperCase() + w(a).slice(1)} gold peg${a > 1 ? 's pay' : ' pays'} ${va}, ${w(b)} red pegs pay ${vb}, the other ${c} pay nothing.`, out: [[va, Fr(a, 20)], [vb, Fr(b, 20)], [0, Fr(c, 20)]]};
}});

/* sport */
lot({id: 'penalties', topic: 'sport', level: 2, plays: 'kick', dec: true, name: 'Penalty shootout', make: r => {
  const p = r.pick([[7, 10], [4, 5], [3, 4]]), m = r.pick([20, 25, 30]), s = Fr(p[0], p[1]), f = Fr(p[1] - p[0], p[1]);
  return {t: `A striker takes two penalties and scores each one with probability ${+(p[0] / p[1]).toFixed(2)}. Every goal pays ${m}.`, out: [[2 * m, mul(s, s)], [m, mul(Fr(2), mul(s, f))], [0, mul(f, f)]]};
}});
lot({id: 'free-throw', topic: 'sport', level: 1, plays: 'kick', dec: true, name: 'Free throw', make: r => {
  const p = r.pick([6, 7, 8, 9]), W = r.pick([20, 30, 40, 50]);
  return {t: `A basketball player makes ${p} out of 10 free throws. One shot: a basket wins ${W}.`, out: [[W, Fr(p, 10)], [0, Fr(10 - p, 10)]]};
}});
lot({id: 'horse-race', topic: 'sport', level: 1, plays: 'race', name: 'Photo finish', make: r => {
  const W = r.pick([60, 80, 100]); return {t: `Five horses race and each is equally likely to win. You hold a ticket on one of them. A win pays ${W}.`, out: [[W, Fr(1, 5)], [0, Fr(4, 5)]]};
}});
lot({id: 'darts-bull', topic: 'sport', level: 2, plays: 'darts', name: 'Bullseye', make: r => {
  const R = r.pick([10, 20]), b = r.pick([1, 2, 4]), p = Fr(b * b, R * R), W = prize(r, p, 5, 25, 900);
  return {t: `A dart lands at a random spot on a board of radius ${R} cm. The bull has radius ${b} cm and pays ${W}.`, out: [[W, p], [0, Fr(R * R - b * b, R * R)]]};
}});

/* space and science */
lot({id: 'rocket', topic: 'space', level: 1, plays: 'launch', dec: true, name: 'Launch day', make: r => {
  const s = r.pick([8, 9]), W = r.pick([40, 50, 60]), L = r.pick([20, 30]);
  return {t: `A rocket launch succeeds with probability ${s / 10}. Success pays ${W}. A failure costs you ${L} in repairs.`, out: [[W, Fr(s, 10)], [-L, Fr(10 - s, 10)]]};
}});
lot({id: 'meteors', topic: 'space', level: 1, plays: 'launch', dec: true, name: 'Shooting stars', make: r => {
  const m = r.pick([10, 15, 20]);
  return {t: `In one minute of a meteor shower you see 0, 1, 2 or 3 shooting stars with probabilities 0.3, 0.4, 0.2 and 0.1. Each one pays ${m}.`, out: [[3 * m, Fr(1, 10)], [2 * m, Fr(2, 10)], [m, Fr(4, 10)], [0, Fr(3, 10)]]};
}});
lot({id: 'alien-signal', topic: 'space', level: 0, plays: 'pick', name: 'Signal from space', make: r => {
  const n = r.pick([8, 10, 12]), W = prize(r, Fr(1, n), 5, 20);
  return {t: `A radio telescope scans ${n} stars. Just one of them is sending a signal. Pick a star: the right one pays ${W}.`, out: [[W, Fr(1, n)], [0, Fr(n - 1, n)]]};
}});

/* weather and nature */
lot({id: 'ice-cream', topic: 'weather', level: 0, plays: 'forecast', dec: true, name: 'Ice cream van', make: r => {
  const rain = r.pick([2, 3, 4]), sun = r.pick([50, 60, 80]), wet = r.pick([0, 5, 10]);
  return {t: `Tomorrow there is a ${rain * 10}% chance of rain. An ice cream van takes ${sun} on a dry day and ${wet} on a wet one.`, out: [[sun, Fr(10 - rain, 10)], [wet, Fr(rain, 10)]]};
}});
lot({id: 'umbrella', topic: 'weather', level: 2, plays: 'forecast', dec: true, name: 'Umbrella stall', make: r => {
  const rain = r.pick([3, 4, 5]), wet = r.pick([50, 60, 70]), loss = r.pick([10, 15, 20]);
  return {t: `An umbrella stall makes ${wet} if it rains, but loses ${loss} on a dry day. The chance of rain is ${rain / 10}.`, out: [[wet, Fr(rain, 10)], [-loss, Fr(10 - rain, 10)]]};
}});
lot({id: 'fishing', topic: 'weather', level: 1, plays: 'pick', name: 'Gone fishing', make: r => {
  const s = r.int(1, 2), m = r.int(3, 5), sm = 12 - s - m, vs = r.pick([60, 80]), vm = r.pick([20, 25]), vsm = r.pick([0, 5]);
  return {t: `A pond holds 12 fish: ${w(s)} salmon worth ${vs}, ${w(m)} trout worth ${vm} and ${sm} minnows worth ${vsm}. You catch one.`, out: [[vs, Fr(s, 12)], [vm, Fr(m, 12)], [vsm, Fr(sm, 12)]]};
}});

/* game shows */
lot({id: 'three-doors', topic: 'shows', level: 0, plays: 'doors', name: 'Behind door number one', make: r => {
  const n = r.pick([3, 4, 5]), W = prize(r, Fr(1, n), 10, 30);
  return {t: `${w(n)[0].toUpperCase() + w(n).slice(1)} doors. A prize of ${W} is behind one of them. Pick a door.`, out: [[W, Fr(1, n)], [0, Fr(n - 1, n)]]};
}});
lot({id: 'briefcases', topic: 'shows', level: 1, plays: 'doors', name: 'Open the case', make: r => {
  const vals = r.pick([[1, 5, 10, 50, 100, 200], [0, 10, 20, 40, 80, 150], [5, 5, 10, 25, 50, 125]]);
  const tally = {}; vals.forEach(v => tally[v] = (tally[v] || 0) + 1);
  return {t: `Six sealed cases hold ${vals.join(', ')}. You get one case at random.`, out: Object.keys(tally).map(Number).sort((a, b) => b - a).map(v => [v, Fr(tally[v], 6)])};
}});
lot({id: 'scratch-card', topic: 'shows', level: 1, plays: 'scratch', name: 'Scratch card', make: r => {
  const big = r.pick([90, 120, 180]), small = r.pick([20, 30]), k = r.int(2, 3);
  return {t: `Scratch one of nine panels. One hides ${big}, ${w(k)} hide ${small}, the rest hide nothing.`, out: [[big, Fr(1, 9)], [small, Fr(k, 9)], [0, Fr(8 - k, 9)]]};
}});
lot({id: 'quiz-guess', topic: 'shows', level: 1, plays: 'pick', name: 'Wild guess', make: r => {
  const n = r.pick([3, 4]), q = r.pick([2, 3]), W = r.pick([n ** q * 3, n ** q * 4]);
  return {t: `Answer ${w(q)} multiple-choice questions with ${w(n)} options each, guessing every time. All right wins ${W}.`, out: [[W, Fr(1, n ** q)], [0, Fr(n ** q - 1, n ** q)]]};
}});

/* raffles and tickets */
lot({id: 'raffle', topic: 'tickets', level: 0, plays: 'pick', name: 'School raffle', make: r => {
  const n = r.pick([20, 25, 50, 100]), W = prize(r, Fr(1, n), 2, 10, 1000);
  return {t: `${n} raffle tickets are sold. You own one. The prize is ${W}.`, out: [[W, Fr(1, n)], [0, Fr(n - 1, n)]]};
}});
lot({id: 'two-prize-raffle', topic: 'tickets', level: 1, plays: 'pick', name: 'First and second', make: r => {
  const n = r.pick([20, 25, 50]), a = r.pick([100, 200]), b = r.pick([40, 50]);
  return {t: `${n} tickets, one each. First prize is ${a}, second prize is ${b}. Two different tickets are drawn.`, out: [[a, Fr(1, n)], [b, Fr(1, n)], [0, Fr(n - 2, n)]]};
}});
lot({id: 'cereal', topic: 'tickets', level: 2, plays: 'pick', name: 'Prize in every box?', make: r => {
  const k = r.pick([4, 5, 8]), W = r.pick([40, 50, 60]);
  return {t: `One cereal box in ${k} has a token worth ${W}. You get two boxes.`, out: [[2 * W, Fr(1, k * k)], [W, Fr(2 * (k - 1), k * k)], [0, Fr((k - 1) ** 2, k * k)]]};
}});

/* risky lots, with losses */
lot({id: 'shipwreck', topic: 'risky', level: 2, plays: 'pick', name: 'Shipwreck salvage', make: r => {
  const d = r.pick([3, 4, 5]), W = r.pick([90, 100, 120]), L = r.pick([10, 15, 20]);
  return {t: `A diver searches a wreck. With probability $\\tfrac1${d}$ there is treasure worth ${W}. Otherwise you pay the diver ${L}.`, out: [[W, Fr(1, d)], [-L, Fr(d - 1, d)]]};
}});
lot({id: 'double-or-bust', topic: 'risky', level: 2, plays: 'dice', name: 'Double or bust', make: r => {
  const W = r.pick([60, 80, 100]), L = r.pick([20, 30]);
  return {vis: {kind: 'dice', n: 1}, sim: () => { const a = d6(); return {x: a >= 5 ? W : a === 1 ? -L : 0, detail: `Rolls a ${a}`, show: {dice: [a]}}; }, t: `Roll a die. A 5 or 6 pays ${W}. A 1 costs you ${L}. Anything else pays nothing.`, out: [[W, Fr(2, 6)], [0, Fr(3, 6)], [-L, Fr(1, 6)]]};
}});
lot({id: 'mystery-crate', topic: 'risky', level: 1, plays: 'doors', name: 'Mystery crate', make: r => {
  const a = r.pick([60, 80]), b = r.pick([20, 30]), c = r.pick([10, 20]);
  return {t: `A crate from lost property: a $\\tfrac14$ chance of something worth ${a}, a $\\tfrac12$ chance of ${b}, and a $\\tfrac14$ chance it is junk that costs ${c} to throw away.`, out: [[a, Fr(1, 4)], [b, Fr(1, 2)], [-c, Fr(1, 4)]]};
}});

/* shapes and areas */
lot({id: 'grid-treasure', topic: 'geom', level: 0, plays: 'pick', name: 'Treasure map', make: r => {
  const g = r.pick([4, 5, 6]), k = r.int(1, 3), p = Fr(k, g * g), W = prize(r, p, 5, 25, 600);
  return {t: `A ${g} by ${g} treasure map. ${w(k)[0].toUpperCase() + w(k).slice(1)} square${k > 1 ? 's hide' : ' hides'} treasure worth ${W}. Dig one square.`, out: [[W, p], [0, Fr(g * g - k, g * g)]]};
}});
lot({id: 'target-rings', topic: 'geom', level: 2, plays: 'darts', name: 'Archery target', make: r => {
  const a = r.pick([90, 100]), b = r.pick([30, 40]), c = r.pick([5, 10]);
  return {t: `An arrow hits a target of radius 3 at random. The middle circle, radius 1, pays ${a}. The ring out to radius 2 pays ${b}. The outer ring pays ${c}.`, out: [[a, Fr(1, 9)], [b, Fr(3, 9)], [c, Fr(5, 9)]]};
}});
lot({id: 'spinner-angle', topic: 'geom', level: 1, plays: 'wheel', name: 'Slice of the pie', make: r => {
  const deg = r.pick([30, 45, 60, 90, 120]), p = Fr(deg, 360), W = prize(r, p, 8, 30);
  return {t: `A spinner has a gold slice of ${deg}°. Landing on gold wins ${W}.`, out: [[W, p], [0, Fr(360 - deg, 360)]]};
}});

/* everyday life */
lot({id: 'bus', topic: 'life', level: 0, plays: 'forecast', dec: true, name: 'Late bus', make: r => {
  const late = r.pick([1, 2, 3]), W = r.pick([50, 60, 80]);
  return {t: `The bus is late with probability ${late / 10}. When it is late, the company pays you ${W} in vouchers.`, out: [[W, Fr(late, 10)], [0, Fr(10 - late, 10)]]};
}});
lot({id: 'birthday', topic: 'life', level: 1, plays: 'pick', name: 'Birthday twins', make: r => {
  const W = r.pick([120, 180, 240]); return {t: `Pick someone in the room. If their birthday is in the same month as yours, win ${W}. Assume all months are equally likely.`, out: [[W, Fr(1, 12)], [0, Fr(11, 12)]]};
}});
lot({id: 'phone-pin', topic: 'life', level: 1, plays: 'pick', name: 'Crack the code', make: r => {
  const d = r.pick([1, 2]), W = d === 1 ? r.pick([100, 150]) : r.pick([500, 1000]);
  return {t: `Guess a ${d === 1 ? 'one' : 'two'}-digit code (0 to 9 in each place). Right first time wins ${W}.`, out: [[W, Fr(1, 10 ** d)], [0, Fr(10 ** d - 1, 10 ** d)]]};
}});
lot({id: 'warranty', topic: 'life', level: 2, plays: 'forecast', dec: true, name: 'The warranty', make: r => {
  const p = r.pick([1, 2]), cost = r.pick([100, 150, 200]);
  return {t: `A warranty pays for a repair costing ${cost}. The chance you ever need it is ${p / 10}. What is the warranty worth to you?`, out: [[cost, Fr(p, 10)], [0, Fr(10 - p, 10)]]};
}});

/* history and myth */
lot({id: 'knucklebones', topic: 'history', level: 2, plays: 'wheel', dec: true, name: 'Roman knucklebones', make: r => {
  const m = r.pick([2, 3, 5]);
  return {t: `Romans played with knucklebones. One lands on its 1 or 6 side with probability 0.1 each, and its 3 or 4 side with probability 0.4 each. It pays ${m} times the side.`, out: [[6 * m, Fr(1, 10)], [4 * m, Fr(4, 10)], [3 * m, Fr(4, 10)], [m, Fr(1, 10)]]};
}});
lot({id: 'pirate-chests', topic: 'history', level: 1, plays: 'doors', name: 'Pirate chests', make: r => {
  const n = r.pick([4, 5]), vals = Array.from({length: n}, (_, i) => i === 0 ? r.pick([100, 120, 150]) : r.pick([0, 0, 10, 20, 30]));
  const tally = {}; vals.forEach(v => tally[v] = (tally[v] || 0) + 1);
  return {t: `${w(n)[0].toUpperCase() + w(n).slice(1)} pirate chests hold ${vals.slice().sort((a, b) => b - a).join(', ')}. Pick one.`, out: Object.keys(tally).map(Number).sort((a, b) => b - a).map(v => [v, Fr(tally[v], n)])};
}});
lot({id: 'oracle', topic: 'history', level: 0, plays: 'pick', name: 'The oracle', make: r => {
  const n = r.pick([6, 8]), k = r.int(1, 2), W = prize(r, Fr(k, n), 8, 30);
  return {t: `The oracle draws one of ${n} stones. ${w(k)[0].toUpperCase() + w(k).slice(1)} ${k > 1 ? 'are' : 'is'} white. A white stone means good fortune: ${W}.`, out: [[W, Fr(k, n)], [0, Fr(n - k, n)]]};
}});

/* ---------- building a lot ---------- */
function build(tpl, seed) {
  const r = rng(seed), m = tpl.make(r), out = m.out.filter(([, p]) => p.n > 0);
  const ev = out.reduce((s, [x, p]) => add(s, mul(Fr(x), p)), Fr(0));
  const evNum = ev.n / ev.d, dec = !!tpl.dec;
  const xs = out.map(([x]) => x), ps = out.map(([, p]) => texF(p, dec));
  const table = `\\begin{array}{r|${'c'.repeat(out.length)}}x & ${xs.join(' & ')}\\\\ \\hline P(X=x) & ${ps.join(' & ')}\\end{array}`;
  const terms = out.filter(([x]) => x !== 0).map(([x, p], i) => `${i && x > 0 ? '+' : ''}${x < 0 ? '(' + x + ')' : x}\\cdot${texF(p, dec)}`).join('');
  const evTex = ev.d === 1 ? String(ev.n) : dec ? fmtNum(evNum) : `${texF(ev)}\\approx ${fmtNum(evNum)}`;
  return {id: tpl.id, seed, topic: tpl.topic, topicName: TOPICS[tpl.topic], level: tpl.level, levelName: LEVELS[tpl.level], plays: tpl.plays,
    name: m.name || tpl.name, t: m.t, note: m.note || '', out, ev: evNum, evTex, table, work: `${terms || '0'}=${evTex}`,
    hasLoss: xs.some(x => x < 0), evText: fmtNum(evNum),
    vis: m.vis || {kind: 'wheel'},
    /* play it: the lot's own dice, coins or cards when it has them, otherwise a spin of its probability wheel */
    play: m.sim || (() => { let u = Math.random(), i = 0; for (; i < out.length - 1; i++) { u -= out[i][1].n / out[i][1].d; if (u < 0) break; } return {x: out[i][0], i, detail: `It lands on ${out[i][0]}`}; })};
}
/* how many different number sets a lot type can give (sampled) */
function variety(tpl) { const seen = new Set(); for (let s = 1; s <= 400; s++) { const b = build(tpl, s); seen.add(b.t); } return seen.size; }

window.LOTBANK = {TOPICS, LEVELS, templates: L, build, variety, rng, fmtNum};
})();
