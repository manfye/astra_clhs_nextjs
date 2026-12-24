import * as THREE from 'three';
import {academicRoofStudies,form6RoofStudy as six} from '../../data/campus-building-studies.mjs';
import {subtractGeometryBox} from './geometry-cutout.mjs';

/** Original filtered ceramic finish; references are not redistributed. */
function tileTexture(){
 const pixels=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const row=Math.floor(y/64),u=(x+(row%2)*16)%32,v=y%64;
  const noise=((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%11-5;
  const shade=v>61?.63:v<2?1.02:.85+.12*Math.sin(u/32*Math.PI);
  const value=Math.max(0,Math.min(255,Math.round(shade*255+noise)));
  pixels.set([value,value,value,255],(y*128+x)*4);
 }
 const texture=new THREE.DataTexture(pixels,128,128);texture.name='Campus / original overlapping ceramic finish';
 texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=8;texture.needsUpdate=true;return texture;
}

// Smooth patches span neighbouring tiles. Long streaks run down the pitch.
function kilnVariation(x,y,seed){
 const ix=Math.floor(x),iy=Math.floor(y);
 const mix=t=>t*t*(3-2*t);
 const u=mix(x-ix),v=mix(y-iy);
 function grain(a,b){
  let n=Math.imul(a+seed,1597334677)^Math.imul(b+37,3812015801);
  n=Math.imul(n^(n>>>16),2246822519);
  return ((n^(n>>>13))>>>0)/4294967295;
 }
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(grain(ix,iy),grain(ix+1,iy),u),
  THREE.MathUtils.lerp(grain(ix,iy+1),grain(ix+1,iy+1),u),v);
}

const roofDrawRanges=new WeakMap(),localEye=new THREE.Vector3();

/** Omit the 18 mm tile edges when they project to less than half a pixel. */
export function updateAcademicRoofDetail(group,camera,pixelHeight){
 const ranges=roofDrawRanges.get(group);
 if(!ranges)return false;
 const focalPixels=camera?pixelHeight/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))):Infinity;
 if(camera)group.worldToLocal(camera.getWorldPosition(localEye));
 let changed=false;
 for(const {geometry,topCount} of ranges){
  const full=!camera||geometry.boundingBox.distanceToPoint(localEye)<=.018*focalPixels/.5;
  const count=full?Infinity:topCount;
  if(geometry.drawRange.count!==count){geometry.setDrawRange(0,count);changed=true;}
 }
 return changed;
}

/** Small vent gables on both long slopes. Their number and spacing are illustrative. */
function roofGablets(r,clay,plaster){
 const pitch=(r.ridgeY-r.eaveY)/r.halfWidth,front=r.halfWidth*.62,half=.95,height=.92;
 const y=d=>r.ridgeY-pitch*d,base=y(front),peak=base+height,back=front-height/pitch;
 const faces=[],covers=[];
 for(const sign of [-1,1])for(const share of [.27,.73]){
  const z=r.minZ+(r.maxZ-r.minZ)*share,at=(d,yy,dz)=>[r.x+sign*d,yy,z+dz];
  faces.push(...at(front,base,-half),...at(front,base,half),...at(front,peak,0));
  // Roof planes overhang the vent wall and die into the tiled slope behind it.
  const nose=front+.16,drop=.08;
  for(const side of [-1,1])covers.push(...at(nose,peak+.05,0),...at(back,peak+.05,0),...at(nose,base-drop,side*(half+.14)),...at(back,peak+.05,0),...at(front,base-drop,side*(half+.14)),...at(nose,base-drop,side*(half+.14)));
 }
 return [['vent wall',faces,plaster],['vent cover',covers,clay]].map(([name,positions,material])=>{
  const g=new THREE.BufferGeometry(),count=positions.length/3;
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(count*3).fill(.92),3));g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,material);mesh.name=`Academic roof / OSM ${r.osmId} ${name}`;return mesh;
 });
}

