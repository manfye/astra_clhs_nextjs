import * as THREE from 'three';
import {inscriptionPier} from '../../data/clock-crown-study.mjs';
import {frontagePoles} from './campus-photo-layout.mjs';

// Visual corrections from inspected photos; dimensions remain approximate.
// See data/references/online/2026-09-23-photo-passes.md.
export function refinePhotoClock(root){
 root.updateMatrixWorld(true);
 const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
 root.traverse(mesh=>{
  if(!mesh.isMesh||Array.isArray(mesh.material))return;
  const material=mesh.material;
  if(material.name==='Game / Clock / ivory enamel'){
   material.color.set('#bcb9ad');material.roughness=.65;material.metalness=0;
  }
  if(material.name==='Game / Clock / aged copper rim'){
   material.color.set('#6b5140');material.roughness=.55;material.metalness=.28;
  }
  if(material.name!=='Game / Clock / dark bronze hands and numerals')return;
  // These four raised Blender glyphs share a batch with the clock hands.
  // Scale each uniformly about its own centre so its bevels retain their shape.
  const position=mesh.geometry.getAttribute('position');
  inverse.copy(mesh.matrixWorld).invert();
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
   const row=Math.round((14-point.y)/1.8),centre=14-row*1.8;
   if(row<0||row>3||Math.abs(point.y-centre)>.4||Math.abs(point.x-7)>.4||Math.abs(point.z+107.78)>.045)continue;
   point.x=7+(point.x-7)*1.85;
   point.y=13-row*2.13+(point.y-centre)*1.85;
   point.z=inscriptionPier.frontZ+.006+(point.z+107.755)*1.85;
   point.applyMatrix4(inverse);position.setXYZ(i,point.x,point.y,point.z);
  }
  position.needsUpdate=true;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 });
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
 // Original dial artwork. The official frontage image shows a light centre,
 // a dark chapter ring with pale hour panels, and dark raised hands.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.fillStyle='#302c29';ctx.fillRect(0,0,512,512);
 ctx.translate(256,256);
 ctx.fillStyle='#c3c1b8';ctx.beginPath();ctx.arc(0,0,143,0,Math.PI*2);ctx.fill();
 const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='20px Georgia, serif';
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6-Math.PI/2;
  ctx.beginPath();ctx.arc(0,0,225,angle-.218,angle+.218);
  ctx.arc(0,0,165,angle+.218,angle-.218,true);ctx.closePath();
  ctx.fillStyle='#d7d4c9';ctx.fill();
  ctx.save();ctx.translate(195*Math.cos(angle),195*Math.sin(angle));ctx.rotate(i*Math.PI/6);
  ctx.fillStyle='#52483f';ctx.fillText(hours[i],0,0);ctx.restore();
 }
 ctx.lineWidth=3;ctx.strokeStyle='#8c8170';ctx.beginPath();ctx.arc(0,0,240,0,Math.PI*2);ctx.stroke();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const dial=new THREE.Mesh(new THREE.CircleGeometry(1.205,64),new THREE.MeshStandardMaterial({map:texture,roughness:.8,metalness:0}));
 dial.name='Photo study / two-tone clock dial';dial.position.set(7,18.5,-108.025);dial.rotation.y=Math.PI;root.add(dial);return dial;
}
