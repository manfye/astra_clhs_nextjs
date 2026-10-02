import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {destinations} from '../blender/game/campus-destinations.mjs';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
const nav=createCampusNavigation(JSON.parse(fs.readFileSync('blender/game/campus/navigation.json')),JSON.parse(fs.readFileSync('blender/game/dewan-collision.json')));
const destination=destinations.find(d=>d.id==='memorial-view');
assert(destination,'memorial has a discoverable viewing position');
assert(nav.valid(...destination.spawn),'memorial camera start is walkable');
for(const x of [3.25,10.75]){
 const p=moveWithCollision({x,z:-102},0,9,nav.valid);assert(Math.abs(p.z+93)<.02,'both foyer bypasses stay open');
}
assert(!nav.valid(7,-100),'partition remains solid');
const {addMemorialStudy}=await import('../blender/game/campus-memorial.mjs');
const root=new THREE.Group(),texture=new THREE.Texture();const group=addMemorialStudy(root,texture);
const bounds=new THREE.Box3().setFromObject(group);
assert(bounds.min.x>=4.7&&bounds.max.x<=9.3,'relief stays within partition width');
assert(bounds.max.y<4.57,'relief stays beneath foyer ceiling');
assert(bounds.min.z>-100&&bounds.max.z< -99.6,'relief remains behind mirror within collision margin');
const portraitWidth=2*Math.abs(destination.position[2]-bounds.max.z)*Math.tan(THREE.MathUtils.degToRad((destination.portraitFov??52)/2))*(390/844);
assert(portraitWidth>(873-170)*.00255*1.2,'portrait camera shows entire memorial silhouette with margin');
const {disposeObject}=await import('../blender/game/campus-resources.mjs');
let freed=false;texture.addEventListener('dispose',()=>freed=true);disposeObject(root);assert(freed,'reference texture is disposed with the model');
console.log('PASS: memorial destination, side passages, partition envelope, ceiling clearance and texture cleanup.');
