import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addCampusAtmosphere} from '../blender/game/campus-appearance.mjs';
import {installCampusLighting} from '../blender/game/campus-lighting.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
globalThis.matchMedia=()=>({matches:false});
const scene=new THREE.Scene(),atmosphere=addCampusAtmosphere(scene);
assert(atmosphere.sky?.isSky,'outdoor sky replaces flat colour background');
const sun=new THREE.DirectionalLight(),camera=new THREE.PerspectiveCamera();camera.position.set(7,7,-140);scene.add(sun);
const renderer={shadowMap:{}},controls={target:new THREE.Vector3(7,8,-105)},walker={active:false};
const lighting=installCampusLighting({scene,camera,renderer,sun,controls,walker,canopyBatches:[]});
for(const golden of [false,true]){
 atmosphere.setGoldenHour(golden);lighting.setGoldenHour(golden);
 const actual=sun.position.clone().sub(sun.target.position).normalize();
 assert(actual.dot(atmosphere.sky.material.uniforms.sunPosition.value.clone().normalize())>.99999,'sky sun matches cast-shadow direction');
 assert(!atmosphere.sky.castShadow,'sky cannot occlude campus sunlight');
 assert(!atmosphere.ground.castShadow,'context ground cannot shadow campus');
 const version=sun.shadow.camera.projectionMatrix.clone();lighting.update();assert.deepEqual(sun.shadow.camera.projectionMatrix.elements,version.elements,'idle lighting remains cached');
}
let freed=0;atmosphere.sky.geometry.addEventListener('dispose',()=>freed++);atmosphere.sky.material.addEventListener('dispose',()=>freed++);lighting.dispose();disposeObject(scene);assert.equal(freed,2,'sky GPU resources disposed');
console.log('PASS: atmospheric sky, aligned sun presets, non-occluding background, cached shadows and GPU cleanup.');
