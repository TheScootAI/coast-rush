const courses=[['Golden Gate',1000,17],['Sunset Sprint',1250,19],['Midnight Mile',1609,21],['Kraken Bay',1400,21]];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const height=r=>r.air>0?4*(r.air/r.jump)*(1-r.air/r.jump):0;
const hz=60;
const PAD=0,CONE=1,RAIL=2,RING=3,RAMP=4,BARREL=5,BLOCK=6,TENTACLE=7,SHIELD=8,MAGNET=9,FUSE=10,GATE=11;
const FUSE_LENGTH=48;
const KRAKEN_HP=5;
const isHazard=type=>type===CONE||type===RAIL||type===BARREL||type===BLOCK||type===TENTACLE||type===GATE;
const gateLane=(a,tick)=>a.type===BARREL?a.l+.5+.5*Math.sin(a.phase+tick*.053):a.l;
function generate(level,seed){
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)};
 const out=[],end=courses[level][1];
 const place=(x,l,type)=>out.push({x,l,type,...(type===BARREL?{phase:rand(628)/100}:{})});
 function trail(x,l,dir=0){
  for(let j=0;j<3;j++)place(x+j*6,l+(j===2?dir:0),RING);
 }
 // The opening teaches the three lines: ground pads, aerial tricks and ring trails.
 for(let l=0;l<4;l++)place(28,l,l===2?PAD:RING);
 for(let l=0;l<4;l++)place(63,l,l===1||l===2?RAMP:PAD);
 for(let l=0;l<4;l++)place(76,l,RAIL);
 for(let l=0;l<4;l++)place(106,l,RING);
 // Choose protection or an eight-second ring magnet before the next section.
 function fork(x){
  const side=rand(2)*2;
  place(x,side,SHIELD);place(x,side^2,MAGNET);
  place(x,side+1,RING);place(x,(side^2)+1,RING);
 }
 if(level===3){
  // Eight waves, always with an escape lane and a chance to strike back.
  for(let n=0;n<8;n++){
   const x=207+n*153,safe=rand(4),attack=(safe+1+rand(3))%4;
   if(n%2===0)fork(x-63);
   else {trail(x-66,safe);place(x-66,attack,PAD)}
   place(x-40,attack,RING);
   if(n%3===0)place(x-13,attack,RAMP);
   for(let l=0;l<4;l++)place(x,l,l===safe?RING:TENTACLE);
   for(let j=0;j<4;j++)place(x+16+7*j,(attack+(j>1?1:0))%4,RING);
   const gap=rand(4);
   for(let l=0;l<4;l++)place(x+58,l,l===gap?PAD:l===(gap^1)?RAIL:n%2?BLOCK:CONE);
  }
  for(let l=0;l<4;l++)place(end-18,l,RAIL);
  return out.sort((a,b)=>a.x-b.x);
 }
 let previous=2;
 for(let n=0,x=134;x<end-48;n++){
  if(n%6===0&&x<end-96){fork(x);x+=30}
  // A clear run-in and a safe ring route opposite every Fuse Rail.
  if(n%8===0&&x<end-135){
   const rail=n===0?2:(previous+1+rand(3))%4;
   place(x,rail,FUSE);
   for(let k=0;k<3;k++)place(x+9+13*k,rail^2,RING);
   place(x+FUSE_LENGTH,rail,GATE);
   x+=FUSE_LENGTH+32;
  }
  let line=(previous+1+rand(3))%4,other=(line+2)%4;
  const kind=(n+level)%6;
  if(kind===0){
   // High line vs. low line. Ramps launch over the barricades automatically.
   place(x,line,RAMP);place(x,other,PAD);
   for(let l=0;l<4;l++)place(x+13,l,l===other?RING:RAIL);
   place(x+20,line,RING);
   x+=54;
  }else if(kind===1){
   trail(x,line,line<2?1:-1);place(x,other,PAD);
   place(x+10,(line+3)%4,CONE);place(x+18,other,RAIL);
   x+=43;
  }else if(kind===2){
   if(level===0){
    for(let l=0;l<4;l++)place(x,l,l===line?PAD:RAIL);
   }else{
    const pair=line<2?2:0;
    place(x,pair,BARREL);place(x,line,PAD);
    place(x,line^1,level===2?BLOCK:RAIL);
    place(x+12,pair+1,RING);
   }
   x+=37;
  }else if(kind===3){
   for(let l=0;l<4;l++)place(x,l,l===line?RING:l===other?PAD:CONE);
   place(x+15,other,level===2?BLOCK:RAIL);
   place(x+16,line,PAD);
   x+=45;
  }else if(kind===4){
   if(level===2){
    const side=rand(2)*2;
    place(x,side,BLOCK);place(x,side+1,BLOCK);
    place(x,2-side,RAMP);place(x,3-side,RING);
    place(x+13,2-side,RAIL);place(x+13,3-side,RAIL);
   }else{
    place(x,line,RAMP);trail(x+4,other);
    for(let l=0;l<4;l++)if(l!==other)place(x+13,l,RAIL);
   }
   x+=49;
  }else{
   if(level)place(x,line<2?2:0,BARREL);
   else place(x,other,CONE);
   place(x,line,PAD);place(x+12,line^1,RING);
   x+=35;
  }
  previous=line;
 }
 // A final jump is always possible even if there is no stored Rush.
 for(let l=0;l<4;l++)place(end-18,l,RAIL);
 return out.sort((a,b)=>a.x-b.x);
}
function newRider(i){
 return {i,l:i,goal:i,x:0,v:0,tick:0,air:0,jump:0,boost:0,hit:0,land:0,index:0,done:0,
  energy:0,rush:0,trick:0,spin:0,ramp:false,cleared:false,combo:0,chain:0,peak:0,
  fuseEnd:0,fuseLane:-1,fuseJump:false,fuses:0,fireworkTick:0,
  shield:0,magnet:0,strikes:0,lastStrike:0,clears:0,rings:0,flips:0,perfects:0,smashes:0,rushes:0,style:0};
}
function turbo(r){
 r.boost=r.i===2?1.9:1.4;
 r.hit=0;
}
// Estimate the safe part of the jump arc. Only the actual gate collision pays out.
function fuseWindow(r,level){
 const jump=r.i===1?1.04:.86;
 const v=Math.max(courses[level][2],r.v);
 const base=courses[level][2],t=.79*jump,brake=base*1.25;
 const slowing=Math.min(t,(v-base)/brake);
 return [1+v*jump*.16,1+base*t+(v-base)*slowing-.5*brake*slowing*slowing];
}
function dropFuse(r){
 r.fuseEnd=0;r.fuseLane=-1;r.fuseJump=false;
}
function takeoff(r,ramp){
 if(r.fuseEnd)r.fuseJump=true;
 r.air=r.jump=(r.i===1?1.04:.86)+(ramp?.5:0);
 r.ramp=ramp;r.cleared=false;r.trick=0;r.spin=0;
}
function trickOpen(r){return r.air>.29&&!r.trick}
function atPeak(r){return Math.abs(r.air/r.jump-.5)<=.115}
function handleInput(r,key){
 if(r.done)return;
 if(key===2){
  if(r.energy<100||r.rush>0)return;
  r.energy=0;r.rush=2.65;r.rushes++;r.hit=0;return 'rush';
 }
 if(key===0){
  if(!r.air){takeoff(r,false);return 'jump'}
  if(trickOpen(r)){r.trick=atPeak(r)?2:1;r.spin=r.air;return 'flip'}
 }else if(key===-1||key===1){
  const to=clamp(r.goal+key,0,3);
  if(r.goal!==to){r.goal=to;return 'turn'}
 }
}
function award(r,kind,value,fx){
 const old=r.energy;
 r.combo++;r.peak=Math.max(r.peak,r.combo);r.chain=3.6;
 r.style+=value*5*Math.min(5,r.combo);
 r.energy=Math.min(100,old+value+Math.min(6,(r.combo-1)*2));
 fx?.(kind);
 if(old<100&&r.energy===100)fx?.('ready');
}
function collide(r,a,fx){
 if(a.type===FUSE){
  if(!r.air){r.fuseEnd=a.x+FUSE_LENGTH;r.fuseLane=a.l;r.fuseJump=false;fx?.('grind')}
  return;
 }
 if(a.type===SHIELD){r.shield=1;award(r,'shield',6,fx);return}
 if(a.type===MAGNET){r.magnet=8;award(r,'magnet',6,fx);return}
 if(a.type===RING||(a.type===TENTACLE&&r.strikes>=KRAKEN_HP)){r.rings++;award(r,'ring',12,fx);return}
 if(a.type===PAD){
  if(height(r)<.12){turbo(r);award(r,'boost',9,fx)}
  return;
 }
 if(a.type===RAMP){
  if(height(r)<.18){takeoff(r,true);fx?.('ramp')}
  return;
 }
 const lit=a.type===GATE&&r.fuseEnd===a.x&&r.fuseLane===a.l&&r.fuseJump;
 if(a.type===GATE)dropFuse(r);
 const clear=a.type!==BLOCK&&height(r)>=(a.type===CONE?.22:.35);
 if(clear||r.rush>0){
  if(clear){
   r.cleared=true;r.clears++;turbo(r);award(r,'clear',16,fx);
   if(lit){
    r.energy=100;r.style+=1500;r.fuses=(r.fuses||0)+1;r.fireworkTick=r.tick;fx?.('ignite');
   }
  }else{
   r.smashes++;award(r,'smash',7,fx);
  }
  if(a.type===TENTACLE){
   r.lastStrike=r.tick;r.strikes++;
   if(r.strikes===KRAKEN_HP){
    r.energy=100;r.style+=5000;fx?.('defeat');
   }else fx?.('strike');
  }
  return;
 }
 if(r.shield){r.shield=0;fx?.('save');return}
 r.v*=r.i===0?.61:.34;r.hit=.55;r.boost=0;r.chain=r.combo=0;
 r.air=0;r.trick=0;r.ramp=false;r.cleared=false;
 fx?.('hit');
}
// Movement and rewards are evaluated in the same order on the client and server.
function advance(r,to,layout,course,effect,pace=1){
 const dt=1/hz, [,length,speed]=courses[course],turn=(r.i===3?9:5)*dt;
 while(!r.done&&r.tick<to){
  r.tick++;
  r.l+=clamp(r.goal-r.l,-turn,turn);
  if(r.fuseEnd&&(Math.floor(r.l+.500001)!==r.fuseLane||r.x>r.fuseEnd))dropFuse(r);
  for(const timer of ['hit','boost','land','rush','chain','magnet'])r[timer]=Math.max(0,r[timer]-dt);
  if(!r.chain)r.combo=0;
  if(r.air>0&&(r.air=Math.max(0,r.air-dt))===0){
   if(r.fuseJump)dropFuse(r);
   r.land=.17;
   if(r.trick&&(r.ramp||r.cleared)){
    r.flips++;if(r.trick===2)r.perfects++;
    award(r,r.trick===2?'perfect':'flip',r.trick===2?38:22,effect);
   }else effect?.('land');
   r.ramp=false;r.trick=0;r.spin=0;r.cleared=false;
  }
  const target=speed*pace*(r.rush?1.68:r.boost?1.34:1);
  r.v+=clamp(target-r.v,-dt*speed*1.25,dt*speed*(r.rush?3:r.boost?1.9:r.i===0?1.5:.86));
  r.x+=dt*r.v;
  if(effect&&r.fuseEnd&&!r.fuseJump){
   const d=r.fuseEnd-r.x,far=fuseWindow(r,course)[1];
   if(d<=far&&d+dt*r.v>far)effect('signal');
  }
  while(r.index<layout.length){
   const a=layout[r.index];
   if(r.x<a.x-(a.type===RAMP?.15:a.type===RING?.4:1))break;
   r.index++;
   const lane=gateLane(a,r.tick);
   const collected=r.magnet>0&&a.type===RING&&Math.abs(lane-r.l)<=1.51;
   // A board exactly between lanes must never pay or collect twice for one row.
   if(collected||(a.type===BARREL?Math.abs(lane-r.l)<=.5:Math.floor(r.l+.500001)===lane))collide(r,a,effect);
  }
  if(r.x>=length)r.done=r.tick/hz-(r.x-length)/r.v;
 }
 return r;
}

