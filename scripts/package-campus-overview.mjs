import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {serialize,unpackGlb} from './meshopt-glb.mjs';

const flatNormal=Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQwAL2v/+BiOh/AAA=','base64');
const fingerprint=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16);

/** Move only normal-only images; all colour maps and every Draco stream stay in the opening view. */
export async function packageCampusOverview(dir,entry){
 const source=path.basename(entry.source),overview=path.basename(entry.overview);
 const {doc,bin}=unpackGlb(await readFile(path.join(dir,source)));
 // A future encoder may add virtual buffers; leave its complete GLB usable.
 if(doc.buffers.length!==1||doc.bufferViews.some(v=>v.extensions))return source;
 const roles=new Map();
 function collect(node){
  for(const [name,field] of Object.entries(node)){
   if(!field||typeof field!=='object')continue;
   if(name==='extras')continue;
   if(!name.endsWith('Texture')||!Number.isInteger(field.index)){collect(field);continue;}
   const t=doc.textures[field.index],image=t.extensions?.EXT_texture_webp?.source??t.source;
   const used=roles.get(image)??new Set();used.add(name);roles.set(image,used);
  }
 }
 doc.materials.forEach(collect);
 const key=v=>[v.byteOffset??0,v.byteLength].join('/');
 const eligible=new Set(),protectedRanges=new Set();
 doc.images.forEach((image,id)=>{
  const used=roles.get(id),range=key(doc.bufferViews[image.bufferView]);
  if(used?.size===1&&used.has('normalTexture')&&image.mimeType==='image/webp')eligible.add(range);
  else if(used)protectedRanges.add(range);
 });
 for(const range of protectedRanges)eligible.delete(range);
 if(!eligible.size)return source;
 const chunks=[],details=[],stored=new Map(),ranges=new Map(),imageViews=new Set();
 let length=0,detailLength=0;
 for(const image of doc.images){
  const view=doc.bufferViews[image.bufferView],range=key(view);
  if(!eligible.has(range))continue;
  if(!ranges.has(range)){
   const start=view.byteOffset??0;
   details.push(bin.subarray(start,start+view.byteLength));
   ranges.set(range,[detailLength,view.byteLength]);detailLength+=view.byteLength;
  }
  imageViews.add(image.bufferView);
  image.extras={...image.extras,campusRelief:ranges.get(range)};
 }
 for(const [index,view] of doc.bufferViews.entries()){
  const replace=imageViews.has(index),start=view.byteOffset??0,id=replace?'flat':key(view);
  const bytes=replace?flatNormal:bin.subarray(start,start+view.byteLength);
  if(!stored.has(id)){
   const pad=(-length)&3;chunks.push(Buffer.alloc(pad),bytes);
   stored.set(id,length+pad);length+=pad+bytes.length;
  }
  view.byteOffset=stored.get(id);view.byteLength=bytes.length;
 }
 const pack=Buffer.concat(details);
 const name=path.basename(entry.surfacePack).replace('[hash]',fingerprint(pack));
 doc.asset.extras={...doc.asset.extras,campusReliefPack:name,campusReliefBytes:detailLength};
 doc.buffers[0].byteLength=length;
 const opening=serialize(doc,Buffer.concat(chunks));
 const openingName=overview.replace('[hash]',fingerprint(opening));
 await writeFile(path.join(dir,name),pack);
 await writeFile(path.join(dir,openingName),opening);
 return openingName;
}
