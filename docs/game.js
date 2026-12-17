'use strict';
const $=id=>document.getElementById(id), ctx=$('track').getContext('2d');
const crew=[
 ['Bobby','Fast recovery','#22f2d8','Recovers speed faster after hitting an obstacle.'],
 ['Ethan','High jump','#58bdff','Stays airborne longer on each jump.'],
 ['Scott','Long boost','#ff783c','Gets extra time at top speed on each boost pad.'],
 ['Stephen','Quick carve','#c993ff','Switches lanes almost twice as fast.']
];

const bay=new Image(), art=new Image();bay.src='bay.webp';art.src='riders.webp';
let pick=2,level=0,mode='home',muted=false,audio,master,clock,elapsed,player,group,objects,particles,signTime,flash,lastBeat,finishWait;
function read(k){try{return localStorage.getItem('cr1'+k)}catch{}}
function save(k,v){try{localStorage.setItem('cr1'+k,v)}catch{}}
muted=read('mute')==='1';
function wake(){
 try{
 if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.connect(audio.destination);master.gain.value=muted?0:.33}
 if(audio.state==='suspended')audio.resume()
 }catch{}
}
function tone(f,t=.1,wave='triangle',v=.3,end=f,delay=0){
 if(muted||!audio||!master)return;
 const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime+delay;
 o.type=wave;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+t);
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(v,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+t);
 o.connect(g);g.connect(master);o.start(now);o.stop(now+t+.02);
}
function music(){
 let n=Math.floor(elapsed*8);if(n===lastBeat)return;lastBeat=n;
 let root=[110,87.31,130.81,98.0][(n>>4)%4];
 if(n%4===0)tone(145,.17,'sine',.37,36);
 if(n%2===0)tone(root*(n%8===6?1:.5),.23,'triangle',.43);
 if(n%4===2)tone(3800,.045,'square',.035,250);
 if(n%16===0||n%16===7||n%16===10)for(let f of [1,1.5,2])tone(root*f*2,.27,'sawtooth',.034);
 if(n%8===3||n%8===6||n%16===13)tone(root*[3,4,6,4,8,6,4,3][(n>>1)%8],.19,'triangle',.105);
}
function sound(){return muted?'Sound off':'Sound on'}
function toggle(){
 muted=!muted;save('mute',+muted);wake();if(master)master.gain.value=muted?0:.33;
 $('sound').textContent=sound();if($('mute'))$('mute').textContent=sound();tone(650,.16);
}
$('sound').textContent=sound();$('sound').onclick=toggle;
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
}
const close=()=>$('panel').close();
$('help').onclick=()=>panel('<h2>How to play</h2><p>Beat the other riders to the finish. Your board accelerates automatically.</p>'+
 '<div class="info"><b>Up / Down</b><span>Tap the buttons, swipe, or use the arrow keys to switch lanes.</span></div>'+
 '<div class="info"><b>Jump</b><span>Tap Jump or press Space to clear cones and barricades.</span></div>'+
 '<div class="info"><b>Boost</b><span>Roll over yellow pads to surge ahead. Jumping skips the pad.</span></div>'+
 '<div class="info"><b>'+crew[pick][0]+'</b><span>'+crew[pick][3]+'</span></div><button class="primary" id="back">Got it</button>',{back:close});
