import * as THREE from 'three';
import {workshop} from './interiors';

/** User's front-gate photograph. Local +Z faces the street; placement is supplied separately. */
export function makeFrontGate(){
 const root=new THREE.Group();root.name='Photo-inspired Chung Ling front gate';
 const {box,tube,text}=workshop(root);
 const stone='#999b96',edge='#b3b5ad',shadow='#7c807b';
 // Main vehicle opening and two smaller pedestrian bays.
 for(const x of [-9,-5.5,5.5,9]){
  box(1.25,.35,1.5,x,.175,0,edge);
  box(.95,5.6,1.05,x,3.15,0,stone);
  box(1.2,.22,1.35,x,5.65,0,edge);
  box(1.4,.28,1.5,x,5.94,0,stone);
  for(let n=-3;n<=3;n++)box(.055,4.65,.045,x+n*.11,2.95,.548,shadow);
  for(let n=-3;n<=3;n++)box(.08,.2,.08,x+n*.16,5.93,.78,edge);
  box(1.12,.15,1.22,x,.5,0,edge);
 }
 box(12.4,1.65,1.45,0,6.65,0,stone);
 box(13.1,.22,1.85,0,7.59,0,edge);
 box(13,.14,1.95,0,7.79,0,stone);
 box(12.6,.12,1.62,0,5.86,0,shadow);
 // The traditional school name reads right-to-left on the original gate.
 text('學  中  靈  鍾',7.5,.85,0,6.82,.741,'#444b4b',stone);
 text('CHUNG LING HIGH SCHOOL',9.3,.5,0,6.16,.744,'#ad4147',stone);
 for(const side of [-1,1]){
  box(4.5,.85,1.3,side*7.6,5.5,0,stone);
  box(4.8,.18,1.75,side*7.6,6.02,0,edge);
  // Parked-open black-and-gold sliding leaves keep the centre clear.
  box(.12,2.5,4,side*5.12,1.35,-2.6,'#343d39');
  for(let z=-4.4;z<=-.8;z+=.4)box(.16,2.4,.06,side*5.02,1.35,z,'#baa04d');
  box(.18,2.45,.75,side*5.01,1.35,-2.6,'#d6ad42');
  // Low balustrades outside the pedestrian openings.
  box(4.2,.2,.65,side*11.7,.35,0,stone);
  box(4.2,.18,.65,side*11.7,1.8,0,edge);
  for(let x=10;x<13.7;x+=.55){
   box(.18,1.25,.22,side*x,1.02,0,stone);
   box(.28,.25,.3,side*x,.8,0,edge);
  }
  tube([new THREE.Vector3(side*5.25,5.9,.8),new THREE.Vector3(side*5.25,5.35,1),new THREE.Vector3(side*5.25,3.8,1)],.04,shadow);
  const lamp=box(.24,.18,.5,side*5.2,6.4,.95,'#dddcd0');lamp.rotation.x=-.3;
 }
 return root;
}
