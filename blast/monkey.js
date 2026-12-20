'use strict';
/* Monkey Blast character rig. All characters are drawn in code from parts, so every
   part can move. Units: feet on the ground at (0,0), about 310 units tall. */
window.MB=(()=>{
const OL='#2A1810', TAU=Math.PI*2;
const rgb=c=>c[0]==='#'?[1,3,5].map(i=>parseInt(c.substr(i,2),16)):c.match(/[\d.]+/g).slice(0,3).map(Number);
const mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'};
const dk=(c,t=.22)=>mix(c,'#3b1d16',t), lt=(c,t=.35)=>mix(c,'#ffffff',t);
let X,W=6,Wi=3.4,GH=false,LOD=2,T=0,HC='#E9B98E',TW=1,PIT=0,FC='#7B4A2C',YAW=null,LX=1,BASE=null,CUR=null,YAWD=false,CFG=null;
const ghostC=c=>{if(c===OL)return'#5a5373';const[r,g,b]=rgb(c);const l=(.3*r+.59*g+.11*b)/255,v=.5+l*.5;return`rgb(${Math.round(196*v+40)},${Math.round(200*v+40)},${Math.round(222*v+33)})`};
const C=c=>GH?ghostC(c):c;
const E=(x,y,rx,ry,r=0)=>{X.beginPath();X.ellipse(x,y,Math.abs(rx),Math.abs(ry),r,0,TAU)};
const st=(w=W,c=OL)=>{X.lineWidth=w;X.strokeStyle=C(c);X.stroke()};
const fl=c=>{X.fillStyle=C(c);X.fill()};
function rr(x,y,w,h,r){r=Math.min(r,w/2,h/2);X.beginPath();X.moveTo(x+r,y);X.arcTo(x+w,y,x+w,y+h,r);X.arcTo(x+w,y+h,x,y+h,r);X.arcTo(x,y+h,x,y,r);X.arcTo(x,y,x+w,y,r);X.closePath()}
// filled shape with one cel shadow (light from top right) and outline
function part(path,col,dx=9,dy=-7,w=W){
  if(LOD===0){path();fl(col);st(w);return}
  X.save();path();X.clip();X.fillStyle=C(dk(col));X.fillRect(-999,-999,1998,1998);
  X.translate(dx,dy);path();fl(col);X.restore();path();st(w);
}
function star(x,y,ro,ri,n,col,rot=0,w=W){
  X.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,r=i%2?ri:ro;X.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}X.closePath();fl(col);st(w);
}
const bz=(P,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*P[0][i]+3*u*u*t*P[1][i]+3*u*t*t*P[2][i]+t*t*t*P[3][i])};
const bzd=(P,t)=>{const u=1-t;return[0,1].map(i=>3*u*u*(P[1][i]-P[0][i])+6*u*t*(P[2][i]-P[1][i])+3*t*t*(P[3][i]-P[2][i]))};

/* ---------- species ---------- */
const SPECIES={
 gizmo:{name:'Gizmo',sp:'Chimpanzee',role:'The inventor',fur:'#7B4A2C',mask:{c:'#F1C79B',dx:26,eR:30,mx:50,my:33,muzY:30},head:{rx:80,ry:72},
  ear:{x:82,y:-4,r:27},earIn:'#E5A97F',hair:'tuft',nose:'n',tail:'mech',neck:'scarf',acc:'#F5E9D3',hand:'#E7B88D',
  gear:{head:'goggles',eyes:'monocle',back:'fuse',outfit:'racer'},
  home:"Gizmo's Lab",homeLine:'Where the Boom Box was built. Conveyor belts, lasers and far too many buttons.',
  bio:'Chimps have no tail, so Gizmo built one. Then a cyber monocle, a fuse pack and roughly four hundred bombs. Most of them work.'},
 bolt:{name:'Bolt',sp:'Golden snub-nosed monkey',role:'The speedster',fur:'#E8A13A',mask:{c:'#A7D5F1',dx:25,eR:28,mx:44,my:28,muzY:28},head:{rx:78,ry:70},
  ear:{x:76,y:0,r:17},earIn:'#93C3E2',hair:'crest',crestC:'#7A4E26',nose:'snub',tail:'long',neck:'none',hand:'#6A5A58',size:.96,
  gear:{head:'headband',eyes:'none',back:'none',outfit:'racer'},
  home:'Frostbite Peaks',homeLine:'An icy mountain temple where every floor is slippery.',
  bio:'Real ones live in snowy mountain forests in China and really do have blue faces. Bolt runs everywhere and has never once walked.'},
 mango:{hs:.88,name:'Mango',sp:'Orangutan',role:'Demolition',fur:'#D7612B',mask:{c:'#B98163',dx:24,eR:28,mx:44,my:31,muzY:29},head:{rx:86,ry:74},
  ear:null,hair:'shaggy',flanges:'#E59C69',nose:'n',tail:'none',neck:'none',belt:'pouch',hand:'#9B6650',armK:1.22,tw:1.1,size:1.06,
  gear:{head:'hardhat',eyes:'none',back:'none',outfit:'overalls'},
  home:'Scrapyard Showdown',homeLine:'Junk piles to blast through and a crane that never stops.',
  bio:'Technically an ape, but nobody tells Mango that. Biggest hugs, biggest blasts, slowest walk.'},
 pixel:{name:'Pixel',sp:'Capuchin',role:'The hacker',fur:'#8A5634',hfur:'#EED6B0',cap:'#3A251B',mask:{c:'#F8E8D1',dx:26,eR:30,mx:48,my:31,muzY:30},head:{rx:78,ry:70},
  ear:{x:78,y:-2,r:21},earIn:'#E3BD95',hair:'none',nose:'n',tail:'curl',neck:'none',hand:'#4E3324',
  gear:{head:'headphones',eyes:'none',back:'none',outfit:'plain'},
  home:'Circuit Ruins',homeLine:'An ancient temple wired up with glowing tech.',
  bio:'Capuchins are famous tool users. Pixel\'s favourite tool is the remote detonator.'},
 nova:{name:'Nova',sp:'Mandrill',role:'The chemist',fur:'#6F6D3E',mask:{c:'#EEDDB8',dx:26,eR:28,mx:46,my:36,muzY:38},head:{rx:80,ry:74},
  ear:{x:80,y:-8,r:19},earIn:'#D9BF8E',hair:'tuft2',nose:'mandrill',beard:'#EAC24E',tail:'stub',neck:'bowtie',acc:'#F2B33D',hand:'#55533E',tw:1.05,
  gear:{head:'none',eyes:'specs',back:'none',outfit:'plain'},
  home:'Lava Labs',homeLine:'A volcano lab with bubbling pipes and hot floors.',
  bio:'The most colourful face in the jungle and the most careful bomb maker. Measures every fuse twice.'},
 coco:{name:'Coco',sp:'Emperor tamarin',role:'The pilot',fur:'#5E555C',mask:{c:'#57484D',dx:25,eR:28,mx:44,my:29,muzY:28},head:{rx:76,ry:68},
  ear:{x:76,y:-4,r:19},earIn:'#7A6A70',hair:'none',nose:'n',stache:'#FBF8F2',tail:'long',tailC:'#9A4E2A',hand:'#3E3236',size:.9,neck:'flowscarf',acc:'#FBF8F2',browC:'#D8CDD2',
  gear:{head:'pilot',eyes:'none',back:'none',outfit:'racer'},
  home:'Sky Docks',homeLine:'Airship decks high above the clouds.',
  bio:'Named after an emperor because of that moustache. Small, fearless, and always first off the start line.'},
 bongo:{name:'Bongo',sp:'Chimpanzee',role:'The drummer',fur:'#93603A',mask:{c:'#F4D2AA',dx:26,eR:30,mx:50,my:33,muzY:30},head:{rx:80,ry:72},
  ear:{x:82,y:-4,r:27},earIn:'#E8B288',hair:'tuft',nose:'n',tail:'none',neck:'none',mouth:'grin',hand:'#E9C29A',
  gear:{head:'bandana',eyes:'none',back:'none',outfit:'plain'},
  home:'Jungle Jam',homeLine:'A festival stage up in the canopy that bounces to the beat.',
  bio:'Gizmo\'s little brother. Real chimps drum on tree roots to send messages. Bongo drums on everything, mostly bombs.'},
 yuki:{name:'Yuki',sp:'Japanese macaque',role:'The cool head',fur:'#B9AA9A',mask:{c:'#EE8C86',dx:25,eR:28,mx:42,my:28,muzY:28},head:{rx:76,ry:68},
  ear:{x:76,y:-4,r:17},earIn:'#DE7C77',hair:'ruff',nose:'n',tail:'stub',neck:'none',mouth:'smile',hand:'#E0938A',tw:1.06,
  gear:{head:'towel',eyes:'none',back:'none',outfit:'plain'},
  home:'Hot Springs',homeLine:'Steaming pools in the snow. Calm, until it isn\'t.',
  bio:'Real snow monkeys warm up in hot springs all winter. Yuki never panics, even with three bombs fizzing.'},
 barnacle:{name:'Barnacle',sp:'Proboscis monkey',role:'The captain',fur:'#C9803F',mask:{c:'#F3CBA5',dx:25,eR:28,mx:44,my:34,muzY:30},head:{rx:78,ry:72},
  ear:{x:78,y:-4,r:17},earIn:'#E3A982',hair:'none',nose:'proboscis',mouthDY:12,tail:'long',tailC:'#EBDCC4',neck:'none',hand:'#D9A07C',tw:1.18,
  gear:{head:'captain',eyes:'none',back:'none',outfit:'plain'},
  home:'Boom Beach',homeLine:'Sandcastles, crabs and a tide that keeps coming in.',
  bio:'That nose is real: proboscis monkeys honk with it. They are also strong swimmers with webbed toes.'},
 echo:{name:'Echo',sp:'Howler monkey',role:'The announcer',fur:'#3B302C',mask:{c:'#5E4B45',dx:25,eR:28,mx:46,my:32,muzY:30},head:{rx:78,ry:70},
  ear:{x:78,y:-4,r:17},earIn:'#4E3E39',hair:'tuft2',nose:'n',beard:'#2A211E',tail:'curl',neck:'none',browC:'#C9B8B0',hand:'#2E2522',
  gear:{head:'headset',eyes:'none',back:'none',outfit:'racer'},
  home:'Temple Trouble',homeLine:'Echoing stone halls full of old traps.',
  bio:'Howler monkeys are among the loudest animals on Earth, heard miles away. Echo calls every match live.'}
};
const ORDER=['gizmo','bongo','bolt','mango','pixel','nova','coco','yuki','barnacle','echo'];
const hideHair=cfg=>['bandana','hardhat','pilot','captain'].includes(cfg.gear.head)&&!['shaggy','ruff'].includes(cfg.hair);
const TEAMS=[['Red','#F2373F'],['Blue','#2F7BF5'],['Green','#25B85A'],['Yellow','#F7B917'],['Purple','#9145EA'],['Orange','#FF7A1C']];
const OPT={
 head:[['none','None'],['goggles','Aviator goggles'],['headband','Headband'],['hardhat','Hard hat'],['headphones','Headphones'],['pilot','Pilot cap'],['crown','Champion crown']],
 eyes:[['none','None'],['monocle','Cyber monocle'],['specs','Round specs'],['visor','Speed visor']],
 outfit:[['racer','Racing suit'],['plain','Jumpsuit'],['overalls','Overalls']],
 back:[['none','None'],['fuse','Fuse pack']]
};
function make(sp,team,over){const s=SPECIES[sp];return Object.assign({},s,{id:sp,team,gear:Object.assign({},s.gear,over||{})})}

/* ---------- small props ---------- */
function sparkle(x,y,sz,t){
  X.save();X.translate(x,y);X.beginPath();
  for(let i=0;i<16;i++){const a=i*Math.PI/8+t*5,r=i%2?sz*.32:sz*(i%4?.62:1)*(.8+.2*Math.sin(t*37+i*1.9));X.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
  X.closePath();fl('#FFD43B');st(Wi*.8);E(0,0,sz*.3,sz*.3);fl('#FFFBE6');X.restore();
}
function bomb(x,y,r,t,spark=true,rot=0){
  X.save();X.translate(x,y);X.rotate(rot);X.lineCap='round';
  X.beginPath();X.moveTo(r*.1,-r*1.05);X.quadraticCurveTo(r*.25,-r*1.55,r*.72,-r*1.42);
  st(r*.22+Wi*1.6);st(r*.22,'#D8B37A');
  rr(-r*.34,-r*1.18,r*.68,r*.32,r*.1);fl('#8E97A8');st(Wi);
  part(()=>E(0,0,r,r),'#323651',r*.26,-r*.22);
  E(r*.36,-r*.42,r*.24,r*.13,-.75);X.fillStyle=GH?'rgba(255,255,255,.5)':'rgba(255,255,255,.8)';X.fill();
  if(spark)sparkle(r*.74,-r*1.44,r*.55,t);
  X.restore();
}
function boom(x,y,u,R){
  const g=Math.min(1,u/.2),f=u<.3?1:Math.max(0,1-(u-.3)/.5);
  if(f<=0)return;X.save();X.translate(x,y);X.globalAlpha=f;
  star(0,0,R*(.5+.5*g),R*(.32+.28*g),11,'#FF7B2B',u*.5);
  star(0,0,R*(.34+.34*g),R*(.22+.18*g),9,'#FFD43B',-u*.4,Wi);
  E(0,0,R*.2*g,R*.2*g);fl('#FFFBE6');X.restore();
}
class FX{
  constructor(){this.p=[]}
  add(o){this.p.push(Object.assign({t:0,life:1,x:0,y:0,vx:0,vy:0,g:0,r:8,rot:0,vr:0,k:'dust',c:'#F6EEDD'},o))}
  update(dt){for(const q of this.p){q.t+=dt;q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.rot+=q.vr*dt}this.p=this.p.filter(q=>q.t<q.life)}
  draw(b=false){for(const q of this.p){if(!!q.b!==b)continue;const u=q.t/q.life;X.save();X.translate(q.x,q.y);X.rotate(q.rot);
    if(q.k==='dust'||q.k==='smoke'){X.globalAlpha=q.k==='dust'?(1-u)*.9:Math.min(1,(1-u)*1.6);const r=q.r*(.55+u*.75);E(0,0,r,r*.86);fl(q.c);st(Wi*.8)}
    else if(q.k==='conf'){X.globalAlpha=u>.8?(1-u)*5:1;X.scale(1,Math.cos(q.t*8+q.r));rr(-5,-9,10,18,2);fl(q.c);st(Wi*.6)}
    else if(q.k==='ring'){X.globalAlpha=1-u;X.beginPath();X.arc(0,0,q.r*(1+u*1.6),-Math.PI*.8,-Math.PI*.2);X.lineCap='round';st(5,'#FFFFFF')}
    else if(q.k==='drop'){X.globalAlpha=Math.min(1,(1-u)*2);X.rotate(Math.atan2(q.vy,q.vx)-Math.PI/2-q.rot);X.beginPath();X.moveTo(0,-9);X.quadraticCurveTo(6,2,0,6);X.quadraticCurveTo(-6,2,0,-9);fl(q.c!=='#F6EEDD'?q.c:'#8FD3FF');st(Wi*.7)}
    else if(q.k==='spark'){X.globalAlpha=1-u;X.beginPath();X.moveTo(0,0);X.lineTo(-q.vx*.05,-q.vy*.05);X.lineCap='round';st(5,'#FFC93B')}
    X.restore()}}
}

/* ---------- body parts ---------- */
function limb(side,ax,ay,bx,by,bend,w,col,sl,slCol){
  const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;
  if(Math.abs(nx)<.15?ny<0:nx*side<0){nx=-nx;ny=-ny}
  const cx=(ax+bx)/2+nx*bend,cy=(ay+by)/2+ny*bend;
  X.lineCap='round';X.lineJoin='round';
  X.beginPath();X.moveTo(ax,ay);X.quadraticCurveTo(cx,cy,bx,by);st(w+W*2);st(w,col);
  if(sl){const q=t=>[(1-t)*(1-t)*ax+2*(1-t)*t*cx+t*t*bx,(1-t)*(1-t)*ay+2*(1-t)*t*cy+t*t*by];
    X.beginPath();X.moveTo(ax,ay);for(let i=1;i<=8;i++){const p=q(sl*i/8);X.lineTo(p[0],p[1])}X.lineCap='butt';st(w+1,slCol);X.lineCap='round';
    const e=q(sl),e2=q(sl-.04),a=Math.atan2(e[1]-e2[1],e[0]-e2[0])+Math.PI/2;
    X.beginPath();X.moveTo(e[0]+Math.cos(a)*(w/2+W*.4),e[1]+Math.sin(a)*(w/2+W*.4));X.lineTo(e[0]-Math.cos(a)*(w/2+W*.4),e[1]-Math.sin(a)*(w/2+W*.4));st(Wi)}
  return Math.atan2(by-cy,bx-cx);
}
// bare monkey hands: long fingers, skin-coloured palms, so they can grip and gesture
function glove(x,y,ang,type,side){
  X.save();X.translate(x,y);X.rotate(ang-Math.PI/2);
  if(type==='open'){
    // thumb tucked to the inside, then palm and fingers outlined as one shape
    X.save();X.scale(-side,1);X.translate(-10,3);X.rotate(.75);rr(-4,-2,8.5,15,4.2);fl(HC);st(Wi);X.restore();
    const sh=[()=>E(0,5,12,11),()=>rr(-11,8,22,19,8.5)];
    for(const q of sh){q();st(W*1.6)}for(const q of sh){q();fl(HC)}
    // fur runs down from the wrist; palm and fingers are bare skin
    X.save();sh[0]();X.clip();X.fillStyle=C(FC);X.beginPath();X.ellipse(0,-6,15,8,0,0,TAU);X.fill();X.restore()
    if(LOD>1){X.beginPath();X.moveTo(-3.6,19);X.lineTo(-3.6,26);X.moveTo(3.6,19);X.lineTo(3.6,26);X.lineCap='round';st(Wi*.7)}
  } else {
    rr(-12.5,-5,25,22,10);fl(HC);st(W*.8);
    // back of the fist is furred to the knuckles, fingers bare
    X.save();rr(-12.5,-5,25,22,10);X.clip();X.fillStyle=C(FC);X.beginPath();X.moveTo(-14,-6);X.lineTo(14,-6);X.lineTo(14,6);X.quadraticCurveTo(0,10,-14,6);X.closePath();X.fill();X.restore();rr(-12.5,-5,25,22,10);st(W*.8);
    X.save();X.scale(-side,1);E(-11,3,5.5,7.5,.35);fl(HC);st(Wi);X.restore();
    if(LOD>1){X.beginPath();X.moveTo(-8,13);X.quadraticCurveTo(-4,17,0,13.5);X.quadraticCurveTo(4,17,8,13);X.lineCap='round';st(Wi*.7)}
  }
  X.restore();
}
function boot(x,y,rot,team){
  X.save();X.translate(x,y);X.rotate(rot);
  part(()=>{X.beginPath();X.moveTo(-20,-4);X.quadraticCurveTo(-22,-32,0,-32);X.quadraticCurveTo(22,-32,20,-4);X.closePath()},'#3B3F4C',6,-5);
  X.beginPath();X.moveTo(-15,-20);X.quadraticCurveTo(0,-26,15,-20);X.lineCap='round';st(7,team);
  rr(-23,-9,46,11,5);fl('#F4EEE2');st(W*.85);
  X.restore();
}
function tail(cfg,p,dir){
  if(cfg.tail==='none'&&cfg.gear.tail!=='mech')return;
  const type=cfg.gear.tail||cfg.tail,col=cfg.tailC||cfg.fur;
  if(type==='stub'){const w=Math.sin(p.tail*3)*.2;X.save();X.translate(dir*40,-84);X.rotate(dir*(-.5+w));E(0,-6,11,16);fl(col);st();X.restore();return}
  const s=Math.sin(p.tail*2.1)*p.tailAmp,s2=Math.sin(p.tail*2.1-1.1)*p.tailAmp,d=dir;
  const long=type==='long'?1.2:1;
  const P=[[d*6,-86],[d*104,-72+s*6],[d*(132+s*10),-150*long+14],[d*(100+s2*18),(-194+s*5)*long+18]];
  X.lineCap='round';X.beginPath();X.moveTo(...P[0]);X.bezierCurveTo(...P[1],...P[2],...P[3]);
  const w=type==='mech'?15:13;st(w+W*2);st(w,type==='mech'?'#9AA3B0':col);
  if(type==='mech'){
    for(let i=0;i<7;i++){const t=.18+i*.115,pt=bz(P,t),dv=bzd(P,t),a=Math.atan2(dv[1],dv[0]);
      X.save();X.translate(...pt);X.rotate(a);rr(-4,-12,8,24,3);fl(i%2?'#C9D0D9':'#6F7887');st(Wi);X.restore()}
    const e=P[3],dv=bzd(P,1),a=Math.atan2(dv[1],dv[0]);
    X.save();X.translate(...e);X.rotate(a);rr(-2,-10,16,20,4);fl('#C9D0D9');st(Wi);
    E(20,0,7,7);fl(GH?'#ddd':'#5FF2FF');st(Wi);
    if(!GH){X.globalAlpha=.35+.25*Math.sin(T*6);E(20,0,14,14);X.fillStyle='#5FF2FF';X.fill()}
    X.restore();
  } else if(type==='curl'){
    const e=P[3];X.beginPath();X.arc(e[0]-d*12,e[1],12,0,TAU*.75,d<0);st(w+W*2);st(w,col);
  } else {
    const e=P[3];E(e[0],e[1]-4,10,14,d*.4);fl(dk(col,.25));st(Wi);
  }
}
function torsoPath(){X.save();X.scale(TW,1);X.beginPath();X.moveTo(-40,-143);X.quadraticCurveTo(-55,-104,-47,-73);X.quadraticCurveTo(0,-59,47,-73);X.quadraticCurveTo(55,-104,40,-143);X.quadraticCurveTo(0,-153,-40,-143);X.closePath();X.restore()}
function fusePack(back,dir,p){
  if(back){
    part(()=>rr(-42,-146,84,82,20),'#5E6675',8,-6);
    rr(-34,-138,68,14,6);fl('#3E4351');st(Wi);
    E(0,-100,20,20);fl('#C9D0D9');st(Wi);
    X.save();X.translate(0,-100);X.rotate(T*1.4);for(let i=0;i<8;i++){X.rotate(TAU/8);rr(-4,-25,8,9,2);fl('#C9D0D9');st(Wi*.7)}X.restore();
    E(0,-100,9,9);fl(p.team);st(Wi);
    X.beginPath();X.moveTo(24,-146);X.quadraticCurveTo(34,-176,16,-182);X.lineCap='round';st(5+Wi*1.6);st(5,'#D8B37A');
    sparkle(16,-184,12,T);
  } else {
    // pack peeks out behind the shoulders
    X.save();X.translate(-dir*6,0);part(()=>rr(-62,-154,124,76,24),'#5E6675',8,-6);X.restore();
  }
}
function torso(cfg,p,turn,back){
  const team=cfg.team,o=cfg.gear.outfit,zx=turn*16;
  if(cfg.gear.back==='fuse'&&!back)fusePack(false,Math.sign(turn),p);
  part(torsoPath,team,8,-6);
  X.save();torsoPath();X.clip();
  if(o==='overalls'&&!back){X.fillStyle=C('#F3E6CF');X.fillRect(-70,-170,140,52);X.beginPath();X.moveTo(-70,-118);X.lineTo(70,-118);st(Wi);
    rr(zx-28,-124,56,40,8);fl(team);st(Wi);
    for(const s of[-1,1]){X.beginPath();X.moveTo(zx+s*24,-122);X.lineTo(s*34,-152);st(9+Wi*2);st(9,dk(team,.15));E(zx+s*22,-118,4,4);fl('#F2BE3A');st(Wi*.6)}}
  if(o==='racer'){for(const s of[-1,1]){X.beginPath();X.moveTo(s*52,-140);X.quadraticCurveTo(s*44,-104,s*48,-70);st(14,'#FFFFFF');}
    if(!back){X.beginPath();X.moveTo(zx+8,-142);X.lineTo(zx+8,-96);st(7,'#FFFFFF')}}
  rr(-70,-93,140,16,0);fl(o==='overalls'?dk(team,.3):'#4A2E22');st(Wi);
  X.restore();
  if(!back){
    if(LOD>1&&o!=='overalls'){X.beginPath();X.moveTo(zx-3,-140);X.lineTo(zx-3,-95);st(Wi*.8,dk(team,.45))}
    if(cfg.belt==='pouch')for(const s of[-1,1]){rr(zx+s*30-9,-92,18,20,5);fl('#B98A55');st(Wi)}
    rr(zx-14,-97,28,22,6);fl('#F2BE3A');st(Wi);
    if(LOD>1){E(zx,-85,5.5,5.5);fl(OL);X.beginPath();X.moveTo(zx+3,-90);X.lineTo(zx+6,-94);st(2)}
    if(cfg.gear.back==='fuse')for(const s of[-1,1]){X.beginPath();X.moveTo(s*30,-146);X.quadraticCurveTo(s*24,-120,s*26,-94);st(8+Wi*2);st(8,'#3E4351')}
  } else {
    if(cfg.gear.back!=='fuse'){E(0,-114,17,17);fl(lt(team,.55));st(Wi);E(0,-112,7,7);fl(OL);X.beginPath();X.moveTo(3,-118);X.lineTo(7,-123);st(2.4)}
  }
  // neck pieces
  const n=cfg.neck;
  if(n==='scarf'&&!back){E(0,-143,36,10);fl(cfg.acc);st(Wi);X.beginPath();X.moveTo(zx-20,-140);X.quadraticCurveTo(zx+2,-128,zx+22,-140);X.lineTo(zx+3,-112);X.closePath();fl(cfg.acc);st(Wi)}
  if(n==='bowtie'&&!back){for(const s of[-1,1]){X.beginPath();X.moveTo(zx,-136);X.lineTo(zx+s*18,-146);X.lineTo(zx+s*18,-124);X.closePath();fl(cfg.acc);st(Wi)}E(zx,-136,6,6);fl(dk(cfg.acc,.2));st(Wi)}
  if(n==='flowscarf'){E(0,-143,36,10);fl(cfg.acc);st(Wi);
    const d=turn>.05?-1:1,w=Math.sin(T*7),w2=Math.sin(T*7-1.2);
    X.beginPath();X.moveTo(d*26,-144);X.bezierCurveTo(d*54,-150+w*4,d*72,-132+w2*8,d*98,-142+w*10);X.lineTo(d*92,-126+w2*9);X.bezierCurveTo(d*70,-120+w2*6,d*52,-132+w*3,d*24,-132);X.closePath();fl(cfg.acc);st(Wi)}
}
function leg(side,l,team,cr=0){
  limb(side,side*22*LX,-70+cr,l.x*LX,l.y-24,l.b+cr*.8,23,dk(team,.12));
  boot(l.x*LX,l.y,l.r||0,team);
}
/* Jointed arms: shoulder, elbow, wrist. Poses give a hand target (x,y from the shoulder) and the
   elbow is solved so it always bends the way a real elbow can: out and down in front, back in profile.
   Side-view runs use angles (sa shoulder swing, ea elbow flex) so the arm swings from the shoulder. */
function solveArm(ax,ay,tx,ty,L,pick,st=1,key){let dx=tx-ax,dy=ty-ay,d=Math.hypot(dx,dy)||.01;
  const l=L*Math.max(1,st*.98),max=2*l*.93;if(d>max){dx*=max/d;dy*=max/d;d=max}
  const hx=ax+dx,hy=ay+dy;
  const A=ik(ax,ay,hx,hy,l,l,1),B=ik(ax,ay,hx,hy,l,l,-1);let E=pick(A)>=pick(B)?A:B;
  if(key&&CUR){const m=CUR.elb||(CUR.elb={}),sg=e=>Math.sign((hx-ax)*(e[1]-ay)-(hy-ay)*(e[0]-ax)),want=sg(E);
    if(m[key]&&want!==m[key]&&d<max*.9)E=E===A?B:A;m[key]=sg(E)}
  return[...E,hx,hy]}
function noodle(ax,ay,cx,cy,hx,hy,w0,w1,col,sl,slF){
  const N=LOD>1?18:10,L=[],R=[];
  for(let i=0;i<=N;i++){const t=i/N,u=1-t,x=u*u*ax+2*u*t*cx+t*t*hx,y=u*u*ay+2*u*t*cy+t*t*hy;
    let tx=2*u*(cx-ax)+2*t*(hx-cx),ty=2*u*(cy-ay)+2*t*(hy-cy);const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const w=(w0+(w1-w0)*t+1.5*Math.sin(Math.PI*t))/2;L.push([x-ty*w,y+tx*w]);R.push([x+ty*w,y-tx*w])}
  const path=(a,b)=>{X.beginPath();X.moveTo(L[a][0],L[a][1]);for(let i=a+1;i<=b;i++)X.lineTo(L[i][0],L[i][1]);for(let i=b;i>=a;i--)X.lineTo(R[i][0],R[i][1]);X.closePath()};
  X.lineJoin='round';E(ax,ay,w0/2,w0/2);st(W*2);path(0,N);st(W*2);
  E(ax,ay,w0/2,w0/2);fl(col);path(0,N);fl(col);
  if(sl){const k=Math.max(1,Math.round(slF*N));path(0,k);fl(sl);E(ax,ay,w0/2,w0/2);fl(sl);X.beginPath();X.moveTo(L[k][0],L[k][1]);X.lineTo(R[k][0],R[k][1]);X.lineCap='round';st(Wi)}
  return Math.atan2(hy-cy,hx-cx)}
function bendArm(ax,ay,ex,ey,hx,hy,a,k,fur,sl,slF){
  const cx=2*ex-(ax+hx)/2+(a.dx||0)*k,cy=2*ey-(ay+hy)/2+(a.dy||0)*k;
  return noodle(ax,ay,cx,cy,hx,hy,20,16,fur,sl,slF)}
function drawArmJ(ax,ay,ex,ey,hx,hy,fur,sl,slF,wU,wF){
  X.lineCap='round';X.lineJoin='round';
  X.beginPath();X.moveTo(ax,ay);X.lineTo(ex,ey);st(wU+W*2);
  X.beginPath();X.moveTo(ex,ey);X.lineTo(hx,hy);st(wF+W*2);
  X.beginPath();X.moveTo(ex,ey);X.lineTo(hx,hy);st(wF,fur);
  X.beginPath();X.moveTo(ax,ay);X.lineTo(ex,ey);st(wU,fur);
  // gentle bulge at the elbow so the joint reads
  if(LOD>1){const a1=Math.atan2(ey-ay,ex-ax),a2=Math.atan2(hy-ey,hx-ex);let dA=a2-a1;dA=Math.atan2(Math.sin(dA),Math.cos(dA));
    if(Math.abs(dA)>.9){const n=(a1+a2)/2+(dA>0?-Math.PI/2:Math.PI/2),cx=ex+Math.cos(n)*wU*.28,cy=ey+Math.sin(n)*wU*.28;
      X.beginPath();X.moveTo(cx-Math.cos(a1)*4,cy-Math.sin(a1)*4);X.quadraticCurveTo(cx+Math.cos(n)*2,cy+Math.sin(n)*2,cx+Math.cos(a2)*4,cy+Math.sin(a2)*4);st(Wi*.7,dk(fur,.35))}}
  if(sl){const sx=ax+(ex-ax)*slF,sy=ay+(ey-ay)*slF;X.beginPath();X.moveTo(ax,ay);X.lineTo(sx,sy);X.lineCap='butt';st(wU+1,sl);
    X.lineCap='round';X.beginPath();X.moveTo(ax,ay);X.lineTo(ax+(ex-ax)*.01,ay+(ey-ay)*.01);st(wU+1,sl);
    const a=Math.atan2(ey-ay,ex-ax)+Math.PI/2,hw=wU/2+W*.4;X.beginPath();X.moveTo(sx+Math.cos(a)*hw,sy+Math.sin(a)*hw);X.lineTo(sx-Math.cos(a)*hw,sy-Math.sin(a)*hw);st(Wi)}
  return Math.atan2(hy-ey,hx-ex)}
function arm(side,a,cfg,p,ax=side*38*TW,ay=-128,far=false){
  const k=cfg.armK||1,L=32*k,ov=cfg.gear.outfit==='overalls',sl=ov?'#F3E6CF':dk(cfg.team,.16);
  // front view: the elbow goes out and slightly down, never across the body
  const raise=Math.max(0,Math.min(1,(-a.y-10)/90));ax+=side*3*raise;ay-=7*raise;
  const[ex,ey,hx,hy]=solveArm(ax,ay,ax+a.x*k,ay+a.y*k,L,e=>side*e[0]+(a.eu?-.8:.35)*e[1],a.st||1,'F'+side+(far?'f':'')+(YAWD?'y':''));
  const ang=bendArm(ax,ay,ex,ey,hx,hy,a,k,far?dk(cfg.fur,.3):cfg.fur,far?dk(sl,.3):sl,ov?.42:.55);
  a._x=hx;a._y=hy;a._ex=ex;a._ey=ey;a._a=ang;
  a._side=side;if(a.prop&&a.prop.bk)drawProp(a.prop,hx,hy,p,a);
  if(a.h==='hold')glovePalm(hx,hy,ang);else glove(hx,hy,ang,a.h,side);
}
/* 3D arms, drawn flat. The shoulder is a ball joint and the elbow a hinge that bends toward a pole
   (down, out and a little back, as real elbows do). A pose still says where the hand goes on screen;
   whatever reach is left over brings the hand toward us, so a hand in front of the chest or at the
   mouth comes forward and foreshortens instead of stretching across the body. Depth then decides
   whether the arm is drawn behind the body, over it, or in front of the face. */
function solve3(sd,a,cfg,c,s){const k=cfg.armK||1,l=32*k*Math.min(1.12,Math.max(1,(a.st||1)*.98)),R=2*l*.96,raise=Math.max(0,Math.min(1,(-a.y-10)/90));
  const S=[sd*(38*TW+3*raise),-128-7*raise,0];let x=a.x*k,y=a.y*k,d2=Math.hypot(x,y);
  // a raised arm comes forward toward us (as it does when you look at someone face on), so part of its reach goes into depth
  const hr=cfg.head.rx*(cfg.hs||1),near=Math.max(0,Math.min(1,(hr*1.15-Math.abs(S[0]+x))/(hr*.5))),zr=a.z!=null?0:raise*near*.5*R;if(d2*d2+zr*zr>R*R*.97){const f=Math.sqrt(Math.max(0,R*R*.97-zr*zr))/(d2||1);x*=f;y*=f;d2*=f}
  const free=Math.sqrt(Math.max(0,R*R*.985-d2*d2)),inward=Math.max(0,-sd*x);
  const z=a.z!=null?Math.max(-free,Math.min(free,a.z)):Math.min(free,Math.max(zr,.9*inward,(a.zf??.5)*free));
  const H=[S[0]+x,S[1]+y,z],v=[x,y,z],dl=Math.hypot(...v)||1,dd=Math.min(dl,2*l*.999),uh=v.map(q=>q/dl);
  const pl=a.eu?[sd*.8,-.5,-.4]:[sd*.6,1,-.5],dt=pl[0]*uh[0]+pl[1]*uh[1]+pl[2]*uh[2];let pp=pl.map((q,i)=>q-dt*uh[i]),pn=Math.hypot(...pp);if(pn<1e-3){pp=[0,0,-1];pn=1}
  const rad=Math.sqrt(Math.max(0,l*l-dd*dd/4)),E3=[0,1,2].map(i=>S[i]+uh[i]*dd/2+pp[i]/pn*rad),P=q=>[q[0]*c+q[2]*s,q[1],-q[0]*s+q[2]*c];
  return{S:P(S),E:P(E3),H:P(H)}}
function layer3(J,p,cfg){const m=(J.E[2]+J.H[2])/2;if(m<-14)return 0;const hs=cfg.hs||1,rx=cfg.head.rx*hs,ry=cfg.head.ry*hs,dx=J.H[0]-(p.hx||0),dy=J.H[1]-(-208+(p.hy||0)),q=dx*dx/(rx*rx)+dy*dy/(ry*ry);
  if(q<1.25&&(J.H[2]>rx*Math.sqrt(Math.max(0,1-q))*.35||p.armsFront))return 2;return 1}
function drawArm3(sd,a,cfg,p,J,far,c){const k=cfg.armK||1,ov=cfg.gear.outfit==='overalls',sl=ov?'#F3E6CF':dk(cfg.team,.16);
  const ang=bendArm(J.S[0],J.S[1],J.E[0],J.E[1],J.H[0],J.H[1],a,k,far?dk(cfg.fur,.3):cfg.fur,far?dk(sl,.3):sl,ov?.42:.55);
  const side=sd*(c<0?-1:1);a._x=J.H[0];a._y=J.H[1];a._ex=J.E[0];a._ey=J.E[1];a._a=ang;a._side=side;a._z=J.H[2];
  if(a.prop&&a.prop.bk)drawProp(a.prop,a._x,a._y,p,a);if(a.h==='hold')glovePalm(a._x,a._y,ang);else glove(a._x,a._y,ang,a.h,side)}
// draws both arms in depth order around the torso and head; torso() and head() are passed in
function arms3(p,cfg,c,s,torsoFn,headFn){const ca=p.wings?Math.cos(Math.atan2(s,c)*.5):c,sa=p.wings?Math.sin(Math.atan2(s,c)*.5):s;
  const L=[[-1,p.aL,solve3(-1,p.aL,cfg,ca,sa)],[1,p.aR,solve3(1,p.aR,cfg,ca,sa)]].map(q=>[...q,layer3(q[2],p,cfg)]).sort((A,B)=>A[2].H[2]-B[2].H[2]);
  for(const[sd,a,J,ly]of L)if(ly===0)drawArm3(sd,a,cfg,p,J,true,c);torsoFn();
  for(const[sd,a,J,ly]of L)if(ly===1)drawArm3(sd,a,cfg,p,J,false,c);heldBomb(p);headFn();
  for(const[sd,a,J,ly]of L)if(ly===2)drawArm3(sd,a,cfg,p,J,false,c)}
function glovePalm(x,y,ang){X.save();X.translate(x,y);X.rotate(ang-Math.PI/2);E(0,5,12.5,11.5);fl(HC);X.save();E(0,5,12.5,11.5);X.clip();X.fillStyle=C(FC);X.beginPath();X.ellipse(0,-5,16,8,0,0,TAU);X.fill();X.restore();E(0,5,12.5,11.5);st(W*.8);X.restore()}
// fingertips curled over the front of the bomb, toward its centre
function grip(hx,hy,cx,cy,r){const a=Math.atan2(hy-cy,hx-cx);
  for(const k of[-.54,-.18,.18,.54]){const aa=a+k,px=cx+Math.cos(aa)*(r-4),py=cy+Math.sin(aa)*(r-4);X.save();X.translate(px,py);X.rotate(aa+Math.PI/2);rr(-3.6,-8,7.2,17,3.6);fl(HC);st(Wi);X.restore()}}
function heldBomb(p){const b=p.bomb;if(!b)return;let cx=b.x,cy=b.y;
  if(b.at==='R'){cx=p.aR._x+3;cy=p.aR._y-20}
  X.save();X.translate(cx,cy);X.scale(b.k||1,b.k||1);bomb(0,0,21,T,b.lit!==false,b.rot||0);X.restore();
  for(const a of[p.aL,p.aR])if(a.h==='hold')grip(a._x,a._y,cx,cy,21*(b.k||1));}
function ik(hx,hy,ax,ay,L1,L2,dir){const dx=ax-hx,dy=ay-hy,d=Math.min(Math.hypot(dx,dy),L1+L2-.01)||1,a=Math.atan2(dy,dx),
  b=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d)))),k=a-dir*b;return[hx+Math.cos(k)*L1,hy+Math.sin(k)*L1]}
