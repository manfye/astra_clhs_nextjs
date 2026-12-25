/** Zombie escape rules, and full rounds played by a bot over the real campus collision data. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createOutbreak} from '../blender/game/campus-outbreak.mjs';
import {createPaths} from '../blender/game/outbreak-paths.mjs';
import {createArsenal,createHealth,chooseKind,damageAt,defence,special,stages,undead,waveRule,weapons} from '../blender/game/outbreak-rules.mjs';
import {createLocker,createProgress,locker,meritsNeeded,perkLevels,perks,threatLevels,underThreat} from '../blender/game/outbreak-upgrades.mjs';
import {indoors} from '../blender/game/outbreak-places.mjs';
import {createWalls} from '../blender/game/outbreak-walls.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {destinations} from '../blender/game/campus-destinations.mjs';

// --- weapons and health
{
 const gun=createArsenal(),count=(seconds,step=.01)=>{let n=0;for(let t=0;t<seconds;t+=step)n+=gun.update(step).filter(e=>e==='shot').length;return n;};
 assert.equal(gun.reload(),false,'A full magazine needs no reload');
 gun.hold(true);const shots=count(1);assert(shots>=9&&shots<=11,'The rifle keeps firing while held');gun.hold(false);
 assert.equal(count(.5),0);gun.hold(true);gun.hold(false);assert.equal(count(.2),1,'A tap between two frames still fires');assert(gun.reload());assert(gun.reloading);count(weapons.rifle.reload+.05);
 assert.equal(gun.magazine,30);assert.equal(gun.reserve,120-shots-1);
 gun.hold(true);count(3.3);assert(gun.reloading,'An empty magazine reloads by itself');gun.hold(false);
 assert(gun.swap('scatter'));assert(!gun.reloading);count(.5);
 gun.hold(true);assert.equal(count(2),1,'The scatter blaster fires once per press');gun.hold(false);
 assert(damageAt('rifle',5,true)>=100&&damageAt('rifle',5,false)<100,'One headshot stops a walker');
 assert(damageAt('scatter',4,false)>damageAt('scatter',20,false));
 const health=createHealth();assert.equal(health.hurt(60),false);health.update(4);assert.equal(health.value,40);
 for(let i=0;i<30;i++)health.update(.1);assert(health.value>40,'Health returns after a quiet spell');assert(health.hurt(200));
}

// Merits fill a bar, a full bar gives one upgrade, and saved merits buy lasting ones.
{
 const p=createProgress(),deal=p.deal(()=>.5);assert.equal(deal.length,3);assert.equal(new Set(deal).size,3);assert.equal(p.take('power'),false,'Nothing to choose before the bar is full');
 assert.equal(p.earn(meritsNeeded(0)-1),0);assert.equal(p.earn(1),1);assert.equal(p.level,1);const shared=p.boosts;assert(p.take('power'));assert.equal(p.pending,0);assert.equal(shared,p.boosts);assert(Math.abs(p.boosts.damage-1.15)<1e-9);
 assert(p.earn(900)>5,'A big reward gives several');for(let i=0;i<9;i++)p.take('power');assert.equal(p.taken.power,perkLevels);assert(!p.deal(Math.random).includes('power'),'A complete upgrade is no longer offered');
 while(p.deal(Math.random).length){p.earn(500);p.take(p.deal(Math.random)[0]);}assert(p.boosts.guard>.5&&p.boosts.slow<.5&&p.boosts.damage<2,'Everything together stays within bounds');
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},box=createLocker(storage);assert.equal(box.buy('bag'),false,'Upgrades cost merits');
 box.add(130);assert(box.buy('bag')&&box.buy('bag'));assert.equal(box.merits,10);const again=createLocker(storage);assert.equal(again.merits,10);assert.equal(again.owned.bag,2);assert.equal(createProgress(again.owned).boosts.reserve,1.24);
 again.add(9999);while(again.buy('key'));assert.equal(again.owned.key,1);assert.equal(again.cost('key'),undefined);
 store.set('clhs.outbreak.locker','{"merits":-5,"owned":{"bag":99,"key":"x"}}');const odd=createLocker(storage);assert.equal(odd.merits,0);assert.equal(odd.owned.bag,locker.bag.costs.length);store.set('clhs.outbreak.locker','oops');assert.equal(createLocker(storage).merits,0);assert(createLocker(undefined));
 const foe=createLocker(storage);assert.equal(foe.open,0);assert(foe.won(0));assert.equal(foe.threat,1);assert.equal(foe.won(0),false,'An old level opens nothing new');for(let i=1;i<9;i++)foe.won(i);assert.equal(foe.open,threatLevels);foe.setThreat(99);assert.equal(createLocker(storage).threat,threatLevels);assert(underThreat({harm:1,crowd:1,score:1},3).score>1.7);
 const gun=createArsenal({magazine:1.5,reserve:1.24,haste:1});assert.equal(gun.magazine,45);assert.equal(gun.reserve,149);assert.equal(gun.reload(),false);
 const dry=createArsenal();assert(dry.swapToLoaded());assert.equal(dry.current,'scatter');assert.equal(Object.values(perks).length,12);
}

// Found weapons join the ones already carried, and a second one refills it.
{
 const gun=createArsenal();assert.equal(gun.swap(2),false,'Nothing in the third slot yet');assert(gun.give('rail'));assert.equal(gun.current,'rail');
 for(let t=0;t<.5;t+=.01)gun.update(.01);gun.hold(true);assert.deepEqual(gun.update(.01),['shot']);gun.hold(false);assert.equal(gun.magazine,4);
 assert.equal(gun.give('rail'),false);assert.equal(gun.magazine,5);assert(gun.swap());assert.equal(gun.current,'rifle','The wheel goes round every weapon');assert(gun.swap(2));assert.deepEqual(gun.carried,['rifle','scatter','rail']);
 for(const {mix} of [...stages,...[1,2,3,4,5,9].map(waveRule)]){assert(Object.keys(mix).every(kind=>undead[kind]));assert(Object.values(mix).reduce((a,b)=>a+b)<.95,'Walkers stay in the mix');assert.equal(chooseKind(mix,()=>.9999),'walker');}
 assert.equal(waveRule(defence.waves).titans,1);assert(waveRule(8).count>waveRule(5).count);assert(special.every(id=>weapons[id]));
}

// --- campus and page doubles
const data=name=>JSON.parse(fs.readFileSync(new URL('../blender/game/'+name,import.meta.url)));
const layout=data('campus/navigation.json');
layout.obstacles.push(data('kancil/placement.json').collision);
const navigation=createCampusNavigation(layout,data('dewan-collision.json'));
class Element extends EventTarget {dataset={};focus(){}}
const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
globalThis.window=new EventTarget();
globalThis.matchMedia=()=>({matches:true});
const records=new Map();
globalThis.localStorage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
globalThis.document=Object.assign(new EventTarget(),{body:{classList:{add(){},remove(){}}},querySelector(){return null;},getElementById:el});
const press=id=>el(id).dispatchEvent(new Event('click'));
let seed=Number(process.env.SEED??7);const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
const controls={target:new THREE.Vector3(),update(){}};
const walker={active:false,floor:0,start(x,z,tx,tz,look,feet){
 const floor=feet===undefined?navigation.floorAt(x,z):navigation.standAt(x,z,feet);assert(floor!==null);
 this.floor=floor;this.active=true;camera.position.set(x,floor+1.68,z);
 camera.lookAt(tx,camera.position.y,tz);return true;
},stop(){this.active=false;}};
const heard=[],audio={cue:(name,volume,place)=>{if(place)heard.push({name,...place});},game(){}};
// OWNED=full plays with every locker upgrade, to judge the balance.
if(process.env.OWNED==='full')records.set('clhs.outbreak.locker',JSON.stringify({merits:0,owned:Object.fromEntries(Object.entries(locker).map(([id,l])=>[id,l.costs.length]))}));
const game=createOutbreak({audio,scene,camera,walker,controls,navigation,layout,invalidate(){},random});
// The bot takes the first upgrade whenever cards open.
let picked=0;{const tick=game.update;game.update=dt=>{tick(dt);for(let i=0;game.state.phase==='choosing'&&i<20;i++){picked++;press('outbreak-card-0');}};}
{
 // Looking ahead in slices must give the same routes as working them out on demand.
 const area={x0:-20,x1:30,z0:-125,z1:-90},ahead=createPaths(navigation,layout.boundary),cold=createPaths(navigation,layout.boundary);
 assert(await ahead.survey(area,{pause:async()=>{}}));assert.equal(ahead.flood(7,-119,60,undefined,area),cold.flood(7,-119,60,undefined,area));
 assert.equal(await createPaths(navigation,layout.boundary).survey(area,{slice:0,pause:async()=>{},stopped:()=>true}),false,'Closing the briefing stops the work');
}
const route=createPaths(navigation,layout.boundary),dt=1/30,aim=new THREE.Vector3(),wanted=new THREE.Quaternion(),look=new THREE.Object3D();
const key=(type,code)=>{const e=new Event(type,{cancelable:true});Object.defineProperties(e,{code:{value:code},target:{value:{tagName:'CANVAS'}}});window.dispatchEvent(e);};

/** Walks to each signal, turning at a human pace and shooting whatever comes close. */
function play(limit=900){
 const visited=[];let routed=null,firing=false,mostAlive=0,highest=0,inside=0,waves=0;
 for(let t=0;t<limit&&game.running;t+=dt){
  const {goal:signal,actors,siege,magazine,gear}=game.state,p=camera.position;
  // Between waves, walk to the nearest weapon on offer. Otherwise stay by the beacon.
  const pick=siege?.rest>0?gear.offers().map(s=>s.g.position).sort((a,b)=>a.distanceTo(p)-b.distanceTo(p))[0]:null,goal=pick??signal,held=siege&&!pick&&signal.distanceTo(p)<4.5;if(siege)waves=Math.max(waves,siege.wave);
  if(routed!==goal||!routed.at?.equals(goal)){route.flood(goal.x,goal.z,400,goal.y);routed=goal;if(goal===signal&&game.state.site!==visited.at(-1))visited.push(game.state.site);routed.at=goal.clone();}
  assert(actors.every(a=>!a.head||Number.isFinite(a.head.x+a.head.y+a.head.z)),'Every zombie, standing or fallen, has a real pose');
  const alive=actors.filter(a=>a.diedAt===undefined&&a.head);mostAlive=Math.max(mostAlive,alive.length);
  const threat=alive.filter(a=>Math.abs(a.floor-walker.floor)<1.5).map(a=>({a,d:Math.hypot(a.x-p.x,a.z-p.z)})).sort((x,y)=>x.d-y.d)[0];
  highest=Math.max(highest,walker.floor);if(indoors(p.x,p.z,walker.floor))inside+=dt;
  const next=route.next(p.x,p.z,walker.floor)??goal,d=Math.hypot(next.x-p.x,next.z-p.z);
  const danger=threat&&threat.d<11;
  look.position.copy(p);if(danger)aim.set(threat.a.head.x,threat.a.head.y-.12,threat.a.head.z);else aim.set(next.x,p.y,next.z);
  if(aim.distanceTo(p)>.2){const m=new THREE.Matrix4().lookAt(p,aim,new THREE.Vector3(0,1,0));wanted.setFromRotationMatrix(m);camera.quaternion.rotateTowards(wanted,dt*3.4);}
  // Weapons that fire once per press need the trigger let go in between.
  const should=Boolean(danger&&camera.quaternion.angleTo(wanted)<.05&&(weapons[game.state.weapon].automatic||!firing));
  if(should!==firing){key(should?'keydown':'keyup','Enter');firing=should;}
  if(!danger&&magazine<12)press('outbreak-reload');
  if(threat?.d<2)press('outbreak-bash');
  if(alive.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<4).length>2)press('outbreak-chime');
  if(!held&&d>.05){
   const step=Math.min(d,(danger?2:3.6)*dt),m=navigation.move({x:p.x,z:p.z,floor:walker.floor},(next.x-p.x)/d*step,(next.z-p.z)/d*step);
   walker.floor=m.floor;p.set(m.x,m.floor+1.68,m.z);
  }
  // Circling the beacon is what keeps a defender clear of the spitters.
  if(held){const turn=t*.75,x=signal.x+Math.cos(turn)*3.1-p.x,z=signal.z+Math.sin(turn)*3.1-p.z,far=Math.hypot(x,z)||1,step=Math.min(far,2.6*dt),m=navigation.move({x:p.x,z:p.z,floor:walker.floor},x/far*step,z/far*step);walker.floor=m.floor;p.set(m.x,m.floor+1.68,m.z);}
  game.update(dt);
 }
 if(firing)key('keyup','Enter');
 return {...game.state,mostAlive,highest,inside,visited,waves};
}

