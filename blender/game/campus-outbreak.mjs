import * as THREE from 'three';
import {createLocker,createProgress,locker,meritsFor,perkLevels,perks,underThreat} from './outbreak-upgrades.mjs';
import {createMerits} from './outbreak-merits.mjs';
import {groundShadow} from './ground-shadow.mjs';
import {disposeObject} from './campus-resources.mjs';
import {bellInteraction} from './campus/bell-interaction.mjs';
import {createArsenal,createHealth,chooseKind,damageAt,defence,helpers,levels,meleeRules,special,stages,undead,waveRule,weapons} from './outbreak-rules.mjs';
import {createPaths} from './outbreak-paths.mjs';
import {createWalls} from './outbreak-walls.mjs';
import {createBreakables} from './outbreak-breakables.mjs';
import {outbreakPlaces,hallPlace,indoors,playArea} from './outbreak-places.mjs';
import {createHorde,fallTime,rayToUndead} from './outbreak-horde.mjs';
import {createGear} from './outbreak-gear.mjs';
import {inCampusHall} from './campus/dewan-layout.mjs';
import {clone as cloneFigure} from 'three/addons/utils/SkeletonUtils.js';
import {createArms,createShotEffects} from './outbreak-arms.mjs';

const $=id=>document.getElementById(id);
const rescueGoal=3,stunSeconds=3,towerStun=4,capacity=56;
const hazeOutside=92,hazeInside=230,hipView=66,recordKeys={escape:'clhs.outbreak.score.best.v2',defence:'clhs.outbreak.defence.best.v1'};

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
 // Seen above the roof from anywhere outside.
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.55,.3,90,20,1,true),new THREE.MeshBasicMaterial({color:0x78f8df,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false}));
 shaft.position.y=47;group.add(shaft);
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
 const body=(...args)=>{const mesh=part(...args);mesh.userData.figure=true;return mesh;};
 body(new THREE.CapsuleGeometry(.235,.37,3,8),cloth,0,1.08,0);
 body(new THREE.SphereGeometry(.173,12,8),skin,0,1.65,0);
 const leg=new THREE.CapsuleGeometry(.09,.55,3,7);
 const arm=new THREE.CapsuleGeometry(.074,.29,3,7);
 for(const sign of [-1,1]){
  body(leg,trousers,sign*.115,.45,0);
  body(arm,cloth,sign*.28,sign>0?1.48:1.08,0).rotation.z=sign*.38;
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
 const items=Array.from({length:count},()=>{const mesh=new THREE.Group();mesh.add(new THREE.Mesh(box,shell),new THREE.Mesh(band,core));mesh.children[0].userData.movingShadow=true;mesh.visible=false;root.add(mesh);return {mesh,until:0};});
 let next=0;
 return {root,items,drop(x,y,z,time){const item=items[next=(next+1)%count];item.until=time+25;item.y=y+.28;item.mesh.position.set(x,item.y,z);item.mesh.visible=true;},
  reset(){for(const item of items)item.mesh.visible=false;},dispose(){box.dispose();band.dispose();shell.dispose();core.dispose();}};
}

