import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
/** A source edit or stale/corrupt derivative must never silently serve the old model. */
export async function selectWebAsset(source, optimizedRoot, relative, manifest){
 const original=path.join(source,relative),entry=manifest?.assets?.find(a=>a.source===relative);
 if(!entry||entry.optimized_bytes>=entry.original_bytes)return {path:original,optimized:false};
 const [input,output]=await Promise.all([readFile(original),readFile(path.join(optimizedRoot,relative)).catch(()=>null)]);
 if(!output||hash(input)!==entry.source_sha256||hash(output)!==entry.optimized_sha256)return {path:original,optimized:false};
 return {path:path.join(optimizedRoot,relative),optimized:true};
}
