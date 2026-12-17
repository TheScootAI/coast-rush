import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';
vm.runInNewContext(readFileSync('docs/engine.js','utf8')+'\n'+`
assert.equal(courses.length,4);
assert.deepEqual(courses[3].slice(1),[1400,21]);
for(let i=0;i<4;i++){
 const empty=newRider(i);
 assert.equal(handleInput(empty,0),'jump');
 assert.equal(empty.boost,0);
 advance(empty,Math.round(empty.jump*hz/2),[],0);
 assert.equal(handleInput(empty,0),'flip');
 assert.equal(empty.boost,0);

 for(const type of [CONE,BARREL,RAIL,TENTACLE]){
  for(const ramp of [false,true]){
   const cleared=newRider(i);
   const pad=newRider(i);
   if(ramp)collide(cleared,{type:RAMP});
   else handleInput(cleared,0);
   assert(cleared.air>0);
   assert.equal(cleared.boost,0);
   advance(cleared,Math.round(cleared.jump*hz/2),[],0);
   pad.tick=cleared.tick;
   pad.v=cleared.v;
   pad.x=cleared.x;
   collide(pad,{type:PAD});
   collide(cleared,{type});
   assert(pad.boost>0);
   assert.equal(cleared.boost,pad.boost);
   const lastTick=pad.tick+Math.ceil(pad.boost*hz)+1;
   for(let tick=pad.tick+1;tick<=lastTick;tick++){
    advance(cleared,tick,[],0);
    advance(pad,tick,[],0);
    assert.equal(cleared.boost,pad.boost);
    assert.equal(cleared.v,pad.v);
    assert.equal(cleared.x,pad.x);
    if(cleared.boost===0)break;
   }
  }

  const hit=newRider(i);
  collide(hit,{type});
  assert(hit.hit>0);
  assert.equal(hit.boost,0);
 }

 const otherLane=newRider(i);
 handleInput(otherLane,0);
 advance(otherLane,Math.round(otherLane.jump*hz/2)-1,[],0);
 advance(otherLane,otherLane.tick+1,[{x:otherLane.x+1,l:(i+2)%4,type:CONE}],0);
 assert.equal(otherLane.index,1);
 assert.equal(otherLane.boost,0);
 assert(!otherLane.cleared);

 const block=newRider(i);
 handleInput(block,0);
 advance(block,Math.round(block.jump*hz/2),[],0);
 collide(block,{type:BLOCK});
 assert(block.hit>0);
 assert.equal(block.boost,0);

 const rushing=newRider(i);
 rushing.energy=100;
 assert.equal(handleInput(rushing,2),'rush');
 handleInput(rushing,0);
 advance(rushing,Math.round(rushing.jump*hz/2),[],0);
 assert(rushing.rush>0);
 assert.equal(rushing.boost,0);
 collide(rushing,{type:RAIL});
 assert(rushing.boost>0);
 assert.equal(rushing.smashes,0);
}
for(let level=0;level<courses.length;level++){
 for(let seed=0;seed<35;seed++){
  const rows=generate(level,seed);
  assert.deepEqual(rows,generate(level,seed));
  assert(rows.every((a,i)=>a.l>=0&&a.l<4&&(!i||a.x>=rows[i-1].x)));
  for(let i=0;i<4;i++){
   const r=newRider(i);advance(r,hz*149,rows,level);assert(r.done>30&&r.done<130);
  }
 }
}
const r=newRider(0);
handleInput(r,0);advance(r,26,[{x:5,l:0,type:CONE}],0);assert.equal(handleInput(r,0),'flip');
advance(r,60,[{x:5,l:0,type:CONE}],0);assert.equal(r.perfects,1);
assert(r.energy>50);
assert(!handleInput(r,2));
for(let i=0;i<5;i++)collide(r,{type:RING});
assert.equal(handleInput(r,2),'rush');assert(!r.energy);collide(r,{type:BLOCK});assert.equal(r.smashes,1);assert.equal(r.hit,0);
advance(r,250,[],0);collide(r,{type:BLOCK});assert(r.hit>0);assert.equal(r.combo,0);
console.log('560 unassisted finishes, deterministic courses, combo, flip, Rush and collision checks passed.');
`,{assert,console});

vm.runInNewContext(readFileSync('docs/engine.js','utf8')+'\n'+readFileSync('docs/cup.js','utf8')+'\n'+`
const rider=newRider(2);
collide(rider,{type:SHIELD});
collide(rider,{type:BLOCK});
assert.equal(rider.shield,0);assert.equal(rider.hit,0);
collide(rider,{type:BLOCK});assert(rider.hit>0);
collide(rider,{type:MAGNET});
advance(rider,120,[0,1,2,3].map(l=>({l,x:4,type:RING})),0);
assert.equal(rider.rings,3);
advance(rider,490,[],0);assert.equal(rider.magnet,0);
const kraken=generate(3,31).filter(a=>a.type===TENTACLE);
assert.equal(kraken.length,24);
assert.equal(new Set(kraken.map(a=>a.x)).size,8);
const effects=[];
const boss=newRider(0);
for(let j=0;j<5;j++){
 handleInput(boss,0);
 advance(boss,boss.tick+25,[],3);
 collide(boss,kraken[j*3],kind=>effects.push(kind));
 assert.equal(boss.strikes,j+1);
 advance(boss,boss.tick+36,[],3);
}
assert.equal(boss.energy,100);assert.equal(effects.filter(x=>x==='defeat').length,1);
collide(boss,kraken[15]);assert.equal(boss.rings,1);assert.equal(boss.hit,0);
cup={points:[0,0,0,0],times:[0,0,0,0]};
const first=[0,1,2,3].map(i=>({i,done:40+i}));
const round=addResults(first);
assert.deepEqual(addResults(first),round);
assert.equal(cup.points[0],0);
cup=round;
const next=addResults([{i:1,done:30},{i:0,done:35},{i:2,done:42},{i:3,done:50}]);
assert.equal(next.points[0],16);assert.equal(next.points[1],16);
assert.equal(next.order[0],1);
console.log('Shield, magnet, eight attacks, boss defeat, cup retries and time tiebreak passed.');
`,{assert,console});
