/* Monkey Blast prototype · the match on the board. Adapted from the character lab's arena mock-up:
   same engine (engine.js) and rig (monkey.js), but the roster comes from the lobby, humans play from
   phones or the keyboard, and the computer monkeys fill the rest. */
{
const {make,Rig,render,TEAMS}=MB;
const OL='#2A1810',T=54,GW=17,GH=11,OX=(1280-T*GW)/2,OY=110;
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const SPAWNS=[[1,1],[15,9],[15,1],[1,9],[8,1],[8,9]];
const ITEMCOL={bomb:'#4C5BD8',fire:'#FF6A2B',speed:'#13B5CC',kick:'#8B5CF6',shield:'#25B85A',remote:'#EE4A7B'};
let STATS=[],rigs=[],faces=[],parts=[],shake=0,over=0,t=0,banner=null,count=null,deaths=[],ROSTER=[],OPTS=null,running=false,ended=false;
let W=1280,K=1,vis=true,dpr=1;

function newMatch(roster,opts){
  ROSTER=roster;OPTS=opts;ARENA=ARENAS[opts.arena]||ARENAS.temple;STATS=roster.map(()=>({kos:0,crates:0,picks:0,out:-1}));
  E.reset({roster:roster.map((r,i)=>({name:r.name,team:r.team,col:TEAMS[r.team][1],bot:!r.human})),spawns:SPAWNS.slice(0,roster.length),time:opts.time||120,fuse:2.6,intro:opts.intro===undefined?3.4:opts.intro,soft:.85,hz:ARENA.hz,botLevel:opts.level||'easy',sdGap:5,speed:opts.speed||3.1});
  rigs=roster.map(r=>new Rig(make(r.monkey,TEAMS[r.team][1]),{minPx:2.1}));rigs.forEach(g=>g.pitch=1);
  faces=roster.map(r=>new Rig(make(r.monkey,TEAMS[r.team][1]),{turn:.15}));
  parts=[];deaths=[];over=0;banner=null;count=null;t=0;ended=false;running=true;
}
/* ---------- small drawing helpers ---------- */
let c=ctx;
function rr(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function ell(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function hash(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)}

/* ---------- arenas: each has its own backdrop, floor and blocks ----------
   Every block in every arena has the same footprint: a top face from 5px above its cell down to a
   9px front face, so walls, pillars and crates always line up. Decoration stays inside the faces. */
const FH=9,BT=-5;
function slab(px,py,top,front){const ft=py+T-FH-2;c.lineJoin='round';c.lineWidth=3;c.strokeStyle=OL;
  c.fillStyle=front;c.fillRect(px+1.5,ft,T-3,FH+.5);c.strokeRect(px+1.5,ft,T-3,FH+.5);
  c.fillStyle=top;c.fillRect(px+1.5,py+BT,T-3,ft-py-BT);c.strokeRect(px+1.5,py+BT,T-3,ft-py-BT);return ft}
/* draw inside the top face only, then put the outline back on top */
function inTop(px,py,f){const ft=py+T-FH-2;c.save();c.beginPath();c.rect(px+1.5,py+BT,T-3,ft-py-BT);c.clip();f(ft);c.restore();
  c.lineWidth=3;c.strokeStyle=OL;c.strokeRect(px+1.5,py+BT,T-3,ft-py-BT)}
function inFront(px,py,f){const ft=py+T-FH-2;c.save();c.beginPath();c.rect(px+1.5,ft,T-3,FH+.5);c.clip();f(ft);c.restore();
  c.lineWidth=3;c.strokeStyle=OL;c.strokeRect(px+1.5,ft,T-3,FH+.5)}
function shadows(map){c.fillStyle=ARENA.shadow;for(let y=0;y<GH-1;y++)for(let x=0;x<GW;x++)if(map[y][x]&&!map[y+1][x]){c.fillRect(OX+x*T+3,OY+(y+1)*T-1,T-6,7)}}
function cog(cx,cy,r,n,rot,fill,line=3){c.save();c.translate(cx,cy);c.rotate(rot);c.beginPath();const ti=Math.max(3,r*.2),w=Math.PI/n*.5;
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n;const P=(rad,ang)=>c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad);P(r-ti,a-w*1.25);P(r,a-w*.7);P(r,a+w*.7);P(r-ti,a+w*1.25)}
  c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=line;c.strokeStyle=OL;c.lineJoin='round';c.stroke();
  c.beginPath();c.arc(0,0,r*.36,0,7);c.fillStyle=OL;c.fill();c.beginPath();c.arc(0,0,r*.62,0,7);c.lineWidth=Math.max(1.5,line*.6);c.strokeStyle='rgba(42,24,16,.45)';c.stroke();c.restore()}

