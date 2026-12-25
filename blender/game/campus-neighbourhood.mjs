import * as THREE from 'three';
import {createCanopyLeaves} from './campus-leaves.mjs';

// Illustrative Penang street colours; no entry records a particular house.
const walls=['#f0ebdd','#e8dcc0','#f2efe6','#dfd3bd','#d9e0d6','#ead2b4','#e9e3d3','#cfd9dc'];
const roofs=['#8a5140','#774637','#96604b','#6b4438','#80503f','#9b9d97','#665850','#9a6b54'];
const leafA=new THREE.Color('#3f5c2b'),leafB=new THREE.Color('#6d8541');
const SECTOR=275;

/** Quads as [corners, shade], corners counter-clockwise from the visible side. */
function quads(list){
 const position=[],color=[],index=[];
 for(const [corners,shade] of list){
  const n=position.length/3,rgb=Array.isArray(shade)?shade:[shade,shade,shade];
  for(const p of corners){position.push(...p);color.push(...rgb);}
  for(let i=1;i<corners.length-1;i++)index.push(n,n+i,n+i+1);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
 g.setIndex(index);g.computeVertexNormals();return g;
}
const glass=[.13,.19,.21];
/** Unit block standing on y=0. The street side is -z. */
function shell(floors,bays,porch){
 const list=[
  [[[.5,0,-.5],[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5]],1],[[[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5]],.94],
  [[[-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5]],.97],[[[.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5]],.97],
 ];
 for(let f=0;f<floors;f++)for(let b=0;b<bays;b++){
  const x=(b+.5)/bays-.5,w=.33/bays,y0=(f+.33)/floors,y1=(f+.78)/floors;
  // Offsets are in unit depth, about 10 cm on a 12 m plot.
  list.push([[[x+w,y0,-.509],[x-w,y0,-.509],[x-w,y1,-.509],[x+w,y1,-.509]],glass],[[[x-w,y0,.509],[x+w,y0,.509],[x+w,y1,.509],[x-w,y1,.509]],glass]);
 }
 if(porch){
  const y=.94/floors,t=y+.05,z=-.72;
  list.push([[[.48,t,-.5],[.48,t,z],[-.48,t,z],[-.48,t,-.5]],.86],[[[.48,y,z],[-.48,y,z],[-.48,t,z],[.48,t,z]],.92],[[[.48,y,-.5],[-.48,y,-.5],[-.48,y,z],[.48,y,z]],.45]);
  for(const x of [-.46,.42])list.push([[[x+.04,0,z],[x,0,z],[x,y,z],[x+.04,y,z]],.9]);
 }else list.push([[[-.5,1,-.5],[-.5,1,.5],[.5,1,.5],[.5,1,-.5]],.72]);
 return quads(list);
}
/** Ridge along the street, eaves over the front and back walls. */
function gable(){
 const e=.55,s=.5,drop=-.1;
 return quads([
  [[[s,drop,-e],[-s,drop,-e],[-s,1,0],[s,1,0]],1],[[[-s,drop,e],[s,drop,e],[s,1,0],[-s,1,0]],.93],
  [[[-s,0,-.5],[-s,0,.5],[-s,1,0]],.8],[[[s,0,.5],[s,0,-.5],[s,1,0]],.8],
 ]);
}
/** Soft lobed crown for trees too distant to show individual leaves. */
function crownGeometry(){
 const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,color=[],v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize();
  const lobe=Math.sin(v.x*5.1+1.3)*Math.sin(v.y*4.7+.4)*Math.sin(v.z*5.5+2.2)+.35*Math.sin(v.x*11)*Math.cos(v.z*10+v.y*7);
  p.setXYZ(i,...v.clone().multiplyScalar(1+.22*lobe).toArray());
  const shade=.62+.30*(v.y*.5+.5)+.16*lobe;color.push(shade,shade,shade);
 }
 g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
 // Rounded normals hide the facets left by the non-indexed source mesh.
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(p.array),3));g.normalizeNormals();g.deleteAttribute('uv');
 return g;
}

