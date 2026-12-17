import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {readFileSync} from 'node:fs';
const mp3=readFileSync('docs/coast.mp3');
async function load(range,method='GET'){
 return worker.fetch(new Request('https://example.invalid/coast.mp3',{headers:range?{range}:{},method}),{});
}
const probe=await load('bytes=0-1');
assert.equal(probe.status,206);
assert.equal(probe.headers.get('content-range'),'bytes 0-1/'+mp3.length);
assert.equal(probe.headers.get('content-type'),'audio/mpeg');
assert.equal(probe.headers.get('content-length'),'2');
assert.deepEqual(Buffer.from(await probe.arrayBuffer()),mp3.subarray(0,2));
for(const [range,from,to] of [['bytes=2-',2,mp3.length],['bytes=-256',mp3.length-256,mp3.length],[null,0,mp3.length]]){
 const reply=await load(range);
 assert.equal(reply.status,range?206:200);
 assert.deepEqual(Buffer.from(await reply.arrayBuffer()),mp3.subarray(from,to));
}
assert.equal((await load('bytes='+mp3.length+'-')).status,416);
assert.equal((await load(null,'HEAD')).headers.get('content-length'),String(mp3.length));
console.log('Full stream, initial probe, byte ranges and media headers passed.');

// Exercise foregrounding and interruption without requiring hardware in CI.
import vm from 'node:vm';
const nodes={music:{paused:true,currentTime:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},addEventListener(){}}};
const get=id=>nodes[id]??={};
const events={};
const doc={hidden:false,getElementById:get,addEventListener:(name,fn)=>events[name]=fn};
const navigator={audioSession:{type:'auto'}};
class Context {
 state='suspended';
 createGain(){return {gain:{},connect(){}}}
 resume(){this.state='running';return Promise.resolve()}
}
const env=vm.createContext({document:doc,window:{AudioContext:Context,addEventListener(){}},navigator,
 $:get,performance:{now:()=>1000},setTimeout(){},clearTimeout(){},save(){},mode:'run',muted:false,audio:null,master:null});
vm.runInContext(readFileSync('docs/sound.js','utf8'),env);
env.startMusic();
await Promise.resolve();
assert.equal(nodes.music.paused,false);
assert.equal(navigator.audioSession.type,'playback');
// An earlier resume may still be pending when iOS interrupts the context.
env.audio.state='interrupted';
events.touchend({type:'touchend'});
assert.equal(env.audio.state,'running');
// A deferred iOS resume must be retried synchronously on a new gesture.
let resumes=0;
env.audio.resume=function(){
 resumes++;
 if(resumes===1)return new Promise(()=>{});
 this.state='running';return Promise.resolve();
};
env.audio.state='interrupted';
events.touchend({type:'touchend'});
assert.equal(resumes,1);
events.click({type:'click',target:{closest:()=>true}});
assert.equal(resumes,1);
events.touchend({type:'touchend'});
assert.equal(resumes,2);
assert.equal(env.audio.state,'running');

doc.hidden=true;
events.visibilitychange();
assert.equal(nodes.music.paused,true);
assert.equal(navigator.audioSession.type,'auto');
doc.hidden=false;
env.performance.now=()=>3000;
events.visibilitychange();
assert.equal(nodes.music.paused,false);
env.toggle();
events.touchend({type:'touchend'});
assert.equal(nodes.music.paused,true);
assert.equal(env.master.gain.value,0);
env.toggle();
assert.equal(nodes.music.paused,false);
env.stopMusic();
env.mode='home';
events.click({type:'click'});
assert.equal(nodes.music.paused,true);
console.log('Simulated audio interruption, visibility changes, mute and resume passed.');
