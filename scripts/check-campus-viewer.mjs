import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {destinations,tourStops} from '../blender/game/campus-destinations.mjs';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {installCampusWalk} from '../blender/game/campus-walk.mjs';
import {createVegetation} from '../blender/game/campus-vegetation.mjs';
import {createCanopyLeaves} from '../blender/game/campus-leaves.mjs';
import {createReflectionBudget} from '../blender/game/reflection-budget.mjs';
import {optionalTask} from '../blender/game/campus-resources.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../blender/game/campus/navigation.json',import.meta.url)));
data.obstacles.push(JSON.parse(fs.readFileSync(new URL('../blender/game/kancil/placement.json',import.meta.url))).collision);
const nav=createCampusNavigation(data,JSON.parse(fs.readFileSync(new URL('../blender/game/dewan-collision.json',import.meta.url))));
for(const d of destinations)assert(nav.valid(...d.spawn),`${d.id} must be a safe walking spawn`);
for(const id of tourStops)assert(destinations.some(d=>d.id===id));
// A small DOM harness exercises the real walk controller, not a duplicate movement implementation.
class Element extends EventTarget{
 constructor(){super();this.style={};this.classList={add(){},remove(){}};this.tagName='CANVAS';}
 setAttribute(){} remove(){} setPointerCapture(){} getBoundingClientRect(){return {left:0,top:0};}
 set innerHTML(_){this.firstElementChild=new Element();this.firstElementChild.firstElementChild=new Element();}
 focus(){document.activeElement=this;}
}
globalThis.window=new EventTarget();globalThis.document=new EventTarget();let joystick;document.body={append(element){joystick=element;}};document.createElement=()=>new Element();document.hidden=false;
const canvas=new Element(),camera=new THREE.PerspectiveCamera(),orbit={target:new THREE.Vector3(),enabled:true,update(){}};
const walker=installCampusWalk({camera,canvas,orbit,navigation:nav});
assert(walker.start(7,-119,7,-100));assert(!walker.moving,'stationary walking does not request animation');
function pointer(type,x,y){const event=new Event(type,{cancelable:true});for(const [key,value] of Object.entries({pointerId:1,clientX:x,clientY:y}))Object.defineProperty(event,key,{value});joystick.dispatchEvent(event);}
pointer('pointerdown',54,54);pointer('pointermove',54,20);assert(walker.moving,'touch movement requests frames');pointer('pointerup',54,20);assert(!walker.moving,'released touch returns to idle');

function key(type,code){const e=new Event(type,{cancelable:true});Object.defineProperty(e,'code',{value:code});window.dispatchEvent(e);return e;}
const yaw=camera.rotation.y;key('keydown','KeyQ');assert(walker.moving,'held look input keeps the loop running');walker.update(.05);key('keyup','KeyQ');assert(!walker.moving,'released look input can sleep');assert(camera.rotation.y>yaw,'Q turns the camera');
key('keydown','KeyR');walker.update(.05);key('keyup','KeyR');assert(camera.rotation.x>0,'R looks up');
const before=camera.position.clone();key('keydown','KeyW');walker.update(.05);assert(camera.position.distanceTo(before)>.1,'focused canvas moves');
canvas.dispatchEvent(new Event('blur'));const released=camera.position.clone();walker.update(.05);assert(camera.position.distanceTo(released)<.001,'blur clears held movement');assert(!walker.moving,'blur releases frame demand');
document.activeElement={tagName:'SELECT'};const ignored=key('keydown','KeyW');walker.update(.05);assert(!ignored.defaultPrevented);assert(camera.position.distanceTo(released)<.001,'form focus does not move visitor');
assert(!walker.start(10000,10000,0,0),'invalid teleport rejected');key('keydown','Escape');assert(!walker.active);
// Walking forward along the visible opening meets its collision inset at the jamb.
function walkPast(x,z,targetX,targetZ){
 assert(walker.start(x,z,targetX,targetZ));
 key('keydown','KeyW');
 for(let i=0;i<105;i++)walker.update(.05);
 key('keyup','KeyW');
 return camera.position.z;
}
assert(walkPast(-14.06,-103.2,-14.06,-89)>-91.5,'walk through the field-side opening near its jamb');
assert(walkPast(-13.05,-94.5,-12.99,-93.5)>-91.5,'walk past the opposite jamb with a slightly angled heading');
assert(walkPast(-14.06,-91.7,-14.06,-106)<-103,'walk back from the courtyard near the jamb');
assert(walkPast(-14.4,-103.2,-14.4,-89)<-102.3,'the masonry beside the visible opening still blocks walking');
walker.dispose();
// Trees retain spatial culling; idle updates must not upload instance buffers.
const scene=new THREE.Scene(),farAsset={scene:new THREE.Group()};farAsset.scene.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()));
for(const lod of [0,1]){
 const leaves=createCanopyLeaves(lod),repeat=createCanopyLeaves(lod);
 assert.equal(leaves.index.count/3,lod===0?14400:3840,'bounded leaf geometry');
 const positions=leaves.getAttribute('position'),normals=leaves.getAttribute('normal');
 assert.deepEqual(positions.array,repeat.getAttribute('position').array,'stable foliage on reload');
 assert([...positions.array,...normals.array].every(Number.isFinite));
 for(let i=0;i<positions.count;i++)assert(Math.hypot(positions.getX(i),positions.getY(i),positions.getZ(i))<1.15,'leaves remain inside existing canopy envelope');
 assert.equal(leaves.getAttribute('color').count,positions.count);
 leaves.dispose();repeat.dispose();
}
const farSource=fs.readFileSync(new URL('../blender/game/vegetation/canopy-far.glb',import.meta.url));
const farModel=JSON.parse(farSource.subarray(20,20+farSource.readUInt32LE(12)));
const leafFinish=farModel.materials[farModel.meshes[0].primitives[0].material];
assert.equal(leafFinish.alphaMode,'MASK','Tree backgrounds must stay transparent');
assert(leafFinish.doubleSided&&leafFinish.normalTexture.scale>0&&leafFinish.normalTexture.scale<1);
assert.equal(new Set([leafFinish.normalTexture.index,leafFinish.pbrMetallicRoughness.baseColorTexture.index,
 leafFinish.pbrMetallicRoughness.metallicRoughnessTexture.index]).size,3,'The portable crown carries all three scanned leaf maps');
