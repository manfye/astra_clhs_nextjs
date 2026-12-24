/** Where rounds are played. Room positions follow the approximate campus layout, not a survey. */
import {inCampusHall} from './campus/dewan-layout.mjs';
import {upperGalleries} from '../../data/front-stair-study.mjs';

const wings=[{name:'West wing classroom',x0:-61,x1:-52.8},{name:'East wing classroom',x0:63.8,x1:72}];
const wingRooms=[-82,-70,-58,-46,-34];
const box=(kind,name,x0,x1,z0,z1,floor)=>({kind,name,x0,x1,z0,z1,floor});
export function outbreakPlaces(layout){
 return [
  ...layout.front_classrooms.map(r=>box('front','Front classroom',r.x-2,r.x+2,-101.4,-93.4)),
  ...wings.flatMap(w=>wingRooms.map(z=>box('wing',w.name,w.x0,w.x1,z-4.5,z+4.5))),
  ...upperGalleries.map(({wing},i)=>box('upstairs',['First','Second'][i]+'-floor corridor',-50,-20,-106,-103.3,wing)),
 ];
}
/** Survivors and routes keep to the school buildings and the ground around them. */
export const playArea={x0:-68,x1:80,z0:-132,z1:-24};
export const hallPlace=box('hall','School hall',4,10,-80,-74);
/** Rooms, corridors and galleries on the ground floor. Upper floors are always inside. */
export function indoors(x,z,floor=0){
 if(floor>1||inCampusHall(x,z))return true;
 if(z>-107.2&&z<-92.4&&((x>-54&&x<1.2)||(x>18&&x<66)))return true;
 return z>-88.3&&z<-27.7&&((x>-62.4&&x<-48.4)||(x>59.4&&x<73.4));
}
