import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeInterior,workshop} from './interiors';
import {wingSpecs,roomWalls,type Rect} from './navigation';

/** Bake each room separately: low draw calls without rebuilding furniture per frame. */
function bake(source:THREE.Group){
 source.updateMatrixWorld(true);const result=new THREE.Group();const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();const originals=new Set<THREE.BufferGeometry>();
 source.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material)){const g=o.geometry.clone().applyMatrix4(o.matrixWorld);const normalized=g.index?g.toNonIndexed():g;if(normalized!==g)g.dispose();if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material)!.push(normalized);originals.add(o.geometry);}});
 batches.forEach((geometries,material)=>{const merged=mergeGeometries(geometries);if(merged){const mesh=new THREE.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;result.add(mesh);}geometries.forEach(g=>g.dispose());});originals.forEach(g=>g.dispose());return result;
}
export function makeWalkableCampus(){
 const root=new THREE.Group(),obstacles:Rect[]=[];const {box,text,mesh}=workshop(root);
 for(const wing of wingSpecs){
  for(let n=0;n<5;n++){
   const z=wing.z+n*12;const room=makeInterior('classroom',true);room.root.visible=true;room.root.position.set(wing.x,.4,z);room.root.rotation.y=wing.rotation;root.add(bake(room.root));
   obstacles.push(...roomWalls(wing.x,z,wing.rotation));const sign=wing.rotation?-1:1;
   obstacles.push(...room.obstacles.map(o=>({...o,x:wing.x+sign*o.x,z:z+sign*o.z})));
   const signGroup=new THREE.Group();const plaque=workshop(signGroup).text(`${wing.name.toUpperCase()}  G${n+1}`,1.3,.35,0,2.95,0,'#f6edce','#35533c');plaque.rotation.y=wing.rotation? -Math.PI/2:Math.PI/2;signGroup.position.set(wing.x+sign*5.16,.4,z+sign*4.4);root.add(signGroup);
  }
  // Open-sided ground corridor, upper balcony slabs, handrails and drainpipes.
  const cx=wing.corridorX,outer=cx+(wing.rotation?-1.45:1.45);
  for(let floor=0;floor<4;floor++){
   const y=.4+floor*3.8;box(3,.15,62,cx,y-.075,-58,'#d7d2bd');
   for(let z=-87;z<=-27;z+=6){box(.25,3.65,.25,outer,y+1.825,z,'#e7dbae');if(floor===0)obstacles.push({x:outer,z,w:.3,d:.3});}
   if(floor>0){box(.12,1,61,outer,y+.55,-58,'#d6d2bd');box(.18,.12,61,outer,y+1.1,-58,'#ece7d0');}
   for(let z=-82;z<=-34;z+=12)box(.13,.07,1.1,cx,y+3.55,z,'#fff1ce');
  }
  box(.18,15.5,.18,outer,.4+7.75,-88,'#a49b7d');
  for(let z=-87;z<-28;z+=1.2)box(3,.008,.014,cx,.408,z,'#b6b5a5');
  // Ground access paths link both corridor ends with the courtyards.
  box(9,.05,3,cx+(wing.rotation?-3:3),.31,-89,'#c9c5b3');box(9,.05,3,cx+(wing.rotation?-3:3),.31,-26,'#c9c5b3');
 }
 // Courtyard paving, benches, lamp standards, bins and shaded walking routes.
 for(const [x,z,w,d] of [[-35,-77.6,30,2.5],[39,-65.6,42,2.5],[-30,-56,2.5,35],[42,-57,2.5,45]])box(w,.06,d,x,.3,z,'#c8c4ac');
 for(const [x,z] of [[-37,-63],[-23,-63],[43,-79],[42,-52],[-35,-122],[49,-122]]){
  for(let slat=0;slat<4;slat++)box(2.2,.07,.12,x,.9,z+slat*.15,'#8b6e4c');
  for(const dx of [-.85,.85])box(.09,.55,.6,x+dx,.62,z+.22,'#586251');
  box(2.2,.4,.07,x,1.2,z+.5,'#95734e');obstacles.push({x,z:z+.2,w:2.3,d:.7});
 }
 for(const [x,z] of [[-44,-85],[-44,-30],[55,-83],[55,-29],[-20,-123],[62,-123]]){
  box(.09,4,.09,x,2.4,z,'#5a6559');box(.55,.12,.4,x,4.4,z,'#e5dfc7');obstacles.push({x,z,w:.15,d:.15});
  mesh(new THREE.CylinderGeometry(.25,.3,.8,12),'#536a53',x+1,.8,z);
  obstacles.push({x:x+1,z,w:.6,d:.6});
 }
 const marker=text('CLASSROOMS  →',3,.55,-41,1.4,-77.7,'#ede9d0','#36533d');marker.rotation.y=Math.PI/2;box(.08,1.2,.08,-41,.85,-77.7,'#58624e');
 return {root,obstacles};
}
