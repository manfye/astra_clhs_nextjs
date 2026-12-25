import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPenaltyController,keeperDive} from '../blender/game/penalty-controller.mjs';
import {readFlick,rollBall} from '../blender/game/flick-game.mjs';
import {nearPenaltyBall} from '../blender/game/campus/penalty-rules.mjs';
const ball=new THREE.Group(),keeper=new THREE.Group(),marker=new THREE.Group(),events=[];let luck=.99;
const game=createPenaltyController({ball,keeper,marker,random:()=>luck,onChange:state=>events.push(state)});
assert.equal(game.shoot(),false);game.start();assert.equal(game.state.shots,0);assert.equal(marker.visible,true);
// High luck is a keeper who guesses wrong, low luck one who reads the kick.
for(const [x,y,outcome] of [[3,1,'Goal!'],[0,1,'Saved!'],[4,1,'Wide!'],[0,3,'Over the bar!'],[-3,1,'Goal!']]){
 luck=outcome==='Saved!'?0:.99;game.aim(x,y,65);assert.equal(game.shoot(),true);assert.equal(game.shoot(),false,'Cannot double-submit during flight');game.aim(0,1,20);game.update(.3);assert.ok(ball.position.z>0&&ball.position.z<11);assert.equal(game.state.shots,events.filter(e=>['result','finished'].includes(e.phase)).length);game.update(2);assert.ok(game.state.message.startsWith(outcome));
}
assert.equal(game.state.phase,'finished');assert.equal(game.state.shots,5);assert.equal(game.state.goals,2);assert.equal(game.shoot(),false);game.update(100);assert.equal(game.state.shots,5);
game.start();assert.equal(game.state.goals,0);game.aim(3,1,65);game.shoot();game.update(.2);game.stop();assert.deepEqual(ball.position.toArray(),[0,.11,11]);assert.deepEqual(keeper.position.toArray(),[0,0,.15]);assert.equal(marker.visible,false);game.update(10);assert.equal(game.state.shots,0,'Exiting during a shot cancels its result');
assert.equal(nearPenaltyBall(44,-164),true);assert.equal(nearPenaltyBall(39,-164),false);
{
 // A good keeper still leaves the corners open to a hard kick, and saves far more slow ones.
 let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647,saves=(x,power,goals)=>{let n=0;for(let i=0;i<4000;i++)n+=Math.abs(x-keeperDive(x,power,goals,random))<.95;return n/4000;};
 const slow=saves(3,20,0),hard=saves(3,95,0),later=saves(3,65,4),middle=saves(0,65,0);
 assert(slow>.55&&slow<.8,'slow kicks are often read, '+slow);assert(hard<slow-.2,'hard kicks are saved less, '+hard);assert(later>saves(3,65,0)+.15,'the keeper learns');assert(saves(3.4,100,4)===0,'a perfect hard corner always scores');assert(middle<.75);
}
{
 const line=(dx,dy,ms,bow=0)=>Array.from({length:21},(_,i)=>({x:200+dx*i/20+bow*Math.sin(i/20*Math.PI),y:600-dy*i/20,t:ms*i/20}));
 assert.equal(readFlick(line(0,10,100),700),null,'a tap is not a flick');assert.equal(readFlick(line(200,-50,100),700),null,'nor is a swipe downwards');
 const quick=readFlick(line(40,300,120),700),gentle=readFlick(line(40,300,600),700),bent=readFlick(line(0,300,200,60),700);
 assert(quick.speed>gentle.speed*3,'speed follows the finger');assert(Math.abs(quick.bend)<.01&&bent.bend>.15,'a curved swipe bends');assert.equal(Math.sign(readFlick(line(0,300,200,-60),700).bend),-1);
 const p=new THREE.Vector3(0,2,0),v=new THREE.Vector3(1,0,0);for(let i=0;i<600;i++)rollBall(p,v,1/60,.11);assert(p.y<.13&&v.length()<.6&&p.x>0,'a loose ball comes to rest on the ground');
}
{
 // A goal is caught by the net, and the keeper lands, gets up and is back in the middle for the next kick.
 const touches=[];luck=.99;const round=createPenaltyController({ball,keeper,marker,random:()=>luck,onNet:(p,deep)=>touches.push(deep)});
 for(const x of [3.4,-3,0]){
  round.start();round.aim(x,1.2,100,x?0:1);round.shoot();touches.length=0;let flat=0,far=0,wide=0;
  while(round.state.phase==='flying')round.update(1/60);
  const dived=Math.abs(keeper.position.x)>1;
  for(let i=0;i<170;i++){round.update(1/60);if(ball.position.z<5){flat=Math.max(flat,Math.abs(keeper.rotation.z));far=Math.min(far,ball.position.z);wide=Math.max(wide,Math.abs(ball.position.x));}}
  assert(touches.length>3&&Math.max(...touches)<.6,'the net gives and holds, '+Math.max(...touches));assert(far>-2.1&&wide<3.6,'the ball stays in the goal');
  assert.equal(flat>1.3,dived,'a full dive ends on the ground');assert(Math.abs(keeper.rotation.z)<.001&&Math.abs(keeper.position.x)<.3,'the keeper is ready again');assert.equal(ball.position.z,11);
 }
}
console.log('PASS: all four outcomes, five-shot limit, score, duplicate input guard, locked aim in flight, replay, exit cancellation and nearby interaction.');
