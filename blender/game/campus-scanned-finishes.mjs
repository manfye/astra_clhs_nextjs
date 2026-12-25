import * as THREE from 'three';

// Repeated parts, such as window surrounds, that share a surface with the walls around them.
const repeated=new Set(['Heritage moulded masonry','Photo study / comprehensive plaster']);
const plaster=new Set(['Photo study / comprehensive plaster','Frontage / white painted masonry','Frontage / warm recessed plaster','Frontage / gallery ceiling plaster','Frontage / shaded gallery wall','Frontage / ochre dado','Frontage / stairwell plaster',
 'Gallery limewash','Warm structural plaster','Painted jamb','Plaster window hood',
 'Game / Exterior / room interior plaster','Game / Hall / warm white painted plaster','Game / Cream concrete trim']);
const concrete=new Set(['Frontage / worn cement','Frontage / roof slab','Game / Material_468','Game / Material_505','Sheltered concrete','Cast concrete sill','Game / Concrete paving','Walkway screed','Heritage walkway concrete','Heritage moulded masonry','Comprehensive roof concrete','Photo study / Form 6 roof concrete']);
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
 /** Which scan a mesh takes, or null where it keeps its own finish. */
 function kindFor(mesh){
  const m=mesh.material;
  if(!mesh.isMesh||(mesh.isInstancedMesh&&!repeated.has(m?.name))||!mesh.geometry.attributes.normal||mesh.userData.scanMapping)return null;
  return plaster.has(m?.name)?'Plaster':concrete.has(m?.name)||bellStone.has(m?.name)?'Concrete':null;
 }
 function finish(m,kind){
  const scan=scans.get('Scanned '+kind),stone=bellStone.has(m.name);
  if(m.map===scan.map)return;
  if(stone){
   m.color.set('#b3a085');
   if(m.map)m.previousCampusAlbedo=m.map;
  }
  if(m.name==='Game / Material_505')m.color.set('#c4bfb2');
  // Roof edges and eaves: pure white concrete turns violet under the sky.
  if(m.name==='Game / Material_468')m.color.set('#d8cdb8');
  if(m.normalMap)m.previousCampusNormal=m.normalMap;
  m.map=scan.map;m.normalMap=scan.normalMap;m.normalScale.copy(scan.normalScale);
  if(stone)m.normalScale.multiplyScalar(.55);
  if(['Walkway screed','Heritage walkway concrete','Game / Material_468','Game / Material_505'].includes(m.name))m.normalScale.multiplyScalar(.38);
  m.roughnessMap=scan.roughnessMap;m.roughness=m.name==='Walkway screed'?.82:1;m.needsUpdate=true;
 }
 function apply(root,only){
  root.updateWorldMatrix(true,true);
  const retired=new Set();
  root.traverse(mesh=>{
   const kind=kindFor(mesh);if(!kind||only&&mesh.material!==only)return;
   const m=mesh.material,period=bellStone.has(m.name)?1.15:m.name==='Heritage moulded masonry'?.64:kind==='Plaster'?2.1:2.8;
   retired.add(projectSurface(mesh,period));
   mesh.userData.scanMapping=kind;finish(m,kind);
  });
  scene.traverse(o=>retired.delete(o.geometry));for(const g of retired)g.dispose();
 }
 /**
  * Stand-ins wearing the finished surfaces, so those can be prepared while the plain ones stay in view.
  * Changing a wall already on screen makes the very next frame build its surface, which stops the page.
  * Dispose the stand-ins' materials once `apply` has run and been drawn. They are only ever drawn out of sight,
  * one triangle each: a triangle is enough for the driver, and drawing past the made-up uv is an error.
  */
 apply.preview=root=>{
  const group=new THREE.Group(),trials=new Map(),corner=new THREE.BufferAttribute(new Float32Array(6),2);
  root.traverse(mesh=>{
   const kind=kindFor(mesh);if(!kind)return;
   const m=mesh.material;let trial=trials.get(m);
   if(!trial){
    trial=m.clone();trial.onBeforeCompile=m.onBeforeCompile;trial.customProgramCacheKey=m.customProgramCacheKey;
    finish(trial,kind);trials.set(m,trial);
   }
   const copy=mesh.clone(false),geometry=new THREE.BufferGeometry();
   for(const [name,attribute] of Object.entries(mesh.geometry.attributes))if(name!=='tangent')geometry.setAttribute(name,attribute);
   geometry.setAttribute('uv',corner);geometry.setDrawRange(0,3);
   copy.geometry=geometry;copy.material=trial;group.add(copy);
  });
  return {root:group,dispose(){for(const trial of trials.values())trial.dispose();}};
 };
 /** The surfaces `apply` would change, for changing them one at a time. */
 apply.surfaces=root=>{const found=new Set();root.traverse(mesh=>{if(kindFor(mesh))found.add(mesh.material);});return found;};
 return apply;
}