/* ===== Frostbite Peaks: a frozen lake under the northern lights ===== */
const ICE=(x,y)=>Math.abs(x-8)+Math.abs(y-5)<=5&&!(x%2===0&&y%2===0);
function frostBackdrop(){
  let g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,'#0A1330');g.addColorStop(.55,'#173663');g.addColorStop(1,'#2F6491');c.fillStyle=g;c.fillRect(0,0,1280,720);
  for(let i=0;i<70;i++){const h=hash(i,3),x=h%1280,y=(h>>>12)%420,a=.35+.35*Math.sin(t*(1+(h%5)*.4)+i);c.fillStyle=`rgba(235,245,255,${a})`;c.fillRect(x,y,(h%3)?1.6:2.4,(h%3)?1.6:2.4)}
  // the northern lights: three soft ribbons
  c.save();c.globalCompositeOperation='lighter';
  [['#4CF0C0',90,.42],['#7FA8FF',150,.3],['#B07CFF',200,.22]].forEach(([col,y0,a],k)=>{
    const top=x=>y0+Math.sin(x*.004+t*.25+k*2)*46+Math.sin(x*.011-t*.18+k)*16,hgt=x=>120+50*Math.sin(x*.007+t*.3+k);
    c.beginPath();c.moveTo(0,top(0));for(let x=0;x<=1280;x+=20)c.lineTo(x,top(x));for(let x=1280;x>=0;x-=20)c.lineTo(x,top(x)+hgt(x));c.closePath();
    const gr=c.createLinearGradient(0,y0-50,0,y0+220);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.35,col);gr.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=a;c.fillStyle=gr;c.fill()});
  c.restore();
  // mountains: a lit face and a shadow face, snow caps with ragged edges
  const peak=(x,w,h,lit,dark)=>{const b=720,tx=x,ty=b-h;c.lineJoin='round';
    c.beginPath();c.moveTo(x-w/2,b);c.lineTo(tx,ty);c.lineTo(tx+w*.06,b);c.closePath();c.fillStyle=lit;c.fill();
    c.beginPath();c.moveTo(tx,ty);c.lineTo(x+w/2,b);c.lineTo(tx+w*.06,b);c.closePath();c.fillStyle=dark;c.fill();
    const s=.3;c.beginPath();c.moveTo(tx,ty);c.lineTo(tx-w/2*s,ty+h*s);c.lineTo(tx-w*.09,ty+h*s*.8);c.lineTo(tx-w*.04,ty+h*s*1.05);c.lineTo(tx+w*.02,ty+h*s*.82);c.lineTo(tx+w*.08,ty+h*s*1.08);c.lineTo(tx+w/2*s,ty+h*s);c.closePath();
    c.fillStyle='#F3F9FF';c.fill();c.save();c.clip();c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+w,b);c.lineTo(tx+w*.06,b);c.closePath();c.fillStyle='#BFD5EA';c.fill();c.restore();
    c.beginPath();c.moveTo(x-w/2,b);c.lineTo(tx,ty);c.lineTo(x+w/2,b);c.lineWidth=3;c.strokeStyle=OL;c.stroke()};
  peak(40,340,450,'#5C7FA6','#3E5F86');peak(190,260,300,'#4E739C','#34557C');peak(1250,360,470,'#5C7FA6','#3E5F86');peak(1090,260,290,'#4E739C','#34557C');
  // pines along the foot of the mountains
  const pine=(x,y,s)=>{c.fillStyle='#14304A';for(let k=0;k<3;k++){c.beginPath();c.moveTo(x,y-s*(1.3-k*.36)-s*.5);c.lineTo(x+s*(.42+k*.12),y-s*(.62-k*.36)+s*.0);c.lineTo(x-s*(.42+k*.12),y-s*(.62-k*.36));c.closePath();c.fill()}
    c.fillStyle='rgba(243,249,255,.9)';c.beginPath();c.moveTo(x,y-s*1.8);c.lineTo(x+s*.16,y-s*1.5);c.lineTo(x-s*.16,y-s*1.5);c.closePath();c.fill()};
  for(const[x,s]of[[18,46],[70,60],[128,40],[1150,44],[1205,62],[1262,42]])pine(x,720,s);
  // warm lanterns either side of the arena
  for(const x of[OX-40,OX+GW*T+40]){const y=OY+150;c.fillStyle='#5B3A24';rr(x-6,y,12,84,4);c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    const f=.85+.15*Math.sin(t*9+x)*Math.sin(t*5.3);const gl=c.createRadialGradient(x,y-26,2,x,y-26,90);gl.addColorStop(0,`rgba(255,196,110,${.55*f})`);gl.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=gl;c.fillRect(x-90,y-116,180,180);
    rr(x-17,y-50,34,46,6);c.fillStyle='#3B2A20';c.fill();c.stroke();rr(x-11,y-44,22,34,4);c.fillStyle=`rgb(255,${190+30*f|0},110)`;c.fill();
    c.beginPath();c.moveTo(x-22,y-48);c.quadraticCurveTo(x,y-66,x+22,y-48);c.closePath();c.fillStyle='#F3F9FF';c.fill();c.lineWidth=2.5;c.stroke()}
  // falling snow, near and far
  for(let i=0;i<90;i++){const h=hash(i,7),near=i%3===0,sp=near?46:24,x=((h%1280)+Math.sin(t*.6+i)*24+1280)%1280,y=((h>>>11)%760+t*(sp+(h%20)))%760-20;
    c.beginPath();c.arc(x,y,near?2.6:1.5,0,7);c.fillStyle=near?'rgba(255,255,255,.9)':'rgba(220,235,255,.6)';c.fill()}
}
let iceGrad=null;
function frostFloor(){
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(ICE(x,y))continue;const px=OX+x*T,py=OY+y*T;
    c.fillStyle=(x+y)%2?'#F1F6FA':'#E6EEF5';c.fillRect(px,py,T+.5,T+.5);const h=hash(x,y);
    if(h%5===0){c.fillStyle='rgba(150,180,210,.35)';c.beginPath();c.ellipse(px+14+h%22,py+20+(h>>4)%18,5,3,.4,0,7);c.fill()}
    if(h%7===1){const a=Math.max(0,Math.sin(t*1.7+h%50));if(a>.6){const sx=px+10+h%34,sy=py+10+(h>>5)%34,r=3*a;c.strokeStyle=`rgba(255,255,255,${a})`;c.lineWidth=1.5;c.beginPath();c.moveTo(sx-r,sy);c.lineTo(sx+r,sy);c.moveTo(sx,sy-r);c.lineTo(sx,sy+r);c.stroke()}}}
  // the frozen lake: one sheet of glassy ice with cracks, trapped bubbles and a moving glint
  const lake=()=>{c.beginPath();for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(ICE(x,y))c.rect(OX+x*T,OY+y*T,T+.5,T+.5)};
  if(!iceGrad||iceGrad.ctx!==c){const g=c.createLinearGradient(OX+3*T,OY,OX+14*T,OY+GH*T);g.addColorStop(0,'#86CDE9');g.addColorStop(.5,'#B5E5F6');g.addColorStop(1,'#7FC3E2');iceGrad={g,ctx:c}}
  c.save();lake();c.fillStyle=iceGrad.g;c.fill();c.clip();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.4;c.lineCap='round';
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(!ICE(x,y))continue;const h=hash(x+40,y),px=OX+x*T,py=OY+y*T;
    if(h%3===0){let sx=px+8+h%30,sy=py+8+(h>>6)%30;c.beginPath();c.moveTo(sx,sy);for(let k=0;k<3;k++){sx+=((h>>(k*3))%21)-8;sy+=((h>>(k*4+2))%19)-6;c.lineTo(sx,sy)}c.stroke()}
    if(h%4===1){c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.arc(px+12+h%28,py+14+(h>>7)%26,2.2,0,7);c.arc(px+20+h%24,py+30+(h>>9)%14,1.4,0,7);c.fill()}}
  const u=(t%5)/5,gx=OX+2*T+u*(GW*T+300)-300;c.save();c.globalAlpha=.32;c.fillStyle='#fff';c.beginPath();c.moveTo(gx,OY);c.lineTo(gx+70,OY);c.lineTo(gx-110,OY+GH*T);c.lineTo(gx-180,OY+GH*T);c.closePath();c.fill();
  c.globalAlpha=.18;c.beginPath();c.moveTo(gx+96,OY);c.lineTo(gx+116,OY);c.lineTo(gx-64,OY+GH*T);c.lineTo(gx-84,OY+GH*T);c.closePath();c.fill();c.restore();
  c.restore();
  // a soft snowy rim round the lake
  c.lineCap='round';for(const[w,col]of[[6,'rgba(255,255,255,.95)'],[2,'rgba(70,140,185,.55)']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();
    for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(!ICE(x,y))continue;const px=OX+x*T,py=OY+y*T;
      if(!ICE(x,y-1)){c.moveTo(px,py);c.lineTo(px+T,py)}if(!ICE(x,y+1)){c.moveTo(px,py+T);c.lineTo(px+T,py+T)}
      if(!ICE(x-1,y)){c.moveTo(px,py);c.lineTo(px,py+T)}if(!ICE(x+1,y)){c.moveTo(px+T,py);c.lineTo(px+T,py+T)}}c.stroke()}
  c.fillStyle='rgba(30,60,100,.12)';c.fillRect(OX+T,OY+T,(GW-2)*T,10);
}
function frostBlock(x,y,kind){
  const px=OX+x*T,py=OY+y*T,h=hash(x,y);
  if(kind==='pillar'){slab(px,py,'#A9E0F3','#5E9FC2');
    inTop(px,py,ft=>{const cx=px+T/2,cy=py+19,L=px+1.5,R=px+T-1.5,Tp=py+BT,B=ft;
      c.fillStyle='#E6F8FE';c.beginPath();c.moveTo(L,Tp);c.lineTo(R,Tp);c.lineTo(cx+6,cy-4);c.lineTo(cx-8,cy+2);c.closePath();c.fill();
      c.fillStyle='#7FC6E2';c.beginPath();c.moveTo(R,B);c.lineTo(L,B);c.lineTo(cx-8,cy+2);c.lineTo(cx+6,cy-4);c.closePath();c.fill();
      c.fillStyle='#C4EDFA';c.beginPath();c.moveTo(L,Tp);c.lineTo(cx-8,cy+2);c.lineTo(L,B);c.closePath();c.fill();
      c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.5;c.beginPath();c.moveTo(L,Tp);c.lineTo(cx-8,cy+2);c.lineTo(cx+6,cy-4);c.lineTo(R,Tp);c.moveTo(cx-8,cy+2);c.lineTo(L,B);c.moveTo(cx+6,cy-4);c.lineTo(R,B);c.stroke();
      const a=Math.max(0,Math.sin(t*2.2+h%40));if(a>.5){const s=6*a,sx=cx-10+h%14,sy=py+6+(h>>4)%10;c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.moveTo(sx,sy-s);c.lineTo(sx+s*.25,sy);c.lineTo(sx,sy+s);c.lineTo(sx-s*.25,sy);c.closePath();c.moveTo(sx-s,sy);c.lineTo(sx,sy+s*.25);c.lineTo(sx+s,sy);c.lineTo(sx,sy-s*.25);c.closePath();c.fill()}});
    return}
  if(kind==='wall'){slab(px,py,'#A3B6CB','#6B819B');
    inTop(px,py,ft=>{c.strokeStyle='rgba(42,24,16,.28)';c.lineWidth=2;const r1=py+12,r2=py+28;c.beginPath();c.moveTo(px,r2);c.lineTo(px+T,r2);c.moveTo(px+T*(h%2?.35:.6),r1);c.lineTo(px+T*(h%2?.35:.6),r2);c.moveTo(px+T*(h%2?.7:.3),r2);c.lineTo(px+T*(h%2?.7:.3),ft);c.stroke();
      snowCap(px,py,h)});
    inFront(px,py,ft=>{c.fillStyle='#E9F6FD';for(let k=0;k<3;k++){const ix=px+8+((h>>(k*3))%(T-16)),l=4+(h>>(k*2))%5;c.beginPath();c.moveTo(ix-3,ft);c.lineTo(ix+3,ft);c.lineTo(ix,ft+l);c.closePath();c.fill()}});return}
  slab(px,py,'#CF9C5E','#94683A');
  inTop(px,py,ft=>{c.strokeStyle='rgba(42,24,16,.55)';c.lineWidth=2;c.beginPath();c.moveTo(px+1,py+14);c.lineTo(px+T,py+14);c.moveTo(px+1,py+29);c.lineTo(px+T,py+29);c.stroke();
    c.lineWidth=2.6;c.strokeStyle=OL;c.beginPath();c.moveTo(px+9,py+14);c.lineTo(px+T-9,ft-2);c.stroke();
    c.fillStyle='rgba(255,255,255,.18)';c.fillRect(px+3,py+15,T-6,3);snowCap(px,py,h)});
}
function snowCap(px,py,h){c.beginPath();c.moveTo(px,py+BT);c.lineTo(px+T,py+BT);c.lineTo(px+T,py+6);
  c.quadraticCurveTo(px+T*.82,py+13+(h%4),px+T*.64,py+8);c.quadraticCurveTo(px+T*.45,py+15+(h%3),px+T*.28,py+9);c.quadraticCurveTo(px+T*.14,py+14,px,py+8);c.closePath();
  c.fillStyle='#FAFDFF';c.fill();c.lineWidth=2;c.strokeStyle='rgba(42,24,16,.55)';c.stroke();c.fillStyle='rgba(190,215,240,.6)';c.fillRect(px,py+BT,T,3)}