export function addAcademicWingRoofs(root){
 // Served GLB retains smooth generic gables above its roof slabs. Replace only
 // those elevated roof batches, otherwise they conceal the new ceramic surface.
 root.updateMatrixWorld(true);const retired=new Set();
 for(const r of academicRoofStudies){
  const cut=new THREE.Box3(new THREE.Vector3(r.x-r.halfWidth-.8,15.6,r.minZ-.5),new THREE.Vector3(r.x+r.halfWidth+.8,21,r.maxZ+.5));
  root.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isInstancedMesh||!['Game / Material_580','Game / Material_584','Game / Material_586'].includes(mesh.material?.name))return;
   const next=subtractGeometryBox(mesh.geometry,mesh.matrixWorld,cut);if(next){retired.add(mesh.geometry);mesh.geometry=next;}
  });
 }
 const retained=new Set();root.traverse(o=>{if(o.geometry)retained.add(o.geometry);});for(const geometry of retired)if(!retained.has(geometry))geometry.dispose();
 const group=new THREE.Group();group.name='Photo study / tiled academic wing roofs';
 const tiles=tileTexture(),clay=new THREE.MeshStandardMaterial({name:'Photo study / academic ceramic tiles',color:'#785b4c',map:tiles,bumpMap:tiles,bumpScale:.008,roughness:.9,vertexColors:true});
 const plaster=new THREE.MeshStandardMaterial({name:'Photo study / academic gable plaster',color:'#e2dfcf',roughness:.9});
 const metal=new THREE.MeshStandardMaterial({color:'#727871',roughness:.75,metalness:.12});
 const gutters=[],caps=[],ranges=[],up=new THREE.Vector3(0,1,0),along=new THREE.Vector3(0,0,1);
 clay.side=plaster.side=THREE.DoubleSide;
 // Stretch a unit part between two points. Caps run along Y and gutters along Z.
 const span=(from,to,axis)=>{
  const run=to.clone().sub(from),length=run.length(),scale=axis===up?new THREE.Vector3(1,length,1):new THREE.Vector3(1,1,length);
  return new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(axis,run.normalize()),scale);
 };
 for(const r of academicRoofStudies){
  const rise=r.ridgeY-r.eaveY,hip=r.halfWidth;
  // The photographed wings are hipped: each end falls at the same pitch as the
  // sides. `limits` gives a course's extent; `place` maps it onto the campus.
  const slopes=[
   ...[-1,1].map(sign=>({name:'tiled slope',flip:sign<0,seed:sign,from:r.minZ,to:r.maxZ,limits:d=>[r.minZ+hip-d,r.maxZ-hip+d],place:(a,d)=>[r.x+sign*d,a]})),
   ...[-1,1].map(sign=>({name:'tiled hip',flip:sign>0,seed:3*sign,from:r.x-hip,to:r.x+hip,limits:d=>[r.x-d,r.x+d],place:(a,d)=>[a,sign<0?r.minZ+hip-d:r.maxZ-hip+d]})),
  ];
  for(const slope of slopes){
   // Shallow overlapping courses give close views a real ceramic silhouette.
   const positions=[],uvs=[],colors=[],indices=[],lips=[],length=slope.to-slope.from;
   const rows=Math.ceil(r.halfWidth/.42),columns=Math.ceil(length/.48),rowStep=r.halfWidth/rows,columnStep=length/columns;
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const near=row*rowStep,far=Math.min(r.halfWidth,near+rowStep+.022),base=slope.from+col*columnStep;
    const [low,high]=slope.limits(far);
    if(base+columnStep<=low||base>=high)continue;
    const start=positions.length/3;
    const hash=(Math.imul(col+1,73856093)^Math.imul(row+1,19349663)^r.osmId)>>>0;
    const fired=kilnVariation(base/6.8,near/3.1,r.osmId+slope.seed);
    const streak=kilnVariation(base/1.9,near/9.3,r.osmId);
    const eave=near/r.halfWidth;
    const tone=.79+.20*fired+.12*streak+((hash%23)/22-.5)*.11-.10*eave*eave;
    // The supplier's photo shows a warmer western slope and a darker eastern wing.
    const aged=r.x>0?.09:.025;
    const rgb=[tone*(1-aged),tone*(1-aged*.44),tone+(1-fired)*.05];
    for(const dist of [near,far]){
     const [min,max]=slope.limits(dist);
     for(let sample=0;sample<5;sample++){
      const a=Math.max(min,Math.min(max,base+sample*columnStep/4)),[xx,zz]=slope.place(a,dist);
      const yy=r.ridgeY-rise*dist/r.halfWidth+.028+.026*Math.sin(sample*Math.PI/4)+(dist===far?.01:0);
      positions.push(xx,yy,zz);uvs.push((a-slope.from)/1.92,dist/.84);colors.push(...rgb);
     }
    }
    for(let sample=0;sample<4;sample++)indices.push(start+sample,start+sample+1,start+sample+6,start+sample,start+sample+6,start+sample+5);
    // Thin lower lip catches shade between courses without separate meshes.
    for(let sample=0;sample<5;sample++){
     const i=(start+5+sample)*3;positions.push(positions[i],positions[i+1]-.018,positions[i+2]);
     const j=(start+5+sample)*2;uvs.push(uvs[j],uvs[j+1]);colors.push(...rgb.map(c=>c*.84));
    }
    for(let sample=0;sample<4;sample++)lips.push(start+5+sample,start+6+sample,start+11+sample,start+5+sample,start+11+sample,start+10+sample);
   }
   const topCount=indices.length;
   for(const index of lips)indices.push(index);
   if(slope.flip)for(let i=0;i<indices.length;i+=3)[indices[i],indices[i+1]]=[indices[i+1],indices[i]];
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
   geometry.computeVertexNormals();geometry.computeBoundingBox();ranges.push({geometry,topCount});
   const mesh=new THREE.Mesh(geometry,clay);mesh.name=`Academic roof / OSM ${r.osmId} ${slope.name}`;group.add(mesh);
  }
  const ridgeEnds=[r.minZ+hip,r.maxZ-hip].map(z=>new THREE.Vector3(r.x,r.ridgeY+.06,z));
  caps.push(span(...ridgeEnds,up));
  const corner=(sx,z,y)=>new THREE.Vector3(r.x+sx*hip,y,z);
  for(const sx of [-1,1]){
   caps.push(span(ridgeEnds[0],corner(sx,r.minZ,r.eaveY+.05),up),span(ridgeEnds[1],corner(sx,r.maxZ,r.eaveY+.05),up));
   gutters.push(span(corner(sx,r.minZ,r.eaveY-.06),corner(sx,r.maxZ,r.eaveY-.06),along));
  }
  for(const z of [r.minZ,r.maxZ])gutters.push(span(corner(-1,z,r.eaveY-.06),corner(1,z,r.eaveY-.06),along));
  group.add(...roofGablets(r,clay,plaster));
 }
 // Unit-length ridge caps and gutters keep detail batched across both roofs.
 const ridgeMaterial=clay.clone();ridgeMaterial.vertexColors=false;ridgeMaterial.map=null;ridgeMaterial.bumpMap=null;
 const ridge=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.14,1,12),ridgeMaterial,caps.length);caps.forEach((m,i)=>ridge.setMatrixAt(i,m));ridge.name='Academic roofs / ceramic ridge caps';group.add(ridge);
 const gutter=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.13,1),metal,gutters.length);
 gutters.forEach((m,i)=>gutter.setMatrixAt(i,m));gutter.name='Academic roofs / slim eave gutters';group.add(gutter);
 for(const mesh of group.children){mesh.castShadow=mesh.receiveShadow=true;if(mesh.isInstancedMesh){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}}
 roofDrawRanges.set(group,ranges);root.add(group);return group;
}

