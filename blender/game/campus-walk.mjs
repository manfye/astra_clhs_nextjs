import * as THREE from 'three';
import {moveWithCollision} from './campus-navigation.mjs';
/** Ground-level inspection controller. Upper storeys intentionally stay inaccessible. */
export function installCampusWalk({camera,canvas,orbit,navigation,onState=()=>{}}){
 let active=false,lookPointer=null,last=[0,0],joystickPointer=null,center=[0,0];
 const keys=new Set(),analog={x:0,y:0};const cleanups=[];
 const listen=(target,event,fn,options)=>{target.addEventListener(event,fn,options);cleanups.push(()=>target.removeEventListener(event,fn,options));};
 canvas.tabIndex=0;canvas.style.touchAction='none';
 const zone=document.createElement('div');zone.className='game-joystick-zone';zone.setAttribute('aria-label','Movement joystick');zone.innerHTML='<div class="game-joystick-base"><div class="game-joystick-knob"></div></div>';document.body.append(zone);
 const base=zone.firstElementChild,knob=base.firstElementChild;
 const resetJoystick=()=>{analog.x=analog.y=0;joystickPointer=null;base.style.display='none';};
 const clear=()=>{keys.clear();lookPointer=null;resetJoystick();};
 const stop=()=>{if(!active)return;active=false;clear();zone.classList.remove('active');orbit.enabled=true;const forward=new THREE.Vector3();camera.getWorldDirection(forward);orbit.target.copy(camera.position).addScaledVector(forward,12);orbit.update();onState(false);};
 const start=(x=7,z=-119,targetX=7,targetZ=-100)=>{if(!navigation.valid(x,z))return false;clear();active=true;orbit.enabled=false;camera.position.set(x,navigation.floorAt(x,z)+1.68,z);camera.lookAt(targetX,camera.position.y,targetZ);camera.rotation.order='YXZ';zone.classList.add('active');canvas.focus();onState(true);return true;};
 listen(window,'keydown',event=>{if(!active)return;if(event.code==='Escape'){stop();return;}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)){event.preventDefault();keys.add(event.code);}});
 listen(window,'keyup',event=>keys.delete(event.code));listen(window,'blur',clear);listen(document,'visibilitychange',()=>{if(document.hidden)clear();});
 listen(canvas,'pointerdown',event=>{if(!active||lookPointer!==null)return;lookPointer=event.pointerId;last=[event.clientX,event.clientY];canvas.setPointerCapture(event.pointerId);});
 listen(canvas,'pointermove',event=>{if(!active||event.pointerId!==lookPointer)return;camera.rotation.order='YXZ';camera.rotation.y-=(event.clientX-last[0])*.0035;camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-(event.clientY-last[1])*.0035,-1.35,1.35);camera.rotation.z=0;last=[event.clientX,event.clientY];});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,event,e=>{if(e.pointerId===lookPointer)lookPointer=null;});
 listen(zone,'pointerdown',event=>{if(!active||joystickPointer!==null)return;event.preventDefault();joystickPointer=event.pointerId;center=[event.clientX,event.clientY];const rect=zone.getBoundingClientRect();base.style.left=`${center[0]-rect.left}px`;base.style.top=`${center[1]-rect.top}px`;base.style.display='block';knob.style.transform='translate(-50%,-50%)';zone.setPointerCapture(event.pointerId);});
 listen(zone,'pointermove',event=>{if(event.pointerId!==joystickPointer)return;const dx=event.clientX-center[0],dy=event.clientY-center[1],distance=Math.hypot(dx,dy),scale=Math.min(45,distance)/(distance||1);knob.style.transform=`translate(calc(-50% + ${dx*scale}px),calc(-50% + ${dy*scale}px))`;const strength=Math.max(0,(Math.min(1,distance/45)-.12)/.88);analog.x=dx/(distance||1)*strength;analog.y=-dy/(distance||1)*strength;});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(zone,event,e=>{if(e.pointerId===joystickPointer)resetJoystick();});
 const update=dt=>{if(!active)return;let x=analog.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),y=analog.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?5:3.2;const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));const delta=forward.multiplyScalar(y).addScaledVector(right,x).multiplyScalar(speed*Math.min(dt,.05));const next=moveWithCollision({x:camera.position.x,z:camera.position.z},delta.x,delta.z,navigation.valid);camera.position.x=next.x;camera.position.z=next.z;const height=navigation.floorAt(next.x,next.z)+1.68;camera.position.y=THREE.MathUtils.lerp(camera.position.y,height,Math.min(1,dt*14));};
 return {start,stop,update,get active(){return active;},dispose(){stop();cleanups.forEach(fn=>fn());zone.remove();}};
}
