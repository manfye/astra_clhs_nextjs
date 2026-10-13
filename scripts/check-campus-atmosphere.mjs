import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addCampusAtmosphere} from '../blender/game/campus-appearance.mjs';
import {installCampusLighting} from '../blender/game/campus-lighting.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
import {campusLightPreset} from '../blender/game/campus-light-presets.mjs';
import {createCampusSurfaceMap,addCampusSurfaceDetail} from '../blender/game/campus-surface-detail.mjs';
globalThis.matchMedia=()=>({matches:false});
const scene=new THREE.Scene(),atmosphere=addCampusAtmosphere(scene);
assert(atmosphere.sky?.isSky,'outdoor sky replaces flat colour background');
const sun=new THREE.DirectionalLight(),fill=new THREE.HemisphereLight(),camera=new THREE.PerspectiveCamera();camera.position.set(7,7,-140);scene.add(sun,fill);
const renderer={shadowMap:{}},controls={target:new THREE.Vector3(7,8,-105)},walker={active:false};
const lighting=installCampusLighting({scene,camera,renderer,sun,fill,controls,walker,canopyBatches:[]});
for(const golden of [false,true]){
 atmosphere.setGoldenHour(golden);lighting.setGoldenHour(golden);
 const preset=campusLightPreset(golden);
 assert.equal(fill.intensity,preset.fillIntensity);assert.equal(fill.color.getHexString(),preset.skyFill.slice(1));assert.equal(fill.groundColor.getHexString(),preset.groundFill.slice(1));
 assert.equal(renderer.toneMappingExposure,preset.exposure);assert.equal(scene.environmentIntensity,preset.environmentIntensity);
 const actual=sun.position.clone().sub(sun.target.position).normalize();
 assert(actual.dot(atmosphere.sky.material.uniforms.sunPosition.value.clone().normalize())>.99999,'sky sun matches cast-shadow direction');
 assert(!atmosphere.sky.castShadow,'sky cannot occlude campus sunlight');
 assert(!atmosphere.ground.castShadow,'context ground cannot shadow campus');
 const version=sun.shadow.camera.projectionMatrix.clone();lighting.update();assert.deepEqual(sun.shadow.camera.projectionMatrix.elements,version.elements,'idle lighting remains cached');
}
let freed=0;atmosphere.sky.geometry.addEventListener('dispose',()=>freed++);atmosphere.sky.material.addEventListener('dispose',()=>freed++);lighting.dispose();disposeObject(scene);assert.equal(freed,2,'sky GPU resources disposed');
console.log('PASS: atmospheric sky, aligned sun presets, non-occluding background, cached shadows and GPU cleanup.');
const finish=createCampusSurfaceMap(),repeat=createCampusSurfaceMap();assert.deepEqual(finish.image.data,repeat.image.data,'surface patterns remain deterministic');repeat.dispose();
const root=new THREE.Group();
for(const kind of ['plaster','turf']){
 const material=new THREE.MeshStandardMaterial(),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),material,2);root.add(mesh);
 addCampusSurfaceDetail(material,finish,kind);const key=material.customProgramCacheKey();addCampusSurfaceDetail(material,finish,kind);assert.equal(material.customProgramCacheKey(),key,'idempotent finish installation');
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader,{});
 assert.equal(shader.uniforms.campusSurfaceMap.value,finish);assert(shader.vertexShader.includes('instanceMatrix * campusPosition'),'instanced finishes use their world position');
 assert(shader.fragmentShader.includes('roughnessFactor = clamp'),'roughness remains bounded');assert(shader.fragmentShader.includes('#include <map_fragment>'),'authored texture retained');
}
let disposedFinish=0;finish.addEventListener('dispose',()=>disposedFinish++);disposeObject(root);assert.equal(disposedFinish,1,'shared shader texture released once');
console.log('PASS: unified sunlight/fill/exposure presets, deterministic instanced surface detail and shared texture cleanup.');