/* ===== Gizmo's Lab: brass, steel and far too many buttons ===== */
const BELTS=[[3,1],[7,-1]],LASERS=[[4,5],[12,5]];
const onBelt=(x,y)=>BELTS.some(([r])=>r===y)&&x>=3&&x<=13;
const laser=i=>E.laser(i,c===ctx&&running&&E.hz&&E.hz.lasers?E.clock:t);   // 1 on, -1 warming up, 0 off (the engine's clock in a match, so the beam you see is the beam that hurts)
const isLaserPost=(x,y)=>LASERS.some(([lx,ly])=>lx===x&&(ly-1===y||ly+1===y));
function labBackdrop(){
  let g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,'#1C2438');g.addColorStop(1,'#0E131E');c.fillStyle=g;c.fillRect(0,0,1280,720);
  c.strokeStyle='rgba(110,210,240,.06)';c.lineWidth=1;c.beginPath();for(let x=0;x<=1280;x+=27){c.moveTo(x+.5,0);c.lineTo(x+.5,720)}for(let y=0;y<=720;y+=27){c.moveTo(0,y+.5);c.lineTo(1280,y+.5)}c.stroke();
  // riveted wall panels
  for(const[x0,x1]of[[0,OX-8],[OX+GW*T+8,1280]])for(let y=0;y<720;y+=180){const w=x1-x0;c.fillStyle='rgba(255,255,255,.025)';c.fillRect(x0+8,y+8,w-16,164);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=2;c.strokeRect(x0+8,y+8,w-16,164);
    c.fillStyle='rgba(255,255,255,.12)';for(const[rx,ry]of[[x0+18,y+18],[x1-18,y+18],[x0+18,y+162],[x1-18,y+162]]){c.beginPath();c.arc(rx,ry,2.5,0,7);c.fill()}}
  // big brass cogs turning slowly behind everything
  cog(36,640,128,14,t*.18,'#8C6A34',4);cog(160,474,64,10,-t*.36+.1,'#A27C3C',3);cog(1262,150,110,12,-t*.2,'#8C6A34',4);cog(1150,290,52,9,t*.42,'#A27C3C',3);
  // copper pipes with a gauge
  const pipe=(x,y0,y1)=>{c.fillStyle='#B86B3E';c.fillRect(x-7,y0,14,y1-y0);c.lineWidth=3;c.strokeStyle=OL;c.strokeRect(x-7,y0,14,y1-y0);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x-4,y0,3,y1-y0);
    for(let y=y0+60;y<y1;y+=140){c.fillStyle='#D9A54A';rr(x-11,y,22,12,3);c.fill();c.stroke()}};
  pipe(60,0,720);pipe(1222,380,600);
  const gauge=(x,y)=>{c.beginPath();c.arc(x,y,24,0,7);c.fillStyle='#D9A54A';c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();c.beginPath();c.arc(x,y,17,0,7);c.fillStyle='#F4EBD6';c.fill();c.lineWidth=2;c.stroke();
    const a=-2.4+1.6+Math.sin(t*1.3)*.5+Math.sin(t*7)*.05;c.strokeStyle='#D33B2C';c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*13,y+Math.sin(a)*13);c.stroke();c.beginPath();c.arc(x,y,3,0,7);c.fillStyle=OL;c.fill()};
  gauge(60,250);gauge(1222,470);
  // a control desk with far too many buttons
  const desk=(x,y)=>{rr(x,y,120,96,10);c.fillStyle='#2D3850';c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){const k=i*3+j,on=Math.sin(t*(1.2+k*.37)+k*2)>.2,col=['#3FE0F0','#FFC83D','#FF5A4E','#7CF27A'][k%4];c.beginPath();c.arc(x+20+i*27,y+22+j*26,8,0,7);c.fillStyle=on?col:'#1B2232';c.fill();c.lineWidth=2;c.stroke();
      if(on){c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(x+17+i*27,y+19+j*26,2.5,0,7);c.fill()}}};
  desk(1130,592);
  // glass capsules either side of the arena: bubbling blue
  for(const x of[OX-40,OX+GW*T+40]){const y0=OY+90,y1=OY+230;
    const gl=c.createRadialGradient(x,(y0+y1)/2,4,x,(y0+y1)/2,110);gl.addColorStop(0,'rgba(63,224,240,.35)');gl.addColorStop(1,'rgba(63,224,240,0)');c.fillStyle=gl;c.fillRect(x-110,y0-60,220,260);
    rr(x-20,y0,40,y1-y0,14);c.fillStyle='rgba(120,230,245,.25)';c.fill();
    c.save();rr(x-20,y0,40,y1-y0,14);c.clip();const lv=y0+26+Math.sin(t*1.5+x)*3;const lq=c.createLinearGradient(0,lv,0,y1);lq.addColorStop(0,'#5FF0FF');lq.addColorStop(1,'#1A9FC2');c.fillStyle=lq;c.fillRect(x-20,lv,40,y1-lv);
      for(let i=0;i<7;i++){const hh=hash(i,x|0),by=y1-((t*30+hh%140)%(y1-lv)),bx=x-12+hh%24+Math.sin(t*3+i)*2;c.beginPath();c.arc(bx,by,1.5+hh%3,0,7);c.fillStyle='rgba(255,255,255,.7)';c.fill()}
      c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x-13,y0+6,5,y1-y0-12);c.restore();
    rr(x-20,y0,40,y1-y0,14);c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    c.fillStyle='#D9A54A';rr(x-26,y0-14,52,18,6);c.fill();c.stroke();rr(x-26,y1-4,52,20,6);c.fill();c.stroke();
    c.fillStyle='#8C6A34';c.fillRect(x-4,y0-30,8,16);c.strokeRect(x-4,y0-30,8,16);c.fillStyle='#3B4660';rr(x-14,y1+16,28,90,4);c.fill();c.stroke()}
}
function hazardStripe(x,y,w,h,off=0){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#F7B917';c.fillRect(x,y,w,h);c.fillStyle='#22262F';
  for(let k=-h*2+((off%14)+14)%14-14;k<w+h;k+=14){c.beginPath();c.moveTo(x+k,y+h);c.lineTo(x+k+7,y+h);c.lineTo(x+k+7+h,y);c.lineTo(x+k+h,y);c.closePath();c.fill()}c.restore()}
