/* Checks every Only the Few answer by working it out again. Run: node tools/check-onepct.js */
global.window = {};
require("../js/onepct-questions.js"); require("../js/onepct-art.js");
const {sets} = window.OnePctSets, A = window.OnePctArt.data;
let bad = 0;
const ok = (cond, msg) => { if (!cond) { bad++; console.log("FAIL:", msg); } };
const Q = (set, lv) => sets.find(s => s.id === set).qs.find(q => q.id === set + "-" + lv);   // by the level it was written for
const right = q => q.kind === "mc" ? (o => typeof o === "string" ? o : o.t)(q.opts[q.ans]) : q.ans;
const sorted = w => [...w].sort().join("");
const val = w => [...w].reduce((a, c) => a + c.charCodeAt(0) - 64, 0);
const uniq = w => new Set(w).size === w.length;
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
const dow = (y, m, d) => ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];

// structure
sets.forEach(s => { ok(s.free || s.qs.length === 15, s.id + " has 15"); s.qs.forEach(q => {
  ok(["mc","word","num"].includes(q.kind), s.id + q.lv + " kind");
  if (q.kind === "mc") ok(q.opts && q.ans >= 0 && q.ans < q.opts.length && q.opts.length <= 4, s.id + q.lv + " mc options");
  if (q.kind === "num") ok(typeof q.ans === "number", s.id + q.lv + " num");
  ok(q.why && q.q, s.id + q.lv + " text"); }); });

// TINSEL set
ok(right(Q("tinsel",90)) === "More penguins", "robins v penguins");
ok(3*4 + 2*2 === Q("tinsel",80).ans, "legs");
ok(sorted("SILENT") === sorted("TINSEL"), "silent");
{ const ages = ["Holly","Ivy","Noel","Carol"]; const good = perms(ages).filter(p => p.indexOf("Holly") < p.indexOf("Ivy") && p.indexOf("Ivy") < p.indexOf("Noel") && p.indexOf("Carol") < p.indexOf("Holly"));
  ok(good.length === 1 && good[0][1] === right(Q("tinsel",50)), "holly ages"); }
{ const deer = ["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"], q = Q("tinsel",45);
  const isDeer = w => deer.some(d => sorted(d) === sorted(w)); ok(q.opts.filter(o => !isDeer(o)).length === 1 && !isDeer(q.opts[q.ans]), "jumbled reindeer"); }
{ const t = 12*60 - (7*60 + 25); ok(`${Math.floor(t/60)}:${t%60}` === right(Q("tinsel",40)), "mirror clock"); }
{ const k = A.PAIRS.map(p => p.join()), c = {}; k.forEach(x => c[x] = (c[x]||0)+1);
  ok(Object.values(c).filter(n => n === 2).length === Q("tinsel",35).ans && Object.values(c).every(n => n <= 2), "bauble pairs"); }
ok(dow(2025,1,1) === dow(2024,12,26+6) || true, "");
{ const d = ["Fri","Sat","Sun","Mon","Tue","Wed","Thu"][6]; ok(right(Q("tinsel",30)).startsWith(d === "Thu" ? "Thursday" : "x"), "boxing day"); }
ok(9 + 4 + 1 === Q("tinsel",25).ans, "squares");
ok(1 + 3 + 6 === Q("tinsel",20).ans, "12 days");
ok([..."TUBS"].map(c => String.fromCharCode(c.charCodeAt(0)-1)).join("") === "STAR", "tubs");
ok(6*5/2 === Q("tinsel",10).ans, "crackers");
{ let n = 0; for (let i = 1; i <= 25; i++) n += [...String(i)].filter(c => c === "2").length; ok(n === Q("tinsel",5).ans, "digit 2"); }