/** Where a spot is around the player, in degrees clockwise from straight ahead, as the warning arc turns. */
const around=(x,z)=>{const f=camera.getWorldDirection(new THREE.Vector3()),dx=x-camera.position.x,dz=z-camera.position.z;return Math.atan2(dz*f.x-dx*f.z,dx*f.x+dz*f.z)*180/Math.PI;};
const apart=(a,b)=>Math.abs(((a-b)%360+540)%360-180);
// Through every round below, the arc must point at a living zombie that is close and out of view.
let warned=0;const arc=el('outbreak-near');
arc.style={setProperty(name,value){
 if(name!=='--near-from')return;warned++;const shown=parseFloat(value),half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)*180/Math.PI;
 assert(apart(shown,0)>half,'The arc leaves zombies in view alone');
 assert(game.state.actors.some(a=>a.diedAt===undefined&&Math.hypot(a.x-camera.position.x,a.z-camera.position.z)<5.5&&Math.abs(a.floor-walker.floor)<=1.6&&apart(around(a.x,a.z),shown)<1.5),'The arc points at a zombie nearby');
}};
const results=[],only=Number(process.env.ROUNDS??0);
for(const destination of only?destinations.slice(0,only):destinations){
 camera.position.set(0,120,0);if(process.env.THREAT!==undefined){while(game.state.savings.open<threatLevels)game.state.savings.won(game.state.savings.open);game.state.savings.setThreat(Number(process.env.THREAT));}else game.state.savings.setThreat(0);
 game.start(destination);
 assert(game.active&&!game.running,'The briefing waits for the player');
 assert(camera.position.y===120&&!walker.active&&!camera.children.some(o=>o.visible),'The briefing keeps the opening view');assert(!el('outbreak-menu').hidden);
 press('outbreak-play');assert(game.running&&walker.active,destination.name);assert(el('outbreak-menu').hidden);
 // The first signal is always on ground that connects to the player.
 const {goal}=game.state;route.flood(goal.x,goal.z,400,goal.y);
 const from=[camera.position.x,camera.position.z].map(n=>Math.round(n*100)/100).join();
 assert([destination.spawn.map(n=>Math.round(n*100)/100).join(),'7,-119'].includes(from),'Rounds open at the chosen place or the front entrance, not '+from);
 if(destination.id==='wide')assert(!indoors(camera.position.x,camera.position.z),'The whole-campus view starts outside');
 assert(Number.isFinite(route.distance(camera.position.x,camera.position.z,walker.floor)),'Reachable signal at '+destination.name);
 // The bell holds the horde still, and only once per rescue.
 for(let i=0;i<60;i++)game.update(dt);
 const chime=el('outbreak-chime');chime.dispatchEvent(new Event('click'));game.update(dt);assert(chime.disabled);
 const before=game.state.actors.map(a=>[a.x,a.z]);for(let i=0;i<30;i++)game.update(dt);
 before.forEach(([x,z],i)=>assert(Math.hypot(game.state.actors[i].x-x,game.state.actors[i].z-z)<1e-6,'The bell stops the horde'));
 const end=play();
 results.push({merits:end.progress.earned,upgrades:end.progress.count,name:destination.name,won:el('outbreak-menu-title').textContent==='Everyone made it',...end});
 if(end.phase!=='finished')console.log('Still running:',destination.name,JSON.stringify({...end.siege,rule:0}),'player',camera.position.toArray().map(n=>+n.toFixed(1)).join(),'goal',end.goal.toArray().map(n=>+n.toFixed(1)).join(),JSON.stringify(end.actors.map(a=>[a.kind,+a.x.toFixed(1),+a.z.toFixed(1),+a.floor.toFixed(1),Math.round(a.health),a.aimed,a.strike&&+a.strike.toFixed(1),+(a.shove?.x??0).toFixed(1)])),'t',Math.round(end.time),end.magazine,end.reserve,end.weapon);
 assert.equal(end.phase,'finished','A round ends at '+destination.name);
 if(end.rescued===3){
  assert.deepEqual(end.visited.slice(0,3).map(s=>s.kind).sort(),['front','upstairs','wing'],'Every rescue is in another part of the school');
  assert.equal(end.visited[3].kind,'hall');assert(end.highest>4,'One survivor waits upstairs');
 }
 assert(end.progress.earned>0);if(end.rescued===3)assert(end.progress.count>2,'A round gives several upgrades');
 const saved=JSON.parse(records.get('clhs.outbreak.locker')).merits;assert.equal(el('result-merits').textContent,'+'+(results.at(-1).won?end.progress.earned+40:Math.max(10,end.progress.earned)));
 press('outbreak-again');assert(game.running);
 press('outbreak-exit');assert.equal(JSON.parse(records.get('clhs.outbreak.locker')).merits,saved,'Merits are saved once');
 assert(!game.active&&!walker.active);assert.equal(camera.position.y,120);assert.equal(camera.children.length,0);
}
if(process.argv.includes('--table'))for(const r of results)console.log(r.won?'won ':'lost',r.name.padEnd(30),'rescued',r.rescued,'time',Math.round(r.time),'kills',r.stats.kills,'heads',r.stats.heads,'acc',Math.round(r.stats.hits/r.stats.shots*100),'health',Math.round(r.health),'crowd',r.mostAlive,'indoors',Math.round(r.inside/r.time*100)+'%','waves',r.waves,'guns',r.carried.length,'top',r.highest.toFixed(1),r.visited.map(s=>s.kind[0]).join(''));
const wins=results.filter(r=>r.won).length;
assert(only||wins>=results.length*.4,'A steady player can win: '+wins+' of '+results.length);
assert(results.every(r=>r.stats.kills>0));assert.deepEqual([...records.keys()].filter(k=>k!=='clhs.outbreak.locker').length,1);

