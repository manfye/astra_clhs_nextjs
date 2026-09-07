import assert from 'node:assert/strict';
import fs from 'node:fs';
import {groundValidator,roomWalls,wingSpecs,moveWithCollision,rectBlocks} from '../src/components/navigation.ts';
import {COURT_ID,courtPoint,landmarkObstacles,FRONT_BUILDING_ID,frontageMassing} from '../src/components/site-layout.ts';
const data=JSON.parse(fs.readFileSync(new URL('../src/components/campus-data.json',import.meta.url),'utf8'));
const walls=wingSpecs.flatMap(w=>Array.from({length:5},(_,i)=>roomWalls(w.x,w.z+i*12,w.rotation)).flat());
const solids=data.features.filter(f=>f.building&&f.id!==COURT_ID&&!wingSpecs.some(w=>w.id===f.id)).map(f=>f.id===FRONT_BUILDING_ID?f.points.map(([x,z])=>[x,Math.max(z,-92.3)]):f.points);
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
assert(valid(7,-105),'Central entrance is open');assert(!valid(0,-105),'Entrance side facade remains solid');
assert(!valid(-33.2,-107),'Corridor columns block the player');
console.log('PASS: both recessed front corridors, central facade and columns.');

const {dewanObstacles,entersDewan,exitsDewan}=await import('../src/components/dewan-layout.ts');
const hallValid=(x,z)=>Math.abs(x)<(z<17?11.65:5.05)&&Math.abs(z)<27.65&&!dewanObstacles.some(o=>rectBlocks(x,z,o,.12));
const foyer={x:0,z:25.5};
const mirrorStop=moveWithCollision(foyer,0,-12,hallValid);
assert(mirrorStop.z>22.2,'Mirror blocks direct entry even across a long frame');
for(const side of [-1,1]){
 const turn=moveWithCollision(foyer,side*3.7,0,hallValid);
 const intoHall=moveWithCollision(turn,0,-14,hallValid);
 assert(Math.abs(intoHall.z-11.5)<.01,'Both side passages enter the hall');
 const back=moveWithCollision(intoHall,0,14,hallValid);
 assert(Math.abs(back.z-25.5)<.01,'Both passages permit return to foyer');
}
assert(entersDewan(7,-109)&&!entersDewan(0,-109),'Only the front doorway triggers entry');
assert(exitsDewan(0,26)&&!exitsDewan(3.7,26),'Exit is centred on the foyer entrance');
assert(!hallValid(0,-23),'Raised stage blocks walking');
console.log('PASS: dewan mirror collision, both side passages, return paths and doorway triggers.');

const gateCross=moveWithCollision({x:-48,z:-218},0,10,valid);assert(Math.abs(gateCross.z+208)<.01,'Front gate central opening is walkable');assert(!valid(-53.5,-215),'Front gate pillar blocks movement');console.log('PASS: front gate passage and pillar collision.');

// Follow the entry apron, then turn onto the road running beside the field.
let road=moveWithCollision({x:-48,z:-218},0,8.5,valid);
road=moveWithCollision(road,-14,0,valid);
road=moveWithCollision(road,0,81.5,valid);
road=moveWithCollision(road,12,0,valid);
road=moveWithCollision(road,0,13,valid);
assert(Math.abs(road.x+50)<.01&&Math.abs(road.z+115)<.01,'Gate connects to west drive and frontage');
for(const [x,z] of [[0,-215],[-67,-170],[80,-170]])assert(!valid(x,z),'Front perimeter barrier blocks walking');
console.log('PASS: gate-to-road route and front perimeter barriers.');

const secondary=moveWithCollision({x:66,z:-219},0,7,valid);assert(Math.abs(secondary.z+212)<.01,'Secondary gate opens onto driveway');assert(!valid(61.5,-215)&&!valid(70.5,-215),'Secondary gate piers block walking');assert(!valid(57,-215)&&!valid(75,-215),'Barrier stays closed beside secondary gate');console.log('PASS: secondary gate opening, piers and adjacent barriers.');