function labFloor(){
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const px=OX+x*T,py=OY+y*T;c.fillStyle=(x+y)%2?'#4A566E':'#444F66';c.fillRect(px,py,T+.5,T+.5);
    c.fillStyle='rgba(255,255,255,.07)';c.fillRect(px,py,T,2);c.fillRect(px,py,2,T);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(px,py+T-2,T,2);c.fillRect(px+T-2,py,2,T);
    c.fillStyle='rgba(0,0,0,.32)';for(const[a,b]of[[7,7],[T-7,7],[7,T-7],[T-7,T-7]]){c.beginPath();c.arc(px+a,py+b,2,0,7);c.fill()}
    const h=hash(x,y);if(h%9===0){c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=2;c.beginPath();c.moveTo(px+14,py+T/2);c.lineTo(px+T-14,py+T/2);c.moveTo(px+14,py+T/2+6);c.lineTo(px+T-14,py+T/2+6);c.stroke()}}
  // the Boom Box plate in the middle, where it all began
  {const cx=OX+8.5*T,cy=OY+5.5*T;c.save();c.strokeStyle='rgba(63,224,240,.35)';c.lineWidth=3;c.setLineDash([8,7]);c.lineDashOffset=-t*12;c.beginPath();c.arc(cx,cy,23,0,7);c.stroke();c.restore();
    c.fillStyle='rgba(63,224,240,.18)';c.beginPath();c.arc(cx,cy,15,0,7);c.fill()}
  // conveyor belts: rubber, rollers, chevrons that run, warning edges
  for(const[r,dir]of BELTS){const x0=OX+3*T,w=11*T,py=OY+r*T;
    c.fillStyle='#262B36';c.fillRect(x0,py+7,w,T-14);
    c.save();c.beginPath();c.rect(x0+12,py+7,w-24,T-14);c.clip();const off=(t*58*dir)%27;
    c.strokeStyle='#3B4252';c.lineWidth=2;for(let k=-27;k<w+27;k+=27){const bx=x0+k+off;c.beginPath();c.moveTo(bx,py+7);c.lineTo(bx,py+T-7);c.stroke()}
    c.strokeStyle='rgba(63,224,240,.55)';c.lineWidth=3;c.lineCap='round';c.lineJoin='round';for(let k=-54;k<w+54;k+=54){const bx=x0+k+off*2%54,m=py+T/2;c.beginPath();c.moveTo(bx-5*dir,m-7);c.lineTo(bx+3*dir,m);c.lineTo(bx-5*dir,m+7);c.stroke()}
    c.restore();
    hazardStripe(x0,py+2,w,5,dir*t*20);hazardStripe(x0,py+T-7,w,5,dir*t*20);
    for(const ex of[x0+6,x0+w-6]){rr(ex-7,py+5,14,T-10,7);c.fillStyle='#8592AB';c.fill();c.lineWidth=2.5;c.strokeStyle=OL;c.stroke();c.fillStyle='rgba(255,255,255,.35)';c.fillRect(ex-3,py+9,2,T-18)}
    c.lineWidth=3;c.strokeStyle=OL;c.strokeRect(x0,py+2,w,T-4)}
  // laser gates: a red glow on the floor while they're on, a flicker just before
  LASERS.forEach(([lx,ly],i)=>{const s=laser(i),px=OX+lx*T,py=OY+ly*T;if(s===0)return;const a=s===1?1:(Math.sin(t*40)>0?.35:0);
    const g=c.createRadialGradient(px+T/2,py+T/2,2,px+T/2,py+T/2,T*.9);g.addColorStop(0,`rgba(255,60,90,${.45*a})`);g.addColorStop(1,'rgba(255,60,90,0)');c.fillStyle=g;c.fillRect(px-T/2,py-T/2,T*2,T*2)});
  c.fillStyle='rgba(0,0,0,.18)';c.fillRect(OX+T,OY+T,(GW-2)*T,10);
}
function labBeams(){LASERS.forEach(([lx,ly],i)=>{const s=laser(i);if(s===0)return;const x=OX+(lx+.5)*T,y0=OY+ly*T-12,y1=OY+(ly+1)*T+2,a=s===1?1:(Math.sin(t*40)>0?.4:0);if(!a)return;
  c.save();c.globalAlpha=a;c.lineCap='round';for(const[w,col]of[[16,'rgba(255,60,90,.25)'],[8,'rgba(255,60,90,.6)'],[3.5,'#FFE3EA']]){c.lineWidth=w+(s===1?Math.sin(t*30)*1.2:0);c.strokeStyle=col;c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke()}c.restore()})}
function labBlock(x,y,kind){
  const px=OX+x*T,py=OY+y*T,h=hash(x,y);
  if(kind==='wall'){slab(px,py,'#56637E','#2F384C');
    inTop(px,py,ft=>{c.fillStyle='rgba(255,255,255,.08)';c.fillRect(px+1,py+BT,T,4);c.fillStyle='#C9963F';c.fillRect(px+1,py+16,T,4);c.fillStyle='rgba(42,24,16,.5)';c.fillRect(px+1,py+20,T,1.5);
      c.fillStyle='rgba(0,0,0,.35)';for(const a of[8,T-8]){c.beginPath();c.arc(px+a,py+4,2.2,0,7);c.arc(px+a,py+33,2.2,0,7);c.fill()}
      if(h%3===0){const on=Math.sin(t*2+h%17)>0,col=h%2?'#3FE0F0':'#FFC83D';c.beginPath();c.arc(px+T/2,py+31,5,0,7);c.fillStyle=on?col:'#1B2232';c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke()}});
    inFront(px,py,ft=>{c.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<4;k++)c.fillRect(px+10+k*10,ft+3,6,2.5)});return}
  if(kind==='pillar'){slab(px,py,'#8B98B1','#4E5870');
    const post=isLaserPost(x,y);
    inTop(px,py,ft=>{c.fillStyle='rgba(255,255,255,.14)';c.fillRect(px+1,py+BT,T,4);c.fillStyle='rgba(0,0,0,.14)';c.fillRect(px+1,ft-5,T,5);
      c.fillStyle='rgba(42,24,16,.45)';for(const[a,b]of[[7,1],[T-7,1],[7,ft-py-6],[T-7,ft-py-6]]){c.beginPath();c.arc(px+a,py+b,2,0,7);c.fill()}
      if(post){const cx=px+T/2,cy=py+19;c.beginPath();c.arc(cx,cy,12,0,7);c.fillStyle='#2A3142';c.fill();c.lineWidth=2.5;c.strokeStyle=OL;c.stroke();
        const i=LASERS.findIndex(([lx])=>lx===x),s=laser(i);c.beginPath();c.arc(cx,cy,7,0,7);c.fillStyle=s===1?'#FF3B5C':s===-1&&Math.sin(t*40)>0?'#FF8FA3':'#6A2433';c.fill();c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.arc(cx-2.5,cy-2.5,2,0,7);c.fill()}
      else cog(px+T/2,py+19,15,8,(h%2?1:-1)*t*.9+h,'#D4A24C',2.2)});
    inFront(px,py,ft=>{if(post)hazardStripe(px+1.5,ft,T-3,FH+.5)});return}
  slab(px,py,'#C08A4E','#875A2C');
  inTop(px,py,ft=>{c.strokeStyle='rgba(42,24,16,.45)';c.lineWidth=2;c.beginPath();for(const k of[12,24,36]){c.moveTo(px+1,py+k);c.lineTo(px+T,py+k)}c.stroke();
    c.fillStyle='#D4A24C';c.strokeStyle=OL;c.lineWidth=2;for(const[a,b,sx,sy]of[[px+1.5,py+BT,1,1],[px+T-1.5,py+BT,-1,1],[px+1.5,ft,1,-1],[px+T-1.5,ft,-1,-1]]){c.beginPath();c.moveTo(a,b);c.lineTo(a+12*sx,b);c.lineTo(a+12*sx,b+4*sy);c.lineTo(a+4*sx,b+4*sy);c.lineTo(a+4*sx,b+12*sy);c.lineTo(a,b+12*sy);c.closePath();c.fill();c.stroke()}
    c.save();c.globalAlpha=.5;cog(px+T/2,py+19,9,7,0,'rgba(20,40,60,.0)',1.6);c.restore();
    c.fillStyle='rgba(255,255,255,.15)';c.fillRect(px+3,py+BT+1,T-6,3)});
}

