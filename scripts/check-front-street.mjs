import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addFrontStreet} from '../blender/game/campus-front-street.mjs';
import {frontStreetStudy as street} from '../data/front-street-study.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=new THREE.Group(),group=addFrontStreet(root);root.updateMatrixWorld(true);
assert(street.approximate,'street must not be represented as mapped road geometry');
for(const mesh of group.children){
 const positions=mesh.geometry.getAttribute('position');assert([...positions.array].every(Number.isFinite));
 if(mesh.name==='Street / kerb'||mesh.name==='Street / pavement'){
  const bounds=new THREE.Box3().setFromObject(mesh);
  for(const entrance of street.entrances)assert(bounds.max.x<=entrance.x-entrance.width/2+.001||bounds.min.x>=entrance.x+entrance.width/2-.001,'pavement and kerbs leave both gates open');
 }
}
const surface=group.children.find(m=>m.name==='Street / approximate asphalt extent');
assert(surface.material.map.generateMipmaps);assert.equal(surface.material.map.minFilter,THREE.LinearMipmapLinearFilter,'avoid distant texture shimmer');
const ramps=group.children.filter(m=>m.name==='Street / approximate entrance apron');assert.equal(ramps.length,2);
for(const ramp of ramps){const bounds=new THREE.Box3().setFromObject(ramp);assert(bounds.max.z>=-218);assert(bounds.min.z<street.nearZ);}
const resources=new Set();root.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);if(m.material.map)resources.add(m.material.map);}});let freed=0;for(const r of resources)r.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: approximate provenance, gate openings, finite geometry, connected apron extents, mipmapped asphalt and GPU cleanup.');
