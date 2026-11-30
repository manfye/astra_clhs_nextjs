import * as THREE from 'three';
import {wallReach,withinWallReach} from './note-wall-anchor.mjs';

// Run only when the visitor chooses a point. The first visible surface occludes everything behind it.
export function pickNoteWall({scene,camera,canvas,valid,location,floor},clientX,clientY){
 const ray=new THREE.Raycaster(),meshes=[],rect=canvas.getBoundingClientRect();
 const mouse=new THREE.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2);
 scene.updateMatrixWorld();camera.updateMatrixWorld();
 scene.traverseVisible(object=>{if(object.isMesh&&object.layers.test(camera.layers))meshes.push(object);});
 ray.setFromCamera(mouse,camera);ray.far=wallReach;
 const first=()=>ray.intersectObjects(meshes,false).find(hit=>{
  const m=hit.object.material;
  return (Array.isArray(m)?m[hit.face.materialIndex]:m)?.visible;
 });
 const hit=first();if(!hit?.face)return null;
 const {object,point,face}=hit;
 const material=Array.isArray(object.material)?object.material[face.materialIndex]:object.material;
 const matrix=object.matrixWorld.clone();
 if(object.isInstancedMesh){const instance=new THREE.Matrix4();object.getMatrixAt(hit.instanceId,instance);matrix.multiply(instance);}
 const normal=face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix));
 if(Math.abs(normal.y)>.04)return null;
 normal.y=0;normal.normalize();if(normal.dot(ray.ray.direction)>0)normal.negate();
 const name=material.name;
 const architectural=/plaster|masonry|wall|limewash|brick|concrete trim|acoustic panels/i.test(name);
 // Older Blender batches have numbered materials. Accept them only on solid navigation boundaries.
 if(!architectural&&(!/Material_\d+/i.test(name)||valid(point.x-.08*normal.x,point.z-.08*normal.z)))return null;
 const wall={x:point.x,y:point.y,z:point.z,nx:normal.x,nz:normal.z};
 if(!withinWallReach(wall,location.x,floor,location.z))return null;
 // Check that the four corners of the folded slip have backing at the same depth.
 // This keeps a slip from extending across an open door or beyond a wall edge.
 const tangent=new THREE.Vector3(normal.z,0,-normal.x);
 ray.far=.075;ray.ray.direction.copy(normal).negate();
 for(const dx of [-.20,.20])for(const dy of [-.13,.13]){
  ray.ray.origin.copy(point).addScaledVector(tangent,dx).addScaledVector(normal,.05);
  ray.ray.origin.y+=dy;
  const corner=first();if(!corner||Math.abs(corner.distance-.05)>.015)return null;
 }
 return wall;
}
