/** Things found during a round: loose weapons, gas canisters, and whatever is flying through the air. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createDisplays} from './outbreak-arms.mjs';
import {groundShadow} from './ground-shadow.mjs';

/** One mesh per material, so a loose weapon costs a handful of draws. */
function compact(group){
 group.updateMatrixWorld(true);const sets=new Map(),flat=new THREE.Group();flat.name=group.name;
 group.traverse(o=>{if(!o.isMesh)return;const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);if(!sets.has(o.material))sets.set(o.material,[]);sets.get(o.material).push(g);});
 for(const [material,list] of sets){flat.add(new THREE.Mesh(mergeGeometries(list),material));for(const g of list)g.dispose();}
 return flat;
}
export function createGear(){
 const root=new THREE.Group(),displays=createDisplays(),stand={};root.name='Found gear';
 for(const [id,g] of Object.entries(displays.stand))stand[id]=compact(g);
 // --- loose weapons: a few at the hall to choose from, others dropped around the school
 const ringShape=new THREE.RingGeometry(.5,.58,36).rotateX(-Math.PI/2),shaftShape=new THREE.CylinderGeometry(.16,.3,7,14,1,true).translate(0,3.5,0);
 const paint=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,fog:false});
 const lights={offer:[paint(0x78f8df,.9),paint(0x78f8df,.13)],loot:[paint(0xffb84a,.95),paint(0xffb84a,.2)]};
 const slots=Array.from({length:7},()=>{const g=new THREE.Group(),ring=new THREE.Mesh(ringShape,lights.loot[0]),shaft=new THREE.Mesh(shaftShape,lights.loot[1]);ring.position.y=.04;g.add(ring,shaft);g.visible=false;root.add(g);return {g,ring,shaft,model:null,id:null,kind:null,until:0,live:false};});
 /** Loose weapons change to the sculpted shapes too, including any already lying about. */
 function dress(asset){
  for(const [id,g] of Object.entries(displays.dress(asset))){
   for(const mesh of stand[id].children)mesh.geometry.dispose();stand[id]=g;
   for(const s of slots)if(s.model&&s.id===id){s.model.removeFromParent();s.model=loose(id);s.g.add(s.model);}
  }
 }
 /** Its own copy of a weapon, with a sun shadow that turns along with it. */
 const loose=id=>{const model=stand[id].clone();model.traverse(o=>{if(o.isMesh)o.userData.movingShadow=true;});model.position.y=.95;return model;};
 const live=()=>slots.filter(s=>s.live);
 function put(kind,id,at,until){
  const s=slots.find(s=>!s.live)??slots.reduce((a,b)=>a.until<b.until?a:b);
  s.model?.removeFromParent();s.model=loose(id);s.g.add(s.model);
  Object.assign(s,{kind,id,until,live:true});[s.ring.material,s.shaft.material]=lights[kind];s.g.position.set(at.x,at.floor,at.z);s.g.visible=true;return s;
 }
 const clear=kind=>{for(const s of slots)if(s.live&&(!kind||s.kind===kind)){s.live=false;s.g.visible=false;}};

 // --- gas canisters
 const tint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g;};
 const parts=[tint(new THREE.CapsuleGeometry(.17,.46,5,18).translate(0,.42,0),0xb8432c),tint(new THREE.CylinderGeometry(.174,.174,.09,18).translate(0,.47,0),0xe8dfc4),tint(new THREE.CylinderGeometry(.16,.17,.06,18).translate(0,.04,0),0x33302c),tint(new THREE.CylinderGeometry(.035,.045,.12,10).translate(0,.88,0),0xa99c72),tint(new THREE.TorusGeometry(.09,.014,6,18).rotateX(Math.PI/2).translate(0,.93,0),0x33302c)].map(g=>g.index?g.toNonIndexed():g);
 const total=18,cans=new THREE.InstancedMesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({name:'Gas canister',vertexColors:true,roughness:.45,metalness:.2}),total);for(const g of parts)g.dispose();
 cans.frustumCulled=false;cans.receiveShadow=cans.userData.movingShadow=true;root.add(cans);
 const shade=groundShadow(),shades=new THREE.InstancedMesh(shade.geometry.rotateX(-Math.PI/2).scale(.62,1,.86),shade.material,total);shades.frustumCulled=false;root.add(shades);
 const none=new THREE.Matrix4().makeScale(0,0,0),matrix=new THREE.Matrix4(),canisters=Array.from({length:total},()=>({live:false,x:0,y:0,z:0}));for(let i=0;i<total;i++){cans.setMatrixAt(i,none);shades.setMatrixAt(i,none);}let can=0;
 function addCanister(at){const i=can=(can+1)%total,c=canisters[i];Object.assign(c,{live:true,x:at.x,y:at.floor,z:at.z});cans.setMatrixAt(i,matrix.makeRotationY(i*1.7).setPosition(c.x,c.y,c.z));shades.setMatrixAt(i,matrix.makeTranslation(c.x,c.y+.019,c.z));cans.instanceMatrix.needsUpdate=shades.instanceMatrix.needsUpdate=true;return c;}
 function removeCanister(c){c.live=false;const i=canisters.indexOf(c);cans.setMatrixAt(i,none);shades.setMatrixAt(i,none);cans.instanceMatrix.needsUpdate=shades.instanceMatrix.needsUpdate=true;}

 // --- launcher shells and spat globs
 const flying=Array.from({length:18},()=>({live:false,p:new THREE.Vector3(),v:new THREE.Vector3(),spec:null,mine:false,age:0}));
 const shots=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({toneMapped:false}),flying.length);shots.frustumCulled=false;shots.setColorAt(0,new THREE.Color());root.add(shots);
 for(let i=0;i<flying.length;i++)shots.setMatrixAt(i,none);
 const colour=new THREE.Color(),d=new THREE.Vector3();
 return {root,dress,canisters,get drops(){return live();},offers:()=>live().filter(s=>s.kind==='offer'),put,clear,addCanister,
  drop(s){s.live=false;s.g.visible=false;},removeCanister,
  /** Distance to the first canister along a ray, before `range`. */
  hitCanister(from,dir,range){
   let best=null;
   for(const c of canisters){
    if(!c.live)continue;
    for(const h of [.22,.5,.78]){d.set(c.x-from.x,c.y+h-from.y,c.z-from.z);const b=d.dot(dir),off=.05-(d.lengthSq()-b*b);if(b>0&&off>=0){const t=b-Math.sqrt(off);if(t<range&&(!best||t<best.distance))best={distance:t,can:c};}}
   }
   return best;
  },
  launch(from,velocity,spec,mine){
   const i=flying.findIndex(f=>!f.live);if(i<0)return;const f=flying[i];f.live=true;f.p.copy(from);f.v.copy(velocity);f.spec=spec;f.mine=mine;f.age=0;shots.setColorAt(i,colour.set(mine?0xffb050:0xa6e23a));shots.instanceColor.needsUpdate=true;
  },
  /** `land(shot, length)` returns true when the shot meets something on its next step. */
  update(dt,time,land){
   for(const s of slots){if(!s.live)continue;if(time>s.until){s.live=false;s.g.visible=false;continue;}s.model.rotation.y+=dt*1.3;s.model.position.y=.95+Math.sin(time*2.4)*.06;s.g.visible=s.until-time>5||Math.sin(time*14)>-.3;}
   let moved=false;
   flying.forEach((f,i)=>{
    if(!f.live)return;moved=true;f.age+=dt;f.v.y-=(f.mine?7:9)*dt;
    if(f.age>4||land(f,f.v.length()*dt)){f.live=false;shots.setMatrixAt(i,none);return;}
    f.p.addScaledVector(f.v,dt);const k=f.mine?.06:.1+Math.sin(f.age*20)*.015;shots.setMatrixAt(i,matrix.makeScale(k,k,k).setPosition(f.p));
   });
   if(moved)shots.instanceMatrix.needsUpdate=true;
  },
  reset(){clear();for(const c of canisters)if(c.live)removeCanister(c);flying.forEach((f,i)=>{f.live=false;shots.setMatrixAt(i,none);});shots.instanceMatrix.needsUpdate=true;},
  dispose(){shades.geometry.dispose();shades.material.map.dispose();shades.material.dispose();shades.dispose();for(const g of Object.values(stand))for(const m of g.children)m.geometry.dispose();displays.dispose();ringShape.dispose();shaftShape.dispose();for(const m of Object.values(lights).flat())m.dispose();for(const m of [cans,shots]){m.geometry.dispose();m.material.dispose();m.dispose();}}};
}
