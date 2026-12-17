'use strict';
const $=id=>document.getElementById(id), ctx=$('track').getContext('2d');
const crew=[
 ['Bobby','Fast recovery','#22f2d8','Recovers speed faster after hitting an obstacle.'],
 ['Ethan','High jump','#58bdff','Stays airborne longer on each jump.'],
 ['Scott','Long boost','#ff783c','Gets longer turbo from pads and clean obstacle jumps.'],
 ['Stephen','Quick carve','#c993ff','Switches lanes almost twice as fast.']
];

const art=new Image();art.src='riders.webp';
const views=['bay','pier','midnight'].map(v=>{let img=new Image();img.src=v+'.webp';return img});
let pick=2,level=0,mode='home',muted=false,audio,master,clock,elapsed,player,group,objects,particles,signTime,flash,lastBeat,finishWait;
function read(k){try{return localStorage.getItem('cr1'+k)}catch{}}
function save(k,v){try{localStorage.setItem('cr1'+k,v)}catch{}}
muted=read('mute')==='1';
function music(){
 if(muted||document.hidden||(!trackFailed&&!trackAudio.paused))return;
 let n=Math.floor(elapsed*8);if(n===lastBeat)return;lastBeat=n;
 let root=[110,87.31,130.81,98.0][(n>>4)%4];
 if(n%4===0)tone(145,.17,'sine',.37,36);
 if(n%2===0)tone(root*(n%8===6?1:.5),.23,'triangle',.43);
 if(n%4===2)tone(3800,.045,'square',.035,250);
 if(n%16===0||n%16===7||n%16===10)for(let f of [1,1.5,2])tone(root*f*2,.27,'sawtooth',.034);
 if(n%8===3||n%8===6||n%16===13)tone(root*[3,4,6,4,8,6,4,3][(n>>1)%8],.19,'triangle',.105);
}
soundLabels();$('sound').onclick=toggle;$('test').onclick=testSound;
function face(i){return '<span class="face" style="--px:'+(i%2*100)+'%;--py:'+(i>>1)*100+'%"></span>'}
crew.forEach(([name,perk,c],i)=>{
 let el=document.createElement('button');el.className='card';el.style.setProperty('--accent',c);
 el.innerHTML=face(i)+'<span class="tag"><span class="name">'+name+'</span><span class="ability">'+perk+'</span></span>';
 el.onclick=()=>choose(i);$('cards').append(el);
 let pin=document.createElement('div');pin.className='pin';pin.style.background=c;pin.id='pin'+i;$('progress').append(pin);
});
function choose(i,silent=false){
 pick=(i+4)%4;
 [...$('cards').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===pick));
 if(!silent){wake();tone(330+pick*90,.12,'square',.13,630+pick*90)}
}
choose(pick,true);
function panel(html,actions){
 $('content').innerHTML=html;
 for(let [id,fn] of Object.entries(actions))$(id).onclick=fn;
 if(!$('panel').open)$('panel').showModal();
 $('panel').scrollTop=0;
}
const close=()=>$('panel').close();
$('help').onclick=()=>{endTest();panel('<h2>How to play</h2><p class="hint">First across the line wins. Your board accelerates automatically.</p>'+
 '<div class="info"><b>Steer</b><span>Swipe vertically or use Up and Down. Choose a lane before the obstacle.</span></div>'+
 '<div class="info"><b>Jump</b><span>Tap Jump or Space. Clear a hazard for the same turbo as a yellow pad. Teal ramps launch you.</span></div>'+
 '<div class="info"><b>Flip</b><span>Press again in the air over a hazard or ramp. Time it at the peak for extra charge.</span></div>'+
 '<div class="info"><b>Rush</b><span>Chain rings, clears and flips. When full, tap Rush or press Shift to blast through anything. Dodge tall red walls without Rush.</span></div>'+
 '<div class="info"><b>Fuse Rail</b><span>Ride onto pink rails. Jump on green to clear the red gate for full Rush and 1,500 style. Steer off early to bail.</span></div>'+
 '<div class="info"><b>Gear</b><span>Blue shields absorb a hit. Pink magnets collect rings in nearby lanes for eight seconds.</span></div>'+
 '<div class="info"><b>Kraken</b><span>Jump or Rush through five tentacles to sink the Kraken and refill Rush. The unmarked lane is safe.</span></div>'+
 '<div class="info"><b>Coast Cup</b><span>Earn 10, 6, 3 or 1 point per race. Total time breaks ties.</span></div>'+
 '<div class="info"><b>'+crew[pick][0]+'</b><span>'+crew[pick][3]+'</span></div><button class="primary" id="back">Got it</button>',{back:close})};
