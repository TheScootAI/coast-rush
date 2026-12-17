let net=null;
const onPages=location.origin==='https://thescootai.github.io';
const gameServer='https://coast-rush-bay-crew-4.giddyflair64.chatgpt.site';
const raceAPI=(onPages?gameServer:'')+'/api/race';
const base=()=>location.origin+location.pathname;
const link=code=>base()+'?room='+code;
const sessionKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
const clean=code=>code.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
const meIn=state=>state.people.find(p=>p.i===state.me);
const secs=()=>performance.now();
function remember(v){try{if(v)sessionStorage.setItem('coastRoom',JSON.stringify(v));else sessionStorage.removeItem('coastRoom')}catch{}}
function showStatus(text){$('status').hidden=!text;$('status').textContent=text}
function msg(text){if($('msg'))$('msg').textContent=text}
async function api(data){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),6500);
 try{
  const res=await fetch(raceAPI,{method:'POST',credentials:onPages?'omit':'same-origin',headers:{'content-type':onPages?'text/plain':'application/json'},body:JSON.stringify(data),signal:controller.signal,cache:'no-store'});
  const result=await res.json();
  if(!res.ok)throw Object.assign(new Error(result.error),{status:res.status});
  return result;
 }finally{clearTimeout(timer)}
}
function onlinePrompt(code='',error=''){
 endTest();
 if(net)return;
 if(code&&!error){
  panel('<h2>Join the race</h2><p class="hint">You’re invited to room</p><div class="share">'+clean(code)+'</div><p class="hint">Join to choose from the available riders.</p><button class="primary" id="join">Join room</button><button id="back" class="minor">Back</button>',{join:()=>connect('join',clean(code)),back:()=>{history.replaceState(null,'',base());close()}});
  return;
 }
 panel('<h2>Race friends</h2><p class="hint">Race online with 2–4 players. Pick a different rider for each player.</p>'+
 '<div class="info"><b>'+crew[pick][0]+'</b><span>'+crew[pick][1]+'</span></div>'+
 '<button class="primary" id="create">Create room</button><p class="hint">Or enter a room code</p>'+
 '<form class="access" id="enter"><input id="roomInput" aria-label="Room code" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="characters" maxlength="6" placeholder="Room code"><button class="minor" id="join" type="submit">Join room</button></form><p role="alert" id="msg"></p><button class="minor" id="back">Back</button>',
 {create:()=>connect('create',''),back:()=>{history.replaceState(null,'',base());close()}});
 $('roomInput').value=clean(code);msg(error);
 $('enter').onsubmit=e=>{e.preventDefault();let c=clean($('roomInput').value);if(c.length!==6)return msg('Enter the six characters in your room code.');connect('join',c)};
}
$('online').onclick=()=>onlinePrompt(new URLSearchParams(location.search).get('room')||'');
async function connect(action,code,key=sessionKey()){
 if(net)return;
 wake();
 const n=net={key,code,stamp:0,best:Infinity,queue:[],events:[],busy:true,seq:0,version:'',count:null,round:null};
 const sent=secs();
 panel('<h2>Connecting</h2><p>Opening the race room…</p><button class="minor" id="cancel">Cancel</button>',{cancel:leave});
 try{
  const s=await api({action,key,code,i:pick});
  if(n!==net){api({key,action:'leave',code:s.code}).catch(()=>{});return}
  n.code=s.code;n.busy=false;
  history.replaceState(null,'',link(s.code));remember({key,code:s.code});
  accept(n,s,sent);schedule(n);
 }catch(e){
  if(n!==net)return;net=null;remember(null);
  if(onPages&&!e.status){
   panel('<h2>Race friends</h2><p>This browser could not connect from GitHub Pages. Open multiplayer on the race server to continue.</p><button class="primary" id="server">Open online</button><button class="minor" id="back">Back</button>',{
    server:()=>location.assign(gameServer+'/?play=friends&rider='+pick+(code?'&room='+encodeURIComponent(code):'')),back:close});
   return;
  }
  onlinePrompt(code,e.status?e.message:'Could not reach Coast Rush. Check your connection and try again.');
 }
}
function leave(){
 let n=net;if(!n)return;
 net=null;clearTimeout(n.timer);remember(null);history.replaceState(null,'',base());
 if(n.code&&n.state)api({action:'leave',code:n.code,key:n.key}).catch(()=>{});
 showStatus('');home();
}
function request(action,data={}){
 if(!net)return;
 net.queue.push({action,...data});sync(net);
}
function schedule(n){
 if(net!==n)return;
 clearTimeout(n.timer);
 const delay=n.failures?Math.min(3000,n.failures*650):n.queue.length||n.events.length?0:n.state.phase==='race'?280:950;
 n.timer=setTimeout(()=>sync(n),delay);
}
async function sync(n){
 if(n!==net||n.busy||!n.state)return;
 n.busy=true;clearTimeout(n.timer);
 let op=n.queue.shift()||{action:'sync'},sent=secs();
 try{
  let s=await api({...op,code:n.code,key:n.key,start:n.state.start,events:n.events.slice(0,64)});
  if(n!==net)return;
  if(n.failures){showStatus('');msg('')}n.failures=0;accept(n,s,sent);
 }catch(e){
  if(n!==net)return;
  if([404,410].includes(e.status)){net=null;remember(null);showStatus('');home();onlinePrompt(n.code,e.message);return}
  if(!e.status||e.status>=500){
   n.failures=(n.failures||0)+1;msg('Connection lost. Retrying…');showStatus('Reconnecting…');
   if(op.action!=='sync')n.queue.unshift(op);
  }else{msg(e.message);n.queue=[]}
 }finally{n.busy=false;schedule(n)}
}
function accept(n,s,sent){
 const received=secs(),rtt=received-sent;
 if(n.stamp&&received-n.stamp>3500)n.best=Infinity;
 if(rtt<=n.best||!n.stamp){
  n.offset=s.now-(sent+received)/2;n.best=rtt;
 }
 n.stamp=received;
 const prevState=n.state;n.state=s;
 if(s.phase==='lobby'){
  if(prevState?.phase!=='lobby'){showStatus('');n.round=null;n.events=[];n.seq=0;n.version='';home();mode='lobby'}
  if(s.me!==s.host&&!meIn(s).ready&&startedMusic)stopMusic();
  choose(s.me,true);lobby(s);return;
 }
 if(s.phase==='results'){
  if(!prevState){$('home').hidden=false;$('race').hidden=true}
  if(prevState?.phase!=='results'||prevState.host!==s.host||!n.version)standings(s);
  return;
 }
 if(n.round!==s.start)beginRace(n,s);
 n.events=n.events.filter(e=>e[0]>meIn(s).seq);
 n.seq=Math.max(n.seq,meIn(s).seq);
 for(let p of s.people){
  const r=group.find(r=>r.i===p.i);
  if(!r)continue;
  r.left=p.left;$('pin'+r.i).hidden=p.left;
  if(p.left)continue;
  let fresh={...p.r};
  if(r===player)for(let [id,at,k] of n.events){
   advance(fresh,at,objects,level);handleInput(fresh,k);
  }
  // Predict forward from the server's timestamp. Late movements reconcile on the next packet.
  let at=Math.max(r.tick,Math.floor((secs()+n.offset-s.start)*hz/1000));
  if(r!==player||Math.abs(fresh.tick-r.tick)>hz/2||fresh.done||r.done){
   advance(fresh,at,objects,level);Object.assign(r,fresh);
  }else{
   const predicted=advance({...fresh},r.tick,objects,level);
   if(predicted.fuseEnd!==r.fuseEnd||predicted.fuseJump!==r.fuseJump||predicted.fuses!==r.fuses||predicted.strikes!==r.strikes||predicted.shield!==r.shield||Math.abs(predicted.magnet-r.magnet)>.08||Math.abs(predicted.x-r.x)>.25||predicted.goal!==r.goal||Math.abs(predicted.air-r.air)>.08||predicted.energy!==r.energy||predicted.trick!==r.trick||predicted.style!==r.style||Math.abs(predicted.rush-r.rush)>.08)Object.assign(r,predicted);
  }
 }
 group=group.filter(r=>!r.left);
}
function lobby(s){
 const isHost=s.host===s.me, me=meIn(s),filled=s.people.length;
 const signature=JSON.stringify([s.host,s.me,s.course,s.people.map(p=>[p.i,p.ready])]);
 if(net.version===signature)return;
 net.version=signature;
 const able=filled>=2&&s.people.every(p=>p.ready||p.i===s.host);
 let actions={leave,copy:copyInvite};
 const seats=crew.map(([name],i)=>{
  let member=s.people.find(p=>p.i===i),self=s.me===i;
  let label=self?(isHost?'You · Host':'You'):member?s.host===i?'Host':member.ready?'Ready':'Waiting':'Switch';
  if(!member)actions['seat'+i]=()=>request('pick',{i});
  return '<button id="seat'+i+'" class="seat '+(self?'me':member?'':'free')+'" '+(member?'disabled':'')+'>'+face(i)+name+'<span>'+label+'</span></button>';
 }).join('');
 let track=isHost?'<div class="racePick">'+courses.map(([name],i)=>{
  actions['course'+i]=()=>request('course',{course:i});
  return '<button id="course'+i+'" class="'+(i===s.course?'active':'')+'" aria-pressed="'+(i===s.course)+'">'+name+'</button>';
 }).join('')+'</div>':'<p class="hint">'+courses[s.course][0]+' · '+courses[s.course][1]+' m</p>';
 const hint=isHost?(filled<2?'Invite at least one friend to start.':able?'Everyone is ready.':'Waiting for the other riders to get ready.'):me.ready?'Ready. Waiting for the host to start.':'Switch to an open rider or confirm your spot.';
 actions.go=()=>{
  if(isHost||!me.ready)startMusic();else stopMusic();
  if(isHost)request('start');else request('ready',{ready:!me.ready});
 };
 panel('<div class="room"><h2>Race room</h2><div class="access"><span class="share" aria-label="Room code">'+s.code+'</span><button id="copy" class="minor">Copy invite</button></div>'+
 '<div>'+seats+'</div>'+track+'<p class="hint">'+hint+'</p><p id="msg" role="alert"></p><button id="go" class="primary" '+(isHost&&!able?'disabled':'')+'>'+(isHost?'Start race':me.ready?'Not ready':'Ready')+'</button><button id="leave" class="minor">Leave room</button></div>',actions);
}
async function copyInvite(){
 const button=$('copy'),full=link(net.code);
 try{await navigator.clipboard.writeText(full);button.textContent='Copied';setTimeout(()=>button.textContent='Copy invite',2000)}
 catch{let f=document.createElement('input');f.className='share';f.style.fontSize='14px';f.style.textTransform='none';f.style.letterSpacing='0';f.value=full;f.readOnly=true;button.parentElement.after(f);f.focus();f.select();button.textContent='Link below'}
}
function beginRace(n,s){
 n.round=s.start;n.seq=meIn(s).seq;n.count=null;n.finished=false;n.events=[];n.version='race';
 close();choose(s.me,true);level=s.course;mode='count';startMusic();elapsed=0;flash=0;signTime=0;particles=[];lastBeat=-1;
 objects=generate(level,s.seed);
 group=s.people.filter(p=>!p.left).map(p=>({...p.r}));player=group.find(r=>r.i===pick);
 $('home').hidden=true;$('race').hidden=false;$('pause').textContent='Menu';$('course').textContent=courses[level][0];
 $('message').textContent='';crew.forEach((_,i)=>{
  let pin=$('pin'+i);pin.hidden=!group.some(r=>r.i===i);pin.style.zIndex=i===pick?5:1;pin.style.background=i===pick?'#ffdf21':crew[i][2];
 });
 last=performance.now();size();hud();draw();
}
function queueMove(k){
 if(!net||!player||player.done)return;
 net.events.push([++net.seq,player.tick,k]);sync(net);
}
function onlineFrame(dt){
 const n=net,t=(secs()+n.offset-n.round)/1000;
 if(t<0){
  let next=Math.ceil(-t);
  if(next!==n.count){n.count=next;say(next>3?'Get ready':next,1,false);if(next<=3)tone(440,.16,'square',.14)}
  return;
 }
 if(mode==='count'){mode='run';say('Go!',.65,false);tone(880,.34,'square',.16)}
 elapsed=t;flash-=dt;if(signTime>0&&(signTime-=dt)<=0)$('message').textContent='';
 if(!player.done)music();
 let tick=Math.floor(Math.min(t,150)*hz);
 for(let r of group)advance(r,tick,objects,level,r===player?raceEffect:null);
 for(let p of particles){p.y+=p.dy*dt;p.dy-=dt*5;p.x+=p.dx*dt;p.t-=dt}
 particles=particles.filter(p=>p.t>0);
 if(player.done){
  if(!n.finished){say('Finish!',1.1,false);tone(660,.4);burst(player,'#ffe000',60);n.finished=true}
  if(!n.failures)showStatus('Finished  '+group.filter(r=>r.done).length+' / '+group.length+' riders');
 }
}
function onlineMenu(){
 if(!net||!['run','count'].includes(mode))return;
 panel('<h2>Online race</h2><p>Racing continues while this menu is open.</p><button class="primary" id="back">Keep racing</button><button class="minor" id="mute">'+sound()+'</button><button class="minor" id="exit">Leave room</button>',{back:close,mute:toggle,exit:leave});
}
function standings(s){
 mode='end';stopMusic();net.version='results';showStatus('');
 let list=s.people.slice().sort((a,b)=>(a.r.done||Infinity)-(b.r.done||Infinity)||a.i-b.i);
 let rank=list.findIndex(p=>p.i===s.me),isHost=s.host===s.me;
 const board=list.map((p,i)=>'<div class="row '+(p.i===s.me?'me':'')+'"><b>'+(p.r.done?i+1:'–')+'</b>'+face(p.i)+'<strong>'+crew[p.i][0]+'</strong>'+(p.r.done?time(p.r.done):'DNF')+'</div>').join('');
 panel('<h2>'+['Victory!','2nd place','3rd place','4th place'][rank]+'</h2><p class="hint">'+courses[s.course][0]+' · Room '+s.code+'</p>'+raceStats(meIn(s).r,s.course)+board+(isHost?'<button class="primary" id="reset">Back to lobby</button>':'<p class="hint">Waiting for the host to return to the lobby.</p>')+'<p id="msg"></p><button class="minor" id="leave">Leave room</button>',{leave,...(isHost?{reset:()=>request('reset')}:{})});
 [392,493,587,784].forEach((f,i)=>tone(rank?f*.75:f,.4,'square',.12,f,.105*i));
}
const invite=new URLSearchParams(location.search).get('room');
if(!invite&&new URLSearchParams(location.search).get('play')==='friends'){
 let rider=Number(new URLSearchParams(location.search).get('rider'));
 if(Number.isInteger(rider)&&rider>=0&&rider<4)choose(rider,true);
 onlinePrompt();
}
if(invite){
 let cached;try{cached=JSON.parse(sessionStorage.getItem('coastRoom'))}catch{}
 if(cached?.code===invite)connect('sync',invite,cached.key);else onlinePrompt(invite);
}