const ARENAS={
  temple:{name:'Temple Trouble',home:'Echo',hazard:'Dart traps',hz:{darts:[[3,1],[7,-1]]},over:()=>templeTraps(),hud:'#0E2F27',card:'#173F35',shadow:'rgba(42,24,16,.18)',chunk:['#DCA25B','#A86E35','#E9C07E'],sd:'The temple closes in',
    backdrop:()=>templeBackdrop(),floor:()=>templeFloor(),block:(x,y,k)=>templeBlock(x,y,k)},
  frost:{name:'Frostbite Peaks',home:'Bolt',hazard:'Ice',hz:{ice:(x,y)=>ICE(x,y)},hud:'#132A47',card:'#1E3E63',shadow:'rgba(40,70,120,.2)',chunk:['#CF9C5E','#94683A','#FAFDFF'],sd:'The cold closes in',
    backdrop:()=>frostBackdrop(),floor:()=>frostFloor(),block:(x,y,k)=>frostBlock(x,y,k)},
  lab:{name:"Gizmo's Lab",home:'Gizmo',hazard:'Conveyor belts and laser gates',hz:{belts:[[3,1,3,13],[7,-1,3,13]],lasers:[[4,5],[12,5]]},hud:'#151C2B',card:'#232D42',shadow:'rgba(0,0,0,.3)',chunk:['#C08A4E','#875A2C','#D4A24C'],sd:'Lockdown!',
    backdrop:()=>labBackdrop(),floor:()=>labFloor(),block:(x,y,k)=>labBlock(x,y,k),beams:()=>labBeams()},
};
let ARENA=ARENAS.temple;
const backdrop=()=>ARENA.backdrop(),floor=()=>ARENA.floor(),block=(x,y,k)=>ARENA.block(x,y,k);
/* ---------- Temple Trouble art ---------- */
/* the dart traps: a carved face in the wall at each end of rows 3 and 7. The eyes glow before it fires */
function templeTraps(){const traps=running&&c===ctx&&E.traps?E.traps:[{row:3,dir:1,stage:(t%7)<1.3?'warn':'wait'},{row:7,dir:-1,stage:((t+3.5)%7)<1.3?'warn':'wait'}];
  for(const tr of traps){const x=tr.dir>0?0:GW-1,px=OX+(x+.5)*T+tr.dir*T*.36,py=OY+(tr.row+.5)*T-4,warn=tr.stage==='warn';
    c.save();c.translate(px,py);c.scale(tr.dir,1);
    rr(-9,-17,14,30,5);c.fillStyle='#9C7A4C';c.fill();c.lineWidth=2.5;c.strokeStyle=OL;c.stroke();
    c.fillStyle=OL;c.fillRect(-6,4,9,3);
    const g=warn?(Math.sin(t*30)>0?1:.55):0;for(const ey of[-9,-1]){c.beginPath();c.arc(0,ey,2.6,0,7);c.fillStyle=g?`rgba(255,${120+60*g|0},60,${g})`:'#3A2A1A';c.fill()}
    if(g){c.globalCompositeOperation='lighter';const rg=c.createRadialGradient(0,-5,1,0,-5,22);rg.addColorStop(0,`rgba(255,150,60,${.55*g})`);rg.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=rg;c.fillRect(-22,-27,44,44)}
    c.restore();
    if(warn&&running&&c===ctx){c.save();c.globalAlpha=.16+.1*Math.sin(t*16);c.fillStyle='#FF7A3C';c.fillRect(OX+T,OY+tr.row*T+T*.38,(GW-2)*T,T*.24);c.restore()}}
  if(running&&c===ctx&&E.darts)for(const d of E.darts){const px=OX+(d.x+.5)*T,py=OY+(d.row+.5)*T-6;c.save();c.translate(px,py);c.scale(d.dir,1);c.globalAlpha=d.stuck>=0?Math.max(0,1-d.stuck/.8):1;
    c.lineCap='round';c.strokeStyle=OL;c.lineWidth=6;c.beginPath();c.moveTo(-22,0);c.lineTo(12,0);c.stroke();c.strokeStyle='#C9A36A';c.lineWidth=3;c.stroke();
    c.fillStyle='#D9463E';c.beginPath();c.moveTo(-22,0);c.lineTo(-30,-7);c.lineTo(-16,0);c.lineTo(-30,7);c.closePath();c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke();
    c.fillStyle='#E8ECF2';c.beginPath();c.moveTo(12,-4);c.lineTo(20,0);c.lineTo(12,4);c.closePath();c.fill();c.stroke();
    if(d.stuck<0){c.globalAlpha=.35;c.strokeStyle='#FFF4DC';c.lineWidth=2;for(const yy of[-6,6]){c.beginPath();c.moveTo(-60,yy);c.lineTo(-34,yy);c.stroke()}}c.restore()}}
