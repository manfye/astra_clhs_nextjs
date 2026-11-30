import * as THREE from 'three';
import {createJellyPulse} from './jelly-pulse.mjs';
import {groundShadow} from './ground-shadow.mjs';
import {moveWithCollision} from './campus-navigation.mjs';
import {disposeObject} from './campus-resources.mjs';
import {bellInteraction} from './campus/bell-interaction.mjs';

const $=id=>document.getElementById(id);
const rescueGoal=3;
const tau=Math.PI*2;
const evacuationSeconds=2;

function makeBeacon(){
 const group=new THREE.Group();
 group.name='Evacuation signal';
 const light=new THREE.MeshBasicMaterial({color:0x78f8df,side:THREE.DoubleSide});
 const landing=new THREE.Mesh(new THREE.RingGeometry(1.48,1.6,48),light);
 landing.rotation.x=-Math.PI/2;landing.position.y=.045;group.add(landing);
 const charge=new THREE.Mesh(new THREE.RingGeometry(1.26,1.43,48),light);
 charge.name='Evacuation progress';charge.rotation.copy(landing.rotation);charge.position.y=.05;
 group.add(charge);
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,2.25,8),new THREE.MeshStandardMaterial({color:0x40564e}));
 mast.position.y=1.125;group.add(mast);
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),light);
 lamp.position.y=2.35;group.add(lamp);
 return group;
}

// Choose a point on a walkable line, including when a round starts indoors.
function clearLine(nav,x,z,tx,tz){
 const length=Math.hypot(tx-x,tz-z),steps=Math.max(1,Math.ceil(length/.09));
 const sideX=length?(tz-z)*.07/length:0,sideZ=length?(x-tx)*.07/length:0;
 for(let i=1;i<=steps;i++){
  const px=x+(tx-x)*i/steps,pz=z+(tz-z)*i/steps;
  if(!nav.valid(px,pz)||!nav.valid(px+sideX,pz+sideZ)||!nav.valid(px-sideX,pz-sideZ))return false;
 }
 return true;
}
function nearby(nav,position,heading,distances,available=()=>true){
 for(const radius of distances){
  for(let i=0;i<24;i++){
   const angle=heading+Math.ceil(i/2)*(i%2?1:-1)*tau/24;
   const x=position.x+Math.sin(angle)*radius,z=position.z+Math.cos(angle)*radius;
   if(available(x,z)&&clearLine(nav,position.x,position.z,x,z))return {x,z};
  }
 }
}

function makeSurvivor(){
 const group=new THREE.Group();group.add(groundShadow());
 const cloth=new THREE.MeshStandardMaterial({color:0xe9ab46,roughness:.9});
 const skin=new THREE.MeshStandardMaterial({color:0xb77e59});
 const trousers=new THREE.MeshStandardMaterial({color:0x354647});
 const signal=new THREE.MeshBasicMaterial({color:0xffcf60});
 function part(geometry,material,x,y,z){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);return mesh;
 }
 part(new THREE.CapsuleGeometry(.235,.37,3,8),cloth,0,1.08,0);
 part(new THREE.SphereGeometry(.173,12,8),skin,0,1.65,0);
 const leg=new THREE.CapsuleGeometry(.09,.55,3,7);
 const arm=new THREE.CapsuleGeometry(.074,.29,3,7);
 for(const sign of [-1,1]){
  part(leg,trousers,sign*.115,.45,0);
  part(arm,cloth,sign*.28,sign>0?1.48:1.08,0).rotation.z=sign*.38;
 }
 const diamond=part(new THREE.OctahedronGeometry(.21),signal,0,2.16,0);
 diamond.scale.y=1.45;
 const ring=part(new THREE.RingGeometry(.7,.79,40),signal,0,.035,0);
 ring.rotation.x=-Math.PI/2;
 group.name='Survivor with amber signal';return group;
}

