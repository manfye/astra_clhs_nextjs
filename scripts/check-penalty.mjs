import assert from 'node:assert/strict';
import {judgePenalty,shotDuration,nearPenaltyBall} from '../src/components/penalty-rules.ts';
assert.equal(judgePenalty(0,1,0),'Saved!');
assert.equal(judgePenalty(3,1,-2.5),'Goal!');
assert.equal(judgePenalty(-3,1,2.5),'Goal!');
assert.equal(judgePenalty(4,.5,0),'Wide!');
assert.equal(judgePenalty(-4,.5,0),'Wide!');
assert.equal(judgePenalty(0,2.6,0),'Over the bar!');
assert.equal(judgePenalty(0,2.25,0),'Goal!');
assert(shotDuration(100)<shotDuration(20),'Power changes flight time');
assert.equal(shotDuration(1000),shotDuration(100));
console.log('PASS: saves, goals, wide shots, crossbar and power bounds.');

assert(nearPenaltyBall(48,-164));
assert(nearPenaltyBall(43.5,-164));
assert(nearPenaltyBall(55,-164));
assert(!nearPenaltyBall(55.1,-164));
assert(!nearPenaltyBall(5,-121));
console.log('PASS: penalty interaction proximity includes the spot and excludes distant field positions.');
