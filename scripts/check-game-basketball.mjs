import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBasketballController} from '../blender/game/basketball-controller.mjs';
import {threePointShot} from '../blender/game/campus/basketball-rules.mjs';
const ball=new THREE.Group(),marker=new THREE.Group(),controller=createBasketballController({ball,marker});
const power=Array.from({length:71},(_,i)=>30+i).find(p=>threePointShot(0,p).made);
assert.ok(power);assert.equal(controller.shoot(),false);controller.start();controller.aim(0,power);
for(let i=0;i<5;i++){
 assert.equal(controller.shoot(),true);assert.equal(controller.shoot(),false);
 controller.aim(1.5,30);controller.update(3);assert.equal(controller.state.points,(i+1)*3);
}
assert.equal(controller.state.phase,'finished');assert.equal(controller.shoot(),false);
controller.start();assert.equal(controller.state.points,0);
controller.aim(1.5,30);controller.shoot();controller.update(3);assert.equal(controller.state.points,0);assert.equal(controller.state.message,'Off target');
controller.start();controller.shoot();controller.stop();controller.update(3);assert.equal(controller.state.shots,0);assert.equal(ball.position.y,.59);assert.equal(marker.visible,false);
assert.equal(threePointShot(0,30).message,'Too short');assert.equal(threePointShot(0,100).message,'Too strong');
{
 let swishes=0;const round=createBasketballController({ball,marker,onNet:()=>swishes++});round.start();
 for(const p of [power,30]){round.aim(0,p);round.shoot();for(let i=0;i<200;i++)round.update(1/60);}
 assert.equal(swishes,1,'only a basket moves the net');
}
console.log('PASS basketball outcomes, five-shot limit, locked aim, duplicate input, replay and exit cancellation.');
