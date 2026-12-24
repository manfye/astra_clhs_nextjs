import * as THREE from 'three';

/** Subtract a world-space box while interpolating the original vertex attributes. */
export function subtractGeometryBox(geometry,matrix,box){
 const attributes=Object.entries(geometry.attributes),position=geometry.attributes.position;
 let removed=false;
 const index=geometry.index,count=index?.count??position.count;
 const vertexIndex=i=>index?index.getX(i):i;
 const read=(i,point)=>{
  const vertex={values:{},point};
  for(const [name,a] of attributes){const values=vertex.values[name]=[];for(let c=0;c<a.itemSize;c++)values.push(a.getComponent(i,c));}
  return vertex;
 };
 const mix=(a,b,t)=>({point:a.point.clone().lerp(b.point,t),values:Object.fromEntries(attributes.map(([name])=>[name,a.values[name].map((v,c)=>v+(b.values[name][c]-v)*t)]))});
 // The result in order: runs of untouched corners as [first,end], and the pieces around each cut.
 const pieces=[];let total=0,run=null;
 const keep=i=>{if(run?.[1]===i)run[1]+=3;else pieces.push(run=[i,i+3]);total+=3;};
 const emit=poly=>{if(poly.length<3)return;run=null;pieces.push({poly});total+=(poly.length-2)*3;};
 const {min,max}=box;
 const planes=[['x',min.x,1],['x',max.x,-1],['y',min.y,1],['y',max.y,-1],['z',min.z,1],['z',max.z,-1]];
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 // An identical outside-plane bit on all three vertices rejects the triangle.
 const outside=p=>(p.x<min.x?1:p.x>max.x?2:0)|(p.y<min.y?4:p.y>max.y?8:0)|(p.z<min.z?16:p.z>max.z?32:0);
 const sides=new Uint8Array(position.count);
 for(let i=0;i<sides.length;i++)sides[i]=outside(a.fromBufferAttribute(position,i).applyMatrix4(matrix));
 for(let i=0;i<count;i+=3){
  const ia=vertexIndex(i),ib=vertexIndex(i+1),ic=vertexIndex(i+2);
  if(sides[ia]&sides[ib]&sides[ic]){keep(i);continue;}
  // Wholly inside the cut: gone, with nothing to unpack.
  if(!(sides[ia]|sides[ib]|sides[ic])){removed=true;continue;}
  a.fromBufferAttribute(position,ia).applyMatrix4(matrix);
  b.fromBufferAttribute(position,ib).applyMatrix4(matrix);
  c.fromBufferAttribute(position,ic).applyMatrix4(matrix);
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
 for(const [name,attribute] of attributes){
  const size=attribute.itemSize,array=new Float32Array(total*size);let at=0;
  // Plain float attributes are copied directly; packed ones are decoded.
  const plain=attribute.array instanceof Float32Array&&!attribute.isInterleavedBufferAttribute&&attribute.array;
  for(const piece of pieces){
   if(piece.poly){
    const {poly}=piece;
    for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]])for(const value of v.values[name])array[at++]=value;
   }else for(let i=piece[0];i<piece[1];i++){
    const vertex=vertexIndex(i);
    if(plain)for(let c=0,from=vertex*size;c<size;c++)array[at++]=plain[from+c];
    else for(let c=0;c<size;c++)array[at++]=attribute.getComponent(vertex,c);
   }
  }
  result.setAttribute(name,new THREE.BufferAttribute(array,size));
 }
 result.computeBoundingBox();result.computeBoundingSphere();return result;
}

/** Clip selected material batches while preserving geometry shared outside the cuts. */
export function cutMaterialBatches(root,materials,cuts){
 const retired=new Set();
 root.updateMatrixWorld(true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!materials.has(mesh.material?.name))return;
  mesh.geometry.computeBoundingBox();
  for(const cut of cuts){
   if(!mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).intersectsBox(cut))continue;
   const next=subtractGeometryBox(mesh.geometry,mesh.matrixWorld,cut);
   if(next){retired.add(mesh.geometry);mesh.geometry=next;}
  }
 });
 root.traverse(mesh=>retired.delete(mesh.geometry));
 for(const geometry of retired)geometry.dispose();
}
