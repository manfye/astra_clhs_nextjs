import * as THREE from 'three';
import {cutMaterialBatches} from './geometry-cutout.mjs';
import {form6Walkway,walkwayPoint} from '../../data/form6-walkway-study.mjs';
import {form6RoofStudy,academicRoofStudies} from '../../data/campus-building-studies.mjs';

/** Upper-floor divisions on existing generic glazing; ground rooms/doors stay intact. */
export function addAcademicWindowDivisions(root){
 const group=new THREE.Group();group.name='Photo study / divided academic glazing';
 const material=new THREE.MeshStandardMaterial({color:'#6c827a',roughness:.72,metalness:.08}),vertical=[],horizontal=[];
 for(const wing of academicRoofStudies)for(let edge=0;edge<wing.points.length;edge++){
  const [ax,az]=wing.points[edge],[bx,bz]=wing.points[(edge+1)%wing.points.length],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  if(length<5)continue;
  const signedArea=wing.points.reduce((sum,p,i)=>{const q=wing.points[(i+1)%wing.points.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  const winding=Math.sign(signedArea)||1;
  const bays=Math.floor(length/3),ux=dx/length,uz=dz/length,nx=uz*winding,nz=-ux*winding,angle=-Math.atan2(dz,dx),rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
  for(let floor=1;floor<4;floor++)for(let bay=1;bay<bays;bay++){
   const x=ax+dx*bay/bays+nx*.13,z=az+dz*bay/bays+nz*.13,y=2+floor*3.8;
   for(const offset of [-.4,.4]){
    vertical.push(new THREE.Matrix4().compose(new THREE.Vector3(x+ux*offset,y,z+uz*offset),rotation,new THREE.Vector3(1,1,1)));
    horizontal.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y+offset,z),rotation,new THREE.Vector3(1,1,1)));
   }
  }
 }
 for(const [name,size,matrices] of [['Academic windows / fine vertical divisions',[.025,1.58,.035],vertical],['Academic windows / fine horizontal divisions',[1.58,.025,.035],horizontal]]){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
 root.add(group);return group;
}

// Match the original window row and project the three existing door stations
// onto the enclosing mapped wall. The rooms behind it remain a closed study.
export function form6FrontageBays(){
 const [a,b]=[form6RoofStudy.points.at(-1),form6RoofStudy.points[0]];
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),count=Math.floor(length/3);
 const angle=-Math.atan2(dz,dx),windows=[],doors=[],cuts=[];
 for(let bay=1;bay<count;bay++){
  const x=a[0]+dx*bay/count,z=a[1]+dz*bay/count,station=form6DoorStation(x,z);
  if(station===undefined){windows.push({x,z,angle});continue;}
  const original=walkwayPoint(6.15,station);
  const along=((original.x-a[0])*dx+(original.z-a[1])*dz)/(length*length);
  doors.push({x:a[0]+dx*along,z:a[1]+dz*along,angle});
  // The source pane and frame are isolated boxes, including their back faces.
  const halfX=(Math.abs(dx)*.90+Math.abs(dz)*.16)/length;
  const halfZ=(Math.abs(dz)*.90+Math.abs(dx)*.16)/length;
  cuts.push(new THREE.Box3(new THREE.Vector3(x-halfX,1.13,z-halfZ),new THREE.Vector3(x+halfX,2.87,z+halfZ)));
 }
 return {windows,doors,cuts};
}
function form6DoorStation(x,z){
 const localZ=(x-form6Walkway.x)*Math.sin(form6Walkway.angle)+(z-form6Walkway.z)*Math.cos(form6Walkway.angle);
 return [-15,-3,9].find(door=>Math.abs(localZ-door)<1.1);
}