function home(){close();mode='home';$('home').hidden=false;$('race').hidden=true;level=0;choose(pick,true)}
let prev;
function pause(){
 if(net)return onlineMenu();
 if(!['run','count'].includes(mode))return;
 prev=mode;mode='pause';panel('<h2>Paused</h2><p>Change lanes with Up and Down. Jump over obstacles and ride across yellow pads.</p><button class="primary" id="resume">Resume</button><button class="minor" id="mute">'+sound()+'</button><button class="minor" id="again">Restart</button><br><button class="minor" id="exit">Choose rider</button>',{resume,exit:home,mute:toggle,again:()=>start(level)});
}
function resume(){wake();close();mode=prev;last=performance.now()}
$('pause').onclick=pause;
$('panel').oncancel=e=>{e.preventDefault();if(net){if(mode==='run'||mode==='count')close();return}if(mode==='pause')resume();else if(mode==='home')close();else home()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!net)pause()});
function time(t){let f=Math.floor(t*100+.00001);return Math.floor(f/6000)+':'+String(Math.floor(f/100)%60).padStart(2,0)+'.'+String(f%100).padStart(2,0)}
function results(){
 mode='end';let sorted=order(),rank=sorted.indexOf(player),old=Number(read(level)),best=!old||old>player.done;
 if(best)save(level,player.done);
 [392,493,587,784].forEach((f,i)=>tone(rank?f*.75:f,.4,'square',.12,rank?f*.75:f,.105*i));
 let board=sorted.map((r,i)=>'<div class="row '+(r===player?'me':'')+'"><b>'+(i+1)+'</b>'+face(r.i)+'<strong>'+crew[r.i][0]+'</strong>'+time(r.done||elapsed+(courses[level][1]-r.x)/Math.max(1,r.v))+'</div>').join('');
 panel('<h2>'+['Victory!','2nd place','3rd place','4th place'][rank]+'</h2><p>'+courses[level][0]+' &nbsp; / &nbsp; '+(best?'New best ':'Best ')+time(best?player.done:old)+'</p>'+board+'<button class="primary" id="next">'+(level<2?'Next race':'Race again')+'</button>'+(level<2?'<button class="minor" id="again">Retry</button>':'')+'<button class="minor" id="exit">Choose rider</button>',{next:()=>start(Math.min(2,level+1)),exit:home,...(level<2?{again:()=>start(level)}:{})});
}
const order=()=>group.slice().sort((a,b)=>a.done&&b.done?a.done-b.done||a.i-b.i:b.x-a.x||a.i-b.i);
function say(t,ttl=.85,small=true){
 $('message').classList.toggle('small',small);$('message').textContent=t;signTime=ttl;
}
function start(num){
 wake();close();level=num;mode='count';clock=-2.4;elapsed=0;finishWait=0;particles=[];objects=generate(level,Math.random()*4294967296);flash=0;lastBeat=-1;
 $('pause').textContent='Pause';crew.forEach((_,i)=>$('pin'+i).hidden=false);
 let lanes=[0,1,3];let skill=[.78,.91,.85].sort(()=>Math.random()-.5);
 group=crew.map((c,i)=>{
  let l=i===pick?2:lanes.shift();
  return {i,x:[-1.2,-6.2,0,-5.3][l],l,goal:l,v:0,air:0,jump:0,boost:0,hit:0,land:0,done:0,index:0,skill:i===pick?1:skill.pop(),drift:Math.random()*6};
 });
 player=group[pick];player.x=0;
 $('home').hidden=true;$('race').hidden=false;
 $('course').textContent=courses[level][0];
 group.forEach(r=>{let pin=$('pin'+r.i);pin.style.zIndex=r===player?5:1;pin.style.background=r===player?'#ffdf21':crew[r.i][2]});
 say('3',1,false);tone(440,.17,'square',.14);last=performance.now();size();hud();draw();
}
$('start').onclick=()=>start(0);
function jump(r){
 if(r.air>0)return;
 r.air=r.jump=r.i===1?1.05:.82;
 if(r===player)tone(250,.21,'triangle',.54,900);
}
function command(k){
 if(mode!=='run'||player.done)return;
 if(net)queueMove(k);
 if(k==='jump')jump(player);
 else{let l=clamp(player.goal+(k==='up'?-1:1),0,3);
 if(l!==player.goal)tone(300,.07,'triangle',.2,k==='up'?520:150);player.goal=l}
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
 if(k==='Enter'&&![$('help'),$('sound'),$('online')].includes(document.activeElement)){e.preventDefault();start(0)}
 return;
 }
 let action={ArrowUp:'up',ArrowDown:'down',KeyW:'up',KeyS:'down',Space:'jump'}[k];
 if(action||['Escape','KeyP','Enter'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(action)command(action);
 if(k==='Escape'||k==='KeyP')pause();
});

