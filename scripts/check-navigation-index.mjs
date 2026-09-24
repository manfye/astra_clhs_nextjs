import assert from 'node:assert/strict';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {groundValidator} from '../blender/game/campus/navigation.mjs';
import {indexedGroundValidator} from '../blender/game/navigation-index.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../blender/game/campus/navigation.json',import.meta.url)));
data.obstacles.push(JSON.parse(fs.readFileSync(new URL('../blender/game/kancil/placement.json',import.meta.url))).collision);
const old=groundValidator(data.boundary,data.solids,data.obstacles),indexed=indexedGroundValidator(data.boundary,data.solids,data.obstacles);
const points=[];
// Dense deterministic campus coverage plus exact/near rectangle boundaries and grid seams.
for(let x=-110;x<=130;x+=1.25)for(let z=-240;z<=190;z+=1.25)points.push([x,z]);
for(const o of data.obstacles)for(const delta of [-1e-7,0,1e-7])for(const side of [-1,1]){points.push([o.x+side*(o.w/2+.22+delta),o.z]);points.push([o.x,o.z+side*(o.d/2+.22+delta)]);}
for(let x=-120;x<=120;x+=12)for(let z=-240;z<=192;z+=12)for(const delta of [-1e-7,0,1e-7])points.push([x+delta,z+delta]);
for(const [x,z] of points)assert.equal(indexed(x,z),old(x,z),`collision mismatch at ${x},${z}`);
function bench(fn){const start=performance.now();let count=0;for(const [x,z] of points)count+=Number(fn(x,z));return {ms:Number((performance.now()-start).toFixed(2)),valid:count};}
const baseline=bench(old),optimized=bench(indexed);assert.equal(baseline.valid,optimized.valid);
console.log(JSON.stringify({queries:points.length,baseline,optimized,speedup:Number((baseline.ms/optimized.ms).toFixed(2)),scope:'Node CPU benchmark; not browser FPS'},null,2));