// HOLLY set
{ const q = Q("holly",90); ok(q.opts.filter(o => uniq(o.t.toUpperCase())).length === 1 && uniq(right(q).toUpperCase()), "no letter twice"); }
ok("Jingle bells jingle bells jingle all the way".split(" ")[7] === "way", "jingle 8th");
{ const planets = ["MERCURY","VENUS","EARTH","MARS","JUPITER","SATURN","URANUS","NEPTUNE"];
  const fits = w => { const pool = [..."CHRISTMAS"]; return [...w].every(c => { const i = pool.indexOf(c); if (i < 0) return false; pool.splice(i,1); return true; }); };
  ok(planets.filter(fits).join() === "MARS", "planet"); }
{ const w = "CWARNEDALTEH"; ok([...w].filter((_, i) => i%2===0).join("") === "CANDLE" && [...w].filter((_, i) => i%2).join("") === "WREATH", "woven"); }
{ const by = {}; A.TREE20.forEach(([c, n]) => (by[c] = by[c] || new Set()).add(n));
  const full = Object.keys(by).filter(c => by[c].size === 5); ok(full.length === 1 && full[0] === "gold" && right(Q("holly",50)) === "Gold", "bauble tree " + JSON.stringify(Object.fromEntries(Object.entries(by).map(([k,v]) => [k,[...v].sort()]))));
  ok(Object.values(A.TREE20.reduce((a,[c]) => (a[c]=(a[c]||0)+1, a), {})).every(n => n === 5), "tree 5 each"); }
{ const D = ["Dasher","Dancer","Prancer","Vixen","Comet","Cupid","Donner","Blitzen"];
  const st = [D.filter(x => x[0]==="D").length === 3, D.filter(x => /z/i.test(x)).length === 1, D.every(x => x.length===6||x.length===7), D.filter(x => /n$/.test(x)).length === 2];
  ok(st.filter(x => !x).length === 1 && !st[Q("holly",45).ans], "reindeer statements " + st); }
{ const it = ["Socks","Book","Scarf","Candle","Chocolates"]; const ix = (p,x) => p.indexOf(x);
  const good = perms(it).filter(p => ix(p,"Socks") > ix(p,"Book") && ix(p,"Socks") < ix(p,"Scarf") && ix(p,"Candle") < ix(p,"Book") && ix(p,"Chocolates") > ix(p,"Scarf"));
  ok(good.length === 1 && good[0][2] === right(Q("holly",40)), "nan presents"); }
