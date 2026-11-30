// Interpretive ground-floor connections from the user's recollection.
// The openings use the reconstructed room and courtyard, not measured site plans.
import * as THREE from 'three';
import {openPassage} from './campus-bell-passage.mjs';

export const officeExit={minX:30.12,maxX:31.40,minZ:-93.12,maxZ:-91.85,floor:.50,ceiling:3.04};
export const hallSideEntry={minX:18.28,maxX:21.36,minZ:-88.82,maxZ:-87.18,floor:.40,ceiling:3.04};

export function disciplineThreshold(x,z,inset=0){
 if(x>officeExit.minX+inset&&x<officeExit.maxX-inset&&z>officeExit.minZ&&z<officeExit.maxZ)return officeExit;
 if(z>hallSideEntry.minZ+inset&&z<hallSideEntry.maxZ-inset&&x>hallSideEntry.minX&&x<hallSideEntry.maxX)return hallSideEntry;
 return null;
}

export function openDisciplineConnections(root){
 openPassage(root,officeExit,'Discipline Room rear threshold');
 openPassage(root,hallSideEntry,'Hall courtyard threshold');
 const trim=new THREE.MeshStandardMaterial({name:'Passage painted jambs',color:'#d4cbb3',roughness:.85});
 const stone=new THREE.MeshStandardMaterial({name:'Passage masonry',color:'#e0daca',roughness:.92});
 const group=new THREE.Group();group.name='Interpretive ground-floor connections';
 function box(w,h,d,x,y,z,material){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;group.add(m);
 }
 const a=officeExit,b=hallSideEntry;
 for(const x of [a.minX-.035,a.maxX+.035])box(.07,a.ceiling-a.floor,.23,x,(a.ceiling+a.floor)/2,-92.7,trim);
 box(a.maxX-a.minX+.14,.09,.23,(a.minX+a.maxX)/2,a.ceiling+.045,-92.7,trim);
 for(const z of [b.minZ-.04,b.maxZ+.04])box(1.55,b.ceiling-b.floor,.08,19.72,(b.ceiling+b.floor)/2,z,trim);
 box(1.55,.10,b.maxZ-b.minZ+.16,19.72,b.ceiling+.05,-88,trim);
 for(const z of [-89.325,-86.675])box(.055,4.04,1.01,20.49,2.42,z,stone);
 box(.055,1.4,1.64,20.49,3.74,-88,stone);
 root.add(group);
}
