import * as THREE from 'three';
import {cutMaterialBatches} from './geometry-cutout.mjs';
import {disposeObject} from './campus-resources.mjs';
import {createCanopyLeaves} from './campus-leaves.mjs';
import {amphitheatre as court,bellGarden,bellHedges,amphitheatrePlanters} from '../../data/courtyard-studies.mjs';

/** Original procedural masonry artwork; no reference photos shipped as textures. */
function pavingTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.fillStyle='#777367';ctx.fillRect(0,0,512,512);
 let seed=41;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let row=0;row<16;row++)for(let col=-1;col<9;col++){
  const x=col*64+(row%2)*32,y=row*32,v=Math.floor(random()*24);
  ctx.fillStyle=`rgb(${127+v},${119+v},${108+v})`;ctx.fillRect(x+1,y+1,62,30);
  ctx.fillStyle='rgba(224,205,177,.18)';ctx.fillRect(x+2,y+2,60,1);
  for(let i=0;i<35;i++){ctx.fillStyle=random()>.5?'rgba(55,51,38,.12)':'rgba(232,216,191,.12)';ctx.fillRect(x+random()*62,y+random()*30,1,1);}
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(5,5);texture.anisotropy=4;return texture;
}

function soilTexture(){
 const bytes=new Uint8Array(128*128*4);let seed=79;
 for(let i=0;i<bytes.length;i+=4){seed=(1664525*seed+1013904223)>>>0;const v=205+(seed%35);bytes[i]=v;bytes[i+1]=v;bytes[i+2]=v;bytes[i+3]=255;}
 const texture=new THREE.DataTexture(bytes,128,128);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(12,12);texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
function addPlanterBrickwork(group){
 // Keep the six existing courses inside the curved planter's collision footprint.
 const first=amphitheatrePlanters[0],last=amphitheatrePlanters.at(-1);
 const radius=court.radius,depth=first.depth,bottom=.45,course=.105,rows=6;
 const arcStart=first.angle-first.length/(2*radius),arcEnd=last.angle+last.length/(2*radius);
 const span=arcEnd-arcStart,columns=Math.round(span*radius/.265);
 const inner=radius-depth/2+.008,outer=radius+depth/2-.008;
 const section=[[inner,bottom],[inner,bottom+rows*course-.008],[outer,bottom+rows*course-.008],[outer,bottom]];
 const bed=new THREE.Mesh(new THREE.LatheGeometry(section.map(([r,y])=>new THREE.Vector2(r,y)),columns,arcStart,span),
  new THREE.MeshStandardMaterial({name:'Planter / recessed mortar',color:'#9c826c',roughness:1,side:THREE.DoubleSide}));
 bed.name='Amphitheatre / recessed mortar bed';bed.position.set(court.x,0,court.z);bed.receiveShadow=true;group.add(bed);

 const face=new THREE.BoxGeometry(1,course-.009,depth),positions=face.attributes.position;
 for(let i=0;i<positions.count;i++)positions.setX(i,positions.getX(i)*(1+positions.getZ(i)/radius));
 face.computeVertexNormals();
 const clay=new THREE.MeshStandardMaterial({name:'Planter / fired clay',roughness:.96});
 const bricks=new THREE.InstancedMesh(face,clay,rows*columns+Math.floor(rows/2));
 const dummy=new THREE.Object3D(),shade=new THREE.Color();let index=0,seed=41;
 for(let row=0;row<rows;row++){
  // Half bricks at both ends of odd courses keep the joint stagger through the bend.
  const offset=(row%2)*.5;
  for(let col=0;col<columns+offset;col++){
   const start=Math.max(0,col-offset),end=Math.min(columns,col+1-offset);
   const a=arcStart+span*(start+end)/(2*columns);
   dummy.position.set(court.x+radius*Math.sin(a),bottom+(row+.5)*course,court.z+radius*Math.cos(a));
   dummy.rotation.y=a;dummy.scale.x=2*radius*Math.tan(span*(end-start)/(2*columns))-.009;
   dummy.updateMatrix();bricks.setMatrixAt(index,dummy.matrix);
   seed=(1664525*seed+1013904223)>>>0;
   const tone=seed/4294967296;
   shade.setRGB((158+27*tone)/255,(85+24*tone)/255,(65+16*tone)/255,THREE.SRGBColorSpace);
   bricks.setColorAt(index++,shade);
  }
 }
 bricks.name='Amphitheatre / staggered brick planter';bricks.castShadow=bricks.receiveShadow=true;
 bricks.computeBoundingSphere();group.add(bricks);
}
export function addCourtyardStudies(root){
 const group=new THREE.Group();group.name='Photo studies / amphitheatre and bell garden (approximate)';
 const paving=new THREE.MeshStandardMaterial({color:'#e5dfd2',roughness:.96,map:pavingTexture()});
 const stone=new THREE.MeshStandardMaterial({color:'#b4ac95',roughness:.93});
 const leaf=new THREE.MeshStandardMaterial({color:'#657942',roughness:1});
 const wood=new THREE.MeshStandardMaterial({color:'#665747',roughness:.85});
 const earthTexture=soilTexture();
 const soil=new THREE.MeshStandardMaterial({color:'#a49776',map:earthTexture,bumpMap:earthTexture,bumpScale:.025,roughness:1});
 function mesh(geometry,material,x,y,z){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 const disc=mesh(new THREE.CircleGeometry(court.pavingRadius,96),paving,court.x,court.floor,court.z);disc.rotation.x=-Math.PI/2;disc.castShadow=false;
 const ring=mesh(new THREE.RingGeometry(court.pavingRadius,court.pavingRadius+.15,96),stone,court.x,court.floor+.002,court.z);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
 const earth=mesh(new THREE.CircleGeometry(bellGarden.outerRadius,96),soil,bellGarden.x,bellGarden.soilFloor,bellGarden.z);earth.name='Bell garden / fallback soil';earth.rotation.x=-Math.PI/2;earth.castShadow=false;
 const path=mesh(new THREE.RingGeometry(bellGarden.innerRadius,bellGarden.outerRadius,96),paving,bellGarden.x,bellGarden.floor,bellGarden.z);path.rotation.x=-Math.PI/2;path.castShadow=false;
 // Intersect a narrow path with the disk so its ends follow the circular edge.
 const pathShape=new THREE.Shape();const half=1.1,extent=Math.sqrt(bellGarden.outerRadius**2-half**2);
 pathShape.moveTo(-half,-extent);pathShape.lineTo(half,-extent);pathShape.lineTo(half,extent);pathShape.lineTo(-half,extent);pathShape.closePath();
 const crossing=mesh(new THREE.ShapeGeometry(pathShape),paving,bellGarden.x,bellGarden.floor+.001,bellGarden.z);crossing.rotation.x=-Math.PI/2;crossing.castShadow=false;
 // Match world paving scale despite ShapeGeometry's world-unit UVs.
 const crossUV=crossing.geometry.getAttribute('uv');for(let i=0;i<crossUV.count;i++)crossUV.setXY(i,crossUV.getX(i)/(2*bellGarden.outerRadius)+.5,crossUV.getY(i)/(2*bellGarden.outerRadius)+.5);
 addPlanterBrickwork(group);
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),up=new THREE.Vector3();let index=0;
 // The curved hedge is a low, irregular clipped mass like the historical reference.
 const hedges=new THREE.InstancedMesh(createCanopyLeaves(2),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92}),amphitheatrePlanters.length*3);index=0;
 for(const segment of amphitheatrePlanters)for(let i=0;i<3;i++){
  const a=segment.angle+(i-1)*.033;p.set(court.x+Math.sin(a)*court.radius,1.18+(index%3)*.035,court.z+Math.cos(a)*court.radius);
  s.set(.29,.22+(index%4)*.015,.36);q.setFromAxisAngle(up,a);hedges.setMatrixAt(index,matrix.compose(p,q,s));hedges.setColorAt(index,new THREE.Color().setHSL(.22+(index%5)*.007,.12,.78+(index%7)*.02));index++;
 }
 hedges.name='Amphitheatre / clipped planter hedge';hedges.castShadow=true;hedges.receiveShadow=true;hedges.computeBoundingSphere();group.add(hedges);
 // The photo shows exposed twig stems beneath sparse, clipped foliage.
 const stems=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.019,1,5),wood,bellHedges.length*3);
 const tips=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),leaf,bellHedges.length*3*18);index=0;
 for(const hedge of bellHedges)for(let i=0;i<3;i++){
  const h=.56+(index%5)*.045,dx=(i-1)*.16,dz=((index%3)-1)*.09;
  p.set(hedge.x+dx,bellGarden.soilFloor+h/2,hedge.z+dz);s.set(1,h,1);q.setFromAxisAngle(new THREE.Vector3(0,0,1),(i-1)*.19);stems.setMatrixAt(index,matrix.compose(p,q,s));
  for(let k=0;k<18;k++){
   const leafIndex=index*18+k,a=leafIndex*2.39996,r=.045+.15*((k*7%18)/18);
   p.set(hedge.x+dx+Math.cos(a)*r,bellGarden.soilFloor+h+((k*11%18)/18-.5)*.16,hedge.z+dz+Math.sin(a)*r);
   s.set(.065+(k%3)*.012,.008,.032);q.setFromEuler(new THREE.Euler((k%5)*.19,a,(k%3-.8)*.3));tips.setMatrixAt(leafIndex,matrix.compose(p,q,s));tips.setColorAt(leafIndex,new THREE.Color().setHSL(.22+(k%5)*.012,.3,.48+(k%4)*.045));
  }index++;
 }
 const shrubs=new THREE.Group();shrubs.name='Bell garden / fallback shrubs';group.add(shrubs);
 for(const batch of [stems,tips]){batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();shrubs.add(batch);}
 stems.name='Bell garden / exposed hedge stems';tips.name='Bell garden / sparse clipped hedge';
 disc.userData.finish='Amphitheatre clay';earth.userData.finish='Bell soil';
 path.userData.finish=crossing.userData.finish='Bell path';
 root.add(group);return group;
}