/** Dress the packaged neighbours with batched homes and trees. */
export function installNeighbourhood(asset,leafyCrown){
 const holder=asset.getObjectByProperty('name','Neighbourhood')??asset,{homes=[],trees=[]}=holder.userData;
 delete holder.userData.homes;delete holder.userData.trees;
 asset.name='Neighbouring homes and trees';asset.userData.externalSetting=true;
 asset.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
 const batches=new Map(),matrix=new THREE.Matrix4(),at=new THREE.Vector3(),size=new THREE.Vector3(),turn=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 const add=(kind,x,y,z,angle,sx,sy,sz,color)=>{
  const key=[kind,Math.floor(x/SECTOR),Math.floor(z/SECTOR)].join('/');
  if(!batches.has(key))batches.set(key,{key,kind,matrices:[],colors:[]});
  const batch=batches.get(key);
  batch.matrices.push(matrix.compose(at.set(x,y,z),turn.setFromAxisAngle(up,angle),size.set(sx,sy,sz)).clone());batch.colors.push(color);
 };
 const wallColors=walls.map(c=>new THREE.Color(c)),roofColors=roofs.map(c=>new THREE.Color(c));
 for(let i=0;i<homes.length;i+=9){
  const [type,x,z,angle,w,h,d,wall,roof]=homes.slice(i,i+9),paint=wallColors[Math.floor(wall*walls.length)%walls.length];
  if(type===1){add('slab',x,0,z,angle,w,h,d,paint);continue;}
  add(h>5?'double':'single',x,0,z,angle,w,h,d,paint);
  add('roof',x,h,z,angle,w,d*.2,d,roofColors[Math.floor(roof*roofs.length)%roofs.length]);
 }
 for(let i=0;i<trees.length;i+=5){
  const [x,z,radius,height,shade]=trees.slice(i,i+5),color=leafA.clone().lerp(leafB,shade),angle=shade*40;
  const reach=Math.hypot(x-7,z),near=leafyCrown&&reach<230;
  const round=radius*(1+.15*Math.sin(angle));
  if(!near)add('crown',x,height-radius*.8,z,angle,round,radius*.8,radius,color);
  else{
   // On Low, a dark core fills a light shell of leaves, so few sprays still read as a full crown.
   add('plain',x,height-radius*.84,z,angle,round*.74,radius*.56,radius*.74,color.clone().multiplyScalar(.62));
   add('sprays',x,height-radius*.8,z,angle,round*1.12,radius*.9,radius*1.12,new THREE.Color().setHSL(.25+shade*.04,.14,.88+shade*.10));
   const leaves=new THREE.Color().setHSL(.25+shade*.04,.14,.74+shade*.16),paired=reach<150;
   add('leaves',x+Math.cos(angle)*radius*(paired?.35:0),height-radius*.78,z+Math.sin(angle)*radius*(paired?.35:0),angle,radius*(paired?.85:1),radius*.76,radius*(paired?.85:1),leaves);
   // A second offset crown breaks up the repeated canopy beside the school.
   if(paired)add('leaves',x-Math.cos(angle)*radius*.42,height-radius*1.05,z-Math.sin(angle)*radius*.42,angle+2,radius*.78,radius*.66,radius*.78,leaves);
  }
  add('trunk',x,0,z,angle,radius*.055+.08,height-radius,radius*.055+.08,new THREE.Color('#75624e'));
 }
 const paint=new THREE.MeshStandardMaterial({name:'Neighbourhood / painted walls and windows',roughness:.88,vertexColors:true});
 const tile=new THREE.MeshStandardMaterial({name:'Neighbourhood / roof coverings',roughness:.9,vertexColors:true});
 const leaf=new THREE.MeshStandardMaterial({name:'Neighbourhood / distant foliage',roughness:.95,vertexColors:true});
 const bark=new THREE.MeshStandardMaterial({name:'Neighbourhood / bark',roughness:1});
 const round=crownGeometry();
 const trunk=new THREE.CylinderGeometry(.7,1,1,5,1,true).translate(0,.5,0);
 const parts={single:[()=>shell(1,2,true),paint],double:[()=>shell(2,2,true),paint],slab:[()=>shell(9,11,false),paint],roof:[gable,tile],
  crown:[()=>round,leaf],plain:[()=>round,leaf],trunk:[()=>trunk,bark],leaves:[()=>leafyCrown.geometry,leafyCrown?.material],sprays:[()=>createCanopyLeaves(4,true),leafyCrown?.material]};
 const geometries=new Map(),used=new Set(),sectors=[];
 for(const {key,kind,matrices,colors} of batches.values()){
  const [make,material]=parts[kind];if(!geometries.has(kind))geometries.set(kind,make());used.add(material);
  const mesh=new THREE.InstancedMesh(geometries.get(kind),material,matrices.length);mesh.name='Neighbourhood / '+kind;mesh.userData.sight='Neighbourhood '+key;
  matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i]);});
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.receiveShadow=true;mesh.castShadow=kind!=='crown'&&kind!=='plain';asset.add(mesh);sectors.push({kind,mesh});
 }
 if(!used.has(bark))trunk.dispose();
 if(!used.has(leaf))round.dispose();
 for(const m of [paint,tile,leaf,bark])if(!used.has(m))m.dispose();
 /** Skip sectors that rooftops and trees hide at eye level; returns whether any changed. */
 function update(camera,quality){
  const limit=camera.position.y>30?Infinity:quality==='low'?170:480;
  let changed=false;
  for(const {kind,mesh} of sectors){
   const {center,radius}=mesh.boundingSphere;
   const wanted=kind==='leaves'?quality!=='low':kind==='plain'||kind==='sprays'?quality==='low':true;
   const visible=wanted&&camera.position.distanceTo(center)-radius<limit;
   if(mesh.visible!==visible){mesh.visible=visible;changed=true;}
  }
  return changed;
 }
 return {group:asset,update};
}
