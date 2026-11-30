import * as THREE from 'three';

/** Subtract a world-space box while interpolating the original vertex attributes. */
export function subtractGeometryBox(geometry,matrix,box){
 const attributes=Object.entries(geometry.attributes),output=Object.fromEntries(attributes.map(([name])=>[name,[]]));
 let removed=false;
 const index=geometry.index,count=index?.count??geometry.attributes.position.count;
 const read=i=>{
  const vertex={values:{},point:new THREE.Vector3()};
  for(const [name,a] of attributes)vertex.values[name]=Array.from({length:a.itemSize},(_,c)=>a.getComponent(i,c));
  vertex.point.fromArray(vertex.values.position).applyMatrix4(matrix);return vertex;
 };
 const mix=(a,b,t)=>({point:a.point.clone().lerp(b.point,t),values:Object.fromEntries(attributes.map(([name])=>[name,a.values[name].map((v,c)=>v+(b.values[name][c]-v)*t)]))});
 const emit=poly=>{for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]])for(const [name] of attributes)output[name].push(...v.values[name]);};
 const planes=[['x',box.min.x,1],['x',box.max.x,-1],['y',box.min.y,1],['y',box.max.y,-1],['z',box.min.z,1],['z',box.max.z,-1]];
 for(let i=0;i<count;i+=3){
  let pending=[0,1,2].map(j=>read(index?index.getX(i+j):i+j));
  // Keep triangles wholly outside without generating unnecessary subdivisions.
  if(planes.some(([axis,value,sign])=>pending.every(v=>(v.point[axis]-value)*sign<0))){emit(pending);continue;}
  for(const [axis,value,sign] of planes){
   if(!pending.length)break;
   const inside=[],outside=[];
   for(let j=0;j<pending.length;j++){
    const a=pending[j],b=pending[(j+1)%pending.length],da=(a.point[axis]-value)*sign,db=(b.point[axis]-value)*sign;
    (da>=0?inside:outside).push(a);
    if((da>=0)!==(db>=0)){const v=mix(a,b,da/(da-db));inside.push(v);outside.push(v);}
   }
   emit(outside);pending=inside;
  }
  if(pending.length>=3)removed=true;
 }
 if(!removed)return null;
 const result=new THREE.BufferGeometry();
 for(const [name,a] of attributes)result.setAttribute(name,new THREE.Float32BufferAttribute(output[name],a.itemSize));
 result.computeBoundingBox();result.computeBoundingSphere();return result;
}

/** Clip selected material batches while preserving geometry shared outside the cuts. */
export function cutMaterialBatches(root,materials,cuts){
 const retired=new Set();
 root.updateMatrixWorld(true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!materials.has(mesh.material?.name))return;
  for(const cut of cuts){
   mesh.geometry.computeBoundingBox();
   if(!mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).intersectsBox(cut))continue;
   const next=subtractGeometryBox(mesh.geometry,mesh.matrixWorld,cut);
   if(next){retired.add(mesh.geometry);mesh.geometry=next;}
  }
 });
 root.traverse(mesh=>retired.delete(mesh.geometry));
 for(const geometry of retired)geometry.dispose();
}
