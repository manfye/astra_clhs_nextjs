import {installGymMirror} from '../blender/game/gym-study-mirror.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeGymStudy} from '../blender/game/gym-study-geometry.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=makeGymStudy();root.updateMatrixWorld(true);const resources=new Set();let parts=0;
assert.deepEqual(root.userData.equipment,['cable station','dip station','seated bench']);
assert(root.children.length<20,'equipment uses bounded material/geometry batches');
for(const mesh of root.children){
 assert(mesh.isInstancedMesh);parts+=mesh.count;resources.add(mesh.geometry);resources.add(mesh.material);
 assert([...mesh.instanceMatrix.array].every(Number.isFinite));assert([...mesh.geometry.attributes.position.array].every(Number.isFinite));
}
assert(parts>100,'station frames, weights and pads are present');
const hit=new THREE.Raycaster(new THREE.Vector3(0,2,4),new THREE.Vector3(0,-1,0)).intersectObject(root,true)[0];
assert(Math.abs(hit.point.y)<1e-5,'clear foreground floor');
const scene=new THREE.Scene();scene.add(root);const wallMirror=installGymMirror(scene,root);
assert.equal(root.getObjectByName('Gym / box / b9c9c8').visible,false,'opaque placeholder disabled');
assert.equal(wallMirror.mirror.getRenderTarget().width,1024,'reflection resolution bounded');
const normal=new THREE.Vector3(0,0,1).applyQuaternion(wallMirror.mirror.quaternion);
assert(normal.x>.999,'mirror faces into the room');
let mirrorDisposed=0;
for(const resource of [wallMirror.mirror.geometry,wallMirror.mirror.material,wallMirror.mirror.getRenderTarget()])resource.addEventListener('dispose',()=>mirrorDisposed++);
wallMirror.dispose();wallMirror.dispose();assert.equal(mirrorDisposed,3,'mirror target, geometry and material disposed exactly once');
assert(!scene.children.includes(wallMirror.mirror));assert.equal(root.getObjectByName('Gym / box / b9c9c8').visible,true);
let disposed=0;for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);disposeObject(root);assert.equal(disposed,resources.size,'shared GPU resources released once');
console.log(`Gym: ${parts} parts in ${root.children.length} batches; finite geometry, camera foreground and disposal passed.`);
