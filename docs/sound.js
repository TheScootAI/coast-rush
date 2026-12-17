'use strict';
// The music is a normal media element, independent of Safari's Web Audio context.
const trackAudio=document.getElementById('music');
let preview=false,previewTimer,playAttempt=0,trackPending=false,trackFailed=false;
let resumePending=false,resumeAttempt=0,lastRetry=0,startedMusic=false;
function sessionType(type){
 try{if(navigator.audioSession&&navigator.audioSession.type!==type)navigator.audioSession.type=type}catch{}
}
function playingRace(){return mode==='count'||mode==='run'}
function sound(){
 if(muted)return 'Unmute';
 return 'Mute';
}
function soundLabels(){
 $('sound').textContent=sound();
 if($('mute'))$('mute').textContent=sound();
 $('test').textContent=preview?'Stop test':'Test sound';
}
function notifySound(message){
 $('soundInfo').textContent=message;
 $('soundInfo').hidden=!message;
}
function wake(gesture=false){
 if(muted||document.hidden)return;
 sessionType('playback');
 try{
  if(!audio||audio.state==='closed'){
   const AudioEngine=window.AudioContext||window.webkitAudioContext;
   if(!AudioEngine)return;
   audio=new AudioEngine();
   master=audio.createGain();master.gain.value=.53;
   master.connect(audio.destination);
   audio.onstatechange=()=>{
    if(audio.state==='running')resumePending=false;
   };
  }
  if(audio.state!=='running'&&(!resumePending||gesture)){
   resumePending=true;
   const attempt=++resumeAttempt;
   const res=audio.resume();
   const clear=()=>{if(attempt===resumeAttempt)resumePending=false};
   Promise.resolve(res).catch(()=>{}).finally(clear);
   // Older iOS versions can defer the promise until another touch.
   setTimeout(clear,600);
  }
 }catch{resumePending=false}
}
function tone(f,t=.1,wave='triangle',v=.3,end=f,delay=0){
 if(muted||document.hidden||!audio||!master||audio.state==='closed'||audio.state==='interrupted')return;
 if(audio.state!=='running'&&!resumePending)return;
 try{
  const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime+delay;
  o.type=wave;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+t);
  g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(v,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+t);
  o.connect(g);g.connect(master);o.start(now);o.stop(now+t+.02);
 }catch{resumePending=false}
}
function chime(){
 [523,659,784].forEach((f,i)=>tone(f,.26,'triangle',.42,f,i*.115));
}
function startTrack(){
 if(muted||document.hidden)return;
 wake();
 if(trackPending||(!trackAudio.paused&&!trackFailed))return;
 const attempt=++playAttempt;
 trackPending=true;
 lastRetry=performance.now();
 const failed=()=>{
  if(attempt!==playAttempt)return;
  trackPending=false;trackFailed=true;soundLabels();
  if(preview){
   endTest();notifySound('Music blocked. Tap Test sound to retry.');
  }
 };
 try{
  if(trackAudio.error)trackAudio.load();
  const play=trackAudio.play();
  Promise.resolve(play).then(()=>{
   if(attempt!==playAttempt)return;
   trackPending=trackFailed=false;soundLabels();
  },failed);
  setTimeout(()=>{if(attempt===playAttempt&&trackPending)failed()},2300);
 }catch{failed()}
}
function stopTrack(){
 playAttempt++;trackPending=trackFailed=false;
 trackAudio.pause();soundLabels();
}
function endTest(){
 clearTimeout(previewTimer);
 if(preview){preview=false;stopTrack()}
 notifySound('');
}
function testSound(){
 if(preview){endTest();return}
 muted=false;save('mute',0);
 if(master)master.gain.value=.53;
 preview=true;
 try{trackAudio.currentTime=0}catch{}
 soundLabels();notifySound('Starting sound…');
 wake(true);startTrack();chime();
 if(!preview)return;
 previewTimer=setTimeout(()=>{
  const heard=trackAudio.currentTime>.1&&!trackAudio.paused;
  endTest();
  notifySound(heard?'Test complete. Check media volume if silent.':'Music blocked. Tap Test sound to retry.');
  previewTimer=setTimeout(()=>notifySound(''),3500);
 },4200);
}
trackAudio.addEventListener('timeupdate',()=>{
 if(preview&&trackAudio.currentTime>.05&&!trackAudio.paused)notifySound(audio?.state==='running'?'Playing music and effects':'Playing music');
});
function startMusic(){
 endTest();startedMusic=true;startTrack();
}
function stopMusic(){
 startedMusic=false;endTest();stopTrack();
}
function toggle(){
 muted=!muted;save('mute',+muted);
 if(master)master.gain.value=muted?0:.53;
 if(muted){
  endTest();stopTrack();sessionType('auto');
 }else{
  wake(true);if(playingRace()||startedMusic)startMusic();
  chime();
 }
 soundLabels();
}
// Direct gestures recover interrupted audio even after an online reconnect.
function recoverAudio(event){
 const gesture=event&&['touchend','click','keydown'].includes(event.type);
 if(gesture&&event.target?.closest?.('#sound, #mute, #test'))return;
 if(muted||document.hidden||!(startedMusic||playingRace()||preview))return;
 if(!audio||audio.state!=='running')wake(gesture);
 if((trackAudio.paused||trackFailed)&&!trackPending&&performance.now()-lastRetry>150)startTrack();
}
for(const name of ['touchend','click','keydown'])document.addEventListener(name,recoverAudio,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){endTest();stopTrack();sessionType('auto')}
 else recoverAudio();
});
window.addEventListener('pageshow',recoverAudio);
window.addEventListener('pagehide',()=>{endTest();stopTrack();sessionType('auto')});
trackAudio.addEventListener('pause',()=>{
 if(trackAudio.paused&&!document.hidden&&startedMusic&&!muted&&playingRace()){
  trackFailed=true;soundLabels();
 }
});
