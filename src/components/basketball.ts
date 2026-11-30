import * as THREE from 'three';
import {workshop} from './interiors';
import {court,courtPoint} from './site-layout';
import {threePointShot,SHOOT_X,BASKET_X,BASKET_Y,BASKET_Z} from './basketball-rules';
export type BasketballState={active:boolean;phase:'ready'|'flying'|'result'|'finished';shots:number;points:number;message:string};
export const basketballSpawn=courtPoint(SHOOT_X+3.4,BASKET_Z);
export const basketballTarget=courtPoint(BASKET_X,BASKET_Z);
export function nearBasketball(x:number,z:number){const p=courtPoint(SHOOT_X,BASKET_Z);return Math.hypot(x-p.x,z-p.z)<5;}
export function makeBasketball(onChange:(s:BasketballState)=>void){
 const root=new THREE.Group();root.position.set(court.x,0,court.z);root.rotation.y=court.angle;
 const {mesh,tube}=workshop(root);const ball=new THREE.Group();root.add(ball);const b=workshop(ball);
 b.mesh(new THREE.SphereGeometry(.12,24,20),'#c8752b');
 for(const axis of ['x','y','z'] as const){const seam=b.mesh(new THREE.TorusGeometry(.1205,.004,6,64),'#493125');seam.rotation[axis]=Math.PI/2;}
 const mark=mesh(new THREE.RingGeometry(.3,.34,48),'#e5c478',SHOOT_X,.47,BASKET_Z);mark.rotation.x=-Math.PI/2;
 // Three-point arc around this existing hoop, extending beyond the shooting spot.
 const arc=[];for(let i=0;i<=64;i++){const a=-Math.PI/2+i*Math.PI/64;arc.push(new THREE.Vector3(BASKET_X+6.75*Math.cos(a),.47,BASKET_Z+6.75*Math.sin(a)));}tube(arc,.026,'#e6e3d2');
 const target=mesh(new THREE.TorusGeometry(.12,.012,8,32),'#f0c359',BASKET_X,BASKET_Y+.1,BASKET_Z);target.rotation.y=Math.PI/2;target.visible=false;
 let state:BasketballState={active:false,phase:'ready',shots:0,points:0,message:''};let aim=0,power=55,time=0,shot=threePointShot(0,55);
 const emit=()=>onChange({...state});const reset=()=>{ball.position.set(SHOOT_X,state.active?1.3:.59,BASKET_Z);ball.rotation.set(0,0,0);};reset();
 return {root,get active(){return state.active;},get animating(){return state.active&&state.phase==='flying';},start(){state={active:true,phase:'ready',shots:0,points:0,message:'Centre your aim and find the right power.'};reset();target.visible=true;emit();},stop(){state.active=false;target.visible=false;reset();emit();},aim(x:number,p:number){aim=x;power=p;target.position.z=BASKET_Z+x;},shoot(){if(!state.active||!['ready','result'].includes(state.phase))return;shot=threePointShot(aim,power);time=0;state.phase='flying';state.message='';target.visible=false;emit();},update(dt:number){if(!state.active||state.phase!=='flying')return;time+=dt;const p=shot.position(time);if(shot.made&&time>shot.crossing){p.x=BASKET_X;p.z=BASKET_Z;}ball.position.set(p.x,Math.max(.59,p.y),p.z);ball.rotation.z+=dt*7;if(time>=shot.crossing+.55){state.shots++;if(shot.made)state.points+=3;state.phase=state.shots===5?'finished':'result';state.message=state.phase==='finished'?`${shot.message}. ${state.points} / 15 points.`:shot.message;target.visible=state.phase==='result';emit();}}};
}
