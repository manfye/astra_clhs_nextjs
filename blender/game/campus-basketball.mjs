import * as THREE from 'three';
import {createBasketballController} from './basketball-controller.mjs';
import {SHOOT_X,BASKET_X,BASKET_Z} from './campus/basketball-rules.mjs';

export function installCampusBasketball({audio,scene,campus,camera,controls,walker,manifest,ballAsset,invalidateShadow=()=>{}}){
 const parts=new Map();campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)parts.set(o.userData.source_object,o);});
 const basis=new THREE.Matrix4().makeRotationX(-Math.PI/2),inverse=basis.clone().invert();
 function worldMatrix(name){return basis.clone().multiply(new THREE.Matrix4().set(...manifest.groups[name].blender_matrix)).multiply(inverse);}
 const root=new THREE.Group();worldMatrix('Basketball activity').decompose(root.position,root.quaternion,root.scale);scene.add(root);root.updateMatrixWorld(true);
 function restoreGroup(name){const group=new THREE.Group();worldMatrix(name).decompose(group.position,group.quaternion,group.scale);scene.add(group);group.updateMatrixWorld(true);
  for(const source of manifest.groups[name].objects){const mesh=parts.get(source);if(!mesh)throw new Error('Missing basketball mesh: '+source);group.attach(mesh);}root.attach(group);return group;
 }
 const ball=restoreGroup('Basketball / animated original');
 const legacyParts=[...ball.children];for(const part of legacyParts)part.visible=false;
 const detailedBall=ballAsset.scene;detailedBall.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});ball.add(detailedBall);
 const marker=new THREE.Mesh(new THREE.TorusGeometry(.16,.018,8,32),new THREE.MeshBasicMaterial({color:'#e9be52',depthTest:false}));marker.rotation.y=Math.PI/2;marker.visible=false;marker.renderOrder=3;root.add(marker);
 const prompt=document.createElement('button');prompt.className='campus-interact';prompt.textContent='Enter · Play three-point shootout';prompt.hidden=true;document.body.append(prompt);
 const panel=document.createElement('section');panel.className='penalty-panel basketball-panel';panel.hidden=true;panel.setAttribute('aria-label','Three-point shootout');panel.innerHTML=`<header><strong>Three-point shootout</strong><button class="penalty-exit" type="button">Exit game · Esc</button></header><p class="penalty-score" aria-live="polite"></p><div class="penalty-ranges"><label>Aim <output>Centre</output><input aria-label="Basketball aim" type="range" min="-1.5" max="1.5" step=".1" value="0"></label><label>Power <output>55%</output><input aria-label="Basketball power" type="range" min="30" max="100" step="1" value="55"></label></div><button class="penalty-shoot" type="button">Shoot ball · Space</button>`;document.body.append(panel);
 const ranges=[...panel.querySelectorAll('input')],outputs=[...panel.querySelectorAll('output')],shoot=panel.querySelector('.penalty-shoot'),exit=panel.querySelector('.penalty-exit'),score=panel.querySelector('.penalty-score'),aside=document.querySelector('.explore')??document.querySelector('aside');
 let active=false,near=false,snapshot=null;
 let previousScore=0;
 const controller=createBasketballController({ball,marker,onChange:state=>{
  if(state.active){
   if(state.phase==='flying')audio?.cue('bounce');
   if(state.phase==='result'||state.phase==='finished')audio?.cue(state.points>previousScore?'score':'miss');
  }
  previousScore=state.points;
  score.textContent=`${state.points} points · ${state.shots}/5 shots${state.message?' · '+state.message:''}`;shoot.disabled=state.phase==='flying';shoot.textContent=state.phase==='finished'?'Play again':state.phase==='flying'?'Ball in flight…':'Shoot ball · Space';for(const range of ranges)range.disabled=state.phase==='flying';}});
 function aim(){const [x,p]=ranges.map(input=>Number(input.value));outputs[0].textContent=x===0?'Centre':`${Math.abs(x).toFixed(1)} m ${x<0?'left':'right'}`;outputs[1].textContent=`${p}%`;controller.aim(x,p);}
 function start(){if(active||!near)return;snapshot={position:camera.position.clone(),quaternion:camera.quaternion.clone()};walker.stop();active=true;near=false;prompt.hidden=true;panel.hidden=false;document.body.classList.add('playing');audio?.game(panel.querySelector('header'));exit.focus();if(aside)aside.hidden=true;controls.enabled=false;
  const mobile=innerWidth<700;camera.position.copy(root.localToWorld(new THREE.Vector3(SHOOT_X+(mobile?4.5:3.4),mobile?2.4:1.7,BASKET_Z)));const target=root.localToWorld(new THREE.Vector3(BASKET_X,mobile?2.2:2.9,BASKET_Z));camera.lookAt(target);controls.target.copy(target);controller.start();aim();invalidateShadow();
 }
 function stop(){if(!active)return;active=false;controller.stop();panel.hidden=true;document.body.classList.remove('playing');audio?.game(null);if(aside)aside.hidden=false;controls.enabled=true;const forward=new THREE.Vector3(0,0,-1).applyQuaternion(snapshot.quaternion);walker.start(snapshot.position.x,snapshot.position.z,snapshot.position.x+forward.x,snapshot.position.z+forward.z);camera.quaternion.copy(snapshot.quaternion);invalidateShadow();}
 function kick(){if(!active)return;if(controller.state.phase==='finished'){controller.start();aim();invalidateShadow();}else controller.shoot();}
 function key(event){if(document.body.classList.contains('outbreak'))return;if(event.ctrlKey||event.metaKey||event.altKey)return;if(event.code!=='Escape'&&event.target?.tagName!=='CANVAS')return;
  if(active&&event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop();}
  else if(active&&event.code==='Space'&&!event.repeat){event.preventDefault();kick();}
  else if(!active&&near&&event.code==='Enter'&&!event.repeat){event.preventDefault();start();}
 }
 prompt.addEventListener('click',start);exit.addEventListener('click',stop);shoot.addEventListener('click',kick);for(const range of ranges)range.addEventListener('input',aim);addEventListener('keydown',key,true);
 return {get active(){return active;},update(dt){near=!active&&walker.active&&!document.hidden&&document.hasFocus()&&root.worldToLocal(camera.position.clone()).distanceTo(new THREE.Vector3(SHOOT_X,camera.position.y,BASKET_Z))<5;prompt.hidden=!near;if(active&&!document.hidden&&controller.update(dt))invalidateShadow();},dispose(){if(active)stop();removeEventListener('keydown',key,true);prompt.remove();panel.remove();for(const part of legacyParts)part.visible=true;ball.remove(detailedBall);detailedBall.traverse(o=>{if(o.isMesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){for(const value of Object.values(mat))if(value?.isTexture)value.dispose();mat.dispose();}}});marker.geometry.dispose();marker.material.dispose();root.remove(marker);}};
}
