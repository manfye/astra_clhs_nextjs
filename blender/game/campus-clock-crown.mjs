import * as THREE from 'three';
import {clockCrown as study,towerBells} from '../../data/clock-crown-study.mjs';
import {subtractGeometryBox} from './geometry-cutout.mjs';

/** Replace only the flat top above the dial; lettering and hands remain intact. */
export function refineClockCrown(root){
 root.updateMatrixWorld(true);
 const cut=new THREE.Box3(new THREE.Vector3(2.6,study.cutY,-108.5),new THREE.Vector3(11.4,22,-102));
 const retired=new Set();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;
  o.geometry.computeBoundingBox();
  if(!o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(cut))return;
  const geometry=subtractGeometryBox(o.geometry,o.matrixWorld,cut);
  if(geometry){retired.add(o.geometry);o.geometry=geometry;}
 });
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const geometry of retired)if(!retained.has(geometry))geometry.dispose();
 const group=new THREE.Group();group.name='Clock tower / photo-informed stepped crown';
 const plaster=new THREE.MeshStandardMaterial({color:'#e8e6d9',roughness:.86});
 const shape=new THREE.Shape(study.profile.map(([x,y])=>new THREE.Vector2(x,y)));
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:study.depth,bevelEnabled:false});geometry.translate(0,0,study.frontZ);
 const crown=new THREE.Mesh(geometry,plaster);crown.castShadow=crown.receiveShadow=true;group.add(crown);
 // Small projecting horizontal coping follows each step, rather than a flat cap.
 for(let i=2;i<study.profile.length-1;i++){
  const a=study.profile[i],b=study.profile[i+1];if(a[1]!==b[1])continue;
  const cap=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(b[0]-a[0])+.10,.10,study.depth+.18),plaster);
  cap.position.set((a[0]+b[0])/2,a[1]+.04,study.frontZ+study.depth/2);cap.castShadow=cap.receiveShadow=true;group.add(cap);
 }
 root.add(group);return group;
}

/** Replace cone-shaped bell ornaments with hollow curved shells and suspension. */
export function refineTowerBells(root){
 root.updateMatrixWorld(true);
 const retired=new Set();
 for(const x of towerBells.xs){
  const cut=new THREE.Box3(new THREE.Vector3(x-.44,17.84,-108.58),new THREE.Vector3(x+.44,18.36,-107.705));
  root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   o.geometry.computeBoundingBox();
   if(!o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(cut))return;
   const next=subtractGeometryBox(o.geometry,o.matrixWorld,cut);
   if(next){retired.add(o.geometry);o.geometry=next;}
  });
 }
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const geometry of retired)if(!retained.has(geometry))geometry.dispose();
 const group=new THREE.Group();group.name='Clock tower / hollow bell ornaments';
 const brass=new THREE.MeshStandardMaterial({color:'#b69a4e',roughness:.42,metalness:.65});
 const profile=[[.39,0],[.44,.025],[.44,.065],[.36,.11],[.29,.20],[.22,.34],[.18,.45],[.12,.50],[0,.51],[0,.465],[.09,.455],[.145,.41],[.18,.31],[.25,.18],[.325,.08],[.39,.045],[.39,0]];
 const shell=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40);
 const loop=new THREE.TorusGeometry(.08,.022,8,20),clapper=new THREE.SphereGeometry(.065,12,8),stem=new THREE.CylinderGeometry(.018,.018,.35,8);
 for(const x of towerBells.xs){
  for(const [name,geometry,y] of [['curved hollow bell',shell,towerBells.baseY],['suspension loop',loop,18.43],['bell clapper',clapper,17.865],['clapper stem',stem,18.07]]){
   const mesh=new THREE.Mesh(geometry,brass);mesh.name=name;mesh.position.set(x,y,towerBells.z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
 }
 root.add(group);return group;
}