export function createOutbreak({audio,scene,campus,camera,walker,controls,navigation,layout,invalidate,warm,loadStudent,loadUndead,loadWeapons,furnish,invalidateShadow,castFor,dusk,approach,settled,rehearse,random=Math.random}){
 const group=new THREE.Group();group.name='Campus zombie escape';
 const light=matchMedia('(pointer: coarse)').matches,survivor=makeSurvivor(),beacon=makeBeacon(),horde=createHorde(capacity,{light}),arms=createArms(),effects=createShotEffects(),pickups=makePickups(),gear=createGear(),merits=createMerits(),savings=createLocker(globalThis.localStorage);
 let progress=createProgress(),boosts=progress.boosts,cards=[],cardsAt=0,offerAt=Infinity,banked=true,threat=0;
 group.add(horde.root,survivor,beacon,effects.root,pickups.root,gear.root,merits.root);
 const paths=createPaths(navigation,layout.boundary),route=createPaths(navigation,layout.boundary,paths.shared),places=outbreakPlaces(layout);
 let walls=null,sites=[],site=null,routeLength=0,guide=new THREE.Vector3(),guideReady=false;
 const events=new AbortController(),on=(target,event,fn,opts={})=>target.addEventListener(event,fn,{...opts,signal:events.signal});
 const hud=$('outbreak-hud'),menu=$('outbreak-menu'),play=$('outbreak-play'),again=$('outbreak-again'),fire=$('outbreak-fire'),chime=$('outbreak-chime');
 const chargeRing=beacon.getObjectByName('Evacuation progress').geometry;
 const canvas=document.querySelector('body>canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)');
 const forward=new THREE.Vector3(),direction=new THREE.Vector3(),side=new THREE.Vector3(),rise=new THREE.Vector3(),point=new THREE.Vector3(),muzzle=new THREE.Vector3(),normal=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 let breakables=null,breakablesRequest,disposed=false;
 let mode='escape',siege=null,fuses=[],nextLoot=0,shake=0,met=new Set(),tower=null,towerBell=null,towerReady=0,friends=null,company=[],preparing=null,eager=false,nextClang=0,nextThud=0;const armLift=new THREE.Quaternion(),armAxis=new THREE.Vector3(0,0,1);
 const boss=()=>actors.find(a=>a.kind==='titan'&&a.diedAt===undefined);
 let level=levels.normal,help=[],pace=1,student=null,studentRequest,undeadRequest,weaponRequest;
 let snapshot=null,phase='idle',roundStart,openingStart=null,wantedStart,arsenal,health,actors=[],time=0,stage=0,rescued=0,score=0,bestScore=0;
 let safeUntil=0,nextSpawn=0,nextFlood=0,nextHint=0,charged=true,stunnedUntil=0,recoil=0,settle=0,aiming=false,locked=false,bell,signalNear=false;
 let stats,moved,streak=0,streakUntil=0,feedUntil=0,bannerUntil=0,hurtUntil=0,markUntil=0,nextGroan=0,nextBeat=0,nextMerit=0,nextWatch=0;

 const text=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value;};
 const target=()=>rescued===rescueGoal?beacon:survivor;
 /** Height of the floor under the player. */
 const feet=()=>walker.floor??camera.position.y-1.68;
 const sight=a=>clearLine(navigation,a.x,a.z,camera.position.x,camera.position.z,a.floor,feet());
 const living=()=>actors.filter(a=>a.diedAt===undefined);
 const heading=()=>{camera.getWorldDirection(forward);return Math.atan2(forward.x,forward.z);};
 function award(points,label){points=Math.round(points*level.score);score+=points;text('outbreak-points',score.toLocaleString('en')+' pts');if(label){text('outbreak-feed','+'+points+' '+label);hud.dataset.feed='on';feedUntil=time+1.1;}}
 function banner(title,detail,seconds=3){text('outbreak-banner-title',title);text('outbreak-banner-detail',detail);hud.dataset.banner='on';bannerUntil=time+seconds;}

 const buzz=ms=>{if(coarse.matches&&!reduced.matches)navigator.vibrate?.(ms);};

 /** A sound from a spot in the school: panned to its side, fainter with distance and duller from behind. */
 function cueAt(name,x,z,reach=30,loud=1){
  if(!audio)return;
  const p=camera.position,dx=x-p.x,dz=z-p.z,away=Math.hypot(dx,dz),angle=Math.atan2(dx,dz)-heading(),near=Math.min(1,away/2.5);
  audio.cue(name,1,{pan:-Math.sin(angle)*.85*near,gain:loud*Math.max(.08,1-away/reach),muffle:Math.min(.8,(Math.cos(angle)<0?.32*near:0)+away/reach*.45)});
 }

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
  const rule=undead[a.kind];
  if(rule.armour&&source==='shot'){
   if(head&&a.helmet){a.helmet=head=false;amount*=.4;audio?.cue('clang');effects.burst(point.copy(a.head),'spark',12,dir,a.y);award(20,'HELMET OFF');}
   else if(!head)amount*=rule.armour;
  }
  amount*=boosts.damage*(head?boosts.head:1);if(source==='shot'&&boosts.slow)a.slowUntil=time+1.2;
  a.health-=amount;a.hitAt=time;
  if(!rule.heavy||source==='bash'&&a.kind!=='titan')a.strike=undefined;
  if(a.health>0)return false;
  a.diedAt=time;a.headless=head&&source!=='bash';a.fallSide=Math.sin(a.angle)*dir.x+Math.cos(a.angle)*dir.z<0?1:-1;
  // A body is carried a little way by whatever killed it, and an explosion lifts it off the floor.
  a.shove??={x:dir.x*1.9,z:dir.z*1.9};a.toss=source==='blast'&&!rule.heavy?.75:0;a.landed=false;
  stats.kills++;if(head)stats.heads++;
  streak=time<streakUntil?streak+1:1;streakUntil=time+2.6;
  const base=undead[a.kind].score*(head?2:1),name=rule.heavy?rule.name.toUpperCase()+' DOWN':head?'HEADSHOT':source==='bash'?'BASH':source==='blast'?'BLAST':a.kind==='walker'||a.kind==='runner'?'KILL':rule.name.toUpperCase();
  if(rule.burst){a.headless=true;fuses.push({at:new THREE.Vector3(a.x,a.y+.9,a.z),floor:a.y,when:time+.14,goo:true,...rule.burst});}
  if(a.kind==='titan')dropWeapon({x:a.x,z:a.z,floor:a.floor});
  award(base*Math.min(streak,5),name+(streak>1?' ×'+Math.min(streak,5):''));
  const worth=meritsFor[a.kind]+(head&&source!=='blast'?1:0);merits.burst(a.x,a.y+1.1*a.scale,a.z,Math.min(worth,8),random);earn(worth);
  if(boosts.leech)health.heal(boosts.leech);
  if(boosts.burst&&source!=='blast'&&!rule.burst&&random()<boosts.burst)fuses.push({at:new THREE.Vector3(a.x,a.y+.9,a.z),floor:a.y,when:time+.12,radius:3.2,damage:150,harm:0});
  cueAt(head?'headshot':'splat',a.x,a.z,40);
  effects.stamp(point.set(a.x,a.y+.004,a.z),rise.set(0,1,0),.75*a.scale+random()*.35,0x1c2a12);
  if(random()<(arsenal.lowReserve?.65:siege?.12:.2)||rule.heavy)pickups.drop(a.x,a.y,a.z,time);
  return true;
 }
 // --- merits and upgrades
 function earn(amount){
  const ready=progress.earn(amount*level.score);if(!ready)return;
  audio?.cue('level');buzz(40);text('outbreak-feed','UPGRADE READY');hud.dataset.feed='on';feedUntil=time+1.6;
 }
 /** Open the cards at a calm moment. The player can also open them at any time. */
 const offerSoon=()=>{offerAt=time+1.1;};
 function showCards(){
  cards=progress.deal(random);if(!cards.length){progress.forfeit();return false;}
  for(let i=0;i<4;i++){
   const id=cards[i];$('outbreak-card-'+i).hidden=!id;if(!id)continue;
   const owned=progress.taken[id]??0;text('card-name-'+i,perks[id].name);text('card-effect-'+i,perks[id].effect);text('card-level-'+i,'●'.repeat(owned+1)+'○'.repeat(perkLevels-owned-1));$('outbreak-card-'+i).dataset.perk=id;
  }
  text('outbreak-cards-text',progress.pending>1?progress.pending+' upgrades ready':'It lasts for the rest of this round');cardsAt=performance.now();return true;
 }
 function openCards(){
  offerAt=Infinity;if(phase!=='running'||!progress.pending||!showCards())return;
  phase='choosing';release();freeMouse();$('outbreak-cards').hidden=false;setKeys(true);walker.tune?.({speed:0,look:0});$('outbreak-cards').focus();invalidate();
 }
 function closeCards(){
  if(phase!=='choosing')return;
  $('outbreak-cards').hidden=true;phase='paused';resume();
 }
 function pickCard(i,event){
  // A click meant for the trigger must not pick a card.
  if(phase!=='choosing'||!cards[i]||event?.isTrusted&&performance.now()-cardsAt<350)return;
  const id=cards[i],before=boosts.health;if(!progress.take(id))return;
  if(boosts.health>before){health.raise(boosts.health-before);health.heal(health.max);}
  audio?.cue('pickup');
  if(progress.pending&&showCards())return;
  closeCards();banner(perks[id].name,perks[id].effect,2.2);
 }
 /** Merits are kept however the round ends. */
 function bank(extra=0){if(banked)return 0;banked=true;const total=progress.earned+extra;savings.add(total);return total;}
 function showLocker(){
  $('outbreak-threat').hidden=!savings.open||Boolean(challenge)||phase==='paused';text('threat-level',savings.threat?'Threat '+savings.threat:'Off');text('threat-note',savings.threat?'Tougher horde, +'+savings.threat*25+'% merits':'Raise it for a tougher horde and more merits');
  $('threat-down').disabled=!savings.threat;$('threat-up').disabled=savings.threat>=savings.open;
  text('locker-merits',savings.merits.toLocaleString('en')+(savings.merits===1?' merit':' merits'));
  for(const [id,item] of Object.entries(locker)){
   const cost=savings.cost(id),owned=savings.owned[id]??0,button=$('buy-'+id);
   text('locker-level-'+id,'●'.repeat(owned)+'○'.repeat(item.costs.length-owned));text('buy-'+id,cost===undefined?'Complete':String(cost));button.disabled=cost===undefined||cost>savings.merits;
   button.ariaLabel=item.name+(cost===undefined?', complete':', buy for '+cost+' merits');
  }
 }
 // --- explosions and the school bell
 const jolt=amount=>{if(!reduced.matches)shake=Math.min(1.4,shake+amount);};
 function explode({at,floor,radius,damage,harm,goo}){
  const p=camera.position,away=at.distanceTo(p);
  effects.blast(at,radius,goo,floor);cueAt('blast',at.x,at.z,45,goo?.6:1);if(goo)cueAt('splash',at.x,at.z);jolt(Math.max(0,1.3-away/14));if(away<14)buzz(80);
  const covered=(x,y,z,d)=>{if(!walls||d<1.2)return false;direction.set(x-at.x,y-at.y,z-at.z).divideScalar(d);return walls.cast(at,direction,d)<d-.5;};
  for(const a of living()){
   const y=a.y+.9*a.scale,d=Math.hypot(a.x-at.x,y-at.y,a.z-at.z);if(d>radius+.4||covered(a.x,y,a.z,d))continue;
   const push=new THREE.Vector3(a.x-at.x,0,a.z-at.z).normalize();
   if(!undead[a.kind].heavy)a.shove={x:push.x*7,z:push.z*7};wound(a,damage*(1-.6*Math.min(1,d/radius)),{dir:push,source:'blast'});
  }
  for(const prop of breakables?.props??[])if(!prop.broken&&Math.abs(prop.y0-floor)<1.5&&Math.hypot(prop.x-at.x,prop.z-at.z)<radius*.8)shatter(prop,1000,new THREE.Vector3(prop.x-at.x,0,prop.z-at.z).normalize());
  for(const can of gear.canisters)if(can.live&&Math.hypot(can.x-at.x,can.y+.5-at.y,can.z-at.z)<radius)lightCanister(can,.1+random()*.15);
  if(harm&&away<radius&&!covered(p.x,p.y-.4,p.z,away))hurtBy(harm*(1-.5*away/radius),at.x,at.z);
 }
 function lightCanister(can,delay=.05){gear.removeCanister(can);fuses.push({at:new THREE.Vector3(can.x,can.y+.5,can.z),floor:can.y,when:time+delay,radius:4.8,damage:360,harm:38});}
 function burnFuses(){
  for(let i=0;i<fuses.length&&phase==='running';i++)if(time>=fuses[i].when){const [f]=fuses.splice(i--,1);explode(f);}
 }
 /** The bronze bell in the courtyard, once its model is in place. */
 function findTower(){
  if(tower)return tower;const pivot=scene.getObjectByName('Bell swing pivot');if(!pivot)return null;
  tower=new THREE.Box3().setFromObject(pivot).getBoundingSphere(new THREE.Sphere());tower.radius*=.85;
  towerBell=bellInteraction(pivot,()=>{},audio?()=>audio.cue('bell'):undefined);return tower;
 }
 function strikeTower(dir){
  if(!findTower())return false;
  rise.subVectors(tower.center,camera.position);const b=rise.dot(dir),off=tower.radius**2-(rise.lengthSq()-b*b);
  // The bell hangs inside an open frame, so only something well in front of it stops the shot.
  if(b<0||b>90||off<0||walls&&walls.cast(camera.position,dir,b)<b-3.4)return false;
  point.copy(camera.position).addScaledVector(dir,Math.max(0,b-Math.sqrt(off)));effects.burst(point,'spark',14,dir,point.y-4);
  towerBell.ring();
  if(time>=towerReady){
   towerReady=time+25;stunnedUntil=Math.max(stunnedUntil,time+towerStun);jolt(.25);award(25,'BELL RUNG');banner('The school bell','Every zombie freezes for '+towerStun+' seconds',2.6);
  }
  return true;
 }
 function shoot(){
  const id=arsenal.current,w=arsenal.rule,assist=locked?1:1.45;
  const spread=arsenal.spread(aiming,moved>.6);
  camera.updateMatrixWorld(true);arms.fire(id);arms.muzzle(muzzle);
  camera.getWorldDirection(forward);side.set(1,0,0).applyQuaternion(camera.quaternion);rise.set(0,1,0).applyQuaternion(camera.quaternion);
  const ready=()=>{audio?.cue(id==='launcher'?'launch':id);buzz(w.kick>.03?35:12);const kick=w.kick*(aiming?.62:1);recoil+=kick;camera.rotation.y+=(random()-.5)*kick*.5;};
  if(w.shell){
   stats.shots++;point.copy(camera.position).addScaledVector(forward,.45).addScaledVector(side,.1).addScaledVector(rise,-.08);
   gear.launch(point,direction.copy(forward).multiplyScalar(w.shell.speed).addScaledVector(up,1.2),w.shell,true);ready();return;
  }
  let rang=false,landed=false,head=false,killed=false,struck=new Map(),chipped=new Map();stats.shots++;
  for(let i=0;i<w.pellets;i++){
   const r=spread*Math.sqrt(random()),angle=random()*Math.PI*2;
   direction.copy(forward).addScaledVector(side,Math.cos(angle)*r).addScaledVector(rise,Math.sin(angle)*r).normalize();
   const hit=trace(direction,w.range,assist);
   if(w.pierce){
    // One bolt goes through everybody in line, until a wall stops it.
    const clear=openRange(camera.position,direction,w.range);
    for(const a of living()){const found=rayToUndead(camera.position,direction,a,assist);if(!found||found.distance>clear+.3||a===hit.actor)continue;struck.set(a,{damage:damageAt(id,found.distance,found.head),head:found.head?1:0});effects.burst(point.copy(camera.position).addScaledVector(direction,found.distance),'ichor',10,direction,a.y);}
    if(hit.actor)effects.tracer(muzzle,point.copy(camera.position).addScaledVector(direction,clear),false,3);
   }
   const can=gear.hitCanister(camera.position,direction,hit.distance);if(can){lightCanister(can.can);Object.assign(hit,{distance:can.distance,actor:null,solid:false});landed=true;}
   if(!rang&&!can&&!hit.actor)rang=strikeTower(direction);
   const shrub=breakables?.along(camera.position,direction,hit.distance);
   if(shrub)Object.assign(hit,{distance:shrub.distance,actor:null,solid:true});point.copy(camera.position).addScaledVector(direction,hit.distance);
   if(i<6)effects.tracer(muzzle,point,w.warm,w.pierce?3:1);
   if(hit.actor){
    landed=true;head||=hit.head;const e=struck.get(hit.actor)??{damage:0,head:0};
    e.damage+=damageAt(id,hit.distance,hit.head);e.head+=hit.head?1:0;struck.set(hit.actor,e);
    effects.burst(point,'ichor',w.pellets>1?4:9,direction,hit.actor.y);
   }else if(hit.solid){
    effects.burst(point,'dust',w.pellets>1?3:7,direction,point.y-1.5);
    const prop=shrub?.prop??breakables?.find(point);
    if(prop)chipped.set(prop,(chipped.get(prop)??0)+damageAt(id,hit.distance,false));
    else if(walls?.contains(point.x,point.z)&&hit.distance<30)effects.stamp(point,walls.facing(normal,direction),w.pellets>1?.035:.055,0x23221f);
   }
  }
  for(const [a,e] of struck){killed=wound(a,e.damage,{head:w.pellets>1?e.head>w.pellets/3:e.head>0,dir:forward})||killed;if(w.push&&!undead[a.kind].heavy)a.shove={x:forward.x*w.push,z:forward.z*w.push};}
  for(const [prop,amount] of chipped)shatter(prop,amount,forward);
  if(landed){stats.hits++;hud.dataset.mark=killed?'kill':head?'head':'hit';markUntil=time+.14;if(!killed)audio?.cue('hit');}
  effects.eject(muzzle.copy(camera.position).addScaledVector(side,.17).addScaledVector(forward,.4).addScaledVector(up,-.14),side,feet(),w.warm);
  ready();
 }
 /** Wear an object down, and break it once it has taken enough. */
 function shatter(prop,amount,push){
  if(!breakables.damage(prop,amount,push)){cueAt('crack',prop.x,prop.z);return;}
  cueAt(prop.kind==='planter'?'pot':'smash',prop.x,prop.z);effects.burst(point.set(prop.x,prop.y0+.5,prop.z),'dust',16,normal.set(-push.x,-.4,-push.z),prop.y0);
  if(prop.obstacle){paths.forget(prop.x,prop.z);nextFlood=0;}
  stats.smashed++;invalidateShadow?.();
  if(random()<.09)pickups.drop(prop.x,prop.y0,prop.z,time);
 }
 /** Every broken object stands again, and routes go back around it. */
 function tidy(){const back=breakables?.restore()??[];for(const prop of back)if(prop.obstacle)paths.forget(prop.x,prop.z);if(back.length)invalidateShadow?.();}
 function bash(){
  if(phase!=='running'||!arsenal.melee())return;
  arms.bash();audio?.cue('swing');camera.getWorldDirection(forward);let hits=0;
  for(const a of living()){
   const dx=a.x-camera.position.x,dz=a.z-camera.position.z,d=Math.hypot(dx,dz);
   if(d>meleeRules.reach+(a.scale-1)||(dx*forward.x+dz*forward.z)<d*.45||!sight(a))continue;
   hits++;wound(a,meleeRules.damage,{dir:forward,source:'bash'});a.shove={x:dx/(d||1)*4.2,z:dz/(d||1)*4.2};
   effects.burst(point.set(a.x,a.y+1.3*a.scale,a.z),'ichor',8,forward,a.y);
  }
  const prop=breakables?.near(camera.position.x,camera.position.z,feet(),1.25,forward);if(prop)shatter(prop,100,forward);
  if(hits){hud.dataset.mark='hit';markUntil=time+.14;audio?.cue('hit');}
 }

 // --- the horde
 /** Until the first kill of an escape, or half a minute, zombies come from ahead and at most two at once. */
 const opening=()=>!siege&&stage===0&&!stats.kills&&time<30;
 function spawnAhead(){
  const p=camera.position;camera.getWorldDirection(forward);const flat=Math.hypot(forward.x,forward.z)||1;
  const spot=paths.pick(9,20,random,(x,z,floor)=>{
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   return d>9&&(dx*forward.x+dz*forward.z)/flat>d*.88&&Math.abs(floor-feet())<1&&clearLine(navigation,p.x,p.z,x,z,feet(),floor)&&!living().some(a=>Math.hypot(a.x-x,a.z-z)<2);
  },160);
  if(!spot)return false;
  enter('walker',spot);return true;
 }
 function spawnOne(){
  if(opening()&&spawnAhead())return true;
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
  enter(choose(stages[stage].mix,{brute:1,screamer:1}),spot);return true;
 }
 /** A kind from the mix, with the heavier ones limited so they stay special. */
 function choose(mix,limits){const kind=chooseKind(mix,random,level.runners);return limits[kind]!==undefined&&living().filter(a=>a.kind===kind).length>=limits[kind]?'walker':kind;}
 function enter(kind,spot){
  const a=horde.spawn(kind,spot.x,spot.floor,spot.z,time,random),p=camera.position;a.floor=spot.floor;a.full=a.health*=(1+.09*progress.count)*(level.tough??1);a.nextSpit=time+2+random()*2;a.nextScream=time+3+random()*3;a.rush=Boolean(siege)&&kind==='walker'&&random()<.55;
  a.angle=Math.atan2(p.x-a.x,p.z-a.z);actors.push(a);return a;
 }
 /** Defence waves gather outside and run in through the hall doors. */
 function spawnRaider(kind){
  const p=camera.position,fits=(x,z)=>!inCampusHall(x,z)&&Math.hypot(x-p.x,z-p.z)>9&&!living().some(a=>Math.hypot(a.x-x,a.z-z)<.9);
  const spot=route.pick(22,48,random,fits,50)??route.pick(16,70,random,fits,50);if(!spot)return false;
  enter(kind,spot);return true;
 }
 /** Before the first rescue the horde gathers over forty seconds, and its hits grow with it. */
 const gathered=()=>siege||stage?1:Math.min(1,time/40);
 let advised=false;
 function hurtBy(amount,x,z){
  if(phase!=='running')return;
  const damage=amount*level.harm*boosts.guard*(.45+.55*gathered())*(opening()?.6:1),dx=x-camera.position.x,dz=z-camera.position.z;
  const angle=heading()-Math.atan2(dx,dz);
  hud.style?.setProperty('--hurt-from',angle*180/Math.PI+'deg');hud.dataset.hurt='on';hurtUntil=time+.55;
  audio?.cue('hurt');buzz(60);if(!reduced.matches){recoil+=.03;camera.rotation.y+=(random()-.5)*.05;}
  if(health.hurt(damage)){finish(false);return;}
  // Once a round, whoever is in trouble learns the way out of it.
  if(!advised&&health.value<50&&charged){advised=true;banner('Too close?','Ring the bell to stun them all',3);}
 }
 function stepHorde(dt){
  const p=camera.position,stunned=time<stunnedUntil;let nearest=Infinity,voice=null;
  for(let i=actors.length-1;i>=0;i--){
   const a=actors[i];
   const dead=a.diedAt!==undefined;if(dead&&horde.expired(a,time)){actors.splice(i,1);continue;}
   if(!dead)a.stunned=stunned;
   if(a.shove){
    const next=navigation.move(a,a.shove.x*dt,a.shove.z*dt);
    if(!dead||Math.abs(next.floor-a.floor)<.05){a.x=next.x;a.z=next.z;a.floor=next.floor;}
    a.shove.x*=Math.exp(-7*dt);a.shove.z*=Math.exp(-7*dt);if(Math.hypot(a.shove.x,a.shove.z)<.2)a.shove=undefined;
   }
   if(dead){
    if(!a.landed&&time-a.diedAt>fallTime){a.landed=true;
     // Bodies thrown by one explosion land together, and a pile of thuds would only be loud.
     if(time>nextThud){cueAt('thud',a.x,a.z,22,undead[a.kind].heavy?1.6:.8);nextThud=time+.09;}
     effects.burst(point.set(a.x,a.y+.06,a.z),'dust',undead[a.kind].heavy?14:5,normal.set(0,-.5,0),a.y);}
    continue;
   }
   const dx=p.x-a.x,dz=p.z-a.z,distance=Math.hypot(dx,dz),rule=undead[a.kind];
   if(distance<nearest&&Math.abs(a.floor-feet())<2){nearest=distance;voice=a;}
   if(stunned||!horde.ready(a,time)||time-a.hitAt<(rule.heavy?.04:.22))continue;
   if(rule.hint&&distance<17&&!met.has(a.kind)&&time>bannerUntil&&sight(a)){met.add(a.kind);banner(rule.name,rule.hint,3);}
   // Lost behind the player for good: return it to the director.
   if(distance>48&&!siege){actors.splice(i,1);continue;}
   const reach=rule.reach,sees=distance<9&&sight(a);
   // During a wave they go for the beacon, unless the player is close enough to grab.
   const goal=beacon.position,toGoal=Math.hypot(goal.x-a.x,goal.z-a.z),raiding=Boolean(siege?.wave)&&!(sees&&distance<7);
   if(a.kind==='screamer'){
    if(time<(a.screamAt??-9)+1.2)continue;
    if(time>a.nextScream&&distance<20){a.screamAt=time;a.nextScream=time+9;cueAt('scream',a.x,a.z,30);for(const b of living())if(b!==a&&Math.hypot(b.x-a.x,b.z-a.z)<14)b.fury=time+5;continue;}
   }
   if(a.kind==='spitter'&&a.strike===undefined&&time>a.nextSpit&&distance>3&&distance<15){a.nextSpit=time+(sight(a)?3.8+random()*2:.6);if(a.nextSpit>time+1){a.strike=time;a.landed=false;a.aimed='spit';}}
   if(a.strike!==undefined){
    if(!a.landed&&time-a.strike>=rule.windup){
     a.landed=true;
     if(a.aimed==='spit')spit(a,distance);
     else if(a.aimed==='beacon')strikeBeacon(rule.damage);
     else if(distance<reach+.35&&sees&&time>=safeUntil){safeUntil=time+(siege||stage?.45:.8);hurtBy(rule.damage,a.x,a.z);}
     if(a.kind==='titan'){cueAt('stomp',a.x,a.z);jolt(Math.max(0,.9-distance/16));effects.burst(point.set(a.x+Math.sin(a.angle)*1.6,a.y+.1,a.z+Math.cos(a.angle)*1.6),'dust',20,normal.set(0,-.8,0),a.y);}
     if(phase!=='running')return nearest;
    }
    if(time-a.strike>=rule.windup+.95){a.strike=undefined;a.landed=false;a.aimed=undefined;}
    a.angle=turn(a.angle,a.aimed==='beacon'?Math.atan2(goal.x-a.x,goal.z-a.z):Math.atan2(dx,dz),dt*(a.aimed==='spit'?8:3));continue;
   }
   if(distance<reach&&sees){a.strike=time;a.landed=false;a.aimed=undefined;continue;}
   if(raiding&&toGoal<reach+.35){a.strike=time;a.landed=false;a.aimed='beacon';continue;}
   let gx=p.x,gz=p.z;
   if(raiding){const next=toGoal>4.5?route.next(a.x,a.z,a.floor):null;gx=next?.x??goal.x;gz=next?.z??goal.z;}
   else if(!sees||a.detour>time){const next=paths.next(a.x,a.z,a.floor);if(next){gx=next.x;gz=next.z;a.lost=0;}else{a.lost=(a.lost??0)+dt;if(a.lost>4){actors.splice(i,1);continue;}}}
   const wish=Math.atan2(gx-a.x,gz-a.z);a.angle=turn(a.angle,wish,dt*(a.kind==='runner'||a.rush?9:5.5));
   const speed=a.speed*level.pace*(1+stage*.04)*(siege?1.25:1)*(a.rush?1.55:1)*(a.fury>time?1.45:1)*(a.slowUntil>time?1-boosts.slow*(rule.heavy?.5:1):1),length=Math.min(speed*dt,Math.hypot(gx-a.x,gz-a.z)||0);
   let mx=Math.sin(wish)*length,mz=Math.cos(wish)*length;
   for(const b of actors){
    if(b===a||b.diedAt!==undefined||Math.abs(b.floor-a.floor)>1.5)continue;
    const ox=a.x-b.x,oz=a.z-b.z,d=Math.hypot(ox,oz);if(d>.72||d<.001)continue;
    const push=(.72-d)*dt*3;mx+=ox/d*push;mz+=oz/d*push;
   }
   // Brutes go through furniture, not around it.
   if(rule.heavy&&breakables&&distance<14){const prop=breakables.near(a.x,a.z,a.floor,.42);if(prop)shatter(prop,1000,direction.set(Math.sin(wish),0,Math.cos(wish)));}
   const next=navigation.move(a,mx,mz),walked=Math.hypot(next.x-a.x,next.z-a.z);
   a.x=next.x;a.z=next.z;a.floor=next.floor;a.y+=(a.floor-a.y)*Math.min(1,dt*12);
   // One wedged in a corner would keep its wave open for ever. It tries the long way, then comes back through another way in.
   if(siege?.wave){
    a.trek=(a.trek??0)+dt;a.mark??={x:a.x,z:a.z};
    if(a.trek>5){
     const stuck=Math.hypot(a.x-a.mark.x,a.z-a.mark.z)<.8;a.trek=0;a.mark={x:a.x,z:a.z};a.jams=stuck?(a.jams??0)+1:0;
     if(stuck&&(a.jams>2||distance>10||!sight(a))){actors.splice(i,1);siege.left++;if(a.kind==='titan')siege.titans++;continue;}
     if(stuck)a.detour=time+3;
    }
   }
   const before=Math.floor(a.gait/Math.PI);a.gait+=walked/(a.kind==='runner'||a.rush||a.fury>time?.42:.27)/a.scale;
   // Heavy footsteps carry, and a Titan's shake the floor.
   if(rule.heavy&&distance<26&&Math.floor(a.gait/Math.PI)!==before){cueAt('tread',a.x,a.z,28,a.kind==='titan'?1.3:.55);if(a.kind==='titan')jolt(Math.max(0,.22-distance/70));}
  }
  if(voice&&time>nextGroan&&nearest<22&&!stunned){const others=living().filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<20),from=random()<.45?voice:others[Math.floor(random()*others.length)]??voice;cueAt('groan',from.x,from.z,24);nextGroan=time+(siege?.7:1.3)+random()*(siege?1.5:2.4);}
  return nearest;
 }
 const turn=(from,to,most)=>{const d=Math.atan2(Math.sin(to-from),Math.cos(to-from));return from+Math.max(-most,Math.min(most,d));};

 /** A glob aimed where the player stands now, so moving avoids it. */
 function spit(a,distance){
  const flight=Math.max(.35,distance/13),p=camera.position;point.set(a.head.x,a.head.y-.03,a.head.z);
  gear.launch(point,direction.set((p.x-point.x)/flight,(p.y-.35-point.y)/flight+4.5*flight,(p.z-point.z)/flight),{harm:undead.spitter.damage},false);cueAt('spit',a.x,a.z,24);
 }
 function strikeBeacon(damage){
  siege.hp=Math.max(0,siege.hp-damage*level.harm);effects.burst(point.copy(beacon.position).setY(beacon.position.y+1.6),'spark',6,normal.set(0,-1,0),beacon.position.y);
  if(time>nextClang){cueAt('clang',beacon.position.x,beacon.position.z);nextClang=time+.5;}
  if(!siege.hp)finish(false);
 }
 /** Whether a shell or glob meets a body, a wall or the floor during its next step. */
 function land(f,length){
  const p=camera.position;direction.copy(f.v).normalize();let at=null;
  if(f.mine){for(const a of living()){const found=rayToUndead(f.p,direction,a,1);if(found&&found.distance<=length&&(!at||found.distance<at))at=found.distance||.001;}}
  else if(Math.hypot(f.p.x-p.x,f.p.z-p.z)<.5&&f.p.y<p.y+.3&&f.p.y>feet()){hurtBy(f.spec.harm,f.p.x-f.v.x,f.p.z-f.v.z);audio?.cue('splash');effects.burst(f.p,'ichor',14,direction,feet());return true;}
  const wall=walls?walls.cast(f.p,direction,length):Infinity;if(wall<length&&(at===null||wall<at))at=wall;
  if(at===null){
   point.copy(f.p).addScaledVector(direction,length);const {x,y,z}=point,storey=f.p.y>3&&navigation.storeys.floorsAt(x,z).length;
   if(!storey&&y<navigation.floorAt(x,z)||!walls?.contains(x,z)&&!storey&&y<3&&!navigation.valid(x,z))at=0;
  }
  if(at===null)return false;
  const hit=f.p.clone().addScaledVector(direction,Math.max(0,at-.12)),floor=hit.y>3.5?hit.y-.1:navigation.floorAt(hit.x,hit.z);
  if(f.mine)fuses.push({at:hit,floor,when:time,harm:14,...f.spec});
  else{effects.burst(hit,'ichor',12,direction,floor);effects.stamp(hit,walls&&wall<Infinity?walls.facing(normal,direction):normal.set(0,1,0),.5,0x4c6b1d);cueAt('splash',hit.x,hit.z,24,.7);}
  return true;
 }

 // --- weapon drops
 function dropWeapon(spot){
  const wanted=special.filter(id=>!arsenal.carried.includes(id)),pool=wanted.length?wanted:special,id=pool[Math.floor(random()*pool.length)];
  gear.put('loot',id,spot,time+50);banner('Weapon drop',weapons[id].name+' · follow the amber light',3);audio?.cue('weapon');
 }
 function collectWeapons(){
  const p=camera.position;
  for(const s of gear.drops){
   const at=s.g.position;if(Math.hypot(at.x-p.x,at.z-p.z)>1.2||Math.abs(at.y-feet())>1)continue;
   arsenal.give(s.id);audio?.cue('weapon');banner(weapons[s.id].name,weapons[s.id].note,2.4);aiming=false;
   if(s.kind==='offer'){gear.clear('offer');if(siege)siege.chosen=true;}else gear.drop(s);
  }
 }

 // --- defending the hall
 /** Clear standing spots around the beacon. */
 function around(count,near,far){
  const list=[],c=beacon.position;
  for(let i=0;i<600&&list.length<count;i++){
   // A beacon near a wall leaves less room, so the search slowly widens and packs closer.
   const wider=Math.max(0,i-120)/480,angle=random()*Math.PI*2,r=near+(far+wider*5-near)*random(),x=c.x+Math.cos(angle)*r,z=c.z+Math.sin(angle)*r;
   // Never under the player's feet, where it would be taken without a choice.
   if(Math.hypot(x-camera.position.x,z-camera.position.z)<2)continue;
   if(navigation.valid(x,z)&&!list.some(q=>Math.hypot(q.x-x,q.z-z)<1.7-wider*.5)&&clearLine(navigation,x,z,c.x,c.z,undefined,c.y))list.push({x,z,floor:navigation.floorAt(x,z)});
  }
  return list;
 }
 function stock(){
  gear.clear('offer');around(special.length,2.4,4.6).forEach((spot,i)=>gear.put('offer',special[i],spot,Infinity));siege.chosen=false;
  const have=gear.canisters.filter(c=>c.live&&inCampusHall(c.x,c.z)).length;for(const spot of around(Math.max(0,6-have),6,10))gear.addCanister(spot);
 }
 function beginSiege(){
  signalNear=true;stage=3;siege={wave:0,left:0,total:0,titans:0,rest:defence.first,hp:defence.beacon,chosen:false};
  actors=actors.filter(a=>a.diedAt!==undefined||Math.hypot(a.x-camera.position.x,a.z-camera.position.z)<16);
  arsenal.resupply();health.heal(200);charged=true;stock();gather();chargeRing.setDrawRange(0,0);
  banner('Defend the beacon','Take one weapon. The horde is on its way',4.5);audio?.cue('horn');objective();nextHint=0;
 }
 function addFriend(){
  const root=cloneFigure(student.figure),mixer=new THREE.AnimationMixer(root);friends.add(root);if(student.clip)mixer.clipAction(student.clip).play();mixer.update(random()*3);
  const bone=name=>{const node=root.getObjectByName(name)??root.getObjectByName(name.replace('.',''));return node&&{node,rest:node.quaternion.clone()};};
  company.push({root,mixer,arms:[bone('upper_arm.R'),bone('upper_arm.L')],elbows:[bone('forearm.R'),bone('forearm.L')],fear:0,cheer:0,phase:random()*6});
 }
 /** They cover their heads when zombies come close, watch the nearest one, and cheer when a wave is over. */
 function comfort(dt){
  if(!friends?.visible)return;
  const joy=siege?.rest>0&&siege.wave>0&&siege.rest>defence.rest-4.5;
  for(const f of company){
   if(!f.root.visible)continue;
   let threat=null,near=11;for(const a of living()){const d=Math.hypot(a.x-f.root.position.x,a.z-f.root.position.z);if(d<near){near=d;threat=a;}}
   const ease=1-Math.exp(-6*dt);f.fear+=((threat&&near<8.5?1:0)-f.fear)*ease;f.cheer+=((joy?1:0)-f.cheer)*ease;
   f.mixer.update(dt*(1+f.fear*2.5));
   const look=threat??camera.position;f.root.rotation.y=turn(f.root.rotation.y,Math.atan2(look.x-f.root.position.x,look.z-f.root.position.z),dt*4);
   f.root.rotation.x=f.fear*.16;f.root.rotation.z=reduced.matches?0:Math.sin(time*31+f.phase)*.012*f.fear;
   f.root.position.y=f.floor+(reduced.matches?0:Math.abs(Math.sin(time*7+f.phase))*.13*f.cheer);
   // Arms swing out and up from the shoulder. Bent elbows bring the hands over the head.
   const glad=f.cheer*(1-f.fear);
   f.arms.forEach((arm,i)=>{
    const elbow=f.elbows[i],way=i?1:-1;if(!arm||!elbow)return;const sway=Math.sin(time*9+f.phase+i)*.16*f.cheer;
    arm.node.quaternion.copy(arm.rest).premultiply(armLift.setFromAxisAngle(armAxis,way*(f.fear*1.95+glad*(2.4+sway))));
    elbow.node.quaternion.copy(elbow.rest).premultiply(armLift.setFromAxisAngle(armAxis,-way*(f.fear*1.75+glad*(.35-sway))));
   });
  }
 }
 /** The three survivors shelter behind the beacon. */
 function gather(){
  if(!student)return;
  if(!friends){friends=new THREE.Group();friends.name='Sheltering survivors';for(let i=0;i<rescueGoal;i++)addFriend();group.add(friends);}
  const c=beacon.position,p=camera.position,spots=around(9,1.5,3.4).filter(s=>Math.hypot(s.x-p.x,s.z-p.z)>2.6);friends.visible=true;
  friends.children.forEach((f,i)=>{const s=spots[i];f.visible=Boolean(s);if(s){company[i].floor=s.floor;f.position.set(s.x,s.floor,s.z);f.rotation.y=Math.atan2(s.x-c.x,s.z-c.z);}});
 }
 function openWave(){
  const rule=waveRule(++siege.wave);siege.rule=rule;siege.total=siege.left=Math.round(rule.count*level.crowd)+rule.titans;siege.titans=rule.titans;siege.rest=0;charged=true;gear.clear('offer');nextSpawn=time;
  banner('Wave '+siege.wave+(mode==='escape'?' of '+defence.waves:''),rule.titans?'A Titan is coming with them':siege.total+' zombies are running in',3);audio?.cue('horn');objective();
 }
 function defend(dt){
  if(siege.rest>0){
   siege.rest-=dt;if(siege.rest<=0)openWave();return;
  }
  const rule=siege.rule,alive=living().length;
  if(siege.left&&time>=nextSpawn&&actors.length<capacity&&alive<Math.min(coarse.matches?26:44,Math.round(rule.alive*level.crowd))){
   const boss=siege.titans>0&&siege.left<=siege.total*.6;
   if(spawnRaider(boss?'titan':choose(rule.mix,{brute:3,screamer:1,burster:4,spitter:3}))){siege.left--;if(boss)siege.titans--;}
   nextSpawn=time+rule.interval*(.6+random()*.8);
  }
  chargeRing.setDrawRange(0,6*Math.floor((siege.total-siege.left-alive)/siege.total*chargeRing.index.count/6));
  if(siege.left||alive)return;
  award(300*siege.wave,'WAVE CLEARED');earn(8+siege.wave*2);offerSoon();stats.waves=siege.wave;
  if(mode==='escape'&&siege.wave>=defence.waves){finish(true);return;}
  siege.rest=defence.rest;siege.hp=Math.min(defence.beacon,siege.hp+defence.beacon*defence.repair);arsenal.resupply();health.heal(60);stock();
  banner('Wave '+siege.wave+' cleared','Beacon repaired. Take a weapon for the next one',4);audio?.cue('rescue');objective();nextHint=0;
 }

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
  route.flood(site.x,site.z,400,site.floor,playArea);findWay();
  // Gas canisters stand near the way in, for whoever uses them first.
  if(rescued<rescueGoal)for(const [near,far] of [[3,8],[9,16],[14,26]]){const spot=route.pick(near,far,random,(x,z)=>Math.hypot(x-p.x,z-p.z)>5);if(spot)gear.addCanister(spot);}
  return true;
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
  text('outbreak-status',waiting?'Find survivor '+(rescued+1)+' of '+rescueGoal:!siege?'Get to the school hall':!siege.wave?'Get ready to defend':siege.rest>0?'Wave '+siege.wave+' cleared':'Wave '+siege.wave+(mode==='escape'?' of '+defence.waves:''));
 }
 function showHint(nearest){
  findWay();
  const angle=Math.atan2(guide.x-camera.position.x,guide.z-camera.position.z)-heading(),bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  const rise=target().position.y-feet(),where=Math.abs(rise)>2?(rise>0?'upstairs':'downstairs'):Math.abs(bearing)<.6?'ahead':Math.abs(bearing)>2.4?'behind you':bearing>0?'to your left':'to your right';
  const near=gear.offers().find(s=>Math.hypot(s.g.position.x-camera.position.x,s.g.position.z-camera.position.z)<2.6);
  text('outbreak-guide',siege?siege.rest>0?(near?weapons[near.id].name+' · '+weapons[near.id].note:'Next wave in '+Math.ceil(siege.rest)+'s'+(siege.chosen?'':' · choose one weapon')):(siege.left+living().length)+' zombies left':site.name+' · '+(Number.isFinite(routeLength)?Math.ceil(routeLength)+' m · ':'')+where);
  hud.dataset.alert=time<stunnedUntil?'frozen':nearest<4?'close':'';
  const stunned=time<stunnedUntil;chime.disabled=!charged||stunned;
  text('chime-state',stunned?'Stunned · '+Math.ceil(stunnedUntil-time)+'s':charged?'Stun the horde for '+(stunSeconds+boosts.stun)+'s':siege?'Ready next wave':'Rescue to recharge');
 }
 function marker(){
  lootMarker();watchBack();
  const node=$('outbreak-marker');if(!node.style)return;
  node.hidden=target().position.distanceTo(camera.position)<3.4;if(node.hidden)return;
  point.copy(guide);
  point.project(camera);const behind=point.z>1;
  let x=point.x,y=point.y;if(behind){x=-x;y=-.8;const m=Math.max(Math.abs(x),.001);x=x/m*.92;}
  const wide=innerWidth/2,tall=innerHeight/2;const edge=1-36/wide,right=coarse.matches&&innerHeight<=500?1-225/wide:edge;x=Math.max(-edge,Math.min(right,x));y=Math.max(coarse.matches?-.12:-.6,Math.min(.62,y));
  node.style.transform='translate('+Math.round(wide+x*wide)+'px,'+Math.round(tall-y*tall)+'px) translate(-50%,-50%)';
  text('outbreak-distance',(Number.isFinite(routeLength)?Math.round(routeLength):Math.round(target().position.distanceTo(camera.position)))+' m');node.dataset.kind=rescued===rescueGoal?'beacon':'survivor';
 }
 /** Points to the closest zombie that is near enough to strike soon, out of view and not behind a wall. */
 const warnWithin=5.5;
 function watchBack(){
  const node=$('outbreak-near');if(!node.style||time<nextWatch)return;nextWatch=time+.08;
  const p=camera.position,floor=feet(),half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);let best=null,least=warnWithin,from=0;
  for(const a of actors){
   if(a.diedAt!==undefined||time-a.bornAt<.35)continue;
   const dx=a.x-p.x,dz=a.z-p.z,away=Math.hypot(dx,dz);if(away>=least||Math.abs(a.floor-floor)>1.6)continue;
   const turn=heading()-Math.atan2(dx,dz),side=Math.atan2(Math.sin(turn),Math.cos(turn));
   if(Math.abs(side)<half+.06||!clearLine(navigation,p.x,p.z,a.x,a.z,floor,a.floor))continue;
   best=a;least=away;from=side;
  }
  node.hidden=!best;if(!best)return;
  node.style.setProperty('--near-from',Math.round(from*180/Math.PI)+'deg');node.style.setProperty('--near',(.4+.55*(1-least/warnWithin)).toFixed(2));
 }
 /** The amber marker of the newest weapon drop, only while it is on screen or beside it. */
 function lootMarker(){
  const node=$('outbreak-loot');if(!node.style)return;
  // Between waves the rack of weapons matters most, until one has been taken.
  const p=camera.position,f=camera.getWorldDirection(forward),far=s=>{const at=s.g.position,d=Math.hypot(at.x-p.x,at.z-p.z)||1;return d-5*((at.x-p.x)*f.x+(at.z-p.z)*f.z)/d;},racked=siege?.rest>0&&!siege.chosen?gear.offers().sort((a,b)=>far(a)-far(b))[0]:null;
  const s=racked??gear.drops.filter(s=>s.kind==='loot').at(-1),at=s?.g.position,away=at?.distanceTo(p);node.hidden=!s||away<2.5;node.dataset.kind=racked?'offer':'';if(node.hidden)return;
  point.set(at.x,at.y+1.6,at.z).project(camera);const behind=point.z>1;let x=behind?-point.x:point.x,y=behind?-.6:point.y;if(behind)x=x<0?-1:1;
  const wide=innerWidth/2,tall=innerHeight/2,edge=1-(racked?84:44)/wide;x=Math.max(-edge,Math.min(edge,x));y=Math.max(coarse.matches?-.05:-.55,Math.min(.55,y));
  node.style.transform='translate('+Math.round(wide+x*wide)+'px,'+Math.round(tall-y*tall)+'px) translate(-50%,-50%)';text('outbreak-loot-name',(racked?'Choose a weapon':weapons[s.id].name)+' '+Math.round(away)+' m');
 }
 function mission(dt){
  const p=camera.position,goal=target().position,distance=Math.hypot(goal.x-p.x,goal.z-p.z);
  if(rescued<rescueGoal){
   if(distance>1.7||!clearLine(navigation,p.x,p.z,goal.x,goal.z,feet(),goal.y))return;
   rescued++;stage=rescued;charged=true;health.heal(40);arsenal.resupply();award(250,'SURVIVOR SAFE');earn(10);offerSoon();const helper=help.pop();
   if(helper?.id==='nurse')health.raise(40);else if(helper?.id==='caretaker')arsenal.hasten(1.4);else if(helper?.id==='coach')pace=1.15;audio?.cue('rescue');
   beacon.visible=rescued===rescueGoal;survivor.visible=!beacon.visible;
   if(!placeSignal()){exit();return;}
   if(beacon.visible)banner(helper.name,helper.gift+'. Get to the school hall',4);
   else banner(helper.name,helper.gift+'. Next: '+site.name,4);
   objective();nextFlood=0;nextHint=0;return;
  }
  if(siege)defend(dt);
  else if(distance<4.6&&Math.abs(goal.y-feet())<1)beginSiege();
 }
 function ring(){
  if(phase!=='running'||!charged||time<stunnedUntil)return;
  charged=false;stunnedUntil=time+stunSeconds+boosts.stun;
  bell??=bellInteraction(beacon,()=>{},audio?()=>audio.cue('bell'):undefined);bell.ring();showHint(Infinity);invalidate();
 }

 // --- menus and round state
 let round=null,challenge=null,lookSpeed=1;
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
 function setKeys(hidden){for(const node of [fire,chime,...['outbreak-reload','outbreak-swap','outbreak-bash','outbreak-aim'].map($)])node.hidden=hidden;if(hidden)$('outbreak-upgrade').hidden=true;}
 function showMenu(kind,title,lines){
  menu.hidden=false;menu.dataset.kind=kind;text('outbreak-menu-title',title);text('outbreak-menu-text',lines);
  $('outbreak-result').hidden=kind!=='result';$('outbreak-controls').hidden=kind==='result';$('outbreak-levels').hidden=$('outbreak-modes').hidden=kind==='paused';$('outbreak-turning').hidden=kind==='result';
  play.hidden=kind==='result';again.hidden=kind==='briefing';$('outbreak-share').hidden=kind!=='result';
  delete $('outbreak-play').dataset.busy;text('outbreak-play',kind==='paused'?'Resume':'Start escape');text('outbreak-again',kind==='paused'?'Restart':'Play again');
  hud.hidden=true;setKeys(true);$('outbreak-locker').hidden=kind==='paused';$('outbreak-locker').open=kind==='result'&&Object.keys(locker).some(id=>savings.cost(id)<=savings.merits);showLocker();
  // After a round the next go comes first, and the choices for it below.
  const actions=document.querySelector('.shooter-actions');if(kind==='result')$('outbreak-modes').before?.(actions);else $('outbreak-locker').before?.(actions);
  walker.tune?.({speed:0,look:0});menu.scrollTop=0;(kind==='result'?again:play).focus({preventScroll:true});
 }
 /** Steps reached, the next thing to save for, and one piece of advice that fits how the round went. */
 function showResult(won){
  const done=siege&&mode==='defence'?stats.waves:won?rescueGoal+1:rescued,count=mode==='defence'?defence.waves:rescueGoal+1;
  for(let i=0;i<5;i++){
   const step=$('result-step-'+i);step.hidden=i>=count;step.dataset.state=i<done?'done':i===done?'here':'ahead';
   text('result-label-'+i,mode==='defence'?'Wave '+(i+1):i<rescueGoal?'Survivor '+(i+1):'Hall');
  }
  const accuracy=stats.shots?stats.hits/stats.shots:0;
  for(const [name,value] of [['kills',stats.kills],['heads',stats.heads],['accuracy',stats.hits],['smashed',stats.smashed]])$('result-'+name+'-row').hidden=!value;
  const wanted=Object.keys(locker).filter(id=>savings.cost(id)!==undefined).sort((a,b)=>savings.cost(a)-savings.cost(b))[0],cost=wanted&&savings.cost(wanted),short=cost-savings.merits;
  text('result-goal',!wanted?'Your locker is complete':short>0?short+' more for '+locker[wanted].name:locker[wanted].name+' is ready in your locker');
  $('result-goal-bar').style?.setProperty('--goal',(wanted?Math.min(1,savings.merits/cost):1)*100+'%');
  const touch=coarse.matches;
  text('result-tip',won?'Try a harder horde, or see how many waves you can hold the hall.':
   !stats.shots?(touch?'Hold Fire to shoot, and slide your thumb on it to steer.':'Hold the left mouse button to fire, and the right one to aim.'):
   time<60?'Crowded? Ring the bell to stun them all, or bash to push them back.'+(level.name==='Easy'?'':' Easy sends a smaller, gentler horde.'):
   accuracy<.25?(touch?'Tap Aim for steadier shots.':'Hold the right mouse button for steadier shots.'):
   stats.heads<stats.kills*.3?'Go for the head. It does three times the damage with the rifle.':
   siege?'Shoot a red gas canister when they bunch up around it.':'Health returns after five quiet seconds, so falling back is worth it.');
 }
 function resume(){
  if(phase==='briefing'){
   // Pressed before everything is in place: finish that in the background rather than freeze the page.
   if(preparing){if(!eager){eager=true;text('outbreak-play','Getting ready…');$('outbreak-play').dataset.busy='on';void openWhenReady(preparing);}return;}
   begin();return;
  }
  if(phase!=='paused')return;
  buildWalls();void findBreakables();
  phase='running';menu.hidden=true;hud.hidden=false;
  setKeys(false);
  walker.tune?.({speed:pace*boosts.pace,look:lookSpeed});canvas?.focus({preventScroll:true});lockMouse();invalidate();
 }
 /** A slow download is not waited for, but surfaces being prepared are: drawing them early freezes some phones. */
 async function openWhenReady(work){
  const within=(job,limit)=>Promise.race([job,new Promise(next=>setTimeout(next,limit))]).catch(()=>{});
  await within(work,4000);await within(settled?.(),12000);
  if(eager&&phase==='briefing'&&(!preparing||preparing===work)){eager=false;begin();}
 }
 function pause(){
  if(phase!=='running')return;
  phase='paused';release();freeMouse();showMenu('paused','Paused',siege?'Wave '+Math.max(1,siege.wave)+' at the hall':rescued+' of '+rescueGoal+' survivors safe');invalidate();
 }
 function finish(won){
  phase='finished';release();audio?.cue(won?'win':'round-end');
  if(won)score+=1000+Math.max(0,600-Math.floor(time)*2);
  freeMouse();arms.rig.visible=false;const extra=won?40:Math.max(0,10-progress.earned);text('result-merits','+'+bank(extra));
  // The defence has no last wave, so holding out as long as the full escape counts as a win.
  const opened=!challenge&&(won||mode==='defence'&&stats.waves>=defence.waves)&&savings.won(threat);
  let record=false;
  try{const recordKey=recordKeys[mode];bestScore=Number(localStorage.getItem(recordKey))||0;if(score>bestScore){record=score>0;bestScore=score;localStorage.setItem(recordKey,String(score));}}catch{/* Storage is optional. */}
  text('result-score',score.toLocaleString('en'));text('result-best',record?'New best':bestScore?'Best '+bestScore.toLocaleString('en'):'');
  text('result-kills',String(stats.kills));text('result-heads',String(stats.heads));text('result-smashed',String(stats.smashed));
  text('result-accuracy',(stats.shots?Math.round(stats.hits/stats.shots*100):0)+'%');
  text('result-time',Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0'));
  round={won,score,kills:stats.kills,heads:stats.heads,accuracy:stats.shots?Math.round(stats.hits/stats.shots*100):0,time:$('result-time').textContent};
  const rival=challenge?(score>challenge.score?' You beat '+rivalName()+'.':' '+(challenge.score-score+1).toLocaleString('en')+' more points to beat '+rivalName()+'.'):'';
  const held=stats.waves+(stats.waves===1?' wave':' waves')+' cleared';
  showMenu('result',won?'Everyone made it':siege&&!siege.hp?'The beacon fell':'Overrun',(won?'The hall held and help arrived for everyone.':siege?held+'.':rescued+' of '+rescueGoal+' survivors safe.')+(opened?' Threat '+savings.open+' unlocked.':'')+rival);showResult(won);menu.dataset.won=won?'on':'';
  // A score of nothing is not worth sending, unless a friend asked for it.
  if(mode==='defence'||!score&&!challenge)$('outbreak-share').hidden=true;invalidate();
 }
 const rivalName=()=>challenge.batch?'batch '+challenge.batch:'your friend';
 /** Classroom furniture is hidden from afar. Rounds need it wherever they are prepared. */
 function withFurniture(run){
  const kit=campus.getObjectByName('Photo study / front classroom furnishings'),shown=kit?.visible;if(kit)kit.visible=true;
  try{return run();}finally{if(kit)kit.visible=shown;}
 }
 function buildWalls(){if(campus&&!walls)walls=withFurniture(()=>createWalls(campus));}
 /** Heavy first-time work happens behind the briefing, a piece at a time, and without pauses once Play is pressed. */
 async function prepareRound(){
  const rest=()=>new Promise(next=>setTimeout(next,eager?0:60)),waiting=()=>phase==='briefing';
  void bringStudent();void bringUndead();void bringWeapons();let nearby;
  await rest();await paths.survey(playArea,{stopped:()=>!waiting(),hurry:()=>eager});
  await rest();if(waiting()){const p=settleStart();route.flood(p.x,p.z,400,p.floor,playArea);nearby=approach?.(p.x,(p.floor??0)+1.7,p.z);}
  await furnish?.();
  await rest();if(waiting())buildWalls();
  await rest();if(waiting())await findBreakables();
  for(const root of [group,arms.rig]){await rest();if(waiting())await warm?.(root);}
  await Promise.all([nearby,studentRequest,undeadRequest,weaponRequest]);await settled?.();
  await rest();if(waiting())rehearse?.([group,arms.rig]);
 }
 /** One pass over the model, shared by every round. A player who starts early gets it moments later. */
 function findBreakables(){
  if(!campus||!walls)return;
  return breakablesRequest??=withFurniture(()=>createBreakables({campus,layout,walls,stopped:()=>disposed,pause:()=>new Promise(next=>setTimeout(next,eager?0:16))})).then(found=>{if(!found||disposed){found?.dispose();return;}breakables=found;group.add(found.root);}).catch(error=>{breakablesRequest=undefined;console.warn('Breakable furniture unavailable',error);});
 }
 /** The sculpted zombies replace the simple ones as soon as they arrive. */
 function bringUndead(){return undeadRequest??=loadUndead?.().then(asset=>{if(!disposed){horde.dress(asset.scene);invalidate();return warm?.(horde.root);}}).catch(()=>{undeadRequest=undefined;});}
 /** Sculpted weapons and hands, for the player and for what lies around the school. */
 function bringWeapons(){return weaponRequest??=loadWeapons?.().then(asset=>{if(disposed)return;arms.dress(asset.scene,light);gear.dress(asset.scene);invalidate();return Promise.all([warm?.(arms.rig),warm?.(gear.root)]);}).catch(()=>{weaponRequest=undefined;});}
 /** Survivors wear the school uniform once that model arrives. The simple figure stands in until then. */
 function bringStudent(){
  if(!loadStudent)return;
  return studentRequest??=loadStudent().then(asset=>{
   const figure=asset.scene,mixer=new THREE.AnimationMixer(figure);if(asset.animations[0])mixer.clipAction(asset.animations[0]).play();mixer.update(0);
   figure.traverse(o=>{if(o.isMesh){o.castShadow=false;o.userData.movingShadow=o.receiveShadow=true;o.frustumCulled=false;}});
   for(const part of survivor.children)if(part.userData.figure)part.visible=false;
   survivor.add(figure);
   const arm=figure.getObjectByName('upper_arm.R')??figure.getObjectByName('upper_armR');
   student={figure,mixer,clip:asset.animations[0],arm,rest:arm?.quaternion.clone(),lift:new THREE.Quaternion(),axis:new THREE.Vector3(0,0,1)};
   if(siege)gather();invalidate();return warm?.(figure);
  }).catch(()=>{studentRequest=undefined;});
 }
 function begin(){
  round=null;
  // The same kind of haze as the campus, so no surface has to be rebuilt as the round opens.
  dusk?.(true);castFor?.(group);scene.fog=new THREE.Fog(0x54444c,4,hazeOutside);
  level=levels[document.querySelector('input[name="outbreak-level"]:checked')?.value]??levels.normal;threat=challenge?0:savings.threat;level=underThreat(level,threat);
  help=[...helpers];for(let i=help.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[help[i],help[k]]=[help[k],help[i]];}pace=1;
  tidy();
  mode=document.querySelector('input[name="outbreak-mode"]:checked')?.value==='defence'&&!challenge?'defence':'escape';
  siege=null;fuses=[];shake=0;met.clear();towerReady=0;gear.reset();if(friends)friends.visible=false;
  if(mode==='defence'){
   let x=7,z=-77;for(let i=0;i<60&&!navigation.valid(x,z);i++){x=hallPlace.x0+(hallPlace.x1-hallPlace.x0)*random();z=hallPlace.z0+(hallPlace.z1-hallPlace.z0)*random();}
   roundStart={x,z,floor:undefined,dx:0,dz:-20};
  }else roundStart=settleStart();
  const p=roundStart;if(!walker.start(p.x,p.z,p.x+p.dx,p.z+p.dz,undefined,p.floor)){if(snapshot)exit();return;}
  bank();progress=createProgress({...savings.owned});boosts=progress.boosts;banked=false;offerAt=progress.pending?2.5:Infinity;merits.reset();
  arsenal=createArsenal(boosts);if(boosts.repeater)arsenal.give('repeater');health=createHealth(100+boosts.health);stats={kills:0,heads:0,shots:0,hits:0,smashed:0,waves:0};
  sites=['front','upstairs','wing'];score=0;award(0);actors=[];time=nextClang=nextThud=0;advised=false;stage=0;rescued=0;nextLoot=38;charged=true;stunnedUntil=0;recoil=settle=0;moved=0;streak=0;
  safeUntil=0;nextSpawn=5;nextFlood=nextHint=nextGroan=nextBeat=nextMerit=nextWatch=0;streakUntil=feedUntil=bannerUntil=hurtUntil=markUntil=0;lastX=p.x;lastZ=p.z;
  for(const key of ['feed','banner','hurt','mark','alert','low'])hud.dataset[key]='';
  release();effects.reset();pickups.reset();chargeRing.setDrawRange(0,0);beacon.visible=false;survivor.visible=true;arms.rig.visible=true;
  camera.updateMatrixWorld(true);
  if(mode==='defence'){rescued=rescueGoal;stage=3;beacon.visible=true;survivor.visible=false;}
  if(!placeSignal()){exit();return;}
  paths.flood(camera.position.x,camera.position.z,44,feet());if(mode==='defence'){
   beginSiege();
   // Open on the weapons to choose from, not on the empty doorway.
   const rack=gear.offers();if(rack.length){const mean=k=>rack.reduce((n,s)=>n+s.g.position[k],0)/rack.length;camera.lookAt(mean('x'),camera.position.y-.25,mean('z'));camera.updateMatrixWorld(true);}
  }else spawnOne();
  objective();showHint(Infinity);refresh(0,false);horde.draw(actors,time);arms.update(0,{arsenal,aiming:false,moving:false,sprinting:false,calm:true,narrow:Math.min(1,Math.max(.38,camera.aspect*.75))});
  phase='paused';resume();
  invalidate();
 }
 /** Settled after the briefing opens, because it needs a first look at the walking routes. */
 function settleStart(){
  if(openingStart)return openingStart;
  const {x,z,floor}=wantedStart,near=x>playArea.x0&&x<playArea.x1&&z>playArea.z0&&z<playArea.z1&&route.flood(x,z,60,floor)>400;
  return openingStart=near?wantedStart:{x:7,z:-119,floor:undefined,dx:0,dz:19};
 }
 function start(destination,rival=null){
  if(snapshot)return;
  challenge=rival;
  const walking=walker.active;
  snapshot={walking,floor:walker.floor,position:camera.position.clone(),rotation:camera.quaternion.clone(),target:controls.target.clone(),fog:scene.fog,parent:camera.parent};
  // Rounds open where the visitor stands or at the chosen place. Places beyond the school blocks use the front entrance.
  const [x,z]=destination.spawn,[tx,tz]=destination.walkTarget??[destination.target[0],destination.target[2]];camera.getWorldDirection(forward);
  wantedStart=walking?{x:camera.position.x,z:camera.position.z,floor:walker.floor,dx:forward.x,dz:forward.z}:{x,z,floor:destination.floor,dx:tx-x,dz:tz-z};openingStart=null;
  scene.add(group);scene.add(camera);camera.add(arms.rig);
  document.body.classList.add('outbreak');audio?.game($('outbreak-sound'));
  // The view stays as it was until the round begins.
  round=null;release();horde.draw([],0);effects.reset();pickups.reset();beacon.visible=survivor.visible=arms.rig.visible=false;gear.reset();if(friends)friends.visible=false;
  phase='briefing';showMenu('briefing','Zombie escape','Clear the classrooms and corridors, rescue three survivors, then defend the beacon in the school hall. Shoot red gas canisters, smash the furniture, and ring the courtyard bell with a bullet.'+(challenge?' Score to beat: '+challenge.score.toLocaleString('en')+' from '+rivalName()+'.':''));invalidate();
  eager=false;const work=campus?prepareRound():null;preparing=work;work?.catch(error=>console.warn('Round preparation skipped',error)).finally(()=>{if(preparing===work)preparing=null;});
 }
 function exit(){
  if(!snapshot)return;
  eager=false;const saved=snapshot;snapshot=null;phase='idle';release();tidy();freeMouse();walker.tune?.({speed:1,look:1});walker.stop();
  group.removeFromParent();arms.rig.removeFromParent();camera.removeFromParent();saved.parent?.add(camera);
  bank();hud.hidden=menu.hidden=$('outbreak-cards').hidden=true;setKeys(true);
  scene.fog=saved.fog;castFor?.(null);dusk?.(false);document.body.classList.remove('outbreak');audio?.game(null);bell?.dispose();bell=null;towerBell?.dispose();towerBell=tower=null;siege=null;camera.rotation.z=0;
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
  const zoom=arsenal.rule.zoom,fov=hipView*(1-arms.aim*(1-zoom))+(sprinting&&!reduced.matches?3:0);
  if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*(dt?Math.min(1,dt*16):1);camera.updateProjectionMatrix();}
  text('outbreak-magazine',String(arsenal.magazine));text('outbreak-reserve',String(arsenal.reserve));
  text('outbreak-weapon',arsenal.reloading?'Reloading…':arsenal.rule.name);
  hud.dataset.ammo=arsenal.magazine===0?'empty':arsenal.magazine<=arsenal.capacity*.25?'low':'';
  const share=Math.ceil(health.value);text('outbreak-health',String(share));hud.style?.setProperty('--health',Math.ceil(health.value/health.max*100)+'%');
  hud.dataset.low=health.value<35?'on':'';
  hud.style?.setProperty('--gap',Math.round(5+arsenal.spread(aiming,moved>.6)*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)))+'px');
  const names=arsenal.carried;text('outbreak-slots',names.map((id,i)=>(id===arsenal.current?'▸':'')+(i+1)+' '+weapons[id].name.split(' ')[0]).join('   '));
  const titan=boss();$('outbreak-beacon').hidden=!siege;$('outbreak-boss').hidden=!titan;
  if(siege)hud.style?.setProperty('--beacon',siege.hp/defence.beacon*100+'%');if(titan)hud.style?.setProperty('--boss',titan.health/titan.full*100+'%');
  text('outbreak-level','Level '+(progress.level+1));hud.style?.setProperty('--merit',Math.round(progress.share*100)+'%');$('outbreak-upgrade').hidden=!progress.pending;
  hud.dataset.aim=arms.aim>.6?'on':'';$('outbreak-aim').ariaPressed=String(aiming);
 }
 function update(dt){
  if(phase!=='running')return;
  time+=dt;
  const p=camera.position,speed=dt?Math.hypot(p.x-lastX,p.z-lastZ)/dt:0;lastX=p.x;lastZ=p.z;moved+=(speed-moved)*Math.min(1,dt*14);
  const sprinting=moved>4&&!aiming;
  walker.tune?.({speed:(aiming?.55:1)*pace*boosts.pace,look:lookSpeed*(aiming?(arsenal.rule.zoom<.5?.32:arsenal.rule.zoom<.7?.5:.7):1),touch:1.7,sprint:true,free:loose});
  if(loose&&(edge.x||edge.y)){walker.look?.(edge.x*dt*680,edge.y*dt*260);arms.look(edge.x*6,edge.y*3);}
  if(time>=nextFlood){paths.flood(p.x,p.z,44,feet());nextFlood=time+.35;}
  if(!siege&&time>=nextSpawn){
   const now=stages[stage];if(living().length<(opening()?2:Math.max(2,Math.round(now.alive*level.crowd*(.3+.7*gathered()))))&&actors.length<capacity)spawnOne();
   nextSpawn=time+now.interval/level.crowd*(.75+random()*.5);
  }
  if(time>=nextLoot){
   const spot=paths.pick(7,20,random,(x,z,floor)=>Math.abs(floor-feet())<1.5,30);if(spot)dropWeapon(spot);nextLoot=time+(spot?42+random()*22:4);
  }
  for(const event of arsenal.update(dt)){
   if(event==='shot')shoot();
   else if(event==='empty'){audio?.cue('empty');if(arsenal.swapToLoaded())audio?.cue('swap');else banner('Out of ammo','Bash with V, or collect glowing crates',2);}
   else if(event==='reload')audio?.cue('reload');
   else if(event==='loaded')audio?.cue('loaded');
  }
  // Recoil climbs quickly and settles most of the way back.
  const climb=recoil*Math.min(1,dt*26);recoil-=climb;settle+=climb*.72;const fallBack=settle*Math.min(1,dt*7);settle-=fallBack;
  camera.rotation.order='YXZ';camera.rotation.x=Math.max(-1.35,Math.min(1.35,camera.rotation.x+climb-fallBack));
  shake*=Math.exp(-5*dt);camera.rotation.z=shake>.01?Math.sin(time*47)*shake*.035:0;if(shake>.01)camera.rotation.x+=Math.sin(time*61)*shake*.006;
  const inside=indoors(p.x,p.z,feet());scene.fog.far+=((inside?hazeInside:hazeOutside)-scene.fog.far)*Math.min(1,dt*2);
  canvas?.style.setProperty('--lift',inside?'.98':'.82');
  health.update(dt);
  const nearest=stepHorde(dt);if(phase!=='running')return;
  gear.update(dt,time,land);if(phase!=='running')return;burnFuses();if(phase!=='running')return;collectWeapons();towerBell?.update(dt);comfort(dt);
  mission(dt);if(phase!=='running')return;
  merits.update(dt,camera,()=>{if(time>nextMerit){nextMerit=time+.05;audio?.cue('merit');}});
  if(time>offerAt){if(progress.pending){openCards();return;}offerAt=Infinity;}
  for(const item of pickups.items){
   if(!item.mesh.visible)continue;
   item.mesh.rotation.y+=dt*1.8;item.mesh.position.y=item.y+Math.sin(time*3)*.05;
   if(time>item.until)item.mesh.visible=false;
   else if(Math.hypot(item.mesh.position.x-p.x,item.mesh.position.z-p.z)<1.15&&Math.abs(item.y-.28-feet())<1){item.mesh.visible=false;arsenal.collect();audio?.cue('pickup');award(10,'AMMO');}
  }
  if(health.value<35&&time>nextBeat){audio?.cue('heartbeat');nextBeat=time+.85;}
  if(time>feedUntil)hud.dataset.feed='';if(time>bannerUntil)hud.dataset.banner='';if(time>hurtUntil)hud.dataset.hurt='';if(time>markUntil)hud.dataset.mark='';
  survivor.rotation.y=Math.atan2(p.x-survivor.position.x,p.z-survivor.position.z);
  if(student&&survivor.visible&&survivor.position.distanceToSquared(p)<900){student.mixer.update(dt);if(student.arm){student.arm.rotation.set(0,0,0);student.arm.quaternion.copy(student.rest).premultiply(student.lift.setFromAxisAngle(student.axis,-2.45-Math.sin(time*6)*.2));}}
  arms.update(dt,{arsenal,aiming,moving:moved>.6,sprinting,calm:reduced.matches,narrow:Math.min(1,Math.max(.38,camera.aspect*.75))});
  effects.update(dt,camera);breakables?.update(dt,camera);horde.draw(actors,time);refresh(dt,sprinting);marker();
  if(time>=nextHint){showHint(nearest);nextHint=time+.2;}
 }

 // --- controls
 const choices=[...document.querySelectorAll?.('input[name="outbreak-level"]')??[]],levelKey='clhs.outbreak.level';
 try{const saved=localStorage.getItem(levelKey);for(const choice of choices)if(choice.value===saved)choice.checked=true;}catch{/* Storage is optional. */}
 for(const choice of choices)on(choice,'change',()=>{try{localStorage.setItem(levelKey,choice.value);}catch{/* Storage is optional. */}});
 const looking=$('outbreak-look'),lookKey='clhs.outbreak.look';
 function setLookSpeed(percent){
  if(!(percent>=40&&percent<=250))return;
  lookSpeed=percent/100;looking.value=String(percent);looking.setAttribute('aria-valuetext',percent+'%');text('outbreak-look-value',percent+'%');
 }
 try{setLookSpeed(Number(localStorage.getItem(lookKey)));}catch{/* Storage is optional. */}
 on(looking,'input',()=>{setLookSpeed(Number(looking.value));try{localStorage.setItem(lookKey,looking.value);}catch{/* Storage is optional. */}});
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
 act('outbreak-reload',reload);act('outbreak-aim',()=>{if(phase==='running')aiming=!aiming;});act('outbreak-swap',()=>swap());act('outbreak-bash',bash);act('outbreak-chime',ring);on($('threat-down'),'click',()=>{savings.setThreat(savings.threat-1);showLocker();});on($('threat-up'),'click',()=>{savings.setThreat(savings.threat+1);showLocker();});on($('outbreak-upgrade'),'click',openCards);on($('outbreak-cards-later'),'click',closeCards);
 for(let i=0;i<4;i++)on($('outbreak-card-'+i),'click',event=>pickCard(i,event));
 for(const id of Object.keys(locker))on($('buy-'+id),'click',()=>{if(savings.buy(id)){audio?.cue('level');showLocker();}});
 on(window,'keydown',event=>{
  if(!snapshot)return;
  if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat){if(phase==='running')pause();else if(phase==='paused')resume();else if(phase==='choosing')closeCards();}return;}
  if(phase==='choosing'&&!event.ctrlKey&&!event.metaKey&&!event.altKey){const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(event.code);if(i>=0){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)pickCard(i,event);}return;}
  if(phase!=='running'||event.target.tagName!=='CANVAS'||event.ctrlKey||event.metaKey||event.altKey)return;
  const action={Enter:()=>trigger(true),Space:ring,KeyR:reload,KeyE:openCards,KeyV:bash,...Object.fromEntries([0,1,2,3,4].map(i=>['Digit'+(i+1),()=>swap(i)])),KeyC:()=>{aiming=!aiming;}}[event.code];
  if(!action)return;
  event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)action();
 },{capture:true});
 on(window,'keyup',event=>{if(event.code==='Enter')trigger(false);},{capture:true});
 return {start,update,get active(){return !!snapshot;},/** Canisters and markers are in view from the briefing's first frame. */prepare:()=>warm?.(group),get round(){return round;},get running(){return phase==='running';},
  /** Read-only state for automated checks. */
  get state(){return {phase,time,stage,rescued,mode,siege,score,health:health?.value,weapon:arsenal?.current,magazine:arsenal?.magazine,reserve:arsenal?.reserve,actors,goal:target().position,site,stats,breakables,gear,carried:arsenal?.carried,tower:findTower(),progress,cards,savings};},
  dispose(){disposed=true;breakables?.dispose();events.abort();freeMouse();bell?.dispose();towerBell?.dispose();gear.dispose();merits.dispose();group.removeFromParent();arms.rig.removeFromParent();horde.dispose();arms.dispose();effects.dispose();pickups.dispose();student?.mixer.stopAllAction();for(const f of company)f.mixer.stopAllAction();disposeObject(survivor);disposeObject(beacon);}};
}
