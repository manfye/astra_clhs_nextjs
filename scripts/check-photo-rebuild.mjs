import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {centreBlock,centreBlockObstacles} from '../data/centre-block-study.mjs';
import {galleryEnd,stairAreas,stairFloorsAt} from '../data/front-stair-study.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installCentreBlock} from '../blender/game/campus-centre-block.mjs';
import {installNeighbourhood} from '../blender/game/campus-neighbourhood.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const read=file=>readFile(new URL('../'+file,import.meta.url));
const glb=async file=>{const b=await read(file);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));};

// The packaged façade fits its documented envelope and leaves the entrance open.
const facade=await glb('blender/game/frontage/centre-block.glb');
const positions=facade.meshes.flatMap(m=>m.primitives.map(p=>facade.accessors[p.attributes.POSITION]));
const min=i=>Math.min(...positions.map(p=>p.min[i])),max=i=>Math.max(...positions.map(p=>p.max[i]));
// It also carries the doors and end parapets of the west upper galleries.
assert(min(0)>=galleryEnd.x0-.1&&max(0)<=centreBlock.oldMaxX+.1);
assert(max(1)>=centreBlock.crown.at(-1)[1]&&max(1)<centreBlock.crown.at(-1)[1]+.3);
for(const o of centreBlockObstacles)assert(Math.abs(o.x-centreBlock.x)-o.w/2>=centreBlock.portalHalf-1e-6,'Collision crosses the entrance');

// Visible steps and landings lie under the walking surface, with head and body room above.
const model=await read('blender/game/frontage/centre-block.glb');
const stairs=(await new GLTFLoader().parseAsync(model.buffer.slice(model.byteOffset,model.byteOffset+model.length),'')).scene;
stairs.updateMatrixWorld(true);
const ray=new THREE.Raycaster();let footholds=0;
for(const a of stairAreas.filter(a=>a.x1<=1.1&&a.x0>-5.5))for(const u of [.03,.3,.5,.7,.97])for(const v of [.03,.5,.97]){
 const x=a.x0+(a.x1-a.x0)*u,z=a.z0+(a.z1-a.z0)*v;
 if(x<-5)continue; // The gallery floor outside the doorway belongs to the campus model.
 for(const floor of stairFloorsAt(x,z)){
  ray.set(new THREE.Vector3(x,floor+1,z),new THREE.Vector3(0,-1,0));ray.far=1.5;
  const step=ray.intersectObject(stairs,true)[0];
  assert(step&&Math.abs(step.point.y-floor)<.19,`No step under ${x},${floor},${z}: ${step?.point.y}`);
  ray.set(new THREE.Vector3(x,floor+.3,z),new THREE.Vector3(0,1,0));ray.far=1.75;
  assert(!ray.intersectObject(stairs,true).length,`Low headroom at ${x},${floor},${z}`);
  footholds++;
 }
}
// Installing it removes only the older shell and keeps unrelated masonry.
const root=new THREE.Group(),masonry=new THREE.MeshStandardMaterial({name:'Game / Material_401'});
const old=new THREE.Mesh(new THREE.BoxGeometry(4,4,.5),masonry),wing=new THREE.Mesh(new THREE.BoxGeometry(4,4,.5),masonry);
old.position.set(0,8,-107.9);wing.position.set(-40,8,-107.9);root.add(old,wing);
const replacement=new THREE.Group();replacement.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial()));
installCentreBlock(root,replacement);
assert.equal(old.geometry.attributes.position.count,0);assert(wing.geometry.attributes.position.count>0);
// The block's own soft light: open in front of the wall, dim behind the stairs, released with the block.
{const {installCentreLight,centreLight:{min,size,step}}=await import('../blender/game/campus-gallery-light.mjs');const {disposeObject}=await import('../blender/game/campus-resources.mjs');
 const bytes=await readFile('blender/game/frontage/centre-light.bin'),at=(...p)=>{const [i,j,k]=p.map((v,n)=>Math.floor((v-min[n])/step));return bytes[(k*size[1]+j)*size[0]+i];};
 assert(at(7,6,-108.7)>at(7,6,-103)*3,'the space behind the front wall is far dimmer than the forecourt');
 const block=new THREE.Group(),wall=new THREE.MeshStandardMaterial(),pane=new THREE.MeshStandardMaterial({transparent:true});block.add(new THREE.Mesh(new THREE.BoxGeometry(),wall),new THREE.Mesh(new THREE.BoxGeometry(),pane));
 assert.throws(()=>installCentreLight(block,bytes.subarray(1)),/Incomplete/);installCentreLight(block,bytes);const grid=wall.centreOpenness;assert(grid.isData3DTexture&&!pane.centreOpenness);installCentreLight(block,bytes);assert.equal(wall.centreOpenness,grid);
 let freed=0;grid.addEventListener('dispose',()=>freed++);disposeObject(block);assert.equal(freed,1);}
assert.throws(()=>installCentreBlock(root,new THREE.Group()),/Empty centre block/);

