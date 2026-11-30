import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

/** Prepare static interchange meshes. The explorer keeps its original buffers. */
export function prepareSchoolGeometry(){
 const geometries=new WeakMap(),atlasPixels=new WeakMap(),litMaterials=new WeakMap();
 const point=new THREE.Vector3();
 function skyReader(texture){
  if(atlasPixels.has(texture))return atlasPixels.get(texture);
  const image=texture.image,canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;
  const {counts,columns,spacing,origin}=texture.userData.probes;
  const [nx,ny,nz]=counts;
  function at(x,y,z){
   const col=(y%columns)*nx+x,row=image.height-1-(Math.floor(y/columns)*nz+z);
   return rgba[4*(row*image.width+col)]/255;
  }
  function sky(p){
   const x=(p.x-origin[0])/spacing[0],y=Math.max(0,(p.y-origin[1])/spacing[1]),z=(p.z-origin[2])/spacing[2];
   if(x<0||z<0||x>nx-1||z>nz-1||y>ny-1)return 1;
   const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
   const I=Math.min(nx-1,i+1),J=Math.min(ny-1,j+1),K=Math.min(nz-1,k+1);
   const lerp=THREE.MathUtils.lerp;
   const layer=h=>lerp(lerp(at(i,h,k),at(I,h,k),x-i),lerp(at(i,h,K),at(I,h,K),x-i),z-k);
   // A static base-colour approximation for interchange viewers that supply their own lights.
   return .57+.43*lerp(layer(j),layer(J),y-j);
  }
  atlasPixels.set(texture,sky);
  return sky;
 }
 function portableGeometry(source){
  if(geometries.has(source))return geometries.get(source);
  let g=source.clone();
  // Binary fractions keep the float accessor layout and compress efficiently.
  for(const [name,attr] of Object.entries(g.attributes)){
   if(attr.isInterleavedBufferAttribute||!(attr.array instanceof Float32Array))continue;
   const scale=name==='position'?4096:32768;
   for(let i=0;i<attr.array.length;i++)attr.array[i]=Math.round(attr.array[i]*scale)/scale;
  }
  if(!g.index&&!g.morphAttributes.position?.length)g=mergeVertices(g,0.000001);
  geometries.set(source,g);return g;
 }
 return function prepare(mesh,world){
  mesh.geometry=portableGeometry(mesh.geometry);
  const m=mesh.material;
  if(!m?.schoolShelter||mesh.isInstancedMesh)return;
  const sky=skyReader(m.schoolShelter),g=mesh.geometry,pos=g.attributes.position,col=g.attributes.color;
  const colors=new Uint8Array(pos.count*4);
  let shaded=false;
  for(let i=0;i<pos.count;i++){
   const v=sky(point.fromBufferAttribute(pos,i).applyMatrix4(world));
   if(v<.995)shaded=true;
   for(let c=0;c<3;c++){
    const original=col&&m.vertexColors?col.getComponent(i,c):1;
    colors[i*4+c]=Math.round(255*THREE.MathUtils.clamp(original*v,0,1));
   }
   colors[i*4+3]=col?.itemSize===4&&m.vertexColors?Math.round(255*col.getW(i)):255;
  }
  if(!shaded)return;
  // Share unchanged vertex and index storage even when a placement receives different light.
  const result=new THREE.BufferGeometry().copy(g);
  result.attributes={...g.attributes,color:new THREE.Uint8BufferAttribute(colors,4,true)};
  result.index=g.index;
  mesh.geometry=result;
  if(!litMaterials.has(m)){const copy=m.clone();copy.vertexColors=true;litMaterials.set(m,copy);}
  mesh.material=litMaterials.get(m);
 };
}
