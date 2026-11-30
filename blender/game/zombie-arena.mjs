import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {buildBasin,arenaRadius,groundShadow} from './spore-basin.mjs';
import {disposeObject} from './campus-resources.mjs';

const el=id=>document.getElementById(id),canvas=el('arena');
const controller=new AbortController(),signal=controller.signal;
const on=(target,type,fn)=>target.addEventListener(type,fn,{signal});
const dest=new URLSearchParams(location.search).get('return')??'wide';
for(const link of [el('exit'),el('leave')])link.href='./index.html?view='+encodeURIComponent(dest);
const waves=[4,6,8];
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(66,1,.035,180);
camera.rotation.order='YXZ';
let renderer,art,model,draco,raf=0,phase='loading',disposed=false;
let yaw=0,pitch=0,time=0,previous=0,shotAt=-1,flashUntil=0,recoil=0,damageAt=-4;
let shield=100,cleared=0,wave=0,spawned=0,nextSpawn=0,advanceAt=0,messageUntil=0;
let marks=0,chain=0,lastHit=-Infinity,shots=0;
let movePointer=null,lookPointer=null,lastX=0,lastY=0,stickX=0,stickY=0;
const keys=new Set(),enemies=[],effects=[];
const forward=new THREE.Vector3(),delta=new THREE.Vector3(),ray=new THREE.Ray();
const aimSphere=new THREE.Sphere(),hitPoint=new THREE.Vector3(),muzzle=new THREE.Vector3();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;