// Neighbouring homes and trees stay outside the school and mapped buildings.
const doc=await glb('blender/game/school/neighbourhood.glb');
const extras=[doc.scenes?.[0]?.extras,...doc.nodes.map(n=>n.extras)].find(e=>e?.homes);
assert(extras.attribution.includes('OpenStreetMap'));assert.match(extras.note,/illustrative/);
const {homes,trees}=extras;assert.equal(homes.length%9,0);assert.equal(trees.length%5,0);assert([...homes,...trees].every(Number.isFinite));
const campus=JSON.parse(await read('src/components/campus-data.json')),setting=JSON.parse(await read('data/air-itam-setting.json'));
const inside=(x,z,points)=>{let r=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;};
const outlines=[campus.boundary,...campus.features.filter(f=>!f.campus).map(f=>f.points),...setting.buildings.map(b=>b.points)];
const clear=(x,z)=>outlines.every(p=>!inside(x,z,p));
for(let i=0;i<homes.length;i+=9){
 const [,x,z,angle,w,,d]=homes.slice(i,i+9),c=Math.cos(angle),s=Math.sin(angle);
 for(const [u,v] of [[0,0],[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])assert(clear(x+u*w*c+v*d*s,z-u*w*s+v*d*c),'Infill home overlaps mapped land');
}
for(let i=0;i<trees.length;i+=5)assert(clear(trees[i],trees[i+1]),'Tree stands inside a mapped outline');

// Every batched resource is released once, including the borrowed crown.
const asset=new THREE.Group(),holder=new THREE.Group();holder.name='Neighbourhood';holder.userData={homes:homes.slice(),trees:trees.slice()};asset.add(holder);
const crown=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());
const neighbourhood=installNeighbourhood(asset,crown);
assert(asset.userData.externalSetting,'The portable school model must be able to skip its neighbours');
const camera=new THREE.PerspectiveCamera(),shown=kind=>asset.children.filter(o=>o.visible&&o.name==='Neighbourhood / '+kind).length;
camera.position.set(7,1.7,-150);neighbourhood.update(camera,'low');const low=shown('double');
assert.equal(shown('leaves'),0,'Low must use the simple crowns');assert(shown('plain')>0&&shown('sprays')===shown('plain'),'every simple crown has its light shell of leaves');
assert(asset.children.find(o=>o.name==='Neighbourhood / sprays').geometry.index.count/3<=448,'the phone shell stays lighter than the distant crown');
neighbourhood.update(camera,'high');assert.equal(shown('plain')+shown('sprays'),0);assert(shown('leaves')>0&&shown('double')>low);
camera.position.y=130;neighbourhood.update(camera,'low');assert(shown('double')>low,'Overviews show every street');
let instances=0,triangles=0;const resources=new Set();
asset.traverse(o=>{if(!o.isInstancedMesh)return;instances+=o.count;triangles+=o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;resources.add(o.geometry).add(o.material);});
assert(instances>homes.length/9+trees.length/5);
let freed=0;for(const r of resources)r.addEventListener('dispose',()=>freed++);disposeObject(asset);assert.equal(freed,resources.size);
console.log(`PASS: centre block envelope and cuts, open entrance, ${footholds} stair footholds with headroom, ${homes.length/9} homes and ${trees.length/5} trees clear of mapped outlines, ${Math.round(triangles).toLocaleString()} batched triangles outside the leafy crowns, GPU cleanup.`);

// Notes pinned to the earlier front wall stay readable on the rebuilt piers. Saved notes are not edited.
const {shownNote}=await import('../blender/game/note-wall-anchor.mjs');
const {centreBlock:rebuilt}=await import('../data/centre-block-study.mjs');
for(const x of [10.19,10.14,10.38,10.21]){
 const saved=Object.freeze({x,y:1.7,z:-107.7,wall:Object.freeze({nx:0,nz:-1})}),shown=shownNote(saved);
 if(!(shown.z<rebuilt.front-.15&&Math.abs(shown.x-x)<.3&&shown.y===saved.y))throw Error('A note is hidden behind the rebuilt pier at '+x);
}
for(const other of [{x:10.19,y:.4,z:-109.02},{x:14,y:1.7,z:-107.7,wall:{nx:0,nz:-1}},{x:10.1,y:1.7,z:-60,wall:{nx:0,nz:-1}}])if(shownNote(other)!==other)throw Error('Other notes must not move');
console.log('Earlier wall notes stay in view on the rebuilt frontage.');

// Unmodelled rooms get depth once, only behind solid glass, and keep any earlier finish.
{const {addWindowDepth}=await import('../blender/game/campus-window-depth.mjs');const group=new THREE.Group(),pane=new THREE.MeshStandardMaterial({name:'Form 6 / sheltered window glass'}),wall=new THREE.MeshStandardMaterial({name:'Gallery limewash'});let earlier=0;pane.onBeforeCompile=()=>earlier++;
 group.add(new THREE.Mesh(new THREE.BoxGeometry(),pane),new THREE.Mesh(new THREE.BoxGeometry(),wall));assert.equal(addWindowDepth(group),1);assert.equal(addWindowDepth(group),0);
 const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <opaque_fragment>'};pane.onBeforeCompile(shader);assert(earlier===1&&shader.vertexShader.includes('vPanePoint')&&shader.fragmentShader.includes('#include <opaque_fragment>'));}