function wisp(p){
  const w=Math.sin(T*5);
  X.beginPath();X.moveTo(-46,-90);X.bezierCurveTo(-50,-40,-20+w*6,-30,-10+w*10,-4);X.bezierCurveTo(4,-22,10,-40,26,-44+w*4);X.bezierCurveTo(40,-50,48,-70,46,-90);X.closePath();
  fl('#c7c9dc');st(W);
}

/* ---------- head ---------- */
function hairBack(cfg,fx,back){
  const f=cfg.hfur||cfg.fur,h=cfg.hair,s=fx*.25;
  if(h==='tuft'){X.save();X.translate(s,0);X.beginPath();X.moveTo(-32,-56);X.quadraticCurveTo(-40,-96,-8,-102);X.quadraticCurveTo(-18,-90,-8,-80);X.quadraticCurveTo(2,-112,36,-106);X.quadraticCurveTo(18,-96,20,-84);X.quadraticCurveTo(40,-94,54,-78);X.quadraticCurveTo(42,-60,34,-54);X.closePath();fl(f);st();X.restore()}
  if(h==='ruff'){const rx=cfg.head.rx+20,ry=cfg.head.ry+16;X.beginPath();for(let i=0;i<30;i++){const a=i/30*TAU,r=i%2?.9:1;X.lineTo(Math.cos(a)*rx*r,8+Math.sin(a)*ry*r)}X.closePath();fl(lt(f,.2));st()}
  if(h==='tuft2'){X.beginPath();X.moveTo(-22+s,-60);X.quadraticCurveTo(-14+s,-96,4+s,-88);X.quadraticCurveTo(20+s,-100,26+s,-60);X.closePath();fl(f);st()}
  if(h==='crest'){X.beginPath();X.moveTo(-34+s,-56);X.bezierCurveTo(-44+s,-120,8+s,-138,16+s,-104);X.bezierCurveTo(34+s,-118,42+s,-90,34+s,-56);X.closePath();fl(cfg.crestC||f);st();
    X.beginPath();X.moveTo(-14+s,-70);X.quadraticCurveTo(-10+s,-100,10+s,-108);st(Wi,dk(f,.35))}
  if(h==='shaggy'){const rx=cfg.head.rx+18,ry=cfg.head.ry+14;X.beginPath();
    for(let i=0;i<36;i++){const a=i/36*TAU,r=Math.sin(a)>.1&&i%2?.86:1;X.lineTo(Math.cos(a)*rx*r,14+Math.sin(a)*ry*r)}
    X.closePath();fl(dk(f,.12));st()}
}
function eye(x,y,side,p,cfg){
  const e=p.eye,t=e.type,lc=cfg.browC||OL;
  X.lineCap='round';X.lineJoin='round';
  if(t==='happy'){X.beginPath();X.arc(x,y+8,13,Math.PI*1.15,Math.PI*1.85);st(6,lc);return}
  if(t==='closed'){X.beginPath();X.arc(x,y-6,12,Math.PI*.2,Math.PI*.8);st(5,lc);return}
  if(t==='squeeze'){X.beginPath();X.moveTo(x+side*9,y-10);X.lineTo(x-side*9,y);X.lineTo(x+side*9,y+10);st(6,lc);return}
  if(t==='x'){X.beginPath();X.moveTo(x-9,y-9);X.lineTo(x+9,y+9);X.moveTo(x+9,y-9);X.lineTo(x-9,y+9);st(6,lc);return}
  E(x,y,17,20);fl('#FFFFFF');st(Wi);
  if(t==='spiral'){X.beginPath();for(let i=0;i<34;i++){const a=i*.5+T*9*side,r=i*.42;X.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}st(3.4);return}
  const open=e.open*(side<0?e.l:e.r);
  X.save();E(x,y,17,20);X.clip();
  const pr=e.small?6:10;E(x+e.lx*6,y+e.ly*7+2,pr,pr*1.2);fl('#2A1810');
  E(x+e.lx*6+3,y+e.ly*7-3,3.6,3.6);X.fillStyle='#fff';X.fill();
  if(open<.98){const ly=y-21+42*(1-open);X.fillStyle=C(cfg.mask.c);X.fillRect(x-20,y-24,40,ly-y+24);X.beginPath();X.moveTo(x-20,ly);X.lineTo(x+20,ly);st(Wi*1.3)}
  X.restore();
}
function brow(x,y,side,a,lift,cfg){
  const ix=x-side*15,ox=x+side*13,iy=y-lift+a*12,oy=y-lift-a*5-2;
  X.beginPath();X.moveTo(ox,oy);X.quadraticCurveTo(x,Math.min(iy,oy)-5,ix,iy);X.lineCap='round';st(8.5,cfg.browC||OL);
}
function mouth(x,y,m,cfg){
  const lc=cfg.browC&&m.type!=='grin'?'#1d1013':OL;
  X.lineCap='round';X.lineJoin='round';
  switch(m.type){
  case'smirk':X.beginPath();X.moveTo(x-19,y-1);X.quadraticCurveTo(x-2,y+10,x+20,y-6);st(Wi*1.35,lc);X.beginPath();X.moveTo(x+16,y-11);X.quadraticCurveTo(x+23,y-7,x+21,y-1);st(Wi,lc);break;
  case'smile':X.beginPath();X.moveTo(x-14,y);X.quadraticCurveTo(x,y+10,x+14,y);st(Wi*1.3,lc);break;
  case'flat':X.beginPath();X.moveTo(x-12,y+3);X.lineTo(x+12,y+3);st(Wi*1.3,lc);break;
  case'grin':case'cheer':{
    const big=m.type==='cheer',h=big?30:22,wd=big?24:27;
    const path=()=>{X.beginPath();X.moveTo(x-wd,y-5);X.quadraticCurveTo(x,y+(big?-2:1),x+wd,y-5);X.bezierCurveTo(x+wd-2,y+h*.8,x+8,y+h,x,y+h);X.bezierCurveTo(x-8,y+h,x-wd+2,y+h*.8,x-wd,y-5);X.closePath()};
    path();fl('#6A1F24');X.save();path();X.clip();
    X.fillStyle=C('#FFFDF4');X.fillRect(x-30,y-12,60,big?12:14);
    E(x+2,y+h+2,15,11);fl('#EE7A86');X.restore();
    if(!big&&LOD>1){X.beginPath();X.moveTo(x-23,y+2.5);X.quadraticCurveTo(x,y+7.5,x+23,y+2.5);st(Wi*.7)}
    path();st(Wi*1.2);break}
  case'o':E(x,y+5,8,10);fl('#6A1F24');st(Wi*1.2);break;
  case'grit':rr(x-19,y-5,38,14,6);fl('#FFFDF4');st(Wi*1.1);for(const k of[-7,0,7]){X.beginPath();X.moveTo(x+k,y-4);X.lineTo(x+k,y+8);st(Wi*.6)}break;
  case'wavy':X.save();X.translate(x+9,y+4);X.rotate(.2);rr(-6,-2,12,16,6);fl('#EE7A86');st(Wi);X.restore();
    X.beginPath();X.moveTo(x-18,y+2);for(let i=1;i<=6;i++)X.lineTo(x-18+i*6,y+2+(i%2?-3.5:3.5));st(Wi*1.2,lc);break;
  }
}
function nose(x,y,cfg){
  if(cfg.nose==='proboscis'){X.beginPath();X.moveTo(x-8,y-22);X.quadraticCurveTo(x-30,y+8,x-17,y+30);X.quadraticCurveTo(x,y+42,x+17,y+30);X.quadraticCurveTo(x+30,y+8,x+8,y-22);X.closePath();part(()=>{X.beginPath();X.moveTo(x-8,y-22);X.quadraticCurveTo(x-30,y+8,x-17,y+30);X.quadraticCurveTo(x,y+42,x+17,y+30);X.quadraticCurveTo(x+30,y+8,x+8,y-22);X.closePath()},'#EAA47E',6,-5,Wi*1.3);E(x-6,y+29,3,2.4);fl(OL);E(x+6,y+29,3,2.4);fl(OL);return}
  if(cfg.nose==='snub'){E(x,y-2,9,6);fl(dk(cfg.mask.c,.12));st(Wi*.8);E(x-4,y-3,2.4,3);fl(OL);E(x+4,y-3,2.4,3);fl(OL);return}
  if(cfg.nose==='mandrill'){
    for(const s of[-1,1]){X.save();X.translate(x+s*20,y+4);E(0,0,14,17,s*.18);fl('#4F8EDB');st(Wi);if(LOD>1)for(const k of[-8,0,8]){X.beginPath();X.moveTo(-8,k-4);X.quadraticCurveTo(0,k-1,8,k-4);st(Wi*.6,'#2D5E9E')}X.restore()}
    rr(x-6,y-44,12,48,6);fl('#E8413B');st(Wi);E(x,y+2,12,8);fl('#E8413B');st(Wi);E(x-4,y+3,2.4,2.4);fl(OL);E(x+4,y+3,2.4,2.4);fl(OL);return}
  E(x-6,y,3,2.4,.4);fl(OL);E(x+6,y,3,2.4,-.4);fl(OL);
}
function headgear(g,cfg,fx,back,eoff){
  const rx=cfg.head.rx,ry=cfg.head.ry;
  if(g==='goggles'){
    X.beginPath();X.moveTo(-rx+1,-22);X.quadraticCurveTo(fx,back?-60:-66,rx-1,-22);X.lineCap='butt';st(15+W*1.2);st(15,'#5B3A27');X.lineCap='round';
    if(back)return;
    rr(fx-12,-54,24,10,4);fl('#7E8794');st(Wi);
    for(const s of[-1,1]){const x=fx+s*27,y=-52;E(x,y,23,21);fl('#9AA4B1');st();E(x,y,15,14);fl('#F7A92B');st(Wi);
      if(!GH){X.save();E(x,y,15,14);X.clip();X.beginPath();X.moveTo(x-16,y+2);X.lineTo(x+4,y-18);X.lineTo(x+12,y-18);X.lineTo(x-8,y+4);X.fillStyle='rgba(255,255,255,.55)';X.fill();X.restore()}
      if(LOD>1){E(x-s*18,y+10,2.4,2.4);fl('#5d6470')}}
  }
  if(g==='headband'){
    X.beginPath();X.moveTo(-rx+1,-26);X.quadraticCurveTo(fx,back?-62:-66,rx-1,-26);X.lineCap='butt';st(14+W*1.2);st(14,'#F5F0E6');X.lineCap='round';
    if(!back){X.beginPath();X.moveTo(fx-3,-58);X.lineTo(fx+7,-58);X.lineTo(fx+1,-50);X.lineTo(fx+8,-50);X.lineTo(fx-5,-38);X.lineTo(fx-1,-47);X.lineTo(fx-8,-47);X.closePath();fl(cfg.team);st(Wi*.8)}
    const d=back?1:(fx>2?-1:1),w=Math.sin(T*8),k=d*(rx-6);
    for(const j of[0,1]){X.beginPath();X.moveTo(k,-30);X.quadraticCurveTo(k+d*24,-36+j*14+w*5,k+d*44,-26+j*18+w*(8+j*3));X.lineTo(k+d*38,-16+j*18+w*7);X.quadraticCurveTo(k+d*20,-26+j*10,k,-22);X.closePath();fl('#F5F0E6');st(Wi)}
  }
  if(g==='hardhat'){
    part(()=>{X.beginPath();X.moveTo(-rx*.92,-40);X.bezierCurveTo(-rx*.9,-ry-44,rx*.9,-ry-44,rx*.92,-40);X.closePath()},'#F6C33B',8,-8);
    if(!back){X.beginPath();X.moveTo(fx,-ry-24);X.lineTo(fx,-44);st(9,'#E3A922');}
    rr(-rx-10,-48,rx*2+20,12,6);fl('#F6C33B');st(W*.9);
    if(!back){rr(fx-11,-80,22,18,6);fl('#7E8794');st(Wi);E(fx,-71,7,7);fl(GH?'#eee':'#FFF6B8');st(Wi*.8)}
  }
  if(g==='headphones'){
    X.beginPath();X.ellipse(eoff*.3,-4,rx+8,ry+18,0,Math.PI*1.08,Math.PI*1.92);X.lineCap='round';st(12+W*2);st(12,'#3E4351');
    for(const s of[-1,1]){const x=s*(rx+2)+eoff;if(!back&&s*fx>14&&Math.abs(fx)>0)continue;rr(x-13,-30,26,46,12);fl('#3E4351');st();rr(x-7+s*4,-22,10,30,5);fl(cfg.team);st(Wi)}
  }
  if(g==='pilot'){
    part(()=>{X.beginPath();X.moveTo(-rx-3,-6);X.bezierCurveTo(-rx-4,-ry-34,rx+4,-ry-34,rx+3,-6);X.quadraticCurveTo(fx,-46,-rx-3,-6);X.closePath()},'#7A4B2A',8,-8);
    if(!back&&LOD>1){X.beginPath();X.moveTo(fx,-ry-14);X.quadraticCurveTo(fx+4,-60,fx+2,-40);st(Wi*.8)}
    for(const s of[-1,1]){const x=s*(rx-6)+eoff;if(!back&&s*fx>14)continue;rr(x-15,-26,30,52,13);fl('#7A4B2A');st();rr(x-11,-14,22,30,9);fl('#F2E4CC');st(Wi)}
    X.beginPath();X.moveTo(-rx-2,-10);X.quadraticCurveTo(fx,-50,rx+2,-10);X.lineCap='round';st(10+Wi*1.6,OL);st(10,'#F2E4CC');
  }
  if(g==='headset'&&!back){headgear('headphones',cfg,fx,back,eoff);const s=fx>2?-1:1,x=s*(cfg.head.rx+2)+eoff;
    X.beginPath();X.moveTo(x,12);X.quadraticCurveTo(x+s*4,cfg.mask.muzY+34,fx+s*26,cfg.mask.muzY+22);X.lineCap='round';st(5+Wi*1.4);st(5,'#3E4351');E(fx+s*24,cfg.mask.muzY+22,8,7);fl('#3E4351');st(Wi)}
  if(g==='headset'&&back)headgear('headphones',cfg,fx,back,eoff);
  if(g==='bandana'){const pth=()=>{X.beginPath();X.moveTo(-rx+2,-16);X.bezierCurveTo(-rx,-ry-30,rx,-ry-30,rx-2,-16);X.quadraticCurveTo(fx,back?-30:-44,-rx+2,-16);X.closePath()};
    part(pth,'#2D3550',8,-8);
    if(LOD>1){X.save();pth();X.clip();for(let i=-4;i<=4;i++)for(let j=0;j<4;j++){E(fx+i*20+(j%2)*10,-46-j*16,3,3);fl('#F5F0E6')}X.restore()}
    const d=back?1:(fx>2?-1:1),k=d*(rx-8),w=Math.sin(T*8);
    for(const j of[0,1]){X.beginPath();X.moveTo(k,-28);X.quadraticCurveTo(k+d*22,-30+j*16+w*4,k+d*36,-20+j*20+w*(7+j*3));X.lineTo(k+d*30,-12+j*20+w*6);X.quadraticCurveTo(k+d*16,-22+j*10,k,-20);X.closePath();fl('#2D3550');st(Wi)}
    E(k,-26,9,9);fl('#2D3550');st(Wi)}
  if(g==='towel'){X.save();X.translate(fx*.4,-ry+4);X.rotate(-.08);
    part(()=>rr(-44,-24,88,30,14),'#FBFAF4',5,-5);X.beginPath();X.moveTo(-28,-23);X.lineTo(-28,5);X.moveTo(24,-23);X.lineTo(24,5);st(6,'#79B4DE');rr(-44,-24,88,30,14);st(W*.9);X.restore()}
  if(g==='captain'){
    part(()=>{X.beginPath();X.moveTo(-rx*.78,-52);X.lineTo(-rx*.98,-ry-16);X.quadraticCurveTo(0,-ry-42,rx*.98,-ry-16);X.lineTo(rx*.78,-52);X.closePath()},'#FBFAF4',7,-7);
    rr(-rx*.8,-68,rx*1.6,17,4);fl('#2D3550');st(Wi);
    if(!back){E(fx,-52,52,12);fl('#262B3E');st(W*.9);E(fx,-90,10,10);fl('#F2BE3A');st(Wi);X.beginPath();X.moveTo(fx,-95);X.lineTo(fx,-84);X.moveTo(fx-5,-88);X.quadraticCurveTo(fx,-82,fx+5,-88);st(2.2)}}
  if(g==='crown'){
    X.save();X.translate(fx*.5,-ry+6);X.rotate(-.12);
    X.beginPath();X.moveTo(-30,4);X.lineTo(-34,-30);X.lineTo(-16,-14);X.lineTo(0,-38);X.lineTo(16,-14);X.lineTo(34,-30);X.lineTo(30,4);X.closePath();
    part(()=>{X.beginPath();X.moveTo(-30,4);X.lineTo(-34,-30);X.lineTo(-16,-14);X.lineTo(0,-38);X.lineTo(16,-14);X.lineTo(34,-30);X.lineTo(30,4);X.closePath()},'#F6C33B',6,-5);
    E(0,-6,6,6);fl(cfg.team);st(Wi);X.restore();
  }
}
function eyegear(g,cfg,fx,ex,ey,p){
  if(g==='monocle'){
    const x=fx+ex,y=ey;
    X.beginPath();X.moveTo(x+22,y+6);X.quadraticCurveTo(x+40,y+10,Math.min(cfg.head.rx-10,x+46),y-4);st(6+Wi*1.4);st(6,'#5E6675');
    E(x,y,25,25);fl('#5E6675');st();
    E(x,y,17,17);fl('#0D2A33');st(Wi);
    if(!GH){const g2=X.createRadialGradient(x,y,1,x,y,16);g2.addColorStop(0,'#E8FFFF');g2.addColorStop(.35,'#5FF2FF');g2.addColorStop(1,'#118EA6');
      const ap=Math.max(.15,p.eye.open*p.eye.r);X.beginPath();X.arc(x,y,16*ap,0,TAU);X.fillStyle=g2;X.fill()}
    else{E(x,y,10,10);fl('#ffffff')}
    if(LOD>1){X.beginPath();X.moveTo(x-12,y);X.lineTo(x+12,y);X.moveTo(x,y-12);X.lineTo(x,y+12);X.lineWidth=1.6;X.strokeStyle='rgba(13,42,51,.65)';X.stroke();
      E(x+p.eye.lx*5,y+p.eye.ly*5,4,4);fl('#0D2A33');
      for(let i=0;i<4;i++){const a=i*TAU/4+.78;E(x+Math.cos(a)*21,y+Math.sin(a)*21,2.3,2.3);fl('#C9D0D9')}}
    if(!GH){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.16+.08*Math.sin(T*4);E(x,y,30,30);X.fillStyle='#5FF2FF';X.fill();X.restore()}
  }
  if(g==='specs'){
    for(const s of[-1,1]){E(fx+s*cfg.mask.dx,ey,21,21);X.fillStyle=GH?'rgba(255,255,255,.1)':'rgba(220,240,255,.22)';X.fill();st(W*.9);E(fx+s*cfg.mask.dx,ey,21,21);st(2.6,'#E0B04A')}
    X.beginPath();X.moveTo(fx-cfg.mask.dx+20,ey-4);X.quadraticCurveTo(fx,ey-12,fx+cfg.mask.dx-20,ey-4);st(Wi*1.2);
  }
  if(g==='visor'){
    const v=()=>{X.beginPath();X.moveTo(fx-58,ey-16);X.quadraticCurveTo(fx,ey-30,fx+58,ey-16);X.quadraticCurveTo(fx+60,ey+14,fx+40,ey+16);X.quadraticCurveTo(fx,ey+8,fx-40,ey+16);X.quadraticCurveTo(fx-60,ey+14,fx-58,ey-16);X.closePath()};
    part(v,'#2FC4DE',6,-6);
    if(!GH){X.save();v();X.clip();X.fillStyle='rgba(255,255,255,.55)';X.beginPath();X.moveTo(fx+8,ey-30);X.lineTo(fx+22,ey-30);X.lineTo(fx+2,ey+20);X.lineTo(fx-12,ey+20);X.fill();X.beginPath();X.moveTo(fx+28,ey-30);X.lineTo(fx+34,ey-30);X.lineTo(fx+14,ey+20);X.lineTo(fx+8,ey+20);X.fill();X.restore()}
  }
}
function head(cfg,p,turn,back){
  const yw=YAW,H=cfg.head,rx=H.rx,ry=H.ry,fx=yw?0:turn*26,eoff=yw?0:-turn*14,f=cfg.hfur||cfg.fur,m=cfg.mask;
  if(!hideHair(cfg))hairBack(cfg,back?0:fx,back);
  const ears=nearPass=>{if(!cfg.ear||cfg.gear.head==='pilot')return;for(const s of[-1,1]){const z=yw?-s*yw.s:0;if(yw&&((z>.3)!==nearPass))continue;if(!yw&&nearPass)continue;
    const ex=yw?s*cfg.ear.x*yw.c:s*cfg.ear.x+eoff,ey=cfg.ear.y+p.ears*s,sc=yw&&nearPass?.85:1;
    E(ex,ey,cfg.ear.r*sc,cfg.ear.r);fl(f);st();if(!back||nearPass){E(ex+(yw?0:s*2),ey+1,cfg.ear.r*.58*sc,cfg.ear.r*.6);fl(cfg.earIn);st(Wi)}}};
  ears(false);
  part(()=>E(0,0,rx,ry),f,11,-9);
  ears(true);
  X.save();X.translate(0,PIT*13);
  if(yw&&back){X.save();E(0,0,rx+14,ry+30);X.clip();X.translate(-rx*.8*yw.s,0);X.scale(Math.max(.05,Math.abs(yw.c)),1)}
  if(back){
    if(cfg.cap){X.save();E(0,0,rx,ry);X.clip();E(0,-54,rx*.9,52);fl(cfg.cap);st(Wi);X.restore()}
    if(cfg.hair==='shaggy'){X.save();E(0,0,rx,ry);X.clip();for(let i=-3;i<=3;i++){X.beginPath();X.moveTo(i*20,-60);X.quadraticCurveTo(i*22+6,-10,i*24,40);st(Wi,dk(f,.3))}X.restore()}
    if(yw)X.restore();headgear(cfg.gear.head,cfg,yw?-yw.s*20:0,true,0);
    X.restore();if(p.halo)halo(rx,ry);return;
  }
  const face=()=>{
  if(cfg.cap){X.save();E(0,0,rx,ry);X.clip();X.beginPath();X.ellipse(fx*.6,-60,rx*.92,48,0,0,TAU);fl(cfg.cap);
    X.beginPath();X.moveTo(fx-70,-30);X.quadraticCurveTo(fx-30,-30,fx,-12);X.quadraticCurveTo(fx+30,-30,fx+70,-30);X.lineTo(fx+90,-120);X.lineTo(fx-90,-120);X.closePath();fl(cfg.cap);X.restore();
    X.beginPath();X.moveTo(fx-60,-34);X.quadraticCurveTo(fx-30,-30,fx,-12);X.quadraticCurveTo(fx+30,-30,fx+60,-34);st(Wi)}
  if(cfg.flanges)for(const s of[-1,1]){E(fx+s*58,16,30,40,s*.15);fl(cfg.flanges);st(Wi)}
  // face mask, drawn as one merged shape
  const ps=[()=>E(fx-m.dx,-6,m.eR,m.eR*.95),()=>E(fx+m.dx,-6,m.eR,m.eR*.95),()=>E(fx,m.muzY,m.mx,m.my)];
  X.lineWidth=Wi*2;X.strokeStyle=C(OL);for(const q of ps){q();X.stroke()}
  for(const q of ps){q();fl(m.c)}
  X.save();ps[2]();X.clip();X.fillStyle=C(dk(m.c,.12));X.fillRect(fx-80,m.muzY-60,160,120);E(fx+5,m.muzY-6,m.mx,m.my);fl(m.c);X.restore();
  if(cfg.hair==='shaggy'){X.beginPath();X.moveTo(fx-46,-62);for(let i=0;i<=8;i++)X.lineTo(fx-46+i*11.5,i%2?-40:-58);X.lineTo(fx+46,-72);X.quadraticCurveTo(fx,-90,fx-46,-72);X.closePath();fl(f);st(Wi)}
  // eyes
  const ey=-8,mono=cfg.gear.eyes==='monocle',vis=cfg.gear.eyes==='visor';
  if(!vis){eye(fx-m.dx,ey,-1,p,cfg);if(!mono)eye(fx+m.dx,ey,1,p,cfg)}
  const b=p.brow;brow(fx-m.dx,ey-28,-1,b.l,b.lift+(b.la||0),cfg);if(!mono||vis)brow(fx+m.dx,ey-28,1,b.r,b.lift+(b.ra||0),cfg);
  if(cfg.nose!=='proboscis')nose(fx,m.muzY-12,cfg);
  mouth(fx+(p.mouth.dx||0),m.muzY+6+(cfg.mouthDY||0),p.mouth,cfg);
  if(cfg.nose==='proboscis')nose(fx,m.muzY-12,cfg);
  if(cfg.stache){const w=Math.sin(T*3)*2;for(const s of[-1,1]){X.beginPath();X.moveTo(fx+s*3,m.muzY-6);X.bezierCurveTo(fx+s*30,m.muzY-10,fx+s*44,m.muzY+20+w,fx+s*42,m.muzY+52);
    X.bezierCurveTo(fx+s*38,m.muzY+64,fx+s*30,m.muzY+58,fx+s*34,m.muzY+50);X.bezierCurveTo(fx+s*30,m.muzY+20,fx+s*20,m.muzY+8,fx+s*3,m.muzY+6);X.closePath();fl(cfg.stache);st(Wi)}}
  if(cfg.beard){X.beginPath();X.moveTo(fx-24,m.muzY+m.my-8);X.lineTo(fx-14,m.muzY+m.my+18);X.lineTo(fx-4,m.muzY+m.my+6);X.lineTo(fx+4,m.muzY+m.my+22);X.lineTo(fx+12,m.muzY+m.my+6);X.lineTo(fx+22,m.muzY+m.my+16);X.lineTo(fx+26,m.muzY+m.my-8);X.closePath();fl(cfg.beard);st(Wi)}
  eyegear(cfg.gear.eyes,cfg,fx,m.dx,ey,p)};
  if(!yw)face();
  else{// the face wraps round the head: each half is mapped onto a cylinder, so features slide, narrow and tuck round the edge
    const th=Math.atan2(yw.s,yw.c),R=rx*1.07,Wd=rx*.95,Xf=t=>R*Math.sin(Math.max(-Math.PI/2,Math.min(Math.PI/2,t))),x0=Xf(th);
    for(const h of[-1,1]){const x1=Xf(h*Math.asin(Wd/R)+th),sc=(x1-x0)/(h*Wd);if(sc<=.015)continue;
      X.save();E(0,0,rx+16,ry+34);X.clip();X.translate(x0,0);X.scale(sc,1);X.beginPath();X.rect(h<0?-300:0,-400,300,800);X.clip();face();X.restore()}}
  headgear(cfg.gear.head,cfg,yw?yw.s*20:fx,false,yw?-yw.s*8:eoff);
  if(p.stars)for(let i=0;i<3;i++){const a=T*4+i*TAU/3;star(Math.cos(a)*74,-ry-14+Math.sin(a)*14,15,7,5,'#FFD43B',a,Wi)}
  if(p.soot&&!GH){X.save();X.globalAlpha=Math.min(1,p.soot)*.85;for(const[sx,sy,r1,r2]of[[-30,-4,26,20],[24,10,30,22],[-6,36,22,14],[34,-30,16,12]]){E(fx+sx,sy,r1,r2,.3);X.fillStyle=p.sootC||'#2C2522';X.fill()}X.restore()}
  X.restore();
  if(p.halo)halo(rx,ry);
  // rim light, top right
  if(!GH&&LOD>1){X.save();E(0,0,rx,ry);X.clip();X.beginPath();X.ellipse(0,0,rx-6,ry-6,0,-1.25,-.35);X.lineWidth=5;X.strokeStyle='rgba(255,255,255,.22)';X.stroke();X.restore()}
}
function halo(rx,ry){X.save();X.translate(0,-ry-34+Math.sin(T*3)*3);E(0,0,40,10);X.lineWidth=7+W*1.6;X.strokeStyle=C(OL);X.stroke();X.lineWidth=7;X.strokeStyle=GH?'#F6D36B':'#F6D36B';X.stroke();X.restore()}