/** Finer historical Form 6 grid fitted to existing modeled windows; no new rooms. */
export function addForm6WindowDivisions(root){
 const group=new THREE.Group();group.name='Photo study / Form 6 divided windows';
 const metal=new THREE.MeshStandardMaterial({name:'Photo study / Form 6 window frames',color:'#667b72',roughness:.68,metalness:.08});
 const layouts=new Map();
 function box(name,size,position,angle){
  if(!layouts.has(name))layouts.set(name,{size,matrices:[]});
  layouts.get(name).matrices.push(new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle),new THREE.Vector3(1,1,1)));
 }
 const points=form6RoofStudy.points;
 for(let edge=0;edge<points.length;edge++){
  const [ax,az]=points[edge],[bx,bz]=points[(edge+1)%points.length],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,nx=uz,nz=-ux;
  // Match the served GLB's generic 1.7 × 1.65 m panels and endpoint spacing.
  const bays=Math.floor(length/3),width=1.58,angle=-Math.atan2(dz,dx);
  if(edge===7){
   for(const height of [4.63,8.34]){
    box('Form 6 / fins and projecting floor bands',[length+.24,.25,1.14],
     [(ax+bx)/2+nx*.55,height,(az+bz)/2+nz*.55],angle);
   }
  }
  if(edge===7)for(let bay=0;bay<=bays;bay++){
   const t=(bay===0?0:bay===bays?1:(bay-.5)/bays);
   box('Form 6 / upper frontage fins',[.26,4.4,1.16],[ax+dx*t+nx*.56,6.7,az+dz*t+nz*.56],angle);
  }
  for(let floor=0;floor<2;floor++)for(let bay=1;bay<bays;bay++){
   const t=bay/bays,wallX=ax+dx*t,wallZ=az+dz*t;
   if(edge===7&&floor===0&&form6DoorStation(wallX,wallZ)!==undefined)continue;
   const x=wallX+nx*.15,z=wallZ+nz*.15,y=2+floor*3.8;
   for(const offset of [-.4,.4])box('Form 6 / intermediate vertical divisions',[.025,1.58,.035],[x+ux*offset,y,z+uz*offset],angle);
   for(const offset of [-.4,.4])box('Form 6 / horizontal divisions',[width,.025,.035],[x,y+offset,z],angle);
  }
 }
 const plaster=new THREE.MeshStandardMaterial({name:'Photo study / Form 6 upper fin plaster',color:'#c7ad99',roughness:.9});
 for(const [name,layout] of layouts){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...layout.size),name.includes('fins')?plaster:metal,layout.matrices.length);layout.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 root.add(group);return group;
}

/** Blue-grey gallery rail vocabulary from the academic courtyard photo. */
export function addAcademicGalleryRails(root){
 const group=new THREE.Group();group.name='Photo study / academic gallery rail detail';
 const metal=new THREE.MeshStandardMaterial({color:'#607482',roughness:.72,metalness:.12});
 const bars=[],posts=[];
 for(const x of [-49.05,60.05])for(let floor=1;floor<4;floor++){
  const y=.4+floor*3.8;
  for(const height of [1.18,1.4])bars.push(new THREE.Matrix4().makeTranslation(x,y+height,-58));
  for(let z=-87;z<=-27;z+=1.5)posts.push(new THREE.Matrix4().makeTranslation(x,y+1.24,z));
 }
 for(const [name,size,matrices] of [['Academic galleries / thin horizontal rails',[.055,.045,61],bars],['Academic galleries / short upright divisions',[.045,.35,.045],posts]]){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),metal,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
 root.add(group);return group;
}

/** Fit Blender's upper arcades into the two original shell meshes. */
export function installAcademicGalleries(root, asset, fallbackRails, divisions){
 const cuts=[[-52.08,-48.68],[59.68,63.08]].map(([left,right])=>
  new THREE.Box3(new THREE.Vector3(left,4.2,-87),new THREE.Vector3(right,15.57,-27)));
 // These original campus material batches are shared with other buildings.
 // Only remove their intersection with the replacement arcades.
 const shell=new Set([458,471,472,582,583].map(id=>'Game / Material_'+id));
 cutMaterialBatches(root,shell,cuts);
 const groundGlass=[[-52.08,-51.80],[62.80,63.08]].map(([left,right])=>
  new THREE.Box3(new THREE.Vector3(left,1.39,-88.1),new THREE.Vector3(right,3.50,-27.9)));
 cutMaterialBatches(root,new Set(['Game / Material_112']),groundGlass);
 const matrix=new THREE.Matrix4(),center=new THREE.Vector3();
 for(const batch of divisions.children){
  let retained=0;
  for(let i=0;i<batch.count;i++){
   batch.getMatrixAt(i,matrix);center.setFromMatrixPosition(matrix);
   if(!cuts.some(cut=>cut.containsPoint(center)))batch.setMatrixAt(retained++,matrix);
  }
  batch.count=retained;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
 }
 fallbackRails.visible=false;
 asset.traverse(mesh=>{if(mesh.isMesh){mesh.receiveShadow=true;mesh.castShadow=!mesh.material.transparent;}});
 root.add(asset);
}
