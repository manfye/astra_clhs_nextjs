import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {finishPenangTerrain} from '../blender/game/campus-landscape.mjs';
import * as THREE from 'three';
import {addCampusAtmosphere,useTintedGlazing} from '../blender/game/campus-appearance.mjs';
import {installCampusLighting} from '../blender/game/campus-lighting.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
import {campusLightPreset} from '../blender/game/campus-light-presets.mjs';
import {createCampusSurfaceMap,addCampusSurfaceDetail} from '../blender/game/campus-surface-detail.mjs';
import {installClassroomLights} from '../blender/game/campus-walk-detail.mjs';
globalThis.matchMedia=()=>({matches:false});
const scene=new THREE.Scene(),atmosphere=addCampusAtmosphere(scene);
assert(atmosphere.sky?.isSky,'outdoor sky replaces flat colour background');
// Exercise the shipped Blender export and its basis conversion. The ridge
// rises to the west, and the low eastern sector faces the coastal plain.
const bytes=await readFile(new URL('../blender/game/landscape/penang-hills.glb',import.meta.url));
const terrain=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
finishPenangTerrain(terrain.scene,atmosphere.sky);
const hills=terrain.scene.getObjectByProperty('isMesh',true);
const vertices=hills.geometry.getAttribute('position');
let westPeak=-Infinity,eastPeak=-Infinity;
for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
 assert(Math.hypot(x,z)>499,'terrain stays outside the campus');
 if(x<0)westPeak=Math.max(westPeak,y);
 if(x>Math.abs(z))eastPeak=Math.max(eastPeak,y);
}
assert(westPeak>700 && eastPeak<westPeak/2,'western high ground and eastern coastal sector retain orientation');
assert.equal(hills.material.uniforms.sunDirection,atmosphere.sky.material.uniforms.sunPosition);
scene.add(terrain.scene);
const sun=new THREE.DirectionalLight(),fill=new THREE.HemisphereLight(),camera=new THREE.PerspectiveCamera();camera.position.set(7,7,-140);scene.add(sun,fill);
const renderer={shadowMap:{}},controls={target:new THREE.Vector3(7,8,-105)},walker={active:false};
const lighting=installCampusLighting({scene,camera,renderer,sun,fill,controls,walker,canopyBatches:[]});
for(const golden of [false,'dusk',true]){
 atmosphere.setGoldenHour(golden);lighting.setGoldenHour(golden);
 const preset=campusLightPreset(golden);
 assert.equal(fill.intensity,preset.fillIntensity);assert.equal(fill.color.getHexString(),preset.skyFill.slice(1));assert.equal(fill.groundColor.getHexString(),preset.groundFill.slice(1));
 assert.equal(renderer.toneMappingExposure,preset.exposure);assert.equal(scene.environmentIntensity,preset.environmentIntensity);
 const actual=sun.position.clone().sub(sun.target.position).normalize();
 const shown=atmosphere.sky.material.uniforms.sunPosition.value.clone().normalize();
 // The game's dusk shows its sun lower than it shines, so shadows stay playable; both keep one bearing.
 if(golden==='dusk'){assert(shown.y<.12&&shown.y>0&&shown.y<actual.y,'the dusk sun sits just above the horizon');actual.y=shown.y=0;actual.normalize();shown.normalize();}
 assert(actual.dot(shown)>.99999,'sky sun matches cast-shadow direction');
 assert(!atmosphere.sky.castShadow,'sky cannot occlude campus sunlight');
 assert(!atmosphere.ground.castShadow,'context ground cannot shadow campus');
 const version=sun.shadow.camera.projectionMatrix.clone();lighting.update();assert.deepEqual(sun.shadow.camera.projectionMatrix.elements,version.elements,'idle lighting remains cached');
}
walker.active=true;
camera.position.set(0,2,-104);lighting.update();sun.shadow.needsUpdate=false;
camera.position.x=1.2;lighting.update();assert(!sun.shadow.needsUpdate,'walking within the cached shadow area does not redraw it');
camera.position.x=3;lighting.update();assert(sun.shadow.needsUpdate,'walking into the next shadow area updates it');
sun.shadow.needsUpdate=false;lighting.invalidate();assert(sun.shadow.needsUpdate,'scene changes still invalidate cached shadows');
let cloudsFreed=0;
atmosphere.sky.material.uniforms.cloudMap.value.addEventListener('dispose',()=>cloudsFreed++);
let freed=0;atmosphere.sky.geometry.addEventListener('dispose',()=>freed++);atmosphere.sky.material.addEventListener('dispose',()=>freed++);lighting.dispose();disposeObject(scene);assert.equal(freed,2,'sky GPU resources disposed');
assert.equal(cloudsFreed,1,'visible sky and terrain release their shared texture once');
console.log('PASS: Blender terrain orientation and coverage, atmospheric sky, aligned sun presets, non-occluding background, cached shadows and GPU cleanup.');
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

const glassScene=new THREE.Group(),car=new THREE.Group(),pane=new THREE.PlaneGeometry();
const frontage=new THREE.MeshPhysicalMaterial({name:'Game / Exterior / subtle green clear glass',color:0xc4d6cb,transmission:1});
const windscreen=new THREE.MeshPhysicalMaterial({opacity:.8,transmission:.6});
const originalColor=frontage.color.clone();
glassScene.add(new THREE.Mesh(pane,frontage),new THREE.Mesh(pane,frontage));
car.add(new THREE.Mesh(pane.clone(),windscreen));
const restoreFrontage=useTintedGlazing(glassScene),restoreCar=useTintedGlazing(car,{seeThrough:true});
assert.equal(frontage.transmission,0,'building glass uses the ordinary render pass');
assert.deepEqual(frontage.color.toArray(),[.215,.37,.25],'the frontage retains its green tint');
assert.equal(windscreen.transmission,0,'car glass uses the ordinary render pass');
assert(windscreen.transparent&&Math.abs(windscreen.opacity-.32)<1e-8,'the tinted windscreen still reveals the interior');
restoreFrontage();restoreCar();
assert(frontage.color.equals(originalColor)&&frontage.transmission===1,'export restores the shared authored pane');
assert(!windscreen.transparent&&windscreen.opacity===.8&&windscreen.transmission===.6,'export restores the authored windscreen');
disposeObject(glassScene);disposeObject(car);
console.log('PASS: campus and car glazing use one render pass and restore the original materials for export.');

const classroom=new THREE.Group(),lightClassroom=installClassroomLights(classroom);
const spots=()=>classroom.children.filter(child=>child.isSpotLight&&child.visible);
assert.equal(spots().length,2,'the renderer sees both classroom lights before approaching the entrance');
assert(spots().every(light=>light.intensity===0),'inactive classroom lights contribute no light');
lightClassroom({x:-15,z:-97});
assert(spots().every(light=>light.intensity===30&&light.position.x===-15&&light.target.position.x===-15),'the same lights illuminate the occupied room');
lightClassroom(undefined);
assert.equal(spots().length,2,'leaving the room keeps the shader light count stable');
assert(spots().every(light=>light.intensity===0),'leaving turns off the classroom lighting');
console.log('PASS: classroom lighting changes intensity without changing the render light count.');
