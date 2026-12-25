import * as THREE from 'three';
import {createBasketballController} from './basketball-controller.mjs';
import {createFlickGame} from './flick-game.mjs';
import {SHOOT_X,BASKET_X,BASKET_Y,BASKET_Z} from './campus/basketball-rules.mjs';

export function installCampusBasketball({audio,scene,campus,camera,controls,walker,manifest,ballAsset,canvas,net=()=>null,setZoom=()=>{},castFor=()=>{},invalidateShadow=()=>{}}){
 const parts=new Map();campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)parts.set(o.userData.source_object,o);});
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 function worldMatrix(name){return basis.clone().multiply(new THREE.Matrix4().set(...manifest.groups[name].blender_matrix)).multiply(inverse);}
 const root=new THREE.Group();worldMatrix('Basketball activity').decompose(root.position,root.quaternion,root.scale);scene.add(root);root.updateMatrixWorld(true);
 function restoreGroup(name){const group=new THREE.Group();worldMatrix(name).decompose(group.position,group.quaternion,group.scale);scene.add(group);group.updateMatrixWorld(true);
  for(const source of manifest.groups[name].objects){const mesh=parts.get(source);if(!mesh)throw new Error('Missing basketball mesh: '+source);group.attach(mesh);}root.attach(group);return group;
 }
 const ball=restoreGroup('Basketball / animated original');
 const legacyParts=[...ball.children];for(const part of legacyParts)part.visible=false;
 const detailedBall=ballAsset.scene;detailedBall.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;
  // Light bounced off the pale court keeps the ball orange under the roof.
  if(o.material.map){o.material.emissive.set('#ffffff');o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=.42;}
 });ball.add(detailedBall);
 const marker=new THREE.Mesh(new THREE.TorusGeometry(.16,.018,8,32),new THREE.MeshBasicMaterial({color:'#e9be52',depthTest:false}));marker.rotation.y=Math.PI/2;marker.visible=false;marker.renderOrder=3;root.add(marker);
 const prompt=document.createElement('button');prompt.className='campus-interact';prompt.textContent='Enter · Play three-point shootout';prompt.hidden=true;document.body.append(prompt);
 const aside=document.querySelector('.explore')??document.querySelector('aside');
 let active=false,near=false,snapshot=null,previousScore=0;
 const netPoint=root.localToWorld(new THREE.Vector3(BASKET_X,BASKET_Y-.4,BASKET_Z)),down=new THREE.Vector3(0,-1,0);
 const controller=createBasketballController({ball,marker,onNet:()=>net()?.kick(netPoint,down,2.4),onChange:state=>{
  if(state.active){
   if(state.phase==='flying')audio?.cue('bounce');
   if(state.phase==='result'||state.phase==='finished')audio?.cue(state.points>previousScore?'score':'miss');
  }
  previousScore=state.points;
  game.update(state,state.points,`${state.points} points · ${state.shots}/5 shots`);
 }});
 /** The flick speed that reaches the hoop. It drifts towards each player's own, as fingers and mice differ. */
 let pace=2.2,learnt=false;
 try{const saved=Number(localStorage.getItem('clhs-basketball-pace'));if(saved>=.4&&saved<=8){pace=saved;learnt=true;}}catch{/* Storage is optional. */}
 // Aim follows the flick's angle, ignoring the slight lean every thumb has.
 const lean=({dx,dy})=>{const x=dx/dy*1.6;return Math.sign(x)*Math.max(0,Math.min(1.5,Math.abs(x)-.07));};
 const game=createFlickGame({canvas,audio,title:'Three-point shootout',className:'basketball-panel',shootLabel:'Shoot ball',bestKey:'clhs-basketball-best',
  hint:'Flick the ball straight up at the hoop. Your speed sets the distance. Arrow keys and Space work too.',
  touchHint:'Flick the ball straight up at the hoop. Your speed sets the distance.',
  verdict:points=>['No baskets this time','Off the mark','Finding your range','Good shooting','One away from perfect','Nothing but net!'][points/3],
  bestLabel:(points,best,before)=>!points?'Watch whether the ball falls short or long, and adjust your speed.':before&&points>before?`New best. It was ${before} points.`:`Your best is ${best} points.`,
  sliders:[{label:'Aim',name:'Basketball aim',min:-1.5,max:1.5,step:.1,value:0,format:x=>x===0?'Centre':`${Math.abs(x).toFixed(1)} m ${x<0?'left':'right'}`},{label:'Power',name:'Basketball power',min:30,max:100,step:1,value:55,format:p=>`${p}%`}],
  // Seen from the shooting spot, right is towards smaller z.
  onAim:(x,p)=>controller.aim(-x,p),onShoot:kick,onExit:stop,
  onTrace(flick){controller.aim(-lean(flick),55);},
  onFlick(flick){const x=lean(flick),off=18*Math.log(flick.speed/pace),power=64.5+Math.sign(off)*Math.max(0,Math.abs(off)-1.5);pace=Math.max(.4,Math.min(8,pace*(flick.speed/pace)**(learnt?.35:.8)));learnt=true;try{localStorage.setItem('clhs-basketball-pace',pace.toFixed(2));}catch{/* Storage is optional. */}game.set([x,power]);controller.aim(-x,power);controller.shoot();}});
 /** During a game only the ball has a new shadow to draw. */
 function moving(on){ball.traverse(o=>{if(o.isMesh){o.userData.movingShadow=on;o.castShadow=!on;}});castFor(on?root:null);invalidateShadow();}
 function start(){if(active||!near)return;snapshot={position:camera.position.clone(),quaternion:camera.quaternion.clone()};walker.stop();active=true;near=false;prompt.hidden=true;document.body.classList.add('playing');if(aside)aside.hidden=true;controls.enabled=false;
  const tall=innerHeight>innerWidth;camera.position.copy(root.localToWorld(new THREE.Vector3(SHOOT_X+(tall?4.2:4.4),tall?2.1:2,BASKET_Z)));const look=root.localToWorld(new THREE.Vector3(BASKET_X,tall?2.5:2.15,BASKET_Z));camera.lookAt(look);controls.target.copy(look);camera.updateMatrixWorld();setZoom(tall?1.1:1.45);controller.start();game.open();moving(true);
 }
 function stop(){if(!active)return;active=false;setZoom(1);controller.stop();net()?.still();game.close();document.body.classList.remove('playing');if(aside)aside.hidden=false;controls.enabled=true;const forward=new THREE.Vector3(0,0,-1).applyQuaternion(snapshot.quaternion);walker.start(snapshot.position.x,snapshot.position.z,snapshot.position.x+forward.x,snapshot.position.z+forward.z);camera.quaternion.copy(snapshot.quaternion);moving(false);}
 function kick(){if(!active)return;if(controller.state.phase==='finished'){controller.start();game.aim();}else controller.shoot();}
 function key(event){if(document.body.classList.contains('outbreak'))return;if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(active&&event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop();}
  else if(active){if(game.key(event)){event.preventDefault();event.stopImmediatePropagation();}}
  else if(near&&event.code==='Enter'&&event.target?.tagName==='CANVAS'&&!event.repeat){event.preventDefault();start();}
 }
 prompt.addEventListener('click',start);addEventListener('keydown',key,true);
 return {get active(){return active;},update(dt){near=!active&&walker.active&&!document.hidden&&document.hasFocus()&&root.worldToLocal(camera.position.clone()).distanceTo(new THREE.Vector3(SHOOT_X,camera.position.y,BASKET_Z))<5;prompt.hidden=!near;if(active&&!document.hidden)controller.update(dt);},dispose(){if(active)stop();removeEventListener('keydown',key,true);prompt.remove();game.dispose();for(const part of legacyParts)part.visible=true;ball.remove(detailedBall);detailedBall.traverse(o=>{if(o.isMesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){for(const value of Object.values(mat))if(value?.isTexture)value.dispose();mat.dispose();}}});marker.geometry.dispose();marker.material.dispose();root.remove(marker);}};
}
