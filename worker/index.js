const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const roomCode=()=>Array.from({length:6},()=>alphabet[random()%32]).join('');
const ttl=2*60*60*1000;
class Issue extends Error{
 constructor(message,status=409){super(message);this.status=status}
}
function member(key,i,now){return {key,i,seen:now,ready:false,seq:0,r:null,left:false}}
function host(room){return room.people.find(p=>!p.left)}
function trim(room,now){
 if(room.phase==='race'){
  for(let p of room.people)if(!p.left&&!p.r.done&&now-p.seen>25000)p.left=true;
 }else if(room.phase==='lobby')room.people=room.people.filter(p=>now-p.seen<=60000);
 else for(let p of room.people)if(now-p.seen>60000)p.left=true;
}
function view(room,me,code,now){
 const people=room.people.map(p=>({i:p.i,ready:p.ready,left:p.left,seq:p.seq,r:p.r}));
 return {code,now,people,host:host(room)?.i,me:me.i,phase:room.phase,course:room.course,start:room.start,seed:room.seed};
}
function tickRace(room,me,b,now){
 let t=clamp(Math.floor((now-room.start)*hz/1000),0,hz*150);
 let layout=generate(room.course,room.seed);
 if(b.start===room.start&&Array.isArray(b.events)&&!me.left&&now>=room.start){
  for(let ev of b.events.slice(0,64)){
   if(!Array.isArray(ev)||ev.length!==3||ev[0]!==me.seq+1||!Number.isSafeInteger(ev[1])||![-1,0,1,2].includes(ev[2]))continue;
   let at=clamp(ev[1],Math.max(me.r.tick,t-hz*3),t);
   advance(me.r,at,layout,room.course);
   if(!me.r.done)handleInput(me.r,ev[2]);
   me.seq++;
  }
 }
 // Keep a three-second input window for mobile latency. Clients never submit positions or scores.
 let all=true;
 for(let p of room.people){
  if(p.left)continue;
  advance(p.r,t-3*hz,layout,room.course);
  if(!p.r.done)all=false;
 }
 if(all)room.phase='results';
 return {layout,t};
}
const pagesOrigin='https://thescootai.github.io';
async function race(request,db){
 const fromPages=request.headers.get('origin')===pagesOrigin;
 const type=request.headers.get('content-type')?.split(';')[0];
 if(request.method!=='POST'||!(type==='application/json'||(fromPages&&type==='text/plain')))throw new Issue('Use a game client.',400);
 const body=await request.text();if(body.length>8192)throw new Issue('Message too long.',400);
 let b;try{b=JSON.parse(body)}catch{throw new Issue('Invalid message.',400)}
 if(!b||typeof b.key!=='string'||!/^[a-f0-9]{32}$/.test(b.key))throw new Issue('Invalid session.',400);
 const now=Date.now(),action=b.action,valid=i=>Number.isInteger(i)&&i>=0&&i<4;
 if(action==='create'){
  let me=member(b.key,valid(b.i)?b.i:0,now);
  let room={people:[me],phase:'lobby',course:0,start:0,seed:0};
  await db.prepare('DELETE FROM race_rooms WHERE expires < ?').bind(now).run();
  for(let i=0;i<5;i++){
   const code=roomCode();
   const result=await db.prepare('INSERT OR IGNORE INTO race_rooms(code,data,expires) VALUES(?,?,?)').bind(code,JSON.stringify(room),now+ttl).run();
   if(result.meta.changes)return view(room,me,code,now);
  }
  throw new Issue('Try creating another room.');
 }
 if(typeof b.code!=='string'||!/^[A-HJ-NP-Z2-9]{6}$/.test(b.code))throw new Issue('Enter a six-character code.',400);
 // Compare and swap keeps simultaneous joins and moves from overwriting each other.
 for(let n=0;n<8;n++){
  let row=await db.prepare('SELECT data,version FROM race_rooms WHERE code=? AND expires>?').bind(b.code,now).first();
  if(!row)throw new Issue('Room expired or code not found.',404);
  let room=JSON.parse(row.data);
  trim(room,now);
  const expired=JSON.stringify(room)!==row.data;
  let me=room.people.find(p=>p.key===b.key&&!p.left);
  if(!me&&action==='join'){
   if(room.phase!=='lobby')throw new Issue('This race has started. Join when the host returns to the lobby.');
   if(!room.people.length)throw new Issue('The host closed the room.',404);
   let i=[b.i,0,1,2,3].find(i=>valid(i)&&!room.people.some(p=>p.i===i));
   if(i===undefined)throw new Issue('All four spots are taken.');
   me=member(b.key,i,now);room.people.push(me);
  }
  if(!me)throw new Issue('Your spot has expired. Join again.',410);
  if(now-me.seen>=4500||action!=='sync')me.seen=now;
  const isHost=host(room)===me;
  if(['start','reset','course'].includes(action)&&!isHost)throw new Issue('Only the host can do that.');
  if(action==='leave'){
   if(room.phase==='lobby')room.people=room.people.filter(p=>p!==me);
   else me.left=true;
  }
  if(action==='reset'&&room.phase==='results'){
   room.people=room.people.filter(p=>!p.left);
   for(let p of room.people){p.r=null;p.ready=false;p.seq=0}
   room.phase='lobby';room.course=(room.course+1)%courses.length;
  }
  if(room.phase==='lobby'){
   if(action==='pick'&&valid(b.i)&&me.i!==b.i){
    if(room.people.some(p=>p.i===b.i))throw new Issue('That rider is already taken.');
    me.i=b.i;me.ready=false;
   }
   if(action==='course'&&Number.isInteger(b.course)&&courses[b.course]){
    room.course=b.course;for(let p of room.people)p.ready=false;
   }
   if(action==='ready')me.ready=!!b.ready;
   if(action==='start'){
    if(room.people.length<2||room.people.some(p=>p!==me&&!p.ready))throw new Issue('Wait for another rider and everyone to be ready.');
    room.phase='race';room.seed=random();room.start=now+4500;
    for(let p of room.people){p.r=newRider(p.i);p.seq=0;p.seen=now}
   }
  }
  const oldPhase=room.phase,oldSeq=me.seq;
  const calc=room.phase==='race'?tickRace(room,me,b,now):null;
  const anyChange=action!=='sync'||me.seen===now||room.phase!==oldPhase||me.seq!==oldSeq||expired;
  if(anyChange){
   let ok=await db.prepare('UPDATE race_rooms SET data=?,version=version+1,expires=? WHERE code=? AND version=?').bind(JSON.stringify(room),now+ttl,b.code,row.version).run();
   if(!ok.meta.changes)continue;
  }
  if(calc)for(let p of room.people)if(!p.left)advance(p.r,calc.t,calc.layout,room.course);
  return view(room,me,b.code,now);
 }
 throw new Issue('Room busy. Retrying.',503);
}
function data(base64){
 const str=atob(base64),a=new Uint8Array(str.length);
 for(let i=0;i<a.length;i++)a[i]=str.charCodeAt(i);
 return a;
}
// Safari can ask for the first two bytes before it requests a media stream.
function streamMusic(request,file){
 const bytes=data(file[1]),size=bytes.length;
 const headers={'Content-Type':file[0],'Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400'};
 const range=request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
 let start=0,end=size-1;
 if(range){
  start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
  if(range[1]&&range[2])end=Math.min(end,Number(range[2]));
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 headers['Content-Length']=String(end-start+1);
 return new Response(request.method==='HEAD'?null:bytes.subarray(start,end+1),{headers,status:range?206:200});
}
export default {
 async fetch(request,env){
  let path=new URL(request.url).pathname;
  if(path==='/api/race'){
   const headers={'Cache-Control':'no-store','Vary':'Origin'};
   if(request.headers.get('origin')===pagesOrigin){
    headers['Access-Control-Allow-Origin']=pagesOrigin;
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'}});
   }
   try{return Response.json(await race(request,env.DB),{headers})}
   catch(e){if(!(e instanceof Issue))console.error(String(e));return Response.json({error:e instanceof Issue?e.message:'The race server is unavailable.'},{status:e.status||503,headers})}
  }
  let file=assets[path==='/'?'/index.html':path];
  if(!file)return new Response('Not found',{status:404});
  if(file[0]==='audio/mpeg')return streamMusic(request,file);
  return new Response(data(file[1]),{headers:{'content-type':file[0],'cache-control':file[0].startsWith('image')?'public, max-age=86400':'no-cache','referrer-policy':'no-referrer'}});
 }
}
