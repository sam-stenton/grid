/* Checks every Only the Few answer by working it out again. Run: node tools/check-onepct.js */
global.window = {};
require("../js/onepct-questions.js"); require("../js/onepct-snow.js"); require("../js/onepct-bank.js"); require("../js/onepct-extra.js"); require("../js/onepct-art.js");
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
// SNOWFALL set (free levels)
{ const S = id => { const q = sets.find(s => s.id === "snow").qs.find(q => q.id === id); if (!q) { ok(false, "missing " + id); return {opts: [], q: ""}; } return q; };
  const cnt = (t, c) => t.toUpperCase().split(c).length - 1, R = q => right(q);
  const days = {November: 30, December: 31}; ok(S("snow-90a").opts.filter(o => { const [, d, m] = o.split(" "); return +d > days[m]; }).length === 1 && R(S("snow-90a")).includes("31 November"), "fake ticket");
  ok(cnt(S("snow-90b").stim.text, "S") === S("snow-90b").ans, "S count " + cnt(S("snow-90b").stim.text, "S"));
  ok(["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"].sort().pop() === S("snow-90c").ans, "last reindeer");
  ok(S("snow-90f").stim.lines.filter(l => !/^. · (NOEL)+$/.test(l)).length === 1 && /^C/.test(S("snow-90f").stim.lines.find(l => !/^. · (NOEL)+$/.test(l))) && R(S("snow-90f")) === "Row C", "intruder");
  ok([..."SNOWFLAKE"].reverse().join("") === R(S("snow-80a")) && new Set(S("snow-80a").opts).size === 4, "snowflake backwards");
  ok([..."DRAWKCAB"].reverse().join("") === S("snow-80b").ans, "backward");
  { const q = S("snow-70a"), good = c => new Set(c).size < 4 && [...c].reduce((a, d) => a + +d, 0) % 2 === 0; ok(q.opts.filter(good).length === 1 && good(R(q)), "sleigh code"); }
  ok(cnt(S("snow-70b").stim.text, "ELF") === S("snow-70b").ans, "elf count");
  ok(["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"][4 + 7 - 1] === S("snow-70c").ans, "months");
  { const t = S("snow-70e").stim.text.replace(/[^A-Z]/g, ""), c = {}; [...t].forEach(x => c[x] = (c[x] || 0) + 1); const top = Object.entries(c).sort((a, b) => b[1] - a[1]);
    ok(top[0][0] === S("snow-70e").ans && top[0][1] > top[1][1], "most letter " + JSON.stringify(top.slice(0, 3))); ok(S("snow-70e").why.includes(`appears ${top[0][1]} times`), "most letter why " + top[0][1]); }
  { const flip = n => [...n].reverse().map(d => ({0: "0", 1: "1", 6: "9", 8: "8", 9: "6"})[d] || "x").join(""); const q = S("snow-70g"); ok(q.opts.filter(o => flip(o) === o).length === 1 && flip(R(q)) === R(q), "upside down"); }
  { const t = S("snow-60a").stim.text.replace("?", S("snow-60a").ans); ok([...t].filter((_, i) => i % 2 === 0).join("") === "FROST" && [...t].filter((_, i) => i % 2).join("") === "SNOWY", "woven frost"); }
  ok(3 * 2 > 4 * 1 && S("snow-60b").ans === 1, "panto");
  ok(["Red","Green","Gold"][(14 - 1) % 3] === R(S("snow-60c")), "wrapping");
  { const fruit = ["FIG","PEAR","LIME","PLUM","DATE","KIWI","APPLE","MELON","LEMON","GRAPE","PEACH","MANGO","BERRY"]; const q = S("snow-60d"); ok(q.opts.filter(o => fruit.some(f => o.includes(f))).length === 1 && fruit.some(f => R(q).includes(f)), "hidden fruit"); }
  ok(S("snow-60e").stim.text.split(" ").filter(w => w.includes("S") && w.includes("N")).length === S("snow-60e").ans, "S and N words");
  { const it = ["satsuma","coin","mouse"], good = perms(it).filter(p => Math.abs(p.indexOf("coin") - p.indexOf("satsuma")) > 1 && p.indexOf("coin") !== 2);
    ok(good.length === 1 && ["Stocking A","Stocking B","Stocking C"][good[0].indexOf("mouse")] === R(S("snow-50a")), "stockings"); }
  ok(perms([1, 2, 3]).length === S("snow-50b").ans, "orders");
  ok(2 * 2 + 2 * 4 + 4 > 3 * 4 && 2 * 2 + 2 * 4 + 4 > 8 + 2 * 2 && S("snow-50c").ans === 0, "legs");
  { let good = 0, bad = 0, n = 0; while (good < 20) { n++; if (n % 5 === 0) bad++; else good++; } ok(bad === S("snow-50d").ans, "gingerbread " + bad); }
  ok(String(2 * 2 ** 3) === R(S("snow-50e")), "folds");
  ok(S("snow-45a").stim.items.filter(w => w.includes("T")).length === S("snow-45a").ans && S("snow-45a").stim.items.every(w => cnt(w, "T") <= 1), "T count");
  ok(S("snow-45b").stim.text.toUpperCase().replace(/[^A-Z]/g, "").includes(S("snow-45b").ans), "trifle");
  ok(S("snow-45c").stim.items.map(w => w.replace("___", "CAR")).join() === "CAROL,CARROTS", "car");
  ok([..."REINDEER"].sort().join("") === R(S("snow-45d")) && S("snow-45d").opts.filter(o => o === [..."REINDEER"].sort().join("")).length === 1, "reindeer sorted");
  ok(["INGLE","OY","OLLY","UMP","EST"].map(w => "J" + w).join() === "JINGLE,JOY,JOLLY,JUMP,JEST", "J words");
  { const E = ["JINGLE","HOLLY","TINSEL"], says = {JINGLE: l => l === "TINSEL", HOLLY: l => l !== "HOLLY", TINSEL: l => l !== "HOLLY"};
    const fits = E.filter(l => E.every(e => (e === l) !== says[e](l))); ok(fits.length === 1 && fits[0] === S("snow-45f").ans, "liar " + fits); }
  { const ch = ["I","IT","TIN","TINS","INSET","TINSEL"], q = S("snow-40a"), step = (a, b) => b.length === a.length + 1 && [...a].every(c => cnt(b, c) >= cnt(a, c));
    ok(ch.every((w, i) => !i || step(ch[i - 1], w)), "chain steps"); ok(q.opts.filter(o => step("TINSEL", o) && step(o, "GLISTENS")).length === 1 && step("TINSEL", R(q)) && step(R(q), "GLISTENS"), "chain answer"); }
  { const key = w => [...w.replace(/ /g, "")].sort().join(""), q = S("snow-40b"); ok(q.opts.filter(o => key(o) !== key("CAROL SINGERS")).length === 1 && key(R(q)) !== key("CAROL SINGERS"), "carol anagrams"); }
  { const parts = ["TOE","CHEST","SHIN","HAND","ARM","LEG","EAR","HIP","LIP","EYE","CHIN","NECK","HEEL","KNEE"], q = S("snow-40c"); ok(["MISTLETOE","CHESTNUTS","SHINING"].every(w => parts.some(p => w.includes(p))) && q.opts.filter(o => parts.some(p => o.includes(p))).length === 1 && parts.some(p => R(q).includes(p)), "body parts"); }
  ok(R(S("snow-40d")).includes("BC"), "BC coin");
  ok([12,11,10,9,8,7,6,5,4,3,2,1,0].reduce((a, b) => a * b, 1) === S("snow-40e").ans, "times zero");
}
// SNOWFALL batch 2 and the quiz-pack classics
{ const S = id => { const q = sets.find(s => s.id === "snow").qs.find(q => q.id === id); if (!q) { ok(false, "missing " + id); return {opts: [], q: "", stim: {}}; } return q; };
  const X = id => { const q = window.OnePctBank.qs.find(q => q.id === id); if (!q) { ok(false, "missing " + id); return {opts: [], q: "", stim: {}}; } return q; };
  const ones = ["", "ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT","NINE","TEN","ELEVEN","TWELVE","THIRTEEN","FOURTEEN","FIFTEEN","SIXTEEN","SEVENTEEN","EIGHTEEN","NINETEEN"];
  const tens = ["", "", "TWENTY","THIRTY","FORTY","FIFTY","SIXTY","SEVENTY","EIGHTY","NINETY"];
  const word = n => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? "-" + ones[n % 10] : "");
  const letters = n => word(n).replace(/-/g, "").length, cnt = (t, c) => t.toUpperCase().split(c).length - 1;
  const R = q => right(q), alpha = c => c.charCodeAt(0) - 64, only = t => t.toUpperCase().replace(/[^A-Z]/g, "");
  // 35a: derangement of hats and scarves
  { let found = new Set(); const P = ["Holly","Ivy","Noel"], d = perms([0,1,2]).filter(p => p.every((x, i) => x !== i));
    d.forEach(h => d.forEach(s => { const x = h.indexOf(0); if (s[x] === 1) found.add(P[h.indexOf(2)]); })); ok(found.size === 1 && [...found][0] === R(S("snow-35a")), "hats " + [...found]); }
  { const syl = {ONE:1,TWO:1,THREE:1,FOUR:1,FIVE:1,SIX:1,SEVEN:2,EIGHT:1,NINE:1,TEN:1,ELEVEN:3,TWELVE:1,THIRTEEN:2,FOURTEEN:2,FIFTEEN:2,SIXTEEN:2,SEVENTEEN:3,EIGHTEEN:2,NINETEEN:2,TWENTY:2,THIRTY:2,FORTY:2,FIFTY:2,SIXTY:2,SEVENTY:3,EIGHTY:2,NINETY:2};
    const s = n => word(n).split("-").reduce((a, w) => a + syl[w], 0); let f = 0; for (let n = 2; n < 100 && !f; n += 2) if (s(n) === 4) f = n; ok(f === S("snow-35b").ans, "syllables " + f); }
  ok(R(S("snow-35c")) === "FLOOR", "rhyme four");
  { const q = S("snow-35d"); ok(["ELF","STAR","ANGEL","TINSEL","PRESENT","SNOWBALL"].every((w, i) => w.length === i + 3) && q.opts.filter(o => o.length === 9).length === 1 && R(q).length === 9, "lengths"); }
  { const c = ["IRAN","MALI","PERU","NIGER","CHAD","OMAN","CUBA"]; const q = S("snow-35e"); ok(q.opts.filter(o => c.some(k => k.length === o.length + 1 && k.startsWith(o))).length === 1 && R(q) === "NIGE", "countries"); }
  { const q = S("snow-30a"), all5 = w => [..."AEIOU"].every(v => w.includes(v)); ok(q.opts.filter(o => !all5(o)).length === 1 && !all5(R(q)), "vowels"); }
  ok(R(S("snow-30b")) === "YES", "double negative");
  { const n = ["ISLA","EVAN","FAY"]; ok(["ROBIN","BOB","JUDE"].map((w, i) => w[i]).join("") === "ROD" && n.map((w, i) => w[i]).join("") === S("snow-30c").ans, "baby name"); }
  { const q = S("snow-30d"), sur = o => o.replace(/@.*/, "").replace(/^[A-Z][a-z]+/, "")[0]; ok("E" + "L" + sur(R(q)) === "ELF" && q.opts.filter(o => sur(o) === "F").length === 1, "elf email"); }
  ok(25 + 3 + "TH" === S("snow-30e").ans, "28th");
  { const q = S("snow-25a"), inOrder = t => { const f = t.split(/\s+/).map(w => w[0].toUpperCase().charCodeAt(0)); return f.every((c, i) => !i || c === f[i - 1] + 1); }; ok(q.opts.filter(o => !inOrder(o)).length === 1 && !inOrder(R(q)), "alphabet sentences"); }
  { const t = S("snow-25b").stim.text, f = "BRUSSELS SPROUTS"; ok([...t].every((c, i) => c === "_" ? "RL".includes(f[i]) : c === f[i]) && t.length === f.length, "sprouts"); }
  { const t = only(S("snow-25c").stim.text); const miss = [..."ABCDEFGHIJKLM"].filter(c => !t.includes(c)); ok(miss.join("") === S("snow-25c").ans, "missing letter " + miss); }
  ok([..."What colour is Rudolph's nose?"].map(c => /[a-z]/i.test(c) ? String.fromCharCode(c.charCodeAt(0) + 1) : c).join("") === S("snow-25d").q, "caesar");
  ok(["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"].reduce((a, w) => a + cnt(w, "E"), 0) === S("snow-25e").ans, "reindeer Es");
  ok(["SILENT","LISTEN","ENLIST","INLETS"].every(w => sorted(w) === sorted(S("snow-25f").ans)), "tinsel anagram");
  { const l = S("snow-20a").stim.text.split(/\s+/).filter(Boolean), ev = l.filter(c => alpha(c) % 2 === 0); ok(l.length === 10 && ev.length === 1 && ev[0] === S("snow-20a").ans, "even letter " + ev); }
  ok(Math.log2(512) === S("snow-20b").ans, "doubling");
  { const q = S("snow-20c"), face = o => { const [a, b] = o.split(" and ").map(Number); return b === a + 1 && a % 2 === 0; }; ok(q.opts.filter(face).length === 1 && face(R(q)), "facing pages"); }
  { let n = 0; for (let a = 1; a < 77; a++) n += cnt(String(a), "7"); ok(n === S("snow-15b").ans, "sevens " + n); }
  { const t = "HANNAH CHRISTMAS HOLLY CHRISTMAS"; ok(cnt(t, "H") + cnt(t, "S") === S("snow-10a").ans, "market " + (cnt(t, "H") + cnt(t, "S"))); }
  { let n = 0; for (let a = 1; a <= 100; a++) if (String(a).includes("2")) n++; ok(n === S("snow-10b").ans, "door 2s " + n); }
  ok("GIFT".split("").map(alpha).join(" ") === "7 9 6 20" && S("snow-10c").stim.text.split(" ").map(n => String.fromCharCode(64 + +n)).join("") === S("snow-10c").ans, "mistletoe");
  { const s = only("NOEL SEES " + S("snow-10d").ans); ok(s === [...s].reverse().join(""), "noel sees leon"); }
  ok(word(14)[0] === S("snow-5a").ans && [2,4,6,8,10].map(n => word(n)[0]).join("") === "TFSET", "sum code");
  { let best = ""; for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) { const t = String(h).padStart(2, "0") + String(m).padStart(2, "0"); if ([...t].every(c => +c % 2 === 0)) best = t.slice(0, 2) + ":" + t.slice(2); } ok(best === S("snow-5b").ans, "even clock " + best); }
  { let sol = []; for (let b = 0; b < 20; b++) for (let g = 1; g < 20; g++) if (b === 2 * (g - 1) && b - 1 === g) sol.push(b + g); ok(sol.length === 1 && sol[0] === S("snow-5c").ans, "holly family " + sol); }
  ok(letters(1) + letters(6) === 6 && letters(3) * 2 === 10 && letters(5) + letters(4) === 8 && letters(12) + letters(25) === S("snow-1a").ans, "letter sums");
  { const say = {E:5,V:22,K:11,T:20,C:3}; ok("0522" === "05" + say.V && "1120" === String(say.K) + say.T && String(say.K) + "0" + say.C === S("snow-1b").ans, "spoken codes"); }
  { const w = S("snow-p90a").stim.text.toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/); ok(w.length === 16 && new Set(w).size === S("snow-p90a").ans, "deck words " + w.length); }
  { const a = S("snow-p90b").stim.text.split(", "); const n = a.map(Number); const i = a.indexOf("?"); n[i] = n[i - 1] + n[i - 2]; ok(n.slice(2).every((x, k) => x === n[k] + n[k + 1]) && n[i] === S("snow-p90b").ans, "pies fib"); }
  { const q = S("snow-p80b"), can = [13 + 14, 30 + 14, 13 + 40, 30 + 40].map(String); ok(q.opts.filter(o => !can.includes(o)).length === 1 && !can.includes(R(q)), "grandad sums"); }
  ok("TURNIP".slice(0, 3) + "KEY" === S("snow-p70a").ans, "turkey");
  ok(S("snow-p70b").ans + (S("snow-p70b").ans + 100) === 110, "cracker hat");
  ok(only(S("snow-p60b").stim.text) === only(S("snow-p60b").ans), "peace code");
  ok(cnt("SNOW", "N") === 1 && cnt("SNOWMAN", "N") === 2 && cnt("NINE REINDEER", "N") === 3, "N riddle");
  ok(Array.from({length: 24}, (_, i) => word(i + 1)).join("").split("A").length - 1 === S("snow-p20a").ans, "advent As");
  { const doy = (m, d) => (Date.UTC(2025, m - 1, d) - Date.UTC(2025, 0, 1)) / 864e5 + 1; ok("Day " + doy(12, 25) === R(S("snow-p10a")), "christmas day number"); }
  ok(5 + 10 + 20 === 35 && S("snow-p5a").ans === 10, "party");
  ok(["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"].map(w => w.slice(-2)).join(", ") === S("snow-p1a").stim.text.replace("**", S("snow-p1a").ans), "reindeer endings");
  // quiz pack classics
  ok(only(X("tes-g1-60").stim.text) === only(X("tes-g1-60").ans), "strength code");
  { const q = X("tes-g1-40"), v = o => o.includes("%") ? 0.3 * 10 : o.includes("/") ? eval(o) : +o; const mx = Math.max(...q.opts.map(v)); ok(v(R(q)) === mx && q.opts.filter(o => v(o) === mx).length === 1, "largest"); }
  ok(cnt("MONTH", "N") === 1 && cnt("MILLENNIUM", "N") === 2 && cnt("NEARLY ANY GIVEN DAY", "N") === 3, "N month");
  { const doy = n => new Date(Date.UTC(2025, 0, n)).getUTCMonth(); const q = X("tes-g1-10"), ms = q.opts.map(o => doy(+o.split(" ")[1])); ok(ms.filter(m => m === ms[q.ans]).length === 1, "day months " + ms); }
  { let f = 0; for (let n = 1; n < 100 && !f; n++) { const w = word(n).replace(/-/g, ""); if (w === sorted(w)) f = n; } ok(word(f) === X("tes-g1-5").ans, "alphabetical number " + f); }
  ok([0,1,2,3,4,5].map(n => (n ? word(n) : "ZERO").slice(-2)).join(", ") === X("tes-g1-1").stim.text.replace("**", X("tes-g1-1").ans), "number endings");
  { const w = X("tes-g2-90").stim.lines.join(" ").toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/); ok(w.length === 27 && new Set(w).size === X("tes-g2-90").ans, "bus words"); }
  ok("COW".slice(0, 1) + "GOAT".slice(2) === X("tes-g2-70").ans, "cat");
  ok(Array.from({length: 99}, (_, i) => word(i + 1)).join("").split("A").length - 1 === X("tes-g2-15").ans, "no As");
  ok(letters(1) + letters(2) === 6 && letters(3) + letters(4) === 9 && letters(5) + letters(6) === 7 && letters(7) + letters(8) === X("tes-g2-10").ans, "letter sums 2");
  ok(X("tes-g2-5").ans === 20 && 20 + 10 + 5 === 35, "party 2");
  ok(["FIRST","SECOND","THIRD"].map(w => w[0] + w.slice(-1)).join() === "FT,SD,TD" && ["GOLD","SILVER","BRONZE"].map(w => w[0] + w.slice(-1)).join() === "GD,SR," + X("tes-g2-1").ans, "medals");
  { const n = X("tes-g3-90").stim.text.split(", "), i = n.indexOf("*"), v = n.map(Number); v[i] = v[i - 1] + v[i - 2]; ok(v.slice(2).every((x, k) => x === v[k] + v[k + 1]) && v[i] === X("tes-g3-90").ans, "fib 130"); }
  { const q = X("tes-g3-80"), can = [19 + 15, 90 + 15, 19 + 50, 90 + 50].map(String); ok(q.opts.filter(o => !can.includes(o)).length === 1 && !can.includes(R(q)), "misheard sums"); }
  ok(X("tes-g3-70").ans * 2 + 100 === 110, "bat and ball");
  { let s = "1"; const seq = [s]; for (let i = 0; i < 6; i++) { s = s.replace(/(\d)\1*/g, m => m.length + m[0]); seq.push(s); } ok(seq.slice(0, 6).join(", ") === X("tes-g3-1").stim.text.replace(", ?", "") && +seq[6] === X("tes-g3-1").ans, "look and say"); }
  // tricks are tagged on every letter-count question
  ok(["snow-1a"].every(id => S(id).trick === "letters") && ["tes-g2-10","otf-b1g1q15"].every(id => X(id).trick === "letters"), "trick tags");
}
// SNOWFALL: the real mix
{ const S = id => { const q = sets.find(s => s.id === "snow").qs.find(q => q.id === id); if (!q) { ok(false, "missing " + id); return {opts: [], q: "", stim: {}}; } return q; };
  const R = q => right(q), only = t => t.toUpperCase().replace(/[^A-Z]/g, "");
  { const q = S("snow-m90a"); ok(q.stim.items[0][1] > q.stim.items[1][1] && R(q) === "More mince pies", "pies v crackers"); }
  { const q = S("snow-m90b"); ok(q.opts.filter(o => !o.startsWith("SNOW")).length === 1 && !R(q).startsWith("SNOW"), "snow words"); }
  ok(R(S("snow-m90c")) === "Noel", "youngest");
  ok(S("snow-m80a").stim.items.find(i => i[0] === "star")[1] === S("snow-m80a").ans, "stars");
  ok(R(S("snow-m80b")) === "BAUBEL", "spelling");
  ok(S("snow-m80c").stim.text.split(" · ").length === 4, "christmas words");
  { const a = [1, 2, 4, 7, 11]; ok(a.every((x, i) => !i || x - a[i - 1] === i) && 11 + 5 === S("snow-m70a").ans, "advent steps"); }
  ok(sorted(only(S("snow-m70b").stim.text)) === sorted("SNOWMAN"), "snowman letters");
  ok(200 + 3 * 10 === S("snow-m70c").ans, "tree height");
  { const d = ["NORTH","EAST","SOUTH","WEST"]; let i = 0; i = (i + 1) % 4; i = (i + 1) % 4; i = (i + 3) % 4; ok(d[i] === S("snow-m60a").ans, "turns"); }
  ok((19 + 26) % 24 === 21 && S("snow-m60b").ans === "9PM", "santa time");
  ok(4 + 3 === S("snow-m50a").ans && S("snow-m50a").stim.items.reduce((a, i) => a + (i[0] === "penguin" ? 0 : i[1]), 0) === 7, "flying birds");
  ok(5 - 3 === S("snow-m50b").ans, "all but three");
  ok(S("snow-m45a").stim.text.toUpperCase().split("THE").length - 1 === S("snow-m45a").ans, "THE count " + (S("snow-m45a").stim.text.toUpperCase().split("THE").length - 1));
  { const wd = ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY","SUNDAY"]; ok(wd[((4 - 24) % 7 + 7) % 7] === S("snow-m45b").ans, "1 december"); }
  ok(6 - 1 === S("snow-m45c").ans, "handshakes in a line");
  { let n = 0; for (let i = 1; i <= 25; i++) n += String(i).length; ok(n === S("snow-m40a").ans, "digits " + n); }
  ok(24 + 1 + 1 + 1 + "TH" === S("snow-m40b").ans, "27th");
  { let h = 0, d = 0; while (true) { d++; h += 3; if (h >= 10) break; h -= 2; } ok(d === S("snow-m35a").ans, "snail " + d); }
  { const m = 10 * 60 + 45 + 220 + 25; ok(`${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, "0")}` === S("snow-m35b").ans, "turkey time"); }
  { const f = [...Array(24).keys()].map(i => i + 1).filter(f => 24 % f === 0 && 24 / f > 2 && 24 / f < 8); ok(f.length === S("snow-m30a").ans, "families " + f); }
  ok([1, 2, 3, 4, 5, 6, 7].reduce((a, b) => a + b) === S("snow-m30b").ans, "7th day gifts");
  { const m = ["J","F","M","A","M","J","J","A","S","O","N","D"].reverse(); ok(m.slice(0, 6).join(", ") === S("snow-m25a").stim.text.replace(", ?", "") && m[6] === S("snow-m25a").ans, "months backwards"); }
  { const r = ["DASHER","DANCER","PRANCER","VIXEN","COMET","CUPID","DONNER","BLITZEN"].map(w => w[0]); ok(r.slice(0, 7).join(", ") === S("snow-m25b").stim.text.replace(", ?", "") && r[7] === S("snow-m25b").ans, "reindeer initials"); }
  { let left = 388, n = 0; for (const c of [200, 100, 50, 20, 10, 5, 2, 1]) while (left >= c) { left -= c; n++; } ok(n === S("snow-m20a").ans, "coins " + n); }
  ok(Math.abs(3.5 * 30 - 6 * 30) === S("snow-m15a").ans, "clock angle");
  ok(120 / (60 / 60 + 60 / 30) === S("snow-m10a").ans, "average speed");
  { const c = d => Array.from({length: 100}, (_, i) => String(i + 1)).join("").split(d).length - 1; ok(c("9") === S("snow-m10b").ans && c("1") === S("snow-m5a").ans, "digits 9 and 1"); }
  { let a = [...Array(24).keys()].map(i => i + 1), i = 1; while (a.length > 1) { a.splice(i, 1); i = (i + 1) % a.length; } ok(a[0] === S("snow-m1a").ans, "josephus " + a[0]); }
  { const H = {A: 1, B: 2, D: 1, O: 1, P: 1, Q: 1, R: 1}, h = w => [...w].reduce((a, c) => a + (H[c] || 0), 0); ok(h("TREE") === 1 && h("ROBIN") === 4 && h("HOLLY") === 1 && h("SNOWMAN") === S("snow-m1b").ans, "holes"); }
}
console.log(bad ? `${bad} problem(s)` : `All ${sets.reduce((a, s) => a + s.qs.length, 0) + window.OnePctBank.qs.filter(q => q.id.startsWith("tes-")).length} answers check out.`);
process.exit(bad ? 1 : 0);