function message(text,duration=3){
 el('brief').textContent=text;el('brief').hidden=false;messageUntil=time+duration;
}
function updateHud(){
 el('marks').textContent=String(marks);
 el('remaining').textContent=String(waves[wave]-spawned+enemies.length);
 el('shield').textContent=String(shield);el('bar').style.width=shield+'%';
 el('wave').textContent=(wave+1)+' / '+waves.length;el('score').textContent=String(cleared);
}
function clearInput(){
 keys.clear();movePointer=lookPointer=null;stickX=stickY=0;
 el('pad').firstElementChild.style.transform='';
}
function panel(state,title,body,button){
 phase=state;clearInput();el('overlay').hidden=false;el('heading').textContent=title;el('result').textContent=body;
 el('resume').textContent=button;el('resume').focus();el('pause').disabled=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock();
}
function pause(){
 if(phase==='playing')panel('paused','Paused','Your wave will resume where you left it.','Resume');
}
function begin(){
 for(const enemy of enemies)scene.remove(enemy.root);
 enemies.length=0;for(const effect of effects)releaseEffect(effect);effects.length=0;
 time=0;shotAt=-1;damageAt=-4;flashUntil=0;wave=0;spawned=0;nextSpawn=0;advanceAt=0;cleared=0;shield=100;
 marks=chain=shots=0;lastHit=-Infinity;recoil=0;
 yaw=pitch=0;camera.position.set(0,1.55,2);camera.rotation.set(0,0,0,'YXZ');
 phase='playing';clearInput();el('overlay').hidden=true;el('pause').disabled=false;updateHud();
 message(coarse?'Move with the pad. Swipe to look. Tap Pulse to fire.':'Clear three waves of spore zombies.');
 canvas.focus();previous=0;schedule();
}
function resume(){
 if(phase==='error'){location.reload();return;}
 if(phase==='lost'||phase==='won'){begin();return;}
 if(phase!=='paused')return;
 phase='playing';el('overlay').hidden=true;el('pause').disabled=false;canvas.focus();previous=0;schedule();
}
function spawn(){
 // The first approach is visible immediately. Later arrivals come from different gates.
 const angle=spawned===0&&wave===0?0:((spawned*3+wave*2)%8)*Math.PI/4;
 const root=model.clone(true);root.position.set(Math.sin(angle)*10.7,0,-Math.cos(angle)*10.7);
 root.rotation.y=Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z);
 const runner=wave>0&&spawned%3===1;
 if(runner)root.scale.set(.82,.82,.82);
 scene.add(root);
 const joint=s=>root.getObjectByName('Spore'+s);
 enemies.push({root,body:joint('Body'),head:joint('Head'),arms:[joint('ArmL'),joint('ArmR')],legs:[joint('LegL'),joint('LegR')],
  step:spawned*1.7,speed:(.64+.13*wave+.07*(spawned%3))*(runner?1.85:1)});
 spawned++;nextSpawn=time+Math.max(.9,2.15-wave*.37);
}
function releaseEffect(effect){
 scene.remove(effect.obj);effect.obj.geometry.dispose();effect.obj.material.dispose();
}
function visualPulse(end,hit){
 art.tool.getWorldPosition(muzzle);const path=new THREE.BufferGeometry().setFromPoints([muzzle,end]);
 const beam=new THREE.Line(path,new THREE.LineBasicMaterial({color:hit?'#ffe2aa':'#a5ffdf',transparent:true,opacity:1,depthWrite:false}));
 scene.add(beam);effects.push({obj:beam,start:time,life:.13});
 if(!hit)return;
 const points=[];
 for(let i=0;i<14;i++){
  const a=i*2.4,d=(i%4+1)*.14;
  points.push(end.clone(),new THREE.Vector3(end.x+Math.cos(a)*d,end.y+Math.sin(i*1.5)*.45,end.z+Math.sin(a)*d));
 }
 const flare=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),
  new THREE.LineBasicMaterial({color:'#e4ffab',transparent:true,depthWrite:false}));scene.add(flare);
 effects.push({obj:flare,start:time,life:.24});
}
function fire(){
 if(phase!=='playing'||time-shotAt<.19)return;
 shotAt=time;recoil=.055;shots++;
 ray.set(camera.position,camera.getWorldDirection(forward));let closest=36,which=-1;
 for(let i=0;i<enemies.length;i++){
  for(const [height,radius] of [[.92,.54],[1.58,.43]]){
   aimSphere.center.copy(enemies[i].root.position);aimSphere.center.y=height*enemies[i].root.scale.y;aimSphere.radius=radius*enemies[i].root.scale.x;
   if(ray.intersectSphere(aimSphere,hitPoint)){
    const distance=hitPoint.distanceTo(camera.position);
    if(distance<closest){closest=distance;which=i;}
   }
  }
 }
 const target=ray.at(closest,new THREE.Vector3());
 if(which>=0){
  const [enemy]=enemies.splice(which,1);scene.remove(enemy.root);cleared++;
  chain=time-lastHit<=4?Math.min(4,chain+1):1;lastHit=time;
  const earned=100*chain;marks+=earned;updateHud();
  message('+'+earned+(chain>1?' · '+chain+'× streak':''),.85);
  flashUntil=time+.17;el('reticle').classList.add('hit');
 }else{chain=0;}
 visualPulse(target,which>=0);
}
function resultLine(){
 const accuracy=shots?Math.round(100*cleared/shots):0;
 return marks+' points · '+accuracy+'% accuracy · '+cleared+' cleared';
}
function look(dx,dy){
 yaw-=dx;pitch=THREE.MathUtils.clamp(pitch-dy,-1.20,1.20);camera.rotation.set(pitch,yaw,0,'YXZ');
}
function move(dt){
 look(((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*dt*1.8,
      ((keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0))*dt*1.3);
 const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stickX;
 const z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))+stickY;
 const speed=4.2*dt/Math.max(1,Math.hypot(x,z));
 camera.position.x+=(Math.cos(yaw)*x+Math.sin(yaw)*z)*speed;
 camera.position.z+=(-Math.sin(yaw)*x+Math.cos(yaw)*z)*speed;
 const radius=Math.hypot(camera.position.x,camera.position.z);
 if(radius>arenaRadius){camera.position.x*=arenaRadius/radius;camera.position.z*=arenaRadius/radius;}
}
function update(dt){
 time+=dt;move(dt);
 if(keys.has('Space'))fire();
 if(spawned<waves[wave]&&time>=nextSpawn)spawn();
 for(const enemy of enemies){
  delta.copy(camera.position).sub(enemy.root.position);delta.y=0;
  const distance=delta.length();
  enemy.root.rotation.y=Math.atan2(delta.x,delta.z);
  if(distance>.77)enemy.root.position.addScaledVector(delta,Math.min(enemy.speed*dt,distance-.77)/distance);
  enemy.step+=dt*(3.6+wave*.38);
  const gait=Math.sin(enemy.step);
  enemy.body.position.y=.81+Math.abs(gait)*.035;
  enemy.head.rotation.z=Math.sin(enemy.step*.6)*.10;
  enemy.arms.forEach((arm,i)=>arm.rotation.x=-.40+gait*(i?-.18:.18));
  enemy.legs.forEach((leg,i)=>leg.rotation.x=gait*(i?-.32:.32));
  if(distance<1.16&&time-damageAt>1.05){
   shield=Math.max(0,shield-20);damageAt=time;updateHud();message('Shield hit',.7);
   if(shield===0){panel('lost','Shield depleted',resultLine(),'Play again');return;}
  }
 }
 if(spawned===waves[wave]&&!enemies.length){
  if(wave===waves.length-1){panel('won','Basin cleared',resultLine(),'Play again');return;}
  if(!advanceAt){advanceAt=time+1.8;shield=Math.min(100,shield+20);updateHud();message('Wave cleared · Shield recharged',1.65);}
  else if(time>=advanceAt){wave++;spawned=0;nextSpawn=time;advanceAt=0;updateHud();message('Wave '+(wave+1)+' · Watch for small, fast runners',2);}
 }
 for(let i=effects.length-1;i>=0;i--){
  const e=effects[i],t=(time-e.start)/e.life;
  if(t>=1){releaseEffect(e);effects.splice(i,1);}else e.obj.material.opacity=1-t;
 }
 recoil=Math.max(0,recoil-dt*.36);art.tool.position.z=-.43+(reduced?0:recoil);
 if(!reduced)art.dust.rotation.y=time*.008;
 if(time>=flashUntil)el('reticle').classList.remove('hit');
 if(time>=messageUntil)el('brief').hidden=true;
}
function schedule(){if(!disposed&&!raf&&phase==='playing'&&!document.hidden)raf=requestAnimationFrame(frame);}
function frame(stamp){
 raf=0;if(disposed||phase!=='playing'||document.hidden)return;
 const dt=previous?Math.min((stamp-previous)/1000,.10):0;previous=stamp;
 update(dt);renderer.render(scene,camera);schedule();
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 if(art)art.tool.position.x=.245*Math.min(1,camera.aspect/1.48);
 renderer?.setSize(innerWidth,innerHeight,false);
 if(renderer&&art&&phase!=='playing')renderer.render(scene,camera);
}
on(window,'resize',resize);on(window,'blur',pause);
on(document,'visibilitychange',()=>{if(document.hidden)pause();});
on(el('pause'),'click',pause);on(el('resume'),'click',resume);
const gameKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']);
on(window,'keydown',e=>{
 if(e.code==='Escape'){pause();return;}
 if(phase==='playing'&&gameKeys.has(e.code)){e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)fire();}
});
on(window,'keyup',e=>keys.delete(e.code));
on(document,'pointerlockchange',()=>{if(!document.pointerLockElement&&phase==='playing')pause();});
on(canvas,'pointerdown',e=>{
 if(phase!=='playing'||e.button!==0)return;
 canvas.focus();
 if(e.pointerType==='mouse'){
  fire();
  if(!document.pointerLockElement){
   try{canvas.requestPointerLock?.()?.catch(()=>{});}catch{/* Drag to look is available. */}
  }
 }
 lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
 if(e.pointerType!=='mouse')canvas.setPointerCapture(e.pointerId);
});
on(document,'pointermove',e=>{
 if(phase!=='playing')return;
 if(document.pointerLockElement===canvas)look(e.movementX*.0024,e.movementY*.0024);
 else if(e.pointerId===lookPointer){look((e.clientX-lastX)*.005,(e.clientY-lastY)*.005);lastX=e.clientX;lastY=e.clientY;}
});
function updatePad(e){
 const box=el('pad').getBoundingClientRect();
 const dx=(e.clientX-box.left-box.width/2)/32,dy=(e.clientY-box.top-box.height/2)/32,div=Math.max(1,Math.hypot(dx,dy));
 stickX=dx/div;stickY=dy/div;el('pad').firstElementChild.style.transform='translate('+stickX*23+'px,'+stickY*23+'px)';
}
on(el('pad'),'pointerdown',e=>{if(phase!=='playing')return;movePointer=e.pointerId;el('pad').setPointerCapture(e.pointerId);updatePad(e);});
on(el('pad'),'pointermove',e=>{if(e.pointerId===movePointer)updatePad(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])on(document,type,e=>{
 if(lookPointer===e.pointerId)lookPointer=null;
 if(movePointer===e.pointerId){movePointer=null;stickX=stickY=0;el('pad').firstElementChild.style.transform='';}
});
on(el('pulse'),'click',fire);
on(canvas,'webglcontextlost',e=>{e.preventDefault();panel('error','Graphics paused','Reload the arena to restore graphics.','Reload');});
on(window,'pagehide',e=>{
 if(e.persisted){pause();return;}
 disposed=true;controller.abort();cancelAnimationFrame(raf);
 model?.removeFromParent();if(model)scene.add(model);disposeObject(scene);draco?.dispose();renderer?.dispose();
});
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.25:1.6));
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 art=buildBasin(scene,camera);resize();renderer.render(scene,camera);el('brief').textContent='Opening the basin…';
 draco=new DRACOLoader().setDecoderPath('./vendor/addons/libs/draco/gltf/');
 const asset=await new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).loadAsync('./arcade/spore-zombie.glb');
 if(disposed)disposeObject(asset.scene);
 else{
  model=asset.scene;model.add(groundShadow());
  for(const name of ['Body','Head','ArmL','ArmR','LegL','LegR'])if(!model.getObjectByName('Spore'+name))throw new Error('Incomplete zombie model');
  begin();if(document.hidden)pause();
 }
}catch(error){
 if(!disposed){console.error(error);panel('error','Arena unavailable','Check the connection and try again.','Retry');}
}