function templeBackdrop(){
  c.fillStyle='#173F2F';c.fillRect(0,0,1280,720);
  const leaf=(x,y,r,a,col)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.5,-r*.34,r,0);c.quadraticCurveTo(r*.5,r*.34,0,0);c.fillStyle=col;c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    c.beginPath();c.moveTo(r*.08,0);c.lineTo(r*.9,0);c.lineWidth=2;c.strokeStyle='rgba(42,24,16,.45)';c.stroke();c.restore()};
  const L=[[0,140,190,-.3,'#2E7A4B'],[0,260,160,.25,'#3B8F55'],[-10,420,200,-.1,'#2E7A4B'],[0,600,170,.35,'#3B8F55'],[20,700,150,-.6,'#256B41'],
           [1280,160,190,Math.PI+.3,'#2E7A4B'],[1280,300,160,Math.PI-.2,'#3B8F55'],[1290,470,200,Math.PI+.1,'#2E7A4B'],[1280,640,170,Math.PI-.35,'#3B8F55']];
  for(const l of L)leaf(...l);
  for(const x of[OX-40,OX+GW*T+40]){c.fillStyle='#6E7B72';rr(x-9,OY+150,18,70,5);c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    rr(x-16,OY+138,32,16,6);c.fillStyle='#8E9A90';c.fill();c.stroke();
    const f=Math.sin(t*14+x)*3;c.beginPath();c.moveTo(x-12,OY+140);c.quadraticCurveTo(x-14,OY+112+f,x,OY+96+f);c.quadraticCurveTo(x+14,OY+112-f,x+12,OY+140);c.closePath();c.fillStyle='#FF8A2B';c.fill();c.stroke();
    c.beginPath();c.moveTo(x-6,OY+140);c.quadraticCurveTo(x-6,OY+124,x,OY+114+f);c.quadraticCurveTo(x+6,OY+124,x+6,OY+140);c.closePath();c.fillStyle='#FFD43B';c.fill()}
}
function templeFloor(){
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const px=OX+x*T,py=OY+y*T;
    c.fillStyle=(x+y)%2?'#D8C597':'#CFBB8C';c.fillRect(px,py,T+.5,T+.5);
    const h=hash(x,y);
    if(h%7===0){c.strokeStyle='rgba(120,92,52,.35)';c.lineWidth=2;c.beginPath();c.moveTo(px+10+h%20,py+12);c.lineTo(px+22+h%14,py+24);c.lineTo(px+18+h%10,py+36);c.stroke()}
    if(h%9===0){c.fillStyle='rgba(95,160,64,.45)';c.beginPath();c.ellipse(px+T*.3+(h%13),py+T*.7,9,5,0,0,7);c.fill()}}
  c.fillStyle='rgba(42,24,16,.12)';c.fillRect(OX+T,OY+T,(GW-2)*T,10);
}
function templeBlock(x,y,kind){
  const px=OX+x*T,py=OY+y*T;
  const pal={wall:['#9BA597','#6F7B6E'],pillar:['#B4BCAE','#7D887A'],crate:['#DCA25B','#A86E35']}[kind];
  const ft=slab(px,py,pal[0],pal[1]);
  if(kind==='crate')inTop(px,py,()=>{c.lineWidth=2.4;c.strokeStyle=OL;c.beginPath();c.moveTo(px+8,py-2);c.lineTo(px+T-8,ft-4);c.moveTo(px+T-8,py-2);c.lineTo(px+8,ft-4);c.stroke();
    c.fillStyle='#E9C07E';c.fillRect(px+1.5,py+BT,T-3,5);c.lineWidth=2;c.strokeRect(px+1.5,py+BT,T-3,5)});
  else if(kind==='pillar')inTop(px,py,()=>{c.lineWidth=2.4;c.strokeStyle=OL;c.beginPath();c.arc(px+T/2,py+T*.3,10,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(px+T/2-4,py+T*.28,2,0,7);c.arc(px+T/2+4,py+T*.28,2,0,7);c.fillStyle=OL;c.fill();
    c.beginPath();c.moveTo(px+T/2-4,py+T*.35);c.quadraticCurveTo(px+T/2,py+T*.39,px+T/2+4,py+T*.35);c.stroke()});
  else{const h=hash(x,y);inTop(px,py,()=>{c.lineWidth=2;c.strokeStyle=OL;c.beginPath();c.moveTo(px+3,py+T*.3);c.lineTo(px+T-3,py+T*.3);c.moveTo(px+T*.5,py-6);c.lineTo(px+T*.5,py+T*.3);c.stroke();
    if(h%3){c.fillStyle='#5FA040';c.beginPath();c.ellipse(px+T*(.25+(h%5)*.1),py+BT,12,7,0,0,7);c.fill();c.stroke()}})}
}
function badge(k,cx,cy){
  const b=Math.sin(t*3.2+cx)*2;cy+=b;ell(cx,cy+18-b,13,4,'rgba(42,24,16,.25)');
  c.beginPath();c.arc(cx,cy,17,0,7);c.fillStyle=ITEMCOL[k];c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
  c.beginPath();c.arc(cx,cy,12.5,0,7);c.lineWidth=2;c.strokeStyle='rgba(255,255,255,.6)';c.stroke();
  c.save();c.translate(cx,cy);c.fillStyle='#fff';c.strokeStyle='#fff';c.lineWidth=2.4;c.lineCap='round';c.lineJoin='round';
  if(k==='bomb'){c.beginPath();c.arc(-1,2,6,0,7);c.fill();c.beginPath();c.moveTo(2,-3);c.quadraticCurveTo(5,-8,8,-7);c.stroke()}
  if(k==='fire'){c.beginPath();c.moveTo(0,-9);c.quadraticCurveTo(8,-1,6,4);c.quadraticCurveTo(4,9,0,9);c.quadraticCurveTo(-6,9,-6,3);c.quadraticCurveTo(-6,-2,0,-9);c.fill()}
  if(k==='speed'){c.beginPath();c.moveTo(2,-10);c.lineTo(-6,2);c.lineTo(0,2);c.lineTo(-2,10);c.lineTo(6,-2);c.lineTo(0,-2);c.closePath();c.fill()}
  if(k==='kick'){c.beginPath();c.moveTo(-4,-8);c.lineTo(1,-8);c.lineTo(1,2);c.lineTo(8,4);c.lineTo(8,8);c.lineTo(-5,8);c.closePath();c.fill()}
  if(k==='shield'){c.beginPath();c.moveTo(0,-9);c.lineTo(7,-6);c.quadraticCurveTo(7,5,0,9);c.quadraticCurveTo(-7,5,-7,-6);c.closePath();c.fill()}
  if(k==='remote'){c.fillRect(-4,-4,8,12);c.beginPath();c.moveTo(0,-4);c.lineTo(3,-10);c.stroke();c.beginPath();c.arc(0,2,2.2,0,7);c.fillStyle=ITEMCOL.remote;c.fill()}
  c.restore();
}
function bombAt(b){const cx=OX+(b.fx+.5)*T,cy=OY+(b.fy+.5)*T,age=E.clock-b.born,sq=(age<.25?Math.sin(age/.25*Math.PI)*.18:0)+(b.mega?.16+.08*Math.sin(t*18):0);
  if(b.mega){c.save();c.beginPath();c.arc(cx,cy,T*.62+4*Math.sin(t*12),0,7);c.lineWidth=4;c.strokeStyle='rgba(255,70,60,.85)';c.stroke();c.restore()}
  c.save();c.beginPath();c.ellipse(cx,cy+15,17,5.5,0,0,7);c.fillStyle='rgba(42,24,16,.28)';c.fill();
  c.beginPath();c.ellipse(cx,cy+15,15,4.5,0,0,7);c.lineWidth=2.5;c.strokeStyle=TEAMS[b.team][1];c.stroke();c.restore();
  c.save();c.translate(cx,cy+16);c.scale(1+sq,1-sq);MB.drawBomb(c,0,-16,T/80);c.restore()}
function flames(){
  const groups=new Map();for(const f of E.flames){const k=f.cx+','+f.cy;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
  for(const [k,fs] of groups){const[cx,cy]=k.split(',').map(Number),life=Math.max(...fs.map(f=>f.t/f.max)),e=Math.min(1,(1-life)*8)*Math.min(1,life*3);
    const ends={u:0,d:0,l:0,r:0};for(const f of fs)if(f.dir)ends[f.dir]=Math.max(ends[f.dir],Math.abs(f.x-cx)+Math.abs(f.y-cy));
    const X0=OX+(cx+.5)*T,Y0=OY+(cy+.5)*T,segs=[[0,-1,ends.u],[0,1,ends.d],[-1,0,ends.l],[1,0,ends.r]];
    const layer=(w,col)=>{c.lineCap='round';c.lineWidth=w*e;c.strokeStyle=col;for(const[dx,dy,n]of segs){c.beginPath();c.moveTo(X0,Y0);c.lineTo(X0+dx*n*T,Y0+dy*n*T);c.stroke()}
      c.beginPath();c.arc(X0,Y0,w*e*.62,0,7);c.fillStyle=col;c.fill()};
    const wob=Math.sin(t*40)*2;layer(T*.86+wob+6,OL);layer(T*.86+wob,'#FF7B2B');layer(T*.56+wob,'#FFD43B');layer(T*.24,'#FFFBE6')}
}
/* ---------- HUD ---------- */
function hud(){
  c.fillStyle=ARENA.hud;rr(14,10,1252,84,22);c.fill();c.lineWidth=4;c.strokeStyle=OL;c.stroke();
  const P=E.players,n=P.length,L=Math.ceil(n/2),pos=P.map((_,i)=>i<L?[30+i*182,22]:[1250-172-(n-1-i)*182,22]);
  P.forEach((p,i)=>{const[x,y]=pos[i],col=TEAMS[p.team][1],dead=!p.alive;
    c.save();c.globalAlpha=dead?.45:1;
    rr(x,y,172,60,16);c.fillStyle=ARENA.card;c.fill();c.lineWidth=3;c.strokeStyle=col;c.stroke();
    c.save();c.beginPath();c.arc(x+31,y+30,24,0,7);c.fillStyle=col;c.fill();c.clip();
    faces[i].update(1/60);render(c,faces[i],x+31,y+30+150*.33,.33);c.restore();
    c.beginPath();c.arc(x+31,y+30,24,0,7);c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    c.fillStyle='#FFF4DC';c.font="20px 'Lilita One',sans-serif";c.textAlign='left';c.textBaseline='alphabetic';c.fillText(p.name,x+62,y+27);
    c.font="800 13px Nunito,sans-serif";c.fillStyle='rgba(255,244,220,.75)';c.fillText(dead?'Knocked out':`${p.maxB} bomb${p.maxB>1?'s':''} · fire ${p.range}`,x+62,y+46);
    if(!p.bot&&p.alive){const ch=p.charge||0;rr(x+62,y+52,100,5,2.5);c.fillStyle='rgba(255,244,220,.2)';c.fill();if(ch>0){rr(x+62,y+52,100*ch,5,2.5);c.fillStyle=ch>=1?'#FFC83D':'#FF7A1C';c.fill()}}
    if(p.kos){c.fillStyle='#FFC83D';c.font="16px 'Lilita One',sans-serif";c.textAlign='right';c.fillText('×'+p.kos,x+164,y+27)}
    c.restore()});
  const tm=Math.ceil(E.time),txt=E.sd.on?'Sudden death':`${Math.floor(tm/60)}:${String(tm%60).padStart(2,'0')}`;
  c.textAlign='center';c.fillStyle=E.sd.on?'#FF6B6B':'#FFF4DC';c.font=E.sd.on?"24px 'Lilita One',sans-serif":"34px 'Lilita One',sans-serif";c.fillText(txt,640,E.sd.on?54:58);
  c.font="800 13px Nunito,sans-serif";c.fillStyle='#FFC83D';c.fillText(ARENA.name,640,80);
}
function bigText(txt,sub,col,k){c.save();c.translate(640,380);const s=1+.25*Math.max(0,1-k*4);c.scale(s,s);c.textAlign='center';c.textBaseline='middle';
  c.font="92px 'Lilita One',sans-serif";c.lineWidth=14;c.strokeStyle=OL;c.lineJoin='round';c.strokeText(txt,0,0);c.fillStyle=col;c.fillText(txt,0,0);
  if(sub){c.font="800 22px Nunito,sans-serif";c.lineWidth=6;c.strokeText(sub,0,62);c.fillStyle='#FFF4DC';c.fillText(sub,0,62)}c.restore()}

/* ---------- events and frame ---------- */
const charge=(i,v)=>{const p=E.players[i];if(p&&p.alive){const was=p.charge||0;p.charge=Math.min(1,was+v);if(was<1&&p.charge>=1&&!p.bot)parts.push({k:'txt',text:'Special ready!',x:OX+(p.x+.5)*T,y:OY+(p.y+.5)*T-46,vx:0,vy:-30,col:'#FFC83D',l:0,m:1.2})}};
function events(){for(const ev of E.events){
  if(ev.type==='boom'&&STATS[ev.o])STATS[ev.o].crates+=(ev.crates||[]).length;
  if(ev.type==='ko'){if(STATS[ev.id])STATS[ev.id].out=E.clock;if(ev.by>=0&&ev.by!==ev.id&&STATS[ev.by])STATS[ev.by].kos++}
  if(ev.type==='pick'&&STATS[ev.o])STATS[ev.o].picks++;
  if(ev.type==='zap'||ev.type==='darthit'){const cx=OX+(ev.x+.5)*T,cy=OY+(ev.y+.5)*T;shake=Math.min(8,shake+4);
    parts.push({k:'txt',text:ev.type==='zap'?'ZAPPED!':'DART!',x:cx,y:cy-50,vx:0,vy:-30,col:'#FF5A4E',l:0,m:1.1});
    for(let i=0;i<8;i++)parts.push({k:'chunk',x:cx,y:cy-20,vx:(Math.random()-.5)*260,vy:-160-Math.random()*160,r:0,vr:(Math.random()-.5)*12,s:5+Math.random()*4,col:ev.type==='zap'?'#FF3B5C':'#E9C07E',l:0,m:.8})}
  if(ev.type==='boom'&&ev.crates&&ev.crates.length)charge(ev.o,.14*ev.crates.length);
  if(ev.type==='pick')charge(ev.o,.18);
  if(ev.type==='ko'&&ev.by>=0&&ev.by!==ev.id)charge(ev.by,.45);
  if(ev.type==='boom'){const b=ev.mega;if(b){shake=Math.min(16,shake+10);banner={text:'MEGA BLAST!',sub:null,t:1.4}}}
  if(ev.type==='count'){if(ev.n>=1&&ev.n<=3)count={n:String(ev.n),t:0}}
  else if(ev.type==='go'&&!OPTS.noGo){count={n:'Go!',t:0}}
  else if(ev.type==='place'){const r=rigs[ev.o];if(r){r.set('toss');r.tossT=.3}}
  else if(ev.type==='boom'){shake=Math.min(7,shake+3.5);const cx=OX+(ev.x+.5)*T,cy=OY+(ev.y+.5)*T;for(let i=0;i<5;i++)parts.push({k:'smoke',x:cx+(Math.random()-.5)*34,y:cy+(Math.random()-.5)*34,vx:(Math.random()-.5)*30,vy:-30,s:12+Math.random()*8,l:0,m:.7})}
  else if(ev.type==='crate'){const cx=OX+(ev.x+.5)*T,cy=OY+(ev.y+.5)*T;for(let i=0;i<8;i++){const a=-Math.PI/2+(Math.random()-.5)*2.6,v=120+Math.random()*170;parts.push({k:'chunk',x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*6,vr:(Math.random()-.5)*14,s:6+Math.random()*6,col:ARENA.chunk[i%3],l:0,m:.6})}}
  else if(ev.type==='pick'){parts.push({k:'txt',text:{bomb:'+1 bomb',fire:'+1 fire',speed:'Running shoes',kick:'Kick',shield:'Shield',remote:'Remote'}[ev.k],x:OX+(ev.x+.5)*T,y:OY+(ev.y+.5)*T-40,vx:0,vy:-34,col:ITEMCOL[ev.k],l:0,m:1})}
  else if(ev.type==='ko'){if(OPTS&&OPTS.onKO)OPTS.onKO(ev.id);const r=rigs[ev.id];r.view='front';r.set('ko');deaths.push({i:ev.id,x:ev.x,y:ev.y,t:0})}
  else if(ev.type==='sudden'){banner={text:'Sudden death',sub:ARENA.sd,t:0}}
  else if(ev.type==='over'){over=.001;const w=E.result.winner;if(w>=0){rigs[w].view='front';rigs[w].set('victory')}}}
  E.events.length=0}
function frame(dt){
  t+=dt;if(running)E.update(dt);events();
  if(over){over+=dt;if(over>4.6&&!ended){ended=true;if(OPTS&&OPTS.onOver)OPTS.onOver(E.result)}}
  shake=Math.max(0,shake-dt*18);
  c.setTransform(dpr*K,0,0,dpr*K,0,0);
  backdrop();
  c.save();if(shake>0)c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  floor();shadows(E.map);
  for(const k of E.warn){const[x,y]=k.split(',').map(Number);c.fillStyle=`rgba(242,55,63,${.25+.2*Math.sin(t*12)})`;c.fillRect(OX+x*T,OY+y*T,T,T)}
  for(const k in E.items){const[x,y]=k.split(',').map(Number);if(E.map[y][x]===0)badge(E.items[k].k,OX+(x+.5)*T,OY+(y+.5)*T)}
  flames();if(ARENA.beams)ARENA.beams();
  const items=[];
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const v=E.map[y][x];if(v)items.push({z:y+.5,f:()=>block(x,y,v===2?'crate':(x===0||y===0||x===GW-1||y===GH-1)?'wall':'pillar')})}
  for(const f of E.falling){const k=1-f.t/f.max;items.push({z:f.y+.5,f:()=>{c.save();c.translate(0,-(1-k)*260);block(f.x,f.y,'pillar');c.restore()}})}
  for(const b of E.bombs)items.push({z:b.fy+.45,f:()=>bombAt(b)});
  E.players.forEach((p,i)=>{if(!p.alive)return;const r=rigs[i];
    if(p.moving)r.mv=.14;else r.mv=(r.mv||0)-dt;
    if(r.anim==='victory'){}else if(r.tossT>0){r.tossT-=dt}else{const a=r.mv>0?'run':'idle';if(r.anim!==a)r.set(a)}
    r.view=p.face==='d'?'front':p.face==='u'?'back':'side';r.face=p.face==='l'?-1:1;r.turn=0;
    r.update(dt*(r.anim==='run'?1.3*p.spd/3.3:1));
    items.push({z:p.y+.6,f:()=>{const X=OX+(p.x+.5)*T,Y=OY+(p.y+.5)*T+T*.32;if(p.inv>0&&Math.floor(t*14)%2)return;render(c,r,X,Y,T*1.28/310);
      if(p.shield){c.beginPath();c.arc(X,Y-T*.6,T*.72,0,7);c.lineWidth=3;c.strokeStyle='rgba(37,184,90,.8)';c.stroke()}
      if(t<6||over)tag(X,Y-T*1.55,p.name,TEAMS[p.team][1],t<5?Math.min(1,(5-t)):1)}})});
  for(const d of deaths){d.t+=dt;if(d.t>3.4)continue;const r=rigs[d.i];r.update(dt);items.push({z:d.y+.7,f:()=>render(c,r,OX+(d.x+.5)*T,OY+(d.y+.5)*T+T*.32,T*1.28/310)})}
  items.sort((a,b)=>a.z-b.z);for(const it of items)it.f();if(ARENA.over)ARENA.over();
  for(const q of parts){q.l+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.k==='chunk'){q.vy+=700*dt;q.r+=q.vr*dt}const u=q.l/q.m;c.save();c.globalAlpha=Math.max(0,1-u);
    if(q.k==='smoke'){c.beginPath();c.arc(q.x,q.y,q.s*(1+u),0,7);c.fillStyle='#EFE8DA';c.fill();c.lineWidth=2.5;c.strokeStyle=OL;c.stroke()}
    else if(q.k==='chunk'){c.translate(q.x,q.y);c.rotate(q.r);c.fillStyle=q.col;c.fillRect(-q.s/2,-q.s/2,q.s,q.s);c.lineWidth=2;c.strokeStyle=OL;c.strokeRect(-q.s/2,-q.s/2,q.s,q.s)}
    else{c.font="800 18px Nunito,sans-serif";c.textAlign='center';c.lineWidth=5;c.strokeStyle=OL;c.strokeText(q.text,q.x,q.y);c.fillStyle='#fff';c.fillText(q.text,q.x,q.y)}
    c.restore()}
  parts=parts.filter(q=>q.l<q.m);
  c.restore();
  hud();
  if(count){count.t+=dt;if(count.t<.8)bigText(count.n,null,'#FFC83D',count.t);}
  if(banner){banner.t+=dt;if(banner.t<2.2)bigText(banner.text,banner.sub,'#FF6B6B',banner.t)}
  if(over&&E.result){const w=E.result.winner;bigText(w>=0?E.players[w].name+' wins!':'Draw!',w>=0?TEAMS[E.players[w].team][0]+' team takes '+ARENA.name:'Nobody made it out',w>=0?TEAMS[E.players[w].team][1]:'#FFF4DC',over)}
}
function tag(x,y,name,col,a){c.save();c.globalAlpha=a;c.font="800 13px Nunito,sans-serif";const w=c.measureText(name).width+14;rr(x-w/2,y-10,w,20,10);c.fillStyle=col;c.fill();c.lineWidth=2;c.strokeStyle=OL;c.stroke();
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(name,x,y+1);c.restore()}


