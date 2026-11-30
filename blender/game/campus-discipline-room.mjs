// The user remembers the door facing the grass from the back of the left recess.
// The room shell, entry depth and finishes are approximate.
import * as THREE from 'three';
import {openPassage} from './campus-bell-passage.mjs';

const entry={left:22.50,right:26.90,back:-102.55,front:-100.33,floor:.50,top:4.60};
const door={left:23.25,right:24.57,head:3.04};
const sideOpening={minX:26.47,maxX:27.32,minZ:-101.99,maxZ:-100.69,floor:entry.floor,ceiling:door.head};
export const hallSideEntry={minX:18.28,maxX:21.36,minZ:-88.82,maxZ:-87.18,floor:.40,ceiling:3.04};
const jamb=.09,thickness=.16;
const {left,right,front,back}=entry;
const rect=(x1,x2,z1,z2)=>({x:(x1+x2)/2,z:(z1+z2)/2,w:x2-x1,d:z2-z1});
const wallSegments=[
 rect(left,door.left,front-thickness/2,front+thickness/2),
 rect(door.right,right,front-thickness/2,front+thickness/2),
 rect(left,left+thickness,back,front),
 rect(left,right,back,back+thickness)
];
// The visible door leaf is held open against its left jamb, inside the entry.
const leaf=rect(door.left+.04,door.left+.10,front-1.19,front-.08);
export const officeObstacles=[...wallSegments,leaf];
const courtFloor={floor:.4};

export function disciplineThreshold(x,z,inset=0){
 // The footprint has a continuous collision edge across the otherwise open grass bay.
 if(x>20.8+inset&&x<26.75-inset&&z>-93.05&&z<-91.8)return courtFloor;
 if(x>sideOpening.minX&&x<sideOpening.maxX&&z>sideOpening.minZ+inset&&z<sideOpening.maxZ-inset)return sideOpening;
 if(z>hallSideEntry.minZ+inset&&z<hallSideEntry.maxZ-inset&&x>hallSideEntry.minX&&x<hallSideEntry.maxX)return hallSideEntry;
 return null;
}
export function onOfficeEntryFloor(x,z){
 return x>=left&&x<=right&&z>=back&&z<=front ||
  x>=door.left-jamb&&x<=door.right+jamb&&z>=front&&z<=front+.45;
}

export function openDisciplineConnections(root){
 openPassage(root,sideOpening,'Office interior threshold',false);
 openPassage(root,hallSideEntry,'Hall courtyard threshold');
 const trim=new THREE.MeshStandardMaterial({name:'Passage painted jambs',color:'#d4cbb3',roughness:.85});
 const stone=new THREE.MeshStandardMaterial({name:'Passage masonry',color:'#e0daca',roughness:.92});
 let plaster=stone;
 root.traverse(o=>{if(o.material?.name==='Game / Exterior / room interior plaster')plaster=o.material;});
 const joinery=new THREE.MeshStandardMaterial({name:'Office door timber',color:'#756b58',roughness:.8});
 const floor=new THREE.MeshStandardMaterial({name:'Sheltered concrete',color:'#b8b5a7',roughness:.94});
 const group=new THREE.Group();group.name='Interpretive ground-floor connections';
 function box(w,h,d,x,y,z,material){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);return m;
 }
 function panel(r,y0,y1,material){
  return box(r.w,y1-y0,r.d,r.x,(y0+y1)/2,r.z,material);
 }
 for(const wall of wallSegments)panel(wall,entry.floor,entry.top,plaster);
 panel(rect(door.left,door.right,front-thickness/2,front+thickness/2),door.head,entry.top,plaster);
 panel(rect(left,right,back,front),3.98,4.10,plaster);
 panel(rect(left,right,back,front),entry.floor-.12,entry.floor,floor);
 panel(rect(door.left-jamb,door.right+jamb,front,front+.45),entry.floor-.12,entry.floor,floor);
 for(const x of [door.left-jamb/2,door.right+jamb/2])
  box(jamb,door.head-entry.floor,.22,x,(door.head+entry.floor)/2,front,trim);
 box(door.right-door.left+2*jamb,jamb,.22,(door.left+door.right)/2,door.head+jamb/2,front,trim);
 panel(leaf,entry.floor+.018,door.head-.025,joinery);
 const b=hallSideEntry;
 for(const z of [b.minZ-.04,b.maxZ+.04])box(1.55,b.ceiling-b.floor,.08,19.72,(b.ceiling+b.floor)/2,z,trim);
 box(1.55,.10,b.maxZ-b.minZ+.16,19.72,b.ceiling+.05,-88,trim);
 for(const z of [-89.325,-86.675])box(.055,4.04,1.01,20.49,2.42,z,stone);
 box(.055,1.4,1.64,20.49,3.74,-88,stone);
 root.add(group);
}
