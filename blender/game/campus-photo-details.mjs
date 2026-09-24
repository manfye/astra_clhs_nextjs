import * as THREE from 'three';
import {frontagePoles} from './campus-photo-layout.mjs';

// Visual corrections from inspected photos; dimensions remain approximate.
// See data/references/online/2026-09-23-photo-passes.md.
export function refinePhotoClock(root){
 root.updateMatrixWorld(true);
 const point=new THREE.Vector3(),light=new THREE.Color('#e8e6d9');
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;
  const material=o.material;
  if(material.name==='Game / Clock / ivory enamel'){
   material.color.set('#242d2b');material.roughness=.65;material.metalness=0;
  }
  if(material.name==='Game / Clock / aged copper rim'){
   material.color.set('#424741');material.roughness=.6;material.metalness=.18;
  }
  if(material.name!=='Game / Clock / dark bronze hands and numerals')return;
  // Export batches also contain the Chinese school lettering. Colour only
  // vertices within the clock dial, retaining the original lettering below.
  const position=o.geometry.getAttribute('position');
  const colours=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
   const dial=Math.hypot(point.x-7,point.y-18.5)<1.3&&Math.abs(point.z+108)<.3;
   (dial?light:material.color).toArray(colours,i*3);
  }
  o.geometry.setAttribute('color',new THREE.BufferAttribute(colours,3));
  // Retain the material object so shared resources remain disposed normally.
 });
 const seen=new Set();
 root.traverse(o=>{const m=o.material;if(m?.name==='Game / Clock / dark bronze hands and numerals'&&!seen.has(m)){
  seen.add(m);m.color.set('#ffffff');m.vertexColors=true;m.needsUpdate=true;
 }});
}

export function addPhotoWindowDivisions(root){
 // Existing openings already have three columns and two rows. Two slender
 // rails give the four-row rhythm visible in the official frontage photo.
 const material=new THREE.MeshStandardMaterial({color:'#304c3c',roughness:.65,metalness:.08});
 const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(3.60,.035,.045),material,24);
 rails.name='Photo study / front window intermediate rails';
 const matrix=new THREE.Matrix4();let index=0;
 for(const side of [-1,1])for(const offset of [6.4,11.6,16.8])for(const height of [6.05,9.85])for(const dy of [-.5125,.5125]){
  matrix.makeTranslation(7+side*offset,height+dy,-107.70);rails.setMatrixAt(index++,matrix);
 }
 rails.instanceMatrix.needsUpdate=true;rails.computeBoundingSphere();root.add(rails);
 return rails;
}

export function addPhotoFlagpoles(root){
 const group=new THREE.Group();group.name='Photo study / approximate entrance flagpoles';
 const metal=new THREE.MeshStandardMaterial({color:'#bfc2b8',metalness:.55,roughness:.42});
 const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.035,.055,1,8),metal,frontagePoles.length);
 const bases=new THREE.InstancedMesh(new THREE.BoxGeometry(.3,.12,.3),new THREE.MeshStandardMaterial({color:'#aaa99a',roughness:.9}),frontagePoles.length);
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion();
 frontagePoles.forEach((pole,i)=>{
  position.set(pole.x,.4+pole.height/2,pole.z);scale.set(1,pole.height,1);
  poles.setMatrixAt(i,matrix.compose(position,rotation,scale));
  bases.setMatrixAt(i,matrix.makeTranslation(pole.x,.46,pole.z));
 });
 for(const mesh of [poles,bases]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 root.add(group);return group;
}

export function addPhotoClockDial(root){
 // Original vector artwork, not a downloaded photograph. Larger numerals
 // reproduce the readable light-on-dark dial seen in the official reference.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.fillStyle='#242d2b';ctx.fillRect(0,0,512,512);
 ctx.fillStyle='#e8e6d9';ctx.font='bold 45px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const [i,text] of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].entries()){
  const angle=i*Math.PI/6;ctx.fillText(text,256+184*Math.sin(angle),256-184*Math.cos(angle));
 }
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30;ctx.save();ctx.translate(256+230*Math.sin(a),256-230*Math.cos(a));ctx.rotate(a);ctx.fillRect(-1,-(i%5?3:5),2,i%5?6:10);ctx.restore();
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const dial=new THREE.Mesh(new THREE.CircleGeometry(1.205,64),new THREE.MeshStandardMaterial({map:texture,roughness:.8,metalness:0}));
 dial.name='Photo study / legible dark clock dial';dial.position.set(7,18.5,-108.025);dial.rotation.y=Math.PI;root.add(dial);return dial;
}
