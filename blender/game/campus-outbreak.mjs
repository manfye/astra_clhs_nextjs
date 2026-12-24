import * as THREE from 'three';
import {groundShadow} from './ground-shadow.mjs';
import {disposeObject} from './campus-resources.mjs';
import {bellInteraction} from './campus/bell-interaction.mjs';
import {createArsenal,createHealth,chooseKind,damageAt,meleeRules,stages,undead} from './outbreak-rules.mjs';
import {createPaths} from './outbreak-paths.mjs';
import {createWalls} from './outbreak-walls.mjs';
import {outbreakPlaces,hallPlace,indoors,playArea} from './outbreak-places.mjs';
import {createHorde,rayToUndead} from './outbreak-horde.mjs';
import {createArms,createShotEffects} from './outbreak-arms.mjs';

const $=id=>document.getElementById(id);
const rescueGoal=3,standSeconds=20,stunSeconds=3,capacity=34;
const hipView=66,recordKey='clhs.outbreak.score.best.v2';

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

/** A straight walkable line between two standing points, following ramps and storeys. */
function clearLine(navigation,x,z,tx,tz,floor,toFloor){
 const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.12));let y=floor??navigation.floorAt(x,z);
 for(let i=1;i<=steps;i++){y=navigation.support(x+(tx-x)*i/steps,z+(tz-z)*i/steps,y);if(y===null)return false;}
 return toFloor===undefined||Math.abs(y-toFloor)<.6;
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


function makePickups(count=10){
 const root=new THREE.Group(),shell=new THREE.MeshStandardMaterial({color:0x24443a,roughness:.5}),core=new THREE.MeshBasicMaterial({color:0x6dffd0,toneMapped:false});
 const box=new THREE.BoxGeometry(.3,.17,.2),band=new THREE.BoxGeometry(.31,.05,.21);
 const items=Array.from({length:count},()=>{const mesh=new THREE.Group();mesh.add(new THREE.Mesh(box,shell),new THREE.Mesh(band,core));mesh.visible=false;root.add(mesh);return {mesh,until:0};});
 let next=0;
 return {root,items,drop(x,y,z,time){const item=items[next=(next+1)%count];item.until=time+25;item.y=y+.28;item.mesh.position.set(x,item.y,z);item.mesh.visible=true;},
  reset(){for(const item of items)item.mesh.visible=false;},dispose(){box.dispose();band.dispose();shell.dispose();core.dispose();}};
}

