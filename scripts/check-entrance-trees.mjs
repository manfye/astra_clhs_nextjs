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
const root=new THREE.Group(),group=addEntranceTrees(root);assert.equal(group.children.length,2,'two shared draw batches');
let triangles=0;for(const mesh of group.children){const positions=mesh.geometry.getAttribute('position');assert([...positions.array].every(Number.isFinite));triangles+=(mesh.geometry.index?.count??positions.count)/3*(mesh.count??1);}
assert(triangles<220000,'bound extra geometry');
const resources=new Set();group.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const key of ['map','bumpMap'])if(m.material[key])resources.add(m.material[key]);}});let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: trunk collisions, drive/gate/field clearance, finite geometry, two batches, triangle budget and shared texture disposal.');