function home(){cup=null;chase=null;stopMusic();close();mode='home';$('home').hidden=false;$('race').hidden=true;level=0;choose(pick,true)}
let prev;
function pause(){
 if(net)return onlineMenu();
 if(!['run','count'].includes(mode))return;
 prev=mode;mode='pause';stopMusic();panel('<h2>Paused</h2><p>Tap Jump twice to flip over a hazard. Rings and clean jumps charge Rush. Use Shift or tap Rush to smash through obstacles.</p><button class="primary" id="resume">Resume</button><button class="minor" id="mute">'+sound()+'</button><button class="minor" id="again">Restart</button><br><button class="minor" id="exit">Choose rider</button>',{resume,exit:home,mute:toggle,again:()=>start(level)});
}
function resume(){startMusic();close();mode=prev;last=performance.now()}
$('pause').onclick=pause;
$('panel').oncancel=e=>{e.preventDefault();if(net){if(mode==='run'||mode==='count')close();return}if(mode==='pause')resume();else if(mode==='home')close();else home()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!net)pause()});
function time(t){let f=Math.floor(t*100+.00001);return Math.floor(f/6000)+':'+String(Math.floor(f/100)%60).padStart(2,0)+'.'+String(f%100).padStart(2,0)}
function results(){
 mode='end';stopMusic();if(chase)chaseResults();else finishSolo();
}
const order=()=>group.slice().sort((a,b)=>a.done&&b.done?a.done-b.done||a.i-b.i:b.x-a.x||a.i-b.i);
function say(t,ttl=.85,small=true){
 $('message').classList.toggle('small',small);$('message').textContent=t;signTime=ttl;
}
function raceStats(r,track){
 const old=Number(read('style'+track))||0;
 if(r.style>old)save('style'+track,r.style);
 return (track===3?'<p class="outcome">'+(r.strikes>=KRAKEN_HP?'Kraken defeated &nbsp; / &nbsp; 5,000 bonus style':r.strikes+' of 5 Kraken hits')+'</p>':r.fuses?'<p class="outcome">Fuse Rails cleared &nbsp; '+r.fuses+' &nbsp; / &nbsp; +'+(1500*r.fuses)+' style</p>':'')+'<div class="stats"><span><b>'+r.clears+'</b>Clears</span><span><b>'+r.flips+'</b>'+(r.flips===1?'Flip':'Flips')+'</span><span><b>'+r.peak+'x</b>Top combo</span><span><b>'+r.smashes+'</b>'+(r.smashes===1?'Smash':'Smashes')+'</span><span><b>'+r.style+'</b>'+(r.style>old?'Best style':'Style')+'</span></div>';
}
function start(num){
 if(chase&&chase.route.day!==dailyRoute().day){home();chaseMenu();return}
 startMusic();close();level=num;mode='count';clock=-2.4;elapsed=0;finishWait=0;particles=[];objects=chase?chase.layout:generate(level,Math.random()*4294967296);flash=0;lastBeat=-1;
 $('pause').textContent='Pause';crew.forEach((_,i)=>$('pin'+i).hidden=false);
 let lanes=[0,1,3];let skill=[.53,.75,.65].sort(()=>Math.random()-.5);
 group=crew.map((c,i)=>{
  let l=i===pick?2:lanes.shift();
  return {...newRider(i),x:[-1.2,-5,0,-4][l],l,goal:l,skill:i===pick?1:skill.pop()+level*.048,drift:Math.random()*6};
 });
 player=group[pick];player.x=0;
 if(chase){
  resetChase(chase);group=[player];
  crew.forEach((_,i)=>$('pin'+i).hidden=i!==pick);
 }
 $('home').hidden=true;$('race').hidden=false;
 $('course').textContent=courses[level][0];
 group.forEach(r=>{let pin=$('pin'+r.i);pin.style.zIndex=r===player?5:1;pin.style.background=r===player?'#ffdf21':crew[r.i][2]});
 say('3',1,false);tone(440,.17,'square',.14);last=performance.now();size();hud();draw();
}
$('start').onclick=soloMenu;
function command(k){
 if(mode!=='run'||player.done)return;
 const key={up:-1,down:1,jump:0,rush:2}[k];
 const outcome=handleInput(player,key);
 if(!outcome)return;
 if(net)queueMove(key);else if(chase)chase.events.push([player.tick,key]);
 if(outcome==='turn')tone(300,.07,'triangle',.2,k==='up'?520:150);
 if(outcome==='jump'){
  tone(250,.21,'triangle',.54,900);burst(player,'#d8e6f5',4);
 }
 if(outcome==='flip')tone(560,.23,'triangle',.48,1350);
 if(outcome==='rush'){
  say('Coast Rush!',.82);burst(player,'#4dfff0',26);
  tone(80,.72,'sawtooth',.28,430);tone(340,.47,'triangle',.44,1240);
 }
}
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();command(b.dataset.key)};
 b.onclick=e=>{if(!e.detail)command(b.dataset.key)};
});
let swipe;
$('track').onpointerdown=e=>{swipe=[e.clientY,e.pointerId];$('track').setPointerCapture(e.pointerId)};
$('track').onpointermove=e=>{if(swipe&&e.pointerId===swipe[1]&&Math.abs(e.clientY-swipe[0])>30){command(e.clientY<swipe[0]?'up':'down');swipe[0]=e.clientY}};
$('track').onpointerup=$('track').onpointercancel=()=>swipe=null;
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 let k=e.code;
 if($('panel').open){if(mode==='pause'&&k==='KeyP')resume();return}
 if(mode==='home'){
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(k)){
 e.preventDefault();choose(pick+({ArrowRight:1,ArrowLeft:-1,ArrowUp:-2,ArrowDown:2}[k]));$('cards').children[pick].focus()}
 if(k==='Enter'&&![$('help'),$('sound'),$('test'),$('online')].includes(document.activeElement)){e.preventDefault();soloMenu()}
 return;
 }
 let action={ArrowUp:'up',ArrowDown:'down',KeyW:'up',KeyS:'down',Space:'jump',ShiftLeft:'rush',ShiftRight:'rush',KeyR:'rush'}[k];
 if(action||['Escape','KeyP','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(action)command(action);
 if(k==='Escape'||k==='KeyP')pause();
});

