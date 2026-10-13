import * as THREE from 'three';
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
export function addCourtyardStudies(root){
 const group=new THREE.Group();group.name='Photo studies / amphitheatre and bell garden (approximate)';
 const paving=new THREE.MeshStandardMaterial({color:'#e5dfd2',roughness:.96,map:pavingTexture()});
 const stone=new THREE.MeshStandardMaterial({color:'#b4ac95',roughness:.93});
 const brick=new THREE.MeshStandardMaterial({color:'#a86542',roughness:.95});
 const leaf=new THREE.MeshStandardMaterial({color:'#657942',roughness:1});
 const wood=new THREE.MeshStandardMaterial({color:'#665747',roughness:.85});
 const earthTexture=soilTexture();
 const soil=new THREE.MeshStandardMaterial({color:'#a49776',map:earthTexture,bumpMap:earthTexture,bumpScale:.025,roughness:1});
 function mesh(geometry,material,x,y,z){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 const disc=mesh(new THREE.CircleGeometry(court.pavingRadius,96),paving,court.x,court.floor,court.z);disc.rotation.x=-Math.PI/2;disc.castShadow=false;
 const ring=mesh(new THREE.RingGeometry(court.pavingRadius,court.pavingRadius+.15,96),stone,court.x,court.floor+.002,court.z);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
 const earth=mesh(new THREE.CircleGeometry(bellGarden.outerRadius,96),soil,bellGarden.x,bellGarden.soilFloor,bellGarden.z);earth.rotation.x=-Math.PI/2;earth.castShadow=false;
 const path=mesh(new THREE.RingGeometry(bellGarden.innerRadius,bellGarden.outerRadius,96),paving,bellGarden.x,bellGarden.floor,bellGarden.z);path.rotation.x=-Math.PI/2;path.castShadow=false;
 // Intersect a narrow path with the disk so its ends follow the circular edge.
 const pathShape=new THREE.Shape();const half=1.1,extent=Math.sqrt(bellGarden.outerRadius**2-half**2);
 pathShape.moveTo(-half,-extent);pathShape.lineTo(half,-extent);pathShape.lineTo(half,extent);pathShape.lineTo(-half,extent);pathShape.closePath();
 const crossing=mesh(new THREE.ShapeGeometry(pathShape),paving,bellGarden.x,bellGarden.floor+.001,bellGarden.z);crossing.rotation.x=-Math.PI/2;crossing.castShadow=false;
 // Match world paving scale despite ShapeGeometry's world-unit UVs.
 const crossUV=crossing.geometry.getAttribute('uv');for(let i=0;i<crossUV.count;i++)crossUV.setXY(i,crossUV.getX(i)/(2*bellGarden.outerRadius)+.5,crossUV.getY(i)/(2*bellGarden.outerRadius)+.5);
 // All bricks share one draw batch, with staggered courses and warm colour variation.
 const bricks=new THREE.InstancedMesh(new THREE.BoxGeometry(.39,.095,.62),brick,amphitheatrePlanters.length*12);
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(1,1,1),up=new THREE.Vector3(0,1,0);let index=0;
 for(const segment of amphitheatrePlanters){
  for(let row=0;row<6;row++)for(let col=0;col<2;col++){
   const a=segment.angle+(col-.5+(row%2)*.22)*.05;
   p.set(court.x+Math.sin(a)*court.radius,.45+(row+.5)*.105,court.z+Math.cos(a)*court.radius);q.setFromAxisAngle(up,a);
   bricks.setMatrixAt(index,matrix.compose(p,q,s));bricks.setColorAt(index,new THREE.Color().setHSL(.055+(index%5)*.004,.34,.48+(index%7)*.013));index++;
  }
 }
 bricks.name='Amphitheatre / staggered brick planter';bricks.castShadow=true;bricks.receiveShadow=true;bricks.computeBoundingSphere();group.add(bricks);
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
 for(const batch of [stems,tips]){batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();group.add(batch);}
 stems.name='Bell garden / exposed hedge stems';tips.name='Bell garden / sparse clipped hedge';
 root.add(group);return group;
}
