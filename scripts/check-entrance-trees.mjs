import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {addEntranceTrees} from '../blender/game/campus-entrance-trees.mjs';
import {entranceTrees} from '../data/entrance-tree-study.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const nav=createCampusNavigation(JSON.parse(fs.readFileSync('blender/game/campus/navigation.json')),JSON.parse(fs.readFileSync('blender/game/dewan-collision.json')));
for(const tree of entranceTrees){assert(!nav.valid(tree.x,tree.z),'trunk blocks walking');assert(nav.valid(tree.x+1.5,tree.z),'each trunk can be passed on its east side');}
for(let z=-209;z<=-180;z+=.25)assert(nav.valid(-62,z),'west drive remains open');
for(let z=-210;z<=-205;z+=.25)assert(nav.valid(-48,z),'main gate approach remains open');
assert(nav.valid(-30,-201),'playing surface remains clear');
const root=new THREE.Group(),group=addEntranceTrees(root);
const wood=group.children.filter(mesh=>!mesh.isInstancedMesh);
const crowns=group.children.filter(mesh=>mesh.isInstancedMesh);
assert.equal(wood.length,entranceTrees.length,'each tree has independently culled branches');
assert.equal(crowns.length,2*entranceTrees.length,'each tree has two independently culled foliage levels');
assert.equal(new Set(crowns.map(mesh=>mesh.geometry)).size,2,'trees share the same two leaf geometries');
for(const mesh of wood)assert(mesh.geometry.index&&mesh.geometry.attributes.position.count<mesh.geometry.index.count);
const camera=new THREE.PerspectiveCamera();camera.position.set(7,7,-140);assert(group.update(camera),'frontage view selects nearby crowns');
assert(!group.update(camera),'idle crowns stay cached');
const active=()=>crowns.filter(mesh=>mesh.visible);
assert.equal(active().length,entranceTrees.length);
assert.equal(active().reduce((sum,mesh)=>sum+mesh.count,0),entranceTrees.length*24);
assert.equal(new Set(active().map(mesh=>mesh.geometry)).size,2,'frontage view mixes near and distant trees');
const buffers=crowns.map(mesh=>[mesh.instanceMatrix.version,mesh.instanceColor.version]);
assert(group.update(camera,'low'));assert(active().every(mesh=>mesh.name.includes('distant')));
assert.deepEqual(crowns.map(mesh=>[mesh.instanceMatrix.version,mesh.instanceColor.version]),buffers,'switching detail preserves static instance buffers');
assert(!group.update(camera,'low'),'idle Low stays cached');
const bounds=new THREE.Box3();
for(const mesh of active()){
 mesh.computeBoundingBox();bounds.union(mesh.boundingBox);
 assert(mesh.boundingSphere.radius<22,'a crown batch spans only one tree');
}
assert(bounds.max.x-bounds.min.x>90,'the full entrance row still spans the frontage');
let triangles=0;for(const mesh of [...wood,...active()]){const positions=mesh.geometry.getAttribute('position');assert([...positions.array].every(Number.isFinite));triangles+=(mesh.geometry.index?.count??positions.count)/3*(mesh.count??1);}
assert(triangles<450000,'bound Low/overview geometry across all eight trees');
const resources=new Set(crowns);group.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const key of ['map','bumpMap'])if(m.material[key])resources.add(m.material[key]);}});let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: eight trunk collisions, drive/gate/field clearance, finite geometry, distance detail, idle caching, triangle budget and shared texture disposal.');
