import * as THREE from 'three';
import {workshop} from './interiors';

/** Yew occupies an existing desk/chair; coordinates are relative to its desktop centre. */
export function makeSleepingStudent(){
 const root=new THREE.Group();root.name='Yew taking a nap';
 const {box,mesh}=workshop(root),white='#f2f1e9',green='#365e40',skin='#ba8968';
 const limb=(a:THREE.Vector3,b:THREE.Vector3,r:number,color:string)=>{
  const m=mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),12),color);
  m.position.copy(a).add(b).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return m;
 };
 // Hips rest on the blue chair at z=.65, with bent knees under the desk.
 box(.38,.18,.26,0,.54,.65,green);
 for(const side of [-1,1]){
  limb(new THREE.Vector3(side*.11,.56,.62),new THREE.Vector3(side*.11,.5,.26),.085,green);
  limb(new THREE.Vector3(side*.11,.47,.24),new THREE.Vector3(side*.11,.13,.22),.05,skin);
  limb(new THREE.Vector3(side*.11,.17,.22),new THREE.Vector3(side*.11,.07,.22),.052,white);
  box(.13,.09,.24,side*.11,.045,.15,'#303932');
 }
 const torso=box(.4,.38,.23,0,.75,.42,white);torso.rotation.x=-.85;
 // Short sleeves and folded forearms lie above the .78 m desktop.
 for(const side of [-1,1]){
  limb(new THREE.Vector3(side*.21,.88,.26),new THREE.Vector3(side*.28,.86,.08),.075,white);
  limb(new THREE.Vector3(side*.28,.855,.06),new THREE.Vector3(-side*.07,.855,-.07),.05,skin);
  mesh(new THREE.SphereGeometry(.053,12,10),skin,-side*.07,.86,-.07);
 }
 const head=new THREE.Group();head.position.set(0,1.005,-.04);head.rotation.x=-Math.PI/2;root.add(head);
 const h=workshop(head);
 h.mesh(new THREE.SphereGeometry(.143,24,20),skin).scale.set(.92,1.08,.94);
 const hair=h.mesh(new THREE.SphereGeometry(.148,24,16,0,Math.PI*2,0,Math.PI*.58),'#2f322b',0,.025,0);hair.scale.set(.94,1,.97);
 for(const side of [-1,1]){
  h.box(.035,.007,.008,side*.046,.012,-.126,'#634936'); // Closed eyes, facing the folded arms.
  h.mesh(new THREE.SphereGeometry(.025,12,8),skin,side*.132,0,0);
 }
 const textures:THREE.CanvasTexture[]=[],materials:THREE.SpriteMaterial[]=[];
 function label(word:string,size:number,color:string){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const ctx=c.getContext('2d')!;ctx.font='600 66px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=9;ctx.strokeStyle='#f5f3e8';ctx.strokeText(word,128,64);ctx.fillStyle=color;ctx.fillText(word,128,64);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;textures.push(map);
  const material=new THREE.SpriteMaterial({map,transparent:true,depthWrite:false});materials.push(material);
  const sprite=new THREE.Sprite(material);sprite.scale.set(size,size*.5,1);root.add(sprite);return sprite;
 }
 const name=label('Yew',.65,'#304c39');name.position.set(0,1.55,.35);
 const snores=[label('z',.28,'#516776'),label('z',.34,'#516776'),label('Z',.42,'#516776')];
 let time=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 return {root,update(dt:number){
  time+=dt;
  snores.forEach((s,i)=>{const t=reduced.matches?i/3:(time*.3+i/3)%1;s.position.set(.16+t*.45,1.2+t*.85,-.08);s.material.opacity=reduced.matches?.8:Math.sin(Math.PI*t)*.9;});
 },dispose(){textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}
