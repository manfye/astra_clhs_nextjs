import * as THREE from 'three';

/** The first view: the school front seen from above the field. */
export const openingView={position:[38,28,-204],target:[22,19,-105]};
const farAway=[430,300,-690],seconds=4.6;

/** Tall screens centre the clock tower and step back so the trees beside it still fit. */
export function openingPose(aspect){
 const target=new THREE.Vector3(...openingView.target),back=new THREE.Vector3(...openingView.position).sub(target);
 if(aspect<.8)target.x=9;
 return {target,position:back.multiplyScalar(aspect<.8?1.45:1).add(target)};
}

/** Glide from far over the town to the school front. `step` returns false once it has landed. */
export function createArrival({camera,controls,aspect}){
 const end=openingPose(aspect),from=new THREE.Vector3(...farAway);
 const focusFrom=new THREE.Vector3(0,6,-20),focus=new THREE.Vector3(),offset=new THREE.Vector3();
 const a=new THREE.Spherical().setFromVector3(from.clone().sub(focusFrom)),b=new THREE.Spherical().setFromVector3(end.position.clone().sub(end.target)),s=new THREE.Spherical();
 let turn=b.theta-a.theta;turn=Math.atan2(Math.sin(turn),Math.cos(turn));
 let time=0;
 function place(t){
  // Distance shrinks by an even ratio, so the approach neither lurches nor crawls.
  const e=t*t*t*(t*(t*6-15)+10);
  s.set(a.radius*(b.radius/a.radius)**e,a.phi+(b.phi-a.phi)*e,a.theta+turn*e);
  focus.lerpVectors(focusFrom,end.target,e);
  camera.position.copy(offset.setFromSpherical(s)).add(focus);controls.target.copy(focus);camera.lookAt(focus);
 }
 place(0);
 return {step(dt){time+=dt;place(Math.min(1,time/seconds));return time<seconds;}};
}
