import * as THREE from 'three';
import {chooseCanopyLod} from './vegetation-lod.mjs';
import {disposeObject} from './campus-resources.mjs';
import {createCanopyLeaves} from './campus-leaves.mjs';
/** Spatial batches retain frustum culling; unchanged membership never uploads matrices. */
export function createVegetation({scene,data,farAsset,exclude=()=>false}){
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 const matrices=data.canopies.map(p=>basis.clone().multiply(new THREE.Matrix4().set(...p.matrix)).multiply(inverse)).filter(m=>!exclude(m.elements[12],m.elements[14]));
 const positions=matrices.map(m=>new THREE.Vector3().setFromMatrixPosition(m));
 const cells=new Map(),templates=[],batches=[[],[],[]],levels=new Int8Array(matrices.length).fill(-1);
 positions.forEach((p,i)=>{const key=`${Math.floor(p.x/65)},${Math.floor(p.z/65)}`;if(!cells.has(key))cells.set(key,{indices:[],batches:[[],[],[]]});cells.get(key).indices.push(i);});
 function addTemplate(lod,geometry,material){
  material.transparent=false;templates.push({geometry,material});
  for(const cell of cells.values()){const batch=new THREE.InstancedMesh(geometry,material,cell.indices.length);batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);batch.count=0;batch.castShadow=true;batch.receiveShadow=true;scene.add(batch);cell.batches[lod].push(batch);batches[lod].push(batch);}
 }
 // Match the original near/medium GLB material; their geometry was already replaced.
 for(const lod of [0,1])addTemplate(lod,createCanopyLeaves(lod),new THREE.MeshStandardMaterial({name:'Canopy / vertex-coloured leaves',color:0xffffff,metalness:0,roughness:0.8500000238418579,side:THREE.DoubleSide,vertexColors:true}));
 farAsset.scene.updateMatrixWorld(true);farAsset.scene.traverse(o=>{if(!o.isMesh)return;
  addTemplate(2,o.geometry.clone().applyMatrix4(o.matrixWorld),new THREE.MeshStandardMaterial({name:'Canopy / shaded distant leaves',map:o.material.map,alphaTest:.45,side:THREE.DoubleSide,roughness:.92,envMapIntensity:.08}));
 });
 let uploads=0;
 function update(camera,quality='high'){
  let changed=false;
  for(const cell of cells.values()){
   let dirty=false;
   for(const i of cell.indices){const raw=chooseCanopyLod(camera.position.distanceTo(positions[i]),levels[i]);const next=quality==='low'?Math.max(1,raw):raw;if(levels[i]!==next){levels[i]=next;dirty=true;}}
   if(!dirty)continue;changed=true;
   for(let lod=0;lod<3;lod++){const members=cell.indices.filter(i=>levels[i]===lod);for(const batch of cell.batches[lod]){batch.count=members.length;members.forEach((i,index)=>{batch.setMatrixAt(index,matrices[i]);const color=new THREE.Color().setHSL(.24+(i%7)*.007,.12,.79+(i%5)*.035);batch.setColorAt(index,color);});batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;if(batch.count){batch.computeBoundingSphere();batch.computeBoundingBox();}uploads++;}}
  }return changed;
 }
 return {batches,update,get uploads(){return uploads;},dispose(){for(const list of batches)for(const b of list){scene.remove(b);b.dispose();}for(const t of templates){t.geometry.dispose();t.material.dispose();}disposeObject(farAsset.scene);}};
}
