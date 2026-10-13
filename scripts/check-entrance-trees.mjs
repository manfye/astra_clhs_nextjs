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
const root=new THREE.Group(),group=addEntranceTrees(root);assert.equal(group.children.length,3,'wood and two shared foliage levels');
const camera=new THREE.PerspectiveCamera();camera.position.set(7,7,-140);assert(group.update(camera),'frontage view selects nearby crowns');
assert(!group.update(camera),'idle crowns do not upload matrices');
const crowns=group.children.filter(o=>o.isInstancedMesh);assert.equal(crowns.reduce((sum,m)=>sum+m.count,0),entranceTrees.length*24,'each cluster appears in exactly one detail level');
assert(crowns[0].count>0&&crowns[1].count>0,'frontage view mixes near and distant trees');
assert(group.update(camera,'low'));assert.equal(crowns[0].count,0,'Low uses reduced leaves');assert(!group.update(camera,'low'),'idle Low stays cached');
let triangles=0;for(const mesh of group.children){const positions=mesh.geometry.getAttribute('position');assert([...positions.array].every(Number.isFinite));triangles+=(mesh.geometry.index?.count??positions.count)/3*(mesh.count??1);}
assert(triangles<450000,'bound Low/overview geometry across all eight trees');
const resources=new Set();group.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const key of ['map','bumpMap'])if(m.material[key])resources.add(m.material[key]);}});let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: eight trunk collisions, drive/gate/field clearance, finite geometry, distance detail, idle caching, triangle budget and shared texture disposal.');
