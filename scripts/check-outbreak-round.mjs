import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createOutbreak} from '../blender/game/campus-outbreak.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {destinations} from '../blender/game/campus-destinations.mjs';

const data=name=>JSON.parse(fs.readFileSync(new URL('../blender/game/'+name,import.meta.url)));
const layout=data('campus/navigation.json');
layout.obstacles.push(data('kancil/placement.json').collision);
const navigation=createCampusNavigation(layout,data('dewan-collision.json'));
class Element extends EventTarget {focus(){}}
const elements=new Map();
globalThis.window=new EventTarget();
globalThis.document={body:{classList:{add(){},remove(){}}},getElementById(id){
 if(!elements.has(id))elements.set(id,new Element());
 return elements.get(id);
}};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),model=new THREE.Group();
const controls={target:new THREE.Vector3(),update(){}};
const walker={active:false,start(x,z,tx,tz){
 assert(navigation.valid(x,z));this.active=true;camera.position.set(x,navigation.floorAt(x,z)+1.68,z);
 camera.lookAt(tx,camera.position.y,tz);return true;
},stop(){this.active=false;}};
for(const name of ['LegL','LegR','ArmL','ArmR']){
 const joint=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());joint.name='Spore'+name;model.add(joint);
}
const game=createOutbreak({scene,camera,walker,controls,navigation,boundary:layout.boundary,model,destinations,invalidate(){}});
for(const destination of destinations){
 camera.position.set(0,120,0);game.start(destination);
 assert(game.running&&walker.active,destination.name);
 for(let i=0;i<3;i++){
  const p=scene.getObjectByName('Survivor with amber signal').position;
  const origin=camera.position.clone(),steps=Math.ceil(Math.hypot(p.x-origin.x,p.z-origin.z)/.1);
  for(let j=1;j<=steps;j++)assert(navigation.valid(origin.x+(p.x-origin.x)*j/steps,origin.z+(p.z-origin.z)*j/steps),'Reachable signal at '+destination.name);
  camera.position.set(p.x,p.y+1.68,p.z);game.update(.016);
 }
 assert(!game.running);assert.match(elements.get('outbreak-status').textContent,/Everyone made it/);
 elements.get('outbreak-again').dispatchEvent(new Event('click'));assert(game.running);
 elements.get('outbreak-exit').dispatchEvent(new Event('click'));
 assert(!game.active&&!walker.active);assert.equal(camera.position.y,120);assert.equal(scene.children.length,0);
}
game.start(destinations[0]);
for(let i=0;i<3000&&game.running;i++)game.update(.05);
assert.match(elements.get('outbreak-status').textContent,/Caught by the spores/);
elements.get('outbreak-again').dispatchEvent(new Event('click'));assert(game.running);
elements.get('outbreak-exit').dispatchEvent(new Event('click'));game.dispose();
console.log('Campus rescue targets are walkable from every destination. Victory, capture, replay and explorer restoration passed.');
