import * as THREE from 'three';
import {centreBlock as study} from '../../data/centre-block-study.mjs';
import {cutMaterialBatches} from './geometry-cutout.mjs';

// Finishes used by the earlier, wider façade. Clock parts, planters, paving
// and the hall foyer keep their own materials and are never clipped.
const shell=new Set([
 'Exterior / deep green painted steel','Exterior / lime-white masonry','Exterior / room interior plaster',
 'Exterior / subtle green clear glass','Exterior / weathered sill stone','Galvanised steel.001',
 ...[388,390,392,393,400,401,402,403,498,499,504,524,525,526,531,532,533,534].map(n=>'Material_'+n)
].map(name=>'Game / '+name));
const replacedGroups=['Clock tower / recessed divided windows','Clock tower / photo-informed stepped crown',
 'Photo study / layered entrance canopy','Photo study / front window intermediate rails'];
const clockParts=['ivory enamel','aged copper rim','dark bronze hands and numerals'].map(n=>'Game / Clock / '+n);
const oldClock=18.5;

/** Bring the authored dial, hands and raised name to their photo positions. */
function moveClock(root){
 const {clock,letters,bells,x:centre}=study,front=study.front-.22;
 const point=new THREE.Vector3(),inverse=new THREE.Matrix4();
 root.traverse(mesh=>{
  if(!mesh.isMesh||!clockParts.includes(mesh.material?.name))return;
  const p=mesh.geometry.getAttribute('position');inverse.copy(mesh.matrixWorld).invert();
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
   if(Math.abs(point.x-centre)>2||point.z>-107)continue;
   if(point.y>16){
    point.x=centre+(point.x-centre)*clock.scale;point.y=clock.y+(point.y-oldClock)*clock.scale;
    point.z=front-.055+(point.z+107.92)*clock.scale;
   }else{
    // Rows follow refinePhotoClock, which has already spaced the characters.
    const row=Math.round((13-point.y)/2.13);
    if(row<0||row>3)continue;
    point.x=centre+(point.x-centre)*letters.scale;
    point.y=letters.top-row*letters.step+(point.y-13+row*2.13)*letters.scale;
    point.z=front-.146+(point.z+107.934)*letters.scale;
   }
   point.applyMatrix4(inverse);p.setXYZ(i,point.x,point.y,point.z);
  }
  p.needsUpdate=true;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 });
 const dial=root.getObjectByName('Photo study / two-tone clock dial');
 if(dial){dial.scale.setScalar(clock.scale);dial.position.set(centre,clock.y,front-.055-.105*clock.scale);}
 const ornaments=root.getObjectByName('Clock tower / hollow bell ornaments');
 for(const part of ornaments?.children??[]){
  part.position.x=centre+Math.sign(part.position.x-centre)*bells.offset;
  part.position.y+=bells.y-17.85;part.position.z=front-.12;
 }
}

/** Replace the first façade study with the narrower block seen in the photographs. */
export function installCentreBlock(root,asset){
 if(!asset.getObjectByProperty('isMesh',true))throw new Error('Empty centre block');
 root.updateMatrixWorld(true);
 const {oldMinX,oldMaxX,back,base}=study;
 cutMaterialBatches(root,shell,[new THREE.Box3(new THREE.Vector3(oldMinX,base+.02,-110.2),new THREE.Vector3(oldMaxX,22,back))]);
 for(const name of replacedGroups){const group=root.getObjectByName(name);if(group)group.visible=false;}
 moveClock(root);
 asset.name='Central frontage / photo proportions';
 asset.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.castShadow=mesh.receiveShadow=true;
  // The gallery light bake predates this wall and would shade it as an interior.
  mesh.userData.skipGalleryBake=true;
  // Casting from both faces closes the seams where sun slipped in between wall and ceiling.
  if(/masonry|plaster|slab/.test(mesh.material.name))mesh.material.shadowSide=THREE.DoubleSide;
 });
 root.add(asset);return asset;
}

/** Fit separately loaded entrance joinery: old bay doors go, the sign narrows. */
export function fitEntranceSign(asset){
 const squeeze=.64,centre=study.x;
 for(const child of [...asset.children]){
  if(/Frontage_bays|Frontage bays/.test(child.name)){child.visible=false;continue;}
  child.scale.x*=squeeze;child.position.x=centre+(child.position.x-centre)*squeeze;
  // Lower the letters slightly too, so the narrower sign stays legible.
  child.scale.y*=.8;child.position.y=4.65+(child.position.y-4.65)*.8;
 }
}
