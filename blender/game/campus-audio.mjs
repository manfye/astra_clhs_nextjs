/** Background music and a shared effects bus for campus activities. */
export function installCampusAudio({control,music,musicControl,listen}){
 const storageKey='clhs.explorer.audio';
 try{
  const saved=localStorage.getItem(storageKey);
  if([...control.options].some(o=>o.value===saved))control.value=saved;
 }catch{/* Sound preferences still work for this visit. */}
 let context,effects,musicGain,musicRouted=false,activated=false,gamePanel=null,outbreak=false,closed=false,away=false;
 let previous=control.value==='off'?'both':control.value;
 const voices=new Set();
 const musicHome=musicControl.parentElement;
 const gameControls=document.createElement('div');
 gameControls.className='game-audio-controls';
 const mute=document.createElement('button');
 mute.type='button';mute.className='game-audio';mute.setAttribute('aria-keyshortcuts','M');
 gameControls.append(mute);
 const audible=()=>activated&&!document.hidden&&!away&&!closed;
 const withMusic=()=>['both','music'].includes(control.value);
 const withEffects=()=>['both','effects'].includes(control.value);
 function sync(){
  const running=audible()&&control.value!=='off';
  const level=outbreak ? .16 : gamePanel ? .09 : .21;
  musicControl.textContent=withMusic()?'Stop music':'Play music';
  mute.textContent=control.value==='off'?'Unmute':'Mute';
  mute.setAttribute('aria-label',mute.textContent+' campus audio');
  if(running&&!context){
   try{
    const Audio=window.AudioContext??window.webkitAudioContext;
    if(Audio){
     context=new Audio();effects=context.createGain();musicGain=context.createGain();
     musicGain.gain.value=level;
     effects.connect(context.destination);musicGain.connect(context.destination);
     context.createMediaElementSource(music).connect(musicGain);musicRouted=true;
    }
   }catch{/* Native media playback also works without the effects bus. */}
  }
  if(!running||!withEffects())for(const voice of voices)voice.stop();
  if(!musicRouted)music.volume=level;
  if(context&&effects&&musicGain){
   effects.gain.setTargetAtTime(running&&withEffects()?1:0,context.currentTime,.012);
   musicGain.gain.setTargetAtTime(level,context.currentTime,.12);
   if(running&&context.state!=='running')void context.resume().catch(()=>{});
   else if(!running&&context.state==='running')void context.suspend().catch(()=>{});
  }
  if(running&&withMusic()){
   const track=outbreak?music.dataset.outbreakSrc:music.dataset.src;
   if(music.getAttribute('src')!==track)music.src=track;
   if(music.paused)void music.play().catch(()=>{});
  }else music.pause();
 }
 function gesture(e){
  if(!e.isTrusted||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.type==='keydown'&&(e.repeat||['Tab','Shift','Control','Alt','Meta','Escape'].includes(e.key)))return;
  const walkingKey=e.type==='keydown'&&e.target===document.body&&/^Key[WASD]$/.test(e.code);
  if(e.target.closest?.('#music-toggle,.game-audio'))return;
  if(!walkingKey&&!e.target.closest?.('canvas,#walk,#destination,#tour-start,#outbreak-hud,#outbreak-chime,#outbreak-fire,.campus-interact,.penalty-panel,.game-joystick-zone'))return;
  if(!activated||(withMusic()&&music.paused)||context?.state==='suspended'){activated=true;sync();}
 }
 function remember(){
  activated=true;
  try{localStorage.setItem(storageKey,control.value);}catch{/* Storage is optional. */}
  sync();
 }
 function toggle(){
  if(control.value==='off')control.value=previous;
  else{previous=control.value;control.value='off';}
  remember();
 }
 listen(control,'change',remember);
 listen(musicControl,'click',()=>{
  control.value=withMusic()? (withEffects()?'effects':'off') : (withEffects()?'both':'music');
  remember();
 });
 listen(mute,'click',toggle);
 listen(document,'click',gesture,true);
 listen(document,'pointerup',gesture,true);
 listen(document,'keydown',gesture,true);
 listen(document,'keydown',event=>{
  if(gamePanel&&event.code==='KeyM'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.closest?.('input,select,textarea,[contenteditable=true]')){
   event.preventDefault();toggle();
  }
 });
 listen(document,'visibilitychange',sync);
 listen(window,'pagehide',()=>{away=true;sync();});
 listen(window,'pageshow',()=>{away=false;sync();});
 function tone(hz,end,duration,amplitude,delay=0,type='sine'){
  const start=context.currentTime+delay,osc=context.createOscillator(),gain=context.createGain();
  osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(end,start+duration);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(amplitude,start+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  osc.connect(gain);gain.connect(effects);voices.add(osc);
  osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect();};
  osc.start(start);osc.stop(start+duration+.02);
 }
 function cue(name){
  if(!audible()||!withEffects()||context?.state!=='running'||!effects)return;
  switch(name){
   case 'bell':for(const [ratio,amp,time] of [[1,.12,2.8],[2.4,.045,1.7],[3,.024,1.2],[4.2,.012,.7]])tone(390*ratio,390*ratio,time,amp);break;
   case 'pop':tone(610,190,.13,.16);tone(830,460,.085,.055,.034);break;
   case 'rescue':tone(520,523,.25,.11);tone(655,659,.38,.1,.12);break;
   case 'win':for(const [i,hz] of [523,659,784,1046].entries())tone(hz,hz,.43,.085,i*.11);break;
   case 'round-end':tone(392,362,.26,.08);tone(330,294,.42,.075,.16);break;
   case 'kick':tone(125,49,.16,.28);tone(600,140,.045,.05,0,'triangle');break;
   case 'bounce':tone(185,74,.14,.19);tone(152,68,.1,.08,.15);break;
   case 'miss':tone(145,90,.17,.11);break;
   case 'score':tone(660,660,.20,.09);tone(880,880,.3,.08,.09);break;
  }
 }
 sync();musicControl.hidden=false;
 return {cue,beginOutbreak(activate){
  outbreak=true;activated ||= activate;sync();
 },game(panel){
  gamePanel=panel;
  if(panel){gameControls.prepend(musicControl);panel.append(gameControls);}
  else{outbreak=false;musicHome.prepend(musicControl);gameControls.remove();}
  sync();
 },dispose(){
  closed=true;music.pause();music.removeAttribute('src');music.load();gameControls.remove();musicControl.hidden=true;
  for(const voice of voices)voice.stop();if(context)void context.close().catch(()=>{});
 }};
}