/* ---------- drawing an arena on another canvas (previews, how-to-play) ---------- */
function demoMap(seed){const m=[];for(let y=0;y<GH;y++){const row=[];for(let x=0;x<GW;x++){let v=0;
  if(x===0||y===0||x===GW-1||y===GH-1||(x%2===0&&y%2===0))v=1;
  else if(!SPAWNS.some(([sx,sy])=>Math.abs(sx-x)+Math.abs(sy-y)<=1)&&hash(x+seed*31,y+seed*17)%100<52)v=2;row.push(v)}m.push(row)}return m}
const kindOf=(m,x,y)=>m[y][x]===2?'crate':(x===0||y===0||x===GW-1||y===GH-1)?'wall':'pillar';
function flameCross(X0,Y0,ends,e){const segs=[[0,-1,ends.u||0],[0,1,ends.d||0],[-1,0,ends.l||0],[1,0,ends.r||0]];
  const layer=(w,col)=>{c.lineCap='round';c.lineWidth=w*e;c.strokeStyle=col;for(const[dx,dy,n]of segs){c.beginPath();c.moveTo(X0,Y0);c.lineTo(X0+dx*n*T,Y0+dy*n*T);c.stroke()}
    c.beginPath();c.arc(X0,Y0,w*e*.62,0,7);c.fillStyle=col;c.fill()};
  const wob=Math.sin(t*40)*2;layer(T*.86+wob+6,OL);layer(T*.86+wob,'#FF7B2B');layer(T*.56+wob,'#FFD43B');layer(T*.24,'#FFFBE6')}
