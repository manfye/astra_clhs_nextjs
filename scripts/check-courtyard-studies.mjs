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
const branches=fs.readFileSync('blender/web-assets/academic/courtyard-branches.glb');
const gltf=JSON.parse(branches.subarray(20,20+branches.readUInt32LE(12)));
const beds=gltf.nodes.filter(n=>n.extras?.gardenFloor);
assert.equal(beds.length,2,'Both the bell soil and trunk patches travel with the school');
for(const node of beds){
 const [primitive]=gltf.meshes[node.mesh].primitives,material=gltf.materials[primitive.material];
 assert(primitive.attributes.TEXCOORD_0!==undefined&&material.normalTexture&&material.pbrMetallicRoughness.metallicRoughnessTexture);
 if(node.extras.bellSoil){
  const position=gltf.accessors[primitive.attributes.POSITION];
  assert(Math.abs(position.min[1]-.412)<.001&&Math.abs(position.max[1]-.412)<.001,'The real soil and the walking floor must meet');
 }else{
  assert.equal(material.alphaMode,'MASK');
  assert.equal(material.normalTexture.texCoord,1,'Trunk patch relief has its own physical texture scale');
 }
}
const hedgeParts=gltf.nodes.filter(n=>n.extras?.bellHedge);
assert.equal(hedgeParts.length,2,'Pack both shrub materials in the garden kit');
let triangles=0;
for(const node of hedgeParts){
 const [primitive]=gltf.meshes[node.mesh].primitives;
 assert(primitive.attributes.COLOR_0!==undefined&&primitive.extensions.KHR_draco_mesh_compression);
 const bounds=gltf.accessors[primitive.attributes.POSITION];
 assert(bounds.min[0]>=-36&&bounds.max[0]<=-24&&bounds.min[2]>=-76&&bounds.max[2]<=-64);
 triangles+=gltf.accessors[primitive.indices].count/3;
}
assert(triangles>0&&triangles<=32000,'The clipped shrubs exceeded their geometry budget');
const clipped=gltf.nodes.filter(n=>n.extras?.amphitheatreHedge);
assert.equal(clipped.length,1,'Pack the curved hedge as one draw call');
const [foliage]=gltf.meshes[clipped[0].mesh].primitives;
assert(foliage.attributes.COLOR_0!==undefined&&foliage.extensions.KHR_draco_mesh_compression);
assert(gltf.accessors[foliage.indices].count/3<55000,'Amphitheatre hedge exceeds its geometry budget');
console.log('PASS: courtyard entries, planter and hedge collision, removed unsupported bench, matching walking floor.');
