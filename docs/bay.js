'use strict';
// World-space attack markers and a sea monster that reacts to the local rider.
const squidInk='#150f33';
function curve(color,width,points){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.stroke();
}
function seaArm(t,side,k){
 const points=[];
 for(let j=0;j<=24;j++){
  const f=j/24,angle=t*1.85+k*2.4+side*.7+f*4;
  points.push([side*(55+f*(82+k*84)+Math.sin(angle)*f*28),
   18-f*(117+k*25)+Math.cos(angle)*f*31-23*Math.sin(f*5+k*2)]);
 }
 for(const [color,extra,offset] of [[squidInk,9,0],['#ae214f',2,0],['#fb4e56',-3,3],['#ff9b52',-14,7]]){
  for(let j=1;j<points.length;j++){
   const w=(1-j/25)*38+extra;
   if(w>0)curve(color,w,points.slice(j-1,j+1).map(([x,y])=>[x,y-offset]));
  }
 }
 for(let j=5;j<22;j+=3){
  const [x,y]=points[j],s=(1-j/24)*6;
  oval(x+side*s*2,y+s,s,s*.86,squidInk);oval(x+side*s*2,y+s,s*.69,s*.55,'#ffbf88');
 }
}
function kraken(){
 const t=mode==='count'?0:elapsed,h=topY,s=Math.min(h/224,W/635);
 const damage=player.lastStrike?(player.tick-player.lastStrike)/hz:10;
 const dead=player.strikes>=KRAKEN_HP;
 const sink=dead?clamp((damage-.22)/1.42,0,1):0;
 const sea=h*.82;
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,h);ctx.clip();
 const tint=ctx.createLinearGradient(0,0,0,h);
 tint.addColorStop(0,'#281157b5');tint.addColorStop(.68,'#0366956b');tint.addColorStop(1,'#28ffd793');
 rect(0,0,W,h,tint);
 for(let j=0;j<2;j++){
  const q=(t+3.8*j)%8;
  if(q>0&&q<.24){
   const x=W*(j?.27:.87);
   curve('#e6fcff',2,[[x,0],[x-h*.12,h*.22],[x-h*.04,h*.2],[x-h*.26,h*.55],[x-h*.13,h*.49],[x-h*.31,h*.78]]);
  }
 }
 if(sink<1){
  ctx.save();ctx.translate(W*.72+Math.sin(t*.68)*W*.032,sea+(Math.sin(t*2.35)*6+sink*265)*s);
  ctx.scale(s,s);
  if(damage<.45)ctx.rotate(Math.sin(damage*27)*.13*(1-damage/.45));
  for(let side of [-1,1])for(let i=1;i>=0;i--)seaArm(t,side,i);
  oval(0,-49,97,98,squidInk);oval(0,-49,91,92,'#b22a58');
  oval(-6,-59,84,81,damage<.14?'#fff1bb':'#f44c55');
  oval(-16,-91,61,47,'#ff7050');
  oval(-32,-115,24,9,'#ffb15b');
  for(let j=0;j<6;j++)oval(35+j*6,-105+j*8,3+j%3,4,'#bf254f');
  for(let side of [-1,1]){
   ctx.save();ctx.translate(side*41,-62);ctx.rotate(-side*.33);
   oval(0,0,36,27,squidInk);oval(0,-2,30,20,'#ffd737');oval(-3,-5,26,14,'#fff7ad');
   oval(-7,0,7,18,squidInk);oval(-11,-9,3,3,'#fff');
   poly(squidInk,-side*37,-8,side*34,-29,side*21,-13,-side*33,0);
   ctx.restore();
  }
  oval(0,-8,42,27,squidInk);
  for(let j=-2;j<=2;j++)poly('#fff0af',j*13-6,-29+j*j*1.4,j*13+6,-29+j*j*1.4,j*13,-12+j*j);
  ctx.restore();
 }
 rect(0,sea,W,h-sea,'#10466a');
 for(let row=0;row<3;row++){
  const y=sea+h*row*.061,span=h*.19,dx=(t*(row+1)*17+player.x*(.6+.3*row))%span;
  for(let x=-dx-span;x<W+span;x+=span){
   const yy=y+Math.sin(x*.03+t*4)*h*.015;
   poly(['#53edd6','#1e9fb0','#165687'][row],x-1,h,x-1,yy,x+span*.6,yy-h*.047,x+span,yy+h*.018,x+span,h);
   poly('#9bffed',x-1,yy,x+span*.6,yy-h*.047,x+span*.28,yy-h*.003);
  }
 }
 for(let i=1;i<60;i++){
  let x=(i*377.1+W*3-t*183%W)%W,y=(i*87.3+t*340)%h;
  curve('#a9edff55',1.4,[[x,y],[x-5,y+11]]);
 }
 ctx.restore();
}
function tentacle(a){
 const d=a.x-player.x;
 const bounce=Math.sin(elapsed*7+a.l)*3;
 ctx.save();ctx.scale(1,clamp((43-d)/10,.28,1));
 oval(0,0,36,8,'#151234');oval(0,0,31,5,'#60ffe5');
 const points=[[-15,0],[-15,-13],[-10,-23],[4,-28],[16,-26],[22,-31],[21+bounce,-38],[13+bounce,-41]];
 curve(squidInk,21,points);curve('#d5234b',15,points);curve('#ff7056',9,points.map(([x,y])=>[x-2,y-2]));
 for(let [x,y] of [[-6,-12],[1,-18],[10,-18],[19,-19]]){
  oval(x,y,5,5,squidInk);oval(x,y,3.4,3.4,'#fff28d');oval(x,y,1.5,1.5,'#c62947');
 }
 ctx.restore();
}
function pickup(a){
 const shield=a.type===SHIELD,c=shield?'#7dbeff':'#ff76cc',y=3*Math.sin(elapsed*5+a.x);
 oval(0,1,22,5,'#160e37a0');ctx.translate(0,y-22);
 oval(0,0,23,23,squidInk);oval(0,0,20,20,c);oval(0,0,17,17,'#291744');
 if(shield){
  poly('#e0f7ff',-11,-9,0,-13,11,-9,10,3,6,9,0,14,-6,9,-10,3);
  poly('#3996ff',0,-10,8,-7,7,3,0,11);
 }else{
  ctx.beginPath();ctx.arc(0,2,9,0,Math.PI);ctx.strokeStyle=c;ctx.lineWidth=7;ctx.stroke();
  for(const x of [-12.5,5.5]){rect(x,-10,7,13,c);rect(x,-12,7,6,'#fff')}
 }
}
function powerField(r,x,y,s){
 if(r.shield){
  ctx.beginPath();ctx.arc(x,y-s*.49,s*.606,0,Math.PI*2);ctx.fillStyle='#5edfff22';ctx.fill();
  ctx.lineWidth=2.5;ctx.strokeStyle='#a4f6ff';ctx.stroke();
  ctx.beginPath();ctx.arc(x,y-s*.49,s*.55,3.7,4.5);ctx.strokeStyle='#fff';ctx.stroke();
 }
 if(r.magnet){
  for(let j=0;j<3;j++){
   const phase=(elapsed*1.65+j/3)%1;
   ctx.beginPath();ctx.ellipse(x,y-s*.1,s*(.4+.46*phase),s*(.06+.13*phase),0,0,Math.PI*2);
   ctx.lineWidth=2;ctx.strokeStyle='rgba(255,106,218,'+(1-phase)+')';ctx.stroke();
  }
 }
}
function paintAlerts(){
 if(level!==3||player.strikes>=KRAKEN_HP)return;
 const a=objects.find(o=>o.type===TENTACLE&&o.x>=player.x-1);
 if(!a||a.x-player.x>49)return;
 for(const o of objects){
  if(o.x!==a.x||o.type!==TENTACLE)continue;
  let x=pos(a.x),y=topY+laneH*(o.l+.06);
  rect(anchor,y,x-anchor,laneH*.88,'#ed246b25');
  rect(anchor,y,x-anchor,2,'#ff557b');rect(anchor,y+laneH*.88,x-anchor,2,'#ff557b');
  for(let j=0;j<6;j++){
   let xx=x-j*unit*4;if(xx<anchor||xx>W)continue;
   poly('#ff6a8855',xx,y,xx+unit,y,xx+unit-laneH*.32,y+laneH*.88,xx-laneH*.32,y+laneH*.88);
  }
 }
}