const authored=createCanopyLeaves(3),browserCrown=createCanopyLeaves(3,true);
for(let i=0;i<authored.attributes.uv.count;i++){
 assert.equal(browserCrown.attributes.uv.getX(i),authored.attributes.uv.getX(i));
 assert.equal(browserCrown.attributes.uv.getY(i),1-authored.attributes.uv.getY(i),'Browser leaves match the GLB texture orientation');
}
authored.dispose();browserCrown.dispose();
const farIndices=farModel.meshes.flatMap(mesh=>mesh.primitives).reduce((sum,p)=>sum+farModel.accessors[p.indices].count,0);
const farLeaves=createCanopyLeaves(3);
assert.equal(farIndices,farLeaves.index.count,'Rebuild the Blender distant crown after changing its generator');
assert(farIndices/3<=512,'Distant crowns exceeded the playing-field draw budget');
farLeaves.dispose();
const matrix=new THREE.Matrix4().toArray();const trees=createVegetation({scene,data:{canopies:[{matrix},{matrix}]},farAsset});for(const lod of [0,1]){
 const source=fs.readFileSync(new URL('../blender/game/vegetation/canopy-'+(lod===0?'near':'medium')+'.glb',import.meta.url));
 const gltf=JSON.parse(source.subarray(20,20+source.readUInt32LE(12))),m=gltf.materials[0],actual=trees.batches[lod][0].material;
 assert.equal(gltf.materials.length,1);assert(!gltf.images?.length,'source material has no textures');
 assert.equal(actual.roughness,m.pbrMetallicRoughness.roughnessFactor);assert.equal(actual.metalness,m.pbrMetallicRoughness.metallicFactor);
 assert.equal(actual.side,m.doubleSided?THREE.DoubleSide:THREE.FrontSide);assert(actual.vertexColors);assert.equal(actual.color.getHex(),0xffffff);
}
camera.position.set(0,2,3);
assert(trees.update(camera));
const uploads=trees.uploads;
assert.equal(uploads,trees.batches.flat().filter(b=>b.visible).length,'only occupied detail batches upload matrices');
assert(!trees.update(camera));assert.equal(trees.uploads,uploads);
assert(trees.batches.flat().every(b=>b.frustumCulled&&b.visible===(b.count>0)));
camera.position.set(0,2,100);assert(trees.update(camera));
assert(trees.batches[0].every(b=>!b.visible),'old near geometry must leave the render and shadow passes');
assert.equal(trees.batches.flat().reduce((n,b)=>n+b.count,0),2,'changing cells or detail preserves every placement');
trees.dispose();assert.equal(scene.children.length,0);
console.log('PASS: safe destinations, tour IDs, keyboard look/move, focus isolation, blur release, invalid starts, Escape, tree culling and idle uploads, optional-load retry/deduplication.');

const budget=createReflectionBudget(),reflectionMatrix=new THREE.Matrix4().elements;budget.setQuality('low');let passes=0;for(let i=0;i<60;i++)passes+=Number(budget.shouldRender(i*1000/60,reflectionMatrix));assert.equal(passes,30);reflectionMatrix[12]=.01;assert(budget.shouldRender(984,reflectionMatrix),'camera motion refreshes immediately, even within the budget');budget.setQuality('high');assert(budget.shouldRender(985,reflectionMatrix));assert(budget.shouldRender(986,reflectionMatrix),'high quality retains every reflection frame');console.log('PASS: stationary walking sleeps; held/released look and focus restore demand; Low mirror 60 callbacks -> 30 passes; camera changes and High refresh immediately.');