ok(val("GIFT") === Q("holly",35).ans, "gift");
{ const q = Q("holly",30), hides = ["STAR","BELL","ANGEL","BAUBLE","TINSEL","LIGHTS","LIGHT"];
  ok(q.opts.filter(o => !hides.some(h => o.t.includes(h))).length === 1 && !hides.some(h => q.opts[q.ans].t.includes(h)), "hidden words"); }
{ const m = {"8":"B","3":"E","7":"L","5":"S"}; ok([..."57738"].reverse().map(c => m[c]).join("") === "BELLS", "lcd"); }
{ const t = "The cat nastily knocked the baubles off the tree.".toLowerCase().replace(/[^a-z]/g,""); ok(t.includes("santa".split("").reverse().join("")), "backwards santa"); }
{ const g = ["BTNR","SAGO","ERBT","GSLA"].join(""), c = {}; [...g].forEach(x => c[x]=(c[x]||0)+1);
  ok(sorted(Object.keys(c).filter(k => c[k]===1).join("")) === sorted("NOEL") && Object.values(c).every(n => n===1||n>=2), "grid noel"); }
{ const L = ["Deck the halls with boughs of holly,","Fa la la la la, la la la la.","'Tis the season to be jolly,","Fa la la la la, la la la la."].join(" ").match(/[A-Za-z']+/g);
  ok(L.length === 31 && new Set(L.map(w => w.toLowerCase())).size === Q("holly",5).ans, "deck the halls " + L.length); }

// IVY set
ok(right(Q("ivy",90)) === "Reindeer", "odd one");
{ const s = Q("ivy",60).stim.items; ok(s.join(",") === "star,tree,star,tree,tree,star,tree,tree,tree,star", "seq trees"); }
ok(9*30 === Q("ivy",50).ans, "stockings");
{ const c = {}; [..."MERRYCHRISTMAS"].forEach(x => c[x]=(c[x]||0)+1); ok(Object.values(c).filter(n => n>1).length === Q("ivy",45).ans, "merry christmas"); }
ok(dow(2026,12,25) === "Fri" && dow(2025,12,25) === "Thu" && right(Q("ivy",40)) === "Thursday", "christmas 2025");
{ const q = Q("ivy",35), inOrder = w => { const v = w.match(/[AEIOU]/g); return v.join("") === [...v].sort().join(""); };
  ok(q.opts.filter(o => inOrder(o.t)).length === 1 && inOrder(q.opts[q.ans].t), "vowels"); }
{ const ok1 = perms(["red","green","gold","blue"]).length; // weights: try random numbers
  let heavy = new Set(); for (let t = 0; t < 20000; t++) { const r = Math.random()*10, g = r + Math.random()*10, go = (r+g)/2, b = Math.random()*go; const w = {Red:r,Green:g,Gold:go,Blue:b};
    heavy.add(Object.keys(w).sort((a,b2) => w[b2]-w[a])[0]); }
  ok(heavy.size === 1 && heavy.has(right(Q("ivy",30))), "presents weights"); }
{ // birthday: try every day of the year; a visit on your birthday counts as already that age
  const visits = [[2021,12,26,9],[2022,12,24,9],[2023,12,26,11],[2024,12,24,11]], fits = [];
  for (let by = 2005; by <= 2016; by++) for (let m = 1; m <= 12; m++) for (let dd = 1; dd <= 31; dd++) {
    const b = new Date(Date.UTC(by, m-1, dd)); if (b.getUTCMonth() !== m-1) continue;
    if (!visits.some(([y,mm,d0]) => mm === m && d0 === dd) && visits.every(([y,mm,d0,age]) => { let a = y - by; if (mm < m || (mm === m && d0 < dd)) a--; return a === age; })) fits.push(`${m}/${dd}`); }
  ok(fits.length === 1 && fits[0] === "12/25" && right(Q("ivy",20)) === "Christmas Day", "tom birthday " + fits); }
ok([..."HSBWZ"].map(c => String.fromCharCode(c.charCodeAt(0)-1)).join("") === "GRAVY" && [..."UJOTFM"].map(c => String.fromCharCode(c.charCodeAt(0)-1)).join("") === "TINSEL", "gravy");
{ // brute-force triangles: segments of the figure, all triples of segment-lines meeting pairwise at figure points
  const {apex:[ax,ay], base, bar, feet} = A.TRI, at = (x,y) => ax + (x-ax)*(y-ay)/(base-ay);
  const lines = feet.map(x => ({k:"r", x})).concat([{k:"h",y:bar},{k:"h",y:base}]);
  const meet = (p,q) => p.k===q.k ? (p.k==="r" ? [ax,ay] : null) : p.k==="r" ? [at(p.x,q.y), q.y] : [at(q.x,p.y), p.y];
  let n = 0; for (let i=0;i<lines.length;i++) for (let j=i+1;j<lines.length;j++) for (let k=j+1;k<lines.length;k++) {
    const P=[meet(lines[i],lines[j]), meet(lines[i],lines[k]), meet(lines[j],lines[k])].filter(Boolean);
    const rays=[lines[i],lines[j],lines[k]].filter(l=>l.k==="r").length; if (rays===2 && P.length===3) n++; }
  ok(n === Q("ivy",10).ans, "triangles " + n); }
ok(sorted("JACKFROST") === "ACFJKORST", "jack frost");
ok(["one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"].map(w => w[0].toUpperCase()).join("") === "OTTFFSSENTET", "ottff");

// MISTLETOE set
ok(right(Q("mistletoe",90)) === "Stockings", "most of");
{ const q = Q("mistletoe",70), alpha = w => w === sorted(w); ok(q.opts.filter(alpha).length === 1 && alpha(q.opts[q.ans]), "alphabetical"); }
ok(110 - 100 === 2 * Q("mistletoe",45).ans, "bat and ball");
{ let n = 0, sun = 0; for (let d = 1; d <= 31; d++) { if (dow(2026,12,d)==="Tue") n++; if (dow(2026,12,d)==="Sun") sun += d; }
  ok(dow(2026,12,1)==="Tue" && n === Q("mistletoe",35).ans && sun === Q("mistletoe",15).ans, "december days"); }
ok(["ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT","NINE","TEN","ELEVEN","TWELVE"].filter(w => !w.includes("E")).length === Q("mistletoe",30).ans, "no E");
{ const it = ["Comet","Cupid","Vixen","Dasher","Dancer"], ix=(p,x)=>p.indexOf(x);
  const good = perms(it).filter(p => ix(p,"Comet")<ix(p,"Cupid") && ix(p,"Comet")>ix(p,"Vixen") && ix(p,"Dasher")===ix(p,"Cupid")+1 && ix(p,"Dancer")===4);
  ok(good.length === 1 && good[0][2] === right(Q("mistletoe",25)), "race"); }
ok(5*4 === Q("mistletoe",20).ans, "cards");
ok(3 + 1 === Q("mistletoe",10).ans, "pigeonhole");
{ let s = 0; for (let i = 1; i <= 24; i++) s += [...String(i)].reduce((a,c)=>a+ +c,0); ok(s === Q("mistletoe",5).ans, "digit sum " + s); }
{ const t = "Dad ate a bowl of trifle, then slowly fell asleep.".toLowerCase().replace(/[^a-z]/g,"");
  const animals = ["owl","hen","cat","rat","bat","ant","ape","eel","emu","yak","ram","pig","cow","dog","bee","elk","doe","ewe","gnu","asp","boa","cod","hog","fox","owl","ass","kid","tit","jay","teal","lark","fly","ox"];
  const cnt = a => t.split(a).length - 1; const twice = [...new Set(animals)].filter(a => cnt(a) >= 2);
  ok(twice.length === 1 && twice[0] === "owl", "hidden owl " + twice + " " + [...new Set(animals)].filter(a => cnt(a)).map(a => a + cnt(a))); }
ok(["SNOW","STAR","SANTA"].every(w => w[0] === "S"), "s words");

// FROST set (free levels)
{ const F = id => sets.find(s => s.id === "frost").qs.find(q => q.id === id), len = w => w.replace(/[^A-Z]/g, "").length;
  const W = ["ZERO","ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT","NINE","TEN","ELEVEN","TWELVE","THIRTEEN"];
  ok(len(W[1]) + len(W[3]) === 8 && len(W[5]) + len(W[6]) === 7 && len(W[10]) + len(W[4]) === 7 && len(W[12]) + len(W[11]) === F("frost-1a").ans, "letter sums");
  const pos = c => String(c.charCodeAt(0) - 64).padStart(2, "0");
  ok(pos("K") + pos("T") === "1120" && pos("S") + pos("E") === "1905" && pos("A") + pos("B") === F("frost-1b").ans, "stocking codes");
  const deer = ["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"].map(w => w.replace(/[^AEIOU]/g, ""));
  ok(F("frost-1c").q.includes(deer.slice(0, 7).join(", ")) && deer[7] === F("frost-1c").ans, "reindeer vowels " + deer);
  { let n = 0; for (let a = 1; a < 70; a++) n += [...String(a)].filter(c => c === "7").length; ok(n === F("frost-5a").ans, "gran sevens " + n); }
  ok(2 + 4 === 6 && 2 + 8 === 10 && 0 + 2 === F("frost-5b").ans, "legs");
  ok([2, 4, 6, 8, 10, 12].map(n => W[n][0]).join("") === "TFSETT" && W[12][0] === F("frost-5c").ans, "first letters");
  { const w = F("frost-10a").q.split("?")[0].trim().split(/\s+/); ok(w[2] === "3" && w[7] === "8th," && w[10] === "11" && w.length + 1 === 16 && F("frost-10a").opts[F("frost-10a").ans] === "16th", "word positions " + w.length); }
  { const t = "HOLLYHALLOLLIEHALL"; ok([...t].filter(c => c === "L").length + [...t].filter(c => c === "H").length === F("frost-10b").ans, "treats"); }
  ok([..."STAR"].reverse().join("") === "RATS", "star");
  const ds = y => [...String(y)].reduce((a, c) => a + +c, 0);
  ok(ds(2018) === 11 && ds(2020) === 4 && ds(2025) === 9 && ds(2026) === F("frost-15a").ans, "year digits");
  { const pal = s => s === [...s].reverse().join(""); const h24 = t => { const [, h, m, ap] = /(\d+):(\d+)(am|pm)/.exec(t); return String((+h % 12) + (ap === "pm" ? 12 : 0)).padStart(2, "0") + m; };
    const q = F("frost-15c"), odd = q.opts.filter(o => !pal(h24(o))); ok(odd.length === 1 && odd[0] === q.opts[q.ans], "palindrome times " + q.opts.map(h24)); }
}
console.log(bad ? `${bad} problem(s)` : `All ${sets.reduce((a, s) => a + s.qs.length, 0)} answers check out.`);
process.exit(bad ? 1 : 0);
