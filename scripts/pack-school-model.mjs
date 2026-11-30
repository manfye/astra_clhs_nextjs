import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {serialize,unpackGlb} from './meshopt-glb.mjs';

const packer=fileURLToPath(new URL('../node_modules/.bin/gltfpack',import.meta.url));
const bump='EXT_materials_bump';
const marker='__campus_export_material_';

function imageHashes(doc,bin){
 return (doc.images??[]).map(image=>{
  assert(Number.isInteger(image.bufferView),'An image is external');
  const view=doc.bufferViews[image.bufferView],offset=view.byteOffset??0;
  return createHash('sha256').update(bin.subarray(offset,offset+view.byteLength)).digest('hex');
 });
}

// gltfpack sometimes emits the same embedded scan at multiple physical offsets
// for different materials. Retain every JSON reference and reuse identical bytes.
function shareImageStorage(model,bin){
 const refs=[];
 for(const view of model.bufferViews){
  if((view.buffer??0)===0)refs.push(view);
  const compressed=view.extensions?.EXT_meshopt_compression;
  if(compressed&&(compressed.buffer??0)===0)refs.push(compressed);
 }
 const images=new Set(model.images.map(i=>model.bufferViews[i.bufferView]));
 const seen=new Map(),duplicate=new Map();
 for(const image of images){
  const start=image.byteOffset??0,end=start+image.byteLength,bytes=bin.subarray(start,end);
  const hash=createHash('sha256').update(bytes).digest('hex');
  if(!seen.has(hash)){seen.set(hash,{start,bytes});continue;}
  const first=seen.get(hash);
  if(start===first.start||!bytes.equals(first.bytes))continue;
  // Copy only when this entire aligned range is private to image views.
  const stop=start+Math.ceil(bytes.length/4)*4;
  if(refs.some(r=>{const offset=r.byteOffset??0;return offset<stop&&offset+r.byteLength>start&&
   !(images.has(r)&&offset===start&&r.byteLength===bytes.length);}))continue;
  duplicate.set(start,{start,stop,target:first.start});
 }
 const skips=[...duplicate.values()].sort((a,b)=>a.start-b.start);
 if(!skips.length)return bin;
 const pieces=[];let cursor=0;
 for(const range of skips){pieces.push(bin.subarray(cursor,range.start));cursor=range.stop;}
 pieces.push(bin.subarray(cursor));const small=Buffer.concat(pieces);
 for(const view of refs){
  const from=view.byteOffset??0,source=duplicate.get(from)?.target??from;
  let to=source;
  for(const span of skips){if(span.stop>source)break;to-=span.stop-span.start;}
  assert(small.subarray(to,to+view.byteLength).equals(bin.subarray(from,from+view.byteLength)),
   'A buffer changed while sharing repeated scan images');
  view.byteOffset=to;
 }
 model.buffers[0].byteLength=small.length;
 return small;
}

/** Pack the static interchange copy, retaining image content, source nodes and surface finishes. */
export async function packSchoolModel(input,output,temporary){
 const {doc,bin}=unpackGlb(await readFile(input));
 const originals=structuredClone(doc.materials);
 // A distinct temporary name prevents the packer merging visually similar finishes that
 // have different bump maps or strengths. Restore their actual names after packing.
 doc.materials.forEach((m,i)=>{m.name=marker+i;});
 const named=path.join(temporary,'named.glb'),compacted=path.join(temporary,'mesh.glb');
 await writeFile(named,serialize(doc,bin));
 const run=spawnSync(packer,['-i',named,'-o',compacted,'-cc','-kn','-km','-ke','-vpf','-vp','16','-vn','12','-vtf','-vt','16'],{stdio:'inherit'});
 if(run.status!==0)throw new Error('School geometry compression failed');
 const {doc:result,bin:packed}=unpackGlb(await readFile(compacted));
 const hashes=imageHashes(doc,bin),packedHashes=imageHashes(result,packed);
 assert.deepEqual(new Set(packedHashes),new Set(hashes),'An embedded image changed');
 function sources(model){return model.nodes.flatMap(n=>n.extras?.source_object?[JSON.stringify(n.extras.source_object)]:[]).sort();}
 assert.deepEqual(sources(result),sources(doc),'A model source ID changed');
 const boundary=model=>model.nodes.find(n=>n.extras?.osmBoundaryWay)?.extras;
 assert.deepEqual(boundary(result),boundary(doc),'The campus attribution changed');
 for(const material of result.materials){
  assert(material.name.startsWith(marker));
  const original=originals[Number(material.name.slice(marker.length))];
  if(original.name)material.name=original.name;else delete material.name;
  const ext=original.extensions?.[bump];
  if(!ext)continue;
  const restored=structuredClone(ext);
  if(restored.bumpTexture){
   // The campus plaster, paving and roof materials use their albedo luminance for fine relief.
   assert.equal(restored.bumpTexture.index,original.pbrMetallicRoughness.baseColorTexture.index);
   restored.bumpTexture=structuredClone(material.pbrMetallicRoughness.baseColorTexture);
  }
  (material.extensions??={})[bump]=restored;
  if(!result.extensionsUsed.includes(bump))result.extensionsUsed.push(bump);
 }
 const size=(await stat(input)).size,bytes=serialize(result,shareImageStorage(result,packed));
 await writeFile(output,bytes.length<size?bytes:await readFile(input));
 console.log('Portable geometry packing:',size.toLocaleString(),'→',Math.min(size,bytes.length).toLocaleString(),'bytes');
}
