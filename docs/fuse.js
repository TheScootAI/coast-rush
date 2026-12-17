'use strict';
// The rail is visible before the rider commits. Its green exit band follows speed.
function onWire(r){return r.fuseEnd>0&&!r.fuseJump}
function jumpCue(r){
 if(!onWire(r))return false;
 const [near,far]=fuseWindow(r,level),d=r.fuseEnd-r.x;
 return d>=near&&d<=far;
}
function wireLift(r){
 if(!r.fuseEnd)return 0;
 const rise=clamp((FUSE_LENGTH+r.x-r.fuseEnd)/5,0,1);
 return laneH*.27*rise*(r.fuseJump?Math.max(0,1-4*(r.jump-r.air)):1);
}
function drawWire(a){
 const start=pos(a.x),end=pos(a.x+FUSE_LENGTH);
 if(start>W+90||end< -20)return;
 const ground=lineY(a.l),y=ground-laneH*.27,u=clamp(laneH/77,.6,1.65);
 const lead=start+5*unit,ink='#160e31',hot='#ff56ae',lit=player.fuseEnd===a.x+FUSE_LENGTH;
 const [near,far]=fuseWindow(player,level);
 const lo=end-far*unit,hi=end-near*unit;
 ctx.save();
 rect(start,ground-3*u,end-start,7*u,'#100c278c');
 for(let p=lead;p<end;p+=unit*6){
  if(p< -30||p>W+30)continue;
  poly(ink,p-11*u,ground,p-3*u,y,p+3*u,y,p+11*u,ground);
  rect(p-u*3,ground-u*6,6*u,6*u,'#ff4fab');
 }
 const points=[[start,ground],[lead,y],[end,y]];
 curve(ink,15*u,points);curve('#8d256b',10*u,points);
 curve(hot,6*u,points);curve('#fff1b8',2*u,points);
 if(lit)curve('#ffd12f',5*u,[[start,ground],[lead,y],[Math.max(lead,anchor),y]]);
 rect(lo,y-10*u,hi-lo,20*u,'#29ffa84d');
 curve('#3dffac',9*u,[[lo,y],[hi,y]]);
 for(let x=lo;x<hi-9*u;x+=20*u)poly(ink,x,y-4*u,x+7*u,y,x,y+4*u);
 if(start>anchor+unit&&start<W+30)label('FUSE RAIL',start+unit*1.5,y-18*u,clamp(16*u,13,22),hot);
 if(lit&&!player.fuseJump&&lo<W&&(lo+hi)/2>anchor+Math.min(laneH,unit*5)+18)label('JUMP',(lo+hi)/2,y-18*u,clamp(16*u,13,22),'#3dffac');
 ctx.restore();
}
function drawFuseGate(a){
 const x=pos(a.x),y=lineY(a.l),s=Math.min(unit/16,laneH/59);
 if(x>W+65||x< -65)return;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 oval(-1,1,30,6,'#100c2788');
 rect(-24,-42,48,45,'#180d2b');rect(-20,-38,40,36,'#ee3159');
 for(let i=0;i<3;i++){
  const j=-20+i*13;
  poly('#79193d',j,-2,j+7,-2,j+13,-16,j+6,-16);
 }
 for(const i of [-1,1]){
  rect(i*21-5,-47,10,50,'#160e31');rect(i*21-2,-39,4,35,'#ffb557');
  oval(i*21,-46,6,6,'#140c2a');oval(i*21,-46,4,4,Math.sin(elapsed*17)>0?'#fffacc':'#ff3954');
 }
 for(const j of [-34,-23])poly('#fff7bf',-13,j+7,0,j-2,13,j+7,13,j+12,0,j+4,-13,j+12);
 ctx.restore();
}
function fuseSparks(r,x,y,s){
 ctx.save();
 for(let j=0;j<13;j++){
  const t=(r.tick*.063+j*.382)%1;
  const px=x-s*(.12+t*.83),py=y-s*(.03+(.11+.05*(j%4))*Math.sin(t*Math.PI));
  curve(j%2?'#ff6cba':'#ffe457',1.3+s*.009,[[px,py],[px+s*.095,py+s*.025]]);
 }
 ctx.restore();
}
function fireworks(r){
 const age=(r.tick-r.fireworkTick)/hz;
 if(!r.fireworkTick||age>=1.85)return;
 ctx.save();
 for(let j=0;j<5;j++){
  const t=age-j*.17;
  if(t<0||t>1.14)continue;
  const x=W*[.27,.7,.13,.88,.49][j],y=topY*(.44+(j%3)*.1);
  const radius=Math.min(topY*.4,W*.18)*(1-Math.exp(-4.2*t));
  const color=['#ff66c0','#ffdc37','#55fff3','#ffa244','#fff098'][j];
  ctx.globalAlpha=Math.min(1,(1.14-t)*1.5);
  for(let i=0;i<26;i++){
   const angle=i*Math.PI/13+j,rho=radius*(i%2?.68:1);
   const dx=Math.sin(angle)*rho,dy=Math.cos(angle)*rho+topY*t*t*.28;
   curve(color,clamp(W/580,1.5,3),[[x+dx*.8,y+dy*.8],[x+dx,y+dy]]);
   oval(x+dx,y+dy,1.6,1.6,'#fff');
  }
 }
 ctx.restore();
}
