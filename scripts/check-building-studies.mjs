import assert from 'node:assert/strict';
import * as THREE from 'three';
import {academicRoofStudies,form6RoofStudy} from '../data/campus-building-studies.mjs';
import {addAcademicWingRoofs,refineForm6Roof,updateAcademicRoofDetail} from '../blender/game/campus-building-roofs.mjs';
import {form6FrontageBays,addForm6WindowDivisions,addAcademicGalleryRails,addAcademicWindowDivisions,installAcademicGalleries} from '../blender/game/campus-building-windows.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
const root=new THREE.Group(),legacyRoofGeometry=new THREE.BoxGeometry(8,1,8),legacyRoofMaterial=new THREE.MeshStandardMaterial({name:'Game / Material_584'});
const legacyAcademic=new THREE.Mesh(legacyRoofGeometry,legacyRoofMaterial),remoteRoof=new THREE.Mesh(legacyRoofGeometry,legacyRoofMaterial);
legacyAcademic.position.set(academicRoofStudies[1].x,19,-55);remoteRoof.position.set(0,19,80);root.add(legacyAcademic,remoteRoof);
let legacyFreed=false;legacyRoofGeometry.addEventListener('dispose',()=>legacyFreed=true);
const roofs=addAcademicWingRoofs(root);roofs.updateMatrixWorld(true);
assert.equal(legacyAcademic.geometry.attributes.position.count,0,'smooth source gable cannot conceal new tiles');assert.equal(remoteRoof.geometry,legacyRoofGeometry);assert(!legacyFreed,'shared remote roof remains live');
let roofTriangles=0;for(const mesh of roofs.children){const positions=mesh.geometry.attributes.position;assert([...positions.array].every(Number.isFinite));roofTriangles+=(mesh.geometry.index?.count??positions.count)/3*(mesh.count??1);}
assert(roofTriangles<220000,'ceramic courses have a bounded campus geometry cost');
const slopes=roofs.children.filter(m=>m.name.endsWith('tiled slope'));
const camera=new THREE.PerspectiveCamera(52,1,.1,15000);
camera.position.set(0,400,0);
assert(updateAcademicRoofDetail(roofs,camera,680));
for(const mesh of slopes)assert.equal(mesh.geometry.drawRange.count,mesh.geometry.index.count/2,'Far roofs retain every top face');
camera.position.set(academicRoofStudies[0].x,academicRoofStudies[0].ridgeY+1,academicRoofStudies[0].minZ);
assert(updateAcademicRoofDetail(roofs,camera,680));
assert.equal(slopes[0].geometry.drawRange.count,Infinity,'Restore close tile edges');
updateAcademicRoofDetail(roofs,null);
assert(slopes.every(mesh=>mesh.geometry.drawRange.count===Infinity),'The portable export retains the full roof');
for(const r of academicRoofStudies){
 const ray=new THREE.Raycaster(new THREE.Vector3(r.x+3,30,(r.minZ+r.maxZ)/2),new THREE.Vector3(0,-1,0));
 const hit=ray.intersectObject(roofs,true)[0],expected=r.ridgeY-(r.ridgeY-r.eaveY)*3/r.halfWidth;
 assert(hit&&hit.point.y>=expected&&hit.point.y-expected<.08,'pitched surface fits documented envelope');
}
const source=new THREE.BoxGeometry(4,2,4),material=new THREE.MeshStandardMaterial({name:'Game / Material_584'});
const old=new THREE.Mesh(source,material),outside=new THREE.Mesh(source,material),wall=new THREE.Mesh(source,new THREE.MeshStandardMaterial({name:'Game / Material_582'}));
old.position.set(-52,10,80);outside.position.set(0,10,80);wall.position.copy(old.position);root.add(old,outside,wall);
let freedShared=false;source.addEventListener('dispose',()=>freedShared=true);
const flat=refineForm6Roof(root);flat.updateMatrixWorld(true);
assert.equal(old.geometry.attributes.position.count,0,'bounded old pitch removed');assert.equal(outside.geometry,source);assert.equal(wall.geometry,source);assert(!freedShared,'unrelated geometry retains shared source');
const roofRay=new THREE.Raycaster(new THREE.Vector3(-52,20,80),new THREE.Vector3(0,-1,0));
const flatHit=roofRay.intersectObject(flat,true)[0];assert(flatHit&&Math.abs(flatHit.point.y-form6RoofStudy.y-.12)<.001,'flat slab covers retained footprint');
const academicWindows=addAcademicWindowDivisions(root);academicWindows.updateMatrixWorld(true);assert(new THREE.Box3().setFromObject(academicWindows).min.y>4.9,'upper window bars preserve ground doors');
function inside(x,z,points){let result=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])result=!result;}return result;}
for(const mesh of academicWindows.children)for(let i=0;i<mesh.count;i++){const matrix=new THREE.Matrix4();mesh.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix);assert(academicRoofStudies.every(w=>!inside(p.x,p.z,w.points)),'academic bars stay outside opaque source walls regardless of footprint winding');}
const frontage=form6FrontageBays();
assert.equal(frontage.windows.length,10);assert.equal(frontage.doors.length,3);
for(const [i,door] of frontage.doors.entries()){
 const center=new THREE.Vector3(door.x,2,door.z);
 assert(frontage.cuts[i].containsPoint(center),'Door replacement missed its original window bay');
 assert(frontage.windows.every(w=>Math.hypot(w.x-door.x,w.z-door.z)>2.5),'Sash crosses a door');
}
const windows=addForm6WindowDivisions(root),rails=addAcademicGalleryRails(root);windows.updateMatrixWorld(true);rails.updateMatrixWorld(true);
assert(windows.children.every(m=>m.isInstancedMesh),'window bars remain batched');assert.equal(rails.children.length,2);
assert(new THREE.Box3().setFromObject(rails).min.y>4.9,'new gallery details stay above ground walking');
// Every added Form 6 bar stays inside a served-model window envelope.
for(const mesh of windows.children){
 if(mesh.name.includes('fins')){assert(new THREE.Box3().setFromObject(mesh).min.y>4.4,'upper fins preserve ground access');continue;}
 const matrix=new THREE.Matrix4();
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix);const p=new THREE.Vector3().setFromMatrixPosition(matrix);
  assert([2,5.8].some(y=>Math.abs(p.y-y)<=.401),'bars fit the existing two window rows');
 }
}
// The optional gallery export replaces two distinct surfaces: the upper legacy
// walls and only the fixed classroom panes at ground level.
const sample=(name,x,y,z)=>{
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(.08,.4,.5),new THREE.MeshStandardMaterial({name:'Game / Material_'+name}));
 mesh.position.set(x,y,z);root.add(mesh);return mesh;
};
const upper=sample(458,-49.44,6.3,-53),pane=sample(112,-51.96,2.45,-83.5);
const groundWall=sample(458,-49.44,2.45,-53),farPane=sample(112,-62,2.45,-83.5);
const asset=new THREE.Group();
installAcademicGalleries(root,asset,rails,academicWindows);
assert.equal(upper.geometry.attributes.position.count,0);
assert.equal(pane.geometry.attributes.position.count,0);
assert(groundWall.geometry.attributes.position.count&&farPane.geometry.attributes.position.count);
assert.equal(rails.visible,false);assert.equal(asset.parent,root);
const resources=new Set();root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);for(const value of Object.values(o.material))if(value?.isTexture)resources.add(value);}});
let freed=0;for(const resource of resources)resource.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size,'roof maps, shared geometry and materials disposed once');
console.log('PASS: academic pitch/tile budget, source gable removal, bounded Form 6 correction, adjacent/shared geometry retained, fitted window rows, gallery head clearance and GPU cleanup.');
