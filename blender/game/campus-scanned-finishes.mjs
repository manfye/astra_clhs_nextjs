import * as THREE from 'three';

const plaster=new Set(['Gallery limewash','Warm structural plaster','Painted jamb','Plaster window hood',
 'Game / Exterior / room interior plaster','Game / Hall / warm white painted plaster','Game / Cream concrete trim']);
const concrete=new Set(['Game / Material_468','Game / Material_505','Sheltered concrete','Cast concrete sill','Game / Concrete paving','Walkway screed','Heritage walkway concrete','Heritage moulded masonry','Comprehensive roof concrete','Photo study / Form 6 roof concrete']);
// These two Blender batches contain only the circular bell steps and post footings.
const bellStone=new Set(['Game / Material_447','Game / Material_449']);

// Project in metres along the two dominant face axes. Hard architectural edges
// already have split normals, so their UV seams coincide with the corner.
export function projectSurface(mesh,period){
 const original=mesh.geometry,geometry=original.clone();
 const {position,normal}=geometry.attributes,uv=new Float32Array(position.count*2);
 const p=new THREE.Vector3(),n=new THREE.Vector3(),basis=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
 // Long stone rails use a scaled unit box. Project one span in metres, allowing
 // the two shorter end sections to differ slightly in texture density.
 const first=new THREE.Matrix4(),scale=new THREE.Vector3(1,1,1);
 if(mesh.isInstancedMesh&&mesh.count){mesh.getMatrixAt(0,first);scale.setFromMatrixScale(first);}
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).multiply(scale).applyMatrix4(mesh.matrixWorld);
  n.fromBufferAttribute(normal,i).applyMatrix3(basis);
  if(Math.abs(n.y)>=Math.max(Math.abs(n.x),Math.abs(n.z))){
   uv[i*2]=p.x/period;uv[i*2+1]=(n.y>=0?-p.z:p.z)/period;
  }else{
   uv[i*2]=(Math.abs(n.z)>Math.abs(n.x)?p.x*Math.sign(n.z):-p.z*Math.sign(n.x))/period;
   uv[i*2+1]=p.y/period;
  }
 }
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.deleteAttribute('tangent');mesh.geometry=geometry;
 return original;
}

export function createScanApplicator(library,scene){
 const scans=new Map();
 library.traverse(o=>{if(o.isMesh)scans.set(o.material.name,o.material)});
 for(const key of ['Scanned Plaster','Scanned Concrete']){
  const m=scans.get(key);
  if(!m?.map||!m.normalMap||!m.roughnessMap)throw new Error('Incomplete surface scan: '+key);
  for(const t of [m.map,m.normalMap,m.roughnessMap]){
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;
  }
 }
 library.visible=false;scene.add(library);
 return function apply(root){
  root.updateWorldMatrix(true,true);
  const retired=new Set();
  root.traverse(mesh=>{
   const m=mesh.material;
   if(!mesh.isMesh||(mesh.isInstancedMesh&&m?.name!=='Heritage moulded masonry')||!mesh.geometry.attributes.normal||mesh.userData.scanMapping)return;
   const stone=bellStone.has(m?.name);
   const kind=plaster.has(m?.name)?'Plaster':(concrete.has(m?.name)||stone)?'Concrete':null;
   if(!kind)return;
   const scan=scans.get('Scanned '+kind);
   const period=stone?1.15:m.name==='Heritage moulded masonry'?.64:kind==='Plaster'?2.1:2.8;
   retired.add(projectSurface(mesh,period));
   mesh.userData.scanMapping=kind;
   if(m.map===scan.map)return;
   if(stone){
    m.color.set('#b3a085');
    if(m.map)m.previousCampusAlbedo=m.map;
   }
   if(m.name==='Game / Material_505')m.color.set('#c4bfb2');
   if(m.normalMap)m.previousCampusNormal=m.normalMap;
   m.map=scan.map;m.normalMap=scan.normalMap;m.normalScale.copy(scan.normalScale);
   if(stone)m.normalScale.multiplyScalar(.55);
   if(['Walkway screed','Heritage walkway concrete','Game / Material_468','Game / Material_505'].includes(m.name))m.normalScale.multiplyScalar(.38);
   m.roughnessMap=scan.roughnessMap;m.roughness=m.name==='Walkway screed'?.82:1;m.needsUpdate=true;
  });
  scene.traverse(o=>retired.delete(o.geometry));for(const g of retired)g.dispose();
 };
}
