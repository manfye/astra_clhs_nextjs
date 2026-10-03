import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeLibraryStudy} from '../blender/game/library-study-geometry.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=makeLibraryStudy();root.updateMatrixWorld(true);
const resources=new Set();let meshes=0;
root.traverse(o=>{if(!o.isMesh)return;meshes++;resources.add(o.geometry);resources.add(o.material);for(const value of Object.values(o.material))if(value?.isTexture)resources.add(value);assert([...o.geometry.attributes.position.array].every(Number.isFinite));if(o.isInstancedMesh)assert([...o.instanceMatrix.array].every(Number.isFinite));});
assert(meshes<100,'repeated furniture is batched');
assert.equal(root.getObjectByName('left glazed partition').count,3,'near glazing retained; far glazing replaced by shelving');
const bookMatrix=new THREE.Matrix4(),bookScale=new THREE.Vector3(),bookPosition=new THREE.Vector3();
const heights=new Set();let leftBooks=0;
for(let colour=0;colour<5;colour++){
 const books=root.getObjectByName('book '+colour);
 for(let i=0;i<books.count;i++){
  books.getMatrixAt(i,bookMatrix);bookScale.setFromMatrixScale(bookMatrix);bookPosition.setFromMatrixPosition(bookMatrix);
  heights.add(bookScale.y.toFixed(3));
  if(bookPosition.x < -5.6){leftBooks++;assert(bookPosition.z < -3,'shelving stays at far-left end');}
  assert(bookScale.y*.31<.45,'books fit between shelf boards');
 }
}
assert.equal(heights.size,5,'varied book heights preserved in shared batches');assert(leftBooks>150,'left shelves contain book batches');
const floorMap=root.getObjectByName('plank floor').material.map;
assert.equal(floorMap.wrapS,THREE.RepeatWrapping);assert.equal(floorMap.wrapT,THREE.RepeatWrapping);
assert.deepEqual(floorMap.repeat.toArray(),[5,5],'floor texture represents narrow planks rather than room-wide boards');
const backs=root.getObjectByName('reading mesh back');
assert(backs?.isInstancedMesh&&backs.count===48,'48 reading chairs have batched mesh backs');
assert(backs.material.transparent&&backs.material.alphaMap?.generateMipmaps,'woven back openings remain filtered and transparent');
assert(root.getObjectByName('reading back side frame').count===96,'each reading chair has two side rails');
assert(root.getObjectByName('reading back cross frame').count===96,'each reading chair has two cross rails');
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