/* ---------- side view (faces right; mirrored for left) ---------- */
function torsoSidePath(){X.save();X.scale(TW,1);X.beginPath();X.moveTo(-26,-144);X.quadraticCurveTo(-40,-106,-32,-73);X.quadraticCurveTo(0,-62,34,-73);X.quadraticCurveTo(44,-104,28,-144);X.quadraticCurveTo(0,-152,-26,-144);X.closePath();X.restore()}
function torsoSide(cfg,p){
  const team=cfg.team,o=cfg.gear.outfit;
  if(cfg.gear.back==='fuse'){part(()=>rr(-66,-150,48,78,16),'#5E6675',6,-5);E(-42,-110,11,11);fl('#C9D0D9');st(Wi);E(-42,-110,5,5);fl(team);
    X.beginPath();X.moveTo(-52,-150);X.quadraticCurveTo(-62,-176,-46,-182);X.lineCap='round';st(5+Wi*1.6);st(5,'#D8B37A');sparkle(-46,-184,12,T)}
  part(torsoSidePath,team,7,-6);
  X.save();torsoSidePath();X.clip();
  if(o==='overalls'){X.fillStyle=C('#F3E6CF');X.fillRect(-60,-170,140,52);X.beginPath();X.moveTo(-60,-118);X.lineTo(60,-118);st(Wi);X.beginPath();X.moveTo(-6,-152);X.lineTo(16,-118);st(9+Wi*2);st(9,dk(team,.15))}
  if(o==='racer'){X.beginPath();X.moveTo(0,-152);X.quadraticCurveTo(-4,-110,0,-64);st(12,'#FFFFFF')}
  rr(-70,-93,140,16,0);fl(o==='overalls'?dk(team,.3):'#4A2E22');st(Wi);
  X.restore();
  rr(28,-97,13,22,5);fl('#F2BE3A');st(Wi);
  if(cfg.belt==='pouch'){rr(-16,-92,18,20,5);fl('#B98A55');st(Wi)}
  if(cfg.gear.back==='fuse'){X.beginPath();X.moveTo(-18,-147);X.quadraticCurveTo(-6,-120,-14,-92);st(8+Wi*2);st(8,'#3E4351')}
  const n=cfg.neck;
  if(n==='scarf'){E(2,-143,28,9);fl(cfg.acc);st(Wi);X.beginPath();X.moveTo(12,-142);X.lineTo(36,-124);X.lineTo(12,-128);X.closePath();fl(cfg.acc);st(Wi)}
  if(n==='bowtie'){X.beginPath();X.moveTo(26,-136);X.lineTo(40,-146);X.lineTo(40,-126);X.closePath();fl(cfg.acc);st(Wi)}
  if(n==='flowscarf'){E(2,-143,28,9);fl(cfg.acc);st(Wi);const w=Math.sin(T*7),w2=Math.sin(T*7-1.2);
    X.beginPath();X.moveTo(-20,-144);X.bezierCurveTo(-50,-150+w*4,-70,-132+w2*8,-96,-142+w*10);X.lineTo(-90,-126+w2*9);X.bezierCurveTo(-68,-120+w2*6,-50,-132+w*3,-18,-132);X.closePath();fl(cfg.acc);st(Wi)}
}
function bootSide(x,y,rot,team,far){X.save();X.translate(x,y);X.rotate(rot);
  part(()=>{X.beginPath();X.moveTo(-15,-3);X.quadraticCurveTo(-17,-31,4,-31);X.quadraticCurveTo(16,-30,18,-18);X.quadraticCurveTo(31,-15,30,-3);X.closePath()},far?'#2C2F39':'#3B3F4C',5,-5);
  X.beginPath();X.moveTo(-12,-17);X.quadraticCurveTo(2,-21,16,-15);X.lineCap='round';st(6,far?dk(team,.3):team);
  rr(-18,-9,50,11,5);fl(far?'#D5CEC2':'#F4EEE2');st(W*.85);X.restore()}
function legSide(l,team,far,cr){const hy=-70+cr+(l.hip||0),ax=l.x,ay=l.y-22,[kx,ky]=ik(l.hx||0,hy,ax,ay,28,28,1);
  X.lineCap='round';X.lineJoin='round';X.beginPath();X.moveTo(l.hx||0,hy);X.lineTo(kx,ky);X.lineTo(ax,ay);st(23+W*2);st(23,far?dk(team,.38):dk(team,.12));
  bootSide(l.x,l.y,l.r||0,team,far)}
function armSide(a,cfg,far,k=1){const raise=Math.max(0,Math.min(1,(-a.y-10)/90)),ax=2,ay=-128-6*raise,L=30*k;let ex,ey,hx,hy;
  const tx=ax+a.x*k,ty=ay+a.y*k;
  [ex,ey,hx,hy]=solveArm(ax,ay,tx,ty,L,e=>-((e[0]-ax)*(ty-ay)-(e[1]-ay)*(tx-ax)),a.st||1,'S'+(far?'f':'n'));
  const ov=cfg.gear.outfit==='overalls',sl=ov?'#F3E6CF':dk(cfg.team,.16);
  const an=bendArm(ax,ay,ex,ey,hx,hy,a,k,far?dk(cfg.fur,.3):cfg.fur,far?dk(sl,.3):sl,ov?.42:.55);
  a._x=hx;a._y=hy;a._a=an;a._side=1;if(a.h==='hold')glovePalm(hx,hy,an);else glove(hx,hy,an,a.h,1)}
function eyeSide(x,y,p,cfg){
  const e=p.eye,t=e.type,lc=cfg.browC||OL;X.lineCap='round';X.lineJoin='round';
  if(t==='happy'){X.beginPath();X.arc(x,y+8,11,Math.PI*1.15,Math.PI*1.85);st(6,lc);return}
  if(t==='closed'){X.beginPath();X.arc(x,y-6,10,Math.PI*.2,Math.PI*.8);st(5,lc);return}
  if(t==='squeeze'){X.beginPath();X.moveTo(x-8,y-9);X.lineTo(x+6,y);X.lineTo(x-8,y+9);st(6,lc);return}
  if(t==='x'){X.beginPath();X.moveTo(x-8,y-8);X.lineTo(x+8,y+8);X.moveTo(x+8,y-8);X.lineTo(x-8,y+8);st(6,lc);return}
  E(x,y,12,19);fl('#FFFFFF');st(Wi);
  if(t==='spiral'){X.beginPath();for(let i=0;i<30;i++){const a=i*.5+T*9,r=i*.36;X.lineTo(x+Math.cos(a)*r*.7,y+Math.sin(a)*r)}st(3.2);return}
  const open=e.open*e.r;X.save();E(x,y,12,19);X.clip();
  const pr=e.small?5.5:8.5;E(x+3+e.lx*3,y+e.ly*7+2,pr,pr*1.25);fl('#2A1810');E(x+5+e.lx*3,y+e.ly*7-3,3,3);X.fillStyle='#fff';X.fill();
  if(open<.98){const ly=y-20+40*(1-open);X.fillStyle=C(cfg.mask.c);X.fillRect(x-16,y-24,32,ly-y+24);X.beginPath();X.moveTo(x-16,ly);X.lineTo(x+16,ly);st(Wi*1.3)}
  X.restore();
}
function mouthSide(fx,y,m,cfg){
  const lc=cfg.browC&&m.type!=='grin'?'#1d1013':OL,a=fx-8,b=fx-32,yy=y+10;X.lineCap='round';X.lineJoin='round';
  switch(m.type){
  case'grin':case'cheer':{const h=m.type==='cheer'?22:15;const pth=()=>{X.beginPath();X.moveTo(b,yy-4);X.quadraticCurveTo((a+b)/2,yy-2,a,yy-7);X.quadraticCurveTo(a-2,yy+h,(a+b)/2,yy+h);X.quadraticCurveTo(b+2,yy+h*.6,b,yy-4);X.closePath()};
    pth();fl('#6A1F24');X.save();pth();X.clip();X.fillStyle=C('#FFFDF4');X.fillRect(b-4,yy-12,a-b+8,m.type==='cheer'?9:11);E((a+b)/2+2,yy+h+2,12,8);fl('#EE7A86');X.restore();pth();st(Wi*1.2);break}
  case'o':E(a-4,yy+4,6,8);fl('#6A1F24');st(Wi*1.1);break;
  case'grit':rr(b+4,yy-4,a-b-4,12,5);fl('#FFFDF4');st(Wi);break;
  case'wavy':X.save();X.translate(a-2,yy+4);X.rotate(.3);rr(-5,-2,10,14,5);fl('#EE7A86');st(Wi);X.restore();X.beginPath();X.moveTo(b,yy);for(let i=1;i<=4;i++)X.lineTo(b+i*(a-b)/4,yy+(i%2?-3:3));st(Wi*1.2,lc);break;
  case'flat':X.beginPath();X.moveTo(b+4,yy+2);X.lineTo(a,yy+2);st(Wi*1.3,lc);break;
  default:X.beginPath();X.moveTo(b,yy-2);X.quadraticCurveTo((a+b)/2,yy+8,a,yy-3);st(Wi*1.35,lc);
  }
}
function noseSide(fx,y,cfg,mux,mx,my,rx){
  if(cfg.nose==='mandrill'){E(mux-8,y+4,mx*.6,my*.55);fl('#4F8EDB');st(Wi);
    X.beginPath();X.moveTo(rx*.42,-20);X.quadraticCurveTo(fx-12,y-my*.8,fx-4,y-8);X.lineCap='round';st(12+Wi*2);st(12,'#E8413B');E(fx-5,y-5,9,7);fl('#E8413B');st(Wi);return}
  if(cfg.nose==='proboscis'){const pth=()=>{X.beginPath();X.moveTo(fx-18,y-20);X.quadraticCurveTo(fx+30,y-24,fx+26,y+14);X.quadraticCurveTo(fx+20,y+36,fx-2,y+28);X.quadraticCurveTo(fx-12,y+4,fx-18,y-20);X.closePath()};
    part(pth,'#EAA47E',5,-5,Wi*1.3);E(fx+8,y+24,3,2.4);fl(OL);return}
  if(cfg.nose==='snub'){E(fx-6,y-10,7,5);fl(dk(cfg.mask.c,.12));st(Wi*.8);E(fx-6,y-12,2.4,2.4);fl(OL);return}
  E(fx-8,y-10,3.2,2.4,-.3);fl(OL);
}
function eyegearSide(g,x,y,p,rx){
  if(g==='monocle'){X.beginPath();X.moveTo(x-10,y+6);X.quadraticCurveTo(x-30,y+12,-rx*.3+12,y+6);X.lineCap='round';st(6+Wi*1.4);st(6,'#5E6675');
    E(x+2,y,15,24);fl('#5E6675');st();E(x+3,y,9,16);fl(GH?'#ffffff':'#5FF2FF');st(Wi);E(x+5+p.eye.lx*2,y+p.eye.ly*4,3,4);fl('#0D2A33');
    if(!GH){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.16+.08*Math.sin(T*4);E(x+3,y,20,30);X.fillStyle='#5FF2FF';X.fill();X.restore()}}
  if(g==='specs'){E(x+2,y,13,21);X.fillStyle=GH?'rgba(255,255,255,.1)':'rgba(220,240,255,.22)';X.fill();st(W*.9);E(x+2,y,13,21);st(2.6,'#E0B04A');X.beginPath();X.moveTo(x-11,y-6);X.lineTo(-rx*.3+8,y-2);st(Wi*1.2)}
  if(g==='visor'){part(()=>{X.beginPath();X.moveTo(x-34,y-20);X.quadraticCurveTo(x+8,y-28,x+24,y-12);X.quadraticCurveTo(x+28,y+10,x+14,y+16);X.quadraticCurveTo(x-12,y+12,x-34,y+12);X.closePath()},'#2FC4DE',5,-5)}
}
function headgearSide(g,cfg,rx,ry,mux,mx,muy){
  const er=-rx*.3,w=Math.sin(T*8);
  const tails=(k,c)=>{for(const j of[0,1]){X.beginPath();X.moveTo(k,-28);X.quadraticCurveTo(k-22,-30+j*16+w*4,k-38,-20+j*20+w*(7+j*3));X.lineTo(k-32,-12+j*20+w*6);X.quadraticCurveTo(k-16,-22+j*10,k,-20);X.closePath();fl(c);st(Wi)}};
  if(g==='goggles'){X.beginPath();X.moveTo(-rx+2,-12);X.quadraticCurveTo(-4,-72,rx-4,-38);X.lineCap='butt';st(15+W*1.2);st(15,'#5B3A27');X.lineCap='round';
    const x=rx*.44,y=-54;E(x,y,16,22);fl('#9AA4B1');st();E(x+4,y,8,14);fl('#F7A92B');st(Wi)}
  if(g==='headband'){X.beginPath();X.moveTo(-rx+2,-18);X.quadraticCurveTo(-4,-74,rx-4,-42);X.lineCap='butt';st(14+W*1.2);st(14,'#F5F0E6');X.lineCap='round';tails(-rx+8,'#F5F0E6')}
  if(g==='hardhat'){part(()=>{X.beginPath();X.moveTo(-rx*.92,-40);X.bezierCurveTo(-rx*.9,-ry-44,rx*.9,-ry-44,rx*.92,-40);X.closePath()},'#F6C33B',8,-8);
    rr(-rx-8,-48,rx*2+34,12,6);fl('#F6C33B');st(W*.9);rr(rx*.52,-84,20,18,6);fl('#7E8794');st(Wi);E(rx*.52+14,-75,6,7);fl(GH?'#eee':'#FFF6B8');st(Wi*.8)}
  if(g==='headphones'||g==='headset'){X.beginPath();X.moveTo(er,-22);X.quadraticCurveTo(er+12,-ry-38,rx*.4,-ry+4);X.lineCap='round';st(12+W*2);st(12,'#3E4351');
    rr(er-15,-24,30,46,13);fl('#3E4351');st();rr(er-8,-16,16,30,7);fl(cfg.team);st(Wi);
    if(g==='headset'){X.beginPath();X.moveTo(er+10,14);X.quadraticCurveTo(er+30,muy+34,mux+mx-30,muy+24);st(5+Wi*1.4);st(5,'#3E4351');E(mux+mx-28,muy+24,8,7);fl('#3E4351');st(Wi)}}
  if(g==='pilot'){part(()=>{X.beginPath();X.moveTo(-rx-3,-4);X.bezierCurveTo(-rx-4,-ry-34,rx+4,-ry-34,rx*.8,-36);X.quadraticCurveTo(0,-40,-rx-3,-4);X.closePath()},'#7A4B2A',8,-8);
    rr(er-16,-26,32,54,13);fl('#7A4B2A');st();rr(er-11,-14,22,32,9);fl('#F2E4CC');st(Wi);
    X.beginPath();X.moveTo(-rx-2,-8);X.quadraticCurveTo(0,-44,rx*.8,-36);X.lineCap='round';st(10+Wi*1.6,OL);st(10,'#F2E4CC')}
  if(g==='captain'){part(()=>{X.beginPath();X.moveTo(-rx*.84,-50);X.lineTo(-rx*1.02,-ry-14);X.quadraticCurveTo(-8,-ry-42,rx*.9,-ry-16);X.lineTo(rx*.7,-52);X.closePath()},'#FBFAF4',7,-7);
    rr(-rx*.86,-68,rx*1.58,17,4);fl('#2D3550');st(Wi);
    X.beginPath();X.moveTo(rx*.3,-60);X.quadraticCurveTo(rx+30,-62,rx+32,-48);X.quadraticCurveTo(rx,-42,rx*.3,-50);X.closePath();fl('#262B3E');st(W*.9);
    E(rx*.42,-90,9,9);fl('#F2BE3A');st(Wi)}
  if(g==='bandana'){part(()=>{X.beginPath();X.moveTo(-rx+2,-12);X.bezierCurveTo(-rx,-ry-30,rx,-ry-30,rx-4,-24);X.quadraticCurveTo(0,-44,-rx+2,-12);X.closePath()},'#2D3550',8,-8);tails(-rx+8,'#2D3550');E(-rx+8,-26,9,9);fl('#2D3550');st(Wi)}
  if(g==='towel'||g==='crown')headgear(g,cfg,-14,false,0);
}
function headSide(cfg,p){
  const H=cfg.head,rx=H.rx*.94,ry=H.ry,m=cfg.mask,f=cfg.hfur||cfg.fur,g=cfg.gear;
  if(!hideHair(cfg)){X.save();X.translate(-8,0);X.scale(-1,1);hairBack(cfg,0,false);X.restore()}
  part(()=>E(0,0,rx,ry),f,10,-8);
  if(cfg.cap){X.save();E(0,0,rx,ry);X.clip();E(-18,-52,rx*.95,50);fl(cfg.cap);X.restore()}
  const ex=rx*.48,mx=m.mx*.8,mux=rx*.6,my=m.my,muy=m.muzY,front=mux+mx;
  if(cfg.flanges){E(-8,14,24,38,.1);fl(cfg.flanges);st(Wi)}
  const ps=[()=>E(ex,-6,m.eR*.88,m.eR*.95),()=>E(mux,muy,mx,my)];
  X.lineWidth=Wi*2;X.strokeStyle=C(OL);for(const q of ps){q();X.stroke()}for(const q of ps){q();fl(m.c)}
  X.save();ps[1]();X.clip();X.fillStyle=C(dk(m.c,.12));X.fillRect(mux-90,muy-60,180,120);E(mux+5,muy-6,mx,my);fl(m.c);X.restore();
  if(cfg.ear&&g.head!=='pilot'){const er=cfg.ear.r,ax=-rx*.3,ay=-2+p.ears;E(ax,ay,er*.85,er);fl(f);st();E(ax+2,ay+1,er*.5,er*.6);fl(cfg.earIn);st(Wi)}
  if(g.eyes!=='visor')eyeSide(ex+6,-8,p,cfg);
  const b=p.brow,bl=b.lift+(b.la||0),ba=(b.l+b.r)/2;
  X.beginPath();X.moveTo(ex-10,-36-bl-ba*4);X.quadraticCurveTo(ex+4,-44-bl,ex+18,-38-bl+ba*12);X.lineCap='round';st(8.5,cfg.browC||OL);
  mouthSide(front,muy+(cfg.mouthDY||0),p.mouth,cfg);
  noseSide(front,muy,cfg,mux,mx,my,rx);
  if(cfg.stache){const w=Math.sin(T*3)*2,fx=front;X.beginPath();X.moveTo(fx-6,muy-4);X.bezierCurveTo(fx-8,muy+20+w,fx-28,muy+40,fx-40,muy+58);X.bezierCurveTo(fx-46,muy+68,fx-56,muy+58,fx-48,muy+50);X.bezierCurveTo(fx-40,muy+30,fx-30,muy+14,fx-26,muy+2);X.closePath();fl(cfg.stache);st(Wi)}
  if(cfg.beard){const by=muy+my-8,bx=mux-10;X.beginPath();X.moveTo(bx-26,by);X.lineTo(bx-18,by+22);X.lineTo(bx-8,by+8);X.lineTo(bx+2,by+24);X.lineTo(bx+12,by+6);X.lineTo(bx+22,by-2);X.closePath();fl(cfg.beard);st(Wi)}
  eyegearSide(g.eyes,ex+6,-8,p,rx);
  headgearSide(g.head,cfg,rx,ry,mux,mx,muy);
  if(p.stars)for(let i=0;i<3;i++){const a=T*4+i*TAU/3;star(Math.cos(a)*70,-ry-14+Math.sin(a)*14,15,7,5,'#FFD43B',a,Wi)}
  if(p.halo)halo(rx,ry);
}
function drawSide(p,cfg,r){
  HC=cfg.hand||'#E7B88D';FC=cfg.fur;TW=cfg.tw||1;const cr=p.crouch||0;X.lineCap='round';X.lineJoin='round';
  X.save();X.translate(p.x,p.y);rotBody(p);X.scale(p.sx*r.face,p.sy*(1-.2*PIT));
  if(!p.ghost){X.save();X.translate(0,cr);tail(cfg,p,-1);X.restore()}
  X.save();X.translate(0,cr-70);X.rotate(p.lean);X.translate(0,70);armSide(p.aL,cfg,true,cfg.armK||1);X.restore();
  if(p.ghost)wisp(p);else{legSide(p.lL,cfg.team,true,cr);legSide(p.lR,cfg.team,false,cr)}
  X.save();X.translate(0,cr-70);X.rotate(p.lean);X.translate(0,70);
  torsoSide(cfg,p);
  armSide(p.aR,cfg,false,cfg.armK||1);
  X.save();X.translate(0,-142);X.rotate(p.tilt);X.translate(8+p.hx,-66+p.hy);pitchHead();hsc(cfg);headSide(cfg,p);X.restore();propsPass(p);
  X.restore();X.restore();
}

/* ---------- full figure ---------- */
// props are drawn last, in front of the head, and the gripping hand is drawn again over the handle
function propsPass(p){for(const a of[p.aL,p.aR])if(a.prop&&PROPX[a.prop.k]&&a._x!=null){PROPX[a.prop.k](a.prop,p,CFG);for(const b of[p.aL,p.aR])if(b._x!=null)glove(b._x,b._y,b._a,b.h,b._side||1);return}
  for(const a of[p.aL,p.aR])if(a.prop&&!a.prop.bk&&a._x!=null){if(drawProp(a.prop,a._x,a._y,p,a)==='done')continue;if(a.h==='hold')glovePalm(a._x,a._y,a._a);else glove(a._x,a._y,a._a,a.h,a._side||1)}}
