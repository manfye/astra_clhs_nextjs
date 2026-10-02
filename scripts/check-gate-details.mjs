import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addGateDetails,hideSolidGateLeaves} from '../blender/game/campus-gate-details.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=new THREE.Group();
const legacy=new THREE.Mesh(new THREE.BoxGeometry(.12,2.5,4),new THREE.MeshStandardMaterial());legacy.material.name='Game / Material_355';legacy.position.set(-53.12,1.75,-212.4);root.add(legacy);
const elsewhere=legacy.clone();elsewhere.position.x=40;root.add(elsewhere);
assert.equal(hideSolidGateLeaves(root),1);assert(!legacy.visible);assert(elsewhere.visible,'same material outside gate is retained');
const group=addGateDetails(root,()=>new THREE.Texture());
assert.equal(group.children.find(m=>m.isInstancedMesh).count,42);
root.updateMatrixWorld(true);
// Fixtures remain at the existing side leaves and piers, clear of the central route.
for(const mesh of group.children){mesh.geometry.computeBoundingBox();for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){const matrix=new THREE.Matrix4();if(mesh.isInstancedMesh)mesh.getMatrixAt(i,matrix);matrix.premultiply(mesh.matrixWorld);const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);assert(box.max.x<-52.7||box.min.x>-43.3,'central vehicle/pedestrian route remains clear');}}
const resources=new Set();root.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);if(m.material.map)resources.add(m.material.map);}});let freed=0;for(const r of resources)r.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);
console.log('PASS: gate-only leaf replacement, shared material isolation, retained clear route, bar count and texture/geometry cleanup.');
