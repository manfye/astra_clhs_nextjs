import * as THREE from 'three';
import {workshop} from './interiors';
import {frontBarrierSegments} from './site-layout';

/** Interpretive front road connection and perimeter railing, with an open gateway. */
export function makeFrontBoundary(){
 const root=new THREE.Group();root.name='Front driveway and perimeter barrier';
 const {box,tube}=workshop(root);
 // A short entry apron meets the front drive; turn along it to the existing west drive.
 box(10,.08,8,-48,.43,-214,'#888d85');
 box(142,.08,6,7,.43,-212,'#888d85');
 box(7,.08,87,-62,.43,-169.5,'#888d85');
 box(19,.08,6,-56,.43,-128,'#888d85');box(6,.08,16,-50,.43,-121,'#888d85');
 // Secondary corner entrance, with sliding leaves parked along the railing.
 box(9,.08,11,66,.43,-216.5,'#888d85');
 for(const x of [61.5,70.5]){
  box(.85,.2,.85,x,.55,-215,'#b8b9ac');
  box(.65,2.8,.65,x,1.95,-215,'#a4a79e');
  box(.85,.16,.85,x,3.4,-215,'#cecfc0');
 }
 for(const x of [59.5,72.5]){
  for(const y of [.75,2.65])box(4,.09,.12,x,y,-214.5,'#445148');
  for(let dx=-1.9;dx<=1.9;dx+=.25)box(.045,1.9,.08,x+dx,1.7,-214.5,'#b9a358');
  box(.75,1.85,.1,x,1.7,-214.5,'#ceb15a');
 }
 // Broken centre marks make the route legible without painting onto the pitch.
 for(let x=-58;x<76;x+=8)box(3,.012,.09,x,.478,-212,'#e6dfb6');
 for(let z=-203;z<-132;z+=8)box(.09,.012,3,-62,.478,z,'#e6dfb6');
 // Low field-side kerb follows the road; the field remains accessible on foot.
 for(let x=-56;x<72;x+=2)box(1.9,.13,.22,x,.44,-208.8,x%4===0?'#d6b34e':'#656d63');
 for(const segment of frontBarrierSegments){
  const [ax,az,bx,bz]=segment,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  const point=(t:number,y:number)=>new THREE.Vector3(ax+dx*t,y,az+dz*t);
  const base=box(length,.25,.35,(ax+bx)/2,.52,(az+bz)/2,'#b6b6a7');base.rotation.y=-Math.atan2(dz,dx);
  const n=Math.ceil(length/2.5);
  for(let i=0;i<=n;i++){
   const p=point(i/n,.95);box(.2,1.3,.2,p.x,1.07,p.z,'#acafa0');
   const cap=box(.3,.12,.3,p.x,1.76,p.z,'#cecebc');cap.castShadow=true;
  }
  const bars=Math.ceil(length/.42);
  for(let i=0;i<=bars;i++){const p=point(i/bars,1);box(.035,.95,.035,p.x,1.12,p.z,'#c4ad62');}
  const wave:THREE.Vector3[]=[],lower:THREE.Vector3[]=[];
  for(let i=0;i<=Math.ceil(length*4);i++){
   const t=i/Math.ceil(length*4),y=1.63+.18*Math.sin(t*length*Math.PI/2.5);
   wave.push(point(t,y));lower.push(point(t,y-.28));
  }
  tube(wave,.055,'#d6be71');tube(lower,.045,'#a6c3bd');
 }
 return root;
}
