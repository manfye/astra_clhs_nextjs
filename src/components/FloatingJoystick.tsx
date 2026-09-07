'use client';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {joystickVector} from './joystick-input';

type Stick={id:number;x:number;y:number;dx:number;dy:number};
export default function FloatingJoystick({onMove}:{onMove:(x:number,y:number)=>void}){
 const pad=useRef<HTMLDivElement>(null),held=useRef<Stick|null>(null),callback=useRef(onMove);
 callback.current=onMove;
 const [stick,setStick]=useState<Stick|null>(null);
 function stop(){held.current=null;setStick(null);callback.current(0,0);}
 useEffect(()=>{
  const release=(e:PointerEvent)=>{if(e.pointerId===held.current?.id)stop();};
  const query=matchMedia('(max-width: 767px), (pointer: coarse), (max-width: 1024px) and (max-height: 500px)');
  window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  window.addEventListener('blur',stop);window.addEventListener('resize',stop);
  document.addEventListener('visibilitychange',stop);query.addEventListener('change',stop);
  return()=>{window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);window.removeEventListener('blur',stop);window.removeEventListener('resize',stop);document.removeEventListener('visibilitychange',stop);query.removeEventListener('change',stop);callback.current(0,0);};
 },[]);
 function update(e:ReactPointerEvent<HTMLDivElement>){
  const current=held.current;if(!current||e.pointerId!==current.id)return;
  const rect=e.currentTarget.getBoundingClientRect();
  const dx=e.clientX-rect.left-current.x,dy=e.clientY-rect.top-current.y;
  const length=Math.hypot(dx,dy),scale=length>46?46/length:1;
  const next={...current,dx:dx*scale,dy:dy*scale};held.current=next;setStick(next);
  const v=joystickVector(dx,dy);callback.current(v.x,v.y);
 }
 return <div ref={pad} className="joystick-zone" role="group" aria-label="Movement joystick. Drag to walk; release to stop." onContextMenu={e=>e.preventDefault()}
  onPointerDown={e=>{if(held.current||e.button!==0)return;e.preventDefault();const rect=e.currentTarget.getBoundingClientRect();const next={id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top,dx:0,dy:0};held.current=next;setStick(next);e.currentTarget.setPointerCapture(e.pointerId);callback.current(0,0);}}
  onPointerMove={update} onPointerUp={e=>{if(e.pointerId===held.current?.id)stop();}} onPointerCancel={e=>{if(e.pointerId===held.current?.id)stop();}} onLostPointerCapture={e=>{if(e.pointerId===held.current?.id)stop();}}>
  <div className={`joystick-base ${stick?'active':''}`} style={stick?{left:stick.x,top:stick.y}:undefined} aria-hidden="true"><span className="joystick-thumb" style={{transform:`translate(${stick?.dx??0}px, ${stick?.dy??0}px)`}}/></div>
  {!stick&&<span className="joystick-hint">Drag to move</span>}
 </div>;
}
