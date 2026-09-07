import assert from 'node:assert/strict';
import fs from 'node:fs';
import {groundValidator,roomWalls,wingSpecs,moveWithCollision,rectBlocks} from '../src/components/navigation.ts';
import {COURT_ID,courtPoint,landmarkObstacles,FRONT_BUILDING_ID,frontageMassing} from '../src/components/site-layout.ts';
const data=JSON.parse(fs.readFileSync(new URL('../src/components/campus-data.json',import.meta.url),'utf8'));
const walls=wingSpecs.flatMap(w=>Array.from({length:5},(_,i)=>roomWalls(w.x,w.z+i*12,w.rotation)).flat());
const solids=data.features.filter(f=>f.building&&f.id!==COURT_ID&&!wingSpecs.some(w=>w.id===f.id)).map(f=>f.id===FRONT_BUILDING_ID?frontageMassing(f.points):f.points);
const valid=groundValidator(data.boundary,solids,[...walls,...landmarkObstacles]);
for(const w of wingSpecs)for(let n=0;n<5;n++){
 const sign=w.rotation?-1:1,z=w.z+n*12+sign*4.4,start={x:w.corridorX,z};
 assert(valid(start.x,start.z),`${w.name} ${n+1}: valid corridor entry`);
 const entered=moveWithCollision(start,w.x-start.x,0,valid);
 assert(Math.abs(entered.x-w.x)<.01,`${w.name} ${n+1}: doorway allows entry`);
 const exited=moveWithCollision(entered,start.x-entered.x,0,valid);
 assert(Math.abs(exited.x-start.x)<.01,`${w.name} ${n+1}: doorway allows exit`);
 const wallZ=w.z+n*12;const blocked=moveWithCollision({x:w.corridorX,z:wallZ},w.x-w.corridorX,0,valid);
 assert(Math.abs(blocked.x-w.x)>4.9,`${w.name} ${n+1}: solid wall blocks entry`);
}
// Long frames must not tunnel through a thin wall. Movement slides along it.
const wall={x:0,z:0,w:.12,d:20},free=(x,z)=>!rectBlocks(x,z,wall);
const stopped=moveWithCollision({x:-2,z:0},10,0,free);assert(stopped.x<-.27);
const slide=moveWithCollision({x:-.3,z:0},1,2,free);assert(slide.x<-.27&&slide.z>1.9);
assert(!valid(10000,10000),'cannot leave campus boundary');
for(const [x,z] of [[-50.5,-77.6],[61.5,-86.4],[-38,-74],[5,-121]])assert(valid(x,z),'reset point is traversable');
console.log('PASS: all 10 classroom entrances and exits, solid walls, anti-tunneling, sliding, campus boundary and four spawn locations.');

const start=courtPoint(-20,0),end=courtPoint(20,0);const through=moveWithCollision(start,end.x-start.x,end.z-start.z,valid);assert(Math.hypot(through.x-end.x,through.z-end.z)<.01,'open court can be traversed');
for(const o of landmarkObstacles)assert(!valid(o.x,o.z),'landmark pillars and hoop posts block movement');
assert(valid(7,-123),'clock-tower walking start is accessible');
console.log('PASS: covered court traversal, landmark columns/hoop supports and clock-tower start.');

// Physical key identity must survive Shift/caps changes during a hold.
const {MovementInput}=await import('../src/components/movement-input.ts');
const input=new MovementInput();
input.keyDown({code:'KeyW',key:'w'});
input.keyDown({code:'ShiftLeft',key:'Shift'});
assert(input.directions.has('forward')&&input.sprint);
input.keyUp({code:'KeyW',key:'W'});
assert.equal(input.directions.size,0,'Shift then W release must stop walking');
input.keyDown({code:'KeyW',key:'W'});
input.keyUp({code:'ShiftLeft',key:'Shift'});
input.keyUp({code:'KeyW',key:'w'});
assert.equal(input.directions.size,0,'Shift release before W must also stop');
input.keyDown({code:'KeyW',key:'w'});
input.keyDown({code:'ArrowUp',key:'ArrowUp'});
input.keyUp({code:'KeyW',key:'w'});
assert(input.directions.has('forward'),'Held arrow survives releasing W');
input.hold('forward',true,'pointer:1');
input.keyUp({code:'ArrowUp',key:'ArrowUp'});
assert(input.directions.has('forward'),'Held touch survives keyboard release');
input.release('pointer:1');
assert.equal(input.directions.size,0,'Global pointer release stops touch movement');
input.keyDown({code:'ShiftRight',key:'Shift'});
input.keyDown({code:'KeyW',key:'w'});
input.hold('left',true,'pointer:2');
input.clear();
assert.equal(input.directions.size,0,'Focus loss or mode change clears all movement');
assert.equal(input.sprint,false);
console.log('Movement input release regressions passed.');

const {form6Obstacles,parkingPoint,form6Point,parkedCars,inForm6Landscape}=await import('../src/components/site-layout.ts');
const validSix=groundValidator(data.boundary,solids,[...walls,...landmarkObstacles,...form6Obstacles]);
for(let z=-17;z<=17;z+=.5){const p=parkingPoint(0,z);assert(validSix(p.x,p.z),'Form 6 car park central aisle stays clear');assert(inForm6Landscape(p.x,p.z),'No random trees in car park');}
for(let z=-18;z<=18;z+=.5){const p=form6Point(7.6,z);assert(validSix(p.x,p.z),'Form 6 covered walkway stays clear');}
for(const car of parkedCars){const p=parkingPoint(car.x,car.z);assert(!validSix(p.x,p.z),'Parked cars block the player');}
console.log('PASS: Form 6 walkway, car park aisle, car collisions and tree exclusion.');
const basketballStart=courtPoint(-2.9,-9);
assert(valid(basketballStart.x,basketballStart.z),'Three-point spawn is walkable');

const {nearBell}=await import('../src/components/bell-proximity.ts');
assert(nearBell(-30,-70),'Bell centre is nearby');
assert(nearBell(-38,-74),'Bell courtyard spawn can interact');
assert(nearBell(-21,-70),'Interaction radius boundary');
assert(!nearBell(-20.9,-70),'Outside range cannot ring with E');
assert(!nearBell(48,-164),'Penalty ball does not trigger the bell');
console.log('PASS: bell interaction proximity.');

for(const [left,right] of [[-52,-14],[28,65]]){
 for(let x=left;x<=right;x+=.25)assert(valid(x,-104.6),'Front ground corridor is open continuously');
}
assert(!valid(7,-105),'Central entrance facade remains solid');
assert(!valid(-33.2,-107),'Corridor columns block the player');
console.log('PASS: both recessed front corridors, central facade and columns.');