/** Transfer Blender swatches onto surfaces whose shapes and UVs follow the walk mesh. */
export function installCourtFinishes(courtyard,library){
 const swatches=new Map();
 library.traverse(mesh=>{if(mesh.isMesh)swatches.set(mesh.material.name,mesh.material);});
 const surfaces=courtyard.children.filter(mesh=>mesh.userData.finish);
 if(surfaces.some(mesh=>!swatches.has(mesh.userData.finish))){
  disposeObject(library);throw new Error('Courtyard finish library is incomplete');
 }
 const oldMaterials=new Set(),oldTextures=new Set();
 for(const mesh of surfaces){
  oldMaterials.add(mesh.material);
  mesh.material=swatches.get(mesh.userData.finish);
  for(const texture of [mesh.material.map,mesh.material.normalMap,mesh.material.roughnessMap]){
   if(texture)texture.anisotropy=8;
  }
 }
 for(const material of oldMaterials){
  for(const value of Object.values(material))if(value?.isTexture)oldTextures.add(value);
  material.dispose();
 }
 for(const texture of oldTextures)texture.dispose();
 library.traverse(mesh=>mesh.geometry?.dispose());
}


export function installCourtyardBranches(root,asset){
 let bounds,clippedHedge,soil;const hedgeParts=new Set();
 asset.traverse(mesh=>{
  if(mesh.isMesh&&mesh.userData.bellSoil)soil=mesh;
  if(mesh.userData.bounds)bounds=mesh.userData.bounds;
  if(mesh.isMesh&&mesh.userData.amphitheatreHedge)clippedHedge=mesh;
  if(mesh.isMesh&&mesh.userData.bellHedge)hedgeParts.add(mesh.material.name);
 });
 if(!Array.isArray(bounds)||bounds.length!==8||!bounds.every(Number.isFinite)){
  disposeObject(asset);throw new Error('Missing courtyard tree bounds');
 }
 const cuts=[0,4].map(i=>new THREE.Box3(
  new THREE.Vector3(bounds[i],-.1,bounds[i+2]),new THREE.Vector3(bounds[i+1],9,bounds[i+3])));
 cutMaterialBatches(root,new Set(['Game / Material_466']),cuts);
 if(soil?.material.map&&soil.material.normalMap){
  const oldSoil=root.getObjectByName('Bell garden / fallback soil');
  if(oldSoil){oldSoil.removeFromParent();disposeObject(oldSoil);}
 }
 if(clippedHedge){
  const oldHedge=root.getObjectByName('Amphitheatre / clipped planter hedge');
  if(oldHedge){oldHedge.removeFromParent();disposeObject(oldHedge);}
 }
 if(hedgeParts.has('Bell hedge / folded leaves')&&hedgeParts.has('Bell hedge / branching stems')){
  const shrubs=root.getObjectByName('Bell garden / fallback shrubs');
  if(shrubs){shrubs.removeFromParent();disposeObject(shrubs);}
 }
 asset.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=!mesh.userData.gardenFloor;mesh.receiveShadow=true;}});
 root.add(asset);
}