const PAINT={T,OX,OY,GW,GH,OL,demoMap,kindOf,
  backdrop:()=>backdrop(),floor:()=>floor(),block:(x,y,k)=>block(x,y,k),shadows:m=>shadows(m),beams:()=>{if(ARENA.beams)ARENA.beams()},
  map(m,perRow){shadows(m);if(ARENA.beams)ARENA.beams();for(let y=0;y<GH;y++){for(let x=0;x<GW;x++)if(m[y][x])block(x,y,kindOf(m,x,y));if(perRow)perRow(y)}if(ARENA.over)ARENA.over()},
  flame:(cx,cy,ends,e)=>flameCross(OX+(cx+.5)*T,OY+(cy+.5)*T,ends,e),badge:(k,x,y)=>badge(k,OX+(x+.5)*T,OY+(y+.5)*T),
  chunkCols:()=>ARENA.chunk,info:()=>ARENA};
function paint(ctx2,key,time,fn){const sc=c,sa=ARENA,st=t;c=ctx2;ARENA=ARENAS[key]||ARENAS.temple;t=time;try{fn(PAINT)}finally{c=sc;ARENA=sa;t=st}}
function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;K=W/1280;cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.width*9/16*dpr)}
size();const ro=new ResizeObserver(size);ro.observe(cv);

let last=performance.now();
function loop(){const n=performance.now(),dt=Math.min(.05,(n-last)/1000);last=n;if(vis&&running)frame(dt);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
/* the lobby drives the match through this */
E.input=p=>OPTS&&OPTS.input?OPTS.input(p.id):[0,0];
window.BlastGame={
  start(roster,opts){size();last=performance.now();newMatch(roster,opts)},
  stop(){running=false},
  /* a bomb button press: drop a bomb, or set off a remote bomb if one is out and no more can be dropped */
  bomb(i){const p=E.players&&E.players[i];if(p)E.placeBomb(p)},
  detonate(i){const p=E.players&&E.players[i];if(p&&p.remote)E.detonate(p)},
  /* the test special for every monkey: a mega bomb with a huge blast and a short fuse */
  special(i){const p=E.players&&E.players[i];if(!p||!p.alive||E.phase!=='play'||(p.charge||0)<1)return false;
    const max=p.maxB;p.maxB=p.placed+1;const ok=E.placeBomb(p);p.maxB=max;if(!ok)return false;
    const b=E.bombs[E.bombs.length-1];b.mega=true;b.range=Math.max(7,p.range+4);b.t=2.1;b.remote=false;p.charge=0;p.placed--;
    parts.push({k:'txt',text:'MEGA BOMB!',x:OX+(b.x+.5)*T,y:OY+(b.y+.5)*T-46,vx:0,vy:-30,col:'#FF5A4E',l:0,m:1.2});return true},
  /* what each phone needs to show: alive, has the remote, special charge */
  stats(){return STATS.map((s,i)=>({...s,alive:!!(E.players[i]&&E.players[i].alive)}))},
  get clock(){return E.clock},
  status(i){const p=E.players&&E.players[i];return p?{alive:p.alive,remote:!!p.remote,charge:Math.round((p.charge||0)*10)/10,out:E.bombs.some(b=>b.o===i&&b.remote)}:null},
  get state(){return E},
  paint,arenas:ARENAS,
  frame(dt){frame(dt)},
};
}
