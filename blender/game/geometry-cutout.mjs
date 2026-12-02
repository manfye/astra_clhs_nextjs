import * as THREE from 'three';

/** Subtract a world-space box while interpolating the original vertex attributes. */
export function subtractGeometryBox(geometry,matrix,box){
 const attributes=Object.entries(geometry.attributes),position=geometry.attributes.position;
 let removed=false,output;
 const index=geometry.index,count=index?.count??position.count;
 const vertexIndex=i=>index?index.getX(i):i;
 const read=(i,point)=>{
  const vertex={values:{},point};
  for(const [name,a] of attributes)vertex.values[name]=Array.from({length:a.itemSize},(_,c)=>a.getComponent(i,c));
  return vertex;
 };
 const emitUncut=i=>{
  const vertex=vertexIndex(i);
  for(const [name,a] of attributes)for(let c=0;c<a.itemSize;c++)output[name].push(a.getComponent(vertex,c));
 };
 const mix=(a,b,t)=>({point:a.point.clone().lerp(b.point,t),values:Object.fromEntries(attributes.map(([name])=>[name,a.values[name].map((v,c)=>v+(b.values[name][c]-v)*t)]))});
 const emit=poly=>{for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]])for(const [name] of attributes)output[name].push(...v.values[name]);};
 const {min,max}=box;
 const planes=[['x',min.x,1],['x',max.x,-1],['y',min.y,1],['y',max.y,-1],['z',min.z,1],['z',max.z,-1]];
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 // An identical outside-plane bit on all three vertices rejects the triangle.
 const outside=p=>(p.x<min.x?1:p.x>max.x?2:0)|(p.y<min.y?4:p.y>max.y?8:0)|(p.z<min.z?16:p.z>max.z?32:0);
 for(let i=0;i<count;i+=3){
  const ia=vertexIndex(i),ib=vertexIndex(i+1),ic=vertexIndex(i+2);
  a.fromBufferAttribute(position,ia).applyMatrix4(matrix);
  b.fromBufferAttribute(position,ib).applyMatrix4(matrix);
  c.fromBufferAttribute(position,ic).applyMatrix4(matrix);
  if(outside(a)&outside(b)&outside(c)){
   if(output){emitUncut(i);emitUncut(i+1);emitUncut(i+2);}
   continue;
  }
  if(!output){
   // Most batches missed by the cut never need to copy their attributes.
   output=Object.fromEntries(attributes.map(([name])=>[name,[]]));
   for(let j=0;j<i;j++)emitUncut(j);
  }
  let pending=[read(ia,a),read(ib,b),read(ic,c)];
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
