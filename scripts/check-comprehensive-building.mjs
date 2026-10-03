import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {comprehensiveStudy as study,courtyardCanopy,comprehensiveBalconies as balconies,isReplacedSolid} from '../data/comprehensive-building-study.mjs';
import {addComprehensiveBuilding,removeOldComprehensiveCluster} from '../blender/game/campus-comprehensive-building.mjs';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const data=JSON.parse(readFileSync('blender/game/campus/navigation.json'));
const hall=JSON.parse(readFileSync('blender/game/dewan-collision.json'));
assert.equal(data.solids.filter(isReplacedSolid).length,2,'only two obsolete cluster polygons are replaced');
const nav=createCampusNavigation(data,hall);
assert(!nav.valid(-40,-14),'north wing blocks walking');
assert(!nav.valid(-40,15),'south wing blocks walking');
assert(nav.valid(-64,28),'exterior destination has a valid start');
let p={x:-64,z:0};for(let i=0;i<100;i++)p=moveWithCollision(p,{x:1,z:0},nav.valid);
assert(p.x<-56,'walking cannot tunnel into new facade');
const root=new THREE.Group(),g=new THREE.BoxGeometry(2,2,2),m=new THREE.MeshStandardMaterial();
const old=new THREE.Mesh(g,m),kept=new THREE.Mesh(g,m);old.position.set(0,2,0);kept.position.set(0,2,-80);root.add(old,kept);
let disposed=false;g.addEventListener('dispose',()=>disposed=true);
assert.equal(removeOldComprehensiveCluster(root),1);assert(!disposed,'shared geometry outside replacement remains live');
assert.equal(kept.geometry,g);assert.equal(old.geometry.attributes.position.count,0);
const building=addComprehensiveBuilding(root);building.updateMatrixWorld(true);
const bounds=new THREE.Box3().setFromObject(building);assert(bounds.max.y>20&&bounds.max.y<22);
const ray=new THREE.Raycaster(new THREE.Vector3(-35,40,-3),new THREE.Vector3(0,-1,0));
const courtHits=ray.intersectObject(building,true);assert(courtHits.some(h=>h.object.name==='western courtyard roof cover'),'aerial-informed west court cover supports the roof arrays');
ray.ray.origin.y=18;const belowRoof=ray.intersectObject(building,true);assert(belowRoof.length&&belowRoof.every(h=>h.point.y<.61),'court remains clear beneath its roof');
const solar=building.getObjectByName('solar module frames'),matrix=new THREE.Matrix4();
for(let i=0;i<solar.count;i++){solar.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix);const down=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,-.12,0)),new THREE.Vector3(0,-1,0));assert(down.intersectObject(building,true).some(h=>h.point.y>20.4),'each panel has a supporting roof below');}
const wallRay=new THREE.Raycaster(new THREE.Vector3(-50,40,-15),new THREE.Vector3(0,-1,0));assert(wallRay.intersectObject(building,true).length>0);
const geometries=new Set(),materials=new Set();building.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);assert([...o.geometry.attributes.position.array].every(Number.isFinite));}});
let dg=0,dm=0;for(const g of geometries)g.addEventListener('dispose',()=>dg++);for(const m of materials)m.addEventListener('dispose',()=>dm++);
disposeObject(building);assert.equal(dg,geometries.size);assert.equal(dm,materials.size);
console.log('PASS: two legacy polygons, solid new facade, valid exterior start, shared geometry retained, roof-supported arrays, clear court and resource cleanup.');

const {heritagePoint,heritageWalkway,heritagePosts}=await import('../data/comprehensive-building-study.mjs');
for(let t=6;t<=heritageWalkway.end;t+=.2){const p=heritagePoint(t,1.6);assert(nav.valid(p.x,p.z),'entire walkway centreline clear');assert.equal(nav.floorAt(p.x,p.z),.5);}
for(const t of heritagePosts){const p=heritagePoint(t,3);assert(!nav.valid(p.x,p.z),'columns block walking');}
const mid=(heritageWalkway.start+heritageWalkway.end)/2;
for(let d=1.6;d<=4;d+=.1){const p=heritagePoint(mid,d);assert(nav.valid(p.x,p.z),'middle opening connects to exterior');}
const {addHeritageWalkway}=await import('../blender/game/campus-heritage-walkway.mjs');
const walk=addHeritageWalkway(new THREE.Group());walk.updateMatrixWorld(true);
const from=heritagePoint(mid,1.6);const headRay=new THREE.Raycaster(new THREE.Vector3(from.x,2.3,from.z),new THREE.Vector3(0,1,0));const hits=headRay.intersectObject(walk,true);assert(hits.length&&hits[0].distance>.8,'standing head clearance');
disposeObject(walk);
console.log('PASS: full heritage route, matching floor, column collision, centre opening and head clearance.');

