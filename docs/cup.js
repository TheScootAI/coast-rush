'use strict';
let cup=null;
const places=[10,6,3,1];
const trackDetails=['Fuse Rails and ramps','Rolling barrels','Walls and neon lanes','Boss race  /  Land five hits'];
function soloMenu(){
 endTest();wake();cup=null;chase=null;
 let actions={back:close,daily:chaseMenu,series:()=>{
  cup={points:[0,0,0,0],times:[0,0,0,0]};
  start(0);
 }};
 const rows=courses.map(([name,d],i)=>{
  actions['go'+i]=()=>start(i);
  const best=Number(read('bayTime'+i));
  return '<button class="route" id="go'+i+'"><span class="routeArt map'+i+'"></span><span><b>'+name+'</b><small>'+trackDetails[i]+'</small></span><span class="record">'+(best?time(best):d+' m')+'</span></button>';
 }).join('');
 panel('<div class="routes"><h2>Pick a race</h2><button id="series"><b>Coast Cup</b><span>All four races &nbsp; / &nbsp; Most points wins</span></button><button id="daily"><b>Daily Chase</b><span>'+courses[dailyRoute().level][0]+' &nbsp; / &nbsp; Ghost race</span></button>'+rows+'<button class="minor" id="back">Back</button></div>',actions);
}
function addResults(sorted){
 const points=cup.points.slice(),times=cup.times.slice();
 sorted.forEach((r,n)=>{points[r.i]+=places[n];times[r.i]+=r.done});
 const order=[0,1,2,3].sort((a,b)=>points[b]-points[a]||times[a]-times[b]||a-b);
 return {points,times,order};
}
function finishSolo(){
 const sorted=order(),rank=sorted.indexOf(player),key='bayTime'+level;
 const old=Number(read(key)),best=!old||old>player.done;
 if(best)save(key,player.done);
 const after=cup?addResults(sorted):null,final=after&&level===courses.length-1;
 const standing=final?after.order.indexOf(player.i):rank;
 const title=final?['Cup champion!','Cup runner-up','Third in cup','Fourth in cup'][standing]:['Victory!','2nd place','3rd place','4th place'][rank];
 [392,493,587,784].forEach((f,i)=>tone(standing?f*.75:f,.4,'square',.12,standing?f*.75:f,.105*i));
 const board=(after?after.order:sorted.map(r=>r.i)).map((id,n)=>{
  const who=group.find(r=>r.i===id);
  return '<div class="row '+(id===pick?'me':'')+'"><b>'+(n+1)+'</b>'+face(id)+'<strong>'+crew[id][0]+'</strong>'+time(who.done)+(after?'<b>'+after.points[id]+' pts</b>':'')+'</div>';
 }).join('');
 const more=level<courses.length-1;
 const next=more?(cup?'Next round':'Next race'):(cup?'New cup':'Race again');
 let detail=(cup?'Round '+(level+1)+' of 4 &nbsp; / &nbsp; ':'')+courses[level][0]+' &nbsp; / &nbsp; '+(best?'New best ':'Best ')+time(best?player.done:old);
 if(final)detail='Final race &nbsp; / &nbsp; '+['1st','2nd','3rd','4th'][rank]+' in '+time(player.done);
 panel('<h2>'+title+'</h2><p class="hint">'+detail+'</p>'+raceStats(player,level)+(cup?'<div class="cupHead">Cup standings &nbsp; / &nbsp; Round times</div>':'')+board+
 '<button class="primary" id="next">'+next+'</button>'+(more?'<button class="minor" id="again">Retry</button>':'')+'<button class="minor" id="routes">Courses</button><button class="minor" id="exit">Riders</button>',{
  next:()=>{if(cup)cup=more?after:{points:[0,0,0,0],times:[0,0,0,0]};start(more?level+1:cup?0:level)},
  exit:home,routes:()=>{home();soloMenu()},...(more?{again:()=>start(level)}:{})
 });
}
