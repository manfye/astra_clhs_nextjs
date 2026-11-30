import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createOutbreak} from '../blender/game/campus-outbreak.mjs';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
import {destinations} from '../blender/game/campus-destinations.mjs';

const data=name=>JSON.parse(fs.readFileSync(new URL('../blender/game/'+name,import.meta.url)));
const layout=data('campus/navigation.json');
layout.obstacles.push(data('kancil/placement.json').collision);
const navigation=createCampusNavigation(layout,data('dewan-collision.json'));
class Element extends EventTarget {dataset={};focus(){}}
const elements=new Map();
globalThis.window=new EventTarget();
globalThis.matchMedia=()=>({matches:true});
const records=new Map();
globalThis.localStorage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
globalThis.document={body:{classList:{add(){},remove(){}}},querySelector(){return null;},getElementById(id){
 if(!elements.has(id))elements.set(id,new Element());
 return elements.get(id);
}};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),model=new THREE.Group();
const controls={target:new THREE.Vector3(),update(){}};
const walker={active:false,start(x,z,tx,tz){
 assert(navigation.valid(x,z));this.active=true;camera.position.set(x,navigation.floorAt(x,z)+1.68,z);
 camera.lookAt(tx,camera.position.y,tz);return true;
},stop(){this.active=false;}};
model.add(new THREE.Mesh(new THREE.SphereGeometry(),new THREE.MeshBasicMaterial()));
const game=createOutbreak({scene,camera,walker,controls,navigation,boundary:layout.boundary,model,destinations,invalidate(){}});
for(const destination of destinations){
 camera.position.set(0,120,0);game.start(destination);
 assert(game.running&&walker.active,destination.name);
 const chime=elements.get('outbreak-chime');
 assert(!chime.disabled&&!chime.hidden);
 assert.equal(elements.get('outbreak-points').textContent,'0 pts');
 chime.dispatchEvent(new Event('click'));assert(chime.disabled);
 const crowd=scene.getObjectByProperty('isInstancedMesh',true);
 const poses=crowd.instanceMatrix.array.slice();
 for(let i=0;i<40;i++)game.update(.05);
 assert.deepEqual(crowd.instanceMatrix.array,poses,'Chime freezes movement and gait');
 chime.dispatchEvent(new Event('click'));
 for(let i=0;i<25;i++)game.update(.05);
 assert.equal(elements.get('chime-state').textContent,'Rescue to recharge');
 for(let i=0;i<4;i++){
  const target=scene.getObjectByName(i===3?'Evacuation signal':'Survivor with amber signal');
  assert(target.visible);
  const p=target.position;
  const origin=camera.position.clone(),steps=Math.ceil(Math.hypot(p.x-origin.x,p.z-origin.z)/.1);
  for(let j=1;j<=steps;j++)assert(navigation.valid(origin.x+(p.x-origin.x)*j/steps,origin.z+(p.z-origin.z)*j/steps),'Reachable signal at '+destination.name);
  camera.position.set(p.x,p.y+1.68,p.z);game.update(.016);
  if(i<3)assert.equal(elements.get('outbreak-points').textContent,(i+1)*100+' pts');
  if(i===0)assert(!chime.disabled,destination.name+' · '+elements.get('outbreak-status').textContent+' · '+elements.get('chime-state').textContent);
  if(i===3){
   assert(game.running,'Entering the beacon starts evacuation');
   chime.dispatchEvent(new Event('click'));
   camera.position.copy(origin);
   for(let j=0;j<10;j++)game.update(.05);
   camera.position.set(p.x,p.y+1.68,p.z);
   for(let j=0;j<39;j++)game.update(.05);
   assert(game.running,'Time outside the beacon does not count');
   game.update(.05);
  }
 }
 assert(!game.running);assert.match(elements.get('outbreak-status').textContent,/Everyone made it/);
 assert(Number.parseInt(elements.get('outbreak-points').textContent)>=550);
 assert.equal(records.size,1);assert(chime.hidden);
 elements.get('outbreak-again').dispatchEvent(new Event('click'));assert(game.running);
 elements.get('outbreak-exit').dispatchEvent(new Event('click'));
 assert(!game.active&&!walker.active);assert.equal(camera.position.y,120);assert.equal(scene.children.length,0);
}
game.start(destinations[0]);
const fire=elements.get('outbreak-fire');
fire.dispatchEvent(new Event('click'));
assert.equal(elements.get('jelly-count').textContent,'1 jelly popped');
assert.equal(elements.get('outbreak-points').textContent,'25 pts');
fire.dispatchEvent(new Event('click'));
assert.equal(elements.get('outbreak-points').textContent,'25 pts','One pop per pulse');
game.update(.45);camera.lookAt(camera.position.clone().add(new THREE.Vector3(0,5,0)));
fire.dispatchEvent(new Event('click'));
assert.equal(elements.get('jelly-reticle').dataset.pulse,'cast');
assert.equal(elements.get('outbreak-points').textContent,'25 pts','A miss awards no points');
elements.get('outbreak-exit').dispatchEvent(new Event('click'));
game.start(destinations[0]);
// Complete an ordinary-speed walk with the horde moving throughout the round.
for(let frame=0;frame<1800&&game.running;frame++){
 const beacon=scene.getObjectByName('Evacuation signal');
 const goal=beacon.visible?beacon:scene.getObjectByName('Survivor with amber signal');
 const dx=goal.position.x-camera.position.x,dz=goal.position.z-camera.position.z;
 const distance=Math.hypot(dx,dz);
 if(distance>.2){
  const step=3.2*.05/distance;
  const next=moveWithCollision(camera.position,dx*step,dz*step,navigation.valid);
  camera.position.set(next.x,navigation.floorAt(next.x,next.z)+1.68,next.z);
  camera.lookAt(goal.position.x,camera.position.y,goal.position.z);
 }
 const chime=elements.get('outbreak-chime');
 if(!chime.disabled&&elements.get('outbreak-hud').dataset.alert==='close')chime.dispatchEvent(new Event('click'));
 game.update(.05);
}
assert.match(elements.get('outbreak-status').textContent,/Everyone made it/,'Playable at normal walking speed');
elements.get('outbreak-again').dispatchEvent(new Event('click'));
for(let i=0;i<3000&&game.running;i++)game.update(.05);
assert.match(elements.get('outbreak-status').textContent,/Caught by the jellies/);
elements.get('outbreak-again').dispatchEvent(new Event('click'));assert(game.running);
elements.get('outbreak-exit').dispatchEvent(new Event('click'));game.dispose();
console.log('Campus rescue targets are walkable from every destination. Victory, capture, replay and explorer restoration passed.');