const galleryRoot=new THREE.Group(),gallery=addComprehensiveBuilding(galleryRoot);gallery.updateMatrixWorld(true);
const galleryRay=new THREE.Raycaster(new THREE.Vector3(-35,6.5,-5),new THREE.Vector3(0,0,-1));
const galleryHit=galleryRay.intersectObject(gallery,true)[0];
assert(galleryHit&&galleryHit.distance>4.7&&galleryHit.distance<5.2,'gallery is recessed behind courtyard edge');
const parapetRay=new THREE.Raycaster(new THREE.Vector3(-35,5,-5),new THREE.Vector3(0,0,-1));
assert(parapetRay.intersectObject(gallery,true)[0].distance<3.1,'parapet retains courtyard edge');
disposeObject(gallery);
console.log('PASS: courtyard gallery recess and protective parapet geometry.');

const edgeRoot=addComprehensiveBuilding(new THREE.Group());edgeRoot.updateMatrixWorld(true);
const edgeHits=new THREE.Raycaster(new THREE.Vector3(-35,4.62,-5),new THREE.Vector3(0,0,-1)).intersectObject(edgeRoot,true).filter(h=>Math.abs(h.distance-3)<1e-5);
assert.equal(new Set(edgeHits.map(h=>h.object)).size,1,'floor edge has one visible surface, not coincident slab and parapet');
disposeObject(edgeRoot);
console.log('PASS: no duplicate courtyard slab/parapet surface.');

const canopyBuilding=addComprehensiveBuilding(new THREE.Group());canopyBuilding.updateMatrixWorld(true);
const coverRay=new THREE.Raycaster(new THREE.Vector3(-10,40,-3),new THREE.Vector3(0,-1,0));
assert(coverRay.intersectObject(canopyBuilding,true).some(h=>h.object.name==='light-transmitting canopy sheet'&&h.point.y>courtyardCanopy.roofY),'roof cover spans the eastern courtyard');
const underRoof=new THREE.Raycaster(new THREE.Vector3(-10,15,-3),new THREE.Vector3(0,1,0));
assert(underRoof.intersectObject(canopyBuilding,true).some(h=>h.object.name==='light-transmitting canopy sheet'),'canopy visible from below');
const roofAt=x=>new THREE.Raycaster(new THREE.Vector3(x,40,-15),new THREE.Vector3(0,-1,0)).intersectObject(canopyBuilding,true).find(h=>!h.object.isInstancedMesh).point.y;
assert(Math.abs(roofAt(-30)-20.73)<.001,'western wing retains the upper storey');
assert(Math.abs(roofAt(30)-16.73)<.001,'yellow-framed eastern wing has a lower roof');
const stepHits=new THREE.Raycaster(new THREE.Vector3(10,19,-15),new THREE.Vector3(-1,0,0)).intersectObject(canopyBuilding,true);
assert(stepHits.length&&Math.abs(stepHits[0].point.x-study.upperMaxX)<.001,'upper wing has a closed vertical end at the roof step');
const notchHits=new THREE.Raycaster(new THREE.Vector3(10,19,-4),new THREE.Vector3(-1,0,0)).intersectObject(canopyBuilding,true);
assert(notchHits.every(h=>h.point.x<-40),'roof step does not cap across the open courtyard notch');
const southA=study.outline[2],southB=study.outline[3],dx=southB[0]-southA[0],dz=southB[1]-southA[1],span=Math.hypot(dx,dz),nx=dz/span,nz=-dx/span;
const t=(balconies.start+balconies.end)/2,bx=southA[0]+dx*t,bz=southA[1]+dz*t;
for(const floor of balconies.floors){
 const y=study.base+floor*study.floorHeight;
 const opening=new THREE.Raycaster(new THREE.Vector3(bx+nx*5,y+2.5,bz+nz*5),new THREE.Vector3(-nx,0,-nz)).intersectObject(canopyBuilding,true)[0];
 assert(opening&&opening.distance>6.9&&opening.distance<7.3,'balcony glazing is recessed behind a real opening');
 const rail=new THREE.Raycaster(new THREE.Vector3(bx+nx*5,y+.68,bz+nz*5),new THREE.Vector3(-nx,0,-nz)).intersectObject(canopyBuilding,true)[0];
 assert(rail&&rail.object.name==='western yellow balcony parapets'&&rail.distance<5,'yellow parapet remains at balcony edge');
 const floorHit=new THREE.Raycaster(new THREE.Vector3(bx-nx,y+2,bz-nz),new THREE.Vector3(0,-1,0)).intersectObject(canopyBuilding,true)[0];
 assert(floorHit&&Math.abs(floorHit.point.y-(y+.23))<.001,'balcony retains a solid floor slab');
}
disposeObject(canopyBuilding);
console.log('PASS: stepped roof heights, capped upper wing, open courtyard notch and partial canopy visible from below.');
console.log('PASS: three recessed western balconies, edge parapets and retained floor slabs.');
