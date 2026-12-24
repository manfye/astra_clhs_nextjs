import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
/** The lighter campus, only while it still matches the complete model it was built from. */
export async function selectLeanCampus(root,complete){
 const folder=path.join(root,'blender/web-assets/campus'),model=path.join(folder,'campus-lean.glb');
 const [record,source,lean]=await Promise.all([readFile(path.join(folder,'campus-lean.json'),'utf8').then(JSON.parse).catch(()=>null),readFile(complete),readFile(model).catch(()=>null)]);
 return record&&lean&&hash(source)===record.source_sha256&&hash(lean)===record.lean_sha256?model:null;
}
/** A source edit or stale/corrupt derivative must never silently serve the old model. */
export async function selectWebAsset(source, optimizedRoot, relative, manifest){
 const original=path.join(source,relative),entry=manifest?.assets?.find(a=>a.source===relative);
 if(!entry||entry.optimized_bytes>=entry.original_bytes)return {path:original,optimized:false};
 const [input,output]=await Promise.all([readFile(original),readFile(path.join(optimizedRoot,relative)).catch(()=>null)]);
 if(!output||hash(input)!==entry.source_sha256||hash(output)!==entry.optimized_sha256)return {path:original,optimized:false};
 return {path:path.join(optimizedRoot,relative),optimized:true};
}
