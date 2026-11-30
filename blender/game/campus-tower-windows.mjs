import * as THREE from 'three';
import {towerWindows as study,inscriptionPier as pier} from '../../data/clock-crown-study.mjs';
import {subtractGeometryBox} from './geometry-cutout.mjs';

/** Shallow window reveals, not reconstructed rooms or surveyed openings. */
export function refineTowerWindows(root){
 root.updateMatrixWorld(true);
 const cuts=study.xs.flatMap(x=>study.ys.map(y=>new THREE.Box3(new THREE.Vector3(x-study.width/2,y-study.height/2,study.frontZ-.25),new THREE.Vector3(x+study.width/2,y+study.height/2,study.recessZ+.05))));
 const retired=new Set();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;
  for(const cut of cuts){
   o.geometry.computeBoundingBox();
   if(!o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(cut))continue;
   const next=subtractGeometryBox(o.geometry,o.matrixWorld,cut);
   if(next){retired.add(o.geometry);o.geometry=next;}
  }
 });
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const geometry of retired)if(!retained.has(geometry))geometry.dispose();
 const group=new THREE.Group();group.name='Clock tower / recessed divided windows';
 const plaster=new THREE.MeshStandardMaterial({color:'#e8e6d9',roughness:.86});
 plaster.name='Photo study / tower reveal plaster';
 const frame=new THREE.MeshStandardMaterial({color:'#344c3f',roughness:.65,metalness:.08});
 const glass=new THREE.MeshStandardMaterial({color:'#36564c',roughness:.30,metalness:.18});
 const upperGlass=new THREE.MeshStandardMaterial({color:'#1d2c29',roughness:.35,metalness:.14});
 const batches=new Map();
 function box(name,material,w,h,d,x,y,z){
  if(!batches.has(name))batches.set(name,{material,size:[w,h,d],matrices:[]});
  batches.get(name).matrices.push(new THREE.Matrix4().makeTranslation(x,y,z));
 }
 const spine=new THREE.Mesh(new THREE.BoxGeometry(pier.width,pier.top-pier.bottom,pier.backZ-pier.frontZ),plaster);
 spine.name='Tower / school-name pier';spine.position.set(pier.x,(pier.top+pier.bottom)/2,(pier.frontZ+pier.backZ)/2);
 spine.castShadow=spine.receiveShadow=true;group.add(spine);
 const depth=study.recessZ-study.frontZ;
 for(const x of study.xs)for(const y of study.ys){
  const upper=y===14;
  box(upper?'upper dark glazing':'lower green glazing',upper?upperGlass:glass,study.width,study.height,.04,x,y,study.recessZ);
  for(const side of [-1,1]){
   box('plaster side reveals',plaster,.075,study.height+.15,depth,x+side*(study.width/2+.0375),y,study.frontZ+depth/2);
   box('plaster heads and sills',plaster,study.width+.15,.075,depth+.08,x,y+side*(study.height/2+.0375),study.frontZ+depth/2-.04);
  }
  for(const dx of [-study.width/2,0,study.width/2])box('vertical steel frames',frame,.04,study.height,.06,x+dx,y,study.recessZ-.045);
  const rows=upper?6:4;
  for(let row=0;row<=rows;row++)box('horizontal steel frames',frame,study.width,.035,.06,x,y-study.height/2+row*study.height/rows,study.recessZ-.045);
 }
 for(const [name,b] of batches){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...b.size),b.material,b.matrices.length);
  b.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
 root.add(group);return group;
}
