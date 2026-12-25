/** Skipping what walls hide must never lose anything, and must not outlive the model it was measured from. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {sightSources} from './sight-sources.mjs';
import {createCampusSight} from '../blender/game/campus-sight.mjs';
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),mesh=(name,key)=>{const m=new THREE.Mesh();m.name=name;if(key)m.userData.sight=key;scene.add(m);return m;};
const roof=mesh('roof'),wall=mesh('wall'),tree=mesh('','tree 1'),guest=mesh('new thing'),off=mesh('roof');off.visible=false;
// Patch 0 hides the roof and the tree; patch 1 was never measured.
const small=createCampusSight(scene,{cell:8,x0:0,z0:0,wide:2,keys:['roof','wall','tree 1'],masks:[Buffer.from([0b101]).toString('base64')],cells:[0,-1]});
let drawn;const draw=(...at)=>{camera.position.set(...at);small.draw(camera,()=>{drawn=[roof,wall,tree,guest,off].map(o=>o.visible);});assert.deepEqual([roof,wall,tree,guest,off].map(o=>o.visible),[true,true,true,true,false],'Everything is back after the frame');return drawn;};
assert.deepEqual(draw(2,2,2),[false,true,false,true,false]);
for(const at of [[10,2,2],[-3,2,2],[30,2,2],[2,2,90],[2,2,-1],[2,5.7,2],[2,60,2]])assert.deepEqual(draw(...at),[true,true,true,true,false],'Unmeasured places, upper floors and the air draw everything: '+at);
assert.throws(()=>{camera.position.set(2,2,2);small.draw(camera,()=>{throw new Error('lost');});});assert(roof.visible&&tree.visible,'Also when drawing fails');

const data=JSON.parse(fs.readFileSync(new URL('../blender/game/campus/sight.json',import.meta.url))),sight=createCampusSight(scene,data);
assert(data.points>10000,'The list comes from a full measurement');assert.deepEqual(data.sources,sightSources(),'A model changed since the list was measured. Run npm run build:campus-sight with the site running');assert.equal(new Set(data.keys).size,data.keys.length);
assert(!data.keys.some(k=>!k||/note|memor|zombie|keeper|football|_net|student/i.test(k)),'Notes and moving things are never skipped');
assert(data.cells.every(i=>i>=-1&&i<data.masks.length));
const gate={x:1.5,y:2.1,z:-190};assert(sight.maskAt(gate),'The field in front of the school is measured');
for(const seen of ['Central_frontage__Frontage__white_painted_masonry','CHUNG_LING_HIGH_SCHOOL_•_raised_metal'])assert(data.keys.includes(seen)&&!sight.hides(seen,gate),seen+' is in view from the field');
assert(data.keys.filter(k=>sight.hides(k,gate)).length>300,'What stands behind the front block is skipped there');
console.log('Walking view: '+data.keys.length+' named objects over '+data.cells.filter(i=>i>=0).length+' patches of ground, always restored.');
