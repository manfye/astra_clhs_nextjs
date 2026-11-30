import * as THREE from 'three';
import {disposeObject} from './campus-resources.mjs';

// The pulse can attach only to a living jelly. The wave curls into its lantern.
export function createJellyPulse(){
 const root=new THREE.Group(),start=new THREE.Vector3(),end=new THREE.Vector3();
 const direction=new THREE.Vector3(),toJelly=new THREE.Vector3();
 const glow=new THREE.MeshBasicMaterial({color:0xaeffda,toneMapped:false});
 const pearl=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,1),glow);
 const loop=new THREE.Mesh(new THREE.TorusGeometry(.38,.044,6,30),glow);
 root.add(pearl,loop);root.visible=false;
 let age=Infinity;
 function aim(actors,camera,clear){
  camera.getWorldDirection(direction);
  let best=null,bestRank=-Infinity;
  for(const jelly of actors){
   if(jelly.poppedAt!==undefined)continue;
   toJelly.set(jelly.x,jelly.y+1.30*jelly.scale,jelly.z).sub(camera.position);
   const distance=toJelly.length();if(distance<=0||distance>21)continue;
   const alignment=toJelly.dot(direction)/distance;
   if(alignment<.97)continue;
   const rank=alignment-distance*.0007;
   if(rank>bestRank&&clear(jelly)){best=jelly;bestRank=rank;}
  }
  return best;
 }
 function play(camera,target){
  age=0;root.visible=true;pearl.visible=true;loop.visible=false;
  start.set(.20,-.14,-.48).applyQuaternion(camera.quaternion).add(camera.position);
  if(target)end.set(target.x,target.y+1.3*target.scale,target.z);
  else end.set(0,0,-1.05).applyQuaternion(camera.quaternion).add(camera.position);
  pearl.position.copy(start);loop.position.copy(end);loop.quaternion.copy(camera.quaternion);
 }
 function update(dt){
  if(!root.visible)return;
  age+=dt;const t=Math.min(1,age/.16);
  pearl.position.lerpVectors(start,end,t);pearl.position.y+=Math.sin(t*Math.PI)*.18;
  pearl.visible=t<1;loop.visible=t===1;
  loop.scale.setScalar(.35+Math.max(0,age-.16)*4);
  if(age>=.40)root.visible=false;
 }
 return {root,aim,play,update,reset(){root.visible=false;},dispose(){disposeObject(root);}};
}
