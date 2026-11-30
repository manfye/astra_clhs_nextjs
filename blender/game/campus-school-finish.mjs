import * as THREE from 'three';
import {cutMaterialBatches} from './geometry-cutout.mjs';

export function fitSportsCourt(root,asset){
 // Blender rays identify the old paint and line batches between the structural
 // floor and the feet of the posts. The new painted surface is at their floor height.
 const paint=new Set([406,407,535,536].map(id=>'Game / Material_'+id));
 const cut=new THREE.Box3(new THREE.Vector3(-53,.37,104),new THREE.Vector3(7,.50,161));
 cutMaterialBatches(root,paint,[cut]);
 asset.traverse(o=>{
  if(!o.isMesh)return;
  const floor=o.material.name.startsWith('Sports court');
  o.castShadow=!floor;o.receiveShadow=true;
  if(floor)o.material.map.anisotropy=8;
 });
 root.add(asset);
}

/** Replace the original cylindrical trunks only around the positions authored in Blender. */
export function fitSiteTrees(root,asset){
 const cells=new Map(),size=8;
 const key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 asset.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const centers=mesh.userData.trunkCentres;
  if(!Array.isArray(centers)||!centers.length||centers.length%2)throw new Error('Incomplete campus planting');
  for(let i=0;i<centers.length;i+=2){
   const x=centers[i],z=centers[i+1],r=4.4;
   for(let gx=Math.floor((x-r)/size);gx<=Math.floor((x+r)/size);gx++){
    for(let gz=Math.floor((z-r)/size);gz<=Math.floor((z+r)/size);gz++){
     const id=gx+','+gz;if(!cells.has(id))cells.set(id,[]);cells.get(id).push([x,z]);
    }
   }
  }
  mesh.castShadow=mesh.receiveShadow=true;
 });
 if(!cells.size)throw new Error('Empty campus planting');
 root.updateMatrixWorld(true);
 const center=new THREE.Vector3(),corner=new THREE.Vector3(),retired=new Set();
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material?.name!=='Game / Material_466')return;
  const g=mesh.geometry,p=g.attributes.position,idx=g.index,keep=[],count=idx?.count??p.count;
  for(let i=0;i<count;i+=3){
   const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
   center.fromBufferAttribute(p,a).add(corner.fromBufferAttribute(p,b)).add(corner.fromBufferAttribute(p,c)).multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld);
   const {x,z}=center;
   const court=(x>-50&&x<-10&&z>-92&&z<-44)||(x>26&&x<62&&z>-88&&z<-43);
   if(court||!cells.get(key(x,z))?.some(([tx,tz])=>(tx-x)**2+(tz-z)**2<4.4**2))keep.push(a,b,c);
  }
  if(keep.length===count)return;
  const changed=g.clone();changed.setIndex(keep);mesh.geometry=changed;retired.add(g);
  if(!keep.length)mesh.visible=false;
 });
 root.traverse(mesh=>retired.delete(mesh.geometry));for(const g of retired)g.dispose();
 const entranceWood=root.getObjectByName('Entrance trees / tapered branching');
 const bark=asset.getObjectByProperty('isMesh',true)?.material;
 if(entranceWood&&bark?.map&&bark.normalMap){
  const m=entranceWood.material;
  m.map.dispose();m.map=bark.map;m.bumpMap=null;m.normalMap=bark.normalMap;
  m.normalScale.copy(bark.normalScale);m.needsUpdate=true;
 }
 asset.name='Campus planting / branch forks and root flares';root.add(asset);
}
