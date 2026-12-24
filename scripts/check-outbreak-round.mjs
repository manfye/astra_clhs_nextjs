/** Zombie escape rules, and full rounds played by a bot over the real campus collision data. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createOutbreak} from '../blender/game/campus-outbreak.mjs';
import {createPaths} from '../blender/game/outbreak-paths.mjs';
import {createArsenal,createHealth,damageAt,weapons} from '../blender/game/outbreak-rules.mjs';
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
let seed=7;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
const controls={target:new THREE.Vector3(),update(){}};
const walker={active:false,floor:0,start(x,z,tx,tz,look,feet){
 const floor=feet===undefined?navigation.floorAt(x,z):navigation.standAt(x,z,feet);assert(floor!==null);
 this.floor=floor;this.active=true;camera.position.set(x,floor+1.68,z);
 camera.lookAt(tx,camera.position.y,tz);return true;
},stop(){this.active=false;}};
const game=createOutbreak({scene,camera,walker,controls,navigation,layout,invalidate(){},random});
const route=createPaths(navigation,layout.boundary),dt=1/30,aim=new THREE.Vector3(),wanted=new THREE.Quaternion(),look=new THREE.Object3D();
const key=(type,code)=>{const e=new Event(type,{cancelable:true});Object.defineProperties(e,{code:{value:code},target:{value:{tagName:'CANVAS'}}});window.dispatchEvent(e);};

/** Walks to each signal, turning at a human pace and shooting whatever comes close. */
function play(limit=420,spawn){
 const visited=[];let routed=null,firing=false,mostAlive=0,highest=0,inside=0;
 for(let t=0;t<limit&&game.running;t+=dt){
  const {goal,actors,held,magazine}=game.state,p=camera.position;
  if(routed!==goal||!routed.at?.equals(goal)){route.flood(goal.x,goal.z,400,goal.y);routed=goal;visited.push(game.state.site);routed.at=goal.clone();}
  const alive=actors.filter(a=>a.diedAt===undefined&&a.head);mostAlive=Math.max(mostAlive,alive.length);
  const threat=alive.filter(a=>Math.abs(a.floor-walker.floor)<1.5).map(a=>({a,d:Math.hypot(a.x-p.x,a.z-p.z)})).sort((x,y)=>x.d-y.d)[0];
  highest=Math.max(highest,walker.floor);if(indoors(p.x,p.z,walker.floor))inside+=dt;
  const next=route.next(p.x,p.z,walker.floor)??goal,d=Math.hypot(next.x-p.x,next.z-p.z);
  const danger=threat&&threat.d<11;
  look.position.copy(p);if(danger)aim.set(threat.a.head.x,threat.a.head.y-.12,threat.a.head.z);else aim.set(next.x,p.y,next.z);
  if(aim.distanceTo(p)>.2){const m=new THREE.Matrix4().lookAt(p,aim,new THREE.Vector3(0,1,0));wanted.setFromRotationMatrix(m);camera.quaternion.rotateTowards(wanted,dt*3.4);}
  const should=Boolean(danger&&camera.quaternion.angleTo(wanted)<.05);
  if(should!==firing){key(should?'keydown':'keyup','Enter');firing=should;}
  if(!danger&&magazine<12)press('outbreak-reload');
  if(threat?.d<2)press('outbreak-bash');
  if(alive.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<4).length>2)press('outbreak-chime');
  if(!held&&d>.05){
   const step=Math.min(d,(danger?2:3.6)*dt),m=navigation.move({x:p.x,z:p.z,floor:walker.floor},(next.x-p.x)/d*step,(next.z-p.z)/d*step);
   walker.floor=m.floor;p.set(m.x,m.floor+1.68,m.z);
  }
  game.update(dt);
 }
 if(firing)key('keyup','Enter');
 return {...game.state,mostAlive,highest,inside,visited};
}

const results=[];
for(const destination of destinations){
 camera.position.set(0,120,0);game.start(destination);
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
 results.push({name:destination.name,won:el('outbreak-menu-title').textContent==='Everyone made it',...end});
 assert.equal(end.phase,'finished','A round ends at '+destination.name);
 if(end.rescued===3){
  assert.deepEqual(end.visited.slice(0,3).map(s=>s.kind).sort(),['front','upstairs','wing'],'Every rescue is in another part of the school');
  assert.equal(end.visited[3].kind,'hall');assert(end.highest>4,'One survivor waits upstairs');
 }
 press('outbreak-again');assert(game.running);
 press('outbreak-exit');
 assert(!game.active&&!walker.active);assert.equal(camera.position.y,120);assert.equal(camera.children.length,0);
}
if(process.argv.includes('--table'))for(const r of results)console.log(r.won?'won ':'lost',r.name.padEnd(30),'rescued',r.rescued,'time',Math.round(r.time),'kills',r.stats.kills,'heads',r.stats.heads,'acc',Math.round(r.stats.hits/r.stats.shots*100),'health',Math.round(r.health),'crowd',r.mostAlive,'indoors',Math.round(r.inside/r.time*100)+'%','top',r.highest.toFixed(1),r.visited.map(s=>s.kind[0]).join(''));
const wins=results.filter(r=>r.won).length;
assert(wins>=results.length*.4,'A steady player can win: '+wins+' of '+results.length);
assert(results.every(r=>r.stats.kills>0));assert.equal(records.size,1);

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

// Standing still loses, but never at once.
camera.position.set(0,120,0);game.start(destinations[0]);press('outbreak-play');
for(let i=0;i<30*180&&game.running;i++)game.update(dt);
assert.equal(el('outbreak-menu-title').textContent,'Overrun');assert(game.state.time>12,'Survived '+game.state.time.toFixed(1)+' s without moving');
press('outbreak-again');assert(game.running);assert.equal(game.state.health,100);assert.equal(game.state.score,0);
key('keydown','Escape');assert(!game.running&&game.active,'Escape pauses');
const frozen=game.state.time;game.update(1);assert.equal(game.state.time,frozen);
key('keydown','Escape');assert(game.running,'Escape again resumes');
press('outbreak-exit');assert.equal(scene.fog,null);game.dispose();
console.log('Zombie escape: weapons, health, bell, pause and '+results.length+' bot rounds passed. The bot won '+wins+'.');