// Rivals plan a line, but decide separately whether to take each jump or spend Rush.
function driveRival(r,layout,level){
 if(r.done)return;
 const a=layout[r.index];
 if(!a)return;
 if(r.fuseEnd&&!r.fuseJump){
  if(r.fuseEnd-r.x<=1+r.v*.43&&r.hop)handleInput(r,0);
  return;
 }
 let distance=a.x-r.x;
 const speed=Math.max(courses[level][2],r.v);
 if(r.plan!==r.index&&distance<speed*.93){
  r.plan=r.index;
  const rows=layout.slice(r.index,r.index+8).filter(o=>o.x===a.x);
  const at=r.tick+Math.round(distance/speed*hz);
  let target=r.goal,top=-Infinity;
  if(Math.random()<r.skill||rows.some(o=>o.type===BLOCK)){
   for(let l=0;l<4;l++){
    const same=rows.filter(o=>Math.abs(gateLane(o,at)-l)<.52);
    let score=(Math.random()-.5)*2-Math.abs(l-r.l)*.9;
    for(let obj of same){
     score+=obj.type===FUSE?5.4:obj.type===SHIELD||obj.type===MAGNET?5:obj.type===TENTACLE&&r.strikes<KRAKEN_HP?3.8:obj.type===RAMP?4.6:obj.type===PAD?4:obj.type===RING?3:r.rush?3:obj.type===BLOCK?-15:-2;
    }
    if(score>top){top=score;target=l}
   }
   r.goal=target;
  }
  r.hop=Math.random()<r.skill;
  r.showboat=Math.random()<r.skill*.75;
 }
 if(r.energy===100&&!r.rush&&(distance<12||courses[level][1]-r.x<95))handleInput(r,2);
 if(r.air){
  if(!r.trick&&atPeak(r)&&r.showboat)handleInput(r,0);
  return;
 }
 if(distance<speed*.41&&r.hop&&!r.rush){
  for(let j=r.index;j<layout.length&&layout[j].x===a.x;j++){
   const o=layout[j];
   if(isHazard(o.type)&&o.type!==BLOCK&&Math.abs(gateLane(o,r.tick)-r.goal)<.65){
    handleInput(r,0);break;
   }
  }
 }
}
