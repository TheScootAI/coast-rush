import {memoryDB} from './db.mjs';
import worker from '../dist/server/index.js';
import assert from 'node:assert/strict';
const DB=memoryDB();let now=Date.now();Date.now=()=>now;
let code;
const send=async (i,action='sync',data={},status=200)=>{
 const reply=await worker.fetch(new Request('https://example.invalid/api/race',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:String(i).repeat(32),action,code,i:2,...data})}),{DB});
 const resp=await reply.json();
 assert.equal(reply.status,status,JSON.stringify(resp));return resp;
};
code=(await send(0,'create')).code;
const riders=[0,1,2,3];
await Promise.all(riders.slice(1).map(i=>send(i,'join')));
const l=await send(0);
assert.equal(new Set(l.people.map(p=>p.i)).size,4);
assert(!JSON.stringify(l).includes('0'.repeat(32)));
await send(4,'join',{},409);await send(0,'start',{},409);
await send(1,'start',{},409);await send(1,'pick',{i:2},409);
for(let course=0;course<4;course++){
 await send(0,'course',{course});
 await Promise.all(riders.slice(1).map(i=>send(i,'ready',{ready:true})));
 const {start,seed}=await send(0,'start');
 await send(4,'join',{},409);
 for(let k=0;k<120;k++){
  now=start+k*900;
  let res=await Promise.all(riders.map(i=>send(i,'sync',{start,events:k%4===0?[[k/4+1,Math.floor(k*54),i%3-1]]:[]})));
  assert(res.every(r=>r.seed===seed&&r.start===start&&r.course===course));
  if(res.every(r=>r.phase==='results')){
   assert(res[0].people.every(p=>p.r.done>35&&p.r.done<105));
   for(let other of res.slice(1))assert.deepEqual(res[0].people,other.people);
   console.log(course,'results match on all four devices',res[0].people.map(p=>p.r.done.toFixed(2)));
   break;
  }
 }
 assert.equal((await send(0)).phase,'results');
 await send(0,'reset');
}
await send(0,'leave');let host=await send(1);assert.equal(host.me,host.host);
now+=7500000;await send(1,'sync',{},404);
console.log('Join races, permissions, host transfer and expiry passed.');
const origin='https://thescootai.github.io';
const cross=async (site,method='POST')=>worker.fetch(new Request('https://example.invalid/api/race',{
 method,headers:{origin:site,'content-type':'text/plain;charset=UTF-8'},
 body:method==='POST'?JSON.stringify({action:'create',key:'a'.repeat(32),i:3}):undefined
}),{DB});
const page=await cross(origin);
assert.equal(page.status,200);
assert.equal(page.headers.get('access-control-allow-origin'),origin);
code=(await page.json()).code;
assert.equal((await send(2,'join')).people.length,2);
assert.equal((await cross(origin,'OPTIONS')).status,204);
const other=await cross('https://other.invalid');
assert.equal(other.status,400);
assert(!other.headers.has('access-control-allow-origin'));
console.log('Pages and original clients share rooms. Only the configured Pages origin has cross-origin access.');
// Exercise empty jumps and an opening ramp and rail through the Worker.
code=(await send(0,'create')).code;
await send(1,'join');
await send(1,'ready',{ready:true});
const onlineStart=(await send(0,'start')).start;
now=onlineStart+100;
const jumped=await send(0,'sync',{start:onlineStart,events:[[1,0,0]]});
assert(jumped.people[0].r.air>0);
assert.equal(jumped.people[0].r.boost,0);
now=onlineStart+410;
const trick=await send(0,'sync',{start:onlineStart,events:[[2,24,0]]});
assert.equal(trick.people[0].r.trick,2);
assert.equal(trick.people[0].r.boost,0);
let rampBoost, cleared=false;
for(let ms=3000;ms<=6000;ms+=50){
 now=onlineStart+ms;
 const {people}=await send(0,'sync',{start:onlineStart});
 const r=people[0].r;
 assert.equal(r.l,2);
 if(r.ramp&&r.x<75){
  rampBoost=r.boost;
 }
 if(r.x>=75){
  assert.notEqual(rampBoost,undefined);
  assert(r.ramp&&r.cleared&&r.boost>rampBoost);
  cleared=true;
  break;
 }
}
assert(cleared);
let seen=2,used=false;
for(let j=Math.floor((now-onlineStart)/500)+1;j<=105;j++){
 now=onlineStart+j*500;
 if(j%10===0)await send(1);
 let snap=await send(0);
 const r=snap.people[0].r;
 if(r.energy===100){
  const pushed=await send(0,'sync',{start:onlineStart,events:[[++seen,r.tick,2]]});
  assert(pushed.people[0].r.rush>0);
  assert.equal((await send(1)).people[0].r.rushes,1);
  used=true;break;
 }
 if(r.air===0)await send(0,'sync',{start:onlineStart,events:[[++seen,r.tick,0]]});
}
assert(used);console.log('Rush reproduced on remote board.');
console.log('Online jump and flip accepted.');

// Reproduce the first Fuse Rail using the room's real input queue and tick clock.
code=(await send(0,'create')).code;
await send(1,'join');
await send(1,'ready',{ready:true});
const railStart=(await send(0,'start')).start;
let pressed=false,lit=false;
for(let ms=250;ms<=16000;ms+=100){
 now=railStart+ms;
 let r=(await send(0)).people[0].r;
 if(!pressed&&r.fuseEnd&&r.fuseEnd-r.x<=10){
  assert.equal(r.fuseEnd,212);
  const move={start:railStart,events:[[1,r.tick,0]]};
  const jumped=(await send(0,'sync',move)).people[0].r;
  assert(jumped.fuseJump&&jumped.air>0);
  assert.equal(jumped.boost,0);
  assert.equal(jumped.fuses,0);
  await send(0,'sync',move);
  pressed=true;
 }
 if(r.fuses){
  assert.equal(r.fuses,1);assert.equal(r.energy,100);assert(r.boost>0);
  assert.deepEqual((await send(1)).people[0].r,r);
  lit=true;break;
 }
}
assert(pressed&&lit);
console.log('Fuse Rail clear matched the guest after duplicate input replay.');
