import * as THREE from 'three';
import {subtractGeometryBox} from './geometry-cutout.mjs';

export function exposeHallExterior(root){
 // Only the legacy mapped shell and its generic decorative windows. The
 // detailed Hall materials and roof tiles are deliberately outside this set.
 const legacy=new Set(['458','468','580','582','583'].map(id=>`Game / Material_${id}`));
 const cuts=[[-6.2,-5.2],[19.25,20.85]].map(([min,max])=>new THREE.Box3(new THREE.Vector3(min,.4,-94),new THREE.Vector3(max,12.15,-54)));
 root.updateMatrixWorld(true);let changed=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||!legacy.has(mesh.material?.name))return;
  for(const cut of cuts){
   const geometry=subtractGeometryBox(mesh.geometry,mesh.matrixWorld,cut);
   if(geometry){mesh.geometry.dispose();mesh.geometry=geometry;changed++;}
  }
 });return changed;
}

/** Photo-informed exterior over the approximate hall; retain transparent openings. */
export function addHallExterior(root){
 const group=new THREE.Group();group.name='Photo study / Huai Ze Hall courtyard exterior';
 const plaster=new THREE.MeshStandardMaterial({color:'#e6e3d3',roughness:.91});
 plaster.name='Photo study / hall exterior plaster';
 const trim=new THREE.MeshStandardMaterial({color:'#d7d6c9',roughness:.85});
 const frame=new THREE.MeshStandardMaterial({color:'#d6d9cc',roughness:.65});
 const layouts=new Map();
 function box(kind,material,size,position){
  const key=kind;
  if(!layouts.has(key))layouts.set(key,{material,size,positions:[]});
  layouts.get(key).positions.push(position);
 }
 // Fit the mapped outer faces to the existing interior shell. Side thickness
 // and all dimensions remain interpretive, not surveyed.
 for(const side of [-1,1]){
  const face=side===-1?-5.85:20.49;
  for(let z=-92;z<=-56;z+=4){
   box('upper exterior plaster',plaster,[.045,7.68,3.66],[face,8.28,z]);
   if(side===1&&z===-88)continue; // Fitted courtyard doorway below this upper wall.
   box('lower exterior plaster',plaster,[.045,.55,3.66],[face,.675,z]);
   // Deep reveals bridge the retained interior glass and the mapped outer face.
   const inner=7+side*11.97,depth=Math.abs(face-inner),middle=(face+inner)/2;
   box(`window sill ${side}`,plaster,[depth,.08,3.6],[middle,.96,z]);
   box(`window head ${side}`,plaster,[depth,.08,3.6],[middle,4.45,z]);
   for(const dz of [-1.78,1.78])box(`window reveal ${side}`,plaster,[depth,3.45,.06],[middle,2.7,z+dz]);
   // Keep the inset interior glass; align an outer four-column/six-row frame
   // to each opening, using approximate photo-informed pane proportions.
   for(const dz of [-1.78,-.88,0,.88,1.78])box('window upright',frame,[.06,3.45,.04],[face,2.7,z+dz]);
   for(const y of [.98,1.575,2.15,2.725,3.3,3.875,4.43])box('window transom',frame,[.06,.04,3.52],[face,y,z]);
  }
  for(let z=-94;z<=-54;z+=4)box('exterior pier face',trim,[.075,11.75,.42],[face,6.275,z]);
  box('eaves edge',trim,[.16,.14,40.36],[face,12.18,-74]);
 }
 const matrix=new THREE.Matrix4();
 for(const [name,layout] of layouts){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...layout.size),layout.material,layout.positions.length);
  mesh.name=`Hall exterior / ${name}`;
  layout.positions.forEach((p,i)=>mesh.setMatrixAt(i,matrix.makeTranslation(...p)));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);
 }
 root.add(group);return group;
}