function rotBody(p){if(!p.rot)return;const q=p.rp||[0,-150];X.translate(q[0],q[1]);X.rotate(p.rot);X.translate(-q[0],-q[1])}
// bird's-eye pitch: the body is foreshortened, the head keeps its shape and sits a little lower over the shoulders
function hsc(cfg){if(cfg.hs){X.translate(0,cfg.head.ry*(1-cfg.hs)*.85);X.scale(cfg.hs,cfg.hs)}}
function pitchHead(){if(PIT){X.translate(0,PIT*18);X.scale(1,1/(1-.2*PIT))}}
function drawYaw(p,cfg,r){YAWD=true;try{drawYaw0(p,cfg,r)}finally{YAWD=false}}
function drawYaw0(p,cfg,r){
  HC=cfg.hand||'#E7B88D';FC=cfg.fur;TW=cfg.tw||1;
  const th=p.yaw,c=Math.cos(th),s=Math.sin(th),back=c<0,cr=p.crouch||0,sg=back?-1:1,dir=s>.05?-1:1;
  X.lineCap='round';X.lineJoin='round';
  X.save();X.translate(p.x,p.y);rotBody(p);X.scale(p.sx,p.sy*(1-.2*PIT));
  if(!back&&!p.ghost){X.save();X.translate(0,cr);tail(cfg,p,dir);X.restore()}
  LX=c;const lg=[[-1,p.lL],[1,p.lR]].sort((A,B)=>A[0]*s-B[0]*s).reverse();
  if(p.ghost)wisp(p);else for(const[sd,l]of lg)leg(sd,l,cfg.team,cr);
  LX=1;
  X.save();X.translate(0,cr-70);X.rotate(p.lean);X.translate(0,70);
  arms3(p,cfg,c,s,()=>{X.save();X.scale(1-.14*Math.abs(s),1);torso(cfg,p,back?0:s*1.6,back);if(back&&cfg.gear.back==='fuse')fusePack(true,0,{team:cfg.team});X.restore()},
    ()=>{YAW={c,s};X.save();X.translate(0,-142);X.rotate(p.tilt);X.translate(p.hx,-66+p.hy);pitchHead();hsc(cfg);head(cfg,p,0,c<-.42);X.restore();YAW=null});
  propsPass(p);
  X.restore();
  if(back&&!p.ghost){X.save();X.translate(0,cr);tail(cfg,p,dir);X.restore()}
  X.restore();
}
function drawRig(p,cfg,r){BASE=X.getTransform();
  if(p.yaw!=null){const c=Math.cos(p.yaw),sn=Math.sin(p.yaw);
    if(p.prof&&Math.abs(c)<.26)return drawSide(Object.assign({},p,{yaw:null}),cfg,RP(r,'side',sn>0?1:-1));
    // edge-on: borrow the true profile drawing so the muzzle and nose read, with limbs foreshortened
    return drawYaw(p,cfg,r)}
  if(r.view==='side')return drawSide(p,cfg,r);
  HC=cfg.hand||'#E7B88D';FC=cfg.fur;TW=cfg.tw||1;
  const back=r.view==='back',turn=back?0:r.turn,dir=back?1:(turn>.05?-1:1),cr=p.crouch||0;
  X.lineCap='round';X.lineJoin='round';
  X.save();X.translate(p.x,p.y);rotBody(p);X.scale(p.sx,p.sy*(1-.2*PIT));
  if(!back&&!p.ghost){X.save();X.translate(0,cr);tail(cfg,p,dir);X.restore()}
  if(p.ghost)wisp(p);else{leg(-1,p.lL,cfg.team,cr);leg(1,p.lR,cfg.team,cr)}
  X.save();X.translate(0,cr-70);X.rotate(p.lean);X.translate(0,70);
  arms3(p,cfg,back?-1:1,0,()=>{torso(cfg,p,turn,back);if(back&&cfg.gear.back==='fuse')fusePack(true,0,{team:cfg.team})},
    ()=>{X.save();X.translate(0,-142);X.rotate(p.tilt);X.translate(p.hx,-66+p.hy);pitchHead();hsc(cfg);head(cfg,p,turn,back);X.restore()});
  propsPass(p);
  X.restore();
  if(back&&!p.ghost){X.save();X.translate(0,cr);tail(cfg,p,dir);X.restore()}
  X.restore();
}

/* ---------- animation ---------- */
const bp=()=>({x:0,y:0,sx:1,sy:1,lean:0,hx:0,hy:0,tilt:0,crouch:0,
  aL:{x:-14,y:58,b:12,h:'fist'},aR:{x:14,y:58,b:12,h:'fist'},lL:{x:-30,y:0,b:3,r:-.04},lR:{x:30,y:0,b:3,r:.04},
  eye:{open:1,l:1,r:1,type:'n',lx:0,ly:0,small:0},brow:{l:.1,r:-.05,lift:1},mouth:{type:'smirk'},
  tail:0,tailAmp:1,bomb:null,armsFront:false,ghost:false,alpha:1,halo:false,stars:false,flash:0,ears:0});
const ease=u=>u<0?0:u>1?1:u*u*(3-2*u);
const lerp=(a,b,u)=>a+(b-a)*u;
const steps=(p,w,amp=12)=>{p.lL.y=-Math.max(0,Math.sin(w))*amp;p.lR.y=-Math.max(0,-Math.sin(w))*amp;p.y=-Math.abs(Math.sin(w))*3};
// helpers for hand-made idle moves: blend a hand from its rest spot to a target, bumps and windows in time
const A=(p,k,e,x,y,h='open',st=1)=>{const x0=k==='aL'?-14:14;p[k]={x:lerp(x0,x,e),y:lerp(58,y,e),h:e>.35?h:'fist',st:lerp(1,st,e)}};
// keyed curve: keys are [u, v1, v2, ...]; values glide through every key with matched speed (Catmull-Rom),
// so a move is one continuous gesture rather than separate jumps the smoothing has to hide
function KF(u,K){const n=K.length;if(u<=K[0][0])return K[0].slice(1);if(u>=K[n-1][0])return K[n-1].slice(1);let i=0;while(u>K[i+1][0])i++;
  const P0=K[Math.max(0,i-1)],P1=K[i],P2=K[i+1],P3=K[Math.min(n-1,i+2)],d=P2[0]-P1[0],t=(u-P1[0])/d,t2=t*t,t3=t2*t,o=[];
  for(let j=1;j<P1.length;j++){const m1=i>0?(P2[j]-P0[j])/(P2[0]-P0[0])*d:0,m2=i+2<n?(P3[j]-P1[j])/(P3[0]-P1[0])*d:0;
    o.push((2*t3-3*t2+1)*P1[j]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*P2[j]+(t3-t2)*m2)}return o}
const bump=(u,a,b)=>u<a||u>b?0:Math.sin((u-a)/(b-a)*Math.PI);
const eob=u=>{const c=1.70158,v=u-1;return 1+(c+1)*v*v*v+c*v*v};
/* ---------- props: drawn with the grip point at the origin, pointing up (-y) ---------- */
const PROP={
 wrench(){rr(-4.5,-26,9,50,4.5);fl('#AEB7C2');st(Wi);X.beginPath();X.arc(0,-36,9,-Math.PI/2+.8,-Math.PI/2-.8+TAU);X.lineCap='round';st(9+W*1.6);st(9,'#C9D0D9');E(0,-36,3,3);fl('#7D8794')},
 stick(){rr(-3.2,-46,6.4,60,3.2);fl('#D7A260');st(Wi);E(0,-47,5,6);fl('#F3DDB0');st(Wi)},
 watch(){rr(-3,-40,6,7,2);fl('#9AA3B0');st(Wi*.8);E(0,-18,16,16);fl('#C8CED6');st(Wi);E(0,-18,11.5,11.5);fl('#FFFFFF');st(Wi*.7);
   const a=T*7;X.beginPath();X.moveTo(0,-18);X.lineTo(Math.sin(a)*9,-18-Math.cos(a)*9);X.lineCap='round';st(2.6,'#F2373F');E(0,-18,2,2);fl(OL)},
 hammer(){rr(-4.5,-80,9,104,4.5);fl('#B57A45');st(Wi);rr(-28,-100,56,28,7);fl('#5E6675');st(W*.8);rr(-28,-100,10,28,4);fl('#8B94A3');st(Wi*.7);rr(18,-100,10,28,4);fl('#8B94A3');st(Wi*.7)},
 remote(q){X.beginPath();X.moveTo(5,-28);X.lineTo(9,-50);X.lineCap='round';st(3+Wi,OL);st(3,'#9AA3B0');E(9,-52,4.5,4.5);fl(Math.sin(T*14)>0||q.boom?'#FF5A4E':'#7A2A25');st(Wi*.7);
   rr(-10,-30,20,32,6);fl('#3E4351');st(Wi);E(0,-18,5,5);fl('#F2373F');st(Wi*.7);rr(-5,-7,10,4,2);fl('#FFC83D')},
 // a floating hologram screen: scrolling code, then a red no or a green yes
 holo(q){const m=q.m||'code',col=m==='no'?'#FF5A6A':m==='ok'?'#5DF08A':'#56E1FF',tint=m==='no'?'rgba(255,90,106,.2)':m==='ok'?'rgba(93,240,138,.2)':'rgba(70,210,255,.17)';
   X.transform(1,-.09,0,1,0,0);
   // the beam from the keys up to the screen
   X.beginPath();X.moveTo(-40,40);X.lineTo(40,40);X.lineTo(q.bx??70,q.by??120);X.closePath();X.fillStyle=GH?'rgba(255,255,255,.08)':'rgba(86,225,255,.10)';X.fill();
   rr(-58,-40,116,80,9);X.fillStyle=GH?'rgba(255,255,255,.2)':tint;X.fill();X.lineJoin='round';st(8,GH?'rgba(255,255,255,.2)':'rgba(86,225,255,.22)');st(2.6,col);
   X.save();rr(-56,-38,112,76,8);X.clip();X.globalAlpha=.25;for(let y=-38;y<40;y+=4){X.fillStyle=col;X.fillRect(-58,y,116,1)}X.globalAlpha=1;
   if(m==='code'){const sc=(q.t||0)*(q.sp||60),o=sc%9,b=Math.floor(sc/9);
     for(let i=-1;i<7;i++){const h=Math.sin((b+i)*12.9898)*43758.5453,r=h-Math.floor(h),r2=(h*7)%1,y=-30+i*9-o+9,ind=(r2*3|0)*8;
       rr(-48+ind,y-2,14+r*44,4,2);X.fillStyle=col;X.fill();if(r>.4){rr(-48+ind+20+r*44,y-2,10+r2*20,4,2);X.fillStyle=i%3?'#FFD54A':'#C58CFF';X.fill()}}
     rr(-48,28,96,6,3);X.fillStyle='rgba(0,0,0,.35)';X.fill();rr(-48,28,96*Math.max(.04,Math.min(1,q.pr||0)),6,3);X.fillStyle=col;X.fill()}
   else{X.lineCap='round';X.lineJoin='round';X.beginPath();
     if(m==='no'){X.moveTo(-15,-22);X.lineTo(15,8);X.moveTo(15,-22);X.lineTo(-15,8)}else{X.moveTo(-18,-8);X.lineTo(-5,5);X.lineTo(18,-20)}
     st(8,col);X.font='800 10px system-ui,sans-serif';X.textAlign='center';X.fillStyle=col;X.fillText(m==='no'?'ACCESS DENIED':'ACCESS GRANTED',0,30)}
   X.restore();rr(-58,-40,116,80,9);st(2.6,col)},
 // a see-through keyboard of light
 keys(q){X.beginPath();X.moveTo(-50,-12);X.lineTo(50,-12);X.lineTo(60,12);X.lineTo(-60,12);X.closePath();X.fillStyle=GH?'rgba(255,255,255,.2)':'rgba(70,210,255,.24)';X.fill();X.lineJoin='round';st(7,GH?'rgba(255,255,255,.2)':'rgba(86,225,255,.22)');st(2.4,'#56E1FF');
   for(let rI=0;rI<3;rI++)for(let c=0;c<9;c++){const y=-9+rI*7,sk=(y+12)/24*10,w=(100+2*sk)/9,x=-50-sk+c*w;rr(x+1.5,y+1,w-3,5,1.5);
     const hit=q.hit!=null&&((q.hit+rI*5+c*3)%11)<2;X.fillStyle=hit?'#E8FDFF':'rgba(86,225,255,.45)';X.fill()}
   if(q.flash){X.globalAlpha=q.flash;X.beginPath();X.moveTo(-50,-12);X.lineTo(50,-12);X.lineTo(60,12);X.lineTo(-60,12);X.closePath();X.fillStyle='#E8FDFF';X.fill();X.globalAlpha=1}},
 pad(){const sh=[()=>E(-20,6,11,10),()=>E(20,6,11,10),()=>rr(-28,-12,56,24,11)];for(const q of sh){q();st(W*1.6)}for(const q of sh){q();fl('#3B3F4C')}
   rr(-19,-5,4,12,1);fl('#C9D0D9');rr(-23,-1,12,4,1);fl('#C9D0D9');[['#F2373F',16,-5],['#25B85A',22,-1],['#2F7BF5',10,-1],['#F7B917',16,3]].forEach(([c,x,y])=>{E(x,y,2.8,2.8);fl(c)});E(0,-2,4,2.5);fl(Math.sin(T*9)>0?'#5FF2FF':'#2B6A8A')},
 flask(q){rr(-6,-46,12,24,4);fl('rgba(225,245,250,.9)');st(Wi);rr(-7,-52,14,8,3);fl('#B98A55');st(Wi*.8);
   E(0,-10,18,18);fl('rgba(225,245,250,.95)');st(Wi);X.save();E(0,-10,17,17);X.clip();const w=Math.sin(T*8)*3;X.beginPath();X.moveTo(-20,-10+w);X.quadraticCurveTo(0,-16-w,20,-10+w);X.lineTo(20,10);X.lineTo(-20,10);X.closePath();fl(q.c||'#7CDB6A');
   for(let i=0;i<3;i++){const y=(T*30+i*9)%22;E(-6+i*6,2-y,2.2,2.2);fl('rgba(255,255,255,.7)')}X.restore();E(0,-10,18,18);st(Wi);X.beginPath();X.arc(0,-10,12,-2.4,-1.6);X.lineCap='round';st(3,'rgba(255,255,255,.8)')},
 plane(){X.beginPath();X.moveTo(26,0);X.lineTo(-16,-13);X.lineTo(-7,1);X.closePath();fl('#FFFFFF');st(Wi);X.beginPath();X.moveTo(26,0);X.lineTo(-14,10);X.lineTo(-7,1);X.closePath();fl('#E4E0D6');st(Wi)},
 crack(){X.lineCap='round';X.lineJoin='round';X.beginPath();for(const[a,l]of[[-2.8,46],[-.3,52],[-1.6,30],[2.9,34],[.25,38]]){X.moveTo(0,0);let x=0,y=0;for(let i=1;i<=3;i++){x+=Math.cos(a+(i%2?.3:-.3))*l/3;y+=Math.sin(a+(i%2?.3:-.3))*l/3*.35;X.lineTo(x,y)}}st(4,'#3A2A1E');E(0,0,10,4);fl('#3A2A1E')},
 vial(){rr(-4.5,-26,9,30,4.5);fl('rgba(225,245,250,.9)');st(Wi);X.save();rr(-4.5,-26,9,30,4.5);X.clip();rr(-5,-12,10,20,0);fl('#B36BF2');X.restore();rr(-4.5,-26,9,30,4.5);st(Wi);rr(-6,-30,12,5,2);fl('#B98A55');st(Wi*.7)},
 saucer(){E(0,0,26,7);fl('#FFFFFF');st(Wi);E(0,-1,13,3.5);fl('#DCEAF2')},
 tea(){X.beginPath();X.arc(13,-13,7,-1.3,1.3);X.lineCap='round';st(4+Wi*1.6);st(4,'#FFFFFF');X.beginPath();X.moveTo(-14,-24);X.lineTo(14,-24);X.quadraticCurveTo(13,0,0,0);X.quadraticCurveTo(-13,0,-14,-24);X.closePath();fl('#FFFFFF');st(Wi);
   X.beginPath();X.moveTo(-13.5,-17);X.lineTo(13.5,-17);st(4,'#8FC9D8');E(0,-24,14,4);fl('#8A5A35');st(Wi*.7)},
 glass(){rr(-7,-26,14,26,3);fl('#D9A441');st(Wi);rr(-9,-50,18,25,3);fl('#C08A2E');st(Wi);rr(-11,-66,22,17,4);fl('#E3B04F');st(Wi);E(0,-66,10,3.5);fl('#9AD3F0');st(Wi*.7);rr(-9,-36,18,4,1);fl('#8C5E1E')},
 mega(){rr(-4,-4,8,18,3);fl('#3E4351');st(Wi);X.beginPath();X.moveTo(-7,0);X.lineTo(7,0);X.lineTo(26,-56);X.lineTo(-26,-56);X.closePath();fl('#F2A33A');st(Wi);
   X.beginPath();X.moveTo(-13,-24);X.lineTo(13,-24);X.lineTo(16,-34);X.lineTo(-16,-34);X.closePath();fl('#FFFFFF');E(0,-56,26,7);fl('#C9711E');st(Wi)},
 jb(){bomb(0,0,15,T,true,0)},
 banana(q){const pl=q.pl||0,ln=q.len??1;X.lineCap='round';
   if(ln>0){const top=-12-34*ln;rr(-6,top,12,-top-6,6);fl('#FFF3C4');st(Wi);if(ln<.98){X.beginPath();X.arc(-2,top+3,3.4,0,Math.PI);X.arc(4,top+3,2.6,0,Math.PI);st(Wi*.7)}}
   const cov=1-pl;if(cov>0&&ln>0){X.beginPath();X.moveTo(0,-8);X.quadraticCurveTo(-5,-28*cov,2,-12-36*cov);st(14+W*1.6);st(14,'#FFD84A');E(2,-14-36*cov,2.5,3);fl('#5A3B1C')}
   rr(-8,-14,16,18,6);fl('#FFD84A');st(Wi);E(0,6,3,4);fl('#5A3B1C');
   if(pl>0)for(const[dx,s]of[[-7,-1],[7,1],[0,0]]){const L=26*pl;X.beginPath();X.moveTo(dx*.6,-12);X.quadraticCurveTo(dx+s*10,-12-L*.2,dx+s*14,-12+L*.9);st(9+W*1.6);st(9,s?'#FFD84A':'#F2C437')}},
 peel(){X.lineCap='round';rr(-7,-10,14,14,6);fl('#FFD84A');st(Wi);for(const s of[-1,1,0]){X.beginPath();X.moveTo(s*3,-8);X.quadraticCurveTo(s*14,-18,s*18+2,-2);st(9+W*1.6);st(9,s?'#FFD84A':'#F2C437')}},
 ball(q){X.save();X.rotate(q.r||0);E(0,0,14,14);fl('#FFFFFF');st(Wi);X.save();E(0,0,14,14);X.clip();X.beginPath();X.arc(-16,0,12,-1.2,1.2);st(5,'#F2373F');X.beginPath();X.arc(16,0,12,Math.PI-1.2,Math.PI+1.2);st(5,'#2F7BF5');X.restore();E(0,0,14,14);st(Wi);X.restore()},
 barbell(q){const b=(q&&q.bend)||0;X.lineCap='round';X.beginPath();X.moveTo(-92,b*14);X.quadraticCurveTo(0,-b*10,92,b*14);st(7+W*1.4);st(7,'#9AA3B0');for(const s of[-1,1]){X.save();X.translate(0,b*12);X.rotate(s*b*.18);rr(s*70-7,-24,14,48,4);fl('#3E4351');st(Wi);rr(s*82-5,-17,10,34,3);fl('#5E6675');st(Wi);rr(s*60-3,-8,6,16,2);fl('#C8CED6');st(Wi*.7);X.restore()}},
 bubble(q){const r=q.r||10;X.globalAlpha=.94;E(0,0,r,r);fl('#FF8FC8');X.globalAlpha=1;st(Wi);X.beginPath();X.arc(0,0,r*.72,-2.5,-1.7);X.lineCap='round';st(Math.max(2,r*.09),'rgba(255,255,255,.85)')},
 snow(q){const k=Math.max(1,(q.s||1)/1.5);E(0,0,14,14);fl('#FFFFFF');st(Wi/k);X.beginPath();X.arc(0,0,10,.4,1.6);X.lineCap='round';st(3.5/k,'#CFE6F5');if(k>1.5){E(-4,-5,3,2);fl('#E6F2FA')}},
 splat(q){X.globalAlpha=q.al??1;X.fillStyle='#FFFFFF';X.beginPath();for(let i=0;i<12;i++){const a=i/12*TAU,rr2=i%2?62:74;X.moveTo(Math.cos(a)*rr2+20,Math.sin(a)*rr2);X.arc(Math.cos(a)*rr2,Math.sin(a)*rr2,20+6*(i%3),0,TAU)}X.fill();E(0,0,70,70);fl('#FFFFFF');
   for(const[x,l]of[[-40,40],[-8,64],[30,34],[52,22]]){rr(x-7,30,14,30+l,7);fl('#FFFFFF')}E(-20,-20,18,12,-.5);fl('#E6F2FA');X.globalAlpha=1},
 mic(){rr(-4.5,-16,9,30,4);fl('#3E4351');st(Wi);rr(-6,-20,12,7,2);fl('#9AA3B0');st(Wi*.8);E(0,-30,11,12);fl('#C8CED6');st(Wi);X.save();E(0,-30,11,12);X.clip();for(let i=-2;i<=2;i++){X.beginPath();X.moveTo(i*5,-44);X.lineTo(i*5,-16);st(1.6,'#8B94A3');X.beginPath();X.moveTo(-12,-30+i*5);X.lineTo(12,-30+i*5);st(1.6,'#8B94A3')}X.restore();E(0,-30,11,12);st(Wi)},
 boot(){X.beginPath();X.moveTo(-8,-4);X.lineTo(-8,26);X.quadraticCurveTo(-8,34,2,34);X.lineTo(26,34);X.quadraticCurveTo(32,34,32,28);X.quadraticCurveTo(30,20,14,18);X.lineTo(10,-4);X.closePath();fl('#7A5534');st(Wi);rr(-10,30,44,8,3);fl('#3B2A1C');st(Wi*.8);
   X.beginPath();X.moveTo(-6,4);X.lineTo(8,4);X.moveTo(-6,11);X.lineTo(9,11);st(2.4,'#D9C29A');rr(-10,-8,22,6,3);fl('#5E4128');st(Wi*.8);E(18,26,3,2);fl('#2C211A')},
 rod(q){const b=q.bend||0,tx=b*46,ty=-150+Math.abs(b)*22;X.lineCap='round';
   X.beginPath();X.moveTo(0,-30);X.quadraticCurveTo(b*4,-100,tx,ty);st(4+W*1.4);st(4,'#6B4A2E');rr(-5,-36,10,46,5);fl('#D8B27C');st(Wi);
   E(-10,-22,9,9);fl('#9AA3B0');st(Wi);const sp=q.spin||0;X.beginPath();X.moveTo(-10,-22);X.lineTo(-10+Math.cos(sp)*11,-22+Math.sin(sp)*11);st(3,OL);E(-10+Math.cos(sp)*11,-22+Math.sin(sp)*11,3,3);fl('#F2373F');
   if(!q.end&&!q.dangle)return;
   const m=X.getTransform().transformPoint(new DOMPoint(tx,ty));X.save();X.setTransform(BASE);const t=BASE.inverse().transformPoint(m);
   let ex,ey;if(q.dangle){ex=t.x+Math.sin(q.dangle)*70;ey=t.y+Math.cos(q.dangle)*70}else{ex=q.end[0];ey=q.end[1]}
   X.beginPath();X.moveTo(t.x,t.y);X.quadraticCurveTo((t.x+ex)/2,Math.max(t.y,ey)+(q.slack??30),ex,ey);st(1.8,'rgba(42,24,16,.85)');
   if(q.catch==='boot'){X.translate(ex,ey);X.rotate((q.dangle||0)*-.8);X.scale(1.3,1.3);PROP.boot()}
   else if(q.end){E(ex,ey,7,7);fl('#F2373F');st(Wi*.8);X.save();E(ex,ey,7,7);X.clip();rr(ex-8,ey,16,8,0);fl('#FFFFFF');X.restore();E(ex,ey,7,7);st(Wi*.8)}
   X.restore()}
};
const PSC={holo:1,keys:1,crack:1.6,hammer:1.05,stick:1.35,pad:1.35,mega:1.3,glass:1.35,jb:1,banana:1.4,peel:1.3,ball:1.4,barbell:1,bubble:1,snow:1.3,splat:1,mic:1.4,boot:1,rod:1};
/* Grips. A prop is held, not pasted: its handle sits in the fist and its angle follows the forearm,
   round things sit in a cupped palm with the fingers curled over the front, and two-handed things
   span the actual hands so each grip lands where a hand really is. */
const wrapA=v=>Math.atan2(Math.sin(v),Math.cos(v));
function gripAngle(q,a){if(q.a!=null&&!q.auto)return q.a;const ang=a&&a._a!=null?a._a:Math.PI/2,r1=wrapA(ang-Math.PI/2+Math.PI/2),r2=wrapA(ang+Math.PI/2+Math.PI/2);
  // the two directions square to the forearm; take the one nearer straight up, then lean it a little toward upright
  const up=Math.abs(r1)<Math.abs(r2)?r1:r2;return up*(q.k??.7)+(q.da||0)}
function drawProp(q,hx,hy,p,a){const s=(q.s??1)*(PSC[q.k]||1.5);if(s<=.02)return;let x,y,ang;
  if(q.at){X.save();X.translate(q.at[0],q.at[1]);X.scale(s,s);PROP[q.k](q);X.restore();for(const h of[p.aL,p.aR])if(h._x!=null)glove(h._x,h._y,h._a,h.h,h._side||1);return'done'}
  if(q.mid&&p&&p.aL._x!=null){const L=p.aL,dx=hx-L._x,dy=hy-L._y;x=(L._x+hx)/2;y=(L._y+hy)/2;ang=q.axis?Math.atan2(dx,-dy)+(q.a||0):(q.tilt??1)*Math.atan2(dy,dx)*(Math.abs(dx)>4?1:0)+(q.a||0);
    const c=Math.cos(ang),sn=Math.sin(ang),ox=q.ox||0,oy=q.oy||0;x+=ox*c-oy*sn;y+=ox*sn+oy*c}
  else if(q.cup){const r=(q.cr||15)*(q.s??1);x=hx+(q.ox||0);y=hy-r*.8+(q.oy||0);ang=q.a||0}
  else if(q.under){x=hx+(q.ox||0);y=hy+(q.oy||0);ang=q.a||0;glovePalm(hx,hy,a._a)}
  else{const fa=a&&a._a!=null?a._a:Math.PI/2;x=hx+Math.cos(fa)*6+(q.ox||0);y=hy+Math.sin(fa)*6+(q.oy||0);ang=gripAngle(q,a)}
  if(q.aim){ang=Math.atan2(q.aim[1]-y,q.aim[0]-x)+Math.PI/2+(q.da||0)}
  X.save();X.translate(x,y);X.rotate(ang);X.scale(s*(q.fx||1),s);X.translate(q.gx||0,q.gy||0);PROP[q.k](q);X.restore();
  if(q.cup){grip(hx,hy,x,y,(q.cr||15)*(q.s??1));return'done'}
  if(q.under)return'done';
  if(q.mid&&p&&p.aL._x!=null){if(q.thumbs){for(const h of[p.aL,a]){const tx=h._x+(x-h._x)*.28,ty=h._y-8;X.save();X.translate(tx,ty);X.rotate(h===a?-.5:.5);rr(-5,-9,10,16,5);fl(HC);st(Wi);X.restore()}return'done'}
    glove(p.aL._x,p.aL._y,p.aL._a,p.aL.h,-1)}}
function freeProp(q,px=0){X.save();X.translate(q.x+px,q.y);X.rotate(q.a||0);const s=(q.s??1)*(PSC[q.k]||1.5);X.scale(s*(q.fx||1),s);if(s>.02)PROP[q.k](q);X.restore()}
// spin on the spot by stepping through front, side, back, side
function spinView(p,a){p.yaw=a;p.eye.lx=.9*Math.sin(a)}
// sitting on the floor, legs out toward us
function sitPose(p,k,kick=0){p.crouch=lerp(p.crouch||0,52,k);p.lL={x:lerp(p.lL.x,-38,k),y:lerp(p.lL.y,8-30*kick,k),b:lerp(p.lL.b,-4,k),r:lerp(p.lL.r||0,-.3-.4*kick,k)};
  p.lR={x:lerp(p.lR.x,38,k),y:lerp(p.lR.y,8-30*kick,k),b:lerp(p.lR.b,4,k),r:lerp(p.lR.r||0,.3+.4*kick,k)}}
const RP=(r,v,face)=>Object.assign(Object.create(r),{view:v,face:face??r.face});

/* Each monkey has three idle moves of its own, picked to suit the species and the character.
   Every entry: [name, seconds, f(p,u,e,r)] where u runs 0..1 and e eases the move in and out. */
