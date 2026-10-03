import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {gymStudy as layout} from '../../data/gym-study.mjs';
export function makeGymStudy(){
 const root=new THREE.Group();root.name='Gym / unplaced photo study';
 const material=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const frame=material('#e6e5d8',.55,.2),pad=material('#242c30',.92),chrome=material('#b5b9ba',.24,.75),cable=material('#383b3c'),floor=material('#9e4936'),wall=material('#e2e4dc'),glass=material('#b9c9c8',.28,.15);
 const geometries={box:new THREE.BoxGeometry(1,1,1),pad:new RoundedBoxGeometry(1,1,1,3,.08),tube:new THREE.CylinderGeometry(1,1,1,12)};
 const batches=new Map(),up=new THREE.Vector3(0,1,0);
 function part(kind,mat,position,scale,rotation=new THREE.Quaternion()){
  const key=kind+mat.uuid;if(!batches.has(key))batches.set(key,{kind,mat,matrices:[]});
  batches.get(key).matrices.push(new THREE.Matrix4().compose(new THREE.Vector3(...position),rotation,new THREE.Vector3(...scale)));
 }
 function beam(a,b,thickness=.075,mat=frame,round=false){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);part(round?'tube':'box',mat,start.add(end).multiplyScalar(.5).toArray(),[thickness,delta.length(),thickness],new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));}
 part('box',floor,[0,-.06,0],[layout.width,.12,layout.length]);
 part('box',wall,[0,1.7,-5],[8,3.4,.12]);part('box',wall,[-4,1.7,0],[.12,3.4,10]);
 part('box',wall,[0,3.45,0],[8,.1,10]);
 // Pale reflective-looking wall panels and window bays; no asserted surveyed layout.
 for(const z of [-3,-1,1,3]){part('box',glass,[-3.92,1.65,z],[.025,2.4,1.92]);part('box',frame,[-3.9,.42,z],[.055,.055,2]);}
 for(const z of [-3.75,-1.25,1.25,3.75]){
  part('box',wall,[4,.4,z],[.14,.8,2.5]);part('box',wall,[4,3.15,z],[.14,.5,2.5]);
  for(const dz of [-1.22,0,1.22])part('box',cable,[4,1.9,z+dz],[.07,2.2,.045]);
 }
 function feet(x,z,width,depth){
  for(const dx of [-width/2,width/2]){beam([x+dx,.08,z-depth/2],[x+dx,.08,z+depth/2]);for(const dz of [-depth/2,depth/2])part('pad',pad,[x+dx,.045,z+dz],[.14,.09,.16]);}
  beam([x-width/2,.1,z],[x+width/2,.1,z]);
 }
 // Cable station: two towers, guide rods, visible weight stack, pulley route and seat.
 const [x,z]=layout.cable;feet(x,z,1.45,1.8);
 for(const dx of [-.64,.64]){beam([x+dx,.12,z],[x+dx,2.65,z]);beam([x+dx,2.65,z],[x+dx,2.65,z+.8]);}
 beam([x-.64,2.65,z],[x+.64,2.65,z]);
 for(const dx of [-.24,.24])beam([x+dx,.18,z],[x+dx,2.5,z],.016,chrome,true);
 for(let i=0;i<15;i++)part('pad',pad,[x,.23+i*.052,z],[.65,.043,.28]);
 for(const dx of [-.45,.45])beam([x+dx,.9,z],[x+dx,2.55,z],.005,cable,true);
 beam([x,2.57,z],[x,2.57,z+.85],.005,cable,true);beam([x,2.57,z+.85],[x,2.15,z+.85],.005,cable,true);
 beam([x-.5,2.1,z+.85],[x+.5,2.1,z+.85],.018,chrome,true);
 for(const dx of [-.46,.46])beam([x+dx-.08,2.1,z+.85],[x+dx+.08,2.1,z+.85],.03,pad,true);
 beam([x,.1,z+.8],[x,.5,z+.8]);part('pad',pad,[x,.53,z+.8],[.48,.1,.48]);part('pad',pad,[x,.91,z+.5],[.42,.65,.1]);
 // Foreground dip/knee-raise frame with elevated arm pads and upright backrest.
 const [dx,dz]=layout.dip;feet(dx,dz,1.25,1.65);
 for(const side of [-1,1]){
  beam([dx+side*.55,.12,dz-.5],[dx+side*.55,2.15,dz-.15]);
  beam([dx+side*.55,1.3,dz-.25],[dx+side*.55,1.3,dz+.65]);
  part('pad',pad,[dx+side*.55,1.39,dz+.23],[.24,.12,.7]);
  beam([dx+side*.55,1.35,dz+.6],[dx+side*.55,1.68,dz+.6],.027,pad,true);
  beam([dx+side*.55,.45,dz-.44],[dx+side*.55,.45,dz+.5]);
 }
 beam([dx-.55,1.45,dz-.18],[dx+.55,1.45,dz-.18]);part('pad',pad,[dx,1.65,dz-.10],[.50,.8,.14]);
 // Rear seated exercise bench: padded back, seat, leg roller and weight guide.
 const [bx,bz]=layout.bench;feet(bx,bz,1,1.7);beam([bx,.1,bz],[bx,.6,bz]);
 part('pad',pad,[bx,.64,bz],[.48,.13,.55]);
 part('pad',pad,[bx,.97,bz-.32],[.45,.65,.12],new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.2));
 beam([bx,.15,bz+.6],[bx,.5,bz+.6]);beam([bx-.4,.48,bz+.65],[bx+.4,.48,bz+.65],.095,pad,true);
 for(const side of [-1,1])beam([bx+side*.48,.1,bz-.6],[bx+side*.48,1.9,bz-.6]);
 beam([bx-.48,1.9,bz-.6],[bx+.48,1.9,bz-.6]);
 for(let i=0;i<10;i++)part('pad',pad,[bx,.2+i*.05,bz-.6],[.48,.04,.22]);
 for(const b of batches.values()){
  const mesh=new THREE.InstancedMesh(geometries[b.kind],b.mat,b.matrices.length);b.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.name='Gym / '+b.kind+' / '+b.mat.color.getHexString();mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
 }
 root.userData.equipment=['cable station','dip station','seated bench'];return root;
}
