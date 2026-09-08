import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../blender/game/campus/navigation.json',import.meta.url)));
const hall=JSON.parse(fs.readFileSync(new URL('../blender/game/dewan-collision.json',import.meta.url)));
const {valid,floorAt}=createCampusNavigation(data,hall);
function route(points){let current={x:points[0][0],z:points[0][1]};assert(valid(current.x,current.z),'valid route start');for(const [x,z] of points.slice(1)){current=moveWithCollision(current,x-current.x,z-current.z,valid);assert(Math.hypot(current.x-x,current.z-z)<.02,`route blocked: wanted ${x},${z}; reached ${current.x},${current.z}`);}return current;}
for(const side of [-1,1]){
 const path=[[7,-119],[7,-102],[7+side*3.75,-102],[7+side*3.75,-93],[7,-91]];
 route(path);route(path.toReversed());
}
assert(!valid(7,-100),'mirror blocks direct approach');assert(!valid(7,-55),'stage blocks ground-level walking');
route([[-48,-218],[-48,-205]]);route([[66,-218],[66,-205]]);
assert(!valid(0,-215),'front barrier blocks walking through fence');
assert(!valid(10000,10000),'campus boundary enforced');
assert(Math.abs(floorAt(7,-90)-.38)<.01,'hall floor follows exported mesh');
const blocked=moveWithCollision({x:7,z:-103},0,20,valid);assert(blocked.z<-100.3,'long movement does not tunnel through mirror');
route([[-50.5,-77.6],[-54,-77.6]]);
for(const room of data.front_classrooms){const path=[[room.doorX,-104.6],[room.doorX,-101.2],[room.x,-101.2],[room.x,-99.5]];route(path);route(path.toReversed());}
for(const wing of data.academic_wings)for(let i=0;i<5;i++){const z=wing.z+i*12+(wing.rotation?-4.4:4.4);route([[wing.corridorX,z],[wing.x,z]]);route([[wing.x,z],[wing.corridorX,z]]);}
console.log('PASS: both hall routes in/out, mirror, stage, both gates, perimeter, floor height, anti-tunneling and all 27 ground-floor classroom/office entrances and exits.');
