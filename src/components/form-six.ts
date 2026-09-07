import * as THREE from 'three';
import {workshop} from './interiors';
import {form6,parking,parkedCars} from './site-layout';

/** Adds detail to the existing mapped T footprint, preserving its solid interior. */
export function makeFormSix(){
 const root=new THREE.Group();root.name='Form 6 block and car park';
 const block=new THREE.Group();block.position.set(form6.x,0,form6.z);block.rotation.y=form6.angle;root.add(block);
 const b=workshop(block);
 // Covered ground-floor corridor along the eastern face of the long wing.
 b.box(3.4,.12,42,7.65,.38,0,'#c8c3b3');b.box(3.6,.23,43,7.7,3.7,0,'#e7dfcb');
 for(const z of [-18,-12,-6,0,6,12,18]){
  b.box(.42,3.2,.42,9,2,z,'#d2ad52');b.box(.6,.16,.6,9,.5,z,'#a8a795');
  for(const y of [3.1,6.9])b.box(.9,.12,2.3,6.15,y,z,'#e9e3cf');
 }
 b.box(.2,.35,43,9.45,3.73,0,'#a69060');
 for(const z of [-20,20])b.box(.12,3.3,.12,9.45,2,z,'#879285');
 const sign=b.text('FORM 6 · TINGKATAN ENAM',14,1.05,6.5,4.55,0,'#375144','#eee8d2');sign.rotation.y=Math.PI/2;
 for(const z of [-15,-3,9]){b.box(.1,2.3,1.15,6.15,1.6,z,'#53685e');b.box(.12,.07,.12,6.23,1.55,z+.4,'#c1b07a');}
 // Asphalt, two rows of bays and an unobstructed central driving/walking aisle.
 const lot=new THREE.Group();lot.position.set(parking.x,0,parking.z);lot.rotation.y=parking.angle;root.add(lot);const p=workshop(lot);
 p.box(parking.width,.1,parking.depth,0,.32,0,'#747b78');
 for(const x of [-12.6,12.6])p.box(.25,.18,38,x,.39,0,'#bdbbab');
 for(const side of [-1,1]){
  p.box(.08,.025,36,side*5.5,.385,0,'#e2dfc9');
  for(let z=-18;z<=18;z+=4){p.box(6.1,.025,.085,side*8.5,.385,z,'#e2dfc9');}
  for(let z=-16;z<=16;z+=4)p.box(.2,.1,1.8,side*11.2,.42,z,'#b3ab89');
 }
 for(const z of [-12,0,12]){p.box(.11,.025,3,0,.39,z,'#e4dfbb');for(const side of [-1,1]){const arrow=p.box(.1,.025,1.3,side*.38,.39,z-1,'#e4dfbb');arrow.rotation.y=side*-.65;}}
 for(const car of parkedCars){
  const vehicle=new THREE.Group();vehicle.position.set(car.x,0,car.z);lot.add(vehicle);const v=workshop(vehicle);
  v.box(4.2,.65,1.8,0,.95,0,car.color);v.box(2.35,.65,1.65,-.15,1.55,0,car.color);
  for(const z of [-.84,.84]){v.box(1.94,.44,.025,-.15,1.56,z,'#344b51');v.box(.08,.49,.035,-.05,1.56,z,car.color);}
  for(const x of [-1.34,1.05])v.box(.035,.43,1.5,x,1.54,0,'#425d61');
  for(const x of [-1.3,1.3])for(const z of [-.91,.91]){const wheel=v.mesh(new THREE.CylinderGeometry(.36,.36,.18,16),'#303331',x,.65,z);wheel.rotation.x=Math.PI/2;const hub=v.mesh(new THREE.CylinderGeometry(.18,.18,.19,12),'#a6aaa3',x,.65,z);hub.rotation.x=Math.PI/2;}
  for(const z of [-.61,.61]){v.box(.04,.16,.35,2.12,.95,z,'#eee6bb');v.box(.04,.17,.35,-2.12,.95,z,'#a94b3e');}
 }
 p.box(.12,2.4,.12,11,1.55,18,'#747f75');p.text('P',.8,.85,11,2.5,18.1,'#f3eee0','#3d665b');
 return root;
}
