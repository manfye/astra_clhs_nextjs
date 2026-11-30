import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const extension='EXT_meshopt_compression';
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
export function unpackGlb(data){
 const length=data.readUInt32LE(12);
 return {doc:JSON.parse(data.subarray(20,20+length)),bin:data.subarray(28+length)};
}
export async function decodedView(doc,bin,index){
 const view=doc.bufferViews[index],codec=view.extensions?.[extension];
 if(!codec)return bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength);
 await MeshoptDecoder.ready;
 const output=Buffer.alloc(view.byteLength),offset=codec.byteOffset??0;
 MeshoptDecoder.decodeGltfBuffer(output,codec.count,codec.byteStride,bin.subarray(offset,offset+codec.byteLength),codec.mode,codec.filter);
 return output;
}
export function serialize(doc,bin){
 const json=Buffer.from(JSON.stringify(doc));
 const jsonLength=(json.length+3)&~3,binLength=(bin.length+3)&~3;
 const out=Buffer.alloc(28+jsonLength+binLength);
 [0x46546c67,2,out.length,jsonLength,0x4e4f534a].forEach((n,i)=>out.writeUInt32LE(n,i*4));
 out.fill(32,20,20+jsonLength);json.copy(out,20);
 out.writeUInt32LE(binLength,20+jsonLength);out.writeUInt32LE(0x004e4942,24+jsonLength);
 bin.copy(out,28+jsonLength);return out;
}
/** Compress independent attribute and index streams without reordering a single index. */
export async function compressGlb(data){
 const {doc,bin}=unpackGlb(data);
 if(doc.buffers.length!==1||doc.extensionsUsed?.includes(extension))return data;
 await MeshoptEncoder.ready;
 const accessors=new Map();
 for(const a of doc.accessors??[]){
  if(a.bufferView===undefined)continue;
  if(!accessors.has(a.bufferView))accessors.set(a.bufferView,[]);
  accessors.get(a.bufferView).push(a);
 }
 const pieces=[],offsets=new Map();
 let offset=0,virtualSize=0;
 function store(key,payload){
  if(offsets.has(key))return offsets.get(key);
  const pad=(-offset)&3;
  if(pad){pieces.push(Buffer.alloc(pad));offset+=pad;}
  const start=offset;pieces.push(payload);offset+=payload.length;offsets.set(key,start);return start;
 }
 for(const [i,v] of doc.bufferViews.entries()){
  const start=v.byteOffset??0,raw=bin.subarray(start,start+v.byteLength);
  const attrs=accessors.get(i)??[],a=attrs[0];
  const stride=v.byteStride??(attrs.length===1?widths[a.type]*bytes[a.componentType]:0);
  const mode=v.target===34963?'INDICES':'ATTRIBUTES';
  if(a&&stride>0&&stride<=256&&(mode==='INDICES'?[2,4].includes(stride):stride%4===0)&&raw.length%stride===0&&raw.length>256){
   const count=raw.length/stride;
   const coded=MeshoptEncoder.encodeGltfBuffer(raw,count,stride,mode);
   if(coded.length+160<raw.length){
    const compressedOffset=store(`encoded/${i}`,coded);
    v.extensions={...v.extensions,[extension]:{buffer:0,byteOffset:compressedOffset,byteLength:coded.length,byteStride:stride,count,mode}};
    // The extension's placeholder buffer supplies aligned logical offsets for
    // ordinary accessors while the actual GLB binary contains only encoded data.
    v.buffer=1;v.byteOffset=virtualSize;virtualSize+=(v.byteLength+3)&~3;
    continue;
   }
  }
  v.byteOffset=store(`raw/${start}/${v.byteLength}`,raw);
 }
 if(!virtualSize)return data;
 doc.buffers[0].byteLength=offset;
 doc.buffers.push({byteLength:virtualSize,extensions:{[extension]:{fallback:true}}});
 for(const key of ['extensionsUsed','extensionsRequired'])doc[key]=[...new Set([...(doc[key]??[]),extension])];
 const packed=serialize(doc,Buffer.concat(pieces));
 if(packed.length>=data.length)return data;
 const verified=unpackGlb(packed),original=unpackGlb(data);
 for(let i=0;i<doc.bufferViews.length;i++){
  assert((await decodedView(verified.doc,verified.bin,i)).equals(await decodedView(original.doc,original.bin,i)),`Buffer ${i} changed`);
 }
 return packed;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output]=process.argv.slice(2);
 await writeFile(output,await compressGlb(await readFile(input)));
}
