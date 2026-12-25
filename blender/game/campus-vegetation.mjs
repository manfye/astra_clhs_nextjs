import * as THREE from 'three';
import {chooseCanopyLod} from './vegetation-lod.mjs';
import {disposeObject} from './campus-resources.mjs';
import {campusCrownShapes} from './campus-crown-shapes.mjs';
import {applyLeafScans,createCanopyLeaves,createLeafSprayMap,lightLeafSprays} from './campus-leaves.mjs';
/** Spatial batches retain frustum culling; unchanged membership never uploads matrices. */
export function createVegetation({scene,data,farAsset,entranceTrees,exclude=()=>false}){
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 const shapes=campusCrownShapes(data.canopies);
 const matrices=[];
 data.canopies.forEach((p,i)=>{
  const m=basis.clone().multiply(new THREE.Matrix4().set(...p.matrix)).multiply(inverse);
  if(exclude(m.elements[12],m.elements[14]))return;
  const crown=shapes[i];
  m.setPosition(0,0,0).premultiply(new THREE.Matrix4().makeRotationY(crown.angle));
  m.scale(new THREE.Vector3(crown.sx,crown.sh,crown.sn));
  m.setPosition(crown.x,crown.height,-crown.north);matrices.push(m);
 });
 const positions=matrices.map(m=>new THREE.Vector3().setFromMatrixPosition(m));
 // Compact cells keep distant rows outside the draw and shadow frusta at eye level.
 const cellWidth=32;
 const colours=matrices.map((_,i)=>new THREE.Color().setHSL(.24+(i%7)*.007,.12,.79+(i%5)*.035));
 const cells=new Map(),templates=[],batches=[[],[],[]],levels=new Int8Array(matrices.length).fill(-1);
 positions.forEach((p,i)=>{const key=`${Math.floor(p.x/cellWidth)},${Math.floor(p.z/cellWidth)}`;if(!cells.has(key))cells.set(key,{indices:[],batches:[[],[],[]]});cells.get(key).indices.push(i);});
 function addTemplate(lod,geometry,material){
  material.transparent=false;templates.push({geometry,material});
  for(const [key,cell] of cells){const batch=new THREE.InstancedMesh(geometry,material,cell.indices.length);batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);batch.count=0;batch.visible=false;batch.userData.sight='Canopy '+key;
   // Coloured from the start, so its surface can be prepared before the first leaf is seen.
   batch.setColorAt(0,colours[0]);batch.castShadow=true;batch.receiveShadow=true;scene.add(batch);cell.batches[lod].push(batch);batches[lod].push(batch);}
 }
 const foliage=new THREE.MeshStandardMaterial({name:'Canopy / vertex-coloured leaves',color:0xffffff,
  alphaTest:.28,roughness:0.8500000238418579,side:THREE.DoubleSide,vertexColors:true});
 const packed=farAsset.scene.getObjectByProperty('isMesh',true)?.material;
 let fallback;
 if(applyLeafScans(foliage,packed))entranceTrees?.applyLeafScans(packed);
 else{fallback=createLeafSprayMap();fallback.flipY=true;foliage.map=fallback;}
 lightLeafSprays(foliage);
 for(const lod of [0,1])addTemplate(lod,createCanopyLeaves(lod,true),foliage);
 farAsset.scene.updateMatrixWorld(true);farAsset.scene.traverse(o=>{if(!o.isMesh)return;
  const material=lightLeafSprays(foliage.clone());material.name='Canopy / shaded distant leaves';
  if(o.material.map)material.map=o.material.map;
  addTemplate(2,o.geometry.clone().applyMatrix4(o.matrixWorld),material);
 });
 let uploads=0;
 function update(camera,quality='high'){
  let changed=false;
  for(const cell of cells.values()){
   let dirtyLevels=0;
   for(const i of cell.indices){
    const previous=levels[i],raw=chooseCanopyLod(camera.position.distanceTo(positions[i]),previous);
    const next=quality==='low'?Math.max(1,raw):raw;
    if(previous===next)continue;
    if(previous>=0)dirtyLevels|=1<<previous;
    dirtyLevels|=1<<next;levels[i]=next;
   }
   if(!dirtyLevels)continue;
   changed=true;
   for(let lod=0;lod<3;lod++){
    if(!(dirtyLevels&(1<<lod)))continue;
    const members=cell.indices.filter(i=>levels[i]===lod);
    for(const batch of cell.batches[lod]){
     batch.count=members.length;batch.visible=members.length>0;
     if(!batch.visible)continue;
     members.forEach((i,index)=>{batch.setMatrixAt(index,matrices[i]);batch.setColorAt(index,colours[i]);});
     batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;
     batch.computeBoundingSphere();batch.computeBoundingBox();uploads++;
    }
   }
  }return changed;
 }
 return {batches,update,get uploads(){return uploads;},dispose(releasedTextures){for(const list of batches)for(const b of list){scene.remove(b);b.dispose();}for(const t of templates)t.geometry.dispose();for(const m of new Set(templates.map(t=>t.material)))m.dispose();fallback?.dispose();disposeObject(farAsset.scene,releasedTextures);}};
}
