import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installCampusInteractions} from '../blender/game/campus-interactions.mjs';
class Element extends EventTarget{
 constructor(tag){super();this.tagName=tag.toUpperCase();this.style={};this.children=[];this.classList={add(){},remove(){}};}
 setAttribute(){} append(child){this.children.push(child);} remove(){} get offsetWidth(){return 0;}
}
const windowTarget=new EventTarget();globalThis.addEventListener=windowTarget.addEventListener.bind(windowTarget);globalThis.removeEventListener=windowTarget.removeEventListener.bind(windowTarget);
globalThis.document=new EventTarget();document.hidden=false;document.hasFocus=()=>true;document.body=new Element('body');document.createElement=tag=>new Element(tag);globalThis.matchMedia=()=>({matches:false});
const scene=new THREE.Scene(),campus=new THREE.Group(),camera=new THREE.PerspectiveCamera(),walker={active:true};scene.add(campus);
const groups={};for(const [i,label] of ['Bell swing pivot','Student in white uniform and green shorts','Dewan foyer mirror'].entries()){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());mesh.userData.source_object=label;campus.add(mesh);groups[label]={position:i===2?[7,2,-100]:[-30,2,-70],objects:[label]};
}
let wakes=0;const interactions=installCampusInteractions({scene,campus,camera,walker,manifest:{groups},invalidate:()=>wakes++});
camera.position.set(-30,2,-77);interactions.update(.016,0);assert(!interactions.animating,'near an inactive bell can sleep');
const button=document.body.children.find(e=>e.tagName==='BUTTON');assert(!button.hidden);button.dispatchEvent(new Event('click'));assert.equal(wakes,1,'ring wakes a sleeping renderer');assert(interactions.animating);
walker.active=false;for(let i=0;i<40;i++)interactions.update(.05,i*50);assert(interactions.animating,'bell continues after leaving walk');
for(let i=0;i<90;i++)interactions.update(.05,2000+i*50);assert(!interactions.animating,'completed bell lets renderer sleep');
walker.active=true;camera.position.set(7,2,-104);camera.lookAt(7,2,-100);interactions.update(.016,7000);assert(interactions.animating,'visible mirror keeps student and dwell animation alive');
camera.position.set(7,2,-119);interactions.update(.016,7100);assert(!interactions.animating,'leaving mirror removes frame demand');interactions.setQuality('low');assert(wakes>1);interactions.dispose();
console.log('PASS: sleeping bell wakes, animation survives exit, completion sleeps, visible mirror stays active, leaving mirror sleeps, quality change invalidates.');