// shared: a proper side-on flip. dir 1 rolls forward, -1 goes over backwards
function flipMove(p,u,r,dir){const H=Math.PI/2;
  if(u<.13){const v=ease(u/.13);p.yaw=H*v;p.crouch=6*v;A(p,'aL',1,-14,58,'open');A(p,'aR',1,14,58,'open');p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;return}
  if(u>.88){const v=ease((u-.88)/.12);p.yaw=H*(1-v);A(p,'aL',1,lerp(-40,-14,v),lerp(-30,58,v),'open');A(p,'aR',1,lerp(40,14,v),lerp(-30,58,v),'open');p.mouth={type:'grin'};p.eye.type='happy';return}
  p.yaw=H;p.prof=1;p.lL={x:-9,y:0,b:5,r:0};p.lR={x:9,y:0,b:5,r:0};p.rp=[0,-128];p.eye.lx=.5;
  if(u<.28){const v=ease((u-.13)/.15);p.crouch=26*v;p.lean=(dir>0?.18:.04)*v;p.aL={x:-36*v,y:lerp(52,22,v),h:'fist'};p.aR={x:-32*v,y:lerp(52,24,v),h:'fist'};p.mouth={type:'grit'};p.brow.l=p.brow.r=.3;return}
  if(u<.34){const v=(u-.28)/.06;p.snap=1;p.crouch=26*(1-v);p.y=-24*v;p.aL={x:lerp(-36,14,v),y:lerp(22,-64,v),h:'open'};p.aR={x:lerp(-32,18,v),y:lerp(24,-62,v),h:'open'};p.lean=(dir>0?.12:-.12)*v;p.lL.x=-4;p.lR.x=4;p.mouth={type:'o'};return}
  if(u<.66){const v=(u-.34)/.32,[rt]=KF(v,[[0,0],[.18,.1],[.62,.84],[1,1]]);
    p.y=-24-132*Math.sin(v*Math.PI)+24*v;p.rot=dir*TAU*rt;p.eye.type='squeeze';p.mouth={type:'grin'};p.ears=2;
    const [fx,fy,fb,fr,hx,hy]=KF(v,[[0,-4,0,5,0,14,-64],[.16,-8,-4,4,.2,20,-40],[.3,14,-84,16,-.6,30,40],[.58,16,-88,16,-.7,30,44],[.78,6,-30,8,-.2,30,-6],[1,2,0,5,0,30,8]]);
    p.lL={x:fx-4,y:fy,b:fb,r:fr};p.lR={x:fx+4,y:fy+4,b:fb,r:fr};p.aL={x:hx-4,y:hy+4,h:hy>20?'fist':'open'};p.aR={x:hx,y:hy,h:hy>20?'fist':'open'};p.snap=v>.15&&v<.35?1:0;
    return}
  if(u<.76){const v=(u-.66)/.1;p.crouch=24*Math.sin(Math.min(1,v*1.4)*Math.PI*.5)*(1-v*.6);p.lean=.12*(1-v);p.aL={x:30,y:8,h:'open'};p.aR={x:34,y:4,h:'open'};p.sy=1-.05*Math.sin(v*Math.PI);p.mouth={type:'o'};
    if(!r.ev.lf){r.ev.lf=1;for(let i=0;i<6;i++)r.fx.add({k:'dust',x:(i-2.5)*16,y:-2,vx:(i-2.5)*50,vy:-26,r:10,life:.45})}return}
  {const v=ease((u-.76)/.08);p.crouch=0;p.aL={x:lerp(30,6,v),y:lerp(8,-66,v),h:'open'};p.aR={x:lerp(34,12,v),y:lerp(4,-64,v),h:'open'};p.lean=-.06*v;p.mouth={type:'cheer'};p.eye.type='happy';p.brow.lift=6;p.y=-8*bump(u,.76,.84)}}
// juggling: a real three-ball cascade, then one throw goes too high
function juggle(p,u,e,r){const tw=r.cfg.tw||1,k=r.cfg.armK||1,RT=3.1,B=10,t=u*6.8-.5,b=t*RT,pop=eob(Math.min(1,u/.07)),fade=u>.9?1-ease((u-.9)/.1):1;
  const hp=(sd,h)=>{if(h<.7){const v=h/.7;return[sd*lerp(24,62,v),-98-12*Math.sin(v*Math.PI)]}const v=(h-.7)/.3;return[sd*lerp(62,24,v),-98+12*Math.sin(v*Math.PI)]};
  const ph=(x)=>((x%2)+2)%2/2;
  let hR=b<-.6?.7:ph(b),hL=b<.4?.7:ph(b-1);
  if(b>B+1.4)hR=.7+.12*Math.min(1,(b-B-1.4)/.4);if(b>B+.85)hL=.95;
  const pR=hp(1,hR),pL=hp(-1,hL),held={R:[],L:[]},fp=[];
  const ballAt=j=>{const off=[0,4,2][j],first=j;
    if(j===1&&b>=B){const f=(b-B)/3.3;if(f<=1)return{x:lerp(24,0,f),y:lerp(-114,-302,f)-4*f*(1-f)*300};const g=Math.min(1,(b-B-3.3)/2.4);return{x:96*g,y:g<1?lerp(-302,-16,g)-4*g*(1-g)*130:-16,ground:g>=1}}
    if(j===2&&b>=B+.4)return'L';if(j===0&&b>=B+1.4)return'R';
    if(b<first)return j===1?'L':'R';
    const s=((((b-off)/6)%1)+1)%1,half=s<.5?0:1,w=(s%.5)/.5,s0=half?-1:1;
    if(w<.8){const f=w/.8;return{x:lerp(s0*24,-s0*62,f),y:-114-4*f*(1-f)*215}}return half?'R':'L'};
  for(let j=0;j<3;j++){const q=ballAt(j);if(typeof q==='string')held[q].push(j);else fp.push({k:'jb',x:q.x,y:q.y,a:b*2.4+j,s:pop*fade})}
  const setH=(key,sd,pp,n)=>{const x=(pp[0]-sd*38*tw)/k,y=(pp[1]+128)/k;p[key]={x:lerp(sd*14,x,e),y:lerp(58,y,e),h:n?'hold':'open'};if(n)p[key].prop={k:'jb',cup:1,cr:15,s:pop*fade};if(n>1)fp.push({k:'jb',x:pp[0]+sd*2,y:pp[1]-40,a:0,s:pop*fade})};
  setH('aR',1,pR,held.R.length);setH('aL',-1,pL,held.L.length);p.snap=1;p.fp=fp;
  const hb=ballAt(1),bk=b>B+3.3,bv=b-B-3.3;
  if(b<B){p.eye.ly=-.55-.2*Math.sin(b*Math.PI);p.eye.lx=.25*Math.sin(b*Math.PI);p.mouth={type:Math.floor(b)%4===0?'o':'smirk'};p.brow.l=p.brow.r=.28;p.hy=1.5*Math.sin(b*Math.PI*2)}
  else if(!bk){p.eye.ly=-1;p.eye.lx=0;p.mouth={type:'o'};p.brow.lift=8;p.eye.small=b>B+2?1:0;p.hy=-3}
  else{if(!r.ev.bk){r.ev.bk=1;for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.42;r.fx.add({k:'spark',x:0,y:-300,vx:Math.cos(a)*190,vy:Math.sin(a)*190,g:0,life:.3})}}
    p.stars=bv<4.4;p.eye.type=bv<3.4?'spiral':'happy';p.mouth={type:bv<3?'wavy':'grin'};p.sy=1-.07*Math.max(0,1-bv*1.5);p.crouch=10*Math.max(0,1-bv*1.2);p.tilt=.1*Math.sin(bv*3)*Math.max(0,1-bv/5);p.hy=6*Math.max(0,1-bv*1.5)}}
function banana(p,u,e,r){const tw=r.cfg.tw||1,pop=eob(Math.min(1,u/.07));
  if(u<.12){A(p,'aR',e,-12,22,'fist');p.aR.prop={k:'banana',a:-.15,s:pop};A(p,'aL',e,-14,58,'open');p.eye.ly=.6;p.eye.lx=-.2;p.mouth={type:'smile'};p.brow.lift=5;return}
  if(u<.42){const v=(u-.12)/.3,n=Math.min(2,Math.floor(v*3)),f=(v*3)%1,pl=(n+ease(Math.min(1,f*1.3)))/3,pull=ease(Math.min(1,f*1.4));
    A(p,'aR',1,-12,22,'fist');p.aR.prop={k:'banana',a:-.15,s:1,pl};p.armsFront=true;
    A(p,'aL',1,58+[-6,6,0][n]*(1-pull),lerp(-14,30,pull)-6*bump(f,.7,1),f<.15||f>.8?'open':'fist');
    p.eye.ly=.7;p.eye.lx=-.1;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;p.tilt=-.04;p.hy=2;return}
  if(u<.74){const v=(u-.42)/.32,n=Math.min(2,Math.floor(v*3)),f=(v*3)%1,bite=bump(f,.05,.35),len=1-(n+(f>.22?1:0))*.32;
    A(p,'aR',1,lerp(-12,-26,ease(Math.min(1,v*6))),lerp(22,6-12*bite,ease(Math.min(1,v*6))),'fist');p.aR.prop={k:'banana',a:-.32,s:1,pl:1,len:Math.max(.04,len)};
    A(p,'aL',1,-30,36,'open');p.eye.type=f>.3?'happy':'n';p.eye.ly=-.1;p.mouth={type:f<.3?'o':Math.floor(f*12)%2?'smile':'smirk'};p.hy=f>.3?2.5*Math.abs(Math.sin(f*30)):0;p.sy=1+.01*Math.sin(f*30);return}
  if(u<.86){const v=(u-.74)/.12,sw=ease(Math.min(1,v*1.6));p.snap=v>.3&&v<.6?1:0;
    A(p,'aR',1,lerp(-26,40,sw),lerp(6,-52,sw),v<.45?'fist':'open',lerp(1,1.3,sw));if(v<.45)p.aR.prop={k:'peel',a:-.3-1.5*sw,s:1};
    if(v>=.45){const w=(v-.45)/.55;p.fp=[{k:'peel',x:38*tw+50-30*w,y:-210-90*Math.sin(w*Math.PI*.8)+40*w,a:w*TAU*1.5,s:1-.3*w,b:true}]}
    A(p,'aL',1,-30,36,'open');p.eye.lx=.6;p.eye.ly=-.5;p.mouth={type:'grin'};p.lean=-.03*sw;return}
  {const v=(u-.86)/.14,c=v*TAU*2;A(p,'aL',e,22+6*Math.cos(c),30+5*Math.sin(c),'open');A(p,'aR',e,-22+6*Math.cos(c),30+5*Math.sin(c),'open');
    if(v>.35&&!r.ev.bp){r.ev.bp=1;r.fx.add({k:'ring',x:0,y:-160,vx:0,vy:-40,r:14,life:.5})}
    p.mouth={type:v>.35&&v<.55?'o':'grin'};p.eye.type='happy';p.sy=1+.03*bump(v,.35,.55);p.hy=-3*bump(v,.35,.55)}}
function keepy(p,u,e,r){const D=5.2,t=u*D;
  const C=[[.55,0,-128,0],[.95,22,-62,0],[1.38,-22,-62,90],[1.81,22,-62,90],[2.24,-22,-62,90],[2.7,22,-62,90],[3.35,0,-302,70],[3.95,22,-62,50],[4.55,0,-306,170]];
  let bx,by,cur=-1;if(t<C[0][0]){bx=0;by=-128}else if(t>=C[C.length-1][0]){bx=0;by=-306}
  else for(let i=0;i<C.length-1;i++)if(t<C[i+1][0]){const[a0,x0,y0]=C[i],[a1,x1,y1,H]=C[i+1],f=(t-a0)/(a1-a0);bx=lerp(x0,x1,f);by=lerp(y0,y1,f)-4*f*(1-f)*H;cur=i;break}
  const pop=eob(Math.min(1,u/.08)),fade=u>.92?1-ease((u-.92)/.08):1;
  // a leg lifts to meet each knee touch, with a hop on the other foot
  let lift={1:0,'-1':0},hit=0;for(const[a,x,y]of C){if(y>-100){const sd=x>0?1:-1,l=bump(t,a-.22,a+.14);lift[sd]=Math.max(lift[sd],l)}if(Math.abs(t-a)<.08&&y<-200)hit=1-Math.abs(t-a)/.08}
  p.lR={x:20,y:-38*lift[1],b:5+20*lift[1],r:.1*lift[1]};p.lL={x:-20,y:-38*lift[-1],b:5+20*lift[-1],r:-.1*lift[-1]};p.x=4*(lift[-1]-lift[1]);
  if(t<.55){A(p,'aL',e,8,30,'open');A(p,'aR',e,-8,30,'open');p.aR.prop={k:'ball',mid:1,s:pop,oy:-8};p.eye.ly=.6;p.mouth={type:'smirk'}}
  else{const bal=Math.sin(t*5);A(p,'aL',e,-46,12+6*bal,'open');A(p,'aR',e,46,12-6*bal,'open');p.fp=[{k:'ball',x:bx,y:by,s:fade,r:t*9}];
    p.eye.lx=Math.max(-1,Math.min(1,bx/40));p.eye.ly=Math.max(-1,Math.min(1,(by+150)/120));p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;
    if(hit){p.hy=5*hit;p.eye.type='squeeze';p.sy=1-.03*hit}
    if(t>4.55){const v=Math.min(1,(t-4.55)/.3);p.fp[0].x+=Math.sin(t*6)*2;p.hy=-2*bump(v,0,.5);A(p,'aL',e,-58,-30,'open');A(p,'aR',e,58,-30,'open');p.mouth={type:'grin'};p.eye.type='happy';p.eye.ly=-1;p.brow.lift=6}}
  if(cur>=0&&Math.abs(t-C[cur+1][0])<.02&&!r.ev['k'+cur]){r.ev['k'+cur]=1}}
function barbell(p,u,e,r){const k=r.cfg.armK||1,tw=r.cfg.tw||1,app=eob(Math.min(1,u/.08)),fade=u>.9?1-ease((u-.9)/.1):1;
  const grip=(cr,wy)=>{const y=(wy+128-cr)/k;A(p,'aL',1,(-30+38*tw)/k,y,'fist');A(p,'aR',1,(30-38*tw)/k,y,'fist');p.aR.prop={k:'barbell',mid:1,s:1,tilt:.5,bend:.55+.2*Math.sin(u*34)};p.lL.x=-24+3*Math.sin(u*90);p.lR.x=24-3*Math.sin(u*90+1)};
  if(u<.12){p.fp=[{k:'barbell',x:0,y:-26,s:app}];A(p,'aL',e,10,24+4*Math.sin(u*90),'open');A(p,'aR',e,-10,24-4*Math.sin(u*90),'open');p.eye.ly=.9;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.3;return}
  if(u<.24){const v=ease((u-.12)/.12),cr=38*v;p.crouch=cr;p.fp=[{k:'barbell',x:0,y:-26,s:1}];A(p,'aL',1,lerp(10,8,v),lerp(24,(-26+128-cr),v),'open');A(p,'aR',1,lerp(-10,-8,v),lerp(24,(-26+128-cr),v),'open');p.eye.ly=.9;p.mouth={type:'grit'};p.lean=.04*v;return}
  if(u<.42){const v=(u-.24)/.18,lf=ease(Math.max(0,(v-.15)/.85)),cr=lerp(38,6,lf),shake=Math.sin(u*160)*2*(v>.15?1:0);p.crouch=cr;grip(cr,lerp(-26,-122,lf)+shake);
    p.eye.type='squeeze';p.mouth={type:'grit'};p.sy=1-.03*Math.sin(v*Math.PI);p.x=shake*.6;return}
  if(u<.62){const v=(u-.42)/.2,up=ease(Math.min(1,v*1.4)),sh=Math.sin(u*190)*(1.5+3*v);p.crouch=6+4*Math.sin(v*Math.PI);grip(p.crouch,lerp(-122,-150,up)+sh);p.x=sh*.8;
    p.eye.type=v>.5?'n':'squeeze';p.eye.small=v>.5?1:0;p.brow.lift=v>.5?8:0;p.mouth={type:'grit'};p.hy=-2*up;
    if(Math.random()<.18)r.fx.add({k:'drop',x:(Math.random()<.5?-1:1)*(60+Math.random()*20),y:-250,vx:(Math.random()-.5)*60,vy:-60,g:500,life:.6});return}
  if(u<.7){const v=(u-.62)/.08,g=v*v;p.fp=[{k:'barbell',x:0,y:lerp(-150,-26,g),s:1,a:.08*v}];A(p,'aL',1,-40,-30,'open');A(p,'aR',1,40,-30,'open');p.eye.small=1;p.mouth={type:'o'};p.brow.lift=10;p.y=-6*v;return}
  if(!r.ev.th){r.ev.th=1;for(let i=0;i<8;i++){const q=Math.PI+i/7*Math.PI;r.fx.add({k:'dust',x:Math.cos(q)*60,y:-6,vx:Math.cos(q)*140,vy:Math.sin(q)*40-20,r:13,life:.6})}r.fx.add({k:'ring',x:0,y:-30,vx:0,vy:0,r:40,life:.4})}
  const v=(u-.7)/.3,bo=v<.12?-14*Math.sin(v/.12*Math.PI):0;p.fp=[{k:'barbell',x:0,y:-26+bo,s:fade}];p.x=v<.1?Math.sin(v*260)*3:0;
  if(v<.45){const w=(v)/.45;p.armsFront=true;A(p,'aR',1,lerp(20,-30,ease(w)),-86+3*Math.sin(w*20),'open',1.35);A(p,'aL',1,-14,58,'open');p.mouth={type:'o'};p.eye.type='closed';p.sy=1-.02*Math.sin(w*Math.PI)}
  else{const w=ease(Math.min(1,(v-.45)/.2)),fx=Math.sin(v*30)*3*w;A(p,'aL',e,lerp(-14,-52,w),lerp(58,-18+fx,w),'fist');A(p,'aR',e,lerp(14,52,w),lerp(58,-18-fx,w),'fist');p.mouth={type:'grin'};p.eye.type='happy';p.brow.lift=5;p.sy=1+.03*w;p.y=-4*bump(v,.45,.65)}}
function bubblegum(p,u,e,r){const ch=Math.sin(u*48);
  if(u<.3){p.mouth={type:ch>0?'smirk':'o'};p.hy=1.5*ch;p.eye.lx=.6*Math.sin(u*6);p.eye.ly=-.2;A(p,'aL',e,-30,40,'open');A(p,'aR',e,30,40,'open');p.brow.l=.2;p.tilt=.04*Math.sin(u*8);return}
  if(u<.62){const v=(u-.3)/.32,R=lerp(5,64,1-Math.pow(1-v,1.6)),wob=1+.03*Math.sin(v*40);p.fp=[{k:'bubble',x:p.hx||0,y:-166+R*.15,r:R*wob,s:1}];
    p.eye.lx=0;p.eye.ly=.7;p.brow.lift=6*v;p.brow.l=p.brow.r=-.1;p.mouth={type:'o'};A(p,'aL',e,-30,40,'open');A(p,'aR',e,30,40,'open');p.hy=-2*v;p.sy=1+.02*v;return}
  if(!r.ev.pp){r.ev.pp=1;for(let i=0;i<12;i++){const a=Math.random()*TAU;r.fx.add({k:'conf',x:Math.cos(a)*40,y:-170+Math.sin(a)*40,vx:Math.cos(a)*220,vy:Math.sin(a)*220-60,g:500,vr:(Math.random()-.5)*10,r:Math.random()*6,c:'#FF8FC8',life:.7})}r.fx.add({k:'ring',x:0,y:-170,vx:0,vy:0,r:50,life:.3})}
  const v=(u-.62)/.38;p.soot=v<.35?1:Math.max(0,1-(v-.35)/.4);p.sootC='#FF8FC8';
  if(v<.12){p.y=-12*Math.sin(v/.12*Math.PI);p.eye.small=1;p.mouth={type:'o'};p.brow.lift=12;A(p,'aL',1,-50,-14,'open');A(p,'aR',1,50,-14,'open');p.ears=4;return}
  if(v<.72){const w=(v-.12)/.6,s=Math.sin(w*Math.PI*3);p.armsFront=true;A(p,'aL',1,38+14*s,-66,'open',1.3);A(p,'aR',1,-38+14*s,-66,'open',1.3);p.eye.type='squeeze';p.mouth={type:'wavy'};return}
  A(p,'aL',e,-14,58,'open');A(p,'aR',e,30,-40,'open');p.mouth={type:'grin'};p.brow.r=.3;p.eye.l=0;p.tilt=-.05*e}
function cartwheel(p,u,e,r){const TR=110,star=()=>{p.lL={x:-46,y:-6,b:0,r:-.3};p.lR={x:46,y:-6,b:0,r:.3};p.aL={x:-60,y:-40,h:'open'};p.aR={x:60,y:-40,h:'open'}};p.rp=[0,-140];
  const wheel=(v,x0,x1,d)=>{const f=v<.5?2*v*v:1-2*(1-v)*(1-v),g=lerp(v,f,.5);p.rot=d*TAU*g;p.x=lerp(x0,x1,g);p.y=-26*Math.sin(v*Math.PI);star();p.eye.type='squeeze';p.mouth={type:'grin'};p.snap=1;
    if(Math.abs(Math.sin(p.rot))>.95&&Math.random()<.5)r.fx.add({k:'dust',x:p.x+(Math.random()-.5)*40,y:-2,vx:(Math.random()-.5)*60,vy:-20,r:8,life:.4})};
  if(u<.14){const v=ease(u/.14);A(p,'aL',v,-56,-44,'open');A(p,'aR',v,56,-44,'open');p.lL={x:-20-16*v,y:0,b:5,r:0};p.lR={x:20+16*v,y:0,b:5,r:0};p.lean=-.04*v;p.mouth={type:'smirk'};p.eye.lx=.8;p.tilt=.06*v;return}
  if(u<.46)return wheel((u-.14)/.32,0,TR,1);
  if(u<.58){const v=(u-.46)/.12;p.x=TR;p.crouch=12*bump(v,0,.5);A(p,'aL',1,-56,-44,'open');A(p,'aR',1,56,-44,'open');p.mouth={type:'cheer'};p.eye.type='happy';p.eye.lx=-.8;return}
  if(u<.9)return wheel((u-.58)/.32,TR,0,-1);
  {const v=(u-.9)/.1;p.crouch=10*bump(v,0,.6);A(p,'aL',1,lerp(-60,-58,v),lerp(-40,-46,v),'open');A(p,'aR',1,lerp(60,58,v),lerp(-40,-46,v),'open');p.mouth={type:'cheer'};p.eye.type='happy';p.brow.lift=6}}
function snowball(p,u,e,r){const tw=r.cfg.tw||1,k=r.cfg.armK||1;
  if(u<.24){const v=u/.24,dn=ease(Math.min(1,v*2.2)),cr=34*dn,rl=Math.sin(v*30)*5*dn;p.crouch=cr;p.lean=.06*dn;
    A(p,'aL',1,lerp(-14,16,dn)+rl,lerp(58,(-22+128-cr),dn),'open');A(p,'aR',1,lerp(14,-16,dn)-rl,lerp(58,(-22+128-cr),dn),'open');
    if(v>.4)p.aR.prop={k:'snow',mid:1,s:ease((v-.4)/.6)*.8,oy:-4};p.eye.ly=.9;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;return}
  if(u<.38){const v=(u-.24)/.14,up=ease(Math.min(1,v*2)),c=v*TAU*2;p.crouch=34*(1-up);
    A(p,'aL',1,lerp(16,20,up)+5*Math.cos(c),lerp(70,22,up)+5*Math.sin(c),'open');A(p,'aR',1,lerp(-16,-20,up)-5*Math.cos(c),lerp(70,22,up)-5*Math.sin(c),'open');p.aR.prop={k:'snow',mid:1,s:.8+.2*v,oy:-4};p.eye.ly=.5;p.mouth={type:'grin'};return}
  if(u<.5){const v=ease((u-.38)/.12);A(p,'aR',1,lerp(-20,44,v),lerp(22,-44,v),'hold',lerp(1,1.3,v));p.aR.prop={k:'snow',cup:1,cr:18,s:1};A(p,'aL',1,lerp(20,-48,v),lerp(22,4,v),'open');
    p.lean=-.06*v;p.tilt=.08*v;p.x=-6*v;p.eye.l=v>.5?0:1;p.brow.r=.3;p.brow.l=-.1;p.mouth={type:'smirk'};return}
  if(u<.56){const v=(u-.5)/.06;p.snap=1;A(p,'aR',1,lerp(44,-22,v),lerp(-44,34,v),'open',lerp(1.3,1,v));A(p,'aL',1,lerp(-48,-36,v),lerp(4,40,v),'open');p.lean=lerp(-.06,.07,v);p.tilt=lerp(.08,-.04,v);p.x=lerp(-6,6,v);p.mouth={type:'cheer'};p.eye.type='squeeze';
    if(v>.3)p.fp=[{k:'snow',x:lerp(60,20,v),y:lerp(-190,-180,v),s:1+v}];return}
  if(u<.66){const v=(u-.56)/.1,f=v*v;p.fp=[{k:'snow',x:lerp(20,0,f),y:lerp(-180,-170,f),s:2+16*f}];A(p,'aR',1,-22,34,'open');A(p,'aL',1,-36,40,'open');p.lean=.07*(1-v);p.mouth={type:'cheer'};p.eye.type='happy';return}
  const v=(u-.66)/.34;if(!r.ev.sp){r.ev.sp=1;for(let i=0;i<14;i++){const a=Math.random()*TAU,s=200+Math.random()*250;r.fx.add({k:'smoke',x:Math.cos(a)*60,y:-170+Math.sin(a)*60,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:10+Math.random()*12,c:'#FFFFFF',life:.5})}}
  p.fp=[{k:'splat',x:0,y:-170+90*ease(Math.max(0,(v-.2)/.8)),s:2.1,al:v<.35?1:Math.max(0,1-(v-.35)/.35)}];
  const lg=Math.sin(v*50);p.armsFront=true;A(p,'aR',e,-24,-40,'open',1.15);A(p,'aL',e,20,34,'open');p.eye.type='happy';p.mouth={type:'cheer'};p.sy=1+.02*lg;p.hy=2*Math.abs(lg);p.tilt=.05*Math.sin(v*14)}
function fishing(p,u,e,r){const tw=r.cfg.tw||1,pop=eob(Math.min(1,u/.07)),fade=u>.93?1-ease((u-.93)/.07):1,W0=[230,-8];
  const rod=(a,bend,end,ext={})=>{p.aR.prop=Object.assign({k:'rod',a,s:pop*fade,bend,end},ext)};
  if(u<.1){A(p,'aR',e,-4,30,'fist');rod(.35,0,null);A(p,'aL',e,-14,58,'open');p.eye.lx=.6;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;return}
  if(u<.22){const v=ease((u-.1)/.12);A(p,'aR',1,lerp(-4,10,v),lerp(30,-34,v),'fist',lerp(1,1.25,v));rod(lerp(.35,-.75,v),-.15*v,null);A(p,'aL',1,-30,30,'open');p.lean=-.05*v;p.eye.lx=.8;p.eye.ly=-.3;p.mouth={type:'grit'};return}
  if(u<.4){const v=(u-.22)/.18,wh=ease(Math.min(1,v*4));p.snap=v<.25?1:0;A(p,'aR',1,lerp(10,30,wh),lerp(-34,14,wh),'fist',1.15);
    const f=Math.min(1,Math.max(0,(v-.1)/.9)),bx=lerp(120,W0[0],f),by=lerp(-260,W0[1],f)-4*f*(1-f)*140;rod(lerp(-.75,.95,wh),lerp(-.15,.3,wh)*(1-v),[bx,by],{slack:10});
    A(p,'aL',1,-30,30,'open');p.lean=.05*wh;p.eye.lx=1;p.eye.ly=-.2;p.mouth={type:'o'};
    if(v>.97&&!r.ev.spl){r.ev.spl=1;for(let i=0;i<6;i++)r.fx.add({k:'drop',x:W0[0]+(i-2.5)*6,y:W0[1],vx:(i-2.5)*40,vy:-160,g:600,life:.5})}return}
  if(u<.6){const v=(u-.4)/.2,bite=v>.75,by=W0[1]+3*Math.sin(u*40)+(bite?12*Math.abs(Math.sin(u*120)):0);A(p,'aR',1,30,14,'fist',1.1);rod(.95,bite?.35:0,[W0[0],by],{slack:30});
    A(p,'aL',1,-36,6,'open');if(!bite){p.eye.type='closed';p.mouth={type:'smile'};p.hy=2*Math.sin(u*20);p.lR={x:24,y:-6*Math.max(0,Math.sin(u*40)),b:6,r:0}}else{p.eye.small=1;p.eye.lx=1;p.mouth={type:'o'};p.brow.lift=10;p.ears=3}return}
  if(u<.8){const v=(u-.6)/.2,c=u*70,dist=1-ease(v);A(p,'aR',1,26,8,'fist',1.1);rod(.75,.55+.12*Math.sin(u*50),[lerp(150,W0[0],dist),W0[1]+4*Math.sin(u*60)],{spin:c,slack:5});
    A(p,'aL',1,58+8*Math.cos(c),0+8*Math.sin(c),'fist',1.2);p.armsFront=true;p.lean=-.09;p.x=-4;p.eye.lx=1;p.mouth={type:'grit'};p.brow.l=p.brow.r=.3;p.lL={x:-30,y:0,b:10,r:0};p.lR={x:24,y:0,b:2,r:.1};
    if(Math.random()<.3)r.fx.add({k:'drop',x:lerp(150,W0[0],dist)+(Math.random()-.5)*20,y:W0[1]-4,vx:(Math.random()-.5)*60,vy:-120,g:600,life:.4});return}
  if(u<.88){const v=ease((u-.8)/.08);p.snap=1;A(p,'aR',1,lerp(26,8,v),lerp(8,-34,v),'fist',1.2);A(p,'aL',1,-36,10,'open');p.lean=-.12*v;
    if(v<.6){const f=v/.6;rod(lerp(.75,-.2,v),.4*(1-v),[lerp(150,100,f),lerp(W0[1],-330,f)],{slack:-20})}else rod(lerp(.75,-.2,v),0,null,{dangle:-1.2*(1-v)+.3,catch:'boot'});
    if(!r.ev.out){r.ev.out=1;for(let i=0;i<8;i++)r.fx.add({k:'drop',x:150,y:W0[1],vx:(Math.random()-.5)*160,vy:-250-Math.random()*120,g:700,life:.7})}
    p.eye.lx=.6;p.eye.ly=-1;p.mouth={type:'cheer'};p.brow.lift=10;return}
  {const v=(u-.88)/.12,sw=Math.sin(v*14)*.5*(1-v)+.2;A(p,'aR',1,8,-34,'fist',1.2);rod(-.2,0,null,{dangle:sw,catch:'boot'});A(p,'aL',e,-40,-20+4*Math.sin(v*30),'open');
    p.eye.lx=.4;p.eye.ly=-.8;p.brow.l=p.brow.r=-.25;p.brow.lift=4;p.mouth={type:v<.5?'wavy':'grin'};p.eye.type=v>.5?'happy':'n';p.hy=v>.5?2*Math.abs(Math.sin(v*40)):0;
    if(Math.random()<.25)r.fx.add({k:'drop',x:38*tw+40+Math.sin(sw)*70,y:-150,vx:0,vy:20,g:500,life:.5})}}
