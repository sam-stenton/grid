'use strict';
/* Short Fuse engine (mock-up 2): battle mode only.
   17x11 grid, one-axis movement (diagonal input only helps you turn corners), no bomb timers shown,
   remote detonator, ring-by-ring sudden death, bot difficulty levels. */
const DIRS={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
const E={W:17,H:11,HB:.36,clock:0,events:[],frame:0};
(function(){
const BOT={
 beginner: {think:.5, chance:.45,thr:2.8,hunt:0,  mistake:.22,wander:.9},
 easy:     {think:.32,chance:.7, thr:2.3,hunt:.3, mistake:.1, wander:.6},
 medium:   {think:.2, chance:.9, thr:1.9,hunt:.8, mistake:.035,wander:.4},
 hard:     {think:.12,chance:.97,thr:1.6,hunt:1.6,mistake:.01,wander:.25},
 legendary:{think:.07,chance:1,  thr:1.3,hunt:2.6,mistake:0,  wander:.15}};
E.BOT=BOT;
function hash(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)}
E.hash=hash;
const pillarAt=(x,y)=>x%2===0&&y%2===0;E.pillarAt=pillarAt;
function pickPower(){const r=Math.random()*100;return r<26?'bomb':r<52?'fire':r<68?'speed':r<80?'kick':r<90?'shield':'remote'}
/* cfg: {roster:[{name,team,col,bot}], spawns, time, fuse, intro, soft, botLevel, sdGap} */
E.reset=function(cfg){
 E.cfg=cfg;const w=E.W=cfg.w||17,h=E.H=cfg.h||11,sp=cfg.spawns;
 E.map=[];E.items={};E.bombs=[];E.flames=[];E.falling=[];E.warn=new Set();E.events=[];
 E.time=cfg.time||120;E.phase='intro';E.introT=cfg.intro===undefined?3.4:cfg.intro;E.clock=0;E.result=null;E.koOrder=[];E._lc=null;
 E.sd={on:false,ring:0,stage:'wait',t:0};
 const hz=E.hz=cfg.hz||{},clr=new Set((hz.lasers||[]).map(([x,y])=>x+','+y)),near=(x,y)=>clr.has(x+','+y)||sp.some(s=>Math.abs(x-s[0])+Math.abs(y-s[1])<=2);
 E.darts=[];E.traps=(hz.darts||[]).map((d,i)=>({row:d[0],dir:d[1],t:6+i*5.5,stage:'wait'}));
 for(let y=0;y<h;y++){const row=[];for(let x=0;x<w;x++){let v=0;
  if(x===0||y===0||x===w-1||y===h-1||pillarAt(x,y))v=1;
  else if(!near(x,y))v=Math.random()<(cfg.soft===undefined?.7:cfg.soft)?2:0;
  row.push(v)}E.map.push(row)}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(E.map[y][x]===2&&Math.random()<.32)E.items[x+','+y]={k:pickPower(),born:-9};
 E.players=cfg.roster.map((r,i)=>({id:i,name:r.name,team:r.team,col:r.col,x:sp[i][0],y:sp[i][1],face:'d',axis:1,want:0,lastIn:[0,0],moving:false,walk:0,alive:true,inv:0,
  maxB:1,range:2,spd:cfg.speed||3.3,kick:false,shield:0,remote:false,placed:0,kos:0,bot:!!r.bot,lv:BOT[cfg.botLevel||'medium'],think:Math.random()*.3,tgt:null,stuck:0,lx:0,ly:0,squash:0,lastBomb:-9,detT:0}));
 E.rings=buildRings();
};
function buildRings(){const out=[];for(let k=0;;k++){const cells=[];for(let y=1;y<E.H-1;y++)for(let x=1;x<E.W-1;x++){if(Math.min(x-1,y-1,E.W-2-x,E.H-2-y)===k)cells.push([x,y])}if(!cells.length)break;out.push(cells)}return out}
const tile=p=>[Math.round(p.x),Math.round(p.y)];E.tile=tile;
function bombAt(x,y){for(const b of E.bombs)if(b.x===x&&b.y===y)return b;return null}E.bombAt=bombAt;
function boxOver(p,tx,ty){return Math.abs(p.x-tx)<.5+E.HB&&Math.abs(p.y-ty)<.5+E.HB}
function solid(tx,ty,p){if(tx<0||ty<0||tx>=E.W||ty>=E.H)return true;if(E.map[ty][tx])return true;for(const b of E.bombs){if(b.x===tx&&b.y===ty){if(p&&b.pass.has(p.id))continue;return true}}return false}
E.solid=solid;
function boxSolid(nx,ny,p){const HB=E.HB,c0=Math.floor(nx-HB+.5),c1=Math.floor(nx+HB+.5),r0=Math.floor(ny-HB+.5),r1=Math.floor(ny+HB+.5);for(let ty=r0;ty<=r1;ty++)for(let tx=c0;tx<=c1;tx++)if(solid(tx,ty,p))return true;return false}
/* move along one axis; if blocked and the box straddles a free lane, slide toward it (corner assist) */
function moveAxis(p,ax,d,assist,kick){if(!d)return;const HB=E.HB,nx=p.x+(ax===0?d:0),ny=p.y+(ax===1?d:0);if(!boxSolid(nx,ny,p)){p.x=nx;p.y=ny;return}
 const pos=d>0;
 if(ax===0){const tx=pos?Math.floor(nx+HB+.5):Math.floor(nx-HB+.5),edge=pos?tx-.5-HB-.001:tx+.5+HB+.001;if((pos&&edge>p.x)||(!pos&&edge<p.x))p.x=edge;
  const r0=Math.floor(p.y-HB+.5),r1=Math.floor(p.y+HB+.5);
  if(kick&&p.kick)tryKick(p,b=>b.x===tx&&(b.y===r0||b.y===r1)&&Math.abs(b.y-p.y)<.6,pos?1:-1,0);
  if(assist&&r0!==r1){const s0=solid(tx,r0,p),s1=solid(tx,r1,p);if(s0!==s1){const fr=s0?r1:r0,dist=fr-p.y;moveAxis(p,1,Math.sign(dist)*Math.min(Math.abs(dist),Math.abs(d)),false)}}}
 else{const ty=pos?Math.floor(ny+HB+.5):Math.floor(ny-HB+.5),edge=pos?ty-.5-HB-.001:ty+.5+HB+.001;if((pos&&edge>p.y)||(!pos&&edge<p.y))p.y=edge;
  const c0=Math.floor(p.x-HB+.5),c1=Math.floor(p.x+HB+.5);
  if(kick&&p.kick)tryKick(p,b=>b.y===ty&&(b.x===c0||b.x===c1)&&Math.abs(b.x-p.x)<.6,0,pos?1:-1);
  if(assist&&c0!==c1){const s0=solid(c0,ty,p),s1=solid(c1,ty,p);if(s0!==s1){const fr=s0?c1:c0,dist=fr-p.x;moveAxis(p,0,Math.sign(dist)*Math.min(Math.abs(dist),Math.abs(d)),false)}}}}
function tryKick(p,match,dx,dy){const bb=E.bombs.find(b=>match(b)&&!b.sl&&!b.pass.has(p.id));if(bb){bb.sl={dx,dy,sp:7};bb.prog=0;E.events.push({type:'kick',x:bb.x,y:bb.y})}}
function centre(p,ax,dt,dir){const v=ax===0?p.x:p.y;let tg=Math.round(v);
 if(dir){const ahead=(ax===0?Math.round(p.y):Math.round(p.x))+dir,fr=l=>!(ax===0?solid(l,ahead,p):solid(ahead,l,p));if(!fr(tg)){const alt=tg+(v>tg?1:-1);if(Math.abs(alt-v)<.5&&fr(alt))tg=alt;else if(Math.abs(tg-v)>.02)return}}
 const o=tg-v;if(Math.abs(o)>.001&&Math.abs(o)<.45)moveAxis(p,ax,Math.sign(o)*Math.min(Math.abs(o),p.spd*1.3*dt),false)}
E.placeBomb=function(p){if(!p.alive||E.phase!=='play')return false;const[x,y]=tile(p);if(p.placed>=p.maxB||bombAt(x,y)||E.map[y][x]!==0)return false;
 const pass=new Set();for(const q of E.players)if(q.alive&&boxOver(q,x,y))pass.add(q.id);
 const fuse=E.cfg.fuse||3,rem=p.remote;
 E.bombs.push({x,y,fx:x,fy:y,t:rem?12:fuse,fuse,remote:rem,range:p.range,o:p.id,team:p.team,sl:null,prog:0,pass,born:E.clock});p.placed++;p.squash=1;p.lastBomb=E.clock;E.events.push({type:'place',x,y,o:p.id});return true};
E.detonate=function(p){if(!p||!p.alive||E.phase!=='play')return false;const own=E.bombs.filter(b=>b.o===p.id&&b.remote).sort((a,b)=>a.born-b.born);if(!own.length)return false;own[0].t=0;own[0].remote=false;E.events.push({type:'detonate',o:p.id});return true};
/* one-axis movement. Single direction: move that way, slide round corners, keep centred in the lane.
   Two directions (diagonal): treat the newly pressed one as "turn here", carry on along the current
   lane and turn the moment the side lane is open. Never drift sideways. */
function updatePlayer(p,dt,inp){
 const ix=inp[0],iy=inp[1],step=p.spd*dt,ox=p.x,oy=p.y,prev=p.lastIn;
 if(ix&&iy){if(prev[0]&&!prev[1])p.want=1;else if(prev[1]&&!prev[0])p.want=0;else if(!prev[0]&&!prev[1])p.want=1-p.axis}
 p.lastIn=[ix,iy];
 if(ix&&!iy){p.axis=0;moveAxis(p,0,ix*step,true,true);centre(p,1,dt,ix)}
 else if(iy&&!ix){p.axis=1;moveAxis(p,1,iy*step,true,true);centre(p,0,dt,iy)}
 else if(ix&&iy){
  const A=p.want,B=1-A,va=A===0?ix:iy,vb=B===0?ix:iy;
  if(p.axis===A){moveAxis(p,A,va*step,true,true);centre(p,B,dt,va);
   if(Math.abs(p.x-ox)+Math.abs(p.y-oy)<step*.15){p.x=ox;p.y=oy;p.axis=B;moveAxis(p,B,vb*step,true,true);centre(p,A,dt,vb)}}
  else{const posB=B===0?p.x:p.y,cB=Math.round(posB),off=cB-posB,laneA=Math.round(A===0?p.x:p.y);
   const tx=A===0?laneA+va:cB,ty=A===1?laneA+va:cB;
   if(!solid(tx,ty,p)&&Math.abs(off)<.46&&off*vb>=-.16){
    const m=Math.min(Math.abs(off),step);moveAxis(p,B,Math.sign(off)*m,false);
    const now=B===0?p.x:p.y;if(Math.abs(cB-now)<.002){if(B===0)p.x=cB;else p.y=cB;p.axis=A;moveAxis(p,A,va*(step-m),true,true)}}
   else{moveAxis(p,B,vb*step,true,true);centre(p,A,dt,vb)}}}
 const mv=Math.hypot(p.x-ox,p.y-oy);p.moving=mv>dt*.4;if(p.moving)p.walk+=dt*(.6+p.spd*.12);
 if(p.moving){const dx=p.x-ox,dy=p.y-oy;p.face=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u')}
 else if(ix||iy){p.face=(ix&&(!iy||p.axis===0))?(ix>0?'r':'l'):(iy>0?'d':'u')}
 for(const b of E.bombs)if(b.pass.has(p.id)&&!boxOver(p,b.x,b.y))b.pass.delete(p.id);
 const[ux,uy]=tile(p),k=ux+','+uy,it=E.items[k];if(it&&Math.hypot(p.x-ux,p.y-uy)<.6&&E.clock-it.born>.45){delete E.items[k];pickUp(p,it,ux,uy)}}
function pickUp(p,it,x,y){
 if(it.k==='bomb')p.maxB=Math.min(8,p.maxB+1);else if(it.k==='fire')p.range=Math.min(8,p.range+1);else if(it.k==='speed')p.spd=Math.min(5.3,p.spd+.4);
 else if(it.k==='kick')p.kick=true;else if(it.k==='shield')p.shield=1;else if(it.k==='remote')p.remote=true;
 E.events.push({type:'pick',x,y,o:p.id,k:it.k})}
function blastCells(x,y,r,set){set.add(x+','+y);for(const d in DIRS){const v=DIRS[d];for(let i=1;i<=r;i++){const X=x+v[0]*i,Y=y+v[1]*i;if(E.map[Y][X]===1)break;set.add(X+','+Y);if(E.map[Y][X]===2)break}}}
E.blastCells=blastCells;
function explode(b){E.bombs.splice(E.bombs.indexOf(b),1);const o=E.players[b.o];if(o&&!b.mega)o.placed=Math.max(0,o.placed-1);
 const cells=[{x:b.x,y:b.y,dist:0,dir:null,end:false}],crates=[];
 for(const d in DIRS){const v=DIRS[d];for(let i=1;i<=b.range;i++){const X=b.x+v[0]*i,Y=b.y+v[1]*i;if(E.map[Y][X]===1)break;
  const soft=E.map[Y][X]===2;cells.push({x:X,y:Y,dist:i,dir:d,end:soft||i===b.range});
  if(soft){E.map[Y][X]=0;crates.push([X,Y]);break}
  const ob=bombAt(X,Y);if(ob){ob.t=Math.min(ob.t,.08);ob.remote=false}
  const k=X+','+Y,it=E.items[k];if(it&&E.clock-it.born>.6){delete E.items[k];E.events.push({type:'burnitem',x:X,y:Y})}}}
 for(const c of cells){const ex=E.flames.find(f=>f.x===c.x&&f.y===c.y);if(ex){ex.t=.55;ex.o=b.o}else E.flames.push({x:c.x,y:c.y,t:.55,max:.55,o:b.o,dir:c.dir,end:c.end,cx:b.x,cy:b.y})}
 E.events.push({type:'boom',x:b.x,y:b.y,cells,o:b.o,team:b.team,crates,mega:!!b.mega});
 for(const[X,Y]of crates)E.events.push({type:'crate',x:X,y:Y})}
function kill(p,by){p.alive=false;const killer=by>=0&&by!==p.id?E.players[by]:null;if(killer)killer.kos++;E.koOrder.push(p.id);E.events.push({type:'ko',id:p.id,by,x:p.x,y:p.y})}
/* ---------- bots ---------- */
let dzc=null;
function danger(){if(dzc&&dzc.f===E.frame)return dzc.s;const s=new Set();for(const f of E.flames)s.add(f.x+','+f.y);for(const f of E.falling)s.add(f.x+','+f.y);for(const k of E.warn)s.add(k);for(const b of E.bombs)blastCells(b.x,b.y,b.range,s);if(E.hz)hazardCells(s);dzc={f:E.frame,s};return s}
E.danger=danger;
function enemyDist(p,x,y){let best=99;for(const o of E.players)if(o!==p&&o.alive){const[ox,oy]=tile(o);best=Math.min(best,Math.abs(ox-x)+Math.abs(oy-y))}return best}
function bombValue(p,x,y){let v=0;const s=new Set();blastCells(x,y,p.range,s);for(const k of s){const[X,Y]=k.split(',').map(Number);if(E.map[Y][X]===2)v+=2}
 for(const o of E.players)if(o!==p&&o.alive&&o.inv<=0){const[ox,oy]=tile(o);if(s.has(ox+','+oy))v+=3+p.lv.hunt}
 return v}
function canEscape(p,sx,sy){const s=new Set(danger());blastCells(sx,sy,p.range,s);const q=[[sx,sy,0]],seen=new Set([sx+','+sy]);let i=0;while(i<q.length){const[x,y,d]=q[i++];if(!s.has(x+','+y))return true;if(d>=7)continue;for(const dd in DIRS){const v=DIRS[dd],X=x+v[0],Y=y+v[1],k=X+','+Y;if(seen.has(k)||E.map[Y][X]!==0||bombAt(X,Y))continue;seen.add(k);q.push([X,Y,d+1])}}return false}
function decide(p,sx,sy,atC){const dz=danger(),here=sx+','+sy,L=p.lv;
 if(dz.has(here))return bfsBest(p,sx,sy,(x,y,d)=>dz.has(x+','+y)?-1:10-d,false,12);
 if(atC&&p.placed<p.maxB&&!bombAt(sx,sy)&&E.clock-p.lastBomb>.6){const bv=bombValue(p,sx,sy);
  if(bv>=L.thr&&Math.random()<L.chance&&(Math.random()<L.mistake||canEscape(p,sx,sy))){E.placeBomb(p);return null}}
 return bfsBest(p,sx,sy,(x,y,d)=>{const it=E.items[x+','+y];let s=0;if(it&&E.clock-it.born>.4)s+=5;
  if(p.placed<p.maxB)s+=Math.min(6,bombValue(p,x,y))*.9;
  if(L.hunt)s+=Math.max(0,6-enemyDist(p,x,y))*L.hunt*.35;
  return s-d*.45+Math.random()*L.wander*1.5},true,13)}
function bfsBest(p,sx,sy,score,avoid,maxD){const dz=danger(),q=[[sx,sy,null,0]],seen=new Set([sx+','+sy]);let best=null,bs=-1e9,i=0;
 while(i<q.length){const[x,y,first,d]=q[i++];if(d>0){const s=score(x,y,d);if(s>bs){bs=s;best=first}}if(d>=maxD)continue;
  for(const dd in DIRS){const v=DIRS[dd],X=x+v[0],Y=y+v[1],k=X+','+Y;if(seen.has(k)||E.map[Y][X]!==0||bombAt(X,Y))continue;if(E.flames.some(f=>f.x===X&&f.y===Y)||E.falling.some(f=>f.x===X&&f.y===Y))continue;if(avoid&&dz.has(k))continue;seen.add(k);q.push([X,Y,first||dd,d+1])}}
 if(best&&bs>-1){const v=DIRS[best];return{x:sx+v[0],y:sy+v[1]}}return null}
function botIn(p,dt){const[sx,sy]=tile(p),dz=danger(),atC=Math.abs(p.x-sx)<.14&&Math.abs(p.y-sy)<.14;p.think-=dt;
 if(Math.hypot(p.x-p.lx,p.y-p.ly)<dt*.4)p.stuck+=dt;else p.stuck=0;p.lx=p.x;p.ly=p.y;
 // remote: set it off once clear of the blast
 if(p.remote&&E.bombs.some(b=>b.o===p.id&&b.remote&&E.clock-b.born>.7)&&!dz.has(sx+','+sy)){p.detT+=dt;if(p.detT>p.lv.think*2){p.detT=0;E.detonate(p)}}
 const reached=p.tgt&&Math.abs(p.x-p.tgt.x)<.1&&Math.abs(p.y-p.tgt.y)<.1;
 const bad=p.tgt&&(solid(p.tgt.x,p.tgt.y,p)||(dz.has(p.tgt.x+','+p.tgt.y)&&!dz.has(sx+','+sy)));
 if(p.think<=0&&(!p.tgt||reached||bad||p.stuck>.5||dz.has(sx+','+sy))){p.think=p.lv.think;p.stuck=0;const t=decide(p,sx,sy,atC);p.tgt=t||(atC?{x:sx,y:sy}:p.tgt)}
 if(!p.tgt)return[0,0];const dx=p.tgt.x-p.x,dy=p.tgt.y-p.y;
 if(p.tgt.x!==sx)return[Math.sign(dx),0];if(p.tgt.y!==sy)return[0,Math.sign(dy)];
 if(Math.abs(dx)>.04)return[Math.sign(dx),0];if(Math.abs(dy)>.04)return[0,Math.sign(dy)];return[0,0]}
/* ---------- sudden death: rings close in one at a time with a warning first ---------- */
function suddenDeath(dt){const S=E.sd;if(!S.on){S.on=true;S.stage='warn';S.t=2.4;S.ring=0;setWarn(0);E.events.push({type:'sudden'});return}
 S.t-=dt;if(S.t>0)return;
 if(S.stage==='warn'){for(const[x,y]of E.rings[S.ring])if(E.map[y][x]!==1)E.falling.push({x,y,t:.4,max:.4});E.warn=new Set();S.stage='gap';S.t=E.cfg.sdGap||7;S.ring++;
  if(S.ring>=E.rings.length-1){S.stage='end';S.t=20}}
 else if(S.stage==='gap'){setWarn(S.ring);S.stage='warn';S.t=2.4;E.events.push({type:'warnring',ring:S.ring})}
 else if(S.stage==='end'){E.phase='over';E.result={winner:-1};E.events.push({type:'over'})}}
function setWarn(r){E.warn=new Set();for(const[x,y]of E.rings[r])if(E.map[y][x]!==1)E.warn.add(x+','+y)}
/* ---------- arena hazards ----------
   belts: [row, dir, x0, x1] carry monkeys and bombs along the row; lasers: [x, y] a beam across that cell, on and off;
   ice: (x, y) => bool, a frozen lake; darts: [row, dir] a trap in the wall that fires along the row every few seconds */
const BELT_SPD=1.5;
E.laser=(i,tt)=>{const u=(tt+i*2.5)%5;return u<2.2?1:u>4.2?-1:0};   // 1 on, -1 warming up, 0 off
function onBelt(x,y){for(const b of E.hz.belts||[])if(b[0]===y&&x>=b[2]&&x<=b[3])return b;return null}
E.onBelt=onBelt;
function belt(p,dt){const[x,y]=tile(p),b=onBelt(x,y);if(b&&Math.abs(p.y-y)<.3)moveAxis(p,0,b[1]*BELT_SPD*dt,false,false)}
function zap(p,why){if(p.inv>0)return;if(p.shield){p.shield=0;p.inv=1.3;E.events.push({type:'shield',id:p.id});return}kill(p,-1);E.events.push({type:why,x:p.x,y:p.y,id:p.id})}
function hazards(dt){const hz=E.hz;
 for(const b of E.bombs){if(b.sl)continue;const bl=onBelt(b.x,b.y);if(!bl){b.bp=0;continue}
  const X=b.x+bl[1],free=E.map[b.y][X]===0&&!bombAt(X,b.y)&&!E.players.some(q=>q.alive&&!b.pass.has(q.id)&&boxOver(q,X,b.y));
  if(!free){b.bp=0;continue}b.bp=(b.bp||0)+dt*BELT_SPD;if(b.bp>=1){b.x=X;b.bp=0;for(const q of E.players)if(q.alive&&boxOver(q,b.x,b.y))b.pass.add(q.id)}
  b.fx=b.x+bl[1]*b.bp;b.fy=b.y}
 (hz.lasers||[]).forEach(([lx,ly],i)=>{if(E.laser(i,E.clock)!==1)return;for(const p of E.players)if(p.alive){const[x,y]=tile(p);if(x===lx&&y===ly)zap(p,'zap')}});
 for(const tr of E.traps){tr.t-=dt;
  if(tr.stage==='wait'&&tr.t<=0){tr.stage='warn';tr.t=1.6;E.events.push({type:'trapwarn',row:tr.row,dir:tr.dir})}
  else if(tr.stage==='warn'&&tr.t<=0){tr.stage='wait';tr.t=9+Math.random()*3;E.darts.push({row:tr.row,dir:tr.dir,x:tr.dir>0?0:E.W-1,stuck:-1});E.events.push({type:'dart',row:tr.row,dir:tr.dir})}}
 for(const d of E.darts){if(d.stuck>=0){d.stuck+=dt;continue}const nx=d.x+d.dir*7*dt,cx=Math.round(nx);
  if(cx<0||cx>=E.W||(E.map[d.row][cx]!==0&&cx!==(d.dir>0?0:E.W-1))){d.stuck=0;d.x=cx-d.dir*.5;continue}
  const bb=bombAt(cx,d.row);if(bb){bb.t=Math.min(bb.t,.05);bb.remote=false;d.stuck=0;d.x=cx-d.dir*.5;continue}
  d.x=nx;for(const p of E.players)if(p.alive&&Math.abs(p.y-d.row)<.45&&Math.abs(p.x-d.x)<.45){zap(p,'darthit');d.stuck=0}}
 E.darts=E.darts.filter(d=>d.stuck<.8)}
/* cells a bot should keep out of because of the arena itself */
function hazardCells(s){const hz=E.hz;(hz.lasers||[]).forEach(([lx,ly],i)=>{if(E.laser(i,E.clock)!==0||E.laser(i,E.clock+.6)!==0)s.add(lx+','+ly)});
 for(const tr of E.traps)if(tr.stage==='warn')for(let x=1;x<E.W-1;x++)s.add(x+','+tr.row);
 for(const d of E.darts)if(d.stuck<0)for(let x=1;x<E.W-1;x++)if((x-d.x)*d.dir>=0)s.add(x+','+d.row)}
/* ---------- update ---------- */
E.input=()=>[0,0];
E.update=function(dt){E.frame++;
 if(E.phase==='intro'){E.introT-=dt;const n=Math.ceil(E.introT-.4);if(n!==E._lc){E._lc=n;E.events.push({type:'count',n})}if(E.introT<=0){E.phase='play';E.events.push({type:'go'})}return}
 E.clock+=dt;
 for(const f of E.flames)f.t-=dt;E.flames=E.flames.filter(f=>f.t>0);
 if(E.phase==='play'){E.time=Math.max(0,E.time-dt);if(E.time<=0)suddenDeath(dt)}
 for(const b of E.bombs.slice()){b.t-=dt;
  if(b.sl){const s=b.sl;b.prog+=dt*s.sp;const blocked=(X,Y)=>!E.map[Y]||E.map[Y][X]!==0||E.bombs.some(q=>q!==b&&q.x===X&&q.y===Y)||E.players.some(q=>q.alive&&boxOver(q,X,Y));
   if(blocked(b.x+s.dx,b.y+s.dy)){b.sl=null;b.prog=0}
   while(b.prog>=1&&b.sl){b.x+=s.dx;b.y+=s.dy;b.prog-=1;if(blocked(b.x+s.dx,b.y+s.dy)){b.sl=null;b.prog=0}}
   if(b.sl){b.fx=b.x+b.sl.dx*b.prog;b.fy=b.y+b.sl.dy*b.prog}else{b.fx=b.x;b.fy=b.y}}else{b.fx=b.x;b.fy=b.y}
  if(b.t<=0&&E.bombs.includes(b))explode(b)}
 if(E.phase==='play')hazards(dt);
 for(const f of E.falling.slice()){f.t-=dt;if(f.t<=0){E.falling.splice(E.falling.indexOf(f),1);E.map[f.y][f.x]=1;delete E.items[f.x+','+f.y];const ob=bombAt(f.x,f.y);if(ob){E.bombs.splice(E.bombs.indexOf(ob),1);const o=E.players[ob.o];if(o)o.placed=Math.max(0,o.placed-1)}
  E.events.push({type:'slam',x:f.x,y:f.y});for(const p of E.players)if(p.alive&&Math.round(p.x)===f.x&&Math.round(p.y)===f.y)kill(p,-1)}}
 for(const p of E.players){if(!p.alive)continue;
  if(p.inv>0)p.inv-=dt;p.squash=Math.max(0,p.squash-dt*5);
  if(E.phase==='play'){let inp=p.bot?botIn(p,dt):E.input(p);const[ix0,iy0]=tile(p),ice=E.hz.ice&&E.hz.ice(ix0,iy0);
   // ice: a little faster, and a phone player who lets go keeps sliding until something stops them
   if(ice&&!p.bot&&!inp[0]&&!inp[1]&&p.slide)inp=p.slide;
   const sp=p.spd;if(ice)p.spd=sp*1.25;updatePlayer(p,dt,inp);p.spd=sp;
   p.slide=ice&&p.moving?DIRS[p.face]:null;
   belt(p,dt)}else p.moving=false;
  const[tx,ty]=tile(p);if(p.inv<=0){const f=E.flames.find(f=>f.x===tx&&f.y===ty);if(f){if(p.shield){p.shield=0;p.inv=1.3;E.events.push({type:'shield',id:p.id})}else kill(p,f.o)}}}
 if(E.phase==='play'){const al=E.players.filter(p=>p.alive);if(al.length<=1){E.phase='over';E.result={winner:al[0]?al[0].id:-1};E.events.push({type:'over'})}}
};
})();
