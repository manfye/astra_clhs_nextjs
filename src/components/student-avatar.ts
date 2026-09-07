import * as THREE from 'three';
import {workshop} from './interiors';

/** First-person body, visible only to mirror cameras on layer 1. */
export function makeStudentAvatar(){
 const root=new THREE.Group();root.name='Student mirror reflection';
 const {box,mesh}=workshop(root),skin='#bd8c69',white='#f5f4eb',green='#365d40';
 // White short-sleeved shirt, collar, pocket and buttons.
 box(.43,.47,.24,0,1.22,0,white);
 box(.19,.07,.2,0,1.48,0,skin);
 for(const side of [-1,1]){
  const collar=box(.12,.09,.025,side*.065,1.43,.137,'#deded4');collar.rotation.z=side*.35;
  box(.12,.11,.02,side===1?.12:-.12,1.27,.135,side===1?white:white);
 }
 for(const y of [1.35,1.25,1.15])mesh(new THREE.SphereGeometry(.012,8,6),'#b6b9ae',0,y,.14);
 box(.42,.045,.25,0,.98,0,'#303d30');box(.045,.035,.02,0,.98,.14,'#a4a595');
 // Green shorts, bare lower legs, white socks and black school shoes.
 box(.42,.2,.25,0,.86,0,green);
 const legs:THREE.Group[]=[],arms:THREE.Group[]=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.115,.84,0);root.add(leg);legs.push(leg);
  box(.19,.24,.24,0,-.08,0,green,leg);
  mesh(new THREE.CylinderGeometry(.063,.055,.38,12),skin,0,-.38,0,leg);
  mesh(new THREE.CylinderGeometry(.06,.06,.15,12),white,0,-.64,0,leg);
  box(.14,.11,.26,0,-.785,.06,'#303835',leg);
  const arm=new THREE.Group();arm.position.set(side*.27,1.39,0);root.add(arm);arms.push(arm);
  box(.15,.22,.22,0,-.08,0,white,arm);
  mesh(new THREE.CylinderGeometry(.052,.043,.32,12),skin,0,-.34,0,arm);
  mesh(new THREE.SphereGeometry(.055,12,10),skin,0,-.52,0,arm);
 }
 mesh(new THREE.SphereGeometry(.15,24,20),skin,0,1.65,0).scale.set(.86,1.1,.9);
 const hair=mesh(new THREE.SphereGeometry(.155,24,16,0,Math.PI*2,0,Math.PI*.53),'#292d28',0,1.68,0);hair.scale.set(.89,1,.92);
 for(const side of [-1,1]){
  mesh(new THREE.SphereGeometry(.011,10,8),'#31332e',side*.05,1.67,.125);
  mesh(new THREE.SphereGeometry(.026,12,8),skin,side*.132,1.65,0);
 }
 mesh(new THREE.SphereGeometry(.023,12,8),skin,0,1.635,.139);
 box(.045,.008,.01,0,1.59,.124,'#865d46');
 root.traverse(o=>o.layers.set(1));root.visible=false;
 const previous=new THREE.Vector3();let phase=0,wasVisible=false;
 return {root,update(camera:THREE.Camera,active:boolean,dt:number){
  root.visible=active;
  if(!active){wasVisible=false;return;}
  const distance=wasVisible?Math.min(previous.distanceTo(camera.position),.3):0;
  phase+=distance*7;const stride=distance>.001?Math.min(.32,distance/Math.max(dt,.001)*.07):0;
  legs.forEach((leg,i)=>leg.rotation.x=Math.sin(phase+i*Math.PI)*stride);
  arms.forEach((arm,i)=>arm.rotation.x=-Math.sin(phase+i*Math.PI)*stride*.7);
  root.position.copy(camera.position);root.position.y-=1.68;
  const forward=new THREE.Vector3();camera.getWorldDirection(forward);root.rotation.y=Math.atan2(forward.x,forward.z);
  previous.copy(camera.position);wasVisible=true;
 }};
}
