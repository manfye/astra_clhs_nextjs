/**
 * Authoring step: writes a lighter campus model for the opening download.
 * It joins corners that were stored once per triangle, simplifies small rounded objects within
 * a few millimetres and encodes the result again. The complete model is only read.
 * Run `npm run build:lean` after the complete model changes.
 */
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {MeshoptSimplifier as simplifier} from 'meshoptimizer';
import {serialize,unpackGlb} from './meshopt-glb.mjs';

const root=new URL('../',import.meta.url),require=createRequire(import.meta.url),draco='KHR_draco_mesh_compression';
export const leanFiles={source:'blender/web-assets/campus/campus-game.glb',cuts:'blender/web-assets/campus/campus-cuts.json',model:'blender/web-assets/campus/campus-lean.glb',record:'blender/web-assets/campus/campus-lean.json'};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
/** The bundled Draco files are classic scripts inside an ES module package. */
async function library(name){
 const folder=new URL('node_modules/three/examples/jsm/libs/draco/',root),module={exports:{}};
 new Function('module','exports','require','__dirname','__filename',readFileSync(new URL(name,folder),'utf8'))(module,module.exports,require,folder.pathname,name);
 // The library resolves to itself, which would never settle, so hand it over in a wrapper.
 return new Promise(done=>module.exports({onModuleLoaded:ready=>done({ready})}));
}

