/* Monkey Blast prototype · the match on the board. Adapted from the character lab's arena mock-up:
   same engine (engine.js) and rig (monkey.js), but the roster comes from the lobby, humans play from
   phones or the keyboard, and the computer monkeys fill the rest. */
{
const {make,Rig,render,TEAMS}=MB;
const OL='#2A1810',T=54,GW=17,GH=11,OX=(1280-T*GW)/2,OY=110;
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const SPAWNS=[[1,1],[15,9],[15,1],[1,9],[8,1],[8,9]];
const ITEMCOL={bomb:'#4C5BD8',fire:'#FF6A2B',speed:'#13B5CC',kick:'#8B5CF6',shield:'#25B85A',remote:'#EE4A7B'};
let rigs=[],faces=[],parts=[],shake=0,over=0,t=0,banner=null,count=null,deaths=[],ROSTER=[],OPTS=null,running=false,ended=false;
let W=1280,K=1,vis=true,dpr=1;

function newMatch(roster,opts){
  ROSTER=roster;OPTS=opts;ARENA=ARENAS[opts.arena]||ARENAS.temple;
  E.reset({roster:roster.map((r,i)=>({name:r.name,team:r.team,col:TEAMS[r.team][1],bot:!r.human})),spawns:SPAWNS.slice(0,roster.length),time:opts.time||120,fuse:2.6,intro:3.4,soft:.62,botLevel:opts.level||'easy',sdGap:5,speed:opts.speed||3.1});
  rigs=roster.map(r=>new Rig(make(r.monkey,TEAMS[r.team][1]),{minPx:2.1}));rigs.forEach(g=>g.pitch=1);
  faces=roster.map(r=>new Rig(make(r.monkey,TEAMS[r.team][1]),{turn:.15}));
  parts=[];deaths=[];over=0;banner=null;count=null;t=0;ended=false;running=true;
}
/* ---------- small drawing helpers ---------- */
const c=ctx;
function rr(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function ell(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function hash(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)}

/* ---------- arenas: each has its own backdrop, floor and blocks ---------- */
const ICE=(x,y)=>Math.abs(x-8)+Math.abs(y-5)<=5&&!(x%2===0&&y%2===0);   // Frostbite Peaks: a diamond of ice in the middle
function frostBackdrop(){
  const g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,'#1B3A5C');g.addColorStop(1,'#2C5F86');c.fillStyle=g;c.fillRect(0,0,1280,720);
  // snowy peaks either side
  const peak=(x,w,h,col)=>{c.beginPath();c.moveTo(x-w/2,720);c.lineTo(x,720-h);c.lineTo(x+w/2,720);c.closePath();c.fillStyle=col;c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    c.beginPath();c.moveTo(x-w*.16,720-h*.68);c.lineTo(x,720-h);c.lineTo(x+w*.16,720-h*.68);c.lineTo(x+w*.07,720-h*.62);c.lineTo(x,720-h*.7);c.lineTo(x-w*.07,720-h*.62);c.closePath();c.fillStyle='#F4FBFF';c.fill();c.stroke()};
  peak(60,300,520,'#5D7FA3');peak(170,240,380,'#4A6C91');peak(1220,300,540,'#5D7FA3');peak(1110,240,360,'#4A6C91');
  // falling snow
  for(let i=0;i<60;i++){const h=hash(i,7),x=(h%1280+Math.sin(t*.7+i)*20+1280)%1280,y=((h>>>11)%720+t*(26+(h%30)))%720,r=1.5+(h%3);c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='rgba(255,255,255,.75)';c.fill()}
  // ice-crystal lamps
  for(const x of[OX-40,OX+GW*T+40]){c.fillStyle='#8FA6BD';rr(x-9,OY+150,18,70,5);c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    const f=Math.sin(t*3+x)*2;c.beginPath();c.moveTo(x,OY+96+f);c.lineTo(x+14,OY+124);c.lineTo(x,OY+150);c.lineTo(x-14,OY+124);c.closePath();c.fillStyle='#8FE3FF';c.fill();c.stroke();
    c.beginPath();c.moveTo(x,OY+108+f);c.lineTo(x+6,OY+124);c.lineTo(x,OY+138);c.lineTo(x-6,OY+124);c.closePath();c.fillStyle='#E8FBFF';c.fill()}
}
function frostFloor(){
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const px=OX+x*T,py=OY+y*T;
    if(ICE(x,y)){c.fillStyle=(x+y)%2?'#BFE6F7':'#B3E0F4';c.fillRect(px,py,T+.5,T+.5);
      c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(px+10,py+T-14);c.lineTo(px+22,py+T-26);c.moveTo(px+20,py+T-10);c.lineTo(px+40,py+T-30);c.stroke()}
    else{c.fillStyle=(x+y)%2?'#F2F8FC':'#E6F0F7';c.fillRect(px,py,T+.5,T+.5);const h=hash(x,y);
      if(h%6===0){c.fillStyle='rgba(160,190,215,.45)';c.beginPath();c.arc(px+14+h%20,py+18+h%14,3,0,7);c.arc(px+30+h%12,py+34,2,0,7);c.fill()}}}
  // the edge of the ice
  c.strokeStyle='rgba(90,160,200,.6)';c.lineWidth=2;for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(!ICE(x,y))continue;const px=OX+x*T,py=OY+y*T;
    if(!ICE(x,y-1)){c.beginPath();c.moveTo(px,py);c.lineTo(px+T,py);c.stroke()}if(!ICE(x,y+1)){c.beginPath();c.moveTo(px,py+T);c.lineTo(px+T,py+T);c.stroke()}
    if(!ICE(x-1,y)){c.beginPath();c.moveTo(px,py);c.lineTo(px,py+T);c.stroke()}if(!ICE(x+1,y)){c.beginPath();c.moveTo(px+T,py);c.lineTo(px+T,py+T);c.stroke()}}
  c.fillStyle='rgba(42,24,16,.1)';c.fillRect(OX+T,OY+T,(GW-2)*T,10);
}
function frostBlock(x,y,kind){
  const px=OX+x*T,py=OY+y*T,fh=8,lw=3;
  const pal={wall:['#A9BDD1','#7890A8'],pillar:['#C9EEFB','#86C3DE'],crate:['#D6A35E','#A2703A']}[kind];
  c.lineJoin='round';c.lineWidth=lw;c.strokeStyle=OL;
  const ft=py+T-fh-3;c.fillStyle=pal[1];c.fillRect(px+1.5,ft,T-3,fh+1);c.strokeRect(px+1.5,ft,T-3,fh+1);
  c.fillStyle=pal[0];c.fillRect(px+1.5,py-5,T-3,ft-py+5);c.strokeRect(px+1.5,py-5,T-3,ft-py+5);
  if(kind==='pillar'){c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(px+10,py+4);c.lineTo(px+20,py-2);c.moveTo(px+10,py+14);c.lineTo(px+30,py+2);c.stroke();
    c.strokeStyle=OL;c.lineWidth=2;const cx=px+T/2,cy=py+T*.32;for(let i=0;i<3;i++){const a=i*Math.PI/3;c.beginPath();c.moveTo(cx-Math.cos(a)*8,cy-Math.sin(a)*8);c.lineTo(cx+Math.cos(a)*8,cy+Math.sin(a)*8);c.stroke()}}
  if(kind==='crate'){c.lineWidth=2.4;c.beginPath();c.moveTo(px+8,py-2);c.lineTo(px+T-8,py+T-fh-12);c.moveTo(px+T-8,py-2);c.lineTo(px+8,py+T-fh-12);c.stroke()}
  // snow on top of everything but the ice pillars
  if(kind!=='pillar'){const h=hash(x,y);c.beginPath();c.moveTo(px+1.5,py-1);c.quadraticCurveTo(px+8,py-13,px+T*.4,py-9);c.quadraticCurveTo(px+T*.6,py-15-(h%5),px+T-1.5,py-3);c.lineTo(px+T-1.5,py+3);
    c.quadraticCurveTo(px+T*.7,py+8,px+T*.55,py+2);c.quadraticCurveTo(px+T*.3,py+10,px+1.5,py+4);c.closePath();c.fillStyle='#FBFEFF';c.fill();c.lineWidth=2.4;c.stroke()}
}
const ARENAS={
  temple:{name:'Temple Trouble',hud:'#0E2F27',card:'#173F35',backdrop:()=>templeBackdrop(),floor:()=>templeFloor(),block:(x,y,k)=>templeBlock(x,y,k)},
  frost:{name:'Frostbite Peaks',hud:'#16304D',card:'#21456A',backdrop:()=>frostBackdrop(),floor:()=>frostFloor(),block:(x,y,k)=>frostBlock(x,y,k)},
};
let ARENA=ARENAS.temple;
const backdrop=()=>ARENA.backdrop(),floor=()=>ARENA.floor(),block=(x,y,k)=>ARENA.block(x,y,k);
/* ---------- Temple Trouble art ---------- */
function templeBackdrop(){
  c.fillStyle='#173F2F';c.fillRect(0,0,1280,720);
  // big flat jungle leaves at the edges
  const leaf=(x,y,r,a,col)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.5,-r*.34,r,0);c.quadraticCurveTo(r*.5,r*.34,0,0);c.fillStyle=col;c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
    c.beginPath();c.moveTo(r*.08,0);c.lineTo(r*.9,0);c.lineWidth=2;c.strokeStyle='rgba(42,24,16,.45)';c.stroke();c.restore()};
  const L=[[0,140,190,-.3,'#2E7A4B'],[0,260,160,.25,'#3B8F55'],[-10,420,200,-.1,'#2E7A4B'],[0,600,170,.35,'#3B8F55'],[20,700,150,-.6,'#256B41'],
           [1280,160,190,Math.PI+.3,'#2E7A4B'],[1280,300,160,Math.PI-.2,'#3B8F55'],[1290,470,200,Math.PI+.1,'#2E7A4B'],[1280,640,170,Math.PI-.35,'#3B8F55']];
  for(const l of L)leaf(...l);
  // torches either side of the arena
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
  // soft shadow under the outer wall
  c.fillStyle='rgba(42,24,16,.12)';c.fillRect(OX+T,OY+T,(GW-2)*T,10);
}
function templeBlock(x,y,kind){
  const px=OX+x*T,py=OY+y*T,fh=8,lw=3;
  const pal={wall:['#9BA597','#6F7B6E'],pillar:['#B4BCAE','#7D887A'],crate:['#DCA25B','#A86E35']}[kind];
  c.lineJoin='round';c.lineWidth=lw;c.strokeStyle=OL;
  // a very slight tilt: the top sits 5px up and only a thin front face shows
  const ft=py+T-fh-3;c.fillStyle=pal[1];c.fillRect(px+1.5,ft,T-3,fh+1);c.strokeRect(px+1.5,ft,T-3,fh+1);
  c.fillStyle=pal[0];c.fillRect(px+1.5,py-5,T-3,ft-py+5);c.strokeRect(px+1.5,py-5,T-3,ft-py+5);
  if(kind==='crate'){c.lineWidth=2.4;c.beginPath();c.moveTo(px+8,py-2);c.lineTo(px+T-8,py+T-fh-12);c.moveTo(px+T-8,py-2);c.lineTo(px+8,py+T-fh-12);c.stroke();
    c.fillStyle='#E9C07E';c.fillRect(px+4,py-5,T-8,4);c.lineWidth=2;c.strokeRect(px+4,py-5,T-8,4)}
  else if(kind==='pillar'){c.lineWidth=2.4;c.beginPath();c.arc(px+T/2,py+T*.28,10,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(px+T/2-4,py+T*.26,2,0,7);c.arc(px+T/2+4,py+T*.26,2,0,7);c.fillStyle=OL;c.fill();
    c.beginPath();c.moveTo(px+T/2-4,py+T*.33);c.quadraticCurveTo(px+T/2,py+T*.37,px+T/2+4,py+T*.33);c.stroke()}
  else{const h=hash(x,y);c.lineWidth=2;c.beginPath();c.moveTo(px+3,py+T*.3);c.lineTo(px+T-3,py+T*.3);c.moveTo(px+T*.5,py-6);c.lineTo(px+T*.5,py+T*.3);c.stroke();
    if(h%3){c.fillStyle='#5FA040';c.beginPath();c.ellipse(px+T*(.25+(h%5)*.1),py-7,12,6,0,0,7);c.fill();c.stroke()}}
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
  if(ev.type==='boom'&&ev.crates&&ev.crates.length)charge(ev.o,.14*ev.crates.length);
  if(ev.type==='pick')charge(ev.o,.18);
  if(ev.type==='ko'&&ev.by>=0&&ev.by!==ev.id)charge(ev.by,.45);
  if(ev.type==='boom'){const b=ev.mega;if(b){shake=Math.min(16,shake+10);banner={text:'MEGA BLAST!',sub:null,t:1.4}}}
  if(ev.type==='count'){if(ev.n>=1&&ev.n<=3)count={n:String(ev.n),t:0}}
  else if(ev.type==='go'){count={n:'Go!',t:0}}
  else if(ev.type==='place'){const r=rigs[ev.o];if(r){r.set('toss');r.tossT=.3}}
  else if(ev.type==='boom'){shake=Math.min(7,shake+3.5);const cx=OX+(ev.x+.5)*T,cy=OY+(ev.y+.5)*T;for(let i=0;i<5;i++)parts.push({k:'smoke',x:cx+(Math.random()-.5)*34,y:cy+(Math.random()-.5)*34,vx:(Math.random()-.5)*30,vy:-30,s:12+Math.random()*8,l:0,m:.7})}
  else if(ev.type==='crate'){const cx=OX+(ev.x+.5)*T,cy=OY+(ev.y+.5)*T;for(let i=0;i<8;i++){const a=-Math.PI/2+(Math.random()-.5)*2.6,v=120+Math.random()*170;parts.push({k:'chunk',x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*6,vr:(Math.random()-.5)*14,s:6+Math.random()*6,col:['#DCA25B','#A86E35','#E9C07E'][i%3],l:0,m:.6})}}
  else if(ev.type==='pick'){parts.push({k:'txt',text:{bomb:'+1 bomb',fire:'+1 fire',speed:'Running shoes',kick:'Kick',shield:'Shield',remote:'Remote'}[ev.k],x:OX+(ev.x+.5)*T,y:OY+(ev.y+.5)*T-40,vx:0,vy:-34,col:ITEMCOL[ev.k],l:0,m:1})}
  else if(ev.type==='ko'){if(OPTS&&OPTS.onKO)OPTS.onKO(ev.id);const r=rigs[ev.id];r.view='front';r.set('ko');deaths.push({i:ev.id,x:ev.x,y:ev.y,t:0})}
  else if(ev.type==='sudden'){banner={text:'Sudden death',sub:'The temple closes in',t:0}}
  else if(ev.type==='over'){over=.001;const w=E.result.winner;if(w>=0){rigs[w].view='front';rigs[w].set('victory')}}}
  E.events.length=0}
function frame(dt){
  t+=dt;if(running)E.update(dt);events();
  if(over){over+=dt;if(over>4.6&&!ended){ended=true;if(OPTS&&OPTS.onOver)OPTS.onOver(E.result)}}
  shake=Math.max(0,shake-dt*18);
  c.setTransform(dpr*K,0,0,dpr*K,0,0);
  backdrop();
  c.save();if(shake>0)c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  floor();
  for(const k of E.warn){const[x,y]=k.split(',').map(Number);c.fillStyle=`rgba(242,55,63,${.25+.2*Math.sin(t*12)})`;c.fillRect(OX+x*T,OY+y*T,T,T)}
  for(const k in E.items){const[x,y]=k.split(',').map(Number);if(E.map[y][x]===0)badge(E.items[k].k,OX+(x+.5)*T,OY+(y+.5)*T)}
  flames();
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
  items.sort((a,b)=>a.z-b.z);for(const it of items)it.f();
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
  status(i){const p=E.players&&E.players[i];return p?{alive:p.alive,remote:!!p.remote,charge:Math.round((p.charge||0)*10)/10,out:E.bombs.some(b=>b.o===i&&b.remote)}:null},
  get state(){return E},
  frame(dt){frame(dt)},
};
}