export function refineForm6Roof(root){
 const b=six.cut,cut=new THREE.Box3(new THREE.Vector3(b.minX,b.minY,b.minZ),new THREE.Vector3(b.maxX,b.maxY,b.maxZ));
 const retired=new Set();root.updateMatrixWorld(true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!['Game / Material_580','Game / Material_584','Game / Material_586','Game / Material_468'].includes(mesh.material?.name))return;
  // Only roof-like, wholly elevated batches/components: never the lower window walls.
  mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  if(bounds.max.y<b.minY||!bounds.intersectsBox(cut))return;
  const next=subtractGeometryBox(mesh.geometry,mesh.matrixWorld,cut);if(next){retired.add(mesh.geometry);mesh.geometry=next;}
 });
 const retained=new Set();root.traverse(o=>{if(o.geometry)retained.add(o.geometry);});for(const g of retired)if(!retained.has(g))g.dispose();
 const group=new THREE.Group();group.name='Photo study / Form 6 flat roof edge';
 const concrete=new THREE.MeshStandardMaterial({name:'Photo study / Form 6 roof concrete',color:'#cfcec0',roughness:.96});
 const trim=new THREE.MeshStandardMaterial({name:'Photo study / Form 6 parapet plaster',color:'#dedcc9',roughness:.9});
 const shape=new THREE.Shape(six.points.map(([x,z])=>new THREE.Vector2(x,-z))),geometry=new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false});
 geometry.rotateX(-Math.PI/2);geometry.translate(0,six.y,0);const slab=new THREE.Mesh(geometry,concrete);slab.name='Form 6 / flat roof slab';group.add(slab);
 const matrices=[];for(let i=0;i<six.points.length;i++){
  const [ax,az]=six.points[i],[bx,bz]=six.points[(i+1)%six.points.length],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  matrices.push(new THREE.Matrix4().compose(new THREE.Vector3((ax+bx)/2,six.y+.12+six.parapetHeight/2,(az+bz)/2),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.atan2(dz,dx)),new THREE.Vector3(length,six.parapetHeight,.22)));
 }
 const parapets=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),trim,matrices.length);matrices.forEach((m,i)=>parapets.setMatrixAt(i,m));parapets.name='Form 6 / low flat-roof parapets';parapets.instanceMatrix.needsUpdate=true;parapets.computeBoundingSphere();group.add(parapets);
 for(const mesh of group.children)mesh.castShadow=mesh.receiveShadow=true;root.add(group);return group;
}
