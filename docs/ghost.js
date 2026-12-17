'use strict';
// The challenge date is shared, independent of the browser's time zone.
function dailyRoute(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const get=part=>parts.find(p=>p.type===part).value;
 const day=[get('year'),get('month'),get('day')].join('-');
 const n=Date.parse(day+'T00:00:00Z')/86400000;
 return {day,level:((n%4)+4)%4,seed:Math.imul(n^0x4352,0x9e3779b1)>>>0};
}
const chaseRider=i=>({...newRider(i),l:2,goal:2});
function noteSplit(r,length,splits){
 const mark=(splits.length+1)*length/4;
 if(r.x>=mark&&splits.length<4)splits.push(r.done||r.tick/hz-(r.x-mark)/r.v);
}
// A replay contains accepted controls, never positions or modified physics.
function simulateRun(level,layout,i,events,plan){
 const r=chaseRider(i),splits=[];
 let cursor=0;
 while(!r.done&&r.tick<hz*160){
  if(plan)plan(r,key=>{if(handleInput(r,key))events.push([r.tick,key])});
  else while(cursor<events.length&&events[cursor][0]===r.tick){
   if(!handleInput(r,events[cursor++][1]))return null;
  }
  advance(r,r.tick+1,layout,level);
  noteSplit(r,courses[level][1],splits);
 }
 if(!r.done||(!plan&&cursor!==events.length))return null;
 return {i,events,time:r.done,splits};
}
function validRun(level,layout,record){
 if(!record||!Number.isInteger(record.i)||record.i<0||record.i>3||!Array.isArray(record.events)||record.events.length>10000)return false;
 let last=-1;
 for(const pair of record.events){
  if(!Array.isArray(pair)||pair.length!==2||!Number.isInteger(pair[0])||pair[0]<0||pair[0]<last||pair[0]>=hz*160||![-1,0,1,2].includes(pair[1]))return false;
  last=pair[0];
 }
 const copy=simulateRun(level,layout,record.i,record.events);
 return !!copy&&record.time===copy.time&&Array.isArray(record.splits)&&record.splits.length===4&&copy.splits.every((v,j)=>v===record.splits[j]);
}
// The pacer demonstrates the first rail, skips flips and leaves room for a faster line.
function paceRun(level,layout){
 let nextJump=0;
 return simulateRun(level,layout,level,[],(r,press)=>{
  if(r.tick%4)return;
  if(r.energy===100&&!r.rush)press(2);
  const speed=Math.max(courses[level][2],r.v);
  if(!r.fuseEnd&&!r.air){
   for(let j=r.index;j<layout.length&&layout[j].x<r.x+speed*.93;j++){
    const a=layout[j];
    if(a.x<=r.x+speed*.23)continue;
    if(a.type===FUSE||a.type===RAMP||a.type===PAD&&a.x>110&&a.x%3===0){
     if(a.l!==r.goal)press(Math.sign(a.l-r.goal));
     break;
    }
   }
  }
  if(r.air||r.tick<nextJump)return;
  for(let j=r.index;j<layout.length&&layout[j].x-r.x<speed*.45+1;j++){
   const a=layout[j];
   if(!isHazard(a.type)||a.type===BLOCK||Math.abs(gateLane(a,r.tick)-r.l)>.5)continue;
   if(a.type!==GATE&&(r.rush||Math.floor(a.x/50)%3===0))continue;
   press(0);nextJump=r.tick+hz;break;
  }
 });
}

