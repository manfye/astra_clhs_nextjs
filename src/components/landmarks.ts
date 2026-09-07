import {makeFrontage} from './frontage';
import * as THREE from 'three';
import {workshop} from './interiors';
import {court} from './site-layout';

/** Geometry interpreted from official façade photo and dated 2020 court photos. */
export function makeLandmarks(){
 const root=new THREE.Group();root.add(makeFrontage());
 const facade=new THREE.Group();facade.position.set(7,0,-105.2);facade.rotation.y=Math.PI;root.add(facade);
 const f=workshop(facade);
 f.box(8,14.5,5,0,11.15,0,'#eeeade');for(const x of [-3.3,3.3])f.box(1.4,3.5,5,x,2.15,0,'#eeeade');f.box(5.8,2.1,5.2,0,19.45,0,'#f1eee3');
 f.box(6.1,.18,5.5,0,20.55,0,'#cecbbc');
 for(const x of [-4,4]){f.box(.5,15.5,5.5,x,8.2,.1,'#faf5e7');f.box(.75,.3,5.7,x,16,.1,'#dedccf');}
 for(const x of [-2.85,2.85])for(const y of [7,10.8,14]){f.box(1.1,2,.12,x,y,2.58,'#32594c');f.box(.045,2,.18,x,y,2.62,'#c6d1bf');f.box(1.1,.05,.18,x,y,2.62,'#c6d1bf');}
 // Individually placed characters preserve the vertical lettering in the official photo.
 for(const [i,char] of [...'鍾靈中學'].entries())f.text(char,1.3,1.35,0,14.2-i*1.8,2.72,'#253c32','#eeeade');
 for(let x=-1.8;x<=1.8;x+=.6)f.box(.13,1.3,.1,x,16.15,2.63,'#647163');
 const clockCanvas=document.createElement('canvas');clockCanvas.width=512;clockCanvas.height=512;const ctx=clockCanvas.getContext('2d')!;ctx.fillStyle='#303830';ctx.beginPath();ctx.arc(256,256,246,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e9e7d9';ctx.lineWidth=5;ctx.beginPath();ctx.arc(256,256,233,0,Math.PI*2);ctx.stroke();ctx.font='bold 43px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f1eddf';for(let i=1;i<=12;i++){const a=i*Math.PI/6;ctx.fillText(String(i),256+Math.sin(a)*186,256-Math.cos(a)*186);}ctx.strokeStyle='#f0eddd';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(256,256);ctx.lineTo(170,204);ctx.moveTo(256,256);ctx.lineTo(313,145);ctx.stroke();
 const clockTexture=new THREE.CanvasTexture(clockCanvas);clockTexture.colorSpace=THREE.SRGBColorSpace;const clock=new THREE.Mesh(new THREE.CircleGeometry(1.22,64),new THREE.MeshStandardMaterial({map:clockTexture,roughness:.65}));clock.position.set(0,18.5,2.72);facade.add(clock);
 for(const x of [-3.45,3.45]){f.mesh(new THREE.CylinderGeometry(.2,.43,.5,24),'#bb933c',x,18.1,2.94);f.box(.07,.3,.12,x,18.52,2.92,'#82704b');}
 f.box(9,.4,7,0,4.5,1,'#eeeadd');f.text('CHUNG LING HIGH SCHOOL',8,.8,0,4.65,4.6,'#675525','#ede8d7');
 f.box(5.1,.35,.3,0,3.95,2.8,'#777d70');f.box(5,.08,5,0,.4,.2,'#b9b4a3');
 const sports=new THREE.Group();sports.position.set(court.x,0,court.z);sports.rotation.y=court.angle;root.add(sports);const s=workshop(sports);
 s.box(court.width,.12,court.depth,0,.3,0,'#657d90');
 for(const cz of [-9,9]){
  s.box(28,.025,15,0,.38,cz,'#a16f60');s.box(27,.026,14,0,.4,cz,'#738b9b');
  for(const x of [-13.5,13.5]){s.box(5.8,.02,4.8,x+(x<0?2.9:-2.9),.425,cz,'#a46c5d');s.box(.055,.025,14,x,.45,cz,'#e6e3d2');}
  for(const z of [cz-7,cz+7])s.box(27,.025,.055,0,.45,z,'#e6e3d2');s.box(.055,.025,14,0,.45,cz,'#e6e3d2');
  const circle=s.mesh(new THREE.TorusGeometry(1.8,.025,5,64),'#e6e3d2',0,.46,cz);circle.rotation.x=Math.PI/2;
  for(const x of [-15.6,15.6]){s.box(.24,4.1,.24,x,2.4,cz,'#b7b9af');s.box(.44,1.7,.44,x,1.25,cz,'#334c61');const hx=x+(x<0?1.9:-1.9);s.box(2,.12,.12,(x+hx)/2,3.45,cz,'#9eaaa1');
   const glass=s.box(.075,1.1,1.8,hx,3.5,cz,'#b6c9c7');(glass.material as THREE.MeshStandardMaterial).transparent=true;(glass.material as THREE.MeshStandardMaterial).opacity=.55;
   for(const dz of [-.9,.9])s.box(.1,1.2,.045,hx,3.5,cz+dz,'#e5e5d5');for(const y of [2.95,4.05])s.box(.1,.045,1.85,hx,y,cz,'#e5e5d5');
   const rimX=hx+(x<0?.36:-.36);const rim=s.mesh(new THREE.TorusGeometry(.23,.027,8,32),'#ba6945',rimX,3.05,cz);rim.rotation.x=Math.PI/2;
   for(let i=0;i<10;i++){const a=i*Math.PI/5;s.tube([new THREE.Vector3(rimX+.23*Math.cos(a),3.05,cz+.23*Math.sin(a)),new THREE.Vector3(rimX+.13*Math.cos(a),2.62,cz+.13*Math.sin(a))],.007,'#dfdfce');}
  }
 }
 for(let x=-22;x<=22;x+=8.8){for(const z of [-18,18]){s.box(.34,8.6,.34,x,4.7,z,'#a8aba0');s.box(.66,1.3,.66,x,1,z,'#d4d0bf');}
  const pts=[new THREE.Vector3(x,9,-19),new THREE.Vector3(x,11.4,0),new THREE.Vector3(x,9,19)];s.tube(pts,.085,'#8d968c');s.box(.12,.12,38,x,8.8,0,'#92998e');for(let z=-17;z<=15;z+=4){s.tube([new THREE.Vector3(x,8.8,z),new THREE.Vector3(x,11.4-Math.abs(z+2)/19*2.4,z+2)],.045,'#8e968a');}
 }
 for(const sign of [-1,1]){const roof=s.box(47,.14,19.2,0,10.2,sign*9.5,'#999e95');roof.rotation.x=sign*Math.atan2(2.4,19);}
 for(let x=-23;x<=23;x+=.65){for(const sign of [-1,1]){const rib=s.box(.035,.04,19.2,x,10.29,sign*9.5,'#c0c1b5');rib.rotation.x=sign*Math.atan2(2.4,19);}}
 for(const z of [-18.8,18.8])s.box(47,.25,.25,0,8.95,z,'#8a9487');
 return {root,sports};
}
