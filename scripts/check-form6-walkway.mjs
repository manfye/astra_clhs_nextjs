import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {form6Walkway,walkwayPoint,walkwayPosts,walkwayFloorAt} from '../data/form6-walkway-study.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {refineForm6Walkway} from '../blender/game/campus-form6-walkway.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const nav=createCampusNavigation(JSON.parse(fs.readFileSync('blender/game/campus/navigation.json')),JSON.parse(fs.readFileSync('blender/game/dewan-collision.json')));
for(let z=-21;z<=21;z+=.1){const p=walkwayPoint(7.65,z);assert(nav.valid(p.x,p.z),'full corridor centre remains traversable');assert.equal(nav.floorAt(p.x,p.z),form6Walkway.floor);}
for(const post of walkwayPosts){const p=walkwayPoint(post.x,post.z);assert(!nav.valid(p.x,p.z),'every new post blocks walking');}
const outside=walkwayPoint(12,0);assert.equal(walkwayFloorAt(outside.x,outside.z),null);
const root=new THREE.Group(),group=refineForm6Walkway(root);assert.equal(group.children.length,6);
const panels=group.getObjectByName('Walkway / concrete paving panels'),ribs=group.getObjectByName('Walkway / canopy cross ribs');
assert.equal(panels.count,84);assert.equal(ribs.count,13);
assert(panels.material.map.generateMipmaps);assert.equal(panels.material.map.minFilter,THREE.LinearMipmapLinearFilter);
const transform=new THREE.Matrix4();ribs.getMatrixAt(0,transform);assert(transform.elements[13]-.0325>3.4,'canopy ribs leave ample head clearance');
assert.equal(panels.instanceColor.count,84);
const resources=new Set();root.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const value of Object.values(m.material))if(value?.isTexture)resources.add(value);}});let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: full Form 6 corridor route, post collisions, matched floor, no floor spill, canopy clearance, mipmapped paving, instancing and GPU cleanup.');
