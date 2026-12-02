import assert from 'node:assert/strict';
import * as THREE from 'three';
import {subtractGeometryBox} from '../blender/game/geometry-cutout.mjs';
import {addHallExterior,exposeHallExterior} from '../blender/game/campus-hall-exterior.mjs';
import {disposeObject} from '../blender/game/campus-resources.mjs';
// A large triangle crossing the opening must be split, not discarded wholesale.
const source=new THREE.PlaneGeometry(10,10),cut=new THREE.Box3(new THREE.Vector3(-1,-1,-.1),new THREE.Vector3(1,1,.1));
const result=subtractGeometryBox(source,new THREE.Matrix4(),cut),position=result.getAttribute('position'),uv=result.getAttribute('uv');
let area=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
for(let i=0;i<position.count;i+=3){a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2);area+=b.sub(a).cross(c.sub(a)).length()/2;}
assert(Math.abs(area-96)<1e-5,'retain all surrounding wall area');
for(let i=0;i<position.count;i++){assert(Math.abs(uv.getX(i)-(position.getX(i)/10+.5))<1e-6);assert(Math.abs(uv.getY(i)-(position.getY(i)/10+.5))<1e-6);}
const mesh=new THREE.Mesh(result,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();
for(const [x,y,expected] of [[0,0,false],[.9,.9,false],[1.1,0,true],[0,-1.1,true],[-4,4,true]]){ray.set(new THREE.Vector3(x,y,1),new THREE.Vector3(0,0,-1));assert.equal(ray.intersectObject(mesh).length>0,expected);}
const sourceUV=source.getAttribute('uv');
const readUV=sourceUV.getComponent;
let uvReads=0;
sourceUV.getComponent=function(...args){uvReads++;return readUV.apply(this,args);};
assert.equal(subtractGeometryBox(source,new THREE.Matrix4().makeTranslation(20,0,0),cut),null,'disjoint geometry untouched');
assert.equal(uvReads,0,'disjoint triangles never read their texture coordinates');
const root=new THREE.Group(),legacy=new THREE.Mesh(new THREE.BoxGeometry(.1,10,20),new THREE.MeshStandardMaterial());legacy.position.set(-5.83,6,-75);legacy.material.name='Game / Material_458';root.add(legacy);
const hall=new THREE.Mesh(new THREE.BoxGeometry(.1,10,20),new THREE.MeshStandardMaterial());hall.material.name='Game / Hall / warm white painted plaster';hall.position.copy(legacy.position);root.add(hall);const retained=hall.geometry;
let disposed=false;legacy.geometry.addEventListener('dispose',()=>disposed=true);assert(exposeHallExterior(root)>0);assert(disposed);assert.equal(hall.geometry,retained,'detailed hall never cut');
const exterior=addHallExterior(root);assert(exterior.children.length<=12,'bounded instancing');
const resources=new Set();root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});let freed=0;for(const r of resources)r.addEventListener('dispose',()=>freed++);disposeObject(root);assert.equal(freed,resources.size);source.dispose();result.dispose();mesh.material.dispose();
console.log('PASS: precise wall cut area, UV interpolation, ray-tested open windows, adjacent geometry and detailed hall retained, bounded batches, GPU disposal.');