/** Largest change in metres for each kind of surface. Anything else keeps its exact shape. */
const allowance=[
 [/^Game \/ Material_122$/,.003],[/^Game \/ Material_(543|548|450)$/,.004],
 [/^Game \/ Car \//,.004],[/woven teal curtains/,.006],[/Hall \/ brushed aluminium/,.003],
 [/^Game \/ Roof \/ fired clay tone/,.006],[/dark bronze hands and numerals/,.002],[/^Game \/ Material_466$/,.006],
];
export async function createCodec(){
 const [{ready:decoder},{ready:encoder}]=await Promise.all([library('draco_decoder.js'),library('draco_encoder.js')]);
 return {
  decode(doc,bin,primitive){
   const link=primitive.extensions[draco],view=doc.bufferViews[link.bufferView],start=view.byteOffset??0,bytes=bin.subarray(start,start+view.byteLength);
   const reader=new decoder.Decoder(),buffer=new decoder.DecoderBuffer(),mesh=new decoder.Mesh();
   buffer.Init(new Int8Array(bytes),bytes.length);const status=reader.DecodeBufferToMesh(buffer,mesh);if(!status.ok())throw new Error(status.error_msg());
   const faces=mesh.num_faces(),points=mesh.num_points(),index=new Uint32Array(faces*3),triple=new decoder.DracoInt32Array();
   for(let i=0;i<faces;i++){reader.GetFaceFromMesh(mesh,i,triple);for(let k=0;k<3;k++)index[i*3+k]=triple.GetValue(k);}
   const attributes={};
   for(const [name,id] of Object.entries(link.attributes)){
    const a=reader.GetAttributeByUniqueId(mesh,id),values=new decoder.DracoFloat32Array();reader.GetAttributeFloatForAllPoints(mesh,a,values);
    const out=new Float32Array(points*a.num_components());for(let i=0;i<out.length;i++)out[i]=values.GetValue(i);
    attributes[name]=out;decoder.destroy(values);
   }
   for(const o of [triple,mesh,buffer,reader])decoder.destroy(o);
   return {index,attributes};
  },
  encode({index,attributes}){
   const writer=new encoder.Encoder(),builder=new encoder.MeshBuilder(),mesh=new encoder.Mesh(),points=attributes.POSITION.length/3,ids={};
   builder.AddFacesToMesh(mesh,index.length/3,index);
   for(const [name,values] of Object.entries(attributes)){
    const type=name==='POSITION'?encoder.POSITION:name==='NORMAL'?encoder.NORMAL:encoder.TEX_COORD;
    ids[name]=builder.AddFloatAttributeToMesh(mesh,type,points,values.length/points,values);
   }
   let extent=0;for(let k=0;k<3;k++){let low=Infinity,high=-Infinity;for(let i=k;i<attributes.POSITION.length;i+=3){low=Math.min(low,attributes.POSITION[i]);high=Math.max(high,attributes.POSITION[i]);}extent=Math.max(extent,high-low);}
   writer.SetSpeedOptions(0,0);
   // Keep positions within half a millimetre however large the chunk is.
   writer.SetAttributeQuantization(encoder.POSITION,Math.max(10,Math.min(18,Math.ceil(Math.log2(extent/.001+1)))));
   writer.SetAttributeQuantization(encoder.NORMAL,9);writer.SetAttributeQuantization(encoder.TEX_COORD,13);
   writer.SetEncodingMethod(encoder.MESH_EDGEBREAKER_ENCODING);
   const data=new encoder.DracoInt8Array(),length=writer.EncodeMeshToDracoBuffer(mesh,data);if(!length)throw new Error('Could not encode a mesh');
   const out=Buffer.alloc(length);for(let i=0;i<length;i++)out[i]=data.GetValue(i);
   for(const o of [data,mesh,builder,writer])encoder.destroy(o);
   return {bytes:out,ids};
  },
 };
}

/** Renumber corners, dropping any that no triangle uses. */
function compact(index,attributes,remap){
 const next=new Map(),out=[],keep=[];
 for(let i=0;i<index.length;i+=3){
  const t=[0,1,2].map(k=>remap?remap[index[i+k]]:index[i+k]);if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;
  for(const v of t){let id=next.get(v);if(id===undefined){id=next.size;next.set(v,id);keep.push(v);}out.push(id);}
 }
 const picked={};for(const [name,values] of Object.entries(attributes)){const n=values.length/(attributes.POSITION.length/3);picked[name]=new Float32Array(keep.length*n);keep.forEach((v,i)=>{for(let k=0;k<n;k++)picked[name][i*n+k]=values[v*n+k];});}
 return {index:new Uint32Array(out),attributes:picked};
}
function weld({index,attributes},steps){
 const count=attributes.POSITION.length/3,seen=new Map(),remap=new Uint32Array(count);
 for(let i=0;i<count;i++){
  let key='';for(const [name,step] of Object.entries(steps)){const values=attributes[name];if(!values)continue;const n=values.length/count;for(let k=0;k<n;k++)key+=Math.round(values[i*n+k]/step)+',';}
  const found=seen.get(key);if(found===undefined){seen.set(key,i);remap[i]=i;}else remap[i]=found;
 }
 return compact(index,attributes,remap);
}
/** Smooth shading across gentle bends, crisp edges elsewhere. For rounded objects saved as flat facets. */
function shade({index,attributes},crease=Math.cos(42*Math.PI/180)){
 const joined=weld({index,attributes},{POSITION:.0002,...(attributes.TEXCOORD_0&&{TEXCOORD_0:.0005})}),p=joined.attributes.POSITION,faces=joined.index.length/3;
 const spots=new Map(),place=new Uint32Array(p.length/3);for(let i=0;i<place.length;i++){const key=[0,1,2].map(k=>Math.round(p[i*3+k]*5000)).join();let id=spots.get(key);if(id===undefined)spots.set(key,id=spots.size);place[i]=id;}
 const normals=new Float32Array(faces*3),around=Array.from({length:spots.size},()=>[]);
 for(let f=0;f<faces;f++){
  const [a,b,c]=[0,1,2].map(k=>joined.index[f*3+k]*3),u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);
  normals.set([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],f*3);for(let k=0;k<3;k++)around[place[joined.index[f*3+k]]].push(f);
 }
 const size=f=>Math.hypot(normals[f*3],normals[f*3+1],normals[f*3+2])||1e-12,n=joined.index.length,out={POSITION:new Float32Array(n*3),NORMAL:new Float32Array(n*3)};
 if(joined.attributes.TEXCOORD_0)out.TEXCOORD_0=new Float32Array(n*2);
 for(let i=0;i<n;i++){
  const v=joined.index[i],f=Math.floor(i/3),sum=[0,0,0],own=size(f);
  for(const g of around[place[v]]){let dot=0;for(let k=0;k<3;k++)dot+=normals[f*3+k]*normals[g*3+k];if(g===f||dot/(own*size(g))>crease)for(let k=0;k<3;k++)sum[k]+=normals[g*3+k];}
  const length=Math.hypot(...sum)||1;for(let k=0;k<3;k++){out.POSITION[i*3+k]=p[v*3+k];out.NORMAL[i*3+k]=sum[k]/length;}
  if(out.TEXCOORD_0)for(let k=0;k<2;k++)out.TEXCOORD_0[i*2+k]=joined.attributes.TEXCOORD_0[v*2+k];
 }
 return weld({index:Uint32Array.from({length:n},(_,i)=>i),attributes:out},{POSITION:.0002,NORMAL:.02,TEXCOORD_0:.0005});
}
function simplify({index,attributes},error){
 const count=attributes.POSITION.length/3,extra=new Float32Array(count*5);
 for(let i=0;i<count;i++){extra.set(attributes.NORMAL.subarray(i*3,i*3+3),i*5);if(attributes.TEXCOORD_0)extra.set(attributes.TEXCOORD_0.subarray(i*2,i*2+2),i*5+3);}
 const [kept]=simplifier.simplifyWithAttributes(index,attributes.POSITION,3,extra,5,[.012,.012,.012,.01,.01],null,0,error,['ErrorAbsolute']);
 return compact(kept,attributes);
}
/** Loose single triangles: sparse blades on the field, dense leaves in the planters. */
function thinLeaves(mesh,keepOne){
 const {index,attributes}=mesh,p=attributes.POSITION,grow=Math.sqrt(keepOne),out=[],moved=new Float32Array(p);
 for(let f=0;f<index.length/3;f++){
  if(f*2654435761%4294967296/4294967296>1/keepOne)continue;
  const ids=[0,1,2].map(k=>index[f*3+k]);
  for(let k=0;k<3;k++){const middle=ids.reduce((n,i)=>n+p[i*3+k],0)/3;for(const i of ids)moved[i*3+k]=middle+(p[i*3+k]-middle)*grow;}
  out.push(...ids);
 }
 return compact(new Uint32Array(out),{...attributes,POSITION:moved});
}
/** Keep the lawn and drop its scattered slivers. The viewer draws real grass near the camera. */
function lawnOnly({index,attributes}){
 const p=attributes.POSITION,kept=[];
 for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>index[i+k]*3),u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);
  if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2>.01)kept.push(index[i],index[i+1],index[i+2]);
 }
 return compact(new Uint32Array(kept),attributes);
}

