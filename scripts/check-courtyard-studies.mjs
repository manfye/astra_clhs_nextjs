import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
const nav=createCampusNavigation(JSON.parse(fs.readFileSync('blender/game/campus/navigation.json')),JSON.parse(fs.readFileSync('blender/game/dewan-collision.json')));
// A visitor can enter the study from the south and leave towards the east wing.
for(const [from,to] of [[[40,-73],[40,-62]],[[40,-62],[47,-62]], [[-30,-80],[-30,-77]], [[-30,-77],[-30,-74]]]){
 assert(nav.valid(...from));const p=moveWithCollision({x:from[0],z:from[1]},to[0]-from[0],to[1]-from[1],nav.valid);
 assert(Math.hypot(p.x-to[0],p.z-to[1])<.02,'courtyard and bell approach remain open');
}
assert(!nav.valid(40,-54.2),'amphitheatre planter must block walking');
assert(nav.valid(-36,-76),'unsupported added bell bench is removed');
assert(!nav.valid(-24.6,-70),'bell hedge must block walking');
assert.equal(nav.floorAt(-30,-77),.43,'curved bell path has matching height');
assert.equal(nav.floorAt(-36,-77),.4,'outside circular garden retains original ground');
assert.equal(nav.floorAt(40,-62),.46,'paved court has matching floor height');
console.log('PASS: courtyard entries, planter and hedge collision, removed unsupported bench, matching walking floor.');
