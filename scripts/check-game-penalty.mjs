import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPenaltyController} from '../blender/game/penalty-controller.mjs';
import {nearPenaltyBall} from '../blender/game/campus/penalty-rules.mjs';
const ball=new THREE.Group(),keeper=new THREE.Group(),marker=new THREE.Group(),events=[];
const game=createPenaltyController({ball,keeper,marker,random:()=>.5,onChange:state=>events.push(state)});
assert.equal(game.shoot(),false);game.start();assert.equal(game.state.shots,0);assert.equal(marker.visible,true);
for(const [x,y,outcome] of [[3,1,'Goal!'],[0,1,'Saved!'],[4,1,'Wide!'],[0,3,'Over the bar!'],[-3,1,'Goal!']]){
 game.aim(x,y,65);assert.equal(game.shoot(),true);assert.equal(game.shoot(),false,'Cannot double-submit during flight');game.aim(0,1,20);game.update(.3);assert.ok(ball.position.z>0&&ball.position.z<11);assert.equal(game.state.shots,events.filter(e=>['result','finished'].includes(e.phase)).length);game.update(2);assert.ok(game.state.message.startsWith(outcome));
}
assert.equal(game.state.phase,'finished');assert.equal(game.state.shots,5);assert.equal(game.state.goals,2);assert.equal(game.shoot(),false);game.update(100);assert.equal(game.state.shots,5);
game.start();assert.equal(game.state.goals,0);game.aim(3,1,65);game.shoot();game.update(.2);game.stop();assert.deepEqual(ball.position.toArray(),[0,.11,11]);assert.deepEqual(keeper.position.toArray(),[0,0,.15]);assert.equal(marker.visible,false);game.update(10);assert.equal(game.state.shots,0,'Exiting during a shot cancels its result');
assert.equal(nearPenaltyBall(44,-164),true);assert.equal(nearPenaltyBall(39,-164),false);
console.log('PASS: all four outcomes, five-shot limit, score, duplicate input guard, locked aim in flight, replay, exit cancellation and nearby interaction.');
