import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createCampusNavigation,moveWithCollision} from '../blender/game/campus-navigation.mjs';
const data=JSON.parse(fs.readFileSync('blender/game/campus/navigation.json')),hall=JSON.parse(fs.readFileSync('blender/game/dewan-collision.json')),p=JSON.parse(fs.readFileSync('blender/game/kancil/placement.json'));
const before=createCampusNavigation(data,hall);assert.equal(before.valid(p.collision.x,p.collision.z),true,'Bay must previously be empty');
data.obstacles.push(p.collision);const after=createCampusNavigation(data,hall);assert.equal(after.valid(p.collision.x,p.collision.z),false,'New car blocks walking');
const aisle={x:p.collision.x-8*Math.cos(p.rotation_y),z:p.collision.z+8*Math.sin(p.rotation_y)};assert.equal(after.valid(aisle.x,aisle.z),true,'Main parking aisle remains walkable');
console.log('PASS: formerly empty parking bay now blocks walking through the Kancil; main parking aisle remains clear.');
