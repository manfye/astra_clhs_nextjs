import {judgePenalty,shotDuration} from './campus/penalty-rules.mjs';
/** Matches the explorer's five-shot rules, operating on exported scene nodes. */
export function createPenaltyController({ball,keeper,marker,onChange=()=>{},random=Math.random}){
 let state={active:false,phase:'ready',shots:0,goals:0,message:'Aim, choose power, then kick.'};
 let aimX=0,aimY=1,power=65,elapsed=0,duration=1,dive=0,result='Goal!';
 const emit=()=>onChange({...state});
 const reset=()=>{ball.position.set(0,.11,11);ball.rotation.set(0,0,0);keeper.position.set(0,0,.15);keeper.rotation.z=0;};
 return {
  get state(){return {...state};},
  start(){state={active:true,phase:'ready',shots:0,goals:0,message:'Aim, choose power, then kick.'};reset();marker.visible=true;emit();},
  stop(){state.active=false;marker.visible=false;reset();emit();},
  aim(x,y,p){if(state.phase==='flying')return;aimX=Math.max(-4.4,Math.min(4.4,x));aimY=Math.max(.3,Math.min(3.2,y));power=Math.max(20,Math.min(100,p));marker.position.set(aimX,aimY,.1);},
  shoot(){if(!state.active||!['ready','result'].includes(state.phase))return false;reset();elapsed=0;duration=shotDuration(power);dive=[-2.5,0,2.5][Math.min(2,Math.floor(random()*3))];result=judgePenalty(aimX,aimY,dive);state.phase='flying';state.message='';marker.visible=false;emit();return true;},
  update(dt){if(!state.active||state.phase!=='flying')return false;elapsed+=Math.max(0,dt);const u=Math.min(elapsed/duration,1),d=Math.min(Math.max((u-.18)/.65,0),1);
   keeper.position.x=dive*Math.sin(d*Math.PI/2);keeper.position.y=Math.abs(dive)>.5?Math.sin(d*Math.PI)*.35:0;keeper.rotation.z=-Math.sign(dive)*d*.55;
   ball.position.set(aimX*u,.11+(aimY-.11)*u+Math.sin(u*Math.PI)*(.4+power*.007),11*(1-u));ball.rotation.x-=dt*12;
   if(u===1){state.shots++;if(result==='Goal!'){state.goals++;ball.position.z=-.75;}if(result==='Saved!')ball.position.z=.5;state.phase=state.shots===5?'finished':'result';state.message=state.phase==='finished'?`${result} You scored ${state.goals} out of 5.`:result;marker.visible=state.phase==='result';emit();}return true;
  }
 };
}