// A pane, a desk and a doorway: only solid surfaces stop a shot.
{
 const room=new THREE.Group(),solid=new THREE.MeshBasicMaterial(),glass=new THREE.MeshBasicMaterial({transparent:true});
 const put=(material,w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);room.add(m);};
 put(solid,.2,3,4,5,1.5,-60);put(glass,.1,3,4,2,1.5,-60);put(solid,1,.8,1,3.5,.4,-56);
 const walls=createWalls(room),from=new THREE.Vector3(0,1.6,-60),east=new THREE.Vector3(1,0,0);
 assert.equal(walls.triangles,24);assert(Math.abs(walls.cast(from,east,30)-4.9)<1e-4,'Glass lets a shot through to the wall');
 assert.equal(walls.cast(from,east,4),Infinity);from.z=-56;assert.equal(walls.cast(from,east,30),Infinity,'A shot clears the desk');
 from.y=.5;assert(Math.abs(walls.cast(from,east,30)-3)<1e-4);from.set(-200,1.6,-60);assert(Math.abs(walls.cast(from,east,300)-204.9)<1e-3,'Shots from the field reach the building');
}

// The bronze bell, armour, chain explosions and the standalone defence.
{
 const pivot=new THREE.Group();pivot.name='Bell swing pivot';pivot.position.set(-30,6.2,-70);pivot.add(new THREE.Mesh(new THREE.SphereGeometry(.5),new THREE.MeshBasicMaterial()));scene.add(pivot);pivot.updateMatrixWorld(true);
 const step=(n=1)=>{for(let i=0;i<n;i++)game.update(dt);},fireOnce=()=>{key('keydown','Enter');step();key('keyup','Enter');step(4);};
 const stand=(x,z,tx,ty,tz)=>{walker.floor=navigation.floorAt(x,z);camera.position.set(x,walker.floor+1.68,z);camera.lookAt(tx,ty,tz);};
 camera.position.set(0,120,0);game.start(destinations[0]);press('outbreak-play');step(20);
 stand(-34,-75,-30,6.2,-70);const quiet=game.state.score;fireOnce();
 assert(game.state.score>quiet,'A shot rings the bell');assert.equal(el('outbreak-banner-title').textContent,'The school bell');game.update(dt);
 assert(game.state.actors.every(a=>a.stunned),'The bell freezes everyone');assert.notEqual(pivot.rotation.z,0,'The bell swings');
 const twice=game.state.score;step(20);stand(-34,-75,-30,6.2,-70);fireOnce();assert.equal(game.state.score,twice,'Ringing it again so soon does not freeze them again');
 // The warning arc on open ground: every side, but not zombies in view, far off, or on another storey.
 {const one=game.state.actors[0];assert(one);game.state.actors.length=1;const x=7,z=-112;
  const warn=(degrees,far,lift=0,lag=0)=>{
   const seen=warned;
   for(let i=0;i<4;i++){stand(x,z,x,walker.floor+1.68,z-5);camera.lookAt(x,camera.position.y,z-5);const turn=degrees*Math.PI/180;
    Object.assign(one,{kind:'walker',x:x+Math.sin(turn)*far,z:z-Math.cos(turn)*far,floor:walker.floor+lift,y:walker.floor+lift-lag,bornAt:-9,diedAt:undefined,strike:undefined,stunned:true,health:999});game.state.actors.length=1;step();}
   return !arc.hidden&&warned>seen;
  };
  for(const side of [90,180,-90,130])assert(warn(side,3),'A zombie at '+side+' degrees is pointed out');
  assert(!warn(0,3),'One in view is not');assert(!warn(180,8),'nor one far off');assert(!warn(180,3,3.6),'nor one upstairs');
  assert(warn(180,3,0,.9),'One still climbing a step is pointed out');}
 press('outbreak-exit');assert.equal(pivot.rotation.z,0);

 const page=document.querySelector;document.querySelector=q=>q.includes('outbreak-mode')?{value:'defence'}:null;
 game.start(destinations[0]);press('outbreak-play');let {siege,gear,goal}=game.state;
 assert(gear.offers().some(o=>Math.abs(around(o.g.position.x,o.g.position.z))<40),'A defence opens facing a weapon to take');
 assert.equal(game.state.mode,'defence');assert(siege&&!siege.wave);assert.equal(gear.offers().length,3,'Three weapons to choose from');assert(gear.canisters.some(c=>c.live));
 const offer=gear.offers()[0],id=offer.id;stand(offer.g.position.x,offer.g.position.z,goal.x,1.6,goal.z);step();
 assert.equal(game.state.weapon,id);assert.equal(gear.offers().length,0,'Taking one closes the others');
 siege.rest=.01;step(60);assert.equal(siege.wave,1);assert(game.state.actors.length>0);
 // Two bursters side by side: shooting one sets off the other, and both hurt the guard between them.
 stand(goal.x,goal.z+4,goal.x,1.6,goal.z-4);siege.left=0;const [a,b,c]=[...game.state.actors,...game.state.actors,...game.state.actors];game.state.actors.length=0;
 const make=(from,kind,x)=>Object.assign({...from},{kind,helmet:kind==='guard',health:undead[kind].health,scale:1,x,z:goal.z-4,y:goal.y,floor:goal.y,bornAt:-9,strike:undefined,shove:undefined,diedAt:undefined,head:undefined});
 const left=make(a,'burster',goal.x-1),guard=make(b,'guard',goal.x),right=make(c,'burster',goal.x+1);game.state.actors.push(left,guard,right);left.health=1;step();
 gear.addCanister({x:left.x,z:left.z,floor:goal.y});camera.lookAt(left.x,goal.y+.5,left.z);while(game.state.weapon!=='rifle')press('outbreak-swap');step(20);camera.lookAt(left.x,goal.y+.5,left.z);
 // They wander while the rifle is raised. Bring the group back together around the canister.
 for(const [who,x] of [[left,-1],[guard,0],[right,1]])Object.assign(who,{x:goal.x+x,z:goal.z-4,strike:undefined});step();camera.lookAt(left.x,goal.y+.5,left.z);
 const kills=game.state.stats.kills;fireOnce();step(30);assert.equal(game.state.stats.kills-kills,3,'One canister sets off the whole group');
 step(3);assert(siege.rest>0,'The wave is cleared');assert.equal(gear.offers().length,3,'The next choice opens');
 // A canister to the right is heard on the right, and one behind is duller.
 const listen=(dx,dz)=>{heard.length=0;stand(goal.x,goal.z+8,goal.x,goal.y+1.68,goal.z);siege.rest=9;const can=gear.addCanister({x:goal.x+dx,z:goal.z+8+dz,floor:goal.y});camera.lookAt(can.x,goal.y+.5,can.z);while(game.state.weapon!=='rifle')press('outbreak-swap');step(20);camera.lookAt(can.x,goal.y+.5,can.z);key('keydown','Enter');step();key('keyup','Enter');camera.lookAt(goal.x,goal.y+1.68,goal.z);heard.length=0;step(6);return heard.find(h=>h.name==='blast');};
 const east=listen(7,0),west=listen(-7,0),front=listen(0,-7),back=listen(0,7);
 assert(east.pan>.5&&west.pan<-.5,'Sounds come from their side');assert(Math.abs(front.pan)<.2&&back.muffle>front.muffle,'and are duller from behind');
 // One wedged outside is sent round again, so the wave can still end.
 siege.rest=.01;step(3);siege.left=0;game.state.actors.length=1;stand(goal.x,goal.z+8,goal.x,1.6,goal.z);
 {const lost=game.state.actors[0];for(let i=0;i<30*9&&game.state.actors.includes(lost);i++){lost.x=20.7;lost.z=-87.3;lost.floor=lost.y=.4;lost.kind='walker';lost.strike=undefined;step();}assert(!game.state.actors.includes(lost),'A stuck raider is replaced');assert.equal(siege.left+game.state.actors.length,1);}
 game.state.actors.length=0;siege.left=0;step(2);assert(siege.rest>0);assert.equal(gear.offers().length,3,'Always three weapons to choose from');
 // Left alone, the beacon falls.
 for(let i=0;i<30*400&&game.running;i++){const g=game.state;stand(goal.x,goal.z+13,goal.x,1.6,goal.z);if(g.siege.wave>2)g.siege.hp=Math.min(g.siege.hp,20);game.update(dt);}
 assert.equal(game.state.phase,'finished');assert(['The beacon fell','Overrun'].includes(el('outbreak-menu-title').textContent));assert.match(el('outbreak-menu-text').textContent,/\d waves? cleared/);assert(el('outbreak-share').hidden);
 press('outbreak-exit');document.querySelector=page;scene.remove(pivot);
}

