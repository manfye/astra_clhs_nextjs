import * as THREE from 'three';
import {subtractGeometryBox} from './geometry-cutout.mjs';

import {bellPassage} from './campus-bell-passage-layout.mjs';
export function openBellPassage(root){
 return openPassage(root,bellPassage,'Bell courtyard connecting passage floor');
}
export function openPassage(root,p,name,addThreshold=true){
 const cut=new THREE.Box3(new THREE.Vector3(p.minX,p.floor+(addThreshold?-.01:.01),p.minZ),new THREE.Vector3(p.maxX,p.ceiling,p.maxZ));
 root.updateMatrixWorld(true);const retired=new Set();let changed=0;
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;
  o.geometry.computeBoundingBox();
  if(!o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(cut))return;
  const replacement=subtractGeometryBox(o.geometry,o.matrixWorld,cut);
  if(replacement){retired.add(o.geometry);o.geometry=replacement;changed++;}
 });
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const geometry of retired)if(!retained.has(geometry))geometry.dispose();
 if(!addThreshold)return changed;
 const floor=new THREE.Mesh(new THREE.BoxGeometry(p.maxX-p.minX,.12,p.maxZ-p.minZ),new THREE.MeshStandardMaterial({color:'#c4c2b5',roughness:.9}));
 floor.position.set((p.minX+p.maxX)/2,p.floor-.06,(p.minZ+p.maxZ)/2);floor.name=name;floor.receiveShadow=true;root.add(floor);
 return changed;
}
