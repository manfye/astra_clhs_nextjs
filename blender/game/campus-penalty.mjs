import * as THREE from 'three';
import {createPenaltyController} from './penalty-controller.mjs';
import {createFlickGame} from './flick-game.mjs';
import {nearPenaltyBall} from './campus/penalty-rules.mjs';

/** Paint sprayed on grass: solid in the middle, breaking up between the blades towards its edge. */
function paintSpot(){
 const n=64,pixels=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,r=Math.hypot(x-n/2+.5,y-n/2+.5)/(n/2),h=Math.sin((x>>1)*12.9898+(y>>2)*78.233)*43758.5453,blade=h-Math.floor(h);
  pixels[i]=226;pixels[i+1]=229;pixels[i+2]=210;pixels[i+3]=255*Math.max(0,Math.min(1,(1-r)*2.6-.1))*(blade>.26?.95:.35+blade*.8);
 }
 const map=new THREE.DataTexture(pixels,n,n);map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const spot=new THREE.Mesh(new THREE.CircleGeometry(.17,28).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({name:'Worn penalty spot',map,transparent:true,depthWrite:false,roughness:.95}));
 spot.name='Penalty spot';spot.receiveShadow=true;return spot;
}
export function installCampusPenalty({audio,scene,campus,camera,controls,walker,manifest,canvas,setZoom=()=>{},castFor=()=>{},invalidateShadow=()=>{},cutMaterialBatches,net=null}){
 const parts=new Map();campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)parts.set(o.userData.source_object,o);});
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 function worldMatrix(name){return basis.clone().multiply(new THREE.Matrix4().set(...manifest.groups[name].blender_matrix)).multiply(inverse);}
 const root=new THREE.Group();worldMatrix('Penalty football and goalkeeper').decompose(root.position,root.quaternion,root.scale);scene.add(root);root.updateMatrixWorld(true);
 function restoreGroup(name){const group=new THREE.Group();worldMatrix(name).decompose(group.position,group.quaternion,group.scale);scene.add(group);group.updateMatrixWorld(true);
  for(const source of manifest.groups[name].objects){const mesh=parts.get(source);if(!mesh)throw new Error('Missing penalty mesh: '+source);group.attach(mesh);}root.attach(group);return group;
 }
 const ball=restoreGroup('Penalty football / animated original'),keeper=restoreGroup('Goalkeeper / animated original');
 // The model's spot is a hard white disc hovering above the turf.
 const spotAt=ball.getWorldPosition(new THREE.Vector3()),bounds=new THREE.Box3(),extent=new THREE.Vector3();let paint=null;
 for(const mesh of parts.values()){
  if(!bounds.setFromObject(mesh).getSize(extent)||extent.y>.02||extent.x>.4||extent.z>.4||bounds.getCenter(extent).distanceTo(spotAt)>.3)continue;
  mesh.visible=false;paint??=paintSpot();paint.position.set(extent.x,.502,extent.z);
 }
 if(paint){
  scene.add(paint);
  // A sliver of the pitch markings stands upright through the ball.
  cutMaterialBatches?.(campus,new Set(['Game / Pitch / chalk white paint']),[new THREE.Box3(new THREE.Vector3(spotAt.x-.3,.5,spotAt.z-.3),new THREE.Vector3(spotAt.x+.3,.9,spotAt.z+.3))]);
 }
 const marker=new THREE.Mesh(new THREE.TorusGeometry(.16,.018,8,32),new THREE.MeshBasicMaterial({color:'#e9be52',depthTest:false}));marker.visible=false;marker.renderOrder=3;root.add(marker);
 const prompt=document.createElement('button');prompt.className='campus-interact';prompt.textContent='Enter · Play penalty kicks';prompt.hidden=true;document.body.append(prompt);
 const aside=document.querySelector('.explore')??document.querySelector('aside');
 let active=false,near=false,snapshot=null,previousScore=0;
 const netPoint=new THREE.Vector3(),netWay=new THREE.Vector3(0,0,-1).transformDirection(root.matrixWorld);
 const controller=createPenaltyController({ball,keeper,marker,onNet:(p,deep)=>net?.press(root.localToWorld(netPoint.copy(p)),netWay,deep+.11),onChange:state=>{
  if(state.active){
   if(state.phase==='flying')audio?.cue('kick');
   if(state.phase==='result'||state.phase==='finished')audio?.cue(state.goals>previousScore?'score':'miss');
  }
  previousScore=state.goals;
  game.update(state,state.goals,`${state.goals} ${state.goals===1?'goal':'goals'} · ${state.shots}/5 kicks`);
 }});
 const side=x=>x===0?'Centre':`${Math.abs(x).toFixed(1)} m ${x<0?'left':'right'}`;
 const game=createFlickGame({canvas,audio,title:'Penalty kicks',shootLabel:'Kick ball',bestKey:'clhs-penalty-best',
  hint:'Swipe from the ball to the goal. Faster is harder to save, and a curved swipe bends it. Arrow keys and Space work too.',
  touchHint:'Swipe from the ball to the goal. Faster is harder to save, and a curved swipe bends it.',
  verdict:goals=>['The keeper wins this one','Off the mark','Finding your range','Good shooting','One away from perfect','Five out of five!'][goals],
  bestLabel:(goals,best,before)=>!goals?'Hard kicks into the corners are the toughest to save.':before&&goals>before?`New best. It was ${before} out of 5.`:`Your best is ${best} out of 5.`,
  sliders:[{label:'Aim',name:'Penalty aim',min:-4.4,max:4.4,step:.1,value:0,format:side},{label:'Height',name:'Penalty height',min:.3,max:3.2,step:.1,value:1,format:y=>`${y.toFixed(1)} m`},{label:'Power',name:'Penalty power',min:20,max:100,step:1,value:65,format:p=>`${p}%`}],
  onAim:(...values)=>controller.aim(...values),onShoot:kick,onExit:stop,
  onTrace(flick){const [x,y]=target(flick);controller.aim(x,y,65);},
  onFlick(flick){const [x,y]=target(flick),power=Math.round(Math.max(20,Math.min(100,14+flick.speed*24)));game.set([x,y,power]);controller.aim(x,y,power,flick.bend*7);controller.shoot();}});
 const spot=new THREE.Vector3(),ray=new THREE.Raycaster(),plane=new THREE.Plane(),point=new THREE.Vector2(),hit=new THREE.Vector3();
 /** Where a swipe, started at the ball, would end on the goal. A short one still rolls all the way along the ground. */
 function target({dx,dy}){
  const w=canvas.clientWidth,h=canvas.clientHeight,project=(x,y,z)=>{root.localToWorld(spot.set(x,y,z)).project(camera);return [(spot.x+1)*w/2,(1-spot.y)*h/2];};
  const [bx,by]=project(0,.11,11),[,line]=project(0,.3,0),[,bar]=project(0,2.44,0);
  // Thumbs overshoot, so height grows ever more slowly past the goal line.
  const past=Math.max(0,(dy-(by-line))/(line-bar)),height=.3+2.1*past/(1+.35*past),[,py]=project(0,height,0);
  point.set((bx+dx*(by-py)/dy)/w*2-1,1-py/h*2);ray.setFromCamera(point,camera);
  plane.setFromNormalAndCoplanarPoint(spot.set(0,0,1).transformDirection(root.matrixWorld),root.localToWorld(hit.set(0,0,0)));
  if(!ray.ray.intersectPlane(plane,hit))return [0,1];
  root.worldToLocal(hit);return [Math.max(-4.4,Math.min(4.4,hit.x)),Math.max(.3,Math.min(3.2,hit.y))];
 }
 /** During a game only the ball and keeper have new shadows to draw. */
 function moving(on){for(const part of [ball,keeper])part.traverse(o=>{if(o.isMesh){o.userData.movingShadow=on;o.castShadow=!on;}});castFor(on?root:null);invalidateShadow();}
 function start(){if(active||!near)return;snapshot={position:camera.position.clone(),quaternion:camera.quaternion.clone()};walker.stop();active=true;near=false;prompt.hidden=true;document.body.classList.add('playing');if(aside)aside.hidden=true;controls.enabled=false;
  const tall=innerHeight>innerWidth;camera.position.copy(root.localToWorld(new THREE.Vector3(0,tall?2.3:2.5,tall?17:20)));const look=root.localToWorld(new THREE.Vector3(0,tall?.9:1.05,tall?3:0));camera.lookAt(look);controls.target.copy(look);camera.updateMatrixWorld();setZoom(tall?1.12:2);controller.start();game.open();moving(true);
 }
 function stop(){if(!active)return;active=false;setZoom(1);controller.stop();net?.still();game.close();document.body.classList.remove('playing');if(aside)aside.hidden=false;controls.enabled=true;const forward=new THREE.Vector3(0,0,-1).applyQuaternion(snapshot.quaternion);walker.start(snapshot.position.x,snapshot.position.z,snapshot.position.x+forward.x,snapshot.position.z+forward.z);camera.quaternion.copy(snapshot.quaternion);moving(false);}
 function kick(){if(!active)return;if(controller.state.phase==='finished'){controller.start();game.aim();}else controller.shoot();}
 function key(event){if(document.body.classList.contains('outbreak'))return;if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(active&&event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop();}
  else if(active){if(game.key(event)){event.preventDefault();event.stopImmediatePropagation();}}
  else if(near&&event.code==='Enter'&&event.target?.tagName==='CANVAS'&&!event.repeat){event.preventDefault();start();}
 }
 prompt.addEventListener('click',start);addEventListener('keydown',key,true);
 function installFinish(asset){
  const player=asset.getObjectByName('Footballer');
  if(!player)throw new Error('Goalkeeper asset is missing its player');
  player.removeFromParent();
  for(const original of keeper.children)original.visible=false;
  player.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  keeper.add(player);if(active)moving(true);
  asset.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;o.material.depthWrite=false;}});
  campus.add(asset);invalidateShadow();
 }
 return {installFinish,get active(){return active;},update(dt){near=!active&&walker.active&&!document.hidden&&document.hasFocus()&&nearPenaltyBall(camera.position.x,camera.position.z);prompt.hidden=!near;if(active&&!document.hidden){controller.update(dt);net?.update(dt);}},dispose(){if(active)stop();removeEventListener('keydown',key,true);prompt.remove();game.dispose();marker.geometry.dispose();marker.material.dispose();root.remove(marker);if(paint){paint.removeFromParent();paint.geometry.dispose();paint.material.map.dispose();paint.material.dispose();}}};
}