// The campus population shares the original compressed model and its materials.
// Only nearby figures are submitted to the GPU, in one batch per mesh primitive.
function makePopulation(model,capacity){
 const root=new THREE.Group(),parts=[];
 const shadow=groundShadow();model.add(shadow);
 model.updateMatrixWorld(true);
 model.traverse(source=>{
  if(!source.isMesh)return;
  const batch=new THREE.InstancedMesh(source.geometry,source.material,capacity);
  batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(batch);parts.push({source,batch});
 });
 const pose=new THREE.Object3D(),matrix=new THREE.Matrix4();
 function draw(actors,viewer,time,roundTime){
  let count=0;
  for(const a of actors){
   if(Math.hypot(a.x-viewer.x,a.z-viewer.z)>65)continue;
   const wave=Math.sin(time*4+a.phase);
   const size=a.scale*(a.poppedAt===undefined?1:Math.max(0,1-Math.max(0,roundTime-a.poppedAt-.16)*5));
   for(const {source,batch} of parts){
    const floating=source!==shadow;
    pose.position.set(a.x,a.y+(floating?wave*.12:0),a.z);
    pose.rotation.set(0,a.angle,floating?wave*.08:0);
    pose.scale.set(size,size*(floating?1+.045*wave:1),size);
    pose.updateMatrix();batch.setMatrixAt(count,matrix.multiplyMatrices(pose.matrix,source.matrixWorld));
   }
   count++;
  }
  for(const {batch} of parts){batch.count=count;batch.instanceMatrix.needsUpdate=true;}
 }
 return {root,draw,dispose(){for(const {batch} of parts)batch.dispose();disposeObject(model);}};
}

