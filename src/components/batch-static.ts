import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
/** Combine static architecture by material; preserve independently pickable/instanced objects. */
export function batchStatic(root:THREE.Group,excluded:THREE.Object3D[]){
 root.updateMatrixWorld(true);const skip=new Set(excluded);const batches=new Map<THREE.Material,THREE.Mesh[]>();
 root.traverse(o=>{if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!skip.has(o)&&!Array.isArray(o.material)){if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material)!.push(o);}});
 const disposed=new Set<THREE.BufferGeometry>();
 batches.forEach((meshes,material)=>{if(meshes.length<3)return;const parts=meshes.map(m=>{const clone=m.geometry.clone().applyMatrix4(m.matrixWorld);if(!clone.index)return clone;const flat=clone.toNonIndexed();clone.dispose();return flat;});
 const geometry=mergeGeometries(parts);parts.forEach(p=>p.dispose());if(!geometry)return;
 const combined=new THREE.Mesh(geometry,material);combined.castShadow=true;combined.receiveShadow=true;root.add(combined);
 meshes.forEach(m=>{m.removeFromParent();disposed.add(m.geometry);});
 });disposed.forEach(g=>g.dispose());
}
