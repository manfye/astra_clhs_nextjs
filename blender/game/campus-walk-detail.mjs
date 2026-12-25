import * as THREE from 'three';
import {form6FrontageBays} from './campus-building-windows.mjs';
import {bellPassage} from './campus-bell-passage-layout.mjs';
import {projectSurface} from './campus-scanned-finishes.mjs';
import {lawnTint} from './campus-appearance.mjs';
import {cutMaterialBatches} from './geometry-cutout.mjs';

function fitGroundFinishes(root,kit){
 const finishes=new Map();
 kit.traverse(o=>{if(o.isMesh)finishes.set(o.material.name,o.material);});
 const slabs=finishes.get('Cast promenade slabs'),asphalt=finishes.get('Weathered road aggregate');
 const street=finishes.get('Faded street aggregate')??asphalt;
 for(const mat of [slabs,asphalt,street]){
  for(const map of [mat.map,mat.roughnessMap,mat.normalMap]){
   map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;map.needsUpdate=true;
  }
 }
 // Some legacy apron quads were authored from the reverse side.
 asphalt.side=street.side=THREE.DoubleSide;
 const geometries=new Set(),oldMaterials=new Set(),textures=new Set();
 const grass=finishes.get('Mown field grass');
 if(grass){
  // The original terrain UVs span 16 m. Each grass tile covers five metres.
  grass.map.wrapS=grass.map.wrapT=THREE.RepeatWrapping;
  grass.map.repeat.set(3.2,3.2);grass.map.anisotropy=8;grass.map.needsUpdate=true;
  oldMaterials.add(grass);
 }
 root.updateWorldMatrix(true,true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return;
  const mat=mesh.material;
  if(grass&&mat.name==='Game / Landscape / mixed tropical turf'&&mat.map!==grass.map){
   if(mat.map)textures.add(mat.map);
   mat.map=grass.map;mat.color.setRGB(...lawnTint.scanned);mat.needsUpdate=true;
  }
  const paved=mat.name==='Game / Landscape / aged concrete paving'||mesh.name==='Street / pavement';
  const outside=mesh.name==='Street / approximate asphalt extent'||mesh.name==='Street / approximate entrance apron';
  const road=outside||mat.name==='Game / Landscape / aggregate asphalt';
  if(!paved&&!road)return;
  geometries.add(projectSurface(mesh,paved?6:2.65));
  oldMaterials.add(mat);
  if(paved)mesh.material=slabs;
  else mesh.material=outside?street:asphalt;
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

function kitTemplate(kit,name){return kit.children.find(o=>o.userData.name===name||o.name===name.replaceAll(' ','_'));}
function instanceKit(group,kit,name,placements){
 const template=kitTemplate(kit,name);
 if(!template)throw new Error('Missing Blender component '+name);
 const placement=new THREE.Matrix4(),matrix=new THREE.Matrix4();
 template.traverse(part=>{
  if(!part.isMesh)return;
  const batch=new THREE.InstancedMesh(part.geometry,part.material,placements.length);
  batch.name=name+' / '+part.material.name;
  placements.forEach(({x,z,angle=0},i)=>{
   placement.makeRotationY(angle).setPosition(x,0,z);
   batch.setMatrixAt(i,matrix.multiplyMatrices(placement,part.matrixWorld));
  });
  batch.castShadow=batch.receiveShadow=true;batch.computeBoundingSphere();group.add(batch);
 });
}

function deskContactShadows(stations){
 const size=96,width=1.5,depth=1.84,centreZ=-.30;
 const pixels=new Uint8Array(size*size*4);
 // A soft footprint under the top and seat, with shorter shadows at each steel foot.
 const feet=[];
 for(const side of [-1,1])for(const end of [-1,1]){
  feet.push([side*.395,end*.235],[side*.193,-.65+end*.174]);
 }
 const shade=(dx,dz,rx,rz)=>Math.max(0,1-(dx/rx)**2-(dz/rz)**2)**2;
 for(let row=0;row<size;row++)for(let col=0;col<size;col++){
  const x=((col+.5)/size-.5)*width,z=centreZ+(.5-(row+.5)/size)*depth;
  let alpha=.16*shade(x,z,.74,.58)+.12*shade(x,z+.65,.44,.44);
  for(const [fx,fz] of feet)alpha+=.34*shade(x-fx,z-fz,.105,.12);
  pixels.set([32,29,26,Math.round(255*alpha)],4*(row*size+col));
 }
 const map=new THREE.DataTexture(pixels,size,size);
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 const geometry=new THREE.PlaneGeometry(width,depth).rotateX(-Math.PI/2);
 const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
 material.name='Classroom furniture / contact shade';
 const batch=new THREE.InstancedMesh(geometry,material,stations.length);
 batch.name=material.name;
 const matrix=new THREE.Matrix4();
 stations.forEach(({x,z},i)=>batch.setMatrixAt(i,matrix.makeTranslation(x,.507,z+centreZ)));
 return batch;
}

/** Keep two light slots even outdoors so the doorway can reuse the same shaders. */
const wingRooms=[-57,68].flatMap(x=>[-82,-70,-58,-46,-34].map(z=>({x,z,wing:true})));
// The middle of the Discipline Room, which shares the front rooms' size but has no desks to find it by.
const disciplineRoom=29.2;
export function installClassroomLights(root){
 const lights=[0,1].map(i=>{
  const light=new THREE.SpotLight(0xfff3dd,0,7.4,1.42,.82,2);
  light.position.set(0,3.75,-99+i*4);light.name='Teaching room fluorescent';
  light.target.position.set(0,.5,-99+i*4);root.add(light,light.target);
  return light;
 });
 let last;
 /** Front rooms are narrow and deep, wing rooms are wide: the two fittings follow the room. */
 return room=>{
  if(room?.x===last?.x&&room?.z===last?.z)return;
  last=room;
  lights.forEach((light,i)=>{
   const side=i*2-1;light.intensity=room?room.wing?52:30:0;light.distance=room?.wing?11:7.4;
   if(room){light.position.set(room.x+(room.wing?side*2.4:0),3.75,room.z+(room.wing?0:side*2));light.target.position.set(light.position.x,.5,light.position.z);}
  });
 };
}

export function installWalkDetail(root,kit,obstacles,lightClassroom){
 // Reuse the established furniture envelopes and leave the through-passage clear.
 const desks=obstacles.filter(o=>o.z>-101&&o.z<-94&&o.w===1.05&&o.d===1.45);
 const stations=desks.filter(d=>d.x+.53<bellPassage.minX||d.x-.53>bellPassage.maxX).map(d=>({x:d.x,z:d.z+.3}));
 const rooms=obstacles.filter(o=>o.z===-102.3&&o.w===3.55)
  .map(o=>o.x+.475).filter(x=>desks.some(d=>Math.abs(x-d.x)<1));
 const boards=rooms.filter(x=>x+1.65<bellPassage.minX||x-1.65>bellPassage.maxX).map(x=>({x,z:-92.88}));
 const group=new THREE.Group();group.name='Photo study / front classroom furnishings';
 kit.updateWorldMatrix(true,true);
 if(kitTemplate(kit,'Huai Ze Hall rear gallery')){
  const opening=new THREE.Box3(new THREE.Vector3(-2.12,5.54,-95.18),new THREE.Vector3(16.12,6.90,-94.65));
  cutMaterialBatches(root,new Set(['Game / Hall / warm white painted plaster','Game / Hall / actual transparent window glass']),[opening]);
  const oldMotto=new THREE.Box3(new THREE.Vector3(5.70,4.97,-94.84),new THREE.Vector3(8.30,5.43,-94.80));
  cutMaterialBatches(root,new Set(['Game / Dark metal.002']),[oldMotto]);
  instanceKit(root,kit,'Huai Ze Hall rear gallery',[{x:7,z:-94.82}]);
 }
 if(kitTemplate(kit,'Form 6 corridor sash')){
  const {windows,doors,cuts}=form6FrontageBays();
  instanceKit(root,kit,'Form 6 corridor sash',windows);
  if(kitTemplate(kit,'Form 6 corridor door')){
   cutMaterialBatches(root,new Set(['Game / Material_582','Game / Material_583']),cuts);
   instanceKit(root,kit,'Form 6 corridor door',doors);
  }
 }
 // Keep neighbouring rooms together. A single wing-wide bounding sphere submitted every
 // chair even when the camera could see only the furniture directly in front of it.
 const bays=Map.groupBy(stations,station=>Math.floor(station.x/12));
 for(const bay of bays.values())instanceKit(group,kit,'Classroom desk and chair',bay);
 group.add(deskContactShadows(stations));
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
 // The rear walls stop three centimetres short of the ceiling, which let a line of daylight in.
 const cornice=new THREE.InstancedMesh(new THREE.BoxGeometry(4.46,.12,.06),new THREE.MeshStandardMaterial({name:'Room cornice',color:'#d8d3c3',roughness:.9}),boards.length+1);
 cornice.name='Front rooms / rear cornice';[...boards.map(b=>b.x),disciplineRoom].forEach((x,i)=>cornice.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,3.98,-92.8)));
 cornice.receiveShadow=true;cornice.castShadow=false;cornice.computeBoundingSphere();group.add(cornice);
 function updateRoomLight(camera){
  const p=camera.position;
  // Inside furniture is subpixel in distant campus views. The offline export
  // explicitly includes the complete kit irrespective of its authoring camera.
  group.visible=rooms.some(x=>(x-p.x)**2+(p.z+97.5)**2+(p.y-1.8)**2<65**2);
  let room;
  if(p.y<4.2){
   if(p.z>-103&&p.z<-92.5){const x=[...rooms,disciplineRoom].find(x=>Math.abs(x-p.x)<2.31);if(x!==undefined)room={x,z:-97};}
   else{const wing=wingRooms.find(r=>Math.abs(r.x-p.x)<4.9&&Math.abs(r.z-p.z)<6);if(wing)room=wing;}
  }
  lightClassroom(room);
 }
 return {group,updateRoomLight,showForExport(){group.visible=true;}};
}
