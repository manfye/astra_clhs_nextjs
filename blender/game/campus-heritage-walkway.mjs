import * as THREE from 'three';
import {heritageWalkway as layout,heritagePoint,heritagePosts,heritageBalusters,heritageOpening} from '../../data/comprehensive-building-study.mjs';
/** Approximate reconstruction of the reused balustrade walkway in the 2022 bulletin. */
export function addHeritageWalkway(root){
 const group=new THREE.Group();group.name='Comprehensive building / heritage walkway study';
 const cream=new THREE.MeshStandardMaterial({color:'#d7ccb0',roughness:.89}),floor=new THREE.MeshStandardMaterial({color:'#a9a79b',roughness:.97}),wood=new THREE.MeshStandardMaterial({color:'#493c2c',roughness:.86}),metal=new THREE.MeshStandardMaterial({color:'#3b3930',roughness:.7}),light=new THREE.MeshStandardMaterial({color:'#e7d4a0',emissive:'#d1b36f',emissiveIntensity:.2,roughness:.5});
 const roof=new THREE.MeshStandardMaterial({color:'#9e5540',roughness:.89});
 function batch(name,geometry,material,poses){const mesh=new THREE.InstancedMesh(geometry,material,poses.length);poses.forEach(([t,offset,y,rotation=0],i)=>{const p=heritagePoint(t,offset);const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rotation,layout.angle,0,'YXZ'));mesh.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(p.x,y,p.z),q,new THREE.Vector3(1,1,1)));});mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;}
 const mid=(layout.start+layout.end)/2,length=layout.end-layout.start;
 batch('cement walkway',new THREE.BoxGeometry(length,.12,3.4),floor,[[mid,1.7,.44]]);
 batch('cream square columns',new THREE.BoxGeometry(.32,3.25,.32),cream,heritagePosts.map(t=>[t,3,2.125]));
 batch('column plinths',new THREE.BoxGeometry(.44,.18,.44),cream,heritagePosts.map(t=>[t,3,.59]));
 const profile=[[.095,0],[.095,.08],[.055,.13],[.055,.21],[.11,.35],[.12,.43],[.085,.52],[.045,.65],[.065,.75],[.09,.79]].map(p=>new THREE.Vector2(...p));
 batch('turned heritage balusters',new THREE.LatheGeometry(profile,10),cream,heritageBalusters.map(t=>[t,3,.58]));
 // Handrail segments stop at the centre and end openings.
 const rails=[];for(let t=layout.start+.25;t<layout.end;t+=.5)if(!heritageOpening(t))rails.push([t,3,1.42]);
 batch('balustrade handrail',new THREE.BoxGeometry(.51,.13,.27),cream,rails);
 batch('outer timber beam',new THREE.BoxGeometry(length,.18,.18),wood,[[mid,3,3.69]]);
 const slope=Math.atan2(.85,3.7);
 batch('terracotta lean-to canopy',new THREE.BoxGeometry(length+.8,.11,Math.hypot(.85,3.7)),roof,[[mid,1.6,4.16,slope]]);
 const ribs=[];for(let t=layout.start;t<=layout.end;t+=.55)ribs.push([t,1.6,4.23,slope]);
 batch('rounded tile rolls',new THREE.CylinderGeometry(.036,.036,Math.hypot(.85,3.7),6),roof,ribs.map(([t,o,y])=>[t,o,y,Math.PI/2+slope]));
 batch('canopy rafters',new THREE.BoxGeometry(.10,.12,3.6),wood,heritagePosts.map(t=>[t,1.6,4.04,slope]));
 const lamps=heritagePosts.filter((_,i)=>i%2===0);
 batch('pendant stems',new THREE.CylinderGeometry(.025,.025,.45,8),metal,lamps.map(t=>[t,1.6,3.78]));
 batch('pendant glass',new THREE.CylinderGeometry(.11,.075,.23,8),light,lamps.map(t=>[t,1.6,3.45]));
 batch('pendant caps',new THREE.ConeGeometry(.17,.11,8),metal,lamps.map(t=>[t,1.6,3.62]));
 root.add(group);return group;
}