export function createOutbreak({audio,scene,camera,walker,controls,navigation,boundary,model,destinations,invalidate}){
 const group=new THREE.Group(),survivor=makeSurvivor(),beacon=makeBeacon(),forward=new THREE.Vector3();
 group.name='Campus zombie escape';
 const xs=boundary.map(p=>p[0]),zs=boundary.map(p=>p[1]);
 const sites=[];
 for(let x=Math.min(...xs)+9;x<Math.max(...xs);x+=18){
  for(let z=Math.min(...zs)+9;z<Math.max(...zs);z+=18)if(navigation.valid(x,z))sites.push({x,z});
 }
 for(const {spawn:[x,z]} of destinations)if(!sites.some(p=>Math.hypot(x-p.x,z-p.z)<8))sites.push({x,z});
 const population=makePopulation(model,sites.length+4);
 const pulse=createJellyPulse();group.add(population.root,survivor,beacon,pulse.root);
 const events=new AbortController(),on=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal:events.signal});
 const hud=$('outbreak-hud'),status=$('outbreak-status'),guide=$('outbreak-guide'),again=$('outbreak-again');
 const chime=$('outbreak-chime'),chimeState=$('chime-state');
 const chargeRing=beacon.getObjectByName('Evacuation progress').geometry;
 let snapshot=null,phase='idle',actors=[],rescued=0,time=0,nextHint=0,roundStart,signalFrom;
 let charged=true,frozenUntil=0,gaitTime=0,evacuation=0,nearest=Infinity,bell;
 const fire=$('outbreak-fire'),reticle=$('jelly-reticle'),tally=$('jelly-count');
 let score=0,popped=0,lastPulse=-Infinity;
 function shoot(){
  if(phase!=='running'||time-lastPulse<.4)return;
  lastPulse=time;
  const p=camera.position;
  const jelly=pulse.aim(actors,camera,a=>clearLine(navigation,p.x,p.z,a.x,a.z));
  pulse.play(camera,jelly);
  reticle.dataset.pulse=jelly?'hit':'cast';
  if(jelly){
   audio?.cue('pop');jelly.poppedAt=time;popped++;award(25);
   tally.textContent=popped+(popped===1?' jelly popped':' jellies popped');
  }
  invalidate();
 }
 function award(points){score+=points;$('outbreak-points').textContent=score+' pts';}
 const target=()=>rescued===rescueGoal?beacon:survivor;
 function heading(){camera.getWorldDirection(forward);return Math.atan2(forward.x,forward.z);}
 function placeSignal(){
  const angle=heading()+(rescued?Math.PI*.36:0),distances=[13,9,6,3,1.6];
  const open=(x,z)=>actors.every(a=>Math.hypot(x-a.x,z-a.z)>3);
  let p=nearby(navigation,camera.position,angle,distances,open)??nearby(navigation,camera.position,angle,distances);
  // A narrow classroom aisle may sit between samples. The previous approach is also a route out.
  const from=camera.position;
  if(!p&&signalFrom&&Math.hypot(signalFrom.x-from.x,signalFrom.z-from.z)>1.5&&
     clearLine(navigation,from.x,from.z,signalFrom.x,signalFrom.z))p=signalFrom;
  if(!p)return false;
  signalFrom={x:from.x,z:from.z};
  target().position.set(p.x,navigation.floorAt(p.x,p.z),p.z);return true;
 }
 function showHint(){
  const extracting=rescued===rescueGoal;
  const dx=target().position.x-camera.position.x,dz=target().position.z-camera.position.z;
  const angle=Math.atan2(dx,dz)-heading(),turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const where=Math.abs(turn)<.35?'ahead':Math.abs(turn)>2.55?'behind you':turn>0?'to your left':'to your right';
  const frozen=time<frozenUntil;
  const danger=frozen?'Jellies frozen':nearest<2.8?'Jellies within reach':nearest<5?'Jellies closing in':'';
  hud.dataset.alert=frozen?'frozen':nearest<2.8?'close':nearest<5?'near':'';
  const direction=(extracting?'Green beacon':'Amber signal')+' · '+Math.ceil(Math.hypot(dx,dz))+' m '+where;
  guide.textContent=(extracting&&evacuation>0?'Evacuation '+Math.floor(100*evacuation/evacuationSeconds)+'% · ':'')+direction+(danger?' · '+danger:'');
  chime.disabled=!charged||frozen;
  chimeState.textContent=frozen?'Frozen · '+Math.ceil(frozenUntil-time)+'s':charged?'Freeze jellies for 3s':extracting?'Last chime used':'Rescue to recharge';
 }
 function ring(){
  if(phase!=='running'||!charged||time<frozenUntil)return;
  charged=false;frozenUntil=time+3;
  bell??=bellInteraction(beacon,()=>{},audio?()=>audio.cue('bell'):undefined);
  bell.ring();showHint();invalidate();
 }
 const canvas=document.querySelector('canvas');
 let mouseLook=false;
 function releaseMouse(){
  mouseLook=false;
  if(canvas&&document.pointerLockElement===canvas)document.exitPointerLock();
 }
 if(canvas){
  on(canvas,'pointerdown',event=>{
   if(phase!=='running'||event.pointerType!=='mouse'||event.button!==0)return;
   if(document.pointerLockElement===canvas){shoot();return;}
   shoot();
   // Browsers require a fresh user gesture after loading the character model.
   try{canvas.requestPointerLock?.()?.catch(()=>{});}catch{/* Drag and keyboard look remain available. */}
  });
  on(document,'pointerlockchange',()=>{
   if(document.pointerLockElement===canvas){
    if(phase!=='running'){releaseMouse();return;}
    mouseLook=true;
    $('walk-help').textContent='Mouse to look · Click to shoot · WASD to move · Esc to leave';
   }else if(mouseLook){mouseLook=false;exit();}
  });
 }
 function finish(won){
  audio?.cue(won?'win':'round-end');
  if(won)award(250+Math.max(0,180-Math.floor(time)));
  phase='finished';fire.hidden=reticle.hidden=true;pulse.reset();releaseMouse();walker.stop();controls.enabled=false;
  status.textContent=won?'Everyone made it! Evacuated in '+time.toFixed(1)+'s.':'Caught by the jellies. '+rescued+' of '+rescueGoal+' rescued.';
  guide.textContent='';hud.dataset.alert='';chime.hidden=true;
  if(won){
   try{
    const key='clhs.outbreak.evacuation.best.v1',previous=Number(localStorage.getItem(key));
    if(previous>0&&previous<=time)guide.textContent='Personal best · '+previous.toFixed(1)+'s';
    else{localStorage.setItem(key,String(time));guide.textContent=previous>0?'New personal best!':'First successful evacuation';}
   }catch{/* Storage is optional in private browsing. */}
  }
  again.hidden=false;again.focus();invalidate();
 }
 function begin(){
  const p=roundStart;signalFrom=null;
  if(!walker.start(p.x,p.z,p.x+p.dx,p.z+p.dz))return;
  score=0;award(0);popped=0;lastPulse=-Infinity;tally.textContent='0 jellies popped';
  fire.hidden=reticle.hidden=false;reticle.dataset.pulse='';pulse.reset();
  phase='running';time=0;nextHint=0;rescued=0;again.hidden=true;
  charged=true;frozenUntil=0;gaitTime=0;evacuation=0;nearest=Infinity;chime.hidden=false;beacon.visible=false;
  chargeRing.setDrawRange(0,0);
  const points=sites.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)>7);
  for(const offset of [-.44,.70,1.8]){
   const site=nearby(navigation,p,heading()+offset,[10,8,6,4]);
   if(site&&points.every(a=>Math.hypot(a.x-site.x,a.z-site.z)>1.5))points.push(site);
  }
  actors=points.map(({x,z},i)=>({x,z,y:navigation.floorAt(x,z),phase:i*2.4,scale:1+(i%3)*.06,angle:i*2.4,speed:.48+i%4*.12}));
  group.visible=true;survivor.visible=true;
  if(!placeSignal()){exit();return;}
  const opening=nearby(navigation,p,heading(),[6,5,4],(x,z)=>
   Math.hypot(x-survivor.position.x,z-survivor.position.z)>3&&actors.every(a=>Math.hypot(x-a.x,z-a.z)>1.4));
  if(opening){
   const y=navigation.floorAt(opening.x,opening.z);
   actors.push({...opening,y,angle:Math.atan2(p.x-opening.x,p.z-opening.z),phase:0,scale:1,speed:.48});
   camera.lookAt(opening.x,y+1.3,opening.z);
  }
  status.textContent='Reach the amber signals. Shoot the zombie jellies. 0 of 3 rescued.';showHint();
  population.draw(actors,camera.position,0,0);invalidate();
 }
 function start(destination){
  if(snapshot)return;
  const walking=walker.active;
  snapshot={walking,position:camera.position.clone(),rotation:camera.quaternion.clone(),target:controls.target.clone(),fog:scene.fog};
  let [x,z]=destination.spawn,lookX=destination.target[0]-x,lookZ=destination.target[2]-z;
  if(walking||(camera.position.y<12&&navigation.valid(camera.position.x,camera.position.z))){
   x=camera.position.x;z=camera.position.z;camera.getWorldDirection(forward);lookX=forward.x;lookZ=forward.z;
  }
  roundStart={x,z,dx:lookX,dz:lookZ};
  scene.fog=new THREE.FogExp2(0x94a397,.026);scene.add(group);
  hud.hidden=false;document.body.classList.add('outbreak');audio?.game(hud.firstElementChild);begin();
 }
 function exit(){
  if(!snapshot)return;
  const saved=snapshot;snapshot=null;phase='idle';releaseMouse();walker.stop();group.removeFromParent();
  fire.hidden=reticle.hidden=true;pulse.reset();scene.fog=saved.fog;hud.hidden=true;chime.hidden=true;document.body.classList.remove('outbreak');audio?.game(null);
  bell?.dispose();bell=null;
  if(saved.walking){
   forward.set(0,0,-1).applyQuaternion(saved.rotation);
   walker.start(saved.position.x,saved.position.z,saved.position.x+forward.x,saved.position.z+forward.z);
  }else{controls.enabled=true;controls.target.copy(saved.target);}
  camera.position.copy(saved.position);camera.quaternion.copy(saved.rotation);
  if(!saved.walking){controls.update();$('outbreak-start').focus();}
  actors=[];invalidate();
 }
 function update(dt){
  if(phase!=='running')return;
  time+=dt;const p=camera.position;
  pulse.update(dt);
  if(time-lastPulse>=.4&&reticle.dataset.pulse)reticle.dataset.pulse='';
  const frozen=time<frozenUntil;
  if(!frozen)gaitTime+=dt;
  nearest=Infinity;
  for(let i=actors.length-1;i>=0;i--){
   const a=actors[i];
   if(a.poppedAt!==undefined){
    if(time-a.poppedAt>=.36)actors.splice(i,1);
    continue;
   }
   const dx=p.x-a.x,dz=p.z-a.z,distance=Math.hypot(dx,dz);
   if(distance>38)continue;
   nearest=Math.min(nearest,distance);
   if(frozen)continue;
   if(distance<.88&&time>2&&clearLine(navigation,a.x,a.z,p.x,p.z)){finish(false);return;}
   const chasing=distance<17;
   if(chasing)a.angle=Math.atan2(dx,dz);
   const speed=dt*a.speed*(chasing?1.35+rescued*.35:.35);
   const next=moveWithCollision({x:a.x,z:a.z},Math.sin(a.angle)*speed,Math.cos(a.angle)*speed,navigation.valid);
   if(!chasing&&Math.hypot(next.x-a.x,next.z-a.z)<speed*.4)a.angle+=1.6;
   a.x=next.x;a.z=next.z;a.y=navigation.floorAt(a.x,a.z);
  }
  population.draw(actors,p,gaitTime,time);survivor.rotation.y=Math.atan2(p.x-survivor.position.x,p.z-survivor.position.z);
  const goal=target().position,extracting=rescued===rescueGoal;
  if(Math.hypot(goal.x-p.x,goal.z-p.z)<(extracting?1.6:1.45)&&clearLine(navigation,p.x,p.z,goal.x,goal.z)){
   if(extracting){
    evacuation+=dt;
    const fraction=Math.min(1,evacuation/evacuationSeconds);
    chargeRing.setDrawRange(0,6*Math.floor(fraction*chargeRing.index.count/6));
    if(evacuation>=evacuationSeconds){finish(true);return;}
   }else{
    audio?.cue('rescue');rescued++;charged=true;award(100);
    beacon.visible=rescued===rescueGoal;survivor.visible=!beacon.visible;
    status.textContent=beacon.visible?'All three rescued! Hold the green beacon for 2s.':rescued+' of '+rescueGoal+' rescued. Bell recharged.';
    if(!placeSignal()){exit();return;}
    nextHint=0;
   }
  }
  if(time>=nextHint){showHint();nextHint=time+.22;}
 }
 on($('outbreak-exit'),'click',exit);on(again,'click',begin);
 on(fire,'click',()=>{shoot();canvas?.focus({preventScroll:true});});
 on(chime,'click',()=>{ring();document.querySelector('canvas')?.focus({preventScroll:true});});
 on(window,'keydown',event=>{
  if(!snapshot)return;
  if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();exit();}
  else if(event.code==='Enter'&&event.target.tagName==='CANVAS'){
   event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)shoot();
  }else if(event.code==='Space'&&event.target.tagName==='CANVAS'){
   event.preventDefault();if(!event.repeat)ring();
  }
 },{capture:true});
 return {start,update,get active(){return !!snapshot;},get running(){return phase==='running';},
  dispose(){events.abort();releaseMouse();bell?.dispose();group.removeFromParent();pulse.dispose();population.dispose();disposeObject(survivor);disposeObject(beacon);}};
}
