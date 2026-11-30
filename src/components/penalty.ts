import * as THREE from 'three';
import {workshop} from './interiors';
import {judgePenalty,shotDuration,type ShotResult} from './penalty-rules';
export type PenaltyState={active:boolean;phase:'ready'|'flying'|'result'|'finished';shots:number;goals:number;message:string};
export function makePenalty(onChange:(state:PenaltyState)=>void){
 const root=new THREE.Group();root.position.set(59,.54,-164);root.rotation.y=-Math.PI/2;
 const {box,mesh,tube}=workshop(root);const white='#eceadd';
 for(const x of [-3.66,3.66]){box(.12,2.44,.12,x,1.22,0,white);tube([new THREE.Vector3(x,2.44,0),new THREE.Vector3(x,2.44,-1.6),new THREE.Vector3(x,0,-1.6)],.035,white);}
 box(7.44,.12,.12,0,2.44,0,white);
 for(let x=-3.6;x<=3.61;x+=.3)tube([new THREE.Vector3(x,0,-1.6),new THREE.Vector3(x,2.44,-1.6),new THREE.Vector3(x,2.44,0)],.008,'#bec9bd');
 for(let y=0;y<=2.45;y+=.3){tube([new THREE.Vector3(-3.66,y,0),new THREE.Vector3(-3.66,y,-1.6),new THREE.Vector3(3.66,y,-1.6),new THREE.Vector3(3.66,y,0)],.008,'#bec9bd');}
 const spot=mesh(new THREE.CircleGeometry(.13,24),white,0,.015,11);spot.rotation.x=-Math.PI/2;
 const ball=new THREE.Group();root.add(ball);const b=workshop(ball);b.mesh(new THREE.SphereGeometry(.11,24,16),white);
 for(let i=0;i<12;i++){const a=i*2.39996,y=1-2*(i+.5)/12,r=Math.sqrt(1-y*y);const p=b.mesh(new THREE.CircleGeometry(.033,5),'#25362e',.111*r*Math.cos(a),.111*y,.111*r*Math.sin(a));p.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),p.position.clone().normalize());}
 const keeper=new THREE.Group();root.add(keeper);const k=workshop(keeper);
 k.mesh(new THREE.SphereGeometry(.15,20,16),'#b6815d',0,1.64,0);k.box(.29,.08,.25,0,1.76,-.01,'#302c25');
 k.box(.48,.56,.26,0,1.18,0,'#d6a13d');k.box(.43,.25,.27,0,.8,0,'#273b3c');
 for(const sign of [-1,1]){k.box(.15,.59,.16,sign*.16,.42,0,'#354a48');k.box(.18,.13,.3,sign*.16,.09,.07,'#202c29');const arm=k.box(.14,.55,.15,sign*.37,1.16,0,'#d6a13d');arm.rotation.z=sign*.45;k.mesh(new THREE.SphereGeometry(.12,12,12),white,sign*.49,.92,.03);}
 const marker=mesh(new THREE.TorusGeometry(.16,.018,8,32),'#e9be52',0,1,0.1);marker.visible=false;
 let state:PenaltyState={active:false,phase:'ready',shots:0,goals:0,message:'Aim, choose power, then kick.'};let aimX=0,aimY=1,power=65,t=0,duration=1,dive=0,result:ShotResult='Goal!';
 const emit=()=>onChange({...state});
 function resetBall(){ball.position.set(0,.11,11);ball.rotation.set(0,0,0);keeper.position.set(0,0,.15);keeper.rotation.z=0;}
 resetBall();
 return {root,get active(){return state.active;},get animating(){return state.active&&state.phase==='flying';},start(){state={active:true,phase:'ready',shots:0,goals:0,message:'Aim, choose power, then kick.'};resetBall();marker.visible=true;emit();},stop(){state.active=false;marker.visible=false;resetBall();emit();},aim(x:number,y:number,p:number){aimX=x;aimY=y;power=p;marker.position.set(x,y,.1);},shoot(){if(!state.active||!['ready','result'].includes(state.phase))return;resetBall();t=0;duration=shotDuration(power);dive=[-2.5,0,2.5][Math.floor(Math.random()*3)];result=judgePenalty(aimX,aimY,dive);state.phase='flying';state.message='';marker.visible=false;emit();},update(dt:number){if(!state.active||state.phase!=='flying')return;t+=dt;const u=Math.min(t/duration,1),d=Math.min(Math.max((u-.18)/.65,0),1);keeper.position.x=dive*Math.sin(d*Math.PI/2);keeper.position.y=Math.abs(dive)>.5?Math.sin(d*Math.PI)*.35:0;keeper.rotation.z=-Math.sign(dive)*d*.55;ball.position.set(aimX*u,.11+(aimY-.11)*u+Math.sin(u*Math.PI)*(.4+power*.007),11*(1-u));ball.rotation.x-=dt*12;
 if(u===1){state.shots++;if(result==='Goal!'){state.goals++;ball.position.z=-.75;}if(result==='Saved!')ball.position.z=.5;state.phase=state.shots===5?'finished':'result';state.message=state.phase==='finished'?`${result} You scored ${state.goals} out of 5.`:result;marker.visible=state.phase==='result';emit();}}
 };
}
