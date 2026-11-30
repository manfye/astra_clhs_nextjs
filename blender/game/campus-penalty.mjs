import * as THREE from 'three';
import {createPenaltyController} from './penalty-controller.mjs';
import {nearPenaltyBall} from './campus/penalty-rules.mjs';

export function installCampusPenalty({audio,scene,campus,camera,controls,walker,manifest,invalidateShadow=()=>{}}){
 const parts=new Map();campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)parts.set(o.userData.source_object,o);});
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 function worldMatrix(name){return basis.clone().multiply(new THREE.Matrix4().set(...manifest.groups[name].blender_matrix)).multiply(inverse);}
 const root=new THREE.Group();worldMatrix('Penalty football and goalkeeper').decompose(root.position,root.quaternion,root.scale);scene.add(root);root.updateMatrixWorld(true);
 function restoreGroup(name){const group=new THREE.Group();worldMatrix(name).decompose(group.position,group.quaternion,group.scale);scene.add(group);group.updateMatrixWorld(true);
  for(const source of manifest.groups[name].objects){const mesh=parts.get(source);if(!mesh)throw new Error('Missing penalty mesh: '+source);group.attach(mesh);}root.attach(group);return group;
 }
 const ball=restoreGroup('Penalty football / animated original'),keeper=restoreGroup('Goalkeeper / animated original');
 const marker=new THREE.Mesh(new THREE.TorusGeometry(.16,.018,8,32),new THREE.MeshBasicMaterial({color:'#e9be52',depthTest:false}));marker.visible=false;marker.renderOrder=3;root.add(marker);
 const prompt=document.createElement('button');prompt.className='campus-interact';prompt.textContent='Enter · Play penalty kicks';prompt.hidden=true;document.body.append(prompt);
 const panel=document.createElement('section');panel.className='penalty-panel';panel.hidden=true;panel.setAttribute('aria-label','Penalty kicks');panel.innerHTML=`<header><strong>Penalty kicks</strong><button class="penalty-exit" type="button">Exit game · Esc</button></header><p class="penalty-score" aria-live="polite"></p><div class="penalty-ranges"><label>Aim <output>Centre</output><input aria-label="Penalty aim" type="range" min="-4.4" max="4.4" step=".1" value="0"></label><label>Height <output>1.0 m</output><input aria-label="Penalty height" type="range" min=".3" max="3.2" step=".1" value="1"></label><label>Power <output>65%</output><input aria-label="Penalty power" type="range" min="20" max="100" step="1" value="65"></label></div><button class="penalty-shoot" type="button">Kick ball · Space</button>`;document.body.append(panel);
 const ranges=[...panel.querySelectorAll('input')],outputs=[...panel.querySelectorAll('output')],shoot=panel.querySelector('.penalty-shoot'),exit=panel.querySelector('.penalty-exit'),score=panel.querySelector('.penalty-score'),aside=document.querySelector('.explore')??document.querySelector('aside');
 let active=false,near=false,snapshot=null;
 let previousScore=0;
 const controller=createPenaltyController({ball,keeper,marker,onChange:state=>{
  if(state.active){
   if(state.phase==='flying')audio?.cue('kick');
   if(state.phase==='result'||state.phase==='finished')audio?.cue(state.goals>previousScore?'score':'miss');
  }
  previousScore=state.goals;
  score.textContent=`${state.goals} ${state.goals===1?'goal':'goals'} · ${state.shots}/5 kicks${state.message?' · '+state.message:''}`;shoot.disabled=state.phase==='flying';shoot.textContent=state.phase==='finished'?'Play again':state.phase==='flying'?'Ball in flight…':'Kick ball · Space';for(const range of ranges)range.disabled=state.phase==='flying';}});
 function aim(){const [x,y,p]=ranges.map(input=>Number(input.value));outputs[0].textContent=x===0?'Centre':`${Math.abs(x).toFixed(1)} m ${x<0?'left':'right'}`;outputs[1].textContent=`${y.toFixed(1)} m`;outputs[2].textContent=`${p}%`;controller.aim(x,y,p);}
 function start(){if(active||!near)return;snapshot={position:camera.position.clone(),quaternion:camera.quaternion.clone()};walker.stop();active=true;near=false;prompt.hidden=true;panel.hidden=false;document.body.classList.add('playing');audio?.game(panel.querySelector('header'));exit.focus();if(aside)aside.hidden=true;controls.enabled=false;
  const mobile=innerWidth<700;camera.position.copy(root.localToWorld(new THREE.Vector3(0,mobile?2.2:1.65,mobile?17:13.8)));const target=root.localToWorld(new THREE.Vector3(0,mobile?.4:.85,mobile?5:0));camera.lookAt(target);controls.target.copy(target);controller.start();aim();invalidateShadow();
 }
 function stop(){if(!active)return;active=false;controller.stop();panel.hidden=true;document.body.classList.remove('playing');audio?.game(null);if(aside)aside.hidden=false;controls.enabled=true;const forward=new THREE.Vector3(0,0,-1).applyQuaternion(snapshot.quaternion);walker.start(snapshot.position.x,snapshot.position.z,snapshot.position.x+forward.x,snapshot.position.z+forward.z);camera.quaternion.copy(snapshot.quaternion);invalidateShadow();}
 function kick(){if(!active)return;if(controller.state.phase==='finished'){controller.start();aim();invalidateShadow();}else controller.shoot();}
 function key(event){if(document.body.classList.contains('outbreak'))return;if(event.ctrlKey||event.metaKey||event.altKey)return;if(event.code!=='Escape'&&event.target?.tagName!=='CANVAS')return;
  if(active&&event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop();}
  else if(active&&event.code==='Space'&&!event.repeat){event.preventDefault();kick();}
  else if(!active&&near&&event.code==='Enter'&&!event.repeat){event.preventDefault();start();}
 }
 prompt.addEventListener('click',start);exit.addEventListener('click',stop);shoot.addEventListener('click',kick);for(const range of ranges)range.addEventListener('input',aim);addEventListener('keydown',key,true);
 function installFinish(asset){
  const player=asset.getObjectByName('Footballer');
  if(!player)throw new Error('Goalkeeper asset is missing its player');
  player.removeFromParent();
  for(const original of keeper.children)original.visible=false;
  player.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  keeper.add(player);
  asset.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;o.material.depthWrite=false;}});
  campus.add(asset);invalidateShadow();
 }
 return {installFinish,get active(){return active;},update(dt){near=!active&&walker.active&&!document.hidden&&document.hasFocus()&&nearPenaltyBall(camera.position.x,camera.position.z);prompt.hidden=!near;if(active&&!document.hidden&&controller.update(dt))invalidateShadow();},dispose(){if(active)stop();removeEventListener('keydown',key,true);prompt.remove();panel.remove();marker.geometry.dispose();marker.material.dispose();root.remove(marker);}};
}