/**
 * Leave out triangles the viewer always cuts away before the first view (see record-campus-cuts.mjs).
 * One stays inside each box, so every cut still finds its part. Pieces crossing an edge stay whole.
 */
export function trim({index,attributes},{matrix:m,boxes},margin=.004){
 const p=attributes.POSITION,world=i=>[0,1,2].map(k=>m[k]*p[i*3]+m[4+k]*p[i*3+1]+m[8+k]*p[i*3+2]+m[12+k]),spots=Array.from({length:p.length/3},(_,i)=>world(i));
 const left=boxes.map(()=>true),kept=[];
 for(let i=0;i<index.length;i+=3){
  const corners=[0,1,2].map(k=>spots[index[i+k]]);
  const box=boxes.findIndex(b=>corners.every(v=>v.every((n,k)=>n>b[k]+margin&&n<b[k+3]-margin)));
  if(box>=0&&!left[box])continue;
  if(box>=0)left[box]=false;kept.push(index[i],index[i+1],index[i+2]);
 }
 return compact(new Uint32Array(kept),attributes);
}

export async function buildLean(data,cuts={}){
 await simplifier.ready;simplifier.useExperimentalFeatures=true;
 const codec=await createCodec(),{doc,bin}=unpackGlb(data),fresh=new Map(),report=[],owner=new Map();
 // Some meshes share a declared count. Each gets its own, since they no longer stay equal.
 const own=(accessor,view)=>{if(!owner.has(accessor))owner.set(accessor,view);if(owner.get(accessor)===view)return accessor;const next=doc.accessors.push(structuredClone(doc.accessors[accessor]))-1;owner.set(next,view);return next;};
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const link=p.extensions?.[draco];if(!link)continue;
  p.indices=own(p.indices,link.bufferView);for(const key of Object.keys(p.attributes))p.attributes[key]=own(p.attributes[key],link.bufferView);
 }
 for(const [part,mesh] of doc.meshes.entries())for(const primitive of mesh.primitives){
  const link=primitive.extensions?.[draco];if(!link)continue;
  if(fresh.has(link.bufferView))throw new Error('Shared mesh data is not supported');
  const name=doc.materials[primitive.material]?.name??'',before=codec.decode(doc,bin,primitive),old=doc.bufferViews[link.bufferView].byteLength;
  const faceted=before.index.length===before.attributes.POSITION.length/3,error=allowance.find(([kind])=>kind.test(name))?.[1];
  let next=before;
  if(/mixed tropical turf/.test(name))next=lawnOnly(before);
  else if(/^Game \/ Living foliage shade/.test(name))next=thinLeaves(before,2);
  else if(error&&faceted)next=shade(before);
  if(cuts[part])next=trim(next,cuts[part]);
  next=weld(next,{POSITION:.0001,NORMAL:.004,TEXCOORD_0:.0001});
  if(error)next=simplify(next,error);
  const {bytes,ids}=codec.encode(next);
  const changed=next.index.length!==before.index.length;
  // Exact shapes switch only when the new encoding really is smaller.
  if(!changed&&bytes.length>old*.97)continue;
  // Read the stored result back, so every declared count and bound is what the browser receives.
  link.attributes=ids;const view={byteOffset:0,byteLength:bytes.length},stored=codec.decode({bufferViews:{[link.bufferView]:view}},bytes,primitive);
  for(const [key,accessor] of Object.entries(primitive.attributes)){
   const a=doc.accessors[accessor],values=stored.attributes[key],n=a.type==='VEC2'?2:3;a.count=values.length/n;
   if(a.min){a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity);for(let i=0;i<values.length;i++){a.min[i%n]=Math.min(a.min[i%n],values[i]);a.max[i%n]=Math.max(a.max[i%n],values[i]);}}
  }
  const indices=doc.accessors[primitive.indices];indices.count=stored.index.length;indices.componentType=stored.attributes.POSITION.length/3>65535?5125:5123;
  fresh.set(link.bufferView,bytes);report.push({name,triangles:[before.index.length/3,stored.index.length/3],bytes:[old,bytes.length]});
 }
 const chunks=[],placed=new Map();let length=0;
 doc.bufferViews.forEach((view,i)=>{
  const start=view.byteOffset??0,key=fresh.has(i)?'new/'+i:start+'/'+view.byteLength,bytes=fresh.get(i)??bin.subarray(start,start+view.byteLength);
  if(!placed.has(key)){const pad=(-length)&3;chunks.push(Buffer.alloc(pad),bytes);placed.set(key,length+pad);length+=pad+bytes.length;}
  view.byteOffset=placed.get(key);view.byteLength=bytes.length;
 });
 doc.buffers[0].byteLength=length;
 return {data:serialize(doc,Buffer.concat(chunks)),report};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const source=readFileSync(new URL(leanFiles.source,root)),{data,report}=await buildLean(source,JSON.parse(readFileSync(new URL(leanFiles.cuts,root))));
 writeFileSync(new URL(leanFiles.model,root),data);
 writeFileSync(new URL(leanFiles.record,root),JSON.stringify({source_sha256:digest(source),lean_sha256:digest(data),source_bytes:source.length,lean_bytes:data.length},null,1)+'\n');
 const total=key=>[0,1].map(i=>report.reduce((n,r)=>n+r[key][i],0));
 console.log('Lean campus:',(source.length/1e6).toFixed(1),'→',(data.length/1e6).toFixed(1),'MB. Changed objects:',report.length,'triangles',total('triangles').join(' → '),'bytes',total('bytes').join(' → '));
 if(process.argv.includes('--table'))for(const r of report.sort((a,b)=>b.bytes[1]-a.bytes[1]).slice(0,40))console.log(r.name.padEnd(48),r.triangles.join(' → ').padEnd(18),r.bytes.join(' → '));
}