function micdrop(p,u,e,r){const tw=r.cfg.tw||1,pop=eob(Math.min(1,u/.07));
  if(u<.5){const v=u/.5,beat=Math.sin(u*44);p.armsFront=true;AW(p,'aR',e,24,-118,'fist',r);const hd=headPos(p,r.cfg);p.aR.prop={k:'mic',s:pop,aim:[hd.x+2,hd.y+40]};
    A(p,'aL',e,-46+8*beat,lerp(10,-6,Math.max(0,beat)),'open');p.mouth={type:Math.floor(u*16)%3?'cheer':'o'};p.hy=2.5*Math.abs(beat);p.tilt=.05*Math.sin(u*22);p.eye.type=v>.3?'squeeze':'n';p.brow.lift=4;
    if(Math.random()<.12)r.fx.add({k:'ring',x:40,y:-200,vx:120,vy:-40,r:12,life:.5});return}
  if(u<.64){const v=ease((u-.5)/.14);A(p,'aR',1,lerp(-4,66,v),lerp(-30,-16,v),'fist',lerp(1,1.3,v));p.aR.prop={k:'mic',a:lerp(.5,0,v),s:1};A(p,'aL',1,-30,40,'open');
    p.mouth={type:'smirk'};p.brow.r=.3;p.brow.l=-.1;p.eye.lx=.7;p.eye.ly=-.2;p.lean=-.03*v;p.tilt=-.05*v;return}
  if(u<.74){const v=(u-.64)/.1,g=v*v;A(p,'aR',1,66,-16,'open',1.3);A(p,'aL',1,-30,40,'open');p.fp=[{k:'mic',x:38*tw+62,y:lerp(-172,-12,g),a:v*2.2,s:1}];p.mouth={type:'smirk'};p.eye.lx=.9;p.eye.ly=.6*v;p.brow.r=.3;return}
  if(!r.ev.md){r.ev.md=1;for(let i=0;i<10;i++){const a=-Math.PI*(i/9);r.fx.add({k:'spark',x:38*tw+62,y:-12,vx:Math.cos(a)*220,vy:Math.sin(a)*220,g:300,life:.4})}for(let i=0;i<3;i++)r.fx.add({k:'ring',x:38*tw+62,y:-20,vx:0,vy:-30-i*20,r:20+i*10,life:.6})}
  const v=(u-.74)/.26,fade=v>.75?1-(v-.75)/.25:1;p.fp=[{k:'mic',x:38*tw+62+10*ease(Math.min(1,v*3)),y:-12-10*bump(v,0,.15),a:2.2+.6*ease(Math.min(1,v*3)),s:fade}];
  const cr=ease(Math.min(1,v*3));p.armsFront=true;A(p,'aL',1,lerp(-30,56,cr),lerp(40,24,cr),'fist');A(p,'aR',1,lerp(66,-56,cr),lerp(-16,28,cr),'fist');
  p.mouth={type:'smirk'};p.eye.type='closed';p.brow.lift=3;p.lean=-.04*cr;p.tilt=.06*cr;p.hy=-2*cr}

// hand target given in body space (feet at 0,0) rather than from the shoulder
function AW(p,k,e,wx,wy,h,r,st=1){const sd=k==='aL'?-1:1,ak=r.cfg.armK||1,tw=r.cfg.tw||1;A(p,k,e,(wx-sd*38*tw)/ak,(wy+128-(p.crouch||0))/ak,h,st)}
function teaSip(p,u,e,r){const pop=eob(Math.max(0,Math.min(1,(u-.06)/.06)))*(u>.84?1-ease(Math.min(1,(u-.84)/.06)):1);
  // right hand carries the cup by its handle, left hand keeps the saucer level at the chest
  const [cx,cy,ca]=KF(u,[[0,30,-122,0],[.1,30,-122,0],[.3,30,-124,0],[.42,27,-150,-.2],[.5,26,-154,-.36],[.64,26,-155,-.48],[.74,30,-126,0],[1,30,-122,0]]);
  const [sx,sy]=KF(u,[[0,-2,-90],[.3,-2,-92],[.42,0,-98],[.66,0,-98],[.76,-2,-90],[1,-2,-90]]);
  AW(p,'aR',e,cx,cy,'fist',r);AW(p,'aL',e,sx,sy,'hold',r);p.armsFront=true;
  p.aR.prop={k:'tea',a:ca,s:pop*1.2,gx:-18,gy:13};p.aL.prop={k:'saucer',a:0,s:pop*1.15,oy:-9,under:1};
  const sip=bump(u,.4,.7);p.tilt=-.03+.06*sip;p.hy=-2*sip;
  if(u<.3){p.eye.ly=.7;p.mouth={type:u>.12?'o':'smile'};if(u>.12&&Math.random()<.2)r.fx.add({k:'ring',x:2,y:-150,vx:0,vy:-40,r:6,life:.4})}
  else if(u<.72){p.eye.type=u>.44?'closed':'n';p.eye.ly=.4;p.mouth={type:'smile'}}
  else{p.eye.type='happy';p.mouth={type:'smile'};const v=(u-.72)/.28;p.sy=1+.03*bump(v,.1,.6);p.hy=3*bump(v,.1,.6)}
  if(Math.random()<.14)r.fx.add({k:'smoke',x:cx-24+(Math.random()-.5)*10,y:cy-42,vx:(Math.random()-.5)*10,vy:-30,r:5,c:'#FFFFFF',life:.9})}
function gracefulSpin(p,u,e,r){
  // a ballet turn: arms gather, open, sweep overhead; the turn itself is one long eased rotation
  const sp=u<.18?0:u>.72?1:(t=>t*t*(3-2*t))((u-.18)/.54);if(u>.14&&u<.76)spinView(p,TAU*sp);
  const [lx,ly,rx,ry]=KF(u,[[0,-14,58,14,58],[.16,12,36,-12,36],[.3,-50,8,50,8],[.55,-34,-52,34,-52],[.72,-30,-60,30,-60],[.82,-56,-8,30,-58],[1,-56,-8,30,-58]]);
  A(p,'aL',e,lx,ly,'open');A(p,'aR',e,rx,ry,'open');
  const rise=bump(u,.16,.78);p.y=-8*rise;p.crouch=8*bump(u,.06,.2);const pas=Math.min(1,rise*1.6);p.lR={x:lerp(22,8,pas),y:-30*pas,b:5+18*pas,r:0};
  p.eye.type=u<.8?'closed':'n';p.mouth={type:u<.8?'smile':'grin'};if(u>.8){p.eye.l=0;p.tilt=-.07*e;p.lean=.04*e;p.brow.lift=3}}

// arms out as wings: a banking figure-of-eight round the stage, then a skidding landing and a thumbs-up
function aeroplane(p,u,e,r){const D=6;
  if(u<.12){const v=ease(u/.12);A(p,'aL',v,-88,10,'open',1.55);A(p,'aR',v,88,10,'open',1.55);p.aL.eu=p.aR.eu=1;p.crouch=10*bump(u,0,.12);p.lean=.05*v;p.mouth={type:'o'};p.brow.l=p.brow.r=.3;p.eye.lx=.6;p.wings=1;return}
  if(u<.8){const v=(u-.12)/.68,sp=v<.1?v*v/.2:v>.9?1-(1-v)*(1-v)/.2:(v-.05)/.9,th=TAU*1.5*sp,A0=100;
    // weaving side to side; turned three-quarters toward the way it flies, swinging through facing us at each end
    p.x=A0*Math.sin(th);p.depth=.16*Math.sin(th)*Math.sin(th);const yw=.95*Math.cos(th);p.yaw=yw;p.wings=1;
    const bank=-.3*Math.sin(th)*Math.min(1,v*6,(1-v)*6);p.rot=bank;p.rp=[0,-130];
    const t=u*D,stp=Math.sin(t*24);p.lL={x:-18,y:-12*Math.max(0,stp),b:6+8*Math.max(0,stp),r:0};p.lR={x:18,y:-12*Math.max(0,-stp),b:6+8*Math.max(0,-stp),r:0};p.y=-3*Math.abs(stp);
    const dip=Math.sin(t*3)*4;A(p,'aL',1,-88,10+dip-bank*30,'open',1.55);A(p,'aR',1,88,10-dip+bank*30,'open',1.55);p.aL.eu=p.aR.eu=1;
    p.lean=.08;p.mouth={type:'o'};p.hy=1.5*Math.sin(t*40);p.eye.type='n';p.brow.l=p.brow.r=.25;
    if(Math.random()<.35)r.fx.add({k:'dust',x:p.x-Math.sin(yw)*30,y:-4,vx:-Math.sin(yw)*40,vy:-14,r:7,life:.35,b:p.depth>.3});
    if(Math.random()<.08)r.fx.add({k:'ring',x:p.x,y:-200-p.depth*80,vx:-Math.sin(yw)*80,vy:-20,r:12,life:.4});return}
  if(u<.9){const v=(u-.8)/.1;p.lean=-.16*(1-v);p.crouch=14*(1-v);p.lL={x:-30,y:0,b:10,r:-.2};p.lR={x:26,y:0,b:4,r:.2};A(p,'aL',1,-60,10,'open');A(p,'aR',1,60,10,'open');p.mouth={type:'grit'};p.x=-6*v;
    if(!r.ev.sk){r.ev.sk=1;for(let i=0;i<7;i++)r.fx.add({k:'dust',x:20+i*6,y:-2,vx:30+Math.random()*90,vy:-20-Math.random()*30,r:9,life:.5})}return}
  {const v=ease((u-.9)/.1);A(p,'aR',v,30,-30,'fist');A(p,'aL',1,-14,58,'open');p.mouth={type:'grin'};p.eye.l=0;p.brow.lift=5;p.tilt=-.05*v}}

// two hands on a long handle: hammer slam with a proper wind-up, a fast swing and a ground crack
function hammerSlam(p,u,e,r){const s=eob(Math.max(0,Math.min(1,(u-.04)/.08)))*(u>.86?1-ease(Math.min(1,(u-.86)/.07)):1);
  const K=[[0,-2,-84,24,-112],[.12,-2,-86,24,-114],[.3,16,-136,52,-170],[.36,14,-140,50,-176],[.42,-6,-108,22,-86],[.58,-6,-106,22,-84],[.72,6,-92,26,-124],[.86,6,-92,26,-124],[1,6,-92,26,-124]];
  const [lx,ly,rx,ry]=KF(u,K);AW(p,'aL',e,lx,ly,'fist',r,1.3);AW(p,'aR',e,rx,ry,'fist',r,1.3);const wind=false;p.armsFront=false;
  p.aR.prop={k:'hammer',mid:1,axis:1,s:s*1.15,oy:8,bk:wind?1:0};p.snap=u>.36&&u<.43?1:0;
  if(u<.12){p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;p.eye.lx=.4;return}
  if(u<.37){const v=(u-.12)/.25;p.lean=-.06*ease(v);p.sy=1+.04*ease(v);p.eye.ly=-.6*ease(v);p.mouth={type:'grit'};p.brow.l=p.brow.r=.35;p.hy=-3*ease(v);return}
  if(u<.42){const v=(u-.37)/.05;p.lean=lerp(-.06,.12,v);p.crouch=14*v;p.eye.type='squeeze';p.mouth={type:'grit'};return}
  if(!r.ev.sl){r.ev.sl=1;for(let i=0;i<10;i++){const q=Math.PI+i/9*Math.PI;r.fx.add({k:'dust',x:48+Math.cos(q)*24,y:-6,vx:Math.cos(q)*150,vy:Math.sin(q)*60-30,r:14,life:.7})}
    r.fx.add({k:'ring',x:48,y:-10,vx:0,vy:0,r:40,life:.4});for(let i=0;i<8;i++){const a=-Math.PI/2+(i-3.5)*.3;r.fx.add({k:'spark',x:48,y:-14,vx:Math.cos(a)*240,vy:Math.sin(a)*240,g:500,life:.45})}}
  const v=(u-.42)/.58,sh=Math.max(0,1-v*4);p.fp=[{k:'crack',x:48,y:-2,s:Math.min(1,v*8)*(u>.88?1-ease((u-.88)/.08):1),b:true}];
  p.crouch=14*(1-ease(Math.min(1,v*2.4)));p.lean=.12*(1-ease(Math.min(1,v*2.4)));p.x=Math.sin(v*140)*4*sh;p.ears=3*sh*Math.sin(v*90);
  if(v<.3){p.eye.type='squeeze';p.mouth={type:'grit'};p.sy=1-.03*sh}else{p.eye.type=v>.55?'happy':'n';p.mouth={type:'grin'};p.brow.lift=4;p.lean+=-.04*ease((v-.3)/.4);p.tilt=.05*ease((v-.4)/.4)}}
// a big orangutan chest-drum, then a roar
function chestThump(p,u,e,r){
  if(u<.14){const v=ease(u/.14);A(p,'aL',e,-46,26,'fist');A(p,'aR',e,46,26,'fist');p.sy=1+.05*v;p.lean=-.05*v;p.eye.type='closed';p.mouth={type:'o'};p.hy=-3*v;return}
  if(u<.62){const v=(u-.14)/.48,b=v*8,ph=b%1,side=Math.floor(b)%2?1:-1,hit=ph<.35?Math.sin(ph/.35*Math.PI/2):Math.cos((ph-.35)/.65*Math.PI/2);
    const [lx,ly]=side<0?[lerp(-46,16,hit),lerp(14,22,hit)]:[-46,14],[rx,ry]=side>0?[lerp(46,-16,hit),lerp(14,22,hit)]:[46,14];
    A(p,'aL',1,lx,ly,'fist');A(p,'aR',1,rx,ry,'fist');p.snap=1;const k='t'+Math.floor(b);
    if(ph>.3&&!r.ev[k]){r.ev[k]=1;r.fx.add({k:'ring',x:side*14,y:-120,vx:side*80,vy:-60,r:16,life:.35})}
    p.sy=1+.04-.02*hit;p.x=side*2*hit;p.hy=2*hit;p.eye.type=hit>.6?'squeeze':'n';p.mouth={type:hit>.6?'cheer':'o'};p.brow.l=p.brow.r=.3;return}
  if(u<.86){const v=(u-.62)/.24,up=ease(Math.min(1,v*3));A(p,'aL',1,lerp(-46,-62,up),lerp(14,-52,up),'fist',1.2);A(p,'aR',1,lerp(46,62,up),lerp(14,-52,up),'fist',1.2);
    p.mouth={type:'cheer'};p.eye.type='squeeze';p.brow.lift=-2;p.tilt=0;p.hy=-6*up;p.lean=-.06*up;p.sy=1+.05*up;p.x=Math.sin(v*120)*2.5*up;p.ears=3*Math.sin(v*80);
    if(v>.1&&!r.ev.roar){r.ev.roar=1;for(let i=0;i<4;i++)r.fx.add({k:'ring',x:0,y:-170,vx:0,vy:-70-i*35,r:20+i*10,life:.7});for(let i=0;i<6;i++)r.fx.add({k:'dust',x:(i-2.5)*20,y:-2,vx:(i-2.5)*50,vy:-20,r:10,life:.5})}return}
  {const v=ease((u-.86)/.14);A(p,'aL',e,-62,-52,'fist');A(p,'aR',e,62,-52,'fist');p.mouth={type:'grin'};p.eye.type='happy';p.brow.lift=4}}

// hacking in: types on a keyboard of light, gets locked out, cracks the knuckles, types twice as fast, slams enter, gets in
function hackIn(p,u,e,r){const ks=eob(Math.max(0,Math.min(1,(u-.03)/.08)))*(u>.93?1-ease((u-.93)/.06):1),SX=-165,SY=-262;
  const kb={k:'keys',at:[0,-114],s:ks},scr={k:'holo',x:SX,y:SY,s:ks,t:u*5.6,m:'code',sp:60,pr:0,bx:SX*-1*.55,by:(-114-SY)};p.fp=[scr];
  p.yaw=-.2*e;p.eye.lx=-.75;p.eye.ly=-.15;
  const type=(sp,amp,cx)=>{const a=Math.sin(u*sp),b=Math.sin(u*sp+2.1);AW(p,'aL',e,-30+cx,-112-amp*Math.max(0,a),'fist',r);AW(p,'aR',e,30+cx,-112-amp*Math.max(0,b),'fist',r);p.armsFront=true;p.aL.prop=Object.assign(kb,{hit:Math.floor(u*sp*.6)})};
  if(u<.36){const v=u/.36;type(70,7,4*Math.sin(u*9));scr.pr=.72*ease(Math.min(1,v*1.1));p.eye.ly=.1;p.mouth={type:Math.floor(u*8)%2?'smirk':'smile'};p.brow.l=p.brow.r=.15;p.hy=1.5*Math.sin(u*40);return}
  if(u<.48){const v=(u-.36)/.12,jo=bump(v,0,.35);scr.m='no';scr.x+=Math.sin(v*90)*5*(1-v);
    AW(p,'aL',1,-40-6*jo,-110-14*jo,'open',r);AW(p,'aR',1,40+6*jo,-110-14*jo,'open',r);p.armsFront=true;p.aL.prop=kb;p.lean=-.05*jo;p.hy=-4*jo;
    p.eye.small=v<.4?1:0;p.mouth={type:v<.45?'o':'grit'};p.brow.lift=v<.45?10:0;if(v>=.45){p.brow.l=p.brow.r=.45};p.ears=3*jo;return}
  if(u<.6){const v=(u-.48)/.12,push=bump(v,.15,.75);scr.m='code';scr.sp=8;
    AW(p,'aL',1,-10+4*push,-118+6*push,'fist',r);AW(p,'aR',1,10-4*push,-118+6*push,'fist',r);p.armsFront=true;p.aL.z=p.aR.z=30*push;p.aL.prop=kb;
    p.sy=1-.03*push;p.lean=.04*push;p.eye.type=push>.5?'squeeze':'n';p.mouth={type:'grit'};p.brow.l=p.brow.r=.45;
    if(v>.45&&!r.ev.ck){r.ev.ck=1;for(let i=0;i<3;i++)r.fx.add({k:'ring',x:(i-1)*16,y:-120-i*6,vx:(i-1)*30,vy:-60,r:8,life:.35})}return}
  if(u<.8){const v=(u-.6)/.2;type(130,9,6*Math.sin(u*14));scr.sp=160;scr.pr=ease(v)*.98;p.mouth={type:'grit'};p.brow.l=p.brow.r=.4;p.eye.ly=.2;
    p.hy=2.5*Math.sin(u*70);p.tilt=.05*Math.sin(u*14);p.lean=.03;p.x=1.2*Math.sin(u*170);return}
  if(u<.86){const v=(u-.8)/.06,up=bump(v,0,.62),dn=v>.62;scr.pr=1;scr.sp=10;
    AW(p,'aL',1,-30,-112,'fist',r);AW(p,'aR',1,dn?30:lerp(30,52,up),dn?-90:lerp(-112,-180,up),'fist',r,1.25);p.armsFront=true;p.snap=dn?1:0;
    p.aL.prop=Object.assign(kb,{flash:dn?1-(v-.62)/.38:0});p.eye.lx=.2;p.eye.ly=.1;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.3;p.lean=-.03*up;
    if(dn){p.sy=.97;if(!r.ev.ent){r.ev.ent=1;r.fx.add({k:'ring',x:30,y:-112,r:14,life:.4});for(let i=0;i<5;i++)r.fx.add({k:'spark',x:30,y:-112,vx:(Math.random()-.5)*260,vy:-80-Math.random()*140,g:400,life:.35})}}return}
  {const v=(u-.86)/.14,k=ease(Math.min(1,v*3));scr.m='ok';scr.y-=4*bump(v,0,.3);
    if(!r.ev.ok){r.ev.ok=1;const cols=['#5DF08A','#56E1FF','#FFD54A','#C58CFF'];for(let i=0;i<14;i++)r.fx.add({k:'conf',x:SX+(Math.random()-.5)*100,y:SY-10,vx:(Math.random()-.5)*140,vy:-90-Math.random()*90,g:260,vr:(Math.random()-.5)*8,r:Math.random()*6,c:cols[i%4],life:1.3})}
    AW(p,'aL',1,lerp(-30,-84,k),lerp(-112,-204,k),'open',r,1.3);AW(p,'aR',1,lerp(30,66,k),lerp(-112,-176,k)+6*Math.sin(v*30)*k,'fist',r,1.35);p.armsFront=true;p.aL.prop=kb;
    p.y=-16*bump(v,.05,.4);p.lean=-.04*k;p.tilt=.06*k;p.mouth={type:'cheer'};p.eye.type='happy';p.brow.lift=7;p.eye.lx=0}}

// a controller held like a controller: palms behind the grips, thumbs on the buttons, the whole body steering
function handheld(p,u,e,r){const s=eob(Math.max(0,Math.min(1,(u-.05)/.07)))*(u>.9?1-ease((u-.9)/.06):1);
  if(u<.74){const st=Math.sin(u*7.5),mash=Math.sin(u*95),late=Math.max(0,(u-.5)/.24);
    AW(p,'aL',e,-26+st*3,-104+1.5*mash,'hold',r);AW(p,'aR',e,26+st*3,-104-1.5*mash,'hold',r);p.armsFront=true;
    p.aR.prop={k:'pad',mid:1,thumbs:1,s:s*1.25,oy:-6,tilt:.6};
    p.lean=.05*st;p.tilt=.1*st;p.x=6*st;p.eye.ly=.85;p.eye.lx=.35*st;p.brow.l=p.brow.r=.32+.1*late;p.mouth={type:late>.5?'grit':Math.floor(u*6)%2?'smirk':'o'};p.hy=3;p.x+=late*Math.sin(u*160)*1.5;return}
  const v=(u-.74)/.26,up=ease(Math.min(1,v*4));AW(p,'aL',1,-30,-96,'fist',r);p.aL.prop={k:'pad',s,auto:1,k2:1};AW(p,'aR',1,lerp(26,74,up),lerp(-104,-176,up),'fist',r,1.4);p.armsFront=true;
  p.y=-26*bump(v,.05,.45);p.mouth={type:'cheer'};p.eye.type='happy';p.brow.lift=7;
  if(!r.ev.w){r.ev.w=1;const cols=['#F2373F','#2F7BF5','#25B85A','#F7B917'];for(let i=0;i<12;i++)r.fx.add({k:'conf',x:(Math.random()-.5)*160,y:-300,vx:(Math.random()-.5)*80,vy:40+Math.random()*60,g:120,vr:(Math.random()-.5)*8,r:Math.random()*6,c:cols[i%4],life:1.4})}}

// a proper bit of chemistry: flask held by the neck, a drop from a test tube, held up to the light, then it goes off
function potion(p,u,e,r){const s=eob(Math.max(0,Math.min(1,(u-.04)/.07))),boom=u>.62,cols=['#7CDB6A','#4FC3F7','#B36BF2'];
  const [fx,fy,fa]=KF(u,[[0,24,-108,0],[.1,24,-108,0],[.3,22,-108,0],[.34,10,-86,0],[.48,10,-86,0],[.54,52,-176,.1],[.62,54,-180,-.08],[.66,60,-150,.8],[.74,30,-98,.3],[1,30,-98,.3]]);
  if(u<.1){AW(p,'aR',e,fx,fy,'fist',r);A(p,'aL',e,-14,58,'open');p.aR.prop={k:'flask',a:fa,s,gy:34,c:cols[0]};p.eye.ly=.6;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.25;return}
  if(!boom){const sw=u<.3?Math.sin((u-.1)*60):0,c=u<.48?cols[0]:cols[1+Math.floor(u*30)%2];
    AW(p,'aR',1,fx+8*Math.cos(sw*2)*(u<.3?1:0),fy+5*Math.sin(sw*2)*(u<.3?1:0),'fist',r,1.3);p.aR.prop={k:'flask',a:fa+.18*sw+(u>.54?Math.sin(u*120)*.06:0),s:1,gy:34,c};p.armsFront=u<.5;
    if(u>.28&&u<.52){const v=(u-.28)/.24,[vx,vy,va]=KF(v,[[0,-30,-80,0],[.3,-14,-136,0],[.55,-6,-138,-1.9],[.8,-6,-136,-1.9],[1,-24,-100,0]]);AW(p,'aL',1,vx,vy,'fist',r,1.2);p.aL.prop={k:'vial',a:va,s:1.2};
      if(v>.55&&v<.8&&Math.random()<.4)r.fx.add({k:'drop',x:2,y:-140,vx:0,vy:60,g:300,life:.22,c:'#B36BF2'});p.eye.ly=.9;p.eye.lx=0;p.mouth={type:'o'};p.brow.lift=4}
    else{A(p,'aL',1,-30,30,'open');p.eye.ly=u<.3?.6:-.7;p.eye.lx=u<.3?.2:.7;p.mouth={type:u<.3?'smirk':'o'};p.brow.l=-.1;p.brow.r=.35;p.tilt=u>.5?-.08:0;p.eye.l=u>.52?0:1}
    if(Math.random()<(u>.48?.5:.2))r.fx.add({k:'smoke',x:fx+(Math.random()-.5)*8,y:fy-44,vx:(Math.random()-.5)*20,vy:-50,r:5,c,life:.6});return}
  const v=(u-.62)/.38;if(!r.ev.pf){r.ev.pf=1;for(let i=0;i<14;i++){const a=Math.random()*TAU,sp=60+Math.random()*130;r.fx.add({k:'smoke',x:54+Math.cos(a)*10,y:-210+Math.sin(a)*10,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.7-60,r:16+Math.random()*18,c:'#9BE38A',life:.9+Math.random()*.6})}}
  p.soot=v<.75?1:1-(v-.75)/.25;AW(p,'aR',1,fx,fy,'fist',r,1.2);p.aR.prop={k:'flask',a:fa,s:1-ease(Math.max(0,(v-.6)/.3)),gy:34,c:'#444'};
  if(v<.12){p.flash=.5*(1-v/.12);p.y=-12*Math.sin(v/.12*Math.PI);p.eye.small=1;p.mouth={type:'o'};p.brow.lift=12;A(p,'aL',1,-56,-24,'open');p.ears=4;return}
  if(v<.62){const w=(v-.12)/.5,co=Math.max(0,Math.sin(w*Math.PI*4));p.hy=5*co;p.sy=1-.03*co;p.lean=.06*co;p.eye.type=co>.5?'squeeze':'n';p.mouth={type:co>.5?'o':'wavy'};
    A(p,'aL',1,22+6*co,30-4*co,'open');if(co>.9&&Math.random()<.5)r.fx.add({k:'smoke',x:0,y:-166,vx:(Math.random()-.5)*60,vy:-40,r:8,c:'#6E6A66',life:.6});return}
  const w=ease((v-.62)/.2);A(p,'aL',e,-40,-14*w,'fist');p.mouth={type:'grin'};p.brow.lift=5;p.brow.l=p.brow.r=-.1;p.tilt=.06*w;p.eye.l=0}

