import * as THREE from 'three';
import {frontStreetStudy as street} from '../../data/front-street-study.mjs';

/** Exterior context only. The school boundary and walking validator are unchanged. */
export function addFrontStreet(root){
 const group=new THREE.Group();group.name='Photo study / approximate street outside front gates';
 const size=128,pixels=new Uint8Array(size*size*4);let seed=8341;
 for(let i=0;i<size*size;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const grain=seed>>>28;pixels.set([138+grain,121+grain,99+grain,255],i*4);
 }
 const grain=new THREE.DataTexture(pixels,size,size);grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(112.5,8);grain.generateMipmaps=true;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.magFilter=THREE.LinearFilter;grain.needsUpdate=true;
 const asphalt=new THREE.MeshStandardMaterial({map:grain,roughness:.96});
 const concrete=new THREE.MeshStandardMaterial({color:'#b5b2a5',roughness:.94});
 const iron=new THREE.MeshStandardMaterial({color:'#3b403c',roughness:.85,metalness:.25});
 const paint=new THREE.MeshStandardMaterial({color:'#d7d5c7',roughness:.92});
 const box=(name,w,h,d,x,y,z,material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.name=name;mesh.position.set(x,y,z);group.add(mesh);return mesh;};
 const road=new THREE.Mesh(new THREE.PlaneGeometry(street.maxX-street.minX,street.nearZ-street.farZ),asphalt);
 road.rotation.x=-Math.PI/2;road.position.set((street.minX+street.maxX)/2,street.surfaceY,(street.nearZ+street.farZ)/2);road.name='Street / approximate asphalt extent';group.add(road);
 const intervals=[],openings=street.entrances.map(e=>[e.x-e.width/2,e.x+e.width/2]);let start=street.minX;
 for(const [left,right] of openings){intervals.push([start,left]);start=right;}intervals.push([start,street.maxX]);
 for(const [a,b] of intervals){
  box('Street / pavement',b-a,.18,3.2,(a+b)/2,street.sidewalkY-.09,-223.4,concrete);
  box('Street / kerb',b-a,.23,.22,(a+b)/2,.59,street.nearZ,concrete);
 }
 // Sloped aprons bridge the approximate existing gateway platforms to the road.
 for(const e of street.entrances){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([e.x-e.width/2,.49,-217.8,e.x+e.width/2,.49,-217.8,e.x+e.width/2,street.surfaceY+.006,-225.2,e.x-e.width/2,street.surfaceY+.006,-225.2],3));
  geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const ramp=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#92816b',roughness:.96,side:THREE.DoubleSide}));ramp.name='Street / approximate entrance apron';group.add(ramp);
 }
 const marks=[];for(const z of [-230.4,-235.7])for(let x=street.minX+4;x<street.maxX-4;x+=9)marks.push([x,street.surfaceY+.004,z]);
 const markings=new THREE.InstancedMesh(new THREE.BoxGeometry(3,.008,.11),paint,marks.length),matrix=new THREE.Matrix4();
 marks.forEach((p,i)=>markings.setMatrixAt(i,matrix.makeTranslation(...p)));markings.name='Street / illustrative dashed lane divisions';markings.instanceMatrix.needsUpdate=true;markings.computeBoundingSphere();group.add(markings);
 const grates=[];
 for(let x=-100;x<110;x+=12){if(street.entrances.some(e=>Math.abs(e.x-x)<e.width/2+1))continue;
  box('Street / drain recess',.9,.015,.35,x,street.surfaceY+.006,-225.42,iron);
  for(let j=0;j<9;j++)grates.push([x-.4+j*.1,street.surfaceY+.02,-225.42]);
 }
 const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(.028,.018,.32),concrete,grates.length);
 grates.forEach((p,i)=>bars.setMatrixAt(i,matrix.makeTranslation(...p)));bars.name='Street / drain grating bars';bars.instanceMatrix.needsUpdate=true;bars.computeBoundingSphere();group.add(bars);
 root.add(group);return group;
}