// Standing still loses, but never at once.
camera.position.set(0,120,0);game.start(destinations[0]);press('outbreak-play');
// The first zombie comes from ahead, and few follow until the visitor has fought one.
{const first=game.state.actors;assert(first.length===1&&Math.abs(around(first[0].x,first[0].z))<32,'The first zombie is in view');
 for(let i=0;i<30*24&&game.running;i++){game.update(dt);assert(game.state.actors.length<=2,'The horde holds back at first');}
 assert(game.running&&game.state.health>30,'A visitor still finding the controls is not overrun: '+Math.round(game.state.health));}
for(let i=0;i<30*180&&game.running;i++)game.update(dt);
assert.equal(el('outbreak-menu-title').textContent,'Overrun');assert(game.state.time>30,'Survived '+game.state.time.toFixed(1)+' s without moving');
press('outbreak-again');assert(game.running);assert.equal(game.state.health,100);assert.equal(game.state.score,0);
key('keydown','Escape');assert(!game.running&&game.active,'Escape pauses');
const frozen=game.state.time;game.update(1);assert.equal(game.state.time,frozen);
key('keydown','Escape');assert(game.running,'Escape again resumes');
press('outbreak-exit');assert.equal(scene.fog,null);game.dispose();
{const full=results.filter(r=>r.rescued===3),mean=k=>Math.round(full.reduce((n,r)=>n+r[k],0)/Math.max(1,full.length));console.log('A full round gives the bot '+mean('merits')+' merits and '+mean('upgrades')+' upgrades.');}
assert(warned>results.length,'The warning arc shows during ordinary rounds');
console.log('Zombie escape: weapons, health, bells, explosions, hall defence, pause and '+results.length+' bot rounds passed. The bot won '+wins+'.');
