import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
/** Snapshot for the separate Blender master. Runtime geometry is never mutated. */
export async function exportBlender(roots:THREE.Object3D[]){
 const snapshot=new THREE.Scene();snapshot.name='Chung Ling current campus';
 for(const original of roots){
  const copy=original.clone(true);copy.visible=true;snapshot.add(copy);
 }
 const remove:THREE.Object3D[]=[];let count=0;
 snapshot.traverse(o=>{
  if(o instanceof THREE.Sprite||o instanceof THREE.Light){remove.push(o);return;}
  if(o instanceof THREE.Mesh){
   if(!o.name)o.name='Campus part '+String(++count).padStart(5,'0');
   const convert=(m:THREE.Material)=>{
    if(m instanceof THREE.ShaderMaterial)return new THREE.MeshStandardMaterial({color:'#d8e0dc',metalness:1,roughness:.02});
    return m;
   };
   o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
   if(o.userData.place)o.userData.campusArea=o.userData.place;
  }
 });
 remove.forEach(o=>o.removeFromParent());
 return await new GLTFExporter().parseAsync(snapshot,{binary:true,onlyVisible:true,maxTextureSize:1024}) as ArrayBuffer;
}
