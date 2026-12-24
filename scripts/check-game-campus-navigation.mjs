import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../blender/game/campus/navigation.json',import.meta.url)));
const hall=JSON.parse(fs.readFileSync(new URL('../blender/game/dewan-collision.json',import.meta.url)));
const navigation=createCampusNavigation(data,hall),{valid,floorAt}=navigation;
function route(points){let current={x:points[0][0],z:points[0][1]};assert(valid(current.x,current.z),'valid route start');for(const [x,z] of points.slice(1)){current=moveWithCollision(current,x-current.x,z-current.z,valid);assert(Math.hypot(current.x-x,current.z-z)<.02,`route blocked: wanted ${x},${z}; reached ${current.x},${current.z}`);}return current;}
// The courtyard door faces the grass, behind the front edge of the left recess.
const officeRoute=[[31,-104.6],[31,-101.35],[23.91,-101.35],[23.91,-95],[23.91,-88],[16.5,-88]];
route(officeRoute);route(officeRoute.toReversed());
assert(!valid(30.78,-92.7),'old rear doorway is solid');
assert(!valid(23.0,-100.33)&&!valid(26.15,-100.33),'solid wall beside the recessed door');
assert(!valid(22.55,-101.4)&&!valid(24.9,-102.3),'entry side and back walls are solid');
assert(!valid(26.9,-99.9)&&!valid(19,-89.1),'office side wall and adjacent hall masonry are solid');
assert.equal(floorAt(23.91,-101.35),.50);
assert.equal(floorAt(23.91,-92.5),.40);
for(const side of [-1,1]){
 const path=[[7,-119],[7,-102],[7+side*3.75,-102],[7+side*3.75,-93],[7,-91]];
 route(path);route(path.toReversed());
}
// The photographed entrance is 3.6 m wide, between open two-bay galleries.
assert(!valid(5,-105)&&!valid(9,-105)&&valid(5.6,-105)&&valid(8.4,-105),'portal jambs match the visible opening');
for(const path of [[[-7,-109],[-7,-104]],[[21.2,-109],[21.2,-104]]]){route(path);route(path.toReversed());}
assert(!valid(-7,-102.6)&&!valid(21.2,-102.6),'gallery back walls are solid');
assert(!valid(-3,-105)&&!valid(17,-105),'centre rooms remain closed');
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

const bellRoute=[[-13.55,-104.6],[-13.55,-89],[-30,-89],[-30,-76]];
route(bellRoute);route(bellRoute.toReversed());
assert(!valid(-15,-92.7),'rear wall beside passage remains solid');
assert(!valid(-12.7,-97.5),'classroom dividing wall remains solid');
assert.equal(floorAt(-13.55,-96),.5,'passage has a supported floor');
console.log('PASS: front corridor to bell courtyard and back, adjacent walls and passage floor.');

// Front staircase: one continuous walk up both storeys and back down.
import {frontStair,flightEnd,stairAreas} from '../data/front-stair-study.mjs';
import {destinations} from '../blender/game/campus-destinations.mjs';
function climb(position,points){
 for(const [x,z,floor] of points){
  let previous=position.floor;
  const steps=Math.ceil(Math.hypot(x-position.x,z-position.z)/.05),dx=(x-position.x)/steps,dz=(z-position.z)/steps;
  for(let i=0;i<steps;i++){
   position=navigation.move(position,dx,dz);
   assert(Math.abs(position.floor-previous)<=.13,`sudden drop at ${position.x},${position.z}: ${previous} to ${position.floor}`);previous=position.floor;
  }
  assert(Math.hypot(position.x-x,position.z-z)<.02,`stairs blocked: wanted ${x},${z}; reached ${position.x},${position.z},${position.floor}`);
  assert(Math.abs(position.floor-floor)<.02,`expected floor ${floor} at ${x},${z}, found ${position.floor}`);
 }
 return position;
}
const {start,storeys}=frontStair,near=-103.7,far=-106,turn=flightEnd+.5;
const up=[[-9,-104.9,.4],[start-.6,near,.4],[turn,near,2.3],[turn,far,2.3],[start-.6,far,4.2]];
const second=[[start-.6,near,4.2],[turn,near,6.1],[turn,far,6.1],[start-.6,far,8]];
const ground={x:-16,z:-104.9,floor:floorAt(-16,-104.9)};
let visitor=climb(ground,up);
climb(visitor,[[-7,-104.9,4.2],[-30,-104.9,4.3],[-53,-104.5,4.3]]);
visitor=climb(visitor,second);climb(visitor,[[-7,-104.9,8],[-53,-104.5,8.1]]);
const down=[...up,...second].toReversed().map(([x,z,f])=>[x,z,f]);
visitor=climb(visitor,[...down,[-16,-104.9,floorAt(-16,-104.9)]]);
assert(valid(visitor.x,visitor.z),'the stairs return to open ground');
// Push hard in every direction from each walkable surface: nobody may fall or cross a wall.
const inside=(x,z)=>stairAreas.some(a=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1);
let pushes=0;
for(const a of stairAreas)for(const u of [.02,.5,.98])for(const v of [.02,.5,.98]){
 const x=a.x0+(a.x1-a.x0)*u,z=a.z0+(a.z1-a.z0)*v,floor=navigation.standAt(x,z,a.y+(a.rise??0)*Math.max(0,Math.min(1,(x-start)/(flightEnd-start))));
 for(let angle=0;angle<16;angle++){
  let p={x,z,floor};
  for(let i=0;i<40;i++){
   const next=navigation.move(p,Math.cos(angle*Math.PI/8)*.25,Math.sin(angle*Math.PI/8)*.25);pushes++;
   assert(Math.abs(next.floor-p.floor)<=.45,`fell from ${p.floor} to ${next.floor} at ${next.x},${next.z}`);
   assert(next.floor<=1||inside(next.x,next.z),`left the upper floor at ${next.x},${next.z}`);p=next;
  }
 }
}
// Overlapping storeys stay separate.
const upstairs={x:-30,z:-104.9,floor:4.3};
assert.equal(navigation.move(upstairs,.1,0).floor,4.3);
assert.equal(navigation.move({x:-30,z:-104.9},.1,0).floor,floorAt(-30,-104.9),'the ground corridor is unchanged below');
for(const [dx,dz] of [[0,-6],[0,6],[-40,0]]){
 const p=navigation.move(upstairs,dx,dz);
 assert(p.floor===4.3&&p.z>-106.9&&p.z<-102.8&&p.x>-53.7,'parapets, classrooms and the gallery end are solid upstairs');
}
const well=navigation.move({x:start-.6,z:near,floor:8},3,0);
assert(well.x<start&&well.floor===8,'the top landing rail guards the stairwell');
assert(navigation.move({x:start-.6,z:far,floor:.4},3,0).x<start,'the store beneath the stairs is solid');
assert(!valid(-3,-105),'ground-only activities cannot enter the stairwell');
for(const d of destinations.filter(d=>d.floor!==undefined))assert.equal(navigation.standAt(...d.spawn,d.floor),d.floor);
console.log(`PASS: front stairs up two storeys and back, both upper corridors, ${pushes.toLocaleString()} edge pushes without a fall, guard rails and separate storeys.`);
