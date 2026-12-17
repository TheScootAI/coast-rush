import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import vm from 'node:vm';

vm.runInNewContext(readFileSync('docs/engine.js', 'utf8') + '\n' + `
for (let level = 0; level < courses.length; level++) {
 for (let seed = 0; seed < 35; seed++) {
  const layout = generate(level, seed);
  const rails = layout.filter(row => row.type === FUSE);
  const gates = layout.filter(row => row.type === GATE);
  if (level === 3) {
   assert.equal(rails.length, 0);
   assert.equal(gates.length, 0);
   continue;
  }
  assert(rails.length >= 2, 'each regular course has at least two Fuse Rails');
  assert.equal(gates.length, rails.length);
  for (const rail of rails) {
   assert.equal(gates.filter(gate => gate.l === rail.l && gate.x === rail.x + 48).length, 1);
  }
 }
}

const layout = [{ x: 40, l: 2, type: FUSE }, { x: 88, l: 2, type: GATE }];

function moveUntil(rider, level, rows, reached) {
 const deadline = rider.tick + hz * 12;
 while (!reached(rider) && rider.tick < deadline) {
  advance(rider, rider.tick + 1, rows, level);
 }
 assert(reached(rider), 'rider reaches the expected course position');
}

function atTakeoff(i, level, rows = layout) {
 const rider = newRider(i);
 rider.l = rider.goal = 2;
 rider.v = courses[level][2];
 moveUntil(rider, level, rows, r => r.x >= 40);
 assert.equal(rider.boost, 0);
 assert.equal(rider.air, 0);
 assert.equal(rider.fuses, 0);
 moveUntil(rider, level, rows, r => r.x >= 79);
 return rider;
}

for (let level = 0; level < 3; level++) {
 for (let i = 0; i < 4; i++) {
  const rider = atTakeoff(i, level);
  assert.equal(handleInput(rider, 0), 'jump');
  assert.equal(rider.boost, 0);
  assert.equal(rider.fuses, 0);
  moveUntil(rider, level, layout, r => r.index === layout.length);
  assert.equal(rider.hit, 0);
  assert.equal(rider.energy, 100);
  assert.equal(rider.fuses, 1);

  const gateOnly = layout.slice(1);
  const normal = atTakeoff(i, level, gateOnly);
  assert.equal(handleInput(normal, 0), 'jump');
  moveUntil(normal, level, gateOnly, r => r.index === gateOnly.length);
  assert(normal.boost > 0);
  assert.equal(rider.boost, normal.boost);
  assert(normal.energy < 100);
  assert.equal(normal.fuses, 0);

  const turned = atTakeoff(i, level);
  assert.equal(handleInput(turned, -1), 'turn');
  moveUntil(turned, level, layout, r => r.l < 1.5);
  assert.equal(handleInput(turned, 0), 'jump');
  moveUntil(turned, level, layout, r => r.index === layout.length);
  assert.equal(turned.hit, 0);
  assert.equal(turned.boost, 0);
  assert.equal(turned.fuses, 0);
  assert(turned.energy < 100);

  const grounded = atTakeoff(i, level);
  moveUntil(grounded, level, layout, r => r.index === layout.length);
  assert(grounded.hit > 0);
  assert.equal(grounded.fuses, 0);

  const shielded = atTakeoff(i, level);
  shielded.shield = 1;
  moveUntil(shielded, level, layout, r => r.index === layout.length);
  assert.equal(shielded.hit, 0);
  assert.equal(shielded.shield, 0);
  assert.equal(shielded.fuses, 0);
  assert(shielded.energy < 100);

  const rushing = atTakeoff(i, level);
  rushing.energy = 100;
  assert.equal(handleInput(rushing, 2), 'rush');
  moveUntil(rushing, level, layout, r => r.index === layout.length);
  assert.equal(rushing.hit, 0);
  assert.equal(rushing.smashes, 1);
  assert.equal(rushing.fuses, 0);
  assert(rushing.energy < 100);
 }
}
console.log('Fuse Rail placement, jump timing, rewards, lane changes, shield and Rush checks passed.');
`, { assert, console });

// Ensure that the green prompt remains achievable, even at the end of Rush.
vm.runInNewContext(readFileSync('docs/engine.js','utf8')+'\n'+`
let windows=0;
for(let course=0;course<3;course++)for(let i=0;i<4;i++)for(const kind of ['base','turbo','rush','coast']){
 const layout=[{x:40,l:2,type:FUSE},{x:88,l:2,type:GATE}];
 const r={...newRider(i),x:38,l:2,goal:2,v:courses[course][2]};
 if(kind==='turbo')r.boost=4;
 if(kind==='rush')r.rush=3;
 if(kind==='coast')r.rush=1.05;
 let count=0;
 while(r.x<87){
  advance(r,r.tick+1,layout,course);
  const [near,far]=fuseWindow(r,course);
  if(!r.fuseEnd||88-r.x<near||88-r.x>far)continue;
  const copy={...r};
  handleInput(copy,0);
  advance(copy,copy.tick+80,layout,course);
  assert.equal(copy.fuses,1,'green prompt must give a safe clearance');
  count++;
 }
 assert(count>=14,'allow at least 14 ticks for a tap');
 windows++;
}
console.log(windows+' green jump windows passed for cruising, turbo, Rush and deceleration.');
`,{assert,console});
