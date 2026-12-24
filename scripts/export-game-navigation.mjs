import fs from 'node:fs';
import ts from 'typescript';
import {wingSpecs,roomWalls} from '../src/components/navigation.ts';
import {COURT_ID,FRONT_BUILDING_ID,landmarkObstacles,form6Obstacles,frontClassrooms} from '../src/components/site-layout.ts';
import {centreBlockObstacles} from '../data/centre-block-study.mjs';
const root=new URL('../',import.meta.url),output=new URL('blender/game/campus/',root);
const data=JSON.parse(fs.readFileSync(new URL('src/components/campus-data.json',root)));
// The classic view keeps the first, wider centre block; this viewer has the photographed one.
const earlierCentre=landmarkObstacles.slice(0,2);
if(earlierCentre.some(o=>o.w!==17.5))throw new Error('The front block obstacles moved');
const obstacles=[...centreBlockObstacles,...landmarkObstacles.slice(2),...form6Obstacles,{x:-30,z:-70,w:5,d:5}];
for(const wing of wingSpecs){const sign=wing.rotation?-1:1;
 for(let n=0;n<5;n++){const z=wing.z+n*12;obstacles.push(...roomWalls(wing.x,z,wing.rotation));
  for(let r=0;r<5;r++)for(const x of [-3.7,-2.35,-1,1,2.35,3.7])obstacles.push({x:wing.x+sign*x,z:z+sign*(-2.8+r*1.45+.26),w:1.17,d:1.16});
  obstacles.push({x:wing.x,z:z+sign*-4.7,w:2.4,d:1});
 }
 const outer=wing.corridorX+(wing.rotation?-1.45:1.45);for(let z=-87;z<=-27;z+=6)obstacles.push({x:outer,z,w:.3,d:.3});
}
for(const [x,z] of [[-37,-63],[-23,-63],[43,-79],[42,-52],[-35,-122],[49,-122]])obstacles.push({x,z:z+.2,w:2.3,d:.7});
for(const [x,z] of [[-44,-85],[-44,-30],[55,-83],[55,-29],[-20,-123],[62,-123]])obstacles.push({x,z,w:.15,d:.15},{x:x+1,z,w:.6,d:.6});
const trees=JSON.parse(fs.readFileSync(new URL('blender/game/vegetation/placements.json',root))).canopies;
for(let i=0;i<trees.length;i+=5){const cluster=trees.slice(i,i+5);obstacles.push({x:cluster.reduce((v,t)=>v+t.matrix[3],0)/5,z:-cluster.reduce((v,t)=>v+t.matrix[7],0)/5,w:1.1,d:1.1});}
const solids=data.features.filter(f=>f.building&&f.id!==COURT_ID&&!wingSpecs.some(w=>w.id===f.id)).map(f=>f.id===FRONT_BUILDING_ID?f.points.map(([x,z])=>[x,Math.max(z,-92.3)]):f.points);
fs.writeFileSync(new URL('navigation.json',output),JSON.stringify({coordinate_system:'Three.js Y-up metres; x/z ground plane',approximate:true,front_classrooms:frontClassrooms,academic_wings:wingSpecs,boundary:data.boundary,solids,obstacles,source:'Existing campus navigation with exported tree placements; rebuilt hall collision supplied separately.'}));
for(const name of ['navigation','dewan-layout','bell-interaction','bell-proximity','mirror-dwell','penalty-rules','basketball-rules']){
 const source=fs.readFileSync(new URL(`src/components/${name}.ts`,root),'utf8');const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
 fs.writeFileSync(new URL(`${name}.mjs`,output),'// Generated from src/components/'+name+'.ts. Run scripts/export-game-navigation.mjs.\n'+code);
}
console.log(`Exported ${obstacles.length} ground obstacles and ${solids.length} building footprints.`);
