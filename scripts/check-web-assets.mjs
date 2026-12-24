import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {packageCampusOverview} from './package-campus-overview.mjs';
import {unpackGlb,decodedView} from './meshopt-glb.mjs';
import {selectWebAsset} from './select-web-asset.mjs';
import {createRenderSampler} from '../blender/game/render-sampling.mjs';
const root=process.cwd(),source=path.join(root,'blender/game'),optimized=path.join(root,'blender/web-assets');
const manifest=JSON.parse(await readFile(path.join(optimized,'manifest.json')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const registry=JSON.parse(await readFile(new URL('./campus-runtime-assets.json',import.meta.url)));
const coreAsset=registry.find(entry=>entry.overview);
const assets=registry.map(entry=>entry.source??entry);
assert.deepEqual(manifest.assets.map(e=>e.source).sort(),assets.filter(p=>p.endsWith('.glb')).sort());
let before=0,after=0;
for(const entry of manifest.assets){
 const choice=await selectWebAsset(source,optimized,entry.source,manifest);
 assert.equal(choice.optimized,entry.optimized_bytes<entry.original_bytes,entry.source);
 const original=await readFile(path.join(source,entry.source)),output=await readFile(choice.path);
 assert.equal(hash(original),entry.source_sha256);assert.equal(hash(output),entry.optimized_sha256);
 before+=original.length;after+=output.length;
 const parse=b=>{const n=b.readUInt32LE(12);return {doc:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};};
 const a=parse(original),b=parse(output),images=new Set(a.doc.images?.map(i=>i.bufferView));
 for(const key of ['nodes','meshes','accessors','materials','animations','skins','scenes'])assert.deepEqual(a.doc[key],b.doc[key],`${entry.source}: ${key}`);
 for(let i=0;i<a.doc.bufferViews.length;i++){if(images.has(i))continue;assert.deepEqual(await decodedView(a.doc,a.bin,i),await decodedView(b.doc,b.bin,i));}
}
const temp=await mkdtemp(path.join(tmpdir(),'campus-cache-check-'));
try{
 const full=await selectWebAsset(source,optimized,coreAsset.source,manifest);
 const complete=await readFile(full.path);
 await writeFile(path.join(temp,path.basename(coreAsset.source)),complete);
 const overviewName=await packageCampusOverview(temp,coreAsset);
 const opening=await readFile(path.join(temp,overviewName));
 assert.equal(overviewName,path.basename(coreAsset.overview).replace('[hash]',hash(opening).slice(0,16)));
 const original=unpackGlb(complete),overview=unpackGlb(opening);
 assert(opening.length<complete.length*.83,'The opening campus must defer at least 17% of the model');
 const detail=await readFile(path.join(temp,overview.doc.asset.extras.campusReliefPack));
 assert.equal(detail.length,overview.doc.asset.extras.campusReliefBytes);
 const deferred=new Map(overview.doc.images.filter(i=>i.extras?.campusRelief).map(i=>[i.bufferView,i.extras.campusRelief]));
 for(const [index,v] of original.doc.bufferViews.entries()){
  const expected=original.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
  const next=overview.doc.bufferViews[index],range=deferred.get(index);
  const actual=range?detail.subarray(range[0],range[0]+range[1]):overview.bin.subarray(next.byteOffset,next.byteOffset+next.byteLength);
  assert(actual.equals(expected),'Opening view / surface pack lost source buffer '+index);
 }
 for(const key of ['nodes','meshes','accessors','materials','textures','scenes'])assert.deepEqual(original.doc[key],overview.doc[key]);
 const src=path.join(temp,'source'),opt=path.join(temp,'optimized');await mkdir(src);await mkdir(opt);
 await writeFile(path.join(src,'test.glb'),'original');await writeFile(path.join(opt,'test.glb'),'short');
 const record={assets:[{source:'test.glb',original_bytes:8,optimized_bytes:5,source_sha256:hash('original'),optimized_sha256:hash('short')}]};
 assert((await selectWebAsset(src,opt,'test.glb',record)).optimized);
 assert(!(await selectWebAsset(src,opt,'test.glb',null)).optimized);
 await writeFile(path.join(src,'test.glb'),'new source');assert(!(await selectWebAsset(src,opt,'test.glb',record)).optimized);
 await writeFile(path.join(src,'test.glb'),'original');await writeFile(path.join(opt,'test.glb'),'corrupt');assert(!(await selectWebAsset(src,opt,'test.glb',record)).optimized);
 await rm(path.join(opt,'test.glb'));assert(!(await selectWebAsset(src,opt,'test.glb',record)).optimized);
}finally{await rm(temp,{recursive:true,force:true});}
const sampler=createRenderSampler();let updates=0;for(let i=0;i<60;i++)updates+=Number(sampler.due(i*1000/60,true));assert.equal(updates,4);assert(sampler.due(999,false),'final idle snapshot always publishes');
console.log(JSON.stringify({originalBytes:before,optimizedBytes:after,savedBytes:before-after,reductionPercent:Number(((1-after/before)*100).toFixed(2)),diagnosticUpdatesPerSecond:{before:60,after:updates},checks:'geometry/animation bytes, source IDs, hash verification, stale/corrupt/missing fallback, bounded diagnostic updates'},null,2));

// The lighter opening model matches the complete one it came from, object for object.
{
 const {selectLeanCampus}=await import('./select-web-asset.mjs'),{createCodec,trim,leanFiles}=await import('./build-lean-campus.mjs');
 const complete=path.join(optimized,coreAsset.source),chosen=await selectLeanCampus(root,complete);
 assert(chosen,'The lean campus is out of date. Run npm run build:lean');
 const full=unpackGlb(await readFile(complete)),lean=unpackGlb(await readFile(chosen)),codec=await createCodec(),cuts=JSON.parse(await readFile(path.join(root,leanFiles.cuts)));
 for(const key of ['nodes','materials','textures','images','scenes'])assert.deepEqual(lean.doc[key],full.doc[key],'Lean campus '+key);
 assert(lean.bin.length<full.bin.length*.7);let triangles=0,kept=0;
 for(const [i,mesh] of full.doc.meshes.entries()){
  const a=mesh.primitives[0],b=lean.doc.meshes[i].primitives[0],name=full.doc.materials[a.material].name;if(!a.extensions)continue;
  const from=codec.decode(full.doc,full.bin,a),to=codec.decode(lean.doc,lean.bin,b),P=lean.doc.accessors[b.attributes.POSITION];
  assert.equal(P.count,to.attributes.POSITION.length/3);assert.equal(lean.doc.accessors[b.indices].count,to.index.length);
  triangles+=from.index.length/3;kept+=to.index.length/3;
  if(/turf|Living foliage/.test(name))continue;
  let Q=full.doc.accessors[a.attributes.POSITION];
  if(cuts[i]){
   // Parts the viewer cuts lose only what lies wholly inside those cuts.
   const p=trim(from,cuts[i]).attributes.POSITION;Q={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
   for(let n=0;n<p.length;n++){Q.min[n%3]=Math.min(Q.min[n%3],p[n]);Q.max[n%3]=Math.max(Q.max[n%3],p[n]);}
  }
  for(let k=0;k<3;k++)assert(Math.abs(P.min[k]-Q.min[k])<.012&&Math.abs(P.max[k]-Q.max[k])<.012,name+' keeps its size');
 }
 assert(kept<triangles*.7);console.log('Lean campus: '+Math.round(kept/1000)+'k of '+Math.round(triangles/1000)+'k triangles, every object in place and in size.');
}
