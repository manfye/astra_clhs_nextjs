/** Solid building surfaces, indexed by plan position so that a shot tests only what it passes. */
import * as THREE from 'three';

/** The school core: front block, hall and both academic wings. */
export const core={x0:-70,x1:82,z0:-112,z1:-26,y1:14};
const plant=/tree|leaf|leaves|foliage|canopy|crown|vegetation|grass|turf|hedge|shrub|palm/i;
export function createWalls(root,area=core){
 const columns=Math.ceil(area.x1-area.x0),rows=Math.ceil(area.z1-area.z0),clamp=(v,n)=>Math.max(0,Math.min(n-1,v));
 let store=new Float32Array(9*65536),count=0;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),matrix=new THREE.Matrix4(),sphere=new THREE.Sphere(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
 const near=s=>s.center.x+s.radius>area.x0&&s.center.x-s.radius<area.x1&&s.center.z+s.radius>area.z0&&s.center.z-s.radius<area.z1;
 function add(mesh,world){
  const g=mesh.geometry,p=g.attributes.position,index=g.index,total=index?index.count:p.count;
  for(let i=0;i+2<total;i+=3){
   a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(world);
   b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(world);
   c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(world);
   if(Math.max(a.x,b.x,c.x)<area.x0||Math.min(a.x,b.x,c.x)>area.x1||Math.max(a.z,b.z,c.z)<area.z0||Math.min(a.z,b.z,c.z)>area.z1||Math.min(a.y,b.y,c.y)>area.y1)continue;
   // Screws, wires and book edges do not stop a shot.
   if(e1.subVectors(b,a).cross(e2.subVectors(c,a)).lengthSq()<4e-6)continue;
   if(count*9+9>store.length){const grown=new Float32Array(store.length*2);grown.set(store);store=grown;}
   store.set([a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z],count++*9);
  }
 }
 root.updateWorldMatrix(true,true);
 root.traverseVisible(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.attributes.position||plant.test(mesh.name))return;
  const list=[mesh.material].flat();
  if(list.every(m=>m.transparent||m.transmission>0||m.alphaTest>0||plant.test(m.name)))return;
  if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
  for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
   const world=mesh.isInstancedMesh?(mesh.getMatrixAt(i,matrix),matrix.premultiply(mesh.matrixWorld)):mesh.matrixWorld;
   if(near(sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(world)))add(mesh,world);
  }
 });
 store=store.slice(0,count*9);
 const span=i=>{const o=i*9;return [
  clamp(Math.floor(Math.min(store[o],store[o+3],store[o+6])-area.x0),columns),clamp(Math.floor(Math.max(store[o],store[o+3],store[o+6])-area.x0),columns),
  clamp(Math.floor(Math.min(store[o+2],store[o+5],store[o+8])-area.z0),rows),clamp(Math.floor(Math.max(store[o+2],store[o+5],store[o+8])-area.z0),rows)];};
 const first=new Uint32Array(columns*rows+1);
 for(let i=0;i<count;i++){const [c0,c1,r0,r1]=span(i);for(let r=r0;r<=r1;r++)for(let k=c0;k<=c1;k++)first[r*columns+k+1]++;}
 for(let i=1;i<first.length;i++)first[i]+=first[i-1];
 const place=first.slice(),members=new Uint32Array(first[first.length-1]);
 for(let i=0;i<count;i++){const [c0,c1,r0,r1]=span(i);for(let r=r0;r<=r1;r++)for(let k=c0;k<=c1;k++)members[place[r*columns+k]++]=i;}

 let struck=-1;const gone=new Uint8Array(count);
 function meet(i,o,d){
  const s=i*9,ax=store[s],ay=store[s+1],az=store[s+2],ux=store[s+3]-ax,uy=store[s+4]-ay,uz=store[s+5]-az,vx=store[s+6]-ax,vy=store[s+7]-ay,vz=store[s+8]-az;
  const px=d.y*vz-d.z*vy,py=d.z*vx-d.x*vz,pz=d.x*vy-d.y*vx,det=ux*px+uy*py+uz*pz;
  if(Math.abs(det)<1e-9)return Infinity;
  const tx=o.x-ax,ty=o.y-ay,tz=o.z-az,u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)return Infinity;
  const qx=ty*uz-tz*uy,qy=tz*ux-tx*uz,qz=tx*uy-ty*ux,v=(d.x*qx+d.y*qy+d.z*qz)/det;if(v<0||u+v>1)return Infinity;
  const t=(vx*qx+vy*qy+vz*qz)/det;return t>.02?t:Infinity;
 }
 return {triangles:count,contains:(x,z)=>x>area.x0&&x<area.x1&&z>area.z0&&z<area.z1,
  /** Let shots pass where an object has been destroyed. */
  clear({x0,x1,y0,y1,z0,z1}){
   for(let r=clamp(Math.floor(z0-area.z0),rows);r<=clamp(Math.floor(z1-area.z0),rows);r++)for(let k=clamp(Math.floor(x0-area.x0),columns);k<=clamp(Math.floor(x1-area.x0),columns);k++)for(let i=first[r*columns+k];i<first[r*columns+k+1];i++){
    const s=members[i]*9;let held=true,above=false;
    for(let e=0;e<9&&held;e+=3){const x=store[s+e],y=store[s+e+1],z=store[s+e+2];held=x>=x0&&x<=x1&&y>=y0-.02&&y<=y1&&z>=z0&&z<=z1;above||=y>y0+.015;}
    if(held&&above)gone[members[i]]=1;
   }
  },
  restore(){gone.fill(0);},
  /** Which way the last struck surface faces, turned towards the shot. */
  facing(target,d){
   if(struck<0)return target.set(0,1,0);
   const s=struck*9;e1.set(store[s+3]-store[s],store[s+4]-store[s+1],store[s+5]-store[s+2]);e2.set(store[s+6]-store[s],store[s+7]-store[s+1],store[s+8]-store[s+2]);
   target.crossVectors(e1,e2).normalize();return target.dot(d)>0?target.negate():target;
  },
  /** Distance to the first solid surface along a unit direction, or Infinity. */
  cast(o,d,range){
   let enter=0,leave=range;
   for(const [p,v,lo,hi] of [[o.x,d.x,area.x0,area.x1],[o.z,d.z,area.z0,area.z1]]){
    if(Math.abs(v)<1e-9){if(p<lo||p>hi)return Infinity;continue;}
    const s=(lo-p)/v,t=(hi-p)/v;enter=Math.max(enter,Math.min(s,t));leave=Math.min(leave,Math.max(s,t));
   }
   if(enter>=leave)return Infinity;
   const x=o.x+d.x*(enter+1e-5)-area.x0,z=o.z+d.z*(enter+1e-5)-area.z0;
   let col=clamp(Math.floor(x),columns),row=clamp(Math.floor(z),rows),best=Infinity;
   const sx=d.x>0?1:-1,sz=d.z>0?1:-1,wx=Math.abs(1/d.x),wz=Math.abs(1/d.z);
   let nextX=d.x===0?Infinity:enter+(d.x>0?col+1-x:x-col)*wx,nextZ=d.z===0?Infinity:enter+(d.z>0?row+1-z:z-row)*wz;
   while(col>=0&&row>=0&&col<columns&&row<rows){
    const cell=row*columns+col,exit=Math.min(nextX,nextZ);
    for(let i=first[cell];i<first[cell+1];i++){if(gone[members[i]])continue;const t=meet(members[i],o,d);if(t<best){best=t;struck=members[i];}}
    if(best<=exit||exit>leave)break;
    if(nextX<nextZ){col+=sx;nextX+=wx;}else{row+=sz;nextZ+=wz;}
   }
   return best<=range?best:Infinity;
  }};
}
