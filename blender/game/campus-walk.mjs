import * as THREE from 'three';
import {moveWithCollision} from './campus-navigation.mjs';
export const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyR','KeyF','ShiftLeft','ShiftRight']);
/** Ground-level controller. Looking never changes the collision plane. */
export function installCampusWalk({camera,canvas,orbit,navigation,requestWalk,onState=()=>{},invalidate=()=>{}}){
 let active=false,settling=false,lookPointer=null,last=[0,0],joystickPointer=null,center=[0,0];
 const keys=new Set(),analog={x:0,y:0},cleanups=[];
 const forward=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 const listen=(target,event,fn,options)=>{target.addEventListener(event,fn,options);cleanups.push(()=>target.removeEventListener(event,fn,options));};
 canvas.tabIndex=0;canvas.style.touchAction='none';canvas.setAttribute('aria-label','Interactive campus. Focus here to use walking and camera controls.');canvas.setAttribute('aria-describedby','full-help');
 const zone=document.createElement('div');zone.className='game-joystick-zone';zone.setAttribute('aria-label','Movement joystick');zone.innerHTML='<div class="game-joystick-base"><div class="game-joystick-knob"></div></div><span class="game-joystick-label">Drag to move</span>';document.body.append(zone);
 const base=zone.firstElementChild,knob=base.firstElementChild;
 const resetJoystick=()=>{analog.x=analog.y=0;joystickPointer=null;base.style.left='50%';base.style.top='50%';knob.style.transform='translate(-50%,-50%)';};
 const clear=()=>{keys.clear();lookPointer=null;resetJoystick();};
 const stop=()=>{if(!active)return;active=false;settling=false;clear();zone.classList.remove('active');orbit.enabled=true;camera.getWorldDirection(forward);orbit.target.copy(camera.position).addScaledVector(forward,12);orbit.update();onState(false);invalidate();};
 const start=(x=7,z=-119,targetX=7,targetZ=-100,lookHeight)=>{if(!navigation.valid(x,z))return false;clear();active=true;settling=false;orbit.enabled=false;camera.position.set(x,navigation.floorAt(x,z)+1.68,z);camera.rotation.reorder('YXZ');camera.lookAt(targetX,lookHeight??camera.position.y,targetZ);zone.classList.add('active');canvas.focus({preventScroll:true});onState(true);invalidate();return true;};
 function keydown(event){
  if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
  if(!active){
   if(!requestWalk||event.repeat||!['KeyW','KeyA','KeyS','KeyD'].includes(event.code))return;
   if(event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),dialog,[popover]'))return;
   requestWalk();
  }
  if(!active)return;
  if(event.code==='Escape'){stop();return;}
  if(document.activeElement!==canvas||!movementKeys.has(event.code))return;
  event.preventDefault();keys.add(event.code);invalidate();
 }
 listen(window,'keydown',keydown);
 // The first key may reach the embedding page before the campus has focus.
 if(requestWalk&&window.parent!==window&&document.referrer&&new URL(document.referrer).origin===location.origin){
  listen(window.parent,'keydown',event=>{
   if(!active&&(event.target===window.parent.document.body||event.target===window.parent.document.documentElement))keydown(event);
  });
  listen(window.parent,'keyup',event=>keys.delete(event.code));
 }
 listen(window,'keyup',event=>keys.delete(event.code));listen(window,'blur',clear);listen(canvas,'blur',clear);listen(document,'visibilitychange',()=>{if(document.hidden)clear();});
 listen(canvas,'pointerdown',event=>{canvas.focus({preventScroll:true});if(!active||document.pointerLockElement===canvas||lookPointer!==null)return;lookPointer=event.pointerId;last=[event.clientX,event.clientY];canvas.setPointerCapture(event.pointerId);});
 function look(dx,dy){
  camera.rotation.order='YXZ';camera.rotation.y-=dx*.0035;
  camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-dy*.0035,-1.35,1.35);
  camera.rotation.z=0;invalidate();
 }
 listen(canvas,'pointermove',event=>{
  if(!active||document.pointerLockElement===canvas||event.pointerId!==lookPointer)return;
  look(event.clientX-last[0],event.clientY-last[1]);last=[event.clientX,event.clientY];
 });
 listen(document,'mousemove',event=>{
  if(active&&document.pointerLockElement===canvas)look(event.movementX,event.movementY);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,event,e=>{if(e.pointerId===lookPointer)lookPointer=null;});
 listen(zone,'pointerdown',event=>{if(!active||joystickPointer!==null)return;event.preventDefault();canvas.focus({preventScroll:true});joystickPointer=event.pointerId;center=[event.clientX,event.clientY];const rect=zone.getBoundingClientRect();base.style.left=`${center[0]-rect.left}px`;base.style.top=`${center[1]-rect.top}px`;zone.setPointerCapture(event.pointerId);invalidate();});
 listen(zone,'pointermove',event=>{if(event.pointerId!==joystickPointer)return;const dx=event.clientX-center[0],dy=event.clientY-center[1],distance=Math.hypot(dx,dy),scale=Math.min(45,distance)/(distance||1);knob.style.transform=`translate(calc(-50% + ${dx*scale}px),calc(-50% + ${dy*scale}px))`;const strength=Math.max(0,(Math.min(1,distance/45)-.12)/.88);analog.x=dx/(distance||1)*strength;analog.y=-dy/(distance||1)*strength;invalidate();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(zone,event,e=>{if(e.pointerId===joystickPointer)resetJoystick();});
 const update=dt=>{if(!active)return;camera.rotation.order='YXZ';camera.rotation.y+=(Number(keys.has('KeyQ'))-Number(keys.has('KeyE')))*dt*1.5;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x+(Number(keys.has('KeyR'))-Number(keys.has('KeyF')))*dt,-1.35,1.35);
  let x=analog.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),y=analog.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?5:3.2;camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,up);const delta=forward.multiplyScalar(y).addScaledVector(right,x).multiplyScalar(speed*Math.min(dt,.05));const next=delta.x===0&&delta.z===0?{x:camera.position.x,z:camera.position.z}:moveWithCollision({x:camera.position.x,z:camera.position.z},delta.x,delta.z,navigation.valid);camera.position.x=next.x;camera.position.z=next.z;const targetHeight=navigation.floorAt(next.x,next.z)+1.68;camera.position.y=THREE.MathUtils.lerp(camera.position.y,targetHeight,Math.min(1,dt*14));settling=Math.abs(camera.position.y-targetHeight)>.0001;if(!settling)camera.position.y=targetHeight;};
 return {start,stop,update,get active(){return active;},get moving(){return active&&(keys.size>0||analog.x!==0||analog.y!==0||settling);},dispose(){stop();cleanups.forEach(fn=>fn());zone.remove();}};
}