function burst(r,color,n){
 for(let i=0;i<n;i++)particles.push({x:r.x,l:r.l,y:0,dx:Math.random()*10-6,dy:Math.random()*2+.4,t:.3+Math.random()*.35,color:i%2?color:'#fffad5'});
}
function step(r,dt,silent){
 if(r.done)return;
 const [name,length,speed]=courses[level],human=r===player;
 if(!human){
  for(let j=r.index;j<objects.length;j++){
   let a=objects[j],ahead=a.x-r.x;
   if(ahead>r.v*.36)break;
   if(a.l===r.goal&&a.type&&!a['tried'+r.i]){
    a['tried'+r.i]=true;
    if(Math.random()<r.skill+level*.035)jump(r);
   }
  }
 }
 r.l+=clamp(r.goal-r.l,-dt*(r.i===3?9:5),dt*(r.i===3?9:5));
 r.hit=Math.max(0,r.hit-dt);r.boost=Math.max(0,r.boost-dt);r.land=Math.max(0,r.land-dt);
 if(r.air>0&&(r.air=Math.max(0,r.air-dt))===0){
  r.land=.17;if(!silent){burst(r,'#eacabd',5);if(human)tone(115,.095,'sine',.44,44)}
 }
 let pace=human?1:1.012+level*.013+.025*Math.sin(elapsed*.72+r.drift)+.011*Math.cos(r.i+elapsed*1.4);
 if(!human&&length-r.x>110){
   const gap=player.x-r.x;
   pace+=clamp((gap-3)/62,-.095,.235);
 }
 let target=speed*pace*(r.boost>0?1.38:1);
 r.v+=clamp(target-r.v,-dt*speed*1.25,dt*speed*(r.boost?1.9:r.i===0?1.5:.79));
 r.x+=dt*r.v;
 while(r.index<objects.length){
  let ob=objects[r.index];
  if(r.x<ob.x-(ob.type?1.0:1.45))break;
  r.index++;
  if(Math.abs(ob.l-r.l)>.5)continue;
  if(!ob.type&&height(r)<.11){
   r.boost=r.i===2?2.2:1.62;r.hit=0;
   if(!silent){burst(r,'#ffce16',14);if(human){say('Boost!');tone(180,.42,'sawtooth',.17,900);tone(520,.34,'triangle',.2,1550,.09)}}
  }else if(ob.type&&height(r)<(ob.type===1?.22:.32)){
   r.v*=r.i===0?.58:.32;r.hit=.58;r.boost=0;
   if(!silent){burst(r,'#ff4915',22);if(human){flash=.23;say('Ouch!',.55);tone(139,.32,'sawtooth',.34,28)}}
  }
 }
 if(r.x>=length)r.done=elapsed-(r.x-length)/r.v;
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
function hud(){
 let len=courses[level][1],d=Math.max(0,len-Math.floor(player.x));
 $('rank').textContent=['1st','2nd','3rd','4th'][order().indexOf(player)];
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
 let h=topY,w=Math.max(h*3,W*1.17),x=-(w-W)*(.08+.89*player.x/courses[level][1]);
 rect(0,0,W,h,'#f48a62');
 if(bay.naturalWidth){
  if(ratio<1)w=h*3;
  ctx.drawImage(bay,x,0,w,h);
 }
 if(level===1)rect(0,0,W,h,'#f3564c33');
 if(level===2){
 rect(0,0,W,h,'#190853a6');
 for(let j=0;j<60;j++)rect((W+j*97-player.x*.09)%W,(j*37)%(h*.48),2,2,'#fffadaaa');
 }
 let u=Math.min(laneH/75,W/560);
 for(let k=Math.floor(player.x/23)-1;k<player.x/23+W/(unit*16)+2;k++){
 let px=anchor+(k*23-player.x)*unit*.71;
 if(k%3===0||px<0||px>W+45)continue;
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
 let b=topY+road;
 const asphalt=ctx.createLinearGradient(0,h,0,b);
 asphalt.addColorStop(0,level===2?'#252242':'#584660');asphalt.addColorStop(1,level===2?'#121630':'#303046');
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
 if(player.boost>0){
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
 let x=pos(a.x),y=lineY(a.l);
 if(x< -100||x>W+100)return;
 let u=Math.min(unit/16,laneH/54);
 ctx.save();ctx.translate(x,y);ctx.scale(u,u);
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
 y-=a*laneH*(r.i===1?1.04:.83);
 if(r.boost>0)for(let j=0;j<7;j++){
 let oy=y-s*(.04+j*.037),len=s*(.74+.4*Math.sin(elapsed*24+j));
 poly(j%2?'#fff5aa':'#ff991c',x-s*.11,oy,x-len,oy+s*.02,x-s*.1,oy+s*.06);
 }
 ctx.save();ctx.translate(x,y+Math.sin(elapsed*17+r.i)*1.3);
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
 scenery();
 for(let i=0;i<4;i++){
  for(let a of objects)if(a.l===i)obstacle(a);
  for(let r of group)if(r!==player&&Math.round(r.l)===i)rider(r);
 }
 rider(player);
 for(let p of particles)rect(pos(p.x),lineY(p.l)-p.y*laneH,unit*.29,unit*.15,p.color);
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
window.addEventListener('resize',()=>{if(mode!=='home'){size();draw()}});
requestAnimationFrame(frame);
