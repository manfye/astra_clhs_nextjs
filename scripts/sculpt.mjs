/** Shared tools for sculpting figures as smooth solids. Distances are negative inside. */
import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;
export const {hypot,min,max,abs,sin,cos,sqrt,exp,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const join=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k/4;},cutOut=(a,b,k)=>-join(-a,b,k);
export const ball=(x,y,z,c,r)=>hypot(x-c[0],y-c[1],z-c[2])-r;
export const egg=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=hypot(a,b,d),g=hypot(a/r[0],b/r[1],d/r[2]);return g<1e-9?-min(...r):k*(k-1)/g;};
/** A tapering rod. Returns the distance, and leaves how far along it the point is in `along`. */
export let along=0;
export const rod=(x,y,z,a,b,r0,r1=r0)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));along=h;return hypot(x-a[0]-dx*h,y-a[1]-dy*h,z-a[2]-dz*h)-mix(r0,r1,h);};
export const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
// --- surfaces: a net of points where the solid's skin crosses a fine grid
export function net(solid,[lo,hi],h){
 const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/h)+1),[nx,ny,nz]=n,v=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[id(i,j,k)]=solid(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const cell=new Int32Array(nx*ny*nz).fill(-1),points=[],index=[],corner=[];for(let c=0;c<8;c++)corner.push([c&1,c>>1&1,c>>2]);
 const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b]);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const c=corner.map(q=>v[id(i+q[0],j+q[1],k+q[2])]);let mask=0;c.forEach((d,q)=>{if(d<0)mask|=1<<q;});if(!mask||mask===255)continue;
  let x=0,y=0,z=0,m=0;for(const [a,b] of edges){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]),A=corner[a],B=corner[b];x+=mix(A[0],B[0],t);y+=mix(A[1],B[1],t);z+=mix(A[2],B[2],t);m++;}
  cell[id(i,j,k)]=points.length;points.push([lo[0]+(i+x/m)*h,lo[1]+(j+y/m)*h,lo[2]+(k+z/m)*h]);
 }
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;flip?index.push(a,c,b,a,d,c):index.push(a,b,c,a,c,d);};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const s=v[id(i,j,k)]<0;
  if(s!==v[id(i+1,j,k)]<0)quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!s);
  if(s!==v[id(i,j+1,k)]<0)quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!s);
  if(s!==v[id(i,j,k+1)]<0)quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!s);
 }
 return {points,index};
}
export const slope=(f,p,e)=>{const g=[f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)],l=hypot(...g)||1;return g.map(v=>v/l);};

/**
 * Collects sculpted parts and packs them as a GLB. A colour is [r,g,b], or [r,g,b,mark] where the
 * mark goes into the vertex colour's fourth number. Every part also gets a '-light' copy for phones.
 */
export function studio(){
 const parts={};
 function add(part,solid,box,h,colour,{full,light,error=.002,occluders=[solid],weight=.3,ao=1,dye=1}){
  const {points,index}=net(solid,box,h),normals=points.map(p=>slope(solid,p,h*.45));
  const shade=(p,n)=>{let hidden=0;for(const [i,s] of [.008,.018,.038,.070].entries()){let d=s;for(const f of occluders)d=min(d,f(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s));hidden+=max(0,s-d)/s*[.32,.28,.22,.18][i];}return 1-.74*ao*clamp(hidden);};
  const tones=points.map((p,i)=>{const a=shade(p,normals[i]);return colour(...p).map((v,k)=>k<3?clamp(v*a):v);});
  const P=new Float32Array(points.flat()),A=new Float32Array(points.length*6);points.forEach((_,i)=>{A.set(normals[i],i*6);A.set(tones[i].slice(0,3),i*6+3);});
  for(const [copy,size] of [[part,full],[part+'-light',light]]){
   const [small]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index),P,3,A,6,[weight,weight,weight,.6,.6,.6],null,min(index.length,size*3),error*(copy===part?1:3),['ErrorAbsolute']);
   const out=parts[copy]??={position:[],normal:[],color:[],index:[]},map=new Map(),base=out.position.length/3;
   for(const i of small){if(!map.has(i)){map.set(i,base+map.size);out.position.push(...points[i]);out.normal.push(...normals[i]);out.color.push(tones[i][0],tones[i][1],tones[i][2],tones[i][3]??dye);}out.index.push(map.get(i));}
  }
 }
 function pack(title,material,generator){
  const chunks=[],views=[],accessors=[];let length=0;
  const store=(array,type,componentType,target,extra={})=>{const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=(4-length%4)%4;chunks.push(Buffer.alloc(pad),bytes);length+=pad;views.push({buffer:0,byteOffset:length,byteLength:bytes.length,target});length+=bytes.length;accessors.push({bufferView:views.length-1,componentType,count:array.length/{SCALAR:1,VEC3:3,VEC4:4}[type],type,...extra});return accessors.length-1;};
  const names=Object.keys(parts),bounds=(a,f)=>[0,1,2].map(k=>a.reduce((m,v,i)=>i%3===k?f(m,v):m,f===min?1e9:-1e9));
  const meshes=names.map(name=>{const g=parts[name];return {name,primitives:[{attributes:{POSITION:store(new Float32Array(g.position),'VEC3',5126,34962,{min:bounds(g.position,min).map(Math.fround),max:bounds(g.position,max).map(Math.fround)}),NORMAL:store(new Float32Array(g.normal),'VEC3',5126,34962),COLOR_0:store(new Uint16Array(g.color.map(v=>Math.round(v*65535))),'VEC4',5123,34962,{normalized:true})},indices:store(new Uint16Array(g.index),'SCALAR',5123,34963),material:0}]};});
  const bin=Buffer.concat([...chunks,Buffer.alloc((4-length%4)%4)]),doc={asset:{version:'2.0',generator},scene:0,scenes:[{name:title,nodes:names.map((_,i)=>i)}],nodes:names.map((name,i)=>({name,mesh:i})),meshes,materials:[{name:material,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.8}}],accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};
  let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const top=Buffer.alloc(20);top.write('glTF');top.writeUInt32LE(2,4);top.writeUInt32LE(28+json.length+bin.length,8);top.writeUInt32LE(json.length,12);top.write('JSON',16);const mark=Buffer.alloc(8);mark.writeUInt32LE(bin.length);mark.write('BIN\0',4);
  return Buffer.concat([top,json,mark,bin]);
 }
 return {parts,add,pack};
}
