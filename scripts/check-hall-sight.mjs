/** Skipping what the hall hides must never leave anything switched off. */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHallSight,hallZone,inHallZone} from '../blender/game/campus-hall-sight.mjs';
import {hiddenFromHall} from '../blender/game/campus-hall-hidden.mjs';
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),mesh=name=>{const m=new THREE.Mesh();m.name=name;scene.add(m);return m;};
const tree=mesh('tree'),wall=mesh('wall'),off=mesh('tree');off.visible=false;
const sight=createHallSight(scene,['tree']);let drawn;const draw=()=>sight.draw(camera,()=>{drawn=[tree,wall,off].map(o=>o.visible);});
camera.position.set(0,2,-130);draw();assert.deepEqual(drawn,[true,true,false],'Everything is drawn outside');
camera.position.set(7,2,-77);assert(!sight.leaving(camera));draw();assert.deepEqual(drawn,[false,true,false]);assert(!sight.leaving(camera));
assert.deepEqual([tree,wall,off].map(o=>o.visible),[true,true,false],'Objects are back as soon as the frame is drawn');
assert.throws(()=>sight.draw(camera,()=>{throw new Error('lost');}));assert(tree.visible,'Also when drawing fails');
camera.position.set(0,2,-130);assert(sight.leaving(camera),'Walking out refreshes the shadows');draw();assert(!sight.leaving(camera),'only once');assert.deepEqual(drawn,[true,true,false]);
camera.position.set(7,40,-77);assert(!inHallZone(camera.position),'Views from above are complete');assert(hallZone.x0<hallZone.x1);
assert(hiddenFromHall.length>300);assert(!hiddenFromHall.some(name=>/__Hall__/.test(name)&&/plaster|curtains|floor/.test(name)),'The hall itself is always drawn');
console.log('Hall view: '+hiddenFromHall.length+' hidden objects are skipped inside the hall and always restored.');
