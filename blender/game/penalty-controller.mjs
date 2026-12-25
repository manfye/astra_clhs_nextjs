import {Vector3} from 'three';
import {judgePenalty,shotDuration} from './campus/penalty-rules.mjs';
import {rollBall} from './flick-game.mjs';
const start='Swipe from the ball to the goal.',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/** Where the ball's centre meets the back and side of the net, and how long a kick takes to play out. */
const netBack=-1.5,netSide=3.45,aftermath=2.4;
/** Five kicks. The keeper reads slow kicks better, stretches less for hard ones, and learns with every goal. */
export function keeperDive(aimX,power,goals,random){
 const hard=(clamp(power,20,100)-20)/80;
 if(random()<.26+.07*goals+(1-hard)*.4)return clamp(aimX,-(2.9-.7*hard),2.9-.7*hard);
 const zone=aimX<-1.2?-2.5:aimX>1.2?2.5:0,others=[-2.5,0,2.5].filter(x=>x!==zone);
 return others[Math.min(1,Math.floor(random()*2))];
}
export function createPenaltyController({ball,keeper,marker,onChange=()=>{},onNet=()=>{},random=Math.random}){
 const fresh=active=>({active,phase:'ready',shots:0,goals:0,results:[],call:'',message:start});
 let state=fresh(false),aimX=0,aimY=1,power=65,curl=0,elapsed=0,duration=1,dive=0,result='Goal!',loose=0,sway=0,caught=false,from=0;const velocity=new Vector3();
 const emit=()=>onChange({...state,results:[...state.results]});
 /** After a dive the keeper lands on his side, gets up and jogs back to the middle. */
 function recover(t){
  const far=Math.abs(dive),side=Math.sign(dive),tilt=Math.min(1,far/1.5)*.55,down=far>1?ease(t/.26):0,up=ease((t-.95)/.5),back=ease((t-1.3)/1.1);
  keeper.rotation.z=-side*(tilt+(1.42-tilt)*down)*(1-up);
  keeper.position.x=dive*(1-back);keeper.position.y=.22*down*(1-up)+(far>.5&&back>0&&back<1?Math.abs(Math.sin(t*11))*.05:0);
 }
 const reset=()=>{loose=0;caught=false;sway=0;ball.position.set(0,.11,11);ball.rotation.set(0,0,0);keeper.position.set(0,0,.15);keeper.rotation.z=0;};
 /** The net takes the pace off a goal, gives with the ball and drops it. */
 function catchBall(dt){
  const p=ball.position;
  if(p.z<0&&Math.abs(p.x)>netSide){p.x=Math.sign(p.x)*netSide;velocity.x*=-.2;}
  let deep=netBack-p.z;
  if(deep<=0){if(caught&&velocity.z>.8)velocity.z=.8;return;}
  if(!caught){caught=true;deep=Math.min(deep,.1);p.z=netBack-deep;velocity.z*=.2;velocity.x*=.35;velocity.y*=.5;}
  velocity.z=(velocity.z+170*deep*dt)*Math.exp(-4*dt);onNet(p,deep);
 }
 return {
  get state(){return {...state,results:[...state.results]};},
  start(){state=fresh(true);reset();marker.visible=true;emit();},
  stop(){state.active=false;marker.visible=false;reset();emit();},
  aim(x,y,p,bend=0){if(state.phase==='flying')return;aimX=clamp(x,-4.4,4.4);aimY=clamp(y,.3,3.2);power=clamp(p,20,100);curl=clamp(bend,-1.8,1.8);marker.position.set(aimX,aimY,.1);},
  shoot(){
   if(!state.active||!['ready','result'].includes(state.phase))return false;
   // Kicking again early catches the keeper wherever he has got to, once he is on his feet.
   const on=Math.abs(keeper.rotation.z)<.05?keeper.position.x:0;reset();from=keeper.position.x=on;elapsed=0;duration=shotDuration(power);dive=keeperDive(aimX,power,state.goals,random);result=judgePenalty(aimX,aimY,dive);
   state.phase='flying';state.message=state.call='';marker.visible=false;emit();return true;
  },
  /** Returns whether anything moved. */
  update(dt){
   if(!state.active)return false;
   dt=Math.max(0,dt);
   if(state.phase!=='flying'){
    if(loose>0){loose-=dt;const before=ball.position.z;rollBall(ball.position,velocity,dt,.11);ball.rotation.x-=(before-ball.position.z)*6;
     if(result==='Goal!')catchBall(Math.min(dt,.05));
     recover(aftermath-loose);
     if(loose<=0){if(state.phase==='result')reset();else{loose=0;sway=0;}}return true;}
    sway+=dt;keeper.position.x=Math.sin(sway*1.9)*.22;keeper.position.y=Math.abs(Math.sin(sway*3.8))*.025;return true;
   }
   elapsed+=dt;const u=Math.min(elapsed/duration,1),d=clamp((u-.18)/.65,0,1),lift=.4+power*.007;
   keeper.position.x=from+(dive-from)*Math.sin(d*Math.PI/2);keeper.position.y=Math.abs(dive)>.5?Math.sin(d*Math.PI)*.35:0;keeper.rotation.z=-Math.sign(dive)*Math.min(1,Math.abs(dive)/1.5)*d*.55;
   ball.position.set(aimX*u+curl*Math.sin(u*Math.PI),.11+(aimY-.11)*u+Math.sin(u*Math.PI)*lift,11*(1-u));ball.rotation.x-=dt*12;ball.rotation.y-=dt*curl*8;
   if(u===1){
    state.shots++;const goal=result==='Goal!';if(goal)state.goals++;state.results.push(goal);
    velocity.set((aimX-curl*Math.PI)/duration,(aimY-.11-Math.PI*lift)/duration,-11/duration);
    if(result==='Saved!'){ball.position.z=.5;velocity.set((aimX-dive)*2.4+Math.sign(dive)*1.1,1.6,4.2);}
    loose=aftermath;state.phase=state.shots===5?'finished':'result';state.call=result;
    state.message=state.phase==='finished'?`${result} You scored ${state.goals} out of 5.`:result;marker.visible=false;emit();
   }
   return true;
  }
 };
}