const {frontClassrooms}=await import('../src/components/site-layout.ts');
for(const {doorX,x} of frontClassrooms){
 const entry=moveWithCollision({x:doorX,z:-104.6},0,3,valid);
 assert(entry.z>-102,'Each front classroom doorway is open '+doorX+' '+entry.z);
 const back=moveWithCollision(entry,0,-3,valid);
 assert(Math.abs(back.z+104.6)<.01,'Each front classroom permits exit');
 assert(!valid(x,-102.3),'Classroom wall beside doorway stays solid');
}
console.log('PASS: all front classroom entries, exits and dividing walls.');

const {inCampusHall,validCampusHall,subtractRect}=await import('../src/components/dewan-layout.ts');
const fullCampus=(x,z)=>inCampusHall(x,z)?validCampusHall(x,z):valid(x,z);
let approach=moveWithCollision({x:7,z:-111.5},0,9.5,fullCampus);
assert(Math.abs(approach.z+102)<.01,'Front entrance reaches physical foyer');
const straight=moveWithCollision(approach,0,10,fullCampus);
assert(straight.z<-100,'Mirror blocks walking straight through');
for(const side of [-1,1]){
 let p=moveWithCollision(approach,side*3.7,0,fullCampus);
 p=moveWithCollision(p,0,16,fullCampus);
 assert(Math.abs(p.z+86)<.01,'Both mirror routes reach connected hall');
 p=moveWithCollision(p,0,-16,fullCampus);
 p=moveWithCollision(p,-side*3.7,0,fullCampus);
 p=moveWithCollision(p,0,-9.5,fullCampus);
 assert(Math.abs(p.z+111.5)<.01&&Math.abs(p.x-7)<.01,'Return to front field without a scene transition');
}
assert(!validCampusHall(7,-55),'Stage remains a collision boundary');
const fragments=subtractRect([[-2,-2],[2,-2],[2,2],[-2,2]],{minX:-1,maxX:1,minZ:-1,maxZ:1});
const area=p=>Math.abs(p.reduce((a,v,i)=>a+v[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*v[1],0))/2;
assert(Math.abs(fragments.reduce((a,p)=>a+area(p),0)-12)<.001,'Carving removes only hall void');
console.log('PASS: connected dewan entry, both mirror routes, return, stage and architectural carving.');

const {joystickVector}=await import('../src/components/joystick-input.ts');
const {MovementInput:JoystickMovement}=await import('../src/components/movement-input.ts');
assert.deepEqual(joystickVector(2,2),{x:0,y:0},'thumb jitter stays in dead zone');
assert.deepEqual(joystickVector(0,-100),{x:0,y:-1},'travel is capped');
assert(joystickVector(0,-23).y>-.5,'partial travel provides slower movement');
const diagonal=joystickVector(100,-100);assert(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-8);
const joystickInput=new JoystickMovement();joystickInput.setAnalog(diagonal.x,diagonal.y);
assert(Math.abs(Math.hypot(joystickInput.vector.x,joystickInput.vector.y)-1)<1e-8,'diagonals cannot run faster');
joystickInput.keyDown({code:'KeyW',key:'w'});assert(Math.hypot(joystickInput.vector.x,joystickInput.vector.y)<=1.000001,'mixed inputs capped');
joystickInput.clear();assert.deepEqual(joystickInput.vector,{x:0,y:0},'blur/mode reset stops joystick and keys');
joystickInput.setAnalog(.5,0);joystickInput.setAnalog(0,0);assert.deepEqual(joystickInput.vector,{x:0,y:0},'touch release stops movement');
console.log('PASS: joystick dead zone, proportional speed, diagonal cap and input resets.');

const {MirrorDwell}=await import('../src/components/mirror-dwell.ts');
const gaze=new MirrorDwell();
assert.equal(gaze.update(true,0),false);assert.equal(gaze.update(true,2999),false);
assert.equal(gaze.update(true,3000),true,'mirror message appears after 3 seconds');
assert.equal(gaze.update(false,3100),false,'looking away hides the message');
assert.equal(gaze.update(true,3200),false);assert.equal(gaze.update(true,6199),false,'separate glances never accumulate');
gaze.reset();assert.equal(gaze.update(true,10000),false,'blur or teleport resets the gaze');
console.log('PASS: mirror dwell timing, look-away and reset.');