function burst(r,color,n){
 for(let i=0;i<n;i++)particles.push({x:r.x,l:r.l,y:0,dx:Math.random()*10-6,dy:Math.random()*2+.4,t:.3+Math.random()*.35,color:i%2?color:'#fffad5'});
}
function raceEffect(kind){
 const r=player;
 switch(kind){
 case 'grind':say('Fuse Rail!',.46);tone(185,.28,'triangle',.42,622);break;
 case 'signal':tone(932,.13,'triangle',.44,1397);break;
 case 'ignite':
  burst(r,'#ff61ae',31);say('Full Rush! +1500',1.03);
  [466,698,932,1175,1397].forEach((f,i)=>tone(f,.29,'triangle',.34,f*1.08,i*.084));break;
 case 'hit':flash=.22;burst(r,'#ff4915',20);say('Wipeout!',.55);tone(139,.32,'sawtooth',.34,28);break;
 case 'clear':case 'boost':burst(r,'#ffce16',14);say(kind==='clear'?'Jump turbo!':'Turbo!',.46);tone(180,.42,'sawtooth',.15,900);break;
 case 'land':burst(r,'#eacabd',5);tone(115,.095,'sine',.44,44);break;
 case 'ramp':burst(r,'#17f9da',12);tone(180,.29,'triangle',.45,700);break;
 case 'ring':burst(r,'#1efada',7);tone(660+[0,165,330,660][r.combo%4],.2,'triangle',.46);break;
 case 'shield':case 'magnet':
  burst(r,kind==='shield'?'#82c7ff':'#ff56b0',16);
  say(kind==='shield'?'Shield up!':'Ring magnet!',.68);tone(430,.28,'sine',.65,1250);break;
 case 'save':burst(r,'#8bcaff',30);say('Shield save!',.56);tone(890,.3,'triangle',.45,195);break;
 case 'strike':burst(r,'#ff6065',22);say('Kraken hit!  '+r.strikes+' / 5',.75);tone(164,.26,'sawtooth',.23,45);break;
 case 'defeat':
  burst(r,'#fee214',70);say('Kraken down!',1.42);
  [220,330,440,554,660,880].forEach((f,i)=>tone(f,.39,'triangle',.47,f*1.1,i*.1));break;
 case 'flip':case 'perfect':
  burst(r,'#fff122',18);if(!r.fireworkTick||r.tick-r.fireworkTick>55)say(kind==='perfect'?'Perfect flip!':'Backflip!',.7);
  [523,659,784].forEach((f,i)=>tone(f,.17,'triangle',.38,f*1.17,.065*i));break;
 case 'ready':say('Rush ready!',.82);[523,784,1046].forEach((f,i)=>tone(f,.28,'square',.1,f,.09*i));break;
 case 'smash':burst(r,'#2afff5',24);tone(210,.18,'square',.22,50);say('Smash!',.42);break;
 }
}
function step(r,dt,silent){
 if(r.done)return;
 const target=Math.floor(elapsed*hz);
 if(chase)return advanceChase(chase,r,target,silent?null:raceEffect);
 if(r===player)return advance(r,target,objects,level,silent?null:raceEffect);
 if(target<=r.tick)return;
 const gap=player.x-r.x;
 let pace=.978+level*.009+.024*Math.sin(elapsed*.71+r.drift);
 if(courses[level][1]-r.x>130)pace+=clamp((gap-5)/82,-.095,.21);
 driveRival(r,objects,level);
 advance(r,target,objects,level,null,pace);
}
function update(dt){
 if(signTime>0&&(signTime-=dt)<=0)$('message').textContent='';
 if(mode==='count'){
  let p=Math.ceil(-clock/.8);clock+=dt;
  if(clock>=0){mode='run';say('Go!',.65,false);tone(880,.34,'square',.16)}
  else if(Math.ceil(-clock/.8)!==p){say(Math.ceil(-clock/.8),1,false);tone(440,.17,'square',.14)}
  return;
 }
 if(player.done){
  if((finishWait+=dt)>1.05){
   while(group.some(r=>!r.done)&&elapsed<240){elapsed+=1/90;group.forEach(r=>step(r,1/90,true))}
   results();
  }
  return;
 }
 elapsed+=dt;music();flash-=dt;
 group.forEach(r=>step(r,dt,false));
 for(let p of particles){p.y+=p.dy*dt;p.dy-=dt*5;p.x+=p.dx*dt;p.t-=dt}
 particles=particles.filter(p=>p.t>0);
 if(player.done){say('Finish!',1.2,false);tone(660,.4);burst(player,'#ffe000',60)}
}
function setHudText(id,text){
 const el=$(id);if(el.textContent!==text)el.textContent=text;
}
function hud(){
 const r=player;
 const fuel=r.rush?r.rush/2.65*100:r.energy;
 $('fuel').style.width=fuel+'%';
 $('rush').className=r.rush?'active':r.energy===100?'ready':'';
 setHudText('rushLabel',r.rush?'Rushing':r.energy===100?'Rush!':'Rush '+r.energy+'%');
 $('rush').disabled=!!r.rush||r.energy<100;
 const signal=jumpCue(r);
 $('jump').classList.toggle('signal',signal);
 setHudText('jump',trickOpen(r)?'Flip':signal?'Jump!':'Jump');
 $('jump').classList.toggle('peak',!!trickOpen(r)&&atPeak(r));
 $('combo').hidden=r.combo<2||!!r.done;
 if(r.combo>=2)setHudText('combo',r.combo+'x combo  /  '+r.style);
 let tip='';
 if(mode==='run'&&!r.done&&signTime<=0){
  if(onWire(r))tip=signal?'Jump now!':'Jump when the button turns green';
  else if(objects.some(o=>o.type===FUSE&&o.x-r.x>0&&o.x-r.x<37))tip='Ride the pink rail or take the rings';
  else if(level===3&&r.strikes<KRAKEN_HP&&objects.some(a=>a.type===TENTACLE&&a.x-r.x>2&&a.x-r.x<42))tip='Jump or Rush the pink lanes';
  else if(r.rush)tip='Smash through barriers';
  else if(trickOpen(r)&&(r.ramp||r.cleared))tip=atPeak(r)?'Flip now!':'Tap Jump again to flip';
  else if(!r.rushes&&r.energy===100)tip='Rush is ready';
  else if(r.x<27)tip=['Clear a hazard for turbo','Watch for rolling barrels','Dodge red walls or use Rush','Hit five tentacles to sink it'][level];
  else if(r.x>32&&r.x<61)tip='Teal ramps launch you';
  else if(r.x>85&&r.x<124&&!r.flips)tip='Jump twice to flip over hazards';
  else if(r.x>109&&r.x<136)tip='Blue shield or pink magnet';
  else if(r.x>140&&r.x<186&&level!==3)tip='Collect rings to charge Rush';
  else if(r.x>courses[level][1]-105)tip='Final stretch';
 }
 $('coach').hidden=!tip;setHudText('coach',tip);

 const gear=[r.shield?'Shield':'',r.magnet?'Magnet '+Math.ceil(r.magnet)+'s':''].filter(Boolean).join('  /  ');
 $('gear').hidden=!gear;setHudText('gear',gear);
 $('boss').hidden=level!==3;
 if(level===3)setHudText('boss',r.strikes>=KRAKEN_HP?'Kraken down':'Kraken  '+r.strikes+' / '+KRAKEN_HP);
 let len=courses[level][1],d=Math.max(0,len-Math.floor(player.x));
 $('standing').classList.toggle('chasing',!!chase);
 $('ghostPin').hidden=$('delta').hidden=!chase;
 if(chase)chaseHUD(chase,r);
 else {$('rank').className='';$('rank').textContent=['1st','2nd','3rd','4th'][order().indexOf(player)];}
 $('timer').textContent=time(player.done||elapsed);$('distance').textContent=d+' m';
 $('fill').style.width=100*(1-d/len)+'%';
 for(let r of group)$('pin'+r.i).style.left=clamp(r.x/len*100,0,100)+'%';
}
let W,H,topY,road,laneH,unit,anchor,ratio,dpr,last=performance.now();
function size(){
 let c=$('track');W=c.clientWidth;H=c.clientHeight;if(!W)return;
 dpr=Math.min(devicePixelRatio||1,2);c.width=W*dpr;c.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 ratio=W/H;topY=H*(ratio<1?.42:.395);road=H*(ratio<1?.405:.46);laneH=road/4;
 unit=Math.min(W/39,H/28);anchor=W*.235;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function poly(c,...p){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fill()}
function oval(x,y,w,h,c){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function label(msg,x,y,s,c,ink='#101126'){
 ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.1,1,0,0);
 ctx.font=s+'px Bar';ctx.textBaseline='middle';ctx.textAlign='center';let w=ctx.measureText(msg).width+s*.86;
 rect(-w/2-2,-s*.63-2,w+4,s*1.28+4,'#101126');rect(-w/2,-s*.63,w,s*1.28,c);ctx.fillStyle=ink;ctx.fillText(msg,0,0);ctx.restore();
}
const lineY=l=>topY+laneH*(l+.71),pos=x=>anchor+(x-player.x)*unit;
function scenery(){
 let back=views[Math.min(level,2)],bay=back.naturalWidth?back:views[0];
 let h=topY,w=Math.max(h*3,W*1.17),x=-(w-W)*(.08+.89*player.x/courses[level][1]);
 rect(0,0,W,h,'#f48a62');
 if(bay.naturalWidth){
  if(ratio<1)w=h*3;
  ctx.drawImage(bay,x,0,w,h);
 }
 let u=Math.min(laneH/75,W/560);
 for(let k=Math.floor(player.x/23)-1;k<player.x/23+W/(unit*16)+2;k++){
 let px=anchor+(k*23-player.x)*unit*.71;
 if(level>=2||k%3===0||px<0||px>W+45)continue;
 ctx.save();ctx.translate(px,h);ctx.scale(u*(k%2===0?1:-1),u*(k%2===0?1.1:.86));
 poly('#211936',-9,0,0,-90,16,-157,22,-157,13,-82,10,0);
 poly('#f78455',-9,0,0,-90,16,-157,5,-90,-5,0);
 ctx.translate(19,-150);
 for(let i=0;i<14;i++){ctx.save();ctx.scale(i%2?-1:1,1);ctx.rotate(Math.floor(i/2)*.337-1.14+Math.sin(i*7)*.166);let L=50+Math.sin(i*3.7)*14+Math.sin(i*.24)*23;
 ctx.fillStyle=i%2?'#171735':'#292048';ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(L*.57,-40,L,14);
 for(let j=9;j>0;j--){let t=j/10,yy=-58*t*(1-t)+13*t*t;
 ctx.lineTo(L*t,yy+9);ctx.lineTo(L*t-3,yy+3);ctx.lineTo(L*t-4,yy+8)}
 ctx.fill();ctx.restore()}
 ctx.restore();
 }
 if(level===3)kraken();
 let b=topY+road;
 const asphalt=ctx.createLinearGradient(0,h,0,b);
 asphalt.addColorStop(0,level===3?'#274a65':level===2?'#21205a':level===1?'#793c61':'#584660');asphalt.addColorStop(1,level===3?'#10142d':level===2?'#101231':level===1?'#442342':'#303046');
 rect(0,h,W,road,asphalt);rect(0,b,W,H-b,'#101126');
 let shift=player.x*unit;
 for(let xx=-(shift%(unit*6));xx<W;xx+=unit*6){
 rect(xx,h-u*20,7*u,21*u,'#18162c');rect(xx,h-u*20,3*u,20*u,'#ae6670');
 rect(xx,h,unit*3,5*u,'#ff653c');rect(xx+unit*3,h,unit*3+1,5*u,'#ffdecc');
 rect(xx,b-5*u,unit*3,5*u,'#ff653c');rect(xx+unit*3,b-5*u,unit*3+1,5*u,'#ffdecc');
 for(let l=1;l<4;l++)rect(xx,h+laneH*l,unit*2.9,Math.max(2,u*3),'#fff1d18a');
 }
 rect(0,h-23*u,W,12*u,'#251d38');rect(0,h-23*u,W,3*u,'#fff3b1');rect(0,h-20*u,W,5*u,'#dd8782');
 rect(0,h+8*u,W,3*u,'#ffb82a');rect(0,b-11*u,W,3*u,'#ffb82a');
 for(let j=1;j<70;j++)rect(((j*1037-shift)%(W+90)+W+90)%(W+90)-90,h+((j*273.7)%road),j%5*14+5,1.7,j%2?'#ffc09921':'#130b251c');
 if(level===2){
  for(let l=0;l<=4;l++)rect(0,h+laneH*l-1,W,3,l%2?'#5bf6ff66':'#fc4ddd70');
  for(let a=0;a<2;a++)rect(0,h-20*u+a*10*u,W,2,a?'#52f7ff':'#ff71d9');
 }
 if(player.boost>0||player.rush){
 for(let j=0;j<20;j++)rect(W-((elapsed*W*1.45+j*783)%(W+130)),(j*113)%b,40+(j%6)*25,2,'#fff7b755');
 }
 for(let m=250;m<courses[level][1]-65;m+=250){
 let x=pos(m);if(x< -100||x>W+100)continue;
 rect(x-2,h-60*u,4,50*u,'#18162c');label(m+' M',x,h-52*u,Math.max(14,18*u),'#91f5df');
 }
 for(let m of [0,courses[level][1]]){
 let x=pos(m);if(x< -90||x>W+90)continue;
 let z=Math.min(unit*.75,laneH/5);for(let j=0;j<road/z-1;j++)for(let i=0;i<3;i++)rect(x+z*(i-1.5),h+j*z,z+.6,z+.6,(j+i)%2?'#171631':'#fffad7');
 if(m)label('FINISH',x,h-laneH*.62,Math.max(19,25*u),'#ffda11');
 }
}
function obstacle(a){
 let x=pos(a.x),y=lineY(gateLane(a,player.tick));
 if(x< -100||x>W+100)return;
 let u=Math.min(unit/16,laneH/54);
 ctx.save();ctx.translate(x,y);ctx.scale(u,u);
 if(a.type>=RING){
  drawSpecial(a,u);ctx.restore();return;
 }
 if(!a.type){
 ctx.transform(1,0,-.26,1,0,0);
 rect(-36,-20,72,38,'#ffdb2180');rect(-34,-18,68,34,'#2a1b29');rect(-32,-16,64,30,'#ff8b00');rect(-31,-14,62,26,'#ffe832');
 for(let j=-26;j<21;j+=17)poly('#231832',j,-12,j+9,-12,j+19,-1,j+9,10,j,10,j+10,-1);
 rect(-32,-18,64,3,'#fffeba');
 }else{
 oval(-6,1,25,6,'#13132d99');
 if(a.type===1){
 rect(-17,-5,34,9,'#1d152e');rect(-15,-4,30,5,'#ff471e');
 poly('#24152a',-14,-4,-4,-38,4,-38,14,-4);
 poly('#ff4914',-11,-5,-2,-36,2,-36,11,-5);poly('#ffad2d',-11,-5,-2,-36,-4,-5);
 poly('#fff',-6,-22,6,-22,8,-16,-8,-16);poly('#fff',-9,-11,9,-11,10,-7,-10,-7);
 }else{
 for(let k of [-17,13]){rect(k,-37,6,38,'#151229');rect(k+1,-36,2,32,'#ffae4a');rect(k-4,-3,14,6,'#191429')}
 rect(-26,-36,52,26,'#221629');rect(-24,-34,48,21,'#ff5628');
 for(let k=-24;k<15;k+=16)poly('#fff2c6',k,-13,k+9,-34,k+16,-34,k+7,-13);
 rect(-24,-34,48,3,'#ffcf74');
 }
 }
 ctx.restore();
}
function rider(r){
 let x=pos(r.x),y=lineY(r.l),a=height(r),me=r===player;
 let s=Math.min(laneH*(net?1.04:1.36),unit*6.65)*(me?1.04:.94);
 if(x< -s||x>W+s)return;
 oval(x,y,s*.47,s*.08,'#120e28aa');
 if(me)oval(x,y+1,s*.39,s*.05,'#ffe32b');
 y-=wireLift(r);
 if(onWire(r))fuseSparks(r,x,y,s);
 y-=a*laneH*(r.ramp?1.43:r.i===1?1.04:.83);
 if(r.shield||r.magnet)powerField(r,x,y,s);
 if(r.rush){
  for(let j=0;j<8;j++){
   const yy=y-s*(.08+j*.1);
   poly(j%2?'#28fff297':'#dfffffb0',x,yy,x-s*(1.05+Math.sin(elapsed*32+j)*.37),yy+s*.1,x,yy+s*.11);
  }
  ctx.strokeStyle='#63fff1';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y-s*.5,s*.59,s*.6,0,0,Math.PI*2);ctx.stroke();
 }
 if(r.boost>0&&!r.rush)for(let j=0;j<7;j++){
 let oy=y-s*(.04+j*.037),len=s*(.74+.4*Math.sin(elapsed*24+j));
 poly(j%2?'#fff5aa':'#ff991c',x-s*.11,oy,x-len,oy+s*.02,x-s*.1,oy+s*.06);
 }
 ctx.save();ctx.translate(x,y+Math.sin(elapsed*17+r.i)*1.3);
 if(r.trick&&r.spin){
  ctx.translate(0,-s*.5);ctx.rotate(-Math.PI*2*(1-r.air/r.spin));ctx.translate(0,s*.5);
 }
 ctx.rotate(r.hit>0?-.16*Math.sin(r.hit*28):r.air>0?-.24*Math.sin(r.air/r.jump*Math.PI*2):r.boost>0?.06:(r.goal-r.l)*.09);
 if(r.land>0)ctx.scale(1.04,1-r.land*.58);
 if(!me&&Math.abs(x-anchor)<s*.77&&Math.abs(player.l-r.l)<.68)ctx.globalAlpha=.55;
 if(art.naturalWidth)ctx.drawImage(art,r.i%2*627+2,(r.i>>1)*627+2,622,623,-s*.47,-s,s,s);
 ctx.restore();
 if(net&&!me&&Math.abs(x-anchor)>s*.72)label(crew[r.i][0].toUpperCase(),x,y-s-10,clamp(s*.13,12,18),crew[r.i][2]);
 if(me){
 let yy=y-s-17;let fs=clamp(s*.185,14,24);
 if(net&&group.some(o=>o!==r&&Math.abs(pos(o.x)-x)<s*.8&&Math.abs(o.l-r.l+1)<.7)){
  label('YOU',x-s*.68,y-s*.53,fs,'#ffdf24');return
 }
 poly('#ffdf24',x-6,yy+fs*.49,x+6,yy+fs*.49,x,yy+fs*.49+7);
 label('YOU',x,yy,fs,'#ffdf24');
 }
}
function draw(){
 if(!W)return;
 scenery();fireworks(player);paintAlerts();
 for(let i=0;i<4;i++){
  for(const a of objects){
   if(a.x<player.x-FUSE_LENGTH-5||a.x>player.x+W/unit+5||Math.round(gateLane(a,player.tick))!==i)continue;
   if(a.type===FUSE)drawWire(a);
   else if(a.type===GATE)drawFuseGate(a);
   else if(a.x>=player.x-5)obstacle(a);
  }
  if(chase&&Math.round(chase.ghost.l)===i)drawGhost(chase);
  for(let r of group)if(r!==player&&Math.round(r.l)===i)rider(r);
 }
 rider(player);
 for(let p of particles)rect(pos(p.x),lineY(p.l)-p.y*laneH,unit*.29,unit*.15,p.color);
 if(player.rush){
  const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'#22fbd659');g.addColorStop(.15,'#22fbd600');g.addColorStop(.87,'#22fbd600');g.addColorStop(1,'#22fbd638');
  rect(0,0,W,topY+road,g);
 }
 if(flash>0)rect(0,0,W,H,'rgba(255,60,32,'+flash+')');
}
function frame(t){
 let dt=Math.min((t-last)*.001,.09);last=t;
 if(mode==='run'||mode==='count'){
 if(net)onlineFrame(dt);else while(dt>0&&(mode==='run'||mode==='count')){let d=Math.min(dt,1/90);update(d);dt-=d}
 if(mode!=='end'){draw();hud()}
 }
 requestAnimationFrame(frame);
}
window.addEventListener('resize',()=>{if(player&&!$('race').hidden){size();draw()}});
requestAnimationFrame(frame);
function drawSpecial(a,u){
 const ink='#141430';
 if(a.type===MAGNET||a.type===SHIELD){if(a.x>player.x+1)pickup(a);return}
 if(a.type===TENTACLE&&player.strikes<KRAKEN_HP){tentacle(a);return}
 if(a.type===RING||a.type===TENTACLE){
  if(player.x>=a.x-.4&&Math.abs(player.l-a.l)<(player.magnet?1.52:.55))return;
  oval(0,2,14,4,'#17143499');
  if(player.magnet&&a.x>player.x&&a.x-player.x<6&&Math.abs(a.l-player.l)<=1.51){
   ctx.translate(0,(lineY(player.l)-lineY(a.l))*(1-(a.x-player.x)/6));
  }
  ctx.translate(0,-17+3*Math.sin(elapsed*6+a.x));
  ctx.scale(.83+.17*Math.cos(elapsed*6+a.x),1);
  for(const [color,width] of [[ink,14],['#009ea7',10],['#52ffe9',7],['#e7ffff',2]]){
   ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
 }else if(a.type===RAMP){
  poly(ink,-55,4,12,-29,33,-29,33,6,-55,6);
  poly('#0c6f8d',-40,2,12,-23,28,-23,28,2);
  poly('#31f5dc',-55,1,12,-32,30,-32,30,-25,11,-25,-44,3);
  poly('#e7ffff',-55,0,12,-34,30,-34,30,-30,12,-30,-51,1);
  for(let j=0;j<3;j++)poly(ink,j*10-12,2,j*10-6,-7-j*4,j*10,-9-j*4,j*10-6,2);
 }else if(a.type===BARREL){
  oval(0,1,23,6,'#130e2599');
  ctx.translate(0,-18);ctx.rotate(-elapsed*6-a.x);
  for(const [radius,c] of [[21,ink],[18,'#ff5537'],[14,'#ffc945'],[10,'#ce3c2c'],[5,ink]])oval(0,0,radius,radius,c);
  for(let j=0;j<4;j++){ctx.rotate(Math.PI*.5);rect(-3,-17,6,8,'#fff8e8')}
 }else if(a.type===BLOCK){
  oval(-6,0,40,6,'#130e2599');
  rect(-32,-53,64,57,ink);rect(-29,-50,58,47,'#b72545');
  for(let j=0;j<4;j++){
   rect(-26+j*14,-46,9,39,'#ec4654');
   rect(-26+j*14,-46,2,39,'#ff8e71');
  }
  for(let k of [-28,18]){rect(k,-59,10,7,ink);rect(k+2,-58,6,5,Math.sin(elapsed*10)>0?'#fffd84':'#ff3820')}
  label('WALL',0,-26,15,ink,'#fffbdd');
 }
}