// where the head is, in the space props are drawn in
function headPos(p,cfg){const hs=cfg.hs||1;return{x:(p.hx||0)+Math.sin(p.tilt||0)*66,y:-208+(p.hy||0)+(1-Math.cos(p.tilt||0))*66,hs}}
const PROPX={
 // a spyglass pointed at the camera: rings grow toward us from the eyepiece
 scope(q,p,cfg){const h=headPos(p,cfg),m=cfg.mask,E0={x:h.x+m.dx,y:h.y-8},z=q.zoom||1,pan=q.pan||0,s=q.s??1;if(s<.02)return;
   const O={x:E0.x+pan*20+6,y:E0.y+16},R=[[.0,11],[.34,19],[.66,28],[1,40*z]],C=R.map(([t,r])=>({x:lerp(E0.x,O.x,t),y:lerp(E0.y,O.y,t),r:r*s}));
   const cols=['#8C5E1E','#C08A2E','#D9A441','#E3B04F'];
   for(let i=1;i<C.length;i++){const a=C[i-1],b=C[i],ang=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2,ca=Math.cos(ang),sa=Math.sin(ang);
     X.beginPath();X.moveTo(a.x+ca*a.r,a.y+sa*a.r);X.lineTo(b.x+ca*b.r,b.y+sa*b.r);X.lineTo(b.x-ca*b.r,b.y-sa*b.r);X.lineTo(a.x-ca*a.r,a.y-sa*a.r);X.closePath();fl(cols[i]);st(Wi);
     E(b.x,b.y,b.r,b.r);fl(cols[i]);st(Wi);if(i<3){E(b.x,b.y,b.r*.78,b.r*.78);fl(dk(cols[i],.12))}}
   const L=C[3];E(L.x,L.y,L.r*.72,L.r*.72);fl('#9AD3F0');st(Wi*.8);E(L.x+L.r*.12,L.y+L.r*.1,L.r*.45,L.r*.45);fl('#6FB6DD');
   X.beginPath();X.arc(L.x,L.y,L.r*.52,-2.6,-1.6);X.lineCap='round';st(4,'rgba(255,255,255,.9)');
   if(q.glint)star(L.x-L.r*.3,L.y-L.r*.3,18*q.glint,6*q.glint,4,'#FFFFFF',T*3,Wi*.6);
   q._o=O;q._m=C[2]},
 // a megaphone turned three-quarters toward us: mouthpiece at the lips, bell out to the side, handle in the fist
 megaX(q,p,cfg){const h=headPos(p,cfg),m=cfg.mask,s=q.s??1;if(s<.02)return;const M={x:h.x+4,y:h.y+m.muzY*h.hs+10},B={x:M.x+78*s,y:M.y-30*s},br=30*s;
   const ang=Math.atan2(B.y-M.y,B.x-M.x)+Math.PI/2,ca=Math.cos(ang),sa=Math.sin(ang),hp={x:lerp(M.x,B.x,.42),y:lerp(M.y,B.y,.42)};
   X.beginPath();X.moveTo(hp.x-6,hp.y+6);X.lineTo(hp.x-4,hp.y+34);X.lineTo(hp.x+6,hp.y+34);X.lineTo(hp.x+8,hp.y+6);X.closePath();fl('#3E4351');st(Wi);
   X.beginPath();X.moveTo(M.x+ca*7,M.y+sa*7);X.lineTo(B.x+ca*br,B.y+sa*br);X.lineTo(B.x-ca*br,B.y-sa*br);X.lineTo(M.x-ca*7,M.y-sa*7);X.closePath();fl('#F2A33A');st(Wi);
   X.save();X.beginPath();X.moveTo(M.x+ca*7,M.y+sa*7);X.lineTo(B.x+ca*br,B.y+sa*br);X.lineTo(B.x-ca*br,B.y-sa*br);X.lineTo(M.x-ca*7,M.y-sa*7);X.closePath();X.clip();
   const w0=lerp(M.x,B.x,.55),w1=lerp(M.x,B.x,.68);X.beginPath();X.moveTo(w0,M.y-80);X.lineTo(w1,M.y-80);X.lineTo(w1+20,M.y+60);X.lineTo(w0+20,M.y+60);X.closePath();fl('#FFFFFF');X.restore();
   X.save();X.translate(B.x,B.y);X.rotate(ang-Math.PI/2);E(0,0,br*.42,br);fl('#C9711E');st(Wi);E(1,0,br*.3,br*.82);fl('#FFE3B8');X.restore();
   E(M.x,M.y,7,7);fl('#3E4351');st(Wi*.8);q._b=B;q._h={x:hp.x,y:hp.y+30}}
};
function spyglass(p,u,e,r){const cfg=r.cfg,s=ease(Math.max(0,Math.min(1,(u-.04)/.1)))*(u>.7?1-ease(Math.min(1,(u-.7)/.06)):1);
  const h=headPos(p,cfg),pan=u<.16?0:u<.62?Math.sin((u-.16)/.46*Math.PI*2)*.9:.35,zoom=u>.62&&u<.72?1+.25*eob(Math.min(1,(u-.62)/.05)):1;
  if(u<.72){p.hx=pan*5;p.tilt=-pan*.05;p.lean=-.03*pan;const E0={x:p.hx+cfg.mask.dx,y:h.y-8},O={x:E0.x+pan*20+6,y:E0.y+16};
    AW(p,'aR',e,O.x+6,O.y+48,'fist',r,1.3);AW(p,'aL',e,lerp(E0.x,O.x,.6)-30,lerp(E0.y,O.y,.6)+26,'fist',r,1.3);p.armsFront=true;
    p.aR.prop={k:'scope',x:1,pan,zoom,s,glint:u>.62&&u<.72?bump(u,.62,.72):0};p.eye.l=0;p.mouth={type:u>.62?'o':'smirk'};p.brow.l=-.1;p.brow.lift=u>.62?9:2;
    if(u>.62&&!r.ev.sp){r.ev.sp=1;for(let i=0;i<6;i++){const a=i/6*TAU;r.fx.add({k:'spark',x:O.x,y:O.y,vx:Math.cos(a)*200,vy:Math.sin(a)*200,g:0,life:.3})}}return}
  const v=(u-.72)/.28,pt=ease(Math.min(1,v*3));AW(p,'aR',1,lerp(40,96,pt),lerp(-110,-170,pt),'open',r,1.4);A(p,'aL',1,-40,-30*pt,'fist');p.armsFront=false;
  p.mouth={type:'cheer'};p.brow.lift=8;p.eye.lx=1;p.eye.ly=-.4;p.y=-14*bump(v,.1,.4);p.tilt=-.05*pt;
  if(!r.ev.lh&&v>.15){r.ev.lh=1;for(let i=0;i<3;i++)r.fx.add({k:'ring',x:60,y:-210,vx:120,vy:-40-i*20,r:14+i*5,life:.6})}}
function megaphone(p,u,e,r){const cfg=r.cfg,s=eob(Math.max(0,Math.min(1,(u-.03)/.08)))*(u>.9?1-ease((u-.9)/.07):1);
  const h=headPos(p,cfg),M={x:h.x+4,y:h.y+cfg.mask.muzY*(cfg.hs||1)+10},hp={x:M.x+78*s*.42,y:M.y-30*s*.42+30};
  AW(p,'aR',e,hp.x,hp.y,'fist',r,1.3);p.armsFront=true;p.aR.prop={k:'megaX',x:1,s};
  if(u<.3){const v=u/.3;p.sy=1+.05*ease(v);p.hy=-3*v;p.mouth={type:'o'};p.eye.lx=.6;A(p,'aL',e,-40,20,'open')}
  else if(u<.8){const v=(u-.3)/.5;p.mouth={type:'cheer'};p.eye.type='squeeze';p.brow.lift=6;p.x=-2.5*Math.sin(v*70);p.ears=4*Math.sin(v*50);
    const pump=Math.max(0,Math.sin(v*18));A(p,'aL',1,-46,lerp(10,-46,pump),'fist',1.2);p.sy=1-.02*Math.sin(v*40);
    if(Math.random()<.4){const B={x:M.x+78,y:M.y-30};r.fx.add({k:'ring',x:B.x+10,y:B.y,vx:180,vy:-70,r:20,life:.6})}}
  else{p.mouth={type:'grin'};p.eye.lx=0;A(p,'aL',e,-14,58,'open')}}

const FID={
 gizmo:[
  ['Tinkers with a wrench',3.8,(p,u,e,r)=>{const tw=r.cfg.tw||1,pop=eob(Math.min(1,u/.12)),gone=u>.9?1-ease((u-.9)/.1):1;
    if(u<.46){const tap=Math.max(0,Math.sin(u*48))*(u>.1?1:0);A(p,'aL',e,24,20,'open');A(p,'aR',e,-10,30-9*tap,'fist');p.aR.prop={k:'wrench',a:-1.25-.25*tap,s:pop};p.eye.ly=.7*e;p.eye.lx=-.2;p.hy=3*e;p.mouth={type:'smirk'};p.brow.r=.3}
    else if(u<.8){const v=(u-.46)/.34;A(p,'aL',e,lerp(24,-14,ease(v*3)),lerp(20,58,ease(v*3)),'fist');
      const fly=v>.08&&v<.9,cv=(v-.08)/.82;A(p,'aR',e,v<.08?lerp(-12,22,v/.08):v<.9?22:lerp(22,18,(v-.9)/.1),v<.08?lerp(16,-14,v/.08):-14,v<.08||v>.9?'fist':'open');
      if(fly)p.fp=[{k:'wrench',x:38*tw+22,y:-150-Math.sin(cv*Math.PI)*170,a:cv*TAU*2,s:1}];else p.aR.prop={k:'wrench',a:-.3,s:1};
      p.eye.ly=fly?-Math.sin(cv*Math.PI)*.9:0;p.eye.lx=.5;p.mouth={type:fly?'o':'grin'};p.brow.lift=fly?7:2;p.hy=fly?-3*Math.sin(cv*Math.PI):0}
    else{A(p,'aR',e,-4,10,'fist');p.aR.prop={k:'wrench',a:-.9,s:gone};p.mouth={type:'grin'};p.eye.type=u>.85?'happy':'n';p.brow.lift=4}}],
  ['Gadget backfires',4.4,(p,u,e,r)=>{const boom=u>.36;
    if(!boom){const pr=bump(u,.18,.34);A(p,'aR',e,-12,8-4*pr,'fist');p.aR.prop={k:'remote',a:-.15,s:eob(Math.min(1,u/.1))};p.eye.ly=.6;p.eye.lx=-.3;p.mouth={type:u>.2?'grit':'smirk'};p.brow.l=p.brow.r=.3;p.hy=2}
    else{if(!r.ev.bf){r.ev.bf=1;for(let i=0;i<10;i++){const a=Math.random()*TAU,sp=60+Math.random()*110;r.fx.add({k:'smoke',x:20+Math.cos(a)*10,y:-200+Math.sin(a)*10,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.7-50,r:14+Math.random()*16,c:'#6E6A66',life:.6+Math.random()*.5})}
        for(let i=0;i<8;i++)r.fx.add({k:'spark',x:20,y:-150,vx:(Math.random()-.5)*300,vy:-100-Math.random()*200,g:500,life:.4})}
      const v=(u-.36)/.64;p.soot=v<.8?1:1-(v-.8)/.2;
      if(v<.12){const j=1-v/.12;p.flash=j*.6;p.y=-14*Math.sin(v/.12*Math.PI);p.sy=1+.06*j;p.eye.small=1;p.mouth={type:'o'};p.brow.lift=12;A(p,'aL',1,-50,-20,'open');A(p,'aR',1,50,-20,'open');p.ears=4}
      else if(v<.62){const w=(v-.12)/.5;spinView(p,TAU*1.5*(1-Math.pow(1-w,2.2)));p.stars=true;p.eye.type='spiral';p.mouth={type:'wavy'};p.lean=.06*Math.sin(w*9);p.aL={x:-30,y:30,h:'open'};p.aR={x:30,y:30,h:'open'}}
      else{const w=(v-.62)/.38;p.stars=w<.4;p.eye.type=w<.4?'spiral':'n';p.tilt=.12*Math.sin(w*14)*(1-w);p.mouth={type:w<.5?'wavy':'smirk'};
        if(w>.55){p.armsFront=true;A(p,'aR',ease(Math.min(1,(w-.55)*4)),-20,-70+10*Math.sin(w*40),'open',1.25)}}}}],
  ['Juggles bombs',6.8,juggle],
  ['Bright idea',3.2,(p,u,e,r)=>{if(u<.55){p.armsFront=true;A(p,'aR',e,-30,-36,'fist');A(p,'aL',e,24,18,'fist');p.eye.ly=-.8*e;p.eye.lx=.5*e;p.brow.r=.32;p.brow.l=-.05;p.mouth={type:'smirk'};p.tilt=.06*e}
    else{const v=(u-.55)/.45;p.armsFront=true;A(p,'aR',e,40,-62,'open',1.1);A(p,'aL',e*(1-ease(Math.min(1,v*3))),24,18,'fist');p.y=-14*bump(v,0,.3);p.brow.lift=9*e;p.brow.l=p.brow.r=-.1;p.mouth={type:v<.25?'o':'grin'};p.eye.ly=-.3;
      if(!r.ev.f3){r.ev.f3=1;for(let i=0;i<7;i++){const a=-Math.PI/2+(i-3)*.35;r.fx.add({k:'spark',x:76,y:-250,vx:Math.cos(a)*170,vy:Math.sin(a)*170,g:0,life:.3})}}}}]],
 bongo:[
  ['Drumstick solo',4,(p,u,e,r)=>{const tw=r.cfg.tw||1,b=u*44,hL=Math.max(0,Math.sin(b)),hR=Math.max(0,-Math.sin(b)),s=eob(Math.min(1,u/.1))*(u>.92?1-(u-.92)/.08:1);
    const toss=u>.56&&u<.8,tv=(u-.56)/.24;
    A(p,'aL',e,6,28-12*hL,'fist');p.aL.prop={k:'stick',a:.55+.35*hL,s};
    if(toss){A(p,'aR',e,-16,-6,'open');p.fp=[{k:'stick',x:38*tw-10,y:-170-Math.sin(tv*Math.PI)*150,a:tv*TAU*2.5,s:1}];p.eye.ly=-Math.sin(tv*Math.PI);p.eye.lx=.4}
    else if(u>.8){const f=bump(u,.82,.95);A(p,'aL',e,lerp(22,-40,f),lerp(26,-56,f),'fist');A(p,'aR',e,lerp(-22,40,f),lerp(26,-56,f),'fist');p.aR.prop={k:'stick',a:-.55,s};p.aL.prop={k:'stick',a:.55,s};p.mouth={type:'cheer'};p.eye.type='happy';p.y=-10*f}
    else{A(p,'aR',e,-6,28-12*hR,'fist');p.aR.prop={k:'stick',a:-.55-.35*hR,s}}
    if(u<.8){p.hy=3*Math.abs(Math.sin(b/2))*e;p.tilt=.05*Math.sin(b/4)*e;p.mouth={type:toss?'o':'grin'};if(!toss)p.eye.type=e>.6?'happy':'n'}}],
  ['Spins and strikes a pose',3.6,(p,u,e)=>{const b=u*TAU*3,h=Math.sin(b);
    if(u<.3){p.y=-3*Math.abs(h);p.x=4*h;p.tilt=-.06*h;A(p,'aL',e,-24,34-8*Math.max(0,h),'open');A(p,'aR',e,24,34-8*Math.max(0,-h),'open');p.eye.type='happy';p.mouth={type:'smile'}}
    else if(u<.58){const v=(u-.3)/.28;spinView(p,TAU*ease(v));p.y=-10*Math.sin(v*Math.PI);p.aL={x:-46,y:16,h:'open'};p.aR={x:46,y:16,h:'open'};p.mouth={type:'grin'}}
    else{const v=Math.min(1,(u-.58)/.08);p.armsFront=false;A(p,'aR',ease(v)*e,34,-64,'open');A(p,'aL',ease(v)*e,-6,48,'open');p.x=-6*v*e;p.lean=-.07*v*e;p.tilt=.08*v*e;p.lR={x:34,y:-4*v,b:8,r:.25*v};p.mouth={type:'grin'};p.eye.l=0;p.brow.r=-.1;p.brow.lift=4}}],
  ['Eats a banana',4.8,banana],
  ['Belly drums',2.4,(p,u,e)=>{const d=Math.sin(u*44);A(p,'aL',e,24,24-8*Math.max(0,d),'fist');A(p,'aR',e,-24,24-8*Math.max(0,-d),'fist');p.hy=2*Math.abs(d)*e;p.mouth={type:'grin'};p.eye.type=e>.8?'happy':'n';p.sy=1+.012*Math.abs(d)}]],
 bolt:[
  ['Zooms round in a circle',4,(p,u,e,r)=>{
    if(u<.12){const v=u/.12;p.crouch=10*ease(v);p.lean=.05*v;p.eye.lx=.9;p.mouth={type:'smirk'};p.brow.l=p.brow.r=.3;A(p,'aL',ease(v),-24,40,'fist');A(p,'aR',ease(v),24,40,'fist');return}
    if(u<.82){const v=(u-.12)/.7,th=TAU*2*(v<.15?v*v/.3:v>.85?1-(1-v)*(1-v)/.3:(v-.075)/.85*1),a=((th%TAU)+TAU)%TAU,R=78,q=Math.PI/4;
      p.x=R*Math.sin(a);p.depth=.9*(1-Math.cos(a))/2;const vw=a<q||a>TAU-q?['side',1]:a<3*q?['back']:a<5*q?['side',-1]:['front'];
      const sp=Math.min(1,v*5,(1-v)*5);ANIM.run(p,r.t*1.7,RP(r,vw[0],vw[1]));p.x=R*Math.sin(a);p.depth=.9*(1-Math.cos(a))/2;p.view=vw[0];if(vw[1])p.face=vw[1];
      p.lean=(vw[0]==='side'?.22:.04*Math.cos(a))*(.5+.5*sp);p.mouth={type:'grin'};
      if(Math.random()<.5)r.fx.add({k:'dust',x:p.x-(vw[1]||0)*20,y:-2,vx:-(vw[1]||0)*30,vy:-16,r:6+4*sp,life:.35,b:p.depth>.5});return}
    const v=(u-.82)/.18;if(v<.35){p.view='side';p.face=1;p.lean=-.18*(1-v/.35);p.lL={x:30,y:0,r:-.2,b:4};p.lR={x:6,y:0,r:0,b:6};p.crouch=8;p.aR={x:-20,y:40,h:'fist'};p.aL={x:24,y:30,h:'fist'};p.mouth={type:'grit'};
      if(!r.ev.sk){r.ev.sk=1;for(let i=0;i<5;i++)r.fx.add({k:'dust',x:40,y:-2,vx:40+Math.random()*80,vy:-20-Math.random()*30,r:9,life:.5})}}
    else{A(p,'aR',1,26,-8,'fist');p.mouth={type:'grin'};p.eye.l=0;p.brow.lift=4;p.y=-6*bump(v,.35,.7)}}],
  ['Times a lap',3.4,(p,u,e,r)=>{const s=eob(Math.min(1,u/.1))*(u>.92?1-(u-.92)/.08:1);A(p,'aL',e,30,18,'fist');p.aL.prop={k:'watch',a:.35,s};
    if(u<.3){A(p,'aR',e,-24,6-5*bump(u,.18,.28),'fist');p.eye.ly=.8;p.eye.lx=-.3;p.mouth={type:'smirk'};p.hy=3}
    else if(u<.75){const b=u*60;p.y=-Math.abs(Math.sin(b/4))*8;A(p,'aR',e,24,44,'fist');p.eye.ly=.7;p.eye.lx=-.3;p.brow.l=p.brow.r=.32;p.mouth={type:'grit'}}
    else{const v=(u-.75)/.25;A(p,'aR',e,30,-60,'fist');p.y=-16*bump(v,0,.5);p.mouth={type:'cheer'};p.eye.type='happy';p.brow.lift=6}}],
  ['Backflip',3.2,(p,u,e,r)=>flipMove(p,u,r,-1)],
  ['Keepy-uppy',5.2,keepy]],
 mango:[
  ['Hammer slam',4.6,hammerSlam],
  ['Drums the chest and roars',4.2,chestThump],
  ['Lifts a barbell',5.4,barbell],
  ['Stretches too far and falls over',4.4,(p,u,e,r)=>{
    if(u<.3){const v=u/.3;A(p,'aL',e,-52,-60+3*Math.sin(u*40),'open');A(p,'aR',e,52,-60+3*Math.sin(u*40+1),'open');p.mouth={type:'cheer'};p.eye.type='closed';p.sy=1+.04*e;p.hy=-5*e;p.x=-10*Math.sin(v*Math.PI*1.5)*v;p.rot=-.06*Math.sin(v*Math.PI*3)*v;p.rp=[0,0]}
    else if(u<.4){const v=(u-.3)/.1,w=v*v;sitPose(p,w,w);p.aL={x:-60,y:-20,h:'open'};p.aR={x:60,y:-20,h:'open'};p.eye.small=1;p.mouth={type:'o'};p.brow.lift=10;p.ears=3}
    else if(u<.72){const v=(u-.4)/.32;if(!r.ev.fl){r.ev.fl=1;for(let i=0;i<6;i++)r.fx.add({k:'dust',x:(i-2.5)*24,y:6,vx:(i-2.5)*40,vy:-30,r:12,life:.5})}
      sitPose(p,1,v<.15?1-bump(v,0,.15)*.4:.85);p.hy=-6*(1-v);p.aL={x:-58,y:22,h:'open'};p.aR={x:58,y:22,h:'open'};p.stars=true;p.eye.type='spiral';p.mouth={type:'wavy'};p.y=-6*bump(v,0,.12)}
    else{const v=(u-.72)/.28;sitPose(p,1-ease(v),0);A(p,'aL',1,lerp(-30,-14,v),lerp(50,58,v),'open');A(p,'aR',1,lerp(30,14,v),lerp(50,58,v),'open');p.tilt=.08*Math.sin(v*10)*(1-v);p.mouth={type:v>.5?'grin':'smirk'};p.brow.r=.3}}]],
 pixel:[
  ['Hacks in on a keyboard of light',5.6,hackIn],
  ['Blows a bubblegum bubble',4.6,bubblegum],
  ['Jump and spin',3.2,(p,u,e,r)=>{
    if(u<.2){const v=u/.2;p.crouch=12*ease(v);p.sy=1-.05*v;A(p,'aL',1,-18,48,'fist');A(p,'aR',1,18,48,'fist');p.mouth={type:'smirk'};p.eye.lx=.4}
    else if(u<.66){const v=(u-.2)/.46;p.y=-120*Math.sin(v*Math.PI);spinView(p,TAU*ease(v));p.sy=1+.05*Math.sin(v*Math.PI);p.aL={x:-12,y:20,h:'fist'};p.aR={x:12,y:20,h:'fist'};p.lL.y=p.lR.y=-16*Math.sin(v*Math.PI);p.mouth={type:'grin'}}
    else if(u<.76){const v=(u-.66)/.1;p.crouch=10*Math.sin(v*Math.PI);p.sy=1-.06*Math.sin(v*Math.PI);p.aL={x:-40,y:10,h:'open'};p.aR={x:40,y:10,h:'open'}}
    else{const v=(u-.76)/.24;A(p,'aR',e,40,8,'open');A(p,'aL',e,-40,8,'open');p.mouth={type:'grin'};p.eye.l=0;p.brow.lift=4;p.tilt=-.06*e}}],
  ['Grooves to the headphones',2.6,(p,u,e)=>{p.armsFront=true;A(p,'aR',e,38,-80,'open',1.32);p.hy=3*Math.sin(u*32)*e;p.tilt=.07*Math.sin(u*16)*e;p.eye.type=e>.6?'happy':'n';p.mouth={type:'smile'}}]],
 nova:[
  ['Mixes a potion',5.6,potion],
  ['Cartwheels there and back',4.6,cartwheel],
  ['Pushes up the specs',2.2,(p,u,e)=>{p.armsFront=true;A(p,'aR',e,-36,-82-6*bump(u,.4,.72),'open',1.35);p.brow.lift=6*e;p.brow.l=p.brow.r=-.1;p.mouth={type:'smirk'};p.tilt=-.03*e}]],
 coco:[
  ['Throws a paper plane',4.6,(p,u,e,r)=>{const tw=r.cfg.tw||1;
    if(u<.24){const v=u/.24;A(p,'aR',e,lerp(30,52,v),lerp(10,-14,v),'fist');p.aR.prop={k:'plane',a:-Math.PI/2+.3,s:eob(Math.min(1,u/.08))};p.eye.lx=.6;p.eye.ly=-.4;p.mouth={type:'smirk'};p.lean=.04*v}
    else if(u<.84){const v=(u-.24)/.6,th=v*TAU,dx=Math.cos(th),x=38*tw+40+120*Math.sin(th)-40*v,y=-250-40*Math.sin(2*th)+30*v,far=(1-Math.cos(th))/2;
      A(p,'aR',e,v<.12?lerp(52,60,v/.12):lerp(52,14,ease(Math.min(1,(v-.12)*3))),v<.12?lerp(-14,-40,v/.12):lerp(-40,58,ease(Math.min(1,(v-.12)*3))),'open');
      p.fp=[{k:'plane',x,y,a:Math.atan2(-80*Math.cos(2*th),dx*120)*.6*(dx<0?-1:1),fx:dx<0?-1:1,s:1-.4*far,b:far>.55}];
      p.eye.lx=Math.max(-1,Math.min(1,(x-20)/90));p.eye.ly=-.6;p.tilt=.05*Math.sin(th);p.mouth={type:far>.5?'o':'grin'};if(v>.85){A(p,'aR',e,30,-30,'open')}}
    else{const v=(u-.84)/.16;A(p,'aR',e,30,-30,'fist');p.aR.prop={k:'plane',a:-Math.PI/2+.3,s:1-ease(v)};p.mouth={type:'grin'};p.eye.type='happy';p.y=-6*bump(v,0,.6)}}],
  ['Backflip',3.2,(p,u,e,r)=>flipMove(p,u,r,-1)],
  ['Arms out, aeroplane',6,aeroplane],
  ['Snaps a salute',2.2,(p,u,e)=>{p.armsFront=true;A(p,'aR',e,4,-100,'open',1.45);p.brow.l=p.brow.r=.25;p.mouth={type:'grin'};p.sy=1+.02*e;p.hy=-2*e}]],
 yuki:[
  ['Sips a cup of tea',4.6,teaSip],
  ['Snowball, straight at you',4.6,snowball],
  ['Graceful spin',4,gracefulSpin],
  ['Calm sigh',2.6,(p,u,e,r)=>{A(p,'aL',e,22,40,'open');A(p,'aR',e,-22,40,'open');p.eye.type=e>.4?'closed':'n';p.mouth={type:'smile'};p.sy=1-.03*e;p.hy=3*e;p.tilt=.05*Math.sin(u*5)*e;
    if(e>.9&&Math.random()<.06)r.fx.add({k:'smoke',x:(Math.random()-.5)*60,y:-300,vx:0,vy:-30,r:10,c:'#FFFFFF',life:1.2})}]],
 barnacle:[
  ['Spots land through a spyglass',5,spyglass],
  ['Fishes up an old boot',6.4,fishing],
  ['Laughs and plonks down',4.4,(p,u,e,r)=>{const sh=Math.sin(u*56);
    if(u<.36){A(p,'aL',e,26,34,'open');A(p,'aR',e,-26,34,'open');p.hy=-4*e;p.eye.type='happy';p.mouth={type:'cheer'};p.sy=1+.025*sh*e;p.y=-2*Math.abs(sh)*e;p.tilt=.04*Math.sin(u*27)*e}
    else if(u<.82){const v=(u-.36)/.46,dn=Math.min(1,v/.1);sitPose(p,dn*dn,v<.12?.4*bump(v,.05,.12):0);if(!r.ev.pl&&v>.1){r.ev.pl=1;for(let i=0;i<5;i++)r.fx.add({k:'dust',x:(i-2)*28,y:6,vx:(i-2)*40,vy:-25,r:11,life:.45})}
      const slap=Math.max(0,Math.sin(v*36));A(p,'aR',1,-4,40+10*slap,'open');A(p,'aL',1,22,30,'open');p.eye.type='happy';p.mouth={type:'cheer'};p.sy=1+.02*sh;p.tilt=.06*Math.sin(v*20);p.hy=-3}
    else{const v=(u-.82)/.18;sitPose(p,1-ease(v),0);A(p,'aL',1,-26,50,'open');A(p,'aR',1,26,50,'open');p.eye.type='happy';p.mouth={type:'smile'}}}],
  ['Belly pat',2.6,(p,u,e)=>{const a=u*20;A(p,'aL',e,22+5*Math.cos(a),28+5*Math.sin(a),'open');A(p,'aR',e,-22+5*Math.cos(a),28+5*Math.sin(a),'open');p.eye.type=e>.7?'happy':'n';p.mouth={type:'smile'}}]],
 echo:[
  ['Megaphone shout',4,megaphone],
  ['Mic drop',4.4,micdrop],
  ['Hype jumps',3.2,(p,u,e,r)=>{
    if(u<.5){const v=(u%.25)/.25,j=Math.sin(v*Math.PI);p.y=-34*j;p.crouch=6*(1-j)*(v<.15||v>.85?1:0);A(p,'aL',1,-30,lerp(40,-60,j),'fist');A(p,'aR',1,30,lerp(40,-60,j),'fist');p.mouth={type:'cheer'};p.eye.type='happy'}
    else if(u<.86){const v=(u-.5)/.36;p.y=-110*Math.sin(v*Math.PI);spinView(p,TAU*ease(v));p.aL={x:-46,y:-30,h:'open'};p.aR={x:46,y:-30,h:'open'};p.lL.y=p.lR.y=-12*Math.sin(v*Math.PI);p.mouth={type:'cheer'};
      if(v>.4&&!r.ev.hw){r.ev.hw=1;for(let i=0;i<3;i++)r.fx.add({k:'ring',x:0,y:-300,vx:0,vy:-60-i*30,r:16+i*6,life:.8})}}
    else{const v=(u-.86)/.14;p.crouch=10*Math.sin(Math.min(1,v*2)*Math.PI);A(p,'aL',1,-56,-36,'open');A(p,'aR',1,56,-36,'open');p.mouth={type:'grin'};p.eye.type='happy'}}],
  ['Mic check',2.8,(p,u,e)=>{p.armsFront=true;const tap=Math.max(0,Math.sin(u*30))*(u<.4?1:0);A(p,'aR',e,-6,-42+3*tap,'open');p.mouth={type:u>.4&&Math.floor(u*10)%2?'o':'smile'};p.brow.lift=4*e;p.eye.lx=0}]]
};
const ANIM={
 idle(p,t,r){
  const b=Math.sin(t*2.4);p.sy=1+.018*b;p.sx=1-.01*b;p.hy=-2*b;p.tilt=.035*Math.sin(t*1.3)+r.look.x*.04;
  p.aL.y=58+1.5*b;p.aR.y=58+1.5*b;p.aL.x=-14-.8*b;p.aR.x=14+.8*b;p.tail=t;p.brow.l=.18;p.brow.r=-.04;p.brow.lift=2;
  if(r.view==='side'){p.lL={x:-12,y:0,b:5,r:0};p.lR={x:12,y:0,b:5,r:0};p.aL={x:-8,y:52+2*b,b:10,h:'fist'};p.aR={x:6,y:54+2*b,b:10,h:'fist'};p.eye.lx=.5+r.look.x*.3;p.tilt*=.5;return}
  // idle moves: forced by the select screen, or taking turns every few seconds
  const FL=FID[r.cfg.id];
  if(FL&&!r.hold&&r.view==='front'&&(r.fid||r.fidF)){let F=null,cc=0;
    if(r.fidF){F=FL[r.fidF.i];cc=t-r.fidF.t0;if(cc>F[1]||cc<0){r.fidF=null;F=null;r.fidNext=t+(r.fidGap||3)+Math.random()*1.5}}
    else{if(r.fidNext==null)r.fidNext=1.5+r.seed*.6;if(t<r.fidNext-30)r.fidNext=t+1;
      if(t>=r.fidNext){r.fidI=((r.fidI??Math.floor(r.seed*3))+1)%FL.length;r.fidF={i:r.fidI,t0:t,auto:1};r.ev={};F=FL[r.fidI];cc=0}}
    if(F){const d=F[1],e=ease(Math.min(1,cc/.42,(d-cc)/.5));F[2](p,cc/d,e,r);return}}
  // weight shift every few seconds so the stance never looks frozen
  const ws=Math.sin(t*.9);p.x=ws*2;p.lL.b=3+Math.max(0,ws)*4;p.lR.b=3+Math.max(0,-ws)*4;
  if(r.hold){
    const c=t%6.5,u=(c-4.6)/.9;p.aR={x:24,y:24+2*b,b:18,h:'hold'};p.aL={x:-13,y:57+1.5*b,b:14,h:'fist'};
    if(u>=0&&u<=1){const dip=Math.sin(Math.min(1,u*4)*Math.PI)*6;p.aR={x:24,y:24+dip,b:18,h:'open'};
      p.bomb={at:'free',x:65,y:-128+24-21-Math.sin(u*Math.PI)*80+dip,rot:u*TAU};p.eye.ly=-Math.sin(u*Math.PI)*.9;p.eye.lx=.5;p.mouth={type:'grin'}}
    else p.bomb={at:'R'};
  }
 },
 run(p,t,r){return r.view==='side'?ANIM.runS(p,t,r):ANIM.runF(p,t,r)},
 toss(p,t,r){const u=Math.min(1,t/.3),e=Math.sin(u*Math.PI);if(r.view==='side'){p.aR={x:lerp(6,-20,u),y:lerp(54,-60,e),b:0,h:'open'};p.lean=-.08*e}else{p.aR={x:lerp(9,40,e),y:lerp(54,-70,e),b:-24,h:'open'};p.lean=-.05*e}p.mouth={type:'grin'};p.eye.l=e>.5?0:1},
 runF(p,t,r){const P=.48,u=(t/P)%1,q=(u%.5)/.5,TA=TAU;
  // the body settles softly onto each foot and rocks over it, like a weight on a spring
  const lo=.5+.5*Math.cos(TA*(q-.24));p.y=-4*(1-lo);p.crouch=3+2.5*lo;p.sy=1-.018*lo+.01*(1-lo);p.sx=1+.01*lo;
  const rock=Math.sin(TA*u-.5);p.x=5*rock;p.lean=.06*rock;p.tilt=-.045*Math.sin(TA*u-1.4);p.hx=-3*Math.sin(TA*u-1.4);p.hy=1.5*Math.cos(TA*(q-.24)-1);
  const foot=(v,side)=>{v=(v%1+1)%1;if(v<.5){const w=v/.5;return{x:side*(24+1.5*Math.sin(Math.PI*w)),y:0,b:4+2*Math.sin(Math.PI*w),r:side*.03}}
    // foot peels off, swings, and eases down into the next step (no slap)
    const w=(v-.5)/.5,lift=Math.pow(Math.sin(Math.PI*Math.pow(w,.85)),1.2);return{x:side*(24-4*lift),y:-20*lift,b:4+12*lift,r:side*.1*lift}};
  p.lR=foot(u,1);p.lL=foot(u+.5,-1);
  const fR=.5+.5*Math.cos(TA*(u-.27)),fL=1-fR;
  p.aR={x:lerp(10,0,fR),y:lerp(50,34,fR),h:'fist'};p.aL={x:lerp(-10,0,fL),y:lerp(50,34,fL),h:'fist'};
  p.brow.l=p.brow.r=.2;p.mouth={type:'grin'};p.tail=t*2.2;p.tailAmp=1.2;p.ears=1.2*Math.sin(TA*u*2-1.2);
  const k=Math.floor(t/P);if(r.ev.k!==k){r.ev.k=k;if(k%2)r.fx.add({k:'dust',x:22,y:-2,vx:20,vy:-10,r:5,life:.28})}},
 runS(p,t,r){const P=.48,u=(t/P)%1,q=(u%.5)/.5,TA=TAU,ST=.4;
  // one foot's swing path as a spline: toe-off, heel lifts behind, knee comes through, reach, soft heel contact
  const SW=[[-.2,-14,0,.25],[0,-26,0,.45],[.22,-36,-18,.75],[.45,-12,-36,.3],[.68,18,-30,-.08],[.86,30,-11,-.2],[1,26,0,-.16],[1.2,14,0,0]];
  const cr=(a,b,c,d,s)=>.5*(2*b+(c-a)*s+(2*a-5*b+4*c-d)*s*s+(3*b-a-3*c+d)*s*s*s);
  const foot=v=>{v=(v%1+1)%1;let x,y,rot;
    if(v<ST){const w=v/ST;x=26-52*w;y=0;rot=w<.18?-.16*(1-ease(w/.18)):w>.6?.45*Math.pow((w-.6)/.4,1.6):0}
    else{const w=(v-ST)/(1-ST);let i=1;while(w>SW[i+1][0])i++;const s=(w-SW[i][0])/(SW[i+1][0]-SW[i][0]),A=SW[i-1],B=SW[i],C=SW[i+1],D=SW[i+2];
      x=cr(A[1],B[1],C[1],D[1],s);y=cr(A[2],B[2],C[2],D[2],s);rot=cr(A[3],B[3],C[3],D[3],s)}
    const lift=rot>0?32*Math.sin(rot):18*Math.sin(-rot);y=Math.min(y,-lift);
    return{x,y,r:rot,hx:2.5*x/36}};
  p.lR=foot(u);p.lL=foot(u+.5);
  // body rides over the planted foot like an inverted pendulum: settles, rolls forward, lifts lightly
  const lo=.5+.5*Math.cos(TA*(q-.3));p.y=-5*(1-lo);p.crouch=6+3*lo;p.sy=1-.018*lo+.008*(1-lo);p.sx=1+.008*lo;
  p.lean=.14+.04*Math.sin(TA*(q-.3));
  p.hy=2.2*Math.cos(TA*(q-.3)-1.1);p.tilt=-.05+.03*Math.sin(TA*(q-.3)-1.2);p.hx=1.2*Math.sin(TA*(q-.3)-1.2);
  // arms swing from the shoulder against the legs; converted to a hand target so springs can blend in and out
  const arm=v=>{const c=Math.cos(TA*(v-.05)),sa=.12-.45*c,ea=1.55-.18*c;return{x:Math.sin(sa)*30+Math.sin(sa+ea)*28.5,y:Math.cos(sa)*30+Math.cos(sa+ea)*28.5,h:'fist'}};
  p.aR=arm(u);p.aL=arm(u+.5);
  p.mouth={type:'grin'};p.brow.l=p.brow.r=.2;p.eye.lx=.6;p.eye.ly=0;p.tail=t*2.4;p.tailAmp=1.25;p.ears=1.5*Math.sin(TA*(q-.3)-1.6);
  const k=Math.floor(t/P);if(r.ev.k!==k){r.ev.k=k;r.fx.add({k:'dust',x:-28*r.face,y:-3,vx:-60*r.face,vy:-12,r:5,life:.28})}
  r.speed=52/(ST*P)},
 fidget(p,t,r){ANIM.idle(p,t,r)},
 // over-the-shoulder throw: glance back, wind up low, whip it over the shoulder, watch it land, scarper, brace, shake it off
 drop(p,t,r){
  const L=4.6,c=t%L,k=Math.floor(t/L);if(r.ev.c!==k)r.ev={c:k};
  r.turn=.18;const BX=80,BY=-60,b=Math.sin(t*2.4),tw=r.cfg.tw||1;
  const hold={x:24,y:26,h:'hold'};
  p.aR=Object.assign({},hold);p.aL={x:-13,y:57,h:'fist'};p.bomb={at:'R'};p.sy=1+.012*b;
  // the throwing hand follows a curve, not a straight line: down and back, then up and over the shoulder
  const bz2=(a,c1,c2,d,w)=>{const v=1-w;return v*v*v*a+3*v*v*w*c1+3*v*w*w*c2+w*w*w*d};
  if(c<.55){const v=ease(c/.55);p.eye.lx=.95*v;p.eye.ly=-.2*v;p.tilt=.05*v;p.hx=3*v;p.mouth={type:'smirk'};p.brow.r=-.2;p.brow.lift=3*v}
  else if(c<.86){const v=ease((c-.55)/.31);p.aR={x:lerp(24,40,v),y:lerp(26,46,v),h:'hold'};p.crouch=8*v;p.sy=1-.035*v;p.sx=1+.02*v;p.lean=.03*v;
    p.eye.lx=.6;p.eye.ly=0;p.brow.l=.3;p.brow.r=.05;p.mouth={type:'grit'};p.tilt=.05;p.hx=3}
  else if(c<.99){const v=(c-.86)/.13,w=v*v*(2.2-1.2*v);
    p.aR={x:bz2(40,84,76,48,w),y:bz2(46,22,-40,-78,w),h:'hold',st:lerp(1,1.15,w)};p.snap=1;
    p.crouch=8*(1-w);p.sy=1+.05*w;p.sx=1-.02*w;p.y=-6*w;p.hy=2*w;p.tilt=.05-.1*w;p.lean=-.04*w;p.mouth={type:'grin'};p.eye.l=w>.6?0:1;p.brow.lift=4;
    if(v>.9)p.bomb=null}
  else{p.bomb=null;
    if(c<1.55){const v=(c-.99)/.56;
      // follow-through: the arm keeps travelling, then drops back with a little overshoot
      if(v<.3){const w=ease(v/.3);p.aR={x:lerp(48,26,w),y:lerp(-78,-34,w),h:'open'}}else{const w=eob((v-.3)/.7);p.aR={x:lerp(26,14,w),y:lerp(-34,58,w),h:'open'}}
      p.sy=1+.05*(1-ease(v*2.5));p.y=-6*(1-ease(v*2));p.tilt=.09*ease(v*2);p.eye.lx=1;p.eye.ly=-.6;p.mouth={type:v<.6?'grin':'o'};p.brow.lift=5;p.brow.r=-.1}
    else if(c<1.8){const v=(c-1.55)/.25;p.eye.small=1;p.eye.lx=1;p.eye.ly=-.4;p.mouth={type:'o'};p.brow.lift=11;p.ears=3*Math.sin(v*30);p.y=-7*bump(v,0,.6);p.sy=1+.03*bump(v,0,.6);p.tilt=.08;
      p.aL={x:-4,y:22,h:'open'};p.aR={x:4,y:22,h:'open'};p.armsFront=false}
    else if(c<2.45){const v=(c-1.8)/.65,w=v*TAU*2;p.x=-66*ease(v);
      // quick shuffle away: small steps, arms tucked, still watching the bomb over his shoulder
      p.lL={x:-30-4*Math.sin(w),y:-11*Math.max(0,Math.sin(w)),b:6,r:-.04};p.lR={x:30-4*Math.sin(w),y:-11*Math.max(0,-Math.sin(w)),b:6,r:.04};p.y=-3*Math.abs(Math.sin(w));
      p.aL={x:-10,y:36+8*Math.sin(w),h:'fist'};p.aR={x:10,y:36-8*Math.sin(w),h:'fist'};p.lean=-.06*Math.sin(v*Math.PI);p.eye.lx=1;p.eye.ly=-.3;p.mouth={type:'grit'};p.tilt=.06}
    else if(c<2.8){p.x=-66+Math.sin(t*58)*.9;p.armsFront=true;const v=Math.min(1,(c-2.45)/.12);
      A(p,'aL',ease(v),-42,-80,'open',1.32);A(p,'aR',ease(v),42,-80,'open',1.32);p.eye.type='squeeze';p.mouth={type:'grit'};p.crouch=8*v;p.sy=1-.03*v;p.hy=3}
    else if(c<3.25){const v=(c-2.8)/.45;p.x=-66-12*Math.sin(v*Math.PI);p.y=-18*Math.sin(v*Math.PI);p.eye.small=1;p.mouth={type:'o'};p.brow.lift=10;p.ears=4*Math.sin(v*40);p.hy=-3;
      p.aL={x:-52,y:-26,h:'open'};p.aR={x:52,y:-26,h:'open'};p.lL.y=p.lR.y=-6*Math.sin(v*Math.PI);if(v>.85){p.sy=.94;p.crouch=6}}
    else{const v=(c-3.25)/1.35;
      if(v<.28){const cl=Math.abs(Math.sin(v/.28*Math.PI*2));p.x=-66;A(p,'aL',1,30-6*cl,8,'open');A(p,'aR',1,-30+6*cl,8,'open');p.eye.type='happy';p.mouth={type:'smile'};p.crouch=2*(1-v/.28)}
      else if(v<.75){const w=(v-.28)/.47;p.x=-66*(1-ease(w));steps(p,w*TAU*1.5,9);p.mouth={type:'grin'};p.brow.l=.18;p.brow.r=-.1;p.aL={x:-14,y:56+4*Math.sin(w*9),h:'fist'};p.aR={x:14,y:56-4*Math.sin(w*9),h:'fist'}}
      else{const w=(v-.75)/.25;p.mouth={type:'smirk'};p.aR=Object.assign({},hold);if(w>.25)p.bomb={at:'R',k:eob(Math.min(1,(w-.25)/.35))};p.eye.lx=.4*(1-w)}}
  }
  // the bomb's flight: an arc up and over, shrinking as it goes away from us, then two little bounces
  if(c>=.97&&c<2.8){const rl={x:38*tw+52,y:-232},f=(c-.97)/.55;
    if(f<1){p.fb={x:lerp(rl.x,BX,f),y:lerp(rl.y,BY,f)-Math.sin(f*Math.PI)*150*(1-.3*f),rot:f*7,k:lerp(1,.8,f)}}
    else{const bo=(c-1.52)/.4,h=bo<.55?Math.sin(bo/.55*Math.PI)*15:bo<1?Math.sin((bo-.55)/.45*Math.PI)*5:0,
      sq=bo<.08?1-bo/.08:bo>.5&&bo<.6?1-Math.abs(bo-.55)/.05:0;
      p.fb={x:BX+4*Math.min(1,bo),y:BY-h,rot:7+Math.min(1,bo)*.6,k:.78,land:1,sx:1+.18*sq,sy:1-.2*sq};
      if(!r.ev.land){r.ev.land=1;r.fx.add({k:'dust',x:BX-16,y:BY+12,vx:-50,vy:-10,r:10,life:.4,b:true});r.fx.add({k:'dust',x:BX+16,y:BY+12,vx:50,vy:-10,r:10,life:.4,b:true})}
      if(Math.random()<.3)r.fx.add({k:'spark',x:BX+15,y:BY-30,vx:(Math.random()-.5)*150,vy:-50-Math.random()*90,g:300,life:.35,b:true})}}
  if(c>=2.8&&c<3.6)p.boom={x:BX+4,y:BY-20,u:(c-2.8)/.8,b:true};
  if(c>=2.8&&!r.ev.b){r.ev.b=1;for(let i=0;i<9;i++){const a=i/9*TAU;r.fx.add({k:'smoke',x:BX+Math.cos(a)*30,y:BY-10+Math.sin(a)*20,vx:Math.cos(a)*70,vy:Math.sin(a)*40-30,r:22,c:'#E9E3D6',life:.8+Math.random()*.3,b:true})}}
 },
 stun(p,t,r){
  if(t<.3){const u=t/.3;p.flash=1-u;p.sy=.86+.14*u;p.sx=1.1-.1*u;p.eye.type='x';p.mouth={type:'o'};p.brow.lift=8;return}
  const u=t-.3,w=Math.sin(u*3.4);
  p.lean=.11*w;p.tilt=-.14*Math.sin(u*3.4+.7);p.hx=7*w;p.eye.type='spiral';p.mouth={type:'wavy'};p.stars=true;
  p.aL={x:-4+8*w,y:58,b:-6,h:'open'};p.aR={x:4+8*w,y:58,b:-6,h:'open'};p.lL.b=-6;p.lR.b=-6;p.lL.x=-26;p.lR.x=26;
  p.brow.l=p.brow.r=-.3;p.brow.lift=4;p.tail=u*.6;p.tailAmp=.5;p.sy=1+.02*Math.sin(u*6.8);
 },
 ko(p,t,r){
  const L=3.8,c=t%L,k=Math.floor(t/L);if(r.ev.c!==k)r.ev={c:k};
  if(c<.25){p.flash=1-c/.25;p.sy=.8;p.sx=1.15;p.eye.type='x';p.mouth={type:'o'};p.brow.lift=8}
  else if(c<.7){const u=(c-.25)/.45;p.sy=.8-.35*ease(u*2);p.sx=1.15+.2*ease(u*2);p.eye.type='x';p.mouth={type:'wavy'};p.alpha=u>.6?1-(u-.6)/.4:1;
    if(!r.ev.p){r.ev.p=1;for(let i=0;i<10;i++){const a=i/10*TAU;r.fx.add({k:'smoke',x:Math.cos(a)*40,y:-50+Math.sin(a)*30,vx:Math.cos(a)*60,vy:Math.sin(a)*40-40,r:26,c:'#E9E3D6',life:.6+Math.random()*.2})}}}
  else if(c<.9){p.alpha=0}
  else{const u=c-.9;p.ghost=true;p.alpha=Math.min(1,u*2.5)*.8*(c>L-.5?(L-c)/.5:1);p.y=-24-u*20;p.x=12*Math.sin(u*2);p.halo=true;
    p.eye.type='closed';p.mouth={type:'smile'};p.brow.lift=4;p.brow.l=p.brow.r=-.2;p.tilt=.08*Math.sin(u*2+.5);
    p.aL={x:-34,y:24+8*Math.sin(u*5),b:14,h:'open'};p.aR={x:30,y:-30+16*Math.sin(u*9),b:20,h:'open'}}
 },
 victory(p,t,r){
  const P=.95,u=(t%P)/P,k=Math.floor(t/P);
  p.eye.type='happy';p.mouth={type:'cheer'};p.brow.lift=7;p.brow.l=p.brow.r=-.1;p.tail=t*3;p.tailAmp=1.5;
  const up={x:-58,y:-42,h:k%2?'open':'fist'};
  if(u<.18){const v=u/.18;p.crouch=18*ease(v);p.aL={x:-30,y:30,b:20,h:'fist'};p.aR={x:30,y:30,b:20,h:'fist'}}
  else if(u<.68){const v=(u-.18)/.5;p.y=-74*Math.sin(v*Math.PI);p.crouch=18*Math.max(0,1-v*4);p.sy=1+.06*Math.max(0,1-v*2.2);
    p.aL=Object.assign({},up);p.aR=Object.assign({},up,{x:58});p.lL.y=p.lR.y=-12*Math.sin(v*Math.PI);p.lL.b=p.lR.b=12;p.ears=-3;
    if(v<.1&&!r.ev['j'+k]){r.ev['j'+k]=1;const cols=['#F2373F','#2F7BF5','#25B85A','#F7B917','#9145EA','#FF7A1C'];
      for(let i=0;i<14;i++)r.fx.add({k:'conf',x:(Math.random()-.5)*300,y:-330-Math.random()*60,vx:(Math.random()-.5)*60,vy:60+Math.random()*80,g:120,vr:(Math.random()-.5)*8,r:Math.random()*6,c:cols[i%6],life:2.2,b:Math.random()<.5})}}
  else if(u<.82){const v=(u-.68)/.14;p.crouch=16*Math.sin(v*Math.PI);p.aL={x:-36,y:-20,b:30,h:'fist'};p.aR={x:36,y:-20,b:30,h:'fist'};
    if(!r.ev['l'+k]){r.ev['l'+k]=1;r.fx.add({k:'dust',x:-34,y:-4,vx:-70,vy:-14,r:12,life:.45});r.fx.add({k:'dust',x:34,y:-4,vx:70,vy:-14,r:12,life:.45})}}
  else{p.aL={x:-30,y:10,b:24,h:'fist'};p.aR={x:30,y:10,b:24,h:'fist'}}
 },
 wave(p,t,r){ANIM.idle(p,t,r);p.bomb=null;const w=Math.sin(t*9);p.aR={x:74+10*w,y:-58+6*w*w,h:'open',st:1.55};p.armsFront=true;p.mouth={type:'grin'};p.brow.lift=5;p.brow.l=p.brow.r=0;p.tilt=.06+.015*w;p.x=1.5*w}
};

