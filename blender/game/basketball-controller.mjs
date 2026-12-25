import {Vector3} from 'three';
import {threePointShot,SHOOT_X,BASKET_X,BASKET_Y,BASKET_Z} from './campus/basketball-rules.mjs';
import {rollBall} from './flick-game.mjs';
const floor=.59,board=BASKET_X-.33;
export function createBasketballController({ball,marker,onChange=()=>{},onNet=()=>{}}){
 const fresh=active=>({active,phase:'ready',shots:0,points:0,results:[],call:'',message:active?'Flick the ball up at the hoop.':''});
 let state=fresh(false),aim=0,power=55,time=0,shot,free=false,rest=0;const velocity=new Vector3();
 const emit=()=>onChange({...state,results:[...state.results]});
 const reset=()=>{free=false;rest=0;ball.position.set(SHOOT_X,state.active?1.3:floor,BASKET_Z);ball.rotation.set(0,0,0);};
 /** From here the ball is loose: through the net, off the rim or board, then onto the court. */
 function release(p,before,dt){
  free=true;velocity.set((p.x-before.x)/dt,(p.y-before.y)/dt,(p.z-before.z)/dt);
 }
 return {
  get state(){return {...state,results:[...state.results]};},
  start(){state=fresh(true);reset();marker.visible=true;emit();},
  stop(){state.active=false;marker.visible=false;reset();emit();},
  aim(x,p){if(state.phase==='flying')return;aim=Math.max(-1.5,Math.min(1.5,x));power=Math.max(30,Math.min(100,p));marker.position.set(BASKET_X,BASKET_Y+.1,BASKET_Z+aim);},
  shoot(){if(!state.active||!['ready','result'].includes(state.phase))return false;reset();shot=threePointShot(aim,power);time=0;state.phase='flying';state.message=state.call='';marker.visible=false;emit();return true;},
  update(dt){
   if(!state.active||state.phase!=='flying'&&rest<=0)return false;
   dt=Math.max(0,dt);ball.rotation.z+=dt*(free?3:7);
   if(state.phase!=='flying'){rest-=dt;rollBall(ball.position,velocity,dt,floor,.68);if(rest<=0&&state.phase==='result')reset();return true;}
   time+=dt;
   if(free)rollBall(ball.position,velocity,dt,floor,.68);
   else{
    const p=shot.position(time),near=Math.hypot(p.x-BASKET_X,p.z-BASKET_Z);
    if(time>=shot.crossing){
     release(p,shot.position(time-.01),.01);
     if(shot.made){p.x=BASKET_X;p.z=BASKET_Z;velocity.set(0,-2.2,0);onNet();}
     // A close miss clips the rim and pops back out.
     else if(near<.42&&p.x>board){const side=(p.x-BASKET_X||.1)/Math.max(.1,near);velocity.set(side*1.7,1.9,(p.z-BASKET_Z)/Math.max(.1,near)*1.7);p.y=Math.max(p.y,BASKET_Y+.1);}
    }
    ball.position.set(p.x,Math.max(floor,p.y),p.z);
   }
   if(!shot.made&&ball.position.x<board&&ball.position.y>2.85&&ball.position.y<4.05&&Math.abs(ball.position.z-BASKET_Z)<.95){
    if(!free)release(ball.position,shot.position(time-.01),.01);
    ball.position.x=board;velocity.x=Math.abs(velocity.x)*.5;
   }
   if(time>=shot.crossing+.55){
    state.shots++;state.results.push(shot.made);if(shot.made)state.points+=3;
    rest=1.3;state.phase=state.shots===5?'finished':'result';state.message=state.call=shot.message;marker.visible=false;emit();
   }
   return true;
  }};
}
