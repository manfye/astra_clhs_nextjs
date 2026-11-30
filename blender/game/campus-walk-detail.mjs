import * as THREE from 'three';
import {bellPassage} from './campus-bell-passage-layout.mjs';
import {projectSurface} from './campus-scanned-finishes.mjs';
import {cutMaterialBatches} from './geometry-cutout.mjs';

function fitGroundFinishes(root,kit){
 const finishes=new Map();
 kit.traverse(o=>{if(o.isMesh)finishes.set(o.material.name,o.material);});
 const slabs=finishes.get('Cast promenade slabs'),asphalt=finishes.get('Weathered road aggregate');
 for(const mat of [slabs,asphalt]){
  for(const map of [mat.map,mat.roughnessMap,mat.normalMap]){
   map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;map.needsUpdate=true;
  }
 }
 // Some legacy apron quads were authored from the reverse side.
 asphalt.side=THREE.DoubleSide;
 const geometries=new Set(),oldMaterials=new Set(),textures=new Set();
 root.updateWorldMatrix(true,true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return;
  const mat=mesh.material;
  const paved=mat.name==='Game / Landscape / aged concrete paving'||mesh.name==='Street / pavement';
  const road=mat.name==='Game / Landscape / aggregate asphalt'||mesh.name==='Street / approximate asphalt extent'||mesh.name==='Street / approximate entrance apron';
  if(!paved&&!road)return;
  geometries.add(projectSurface(mesh,paved?6:2.65));
  oldMaterials.add(mat);mesh.material=paved?slabs:asphalt;
 });
 for(const mat of oldMaterials)for(const tex of Object.values(mat))if(tex?.isTexture)textures.add(tex);
 root.traverse(o=>{
  geometries.delete(o.geometry);
  for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){
   oldMaterials.delete(m);for(const t of Object.values(m))textures.delete(t);
  }
 });
 for(const retired of [...geometries,...oldMaterials,...textures])retired.dispose();
}

function instanceKit(group,kit,name,placements){
 const template=kit.children.find(o=>o.userData.name===name||o.name===name.replaceAll(' ','_'));
 if(!template)throw new Error('Missing Blender component '+name);
 const placement=new THREE.Matrix4(),matrix=new THREE.Matrix4();
 template.traverse(part=>{
  if(!part.isMesh)return;
  const batch=new THREE.InstancedMesh(part.geometry,part.material,placements.length);
  batch.name=name+' / '+part.material.name;
  placements.forEach(({x,z},i)=>{
   placement.makeTranslation(x,0,z);
   batch.setMatrixAt(i,matrix.multiplyMatrices(placement,part.matrixWorld));
  });
  batch.castShadow=batch.receiveShadow=true;batch.computeBoundingSphere();group.add(batch);
 });
}

export function installWalkDetail(root,kit,obstacles){
 // Reuse the established furniture envelopes and leave the through-passage clear.
 const desks=obstacles.filter(o=>o.z>-101&&o.z<-94&&o.w===1.05&&o.d===1.45);
 const stations=desks.filter(d=>d.x+.53<bellPassage.minX||d.x-.53>bellPassage.maxX).map(d=>({x:d.x,z:d.z+.3}));
 const rooms=obstacles.filter(o=>o.z===-102.3&&o.w===3.55)
  .map(o=>o.x+.475).filter(x=>desks.some(d=>Math.abs(x-d.x)<1));
 const boards=rooms.filter(x=>x+1.65<bellPassage.minX||x-1.65>bellPassage.maxX).map(x=>({x,z:-92.88}));
 const group=new THREE.Group();group.name='Photo study / front classroom furnishings';
 kit.updateWorldMatrix(true,true);
 instanceKit(group,kit,'Classroom desk and chair',stations);
 instanceKit(group,kit,'Classroom board fittings',boards);
 instanceKit(group,kit,'Projected geometry lesson',boards.filter((_,i)=>i%5===2));
 const box=(xMin,xMax)=>new THREE.Box3(new THREE.Vector3(xMin,.39,-101),new THREE.Vector3(xMax,1.42,-94.8));
 cutMaterialBatches(root,new Set(['Game / Material_510','Game / Material_511','Game / Material_512']),[
  box(-54,bellPassage.minX-.56),box(31.5,66)
 ]);
 fitGroundFinishes(root,kit);
 root.traverse(o=>{
  if(o.material?.name==='Game / Material_515'){
   o.material.emissive.set('#fff5dc');o.material.emissiveIntensity=.8;o.castShadow=false;
  }
 });
 // Keep source meshes out of exports and shadow passes. Their materials and
 // geometries stay owned by the visible instance batches and ground surfaces.
 for(const sample of kit.children)if(sample.isMesh)sample.geometry.dispose();
 root.add(group);
 // Two nearby battens illuminate the occupied room at eye level. Their small
 // range bounds the cost and keeps the interior light local to the building.
 const lights=[-99,-95].map(z=>{
  const light=new THREE.SpotLight(0xfff3dd,30,7.4,1.42,.82,2);
  light.position.set(0,3.75,z);light.visible=false;light.name='Teaching room fluorescent';
  light.target.position.set(0,.5,z);group.add(light,light.target);return light;
 });
 let lastRoom;
 function updateRoomLight(camera){
  const p=camera.position;
  // Inside furniture is subpixel in distant campus views. The offline export
  // explicitly includes the complete kit irrespective of its authoring camera.
  group.visible=rooms.some(x=>(x-p.x)**2+(p.z+97.5)**2+(p.y-1.8)**2<65**2);
  const room=p.y<4.2&&p.z>-103&&p.z<-92.5?rooms.find(x=>Math.abs(x-p.x)<2.31):undefined;
  if(room===lastRoom)return;
  for(const light of lights){light.visible=room!==undefined;if(light.visible){light.position.x=room;light.target.position.x=room;}}
  lastRoom=room;
 }
 return {group,updateRoomLight,showForExport(){group.visible=true;}};
}
