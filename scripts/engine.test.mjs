import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';
vm.runInNewContext(readFileSync('docs/engine.js','utf8')+'\n'+`
for(let i=0;i<4;i++){
 const a=newRider(i),b=newRider(i),c=newRider(i);
 handleInput(a,0);
 collide(b,{type:PAD});
 collide(c,{type:RAMP});
 const duration=b.boost;
 assert.equal(a.boost,duration);
 assert.equal(c.boost,duration);
 for(let tick=1;tick<=145;tick++){
  for(const r of [a,b,c])advance(r,tick,[],0);
  assert.equal(a.boost,b.boost);assert.equal(a.v,b.v);assert.equal(a.x,b.x);
  assert.equal(c.boost,b.boost);assert.equal(c.x,b.x);
 }
 console.log(i,'jump, ramp and pad match for',duration,'seconds');
 handleInput(a,0);advance(a,185,[],0);
 const before=a.boost;
 handleInput(a,0);assert.equal(a.boost,before);
 advance(a,210,[],0);handleInput(a,0);assert.equal(a.boost,duration);
}
for(let level=0;level<3;level++){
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
console.log('420 unassisted finishes, deterministic courses, combo, flip, Rush and collision checks passed.');
`,{assert,console});
