import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeLibraryStudy} from '../blender/game/library-study-geometry.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=makeLibraryStudy();root.updateMatrixWorld(true);
const resources=new Set();let meshes=0;
root.traverse(o=>{if(!o.isMesh)return;meshes++;resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map);assert([...o.geometry.attributes.position.array].every(Number.isFinite));if(o.isInstancedMesh)assert([...o.instanceMatrix.array].every(Number.isFinite));});
assert(meshes<100,'repeated furniture is batched');
const lamps=root.getObjectByName('Library / recessed downlights');
assert(lamps?.isInstancedMesh&&lamps.count===28,'28 downlights share one draw batch');
const lampMatrix=new THREE.Matrix4();let lampIndex=0;
for(const x of [-4.5,-.5,2,5])for(let z=-9;z<=9;z+=3){
 lamps.getMatrixAt(lampIndex++,lampMatrix);
 const actual=new THREE.Vector3().setFromMatrixPosition(lampMatrix);
 assert(actual.distanceTo(new THREE.Vector3(x,3.395,z))<1e-6,'downlight placement preserved');
}
assert.equal(lamps.castShadow,false,'downlights retain original shadow behavior');
assert.equal(lamps.receiveShadow,false);
const ray=(x,y,z,dx,dy,dz)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz)).intersectObject(root,true);
assert(Math.abs(ray(-1.4,1.65,10.5,0,-1,0)[0].point.y)<.001,'initial view stands above the floor');
assert(ray(-1.4,1.65,10.5,0,0,-1)[0].distance>18,'initial eye-level view is clear through the reading room');
assert(ray(0,2,10,0,1,0)[0].point.y>3.3,'ceiling stays above the observer');
let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++);disposeObject(root);assert.equal(disposed,resources.size,'all geometry, materials and texture disposed');
console.log('PASS: finite library furniture, bounded draw batches, clear starting view, ceiling clearance and resource cleanup.');