let chase=null;
let sessionChase=null;
const dailyKey='dailyChase1';
const goalNames=['Clear two Fuse Rails','Land three perfect flips','Build a 10x combo','Sink the Kraken'];
const stuntWon=(r,n)=>[r.fuses>=2,r.perfects>=3,r.peak>=10,r.strikes>=KRAKEN_HP][n];
function chaseRecord(route,layout){
 let stored;
 try{stored=JSON.parse(read(dailyKey))}catch{}
 let best=null,stunt=false;
 for(const item of [sessionChase,stored]){
  if(item?.day!==route.day||!validRun(route.level,layout,item.best))continue;
  if(!best||item.best.time<best.time)best=item.best;
  stunt=stunt||item.stunt===true;
 }
 return {day:route.day,best,stunt};
}
function chaseGoals(c){
 const best=c.record.best;
 return [!!best,!!best&&best.time<c.pace.time,c.record.stunt];
}
function goalStrip(c){
 const names=['Finish','Beat pacer',goalNames[c.route.level]];
 return '<div class="chaseGoals">'+chaseGoals(c).map((done,i)=>'<span class="'+(done?'earned':'')+'"><small>'+(done?'Done':'Goal '+(i+1))+'</small>'+names[i]+'</span>').join('')+'</div>';
}
function chaseSetup(route=dailyRoute()){
 const layout=generate(route.level,route.seed);
 return {route,layout,pace:paceRun(route.level,layout),record:chaseRecord(route,layout)};
}
function chaseMenu(){
 const c=chaseSetup(),n=c.route.level,b=c.record.best;
 const launch=target=>{chase=c;chase.target=target;start(n)};
 const date=new Date(c.route.day+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
 panel('<div class="chaseCard"><h2>Daily Chase</h2>'+
  '<div class="chaseBanner map'+n+'"><b>'+courses[n][0]+'</b><span>'+date+' / '+courses[n][1]+' m</span></div>'+
  '<p class="hint">Everyone rides the same layout until midnight Pacific. Earn all three goals across as many runs as you like.</p>'+
  goalStrip(c)+'<div class="chaseTimes"><span>Pacer <b>'+time(c.pace.time)+'</b></span><span>Your best <b>'+(b?time(b.time):'No run')+'</b></span></div>'+
  '<p class="hint">'+(b?'Your ghost replays '+crew[b.i][0]+'’s fastest run on this device.':'Chase the blue rider. Watch your lead at each quarter. Your fastest run becomes your ghost on this device.')+'</p>'+
  '<button class="primary" id="goChase">'+(b?'Race my ghost':'Race pacer')+'</button>'+
  (b?'<button class="minor" id="goPace">Race pacer</button>':'')+'<button class="minor" id="back">Courses</button></div>',
  {goChase:()=>launch(b||c.pace),...(b?{goPace:()=>launch(c.pace)}:{}),back:soloMenu});
}
function resetChase(c){
 c.events=[];c.splits=[];c.cursor=0;c.ghost=chaseRider(c.target.i);
 c.label=c.target===c.pace?'Pacer':'Best';
}
function advanceChase(c,runner,upto,fx){
 const n=c.route.level,ghost=c.ghost;
 while(!runner.done&&runner.tick<upto){
  const next=runner.tick+1;
  advance(runner,next,c.layout,n,fx);
  noteSplit(runner,courses[n][1],c.splits);
  if(!ghost.done){
   while(c.cursor<c.target.events.length&&c.target.events[c.cursor][0]===ghost.tick)
    handleInput(ghost,c.target.events[c.cursor++][1]);
   advance(ghost,next,c.layout,n);
  }
 }
}
function saveChase(c,r){
 const before=c.record;
 const record=chaseRecord(c.route,c.layout);
 // Keep the best even if storage was disabled or another tab just improved it.
 if(before.best&&(!record.best||before.best.time<record.best.time))record.best=before.best;
 record.stunt=record.stunt||before.stunt||stuntWon(r,c.route.level);
 const better=!record.best||r.done<record.best.time;
 if(better)record.best={i:r.i,time:r.done,events:c.events,splits:c.splits};
 c.record=record;
 if(c.route.day===dailyRoute().day){
  sessionChase=record;
  const data=JSON.stringify(record);save(dailyKey,data);c.unsaved=read(dailyKey)!==data;
 }
 return better;
}
function chaseHUD(c,r){
 const gap=r.x-c.ghost.x;
 const k=c.splits.length-1;
 const split=k>=0&&r.tick/hz-c.splits[k]<2.4;
 const margin=split?c.target.splits[k]-c.splits[k]:gap;
 const amount=split?Math.abs(margin).toFixed(2)+'s':Math.floor(Math.abs(margin))+'m';
 const ahead=margin>=0;
 $('rank').className=ahead?'gaining':'trailing';
 setHudText('rank',split?(k+1)*25+'%':c.label);
 setHudText('delta',Number.parseFloat(amount)===0?'Even':amount+(ahead?' ahead':' back'));
 $('ghostPin').style.left=clamp(c.ghost.x/courses[c.route.level][1]*100,0,100)+'%';
}
function drawGhost(c){
 const g=c.ghost;
 if(g.done)return;
 const x=pos(g.x),y=lineY(g.l)-wireLift(g)-height(g)*laneH*(g.ramp?1.43:g.i===1?1.04:.83);
 const s=Math.min(laneH*1.36,unit*6.65)*.94;
 if(x< -s||x>W+s)return;
 const overlap=Math.abs(x-anchor)<s*.78&&Math.abs(g.l-player.l)<.67;
 ctx.save();
 ctx.globalAlpha=overlap?.19:.52;
 for(let i=0;i<4;i++){
  const h=y-s*(.06+i*.14);
  poly('#72faff',x,h,x-s*(1.1+.18*Math.sin(g.tick*.22+i)),h+s*.04,x,h+s*.07);
 }
 rider(g);
 ctx.restore();
 if(!overlap&&x>s*.36&&x<W-s*.36)label(c.label.toUpperCase(),x,y-s-14,clamp(s*.16,12,21),'#76fbff');
}
function chaseResults(){
 const c=chase,r=player;
 const wasComplete=chaseGoals(c).every(Boolean);
 const better=saveChase(c,r);
 const all=chaseGoals(c).every(Boolean);
 const title=all&&!wasComplete?'All three goals!':better?'New daily best!':'Chase complete';
 const delta=r.done-c.target.time;
 const gap=Math.abs(delta)<.005?'Even with':Math.abs(delta).toFixed(2)+'s '+(delta<0?'ahead of':'behind');
 const splits=c.splits.map((t,k)=>{
  const diff=t-(c.splits[k-1]||0)-(c.target.splits[k]-(c.target.splits[k-1]||0));
  return '<span><small>Q'+(k+1)+'</small><b class="'+(diff<=0?'gaining':'trailing')+'">'+(Math.abs(diff)<.005?'0.00':(diff>0?'+':'−')+Math.abs(diff).toFixed(2))+'</b></span>';
 }).join('');
 const summary=(level===0?r.fuses+' rails':level===1?r.perfects+' perfect flips':level===2?r.peak+'x combo':r.strikes+' hits')+' this run';
 const actions={retry:()=>{c.target=c.record.best;start(level)},challenges:()=>{home();chaseMenu()},exit:home};
 [349,523,698,880,1046].forEach((f,i)=>tone(f,.29,'triangle',.34,f,i*.09));
 panel('<div class="chaseCard"><h2>'+title+'</h2>'+
  '<div class="chaseBanner map'+level+'"><b>'+time(r.done)+'</b><span>'+courses[level][0]+'</span></div>'+
  '<p class="hint">'+gap+' your '+(c.label==='Best'?'previous best':'pacer')+' &nbsp; / &nbsp; '+summary+'</p>'+
  '<div class="quarterTitle">Seconds gained (−) or lost (+) per quarter</div><div class="quarters">'+splits+'</div>'+
  goalStrip(c)+'<div class="chaseTimes"><span>Pacer <b>'+time(c.pace.time)+'</b></span><span>Your best <b>'+time(c.record.best.time)+'</b></span></div>'+
  (c.unsaved?'<p class="hint">Storage unavailable. Your ghost lasts until reload.</p>':'')+
  '<button class="primary" id="retry">Race my ghost</button><button class="minor" id="challenges">Daily Chase</button><button class="minor" id="exit">Riders</button></div>',actions);
}
