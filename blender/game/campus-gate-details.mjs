import * as THREE from 'three';

export function hideSolidGateLeaves(root){
 const materials=new Set(['355','356','485'].map(id=>`Game / Material_${id}`));
 const limit=new THREE.Box3(new THREE.Vector3(-53.21,.49,-214.41),new THREE.Vector3(-42.79,3.01,-210.39));
 root.updateMatrixWorld(true);let hidden=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||!materials.has(mesh.material?.name))return;
  mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  if(limit.containsBox(bounds)){mesh.visible=false;hidden++;}
 });return hidden;
}

function plaqueTexture(kind){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.fillStyle=kind==='exit'?'#235098':'#efbc38';ctx.fillRect(0,0,256,320);
 ctx.strokeStyle=kind==='exit'?'#e5e7e0':'#202823';ctx.lineWidth=7;ctx.strokeRect(7,7,242,306);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=kind==='exit'?'#f3f2e8':'#202823';
 if(kind==='exit'){
  for(const [text,y,size] of [['出口',72,65],['KELUAR',164,44],['EXIT',244,49]]){ctx.font=`600 ${size}px Arial, sans-serif`;ctx.fillText(text,128,y);}
 }else{ctx.font='bold 220px Arial, sans-serif';ctx.fillText('B',128,175);}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

/** 2022 photo-informed details. Parked-open leaf positions remain interpretive. */
export function addGateDetails(root,makeTexture=plaqueTexture){
 const group=new THREE.Group();group.name='Photo study / main gate metalwork and plaques';
 const iron=new THREE.MeshStandardMaterial({color:'#27332e',roughness:.72,metalness:.35});
 const brass=new THREE.MeshStandardMaterial({color:'#bfa259',roughness:.58,metalness:.35});
 const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(.055,2.42,.055),iron,42),matrix=new THREE.Matrix4();let index=0;
 const box=(size,position,material)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...position);group.add(m);return m;};
 for(const side of [-1,1]){
  const x=-48+side*5.12;
  for(let j=0;j<=20;j++)bars.setMatrixAt(index++,matrix.makeTranslation(x,1.75,-214.4+j*.2));
  for(const y of [.54,2.96])box([.07,.08,4.08],[x,y,-212.4],iron);
  const band=box([.075,.30,3.9],[x-side*.035,1.72,-212.4],brass);band.rotation.x=.39;
 }
 bars.instanceMatrix.needsUpdate=true;bars.computeBoundingSphere();group.add(bars);
 for(const [kind,x,y,w,h] of [['exit',-42.5,2.8,.62,.8],['b',-53.5,2.8,.55,.68]]){
  const texture=makeTexture(kind);if(!texture)continue;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:texture,roughness:.8}));
  sign.name=`Gate plaque / ${kind}`;sign.position.set(x,y,-215.58);sign.rotation.y=Math.PI;group.add(sign);
 }
 const noEntry=new THREE.Mesh(new THREE.CircleGeometry(.38,40),new THREE.MeshStandardMaterial({color:'#b33431',roughness:.8}));
 noEntry.name='Gate / no-entry sign from exit-side photograph';noEntry.position.set(-42.5,3.73,-215.59);noEntry.rotation.y=Math.PI;group.add(noEntry);
 box([.56,.12,.018],[-42.5,3.73,-215.61],new THREE.MeshStandardMaterial({color:'#f0efdf',roughness:.8}));
 root.add(group);return group;
}
