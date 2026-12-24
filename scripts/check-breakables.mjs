/** Breakable furniture: hides only its own surfaces, opens the way, and comes back exactly. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {breakableProps,createBreakables} from '../blender/game/outbreak-breakables.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {createPaths} from '../blender/game/outbreak-paths.mjs';
import {createWalls} from '../blender/game/outbreak-walls.mjs';
const data=name=>JSON.parse(fs.readFileSync(new URL('../blender/game/'+name,import.meta.url)));
const layout=data('campus/navigation.json'),navigation=createCampusNavigation(layout,data('dewan-collision.json'));
const props=breakableProps(layout,[{x:20,z:-109}]),count=kind=>props.filter(p=>p.kind===kind).length;
assert.equal(count('desk'),396);assert.equal(count('teacher'),10);assert.equal(count('planter'),1);

const [first,second]=layout.obstacles.filter(o=>o.w===1.05&&o.d===1.45),wing=layout.obstacles.find(o=>Math.abs(o.w-1.17)<.02&&Math.abs(o.x+57)<5);
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),campus=new THREE.Group(),wood=new THREE.MeshBasicMaterial();
// One batch holds two desks and the floor below them, as in the campus model.
const batch=new THREE.Mesh(mergeGeometries([box(.8,.7,.8,first.x,.9,first.z),box(.8,.7,.8,wing.x,.9,wing.z),box(8,.1,8,first.x,.45,first.z)]),wood);campus.add(batch);
const copies=new THREE.InstancedMesh(new THREE.BoxGeometry(.8,.7,.8),wood,1);copies.setMatrixAt(0,new THREE.Matrix4().makeTranslation(second.x,.9,second.z));campus.add(copies);
const walls=createWalls(campus),found=await createBreakables({campus,layout,walls,pause:async()=>{}}),paths=createPaths(navigation,layout.boundary);
const prop=o=>found.props.find(p=>p.obstacle===o),before=[...batch.geometry.index.array],placed=[...copies.instanceMatrix.array];
assert.equal(found.props.length,3,'Only objects present in the model can break');
const from=new THREE.Vector3(first.x,.9,first.z-1.2),south=new THREE.Vector3(0,0,1);
const blocked=walls.cast(from,south,2);assert(blocked<1,'The desk stops a shot');assert(!navigation.valid(first.x,first.z));
assert.equal(found.find(from.clone().addScaledVector(south,blocked)),prop(first),'The shot lands on the desk');
assert.equal(found.damage(prop(first),30,south),false);assert(!prop(first).broken,'One bullet is not enough');
assert.equal(found.damage(prop(first),80,south),true);
assert(walls.cast(from,south,2)>1.5,'Shots pass once it is gone');assert(navigation.valid(first.x,first.z),'The gap can be walked through');
assert.equal([...batch.geometry.index.array].filter((v,i)=>v!==before[i]).length>0,true);
assert.deepEqual([...batch.geometry.index.array].slice(36),before.slice(36),'The other desk and the floor stay whole');
assert.equal(found.damage(prop(first),999,south),false,'It breaks once');
found.damage(prop(second),999,south);assert.equal(copies.instanceMatrix.array[0],0,'A repeated model hides one copy');
assert.equal(found.near(wing.x-1,wing.z,.5,.9)?.obstacle,wing);assert.equal(found.near(wing.x-1,wing.z,4,.9),null,'Nothing breaks from the floor above');
const camera=new THREE.PerspectiveCamera(),pieces=found.root.children[0],matrix=new THREE.Matrix4(),spot=new THREE.Vector3();
for(let i=0;i<240;i++)found.update(1/60,camera);
let settled=0;for(let i=0;i<pieces.count;i++){pieces.getMatrixAt(i,matrix);if(!matrix.elements[0]&&!matrix.elements[2])continue;spot.setFromMatrixPosition(matrix);assert(spot.y>.48&&spot.y<1.7&&Math.hypot(spot.x-first.x,spot.z-first.z)<9,'Pieces land nearby');settled++;}
assert(settled>=25,'Pieces stay on the floor');
paths.forget(first.x,first.z);
assert.equal(found.restore().length,2);assert.deepEqual([...batch.geometry.index.array],before);assert.deepEqual([...copies.instanceMatrix.array],placed);
assert(!navigation.valid(first.x,first.z));assert.equal(walls.cast(from,south,2),blocked);assert(!('broken' in first));
found.dispose();
console.log('Breakable furniture: '+count('desk')+' desks, teacher tables and planters break, clear the way and return exactly.');
