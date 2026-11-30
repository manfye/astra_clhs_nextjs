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
const root=new THREE.Group(),group=refineForm6Walkway(root);
const panels=group.getObjectByName('Walkway / concrete paving panels'),ribs=group.getObjectByName('Walkway / canopy cross ribs');
assert.equal(panels.geometry.index.count/6,98,'alternate rows close with half-length pieces');
assert.equal(ribs.count,13);
const lamps=group.getObjectByName('Walkway / paired opal diffusers');
assert.equal(lamps.count,14);
const battenMatrix=new THREE.Matrix4();
lamps.getMatrixAt(0,battenMatrix);
lamps.geometry.computeBoundingBox();
const diffuserSize=lamps.geometry.boundingBox.clone().applyMatrix4(battenMatrix).getSize(new THREE.Vector3());
assert(diffuserSize.x>1&&diffuserSize.z<.05,'each diffuser runs across the walkway in its local frame');
const extent=new THREE.Box3().setFromObject(lamps);
assert(extent.min.y>3.4,'fixtures preserve headroom');
const transform=new THREE.Matrix4();ribs.getMatrixAt(0,transform);assert(transform.elements[13]-.0325>3.4,'canopy ribs leave ample head clearance');
assert.equal(panels.geometry.attributes.uv.count,panels.geometry.attributes.position.count);
const resources=new Set();root.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const value of Object.values(m.material))if(value?.isTexture)resources.add(value);}});let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: full Form 6 corridor route, post collisions, matched floor, no floor spill, canopy clearance, staggered paving, paired diffusers, instancing and GPU cleanup.');