class Rig{
  constructor(cfg,o={}){this.cfg=cfg;this.anim=o.anim||'idle';this.t=Math.random()*4;this.turn=o.turn||0;this.view=o.view||(o.back?'back':'front');this.face=o.face||1;this.hold=!!o.hold;
    this.fx=new FX();this.ev={};this.look={x:0,y:0};this.lookT={x:0,y:0};this.blinkT=1+Math.random()*3;this.bl=-1;this.poke=-1;this.minPx=o.minPx||0;this.buf=null;this.lookIdle=4;this.speed=0;this.fid=!!o.fid;this.seed=Math.random()*8}
  set(a){if(a!==this.anim){this.anim=a;this.t=0;this.ev={};this.speed=0;this.blend=.3}}
  doPoke(){this.poke=0}
  playFid(i){if(this.anim!=='idle')this.set('idle');this.fidF={i,t0:this.t};this.ev={}}
  update(dt){this.t+=dt;this.fx.update(dt);this._dt=dt;if(this.blend>0)this.blend-=dt;
    this.blinkT-=dt;if(this.blinkT<0){this.bl=0;this.blinkT=1.8+Math.random()*3.5;if(Math.random()<.2)this.blinkT=.28}
    if(this.bl>=0){this.bl+=dt;if(this.bl>.17)this.bl=-1}
    if(this.poke>=0){this.poke+=dt;if(this.poke>.6)this.poke=-1}
    this.lookIdle-=dt;if(this.lookIdle<0&&!this.tracking){this.lookIdle=1.5+Math.random()*3;this.lookT={x:(Math.random()-.5)*1.6,y:(Math.random()-.5)*.8}}
    const k=Math.min(1,dt*10);this.look.x+=(this.lookT.x-this.look.x)*k;this.look.y+=(this.lookT.y-this.look.y)*k}
  pose(){const p=bp();p.eye.lx=this.look.x;p.eye.ly=this.look.y;p.tail=this.t;
    if(this.cfg.mouth)p.mouth={type:this.cfg.mouth};
    (ANIM[this.anim]||ANIM.idle)(p,this.t,this);
    if(this.bl>=0&&p.eye.type==='n'){p.eye.open*=Math.abs(Math.cos(this.bl/.17*Math.PI))}
    if(this.poke>=0&&(this.anim==='idle'||this.anim==='wave')){const u=this.poke/.6,s=Math.sin(u*Math.PI);p.y-=26*s;p.sy*=1+.06*s;p.eye.small=1;p.mouth={type:'o'};p.brow.lift=11;p.ears=3*Math.sin(u*30);p.eye.type='n';p.eye.open=1}
    return this.smooth(p)}
  smooth(p){const dt=Math.min(.05,this._dt||.016),bl=this.blend>0?2.4:1,sn=p.snap?.25:1,s=this.sm;
    const k=tau=>1-Math.exp(-dt/(tau*bl*sn));
    if(!s||this.lastView!==this.view){this.lastView=this.view;this.sm={b:{},aL:{},aR:{},lL:{},lR:{}};for(const f of SMB)this.sm.b[f]=p[f];for(const a of['aL','aR','lL','lR'])for(const f of(a[0]==='a'?SMA:SML))this.sm[a][f]=p[a][f]??(f==='st'?1:0);return p}
    const kb=k(.045),ka=k(.065),kl=k(p.snapL?.012:.022);
    for(const f of SMB){s.b[f]+=(p[f]-s.b[f])*kb;p[f]=s.b[f]}
    for(const a of['aL','aR']){const ox=s[a].x,oy=s[a].y,w=p.snap?40:this.blend>0?10:13,z=.88,n=dt>.02?3:1,h=dt/n,kf=1-Math.exp(-dt/(p.snap?.01:.05));
      for(const f of['x','y']){const fk='f'+f,vk='v'+f;if(s[a][fk]==null)s[a][fk]=s[a][f];s[a][fk]+=((p[a][f]??0)-s[a][fk])*kf;const tg=s[a][fk];s[a][vk]=s[a][vk]||0;
        for(let i=0;i<n;i++){s[a][vk]+=(w*w*(tg-s[a][f])-2*z*w*s[a][vk])*h;s[a][f]+=s[a][vk]*h}p[a][f]=s[a][f]}
      {const tg=p[a].st??1;s[a].st+=(tg-s[a].st)*ka;p[a].st=s[a].st}
      p[a].sp=Math.hypot(s[a].vx,s[a].vy);
      const cl=v=>Math.max(-22,Math.min(22,v)),tx=cl(-(s[a].x-ox)/dt*.045),ty=cl(-(s[a].y-oy)/dt*.045),kd=k(.08);
      s[a].dx=(s[a].dx||0)+(tx-(s[a].dx||0))*kd;s[a].dy=(s[a].dy||0)+(ty-(s[a].dy||0))*kd;p[a].dx=s[a].dx;p[a].dy=s[a].dy}
    for(const a of['lL','lR'])for(const f of SML){const v=p[a][f]||0;s[a][f]+=(v-s[a][f])*kl;p[a][f]=s[a][f]}
    return p}
}
const SMB=['x','y','sx','sy','lean','hx','hy','tilt','crouch'],SMA=['x','y','st'],SML=['x','y','r','b','hx','hip'];
function render(ctx,r,x,y,s){
  const p=r.pose(),cfg=r.cfg;CUR=r;CFG=cfg;T=performance.now()/1000;s*=cfg.size||1;PIT=r.pitch||0;
  if(p.depth){y-=p.depth*80*s;s*=1-.26*p.depth}
  const rv=(p.view||p.face!=null||p.turn!=null)?Object.assign(Object.create(r),{view:p.view||r.view,face:p.face??r.face,turn:p.turn??r.turn}):r;
  const mp=r.minPx||0;W=Math.max(6,mp/s);Wi=Math.max(3.4,mp*.62/s);LOD=s>.32?2:0;
  X=ctx;X.save();X.translate(x,y);X.scale(s,s);
  const lift=Math.max(0,-p.y);if(!p.ghost&&p.alpha>0){X.globalAlpha=.2*Math.max(.35,1-lift/140);E(p.x,2,(rv.view==='side'?48:62)*(1-lift/400),11);X.fillStyle='#2A1810';X.fill();X.globalAlpha=1}
  // things behind the monkey
  if(p.boom&&p.boom.b)boom(p.boom.x,p.boom.y,p.boom.u,100);
  r.fx.draw(true);
  // fast turns leave a few soft swish lines round the body, the way a cartoon spin smears
  if(p.yaw!=null&&r._py!=null&&r._dt>0){const w=wrapA(p.yaw-r._py)/r._dt,al=Math.max(0,Math.min(.5,(Math.abs(w)-3.5)/9));
    if(al>0&&!GH){X.save();X.globalAlpha=al;X.lineCap='round';const d=Math.sign(w);for(const[hy,rw,ph]of[[-62,64,0],[-150,74,.7],[-236,96,1.4]]){const a0=-Math.PI/2+d*(.6+ph*.2);X.beginPath();X.ellipse(p.x,hy+p.y,rw,16,0,a0,a0+d*2.2,d<0);st(5,'#FFFFFF')}X.restore()}}
  r._py=p.yaw??null;
  if(p.fp)for(const q of p.fp)if(q.b)freeProp(q,p.x);
  if(p.fb){if(p.fb.land){X.globalAlpha=.2;E(p.fb.x,p.fb.y+17,15,5);X.fillStyle='#2A1810';X.fill();X.globalAlpha=1}X.save();X.translate(p.fb.x,p.fb.y+22*p.fb.k);X.scale(p.fb.k*(p.fb.sx||1),p.fb.k*(p.fb.sy||1));bomb(0,-22,22,T,true,p.fb.rot);X.restore()}
  X.restore();
  if(p.alpha<1||p.flash>0){
    if(p.alpha>0){const m=ctx.getTransform(),k=m.a*s,bw=Math.ceil(360*k),bh=Math.ceil(430*k);
      if(!r.buf)r.buf=document.createElement('canvas');const b=r.buf;if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh}
      const bx=b.getContext('2d');bx.setTransform(1,0,0,1,0,0);bx.clearRect(0,0,bw,bh);bx.setTransform(k,0,0,k,180*k,395*k);
      X=bx;GH=p.ghost;drawRig(p,cfg,rv);GH=false;
      if(p.flash>0){bx.setTransform(1,0,0,1,0,0);bx.globalCompositeOperation='source-atop';bx.fillStyle=`rgba(255,255,255,${p.flash})`;bx.fillRect(0,0,bw,bh);bx.globalCompositeOperation='source-over'}
      ctx.save();ctx.globalAlpha=p.alpha;ctx.drawImage(b,x-180*s,y-395*s,bw/k*s,bh/k*s);ctx.restore()}
  } else {X=ctx;X.save();X.translate(x,y);X.scale(s,s);drawRig(p,cfg,rv);X.restore()}
  X=ctx;X.save();X.translate(x,y);X.scale(s,s);
  if(p.gb)bomb(p.gb.x,p.gb.y,22,T,true,0);
  if(p.boom&&!p.boom.b)boom(p.boom.x,p.boom.y,p.boom.u,100);
  if(p.fp)for(const q of p.fp)if(!q.b)freeProp(q,p.x);
  r.fx.draw(false);X.restore();PIT=0;
}
function drawBomb(ctx,x,y,s,spark=true){X=ctx;W=Math.max(6,1.8/s);Wi=3.4;LOD=s>.32?2:0;T=performance.now()/1000;X.save();X.translate(x,y);X.scale(s,s);bomb(0,0,22,T,spark);X.restore()}
return{SPECIES,ORDER,TEAMS,OPT,make,Rig,render,drawBomb,dk,lt,mix,FID,ANIM,H:{A,KF,ease,lerp,steps,eob,bump,spinView,TAU}};
})();
