const courses=[['Golden Gate',1000,17],['Sunset Sprint',1250,19],['Midnight Mile',1609,21]];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const height=r=>r.air>0?4*(r.air/r.jump)*(1-r.air/r.jump):0;
function generate(level,seed){
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)};
 let out=[],n=0,lane=2;
 for(let x=32;x<courses[level][1]-20;x+=37-level*3+rand(10)){
  let pad=n===0?2:clamp(lane+rand(5)-2,0,3);
  if(n%3===2&&pad===lane)pad=(lane+1)%4;
  let gaps=[0,1,2,3].filter(l=>l!==pad);
  let more=n>3&&(n%3===0||level===2&&n%2===0);
  let count=n===0?0:more?3:1+Number(n%2===0||level>0);
  if(n%5!==4)out.push({x,l:pad,type:0});
  for(let j=0;j<count;j++)out.push({x,l:gaps.splice(rand(gaps.length),1)[0],type:n%3===1?1:2});
  lane=pad;n++;
 }
 return out;
}
// Online play uses the same fixed ticks on every screen and on the server.
const hz=60;
function newRider(i){
 return {i,l:i,goal:i,x:0,v:0,tick:0,air:0,jump:0,boost:0,hit:0,land:0,index:0,done:0};
}
function handleInput(r,key){
 if(key===0){if(!r.air)r.air=r.jump=r.i===1?1.05:.82}
 else r.goal=clamp(r.goal+key,0,3);
}
function advance(r,to,layout,course,effect){
 const dt=1/hz, [,length,speed]=courses[course],turn=(r.i===3?9:5)*dt;
 while(!r.done&&r.tick<to){
  r.tick++;
  r.l+=clamp(r.goal-r.l,-turn,turn);
  r.hit=Math.max(0,r.hit-dt);r.boost=Math.max(0,r.boost-dt);r.land=Math.max(0,r.land-dt);
  if(r.air>0&&(r.air=Math.max(0,r.air-dt))===0){r.land=.17;effect?.('land')}
  let target=speed*(r.boost?1.38:1);
  r.v+=clamp(target-r.v,-dt*speed*1.25,dt*speed*(r.boost?1.9:r.i===0?1.5:.79));
  r.x+=dt*r.v;
  while(r.index<layout.length){
   let a=layout[r.index];
   if(r.x<a.x-(a.type?1:1.45))break;
   r.index++;
   if(Math.abs(a.l-r.l)>.5)continue;
   if(!a.type&&height(r)<.11){
    r.boost=r.i===2?2.2:1.62;r.hit=0;effect?.('boost');
   }else if(a.type&&height(r)<(a.type===1?.22:.32)){
    r.v*=r.i===0?.58:.32;r.hit=.58;r.boost=0;effect?.('hit');
   }
  }
  if(r.x>=length)r.done=r.tick/hz-(r.x-length)/r.v;
 }
 return r;
}