export function createOutbreak({audio,scene,campus,camera,walker,controls,navigation,layout,invalidate,random=Math.random}){
 const group=new THREE.Group();group.name='Campus zombie escape';
 const survivor=makeSurvivor(),beacon=makeBeacon(),horde=createHorde(capacity),arms=createArms(),effects=createShotEffects(),pickups=makePickups();
 group.add(horde.root,survivor,beacon,effects.root,pickups.root);
 const paths=createPaths(navigation,layout.boundary),route=createPaths(navigation,layout.boundary,paths.shared),places=outbreakPlaces(layout);
 let walls=null,sites=[],site=null,routeLength=0,guide=new THREE.Vector3(),guideReady=false;
 const events=new AbortController(),on=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal:events.signal});
 const hud=$('outbreak-hud'),menu=$('outbreak-menu'),play=$('outbreak-play'),again=$('outbreak-again'),fire=$('outbreak-fire'),chime=$('outbreak-chime');
 const chargeRing=beacon.getObjectByName('Evacuation progress').geometry;
 const canvas=document.querySelector('body>canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)');
 const forward=new THREE.Vector3(),direction=new THREE.Vector3(),side=new THREE.Vector3(),rise=new THREE.Vector3(),point=new THREE.Vector3(),muzzle=new THREE.Vector3();
 let snapshot=null,phase='idle',roundStart,arsenal,health,actors=[],time=0,stage=0,rescued=0,held=0,score=0,bestScore=0;
 let safeUntil=0,nextSpawn=0,nextFlood=0,nextHint=0,charged=true,stunnedUntil=0,recoil=0,settle=0,aiming=false,locked=false,bell,signalNear=false;
 let stats,moved,streak=0,streakUntil=0,feedUntil=0,bannerUntil=0,hurtUntil=0,markUntil=0,nextGroan=0,nextBeat=0;

 const text=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value;};
 const target=()=>rescued===rescueGoal?beacon:survivor;
 /** Height of the floor under the player. */
 const feet=()=>walker.floor??camera.position.y-1.68;
 const sight=a=>clearLine(navigation,a.x,a.z,camera.position.x,camera.position.z,a.floor,feet());
 const living=()=>actors.filter(a=>a.diedAt===undefined);
 const heading=()=>{camera.getWorldDirection(forward);return Math.atan2(forward.x,forward.z);};
 function award(points,label){score+=points;text('outbreak-points',score.toLocaleString('en')+' pts');if(label){text('outbreak-feed','+'+points+' '+label);hud.dataset.feed='on';feedUntil=time+1.1;}}
 function banner(title,detail,seconds=3){text('outbreak-banner-title',title);text('outbreak-banner-detail',detail);hud.dataset.banner='on';bannerUntil=time+seconds;}

 const buzz=ms=>{if(coarse.matches&&!reduced.matches)navigator.vibrate?.(ms);};

 // --- shooting
 /** Distance a shot travels before a wall, the floor or a piece of furniture stops it. */
 function openRange(origin,dir,range){
  const hit=walls?walls.cast(origin,dir,range):Infinity;
  // Beyond the indexed buildings, and in rounds without a model, the walking map stands in.
  for(let t=.3;t<Math.min(range,hit);t+=.3){
   const x=origin.x+dir.x*t,z=origin.z+dir.z*t;
   if(walls?.contains(x,z))continue;
   if(!navigation.valid(x,z)&&!(origin.y>3&&navigation.storeys.floorsAt(x,z).length))return t;
   if(origin.y+dir.y*t<navigation.floorAt(x,z))return t;
  }
  return Math.min(range,hit);
 }
 function trace(dir,range,ease){
  let hit=null;
  for(const a of actors){
   if(a.diedAt!==undefined||time-a.bornAt<.35)continue;
   const found=rayToUndead(camera.position,dir,a,ease);
   if(found&&found.distance<range&&(!hit||found.distance<hit.distance))hit={...found,actor:a};
  }
  const clear=openRange(camera.position,dir,Math.min(range,hit?.distance??range));
  if(hit&&clear>=hit.distance-.3)return hit;
  return {distance:clear,actor:null,solid:clear<range};
 }
 function wound(a,amount,{head=false,dir=forward,source='shot'}={}){
  a.health-=amount;a.hitAt=time;
  if(a.kind!=='brute'||source==='bash')a.strike=undefined;
  if(a.health>0)return false;
  a.diedAt=time;a.headless=head&&source!=='bash';a.fallSide=Math.sin(a.angle)*dir.x+Math.cos(a.angle)*dir.z<0?1:-1;
  stats.kills++;if(head)stats.heads++;
  streak=time<streakUntil?streak+1:1;streakUntil=time+2.6;
  const base=undead[a.kind].score*(head?2:1),name=head?'HEADSHOT':a.kind==='brute'?'BRUTE DOWN':source==='bash'?'BASH':'KILL';
  award(base*Math.min(streak,5),name+(streak>1?' ×'+Math.min(streak,5):''));
  audio?.cue(head?'headshot':'splat');
  if(random()<(arsenal.lowReserve?.65:.2)||a.kind==='brute')pickups.drop(a.x,a.y,a.z,time);
  return true;
 }
 function shoot(){
  const id=arsenal.current,w=arsenal.rule,assist=locked?1:1.45;
  const spread=arsenal.spread(aiming,moved>.6);
  camera.updateMatrixWorld(true);arms.fire(id);arms.muzzle(muzzle);
  camera.getWorldDirection(forward);side.set(1,0,0).applyQuaternion(camera.quaternion);rise.set(0,1,0).applyQuaternion(camera.quaternion);
  let landed=false,head=false,killed=false,struck=new Map();stats.shots++;
  for(let i=0;i<w.pellets;i++){
   const r=spread*Math.sqrt(random()),angle=random()*Math.PI*2;
   direction.copy(forward).addScaledVector(side,Math.cos(angle)*r).addScaledVector(rise,Math.sin(angle)*r).normalize();
   const hit=trace(direction,w.range,assist);point.copy(camera.position).addScaledVector(direction,hit.distance);
   if(i<6)effects.tracer(muzzle,point,id==='scatter');
   if(hit.actor){
    landed=true;head||=hit.head;const e=struck.get(hit.actor)??{damage:0,head:0};
    e.damage+=damageAt(id,hit.distance,hit.head);e.head+=hit.head?1:0;struck.set(hit.actor,e);
    effects.burst(point,'ichor',w.pellets>1?4:9,direction,hit.actor.y);
   }else if(hit.solid)effects.burst(point,'dust',w.pellets>1?3:7,direction,point.y-1.5);
  }
  for(const [a,e] of struck)killed=wound(a,e.damage,{head:w.pellets>1?e.head>w.pellets/3:e.head>0,dir:forward})||killed;
  if(landed){stats.hits++;hud.dataset.mark=killed?'kill':head?'head':'hit';markUntil=time+.14;if(!killed)audio?.cue('hit');}
  audio?.cue(id==='scatter'?'scatter':'rifle');
  buzz(id==='scatter'?35:12);const kick=w.kick*(aiming?.62:1);recoil+=kick;camera.rotation.y+=(random()-.5)*kick*.5;
 }
 function bash(){
  if(phase!=='running'||!arsenal.melee())return;
  arms.bash();audio?.cue('swing');camera.getWorldDirection(forward);let hits=0;
  for(const a of living()){
   const dx=a.x-camera.position.x,dz=a.z-camera.position.z,d=Math.hypot(dx,dz);
   if(d>meleeRules.reach+(a.scale-1)||(dx*forward.x+dz*forward.z)<d*.45||!sight(a))continue;
   hits++;wound(a,meleeRules.damage,{dir:forward,source:'bash'});a.shove={x:dx/(d||1)*4.2,z:dz/(d||1)*4.2};
   effects.burst(point.set(a.x,a.y+1.3*a.scale,a.z),'ichor',8,forward,a.y);
  }
  if(hits){hud.dataset.mark='hit';markUntil=time+.14;audio?.cue('hit');}
 }

 // --- the horde
 function spawnOne(){
  const p=camera.position,limit=paths.reach,near=Math.min(12,limit*.45),far=Math.min(26,Math.max(near+2,limit));
  camera.getWorldDirection(forward);
  const inside=indoors(p.x,p.z,feet()),fits=(x,z,floor)=>{
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(inside&&!indoors(x,z,floor))return false;
   if(d<5&&Math.abs(floor-feet())<2||living().some(a=>Math.hypot(a.x-x,a.z-z)<1.2))return false;
   // Appearing close in plain view feels unfair.
   return d>15||(dx*forward.x+dz*forward.z)<d*.5||!clearLine(navigation,p.x,p.z,x,z,feet(),floor);
  };
  // The next room or corridor first, then anywhere within reach.
  const spot=paths.pick(near,far,random,fits,40)??paths.pick(near*.6,far+12,random,fits,40);
  if(!spot)return false;
  let kind=chooseKind(stage,random);if(kind==='brute'&&living().filter(a=>a.kind==='brute').length>=(stage>3?2:1))kind='walker';
  const a=horde.spawn(kind,spot.x,spot.floor,spot.z,time,random);a.floor=spot.floor;
  a.angle=Math.atan2(p.x-a.x,p.z-a.z);actors.push(a);return true;
 }
 function hurt(a){
  const damage=undead[a.kind].damage,dx=a.x-camera.position.x,dz=a.z-camera.position.z;
  const angle=heading()-Math.atan2(dx,dz);
  hud.style?.setProperty('--hurt-from',angle*180/Math.PI+'deg');hud.dataset.hurt='on';hurtUntil=time+.55;
  audio?.cue('hurt');buzz(60);if(!reduced.matches){recoil+=.03;camera.rotation.y+=(random()-.5)*.05;}
  if(health.hurt(damage))finish(false);
 }
 function stepHorde(dt){
  const p=camera.position,stunned=time<stunnedUntil;let nearest=Infinity,voice=null;
  for(let i=actors.length-1;i>=0;i--){
   const a=actors[i];
   if(a.diedAt!==undefined){if(horde.expired(a,time))actors.splice(i,1);continue;}
   a.stunned=stunned;
   if(a.shove){
    const next=navigation.move(a,a.shove.x*dt,a.shove.z*dt);a.x=next.x;a.z=next.z;a.floor=next.floor;
    a.shove.x*=Math.exp(-7*dt);a.shove.z*=Math.exp(-7*dt);if(Math.hypot(a.shove.x,a.shove.z)<.2)a.shove=undefined;
   }
   const dx=p.x-a.x,dz=p.z-a.z,distance=Math.hypot(dx,dz),rule=undead[a.kind];
   if(distance<nearest&&Math.abs(a.floor-feet())<2){nearest=distance;voice=a;}
   if(stunned||!horde.ready(a,time)||time-a.hitAt<(a.kind==='brute'?.04:.22))continue;
   // Lost behind the player for good: return it to the director.
   if(distance>48){actors.splice(i,1);continue;}
   const reach=rule.reach,sees=distance<9&&sight(a);
   if(a.strike!==undefined){
    if(!a.landed&&time-a.strike>=rule.windup){a.landed=true;if(distance<reach+.35&&sees&&time>=safeUntil){safeUntil=time+.45;hurt(a);if(phase!=='running')return nearest;}}
    if(time-a.strike>=rule.windup+.95){a.strike=undefined;a.landed=false;}
    a.angle=turn(a.angle,Math.atan2(dx,dz),dt*3);continue;
   }
   if(distance<reach&&sees){a.strike=time;a.landed=false;continue;}
   let gx=p.x,gz=p.z;
   if(!sees){const next=paths.next(a.x,a.z,a.floor);if(next){gx=next.x;gz=next.z;a.lost=0;}else{a.lost=(a.lost??0)+dt;if(a.lost>4){actors.splice(i,1);continue;}}}
   const wish=Math.atan2(gx-a.x,gz-a.z);a.angle=turn(a.angle,wish,dt*(a.kind==='runner'?9:5.5));
   const speed=a.speed*(1+stage*.04),length=Math.min(speed*dt,Math.hypot(gx-a.x,gz-a.z)||0);
   let mx=Math.sin(wish)*length,mz=Math.cos(wish)*length;
   for(const b of actors){
    if(b===a||b.diedAt!==undefined||Math.abs(b.floor-a.floor)>1.5)continue;
    const ox=a.x-b.x,oz=a.z-b.z,d=Math.hypot(ox,oz);if(d>.72||d<.001)continue;
    const push=(.72-d)*dt*3;mx+=ox/d*push;mz+=oz/d*push;
   }
   const next=navigation.move(a,mx,mz),walked=Math.hypot(next.x-a.x,next.z-a.z);
   a.x=next.x;a.z=next.z;a.floor=next.floor;a.y+=(a.floor-a.y)*Math.min(1,dt*12);
   a.gait+=walked/(a.kind==='runner'?.42:.27)/a.scale;
  }
  if(voice&&time>nextGroan&&nearest<22&&!stunned){audio?.cue('groan',Math.max(.15,1-nearest/24));nextGroan=time+1.3+random()*2.4;}
  return nearest;
 }
 const turn=(from,to,most)=>{const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));return from+Math.max(-most,Math.min(most,d));};

 // --- mission
 /** A reachable standing point inside a room, corridor or the hall. Distances come from the route map. */
 function pointIn(box){
  for(let i=0;i<60;i++){
   const x=box.x0+(box.x1-box.x0)*random(),z=box.z0+(box.z1-box.z0)*random(),floor=box.floor===undefined?(navigation.valid(x,z)?navigation.floorAt(x,z):null):navigation.standAt(x,z,box.floor);
   if(floor===null||box.floor!==undefined&&Math.abs(floor-box.floor)>.5)continue;
   const far=route.distance(x,z,floor);if(Number.isFinite(far))return {...route.snap(x,z,floor),far,name:box.name,kind:box.kind};
  }
  return null;
 }
 /** Each survivor waits in a different part of the school, one of them always upstairs. */
 function placeSignal(){
  const p=camera.position;route.flood(p.x,p.z,400,feet(),playArea);
  if(rescued===rescueGoal)site=pointIn(hallPlace);
  else{
   const options=sites.map(kind=>{
    const rooms=places.filter(b=>b.kind===kind).map(pointIn).filter(Boolean);
    const clear=rooms.filter(r=>r.far>=22).sort((a,b)=>a.far-b.far);
    // Not always the nearest door, but never the far end of the campus.
    return clear[Math.floor(random()*Math.min(4,clear.length))]??rooms.at(-1);
   }).filter(Boolean).sort((a,b)=>a.far-b.far);
   site=options[0];if(site)sites=sites.filter(kind=>kind!==site.kind);
  }
  if(!site)return false;
  target().position.set(site.x,site.floor,site.z);signalNear=false;guideReady=false;
  route.flood(site.x,site.z,400,site.floor,playArea);findWay();return true;
 }
 /** Point a few steps along the walking route, so the marker leads through doors and up stairs. */
 function findWay(){
  const p=camera.position,goal=target().position;let x=p.x,z=p.z,floor=feet();
  routeLength=route.distance(x,z,floor);
  if(Math.hypot(goal.x-x,goal.z-z)<14&&clearLine(navigation,x,z,goal.x,goal.z,floor,goal.y))point.set(goal.x,goal.y+2,goal.z);
  else{
   for(let i=0;i<16;i++){
    const next=route.next(x,z,floor);if(!next||next.x===x&&next.z===z)break;
    // Stop at the last point in plain view.
    if(i>5&&!clearLine(navigation,p.x,p.z,next.x,next.z,feet(),next.floor))break;
    ({x,z,floor}=next);
   }
   point.set(x,floor+1.45,z);
  }
  if(guideReady)guide.lerp(point,.45);else guide.copy(point);guideReady=true;
 }
 function objective(){
  const waiting=rescued<rescueGoal;
  text('outbreak-status',waiting?'Find survivor '+(rescued+1)+' of '+rescueGoal:signalNear?'Hold the hall':'Get to the school hall');
 }
 function showHint(nearest){
  findWay();
  const angle=Math.atan2(guide.x-camera.position.x,guide.z-camera.position.z)-heading(),bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  const rise=target().position.y-feet(),where=Math.abs(rise)>2?(rise>0?'upstairs':'downstairs'):Math.abs(bearing)<.6?'ahead':Math.abs(bearing)>2.4?'behind you':bearing>0?'to your left':'to your right';
  text('outbreak-guide',held>0?'Evacuation '+Math.floor(held/standSeconds*100)+'%':site.name+' · '+(Number.isFinite(routeLength)?Math.ceil(routeLength)+' m · ':'')+where);
  hud.dataset.alert=time<stunnedUntil?'frozen':nearest<4?'close':'';
  const stunned=time<stunnedUntil;chime.disabled=!charged||stunned;
  text('chime-state',stunned?'Stunned · '+Math.ceil(stunnedUntil-time)+'s':charged?'Stun the horde for 3s':'Rescue to recharge');
 }
 function marker(){
  const node=$('outbreak-marker');if(!node.style)return;
  node.hidden=target().position.distanceTo(camera.position)<3.4;if(node.hidden)return;
  point.copy(guide);
  point.project(camera);const behind=point.z>1;
  let x=point.x,y=point.y;if(behind){x=-x;y=-.8;const m=Math.max(Math.abs(x),.001);x=x/m*.92;}
  const wide=innerWidth/2,tall=innerHeight/2;const edge=1-36/wide;x=Math.max(-edge,Math.min(edge,x));y=Math.max(coarse.matches?-.12:-.6,Math.min(.62,y));
  node.style.transform='translate('+Math.round(wide+x*wide)+'px,'+Math.round(tall-y*tall)+'px) translate(-50%,-50%)';
  text('outbreak-distance',(Number.isFinite(routeLength)?Math.round(routeLength):Math.round(target().position.distanceTo(camera.position)))+' m');node.dataset.kind=rescued===rescueGoal?'beacon':'survivor';
 }
 function mission(dt){
  const p=camera.position,goal=target().position,distance=Math.hypot(goal.x-p.x,goal.z-p.z);
  if(rescued<rescueGoal){
   if(distance>1.7||!clearLine(navigation,p.x,p.z,goal.x,goal.z,feet(),goal.y))return;
   rescued++;stage=rescued;charged=true;health.heal(40);arsenal.resupply();award(250,'SURVIVOR SAFE');audio?.cue('rescue');
   beacon.visible=rescued===rescueGoal;survivor.visible=!beacon.visible;
   if(!placeSignal()){exit();return;}
   if(beacon.visible)banner('All survivors safe','Get to the school hall');
   else banner('Survivor safe','Next: '+site.name);
   objective();nextFlood=0;nextHint=0;return;
  }
  const inside=distance<4.2&&Math.abs(goal.y-feet())<1;
  if(inside&&!signalNear){signalNear=true;stage=4;banner('Last stand','Hold the beacon for '+standSeconds+' seconds');objective();nextSpawn=time;}
  if(inside){
   held=Math.min(standSeconds,held+dt);chargeRing.setDrawRange(0,6*Math.floor(held/standSeconds*chargeRing.index.count/6));
   if(held>=standSeconds)finish(true);
  }
 }
 function ring(){
  if(phase!=='running'||!charged||time<stunnedUntil)return;
  charged=false;stunnedUntil=time+stunSeconds;
  bell??=bellInteraction(beacon,()=>{},audio?()=>audio.cue('bell'):undefined);bell.ring();showHint(Infinity);invalidate();
 }

 // --- menus and round state
 let round=null,challenge=null;
 function lockMouse(){
  if(!canvas)return;
  if(coarse.matches||!canvas.requestPointerLock){setLoose();return;}
  try{canvas.requestPointerLock()?.catch(setLoose);}catch{setLoose();}
 }
 /** Embedded browsers may refuse to capture the mouse. Its movement then turns the view directly. */
 let loose=false,explained=false,edge={x:0,y:0},mouse=null;
 function setLoose(){
  if(document.pointerLockElement===canvas)return;
  loose=true;
  if(!explained&&!coarse.matches&&phase==='running'){explained=true;banner('Move the mouse to look','Push it to the edge to keep turning',4);}
 }
 function freeMouse(){if(canvas&&document.pointerLockElement===canvas)document.exitPointerLock();}
 function release(){edge={x:0,y:0};mouse=null;aiming=false;arsenal?.hold(false);}
 function showMenu(kind,title,lines){
  menu.hidden=false;menu.dataset.kind=kind;text('outbreak-menu-title',title);text('outbreak-menu-text',lines);
  $('outbreak-result').hidden=kind!=='result';$('outbreak-controls').hidden=kind==='result';
  play.hidden=kind==='result';again.hidden=kind==='briefing';$('outbreak-share').hidden=kind!=='result';
  text('outbreak-play',kind==='paused'?'Resume':'Start escape');text('outbreak-again',kind==='paused'?'Restart':'Play again');
  hud.hidden=true;fire.hidden=chime.hidden=true;for(const id of ['outbreak-reload','outbreak-swap','outbreak-bash','outbreak-aim'])$(id).hidden=true;
  walker.tune?.({speed:0,look:0});(kind==='result'?again:play).focus();
 }
 function resume(){
  if(phase==='briefing'){begin();return;}
  if(phase!=='paused')return;
  if(campus&&!walls)walls=createWalls(campus);
  phase='running';menu.hidden=true;hud.hidden=false;
  for(const node of [fire,chime,...['outbreak-reload','outbreak-swap','outbreak-bash','outbreak-aim'].map($)])node.hidden=false;
  walker.tune?.({speed:1,look:1});canvas?.focus({preventScroll:true});lockMouse();invalidate();
 }
 function pause(){
  if(phase!=='running')return;
  phase='paused';release();freeMouse();showMenu('paused','Paused',rescued+' of '+rescueGoal+' survivors safe');invalidate();
 }
 function finish(won){
  phase='finished';release();audio?.cue(won?'win':'round-end');
  if(won)score+=1000+Math.max(0,600-Math.floor(time)*2);
  freeMouse();arms.rig.visible=false;
  let record=false;
  try{bestScore=Number(localStorage.getItem(recordKey))||0;if(score>bestScore){record=score>0;bestScore=score;localStorage.setItem(recordKey,String(score));}}catch{/* Storage is optional. */}
  text('result-score',score.toLocaleString('en'));text('result-best',record?'New best':'Best '+bestScore.toLocaleString('en'));
  text('result-kills',String(stats.kills));text('result-heads',String(stats.heads));
  text('result-accuracy',(stats.shots?Math.round(stats.hits/stats.shots*100):0)+'%');
  text('result-time',Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'));
  round={won,score,kills:stats.kills,heads:stats.heads,accuracy:stats.shots?Math.round(stats.hits/stats.shots*100):0,time:$('result-time').textContent};
  const rival=challenge?(score>challenge.score?' You beat '+rivalName()+'.':' '+(challenge.score-score+1).toLocaleString('en')+' more points to beat '+rivalName()+'.'):'';
  showMenu('result',won?'Everyone made it':'Overrun',(won?'Three survivors evacuated from campus.':rescued+' of '+rescueGoal+' survivors safe.')+rival);invalidate();
 }
 const rivalName=()=>challenge.batch?'batch '+challenge.batch:'your friend';
 function begin(){
  round=null;scene.fog=new THREE.FogExp2(0x6d7b75,.02);
  const p=roundStart;if(!walker.start(p.x,p.z,p.x+p.dx,p.z+p.dz,undefined,p.floor)){if(snapshot)exit();return;}
  arsenal=createArsenal();health=createHealth();stats={kills:0,heads:0,shots:0,hits:0};
  sites=['front','upstairs','wing'];score=0;award(0);actors=[];time=0;stage=0;rescued=0;held=0;charged=true;stunnedUntil=0;recoil=settle=0;moved=0;streak=0;
  safeUntil=0;nextSpawn=1.2;nextFlood=nextHint=nextGroan=nextBeat=0;streakUntil=feedUntil=bannerUntil=hurtUntil=markUntil=0;lastX=p.x;lastZ=p.z;
  for(const key of ['feed','banner','hurt','mark','alert','low'])hud.dataset[key]='';
  release();effects.reset();pickups.reset();chargeRing.setDrawRange(0,0);beacon.visible=false;survivor.visible=true;arms.rig.visible=true;
  camera.updateMatrixWorld(true);
  if(!placeSignal()){exit();return;}
  paths.flood(camera.position.x,camera.position.z,44,feet());for(let i=0;i<3;i++)spawnOne();
  objective();showHint(Infinity);refresh(0,false);horde.draw(actors,time);arms.update(0,{arsenal,aiming:false,moving:false,sprinting:false,calm:true,narrow:Math.min(1,Math.max(.38,camera.aspect*.75))});
  phase='paused';resume();
  invalidate();
 }
 function start(destination,rival=null){
  if(snapshot)return;
  challenge=rival;
  const walking=walker.active;
  snapshot={walking,floor:walker.floor,position:camera.position.clone(),rotation:camera.quaternion.clone(),target:controls.target.clone(),fog:scene.fog,parent:camera.parent};
  // Rounds open where the visitor stands or at the chosen place. Places beyond the school blocks use the front entrance.
  const near=(x,z,floor)=>x>playArea.x0&&x<playArea.x1&&z>playArea.z0&&z<playArea.z1&&route.flood(x,z,60,floor)>400;
  if(walking&&near(camera.position.x,camera.position.z,walker.floor)){
   camera.getWorldDirection(forward);roundStart={x:camera.position.x,z:camera.position.z,floor:walker.floor,dx:forward.x,dz:forward.z};
  }else{
   const [x,z]=destination.spawn,[tx,tz]=destination.walkTarget??[destination.target[0],destination.target[2]];
   roundStart=!walking&&near(x,z,destination.floor)?{x,z,floor:destination.floor,dx:tx-x,dz:tz-z}:{x:7,z:-119,floor:undefined,dx:0,dz:19};
  }
  scene.add(group);scene.add(camera);camera.add(arms.rig);
  document.body.classList.add('outbreak');audio?.game($('outbreak-sound'));
  // The view stays as it was until the round begins.
  round=null;release();horde.draw([],0);effects.reset();pickups.reset();beacon.visible=survivor.visible=arms.rig.visible=false;
  phase='briefing';showMenu('briefing','Zombie escape','Clear the classrooms and corridors, rescue three survivors, then hold the school hall until help arrives.'+(challenge?' Score to beat: '+challenge.score.toLocaleString('en')+' from '+rivalName()+'.':''));invalidate();
 }
 function exit(){
  if(!snapshot)return;
  const saved=snapshot;snapshot=null;phase='idle';release();freeMouse();walker.tune?.({speed:1,look:1});walker.stop();
  group.removeFromParent();arms.rig.removeFromParent();camera.removeFromParent();saved.parent?.add(camera);
  hud.hidden=menu.hidden=true;fire.hidden=chime.hidden=true;for(const id of ['outbreak-reload','outbreak-swap','outbreak-bash','outbreak-aim'])$(id).hidden=true;
  scene.fog=saved.fog;document.body.classList.remove('outbreak');audio?.game(null);bell?.dispose();bell=null;
  if(saved.walking){
   forward.set(0,0,-1).applyQuaternion(saved.rotation);
   walker.start(saved.position.x,saved.position.z,saved.position.x+forward.x,saved.position.z+forward.z,undefined,saved.floor);
  }else{controls.enabled=true;controls.target.copy(saved.target);}
  camera.position.copy(saved.position);camera.quaternion.copy(saved.rotation);
  if(!saved.walking){controls.update();$('outbreak-start').focus();}
  actors=[];invalidate();
 }

 let lastX=0,lastZ=0;
 function refresh(dt,sprinting){
  const zoom=arsenal.current==='rifle'?.62:.78,fov=hipView*(1-arms.aim*(1-zoom))+(sprinting&&!reduced.matches?3:0);
  if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*(dt?Math.min(1,dt*16):1);camera.updateProjectionMatrix();}
  text('outbreak-magazine',String(arsenal.magazine));text('outbreak-reserve',String(arsenal.reserve));
  text('outbreak-weapon',arsenal.reloading?'Reloading…':arsenal.rule.name);
  hud.dataset.ammo=arsenal.magazine===0?'empty':arsenal.magazine<=arsenal.rule.magazine*.25?'low':'';
  const share=Math.ceil(health.value);text('outbreak-health',String(share));hud.style?.setProperty('--health',share+'%');
  hud.dataset.low=health.value<35?'on':'';
  hud.style?.setProperty('--gap',Math.round(5+arsenal.spread(aiming,moved>.6)*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)))+'px');
  hud.dataset.aim=arms.aim>.6?'on':'';$('outbreak-aim').ariaPressed=String(aiming);
 }
 function update(dt){
  if(phase!=='running')return;
  time+=dt;
  const p=camera.position,speed=dt?Math.hypot(p.x-lastX,p.z-lastZ)/dt:0;lastX=p.x;lastZ=p.z;moved+=(speed-moved)*Math.min(1,dt*14);
  const sprinting=moved>4&&!aiming;
  walker.tune?.({speed:aiming?.55:1,look:aiming?(arsenal.current==='rifle'?.5:.7):1,touch:1.7,sprint:true,free:loose});
  if(loose&&(edge.x||edge.y)){walker.look?.(edge.x*dt*680,edge.y*dt*260);arms.look(edge.x*6,edge.y*3);}
  if(time>=nextFlood){paths.flood(p.x,p.z,44,feet());nextFlood=time+.35;}
  if(time>=nextSpawn){
   const now=stages[stage];if(living().length<now.alive&&actors.length<capacity)spawnOne();
   nextSpawn=time+now.interval*(.75+random()*.5);
  }
  for(const event of arsenal.update(dt)){
   if(event==='shot')shoot();
   else if(event==='empty'){audio?.cue('empty');banner('Out of ammo','Bash with V, or collect glowing crates',2);}
   else if(event==='reload')audio?.cue('reload');
   else if(event==='loaded')audio?.cue('loaded');
  }
  // Recoil climbs quickly and settles most of the way back.
  const climb=recoil*Math.min(1,dt*26);recoil-=climb;settle+=climb*.72;const fallBack=settle*Math.min(1,dt*7);settle-=fallBack;
  camera.rotation.order='YXZ';camera.rotation.x=Math.max(-1.35,Math.min(1.35,camera.rotation.x+climb-fallBack));
  const inside=indoors(p.x,p.z,feet());scene.fog.density+=((inside?.009:.021)-scene.fog.density)*Math.min(1,dt*2);
  // Eyes adjust to the deeper rooms of the side wings.
  canvas?.style.setProperty('--lift',inside&&p.z>-89&&Math.abs(p.x-5.5)>50?'1.45':inside?'.98':'.82');
  health.update(dt);
  const nearest=stepHorde(dt);if(phase!=='running')return;
  mission(dt);if(phase!=='running')return;
  for(const item of pickups.items){
   if(!item.mesh.visible)continue;
   item.mesh.rotation.y+=dt*1.8;item.mesh.position.y=item.y+Math.sin(time*3)*.05;
   if(time>item.until)item.mesh.visible=false;
   else if(Math.hypot(item.mesh.position.x-p.x,item.mesh.position.z-p.z)<1.15&&Math.abs(item.y-.28-feet())<1){item.mesh.visible=false;arsenal.collect();audio?.cue('pickup');award(10,'AMMO');}
  }
  if(health.value<35&&time>nextBeat){audio?.cue('heartbeat');nextBeat=time+.85;}
  if(time>feedUntil)hud.dataset.feed='';if(time>bannerUntil)hud.dataset.banner='';if(time>hurtUntil)hud.dataset.hurt='';if(time>markUntil)hud.dataset.mark='';
  survivor.rotation.y=Math.atan2(p.x-survivor.position.x,p.z-survivor.position.z);
  arms.update(dt,{arsenal,aiming,moving:moved>.6,sprinting,calm:reduced.matches,narrow:Math.min(1,Math.max(.38,camera.aspect*.75))});
  effects.update(dt);horde.draw(actors,time);refresh(dt,sprinting);marker();
  if(time>=nextHint){showHint(nearest);nextHint=time+.2;}
 }

 // --- controls
 const trigger=value=>{if(phase!=='running')return;arsenal.hold(value);invalidate();};
 const reload=()=>{if(phase==='running'&&arsenal.reload())audio?.cue('reload');};
 const swap=id=>{if(phase==='running'&&arsenal.swap(id)){audio?.cue('swap');aiming=false;}};
 if(canvas){
  on(canvas,'pointerdown',event=>{
   if(phase!=='running'||event.pointerType!=='mouse')return;
   if(document.pointerLockElement!==canvas&&!loose)lockMouse();
   if(event.button===0)trigger(true);else if(event.button===2)aiming=true;
  });
  // With two buttons held, browsers report the second change as a move.
  const buttons=event=>{if(phase!=='running'||event.pointerType!=='mouse')return;arsenal.hold(Boolean(event.buttons&1));aiming=Boolean(event.buttons&2);};
  on(window,'pointerup',buttons);on(canvas,'pointermove',event=>{if(event.button>=0)buttons(event);});
  on(document,'mousemove',event=>{if(phase==='running'&&document.pointerLockElement===canvas)arms.look(event.movementX,event.movementY);});
  on(canvas,'contextmenu',event=>{if(snapshot)event.preventDefault();});
  let wheelAt=0;on(canvas,'wheel',event=>{if(phase!=='running')return;event.preventDefault();if(event.timeStamp-wheelAt>250){wheelAt=event.timeStamp;swap();}},{passive:false});
  on(document,'pointerlockchange',()=>{
   const now=document.pointerLockElement===canvas;
   if(now&&phase!=='running'){freeMouse();return;}
   if(locked&&!now&&phase==='running')pause();
   locked=now;if(now)loose=false;
  });
  on(document,'pointerlockerror',setLoose);
  on(window,'pointermove',event=>{
   if(event.pointerType!=='mouse'||phase!=='running'||!loose){mouse=null;return;}
   if(mouse){const dx=event.clientX-mouse[0],dy=event.clientY-mouse[1];walker.look?.(dx,dy);arms.look(dx,dy);}
   mouse=[event.clientX,event.clientY];
   const push=(v,size)=>{const n=v/size*2-1;return event.target===canvas&&Math.abs(n)>.76?Math.sign(n)*(Math.abs(n)-.76)/.24:0;};
   edge={x:push(event.clientX,innerWidth),y:push(event.clientY,innerHeight)*.8};
  });
  on(document.documentElement,'pointerleave',()=>{edge={x:0,y:0};mouse=null;});
 }
 on(window,'blur',()=>pause());on(document,'visibilitychange',()=>{if(document.hidden)pause();});
 on(play,'click',resume);on(again,'click',()=>begin());on($('outbreak-exit'),'click',exit);on($('outbreak-pause'),'click',pause);
 on(fire,'pointerdown',event=>{event.preventDefault();try{fire.setPointerCapture?.(event.pointerId);}catch{/* Synthetic pointers have no capture. */}trigger(true);});
 // The firing thumb can also steer.
 let thumb=null;on(fire,'pointerdown',event=>{thumb=[event.pointerId,event.clientX,event.clientY];});
 on(fire,'pointermove',event=>{if(phase!=='running'||thumb?.[0]!==event.pointerId||event.pointerType==='mouse')return;walker.look?.((event.clientX-thumb[1])*1.7,(event.clientY-thumb[2])*1.7);thumb=[event.pointerId,event.clientX,event.clientY];});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])on(fire,name,()=>trigger(false));
 // Assistive technology activates the button without a pointer.
 on(fire,'click',event=>{if(event.detail===0){trigger(true);setTimeout(()=>trigger(false),120);}});
 const act=(id,run)=>on($(id),'click',()=>{run();canvas?.focus({preventScroll:true});});
 act('outbreak-reload',reload);act('outbreak-aim',()=>{if(phase==='running')aiming=!aiming;});act('outbreak-swap',()=>swap());act('outbreak-bash',bash);act('outbreak-chime',ring);
 on(window,'keydown',event=>{
  if(!snapshot)return;
  if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat){if(phase==='running')pause();else if(phase==='paused')resume();}return;}
  if(phase!=='running'||event.target.tagName!=='CANVAS'||event.ctrlKey||event.metaKey||event.altKey)return;
  const action={Enter:()=>trigger(true),Space:ring,KeyR:reload,KeyV:bash,Digit1:()=>swap('rifle'),Digit2:()=>swap('scatter'),KeyC:()=>{aiming=!aiming;}}[event.code];
  if(!action)return;
  event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)action();
 },{capture:true});
 on(window,'keyup',event=>{if(event.code==='Enter')trigger(false);},{capture:true});
 return {start,update,get active(){return !!snapshot;},get round(){return round;},get running(){return phase==='running';},
  /** Read-only state for automated checks. */
  get state(){return {phase,time,stage,rescued,held,score,health:health?.value,weapon:arsenal?.current,magazine:arsenal?.magazine,reserve:arsenal?.reserve,actors,goal:target().position,site,stats};},
  dispose(){events.abort();freeMouse();bell?.dispose();group.removeFromParent();arms.rig.removeFromParent();horde.dispose();arms.dispose();effects.dispose();pickups.dispose();disposeObject(survivor);disposeObject(beacon);}};
}
