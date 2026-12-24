import {disciplineThreshold,officeObstacles,onOfficeEntryFloor} from './campus-discipline-room.mjs';
import {inBellPassage,bellPassage} from './campus-bell-passage-layout.mjs';
import {comprehensiveStudy,inReplacementArea,isReplacedSolid,heritageObstacles,heritageFloorAt} from '../../data/comprehensive-building-study.mjs';
import {moveWithCollision} from './campus/navigation.mjs';
import {indexedGroundValidator} from './navigation-index.mjs';
import {courtyardObstacles,courtyardFloor} from '../../data/courtyard-studies.mjs';
import {frontagePoles} from './campus-photo-layout.mjs';
import {entranceTreeObstacles} from '../../data/entrance-tree-study.mjs';
import {walkwayObstacles,walkwayFloorAt} from '../../data/form6-walkway-study.mjs';
import {centreBlock} from '../../data/centre-block-study.mjs';
import {stairFloorsAt,stairAreas} from '../../data/front-stair-study.mjs';
import {inCampusHall,campusHallPosition} from './campus/dewan-layout.mjs';
export {moveWithCollision};
const bellClearance=.22,stepReach=.45;
export function createCampusNavigation(data,hall){
 const outside=indexedGroundValidator(data.boundary,[...data.solids.filter(p=>!isReplacedSolid(p)),comprehensiveStudy.outline],[...data.obstacles.filter(p=>!inReplacementArea(p.x,p.z)),...officeObstacles,...heritageObstacles,...frontagePoles,...courtyardObstacles,...entranceTreeObstacles,...walkwayObstacles]);
 const hallBoxes=hall.boxes.filter(b=>b.max[1]>.45&&b.min[1]<2.05);
 const valid=(x,z)=>{
  if(disciplineThreshold(x,z,.22)||inBellPassage(x,z,bellClearance))return true;
  if(!inCampusHall(x,z))return outside(x,z);
  // The hall's first plan had a wider porch than the photographed entrance.
  if(z>centreBlock.front-.44&&z<centreBlock.back+.16&&Math.abs(x-centreBlock.x)>centreBlock.portalHalf-.22)return false;
  const p=campusHallPosition(x,z);
  if(p.z>24.7){if(Math.abs(p.x)>=2.35)return false;}
  else if(Math.abs(p.x)>=(p.z>17?5.05:11.65)||p.z<=-26)return false;
  return !hallBoxes.some(b=>x>b.min[0]-.22&&x<b.max[0]+.22&&z>b.min[2]-.22&&z<b.max[2]+.22);
 };
 const floorAt=(x,z)=>{
  const passage=disciplineThreshold(x,z);if(passage)return passage.floor;
  if(onOfficeEntryFloor(x,z))return .50;
  if(inBellPassage(x,z))return bellPassage.floor;
  if(inCampusHall(x,z)){for(const floor of hall.floors)if(x>=floor.min[0]&&x<=floor.max[0]&&z>=floor.min[2]&&z<=floor.max[2])return floor.max[1];return .4;}
  if(x>-49&&x<63&&z>-202&&z<-127)return .48;
  if(((x>-54&&x<-13)||(x>27&&x<66))&&z>-102.2&&z<-92.7)return .5;
  return heritageFloorAt(x,z)??walkwayFloorAt(x,z)??courtyardFloor(x,z)??.4;
 };
 // Highest ground surface, with room for the step onto it. Above this, only the
 // front staircase and its galleries can hold a visitor.
 const groundReach=1;
 /** Floor reachable at a point from the given height, or null when nothing holds the visitor. */
 const support=(x,z,from)=>{
  let best=null;
  for(const floor of stairFloorsAt(x,z)){
   if(Math.abs(floor-from)<=stepReach&&(best===null||Math.abs(floor-from)<Math.abs(best-from)))best=floor;
  }
  return best??(from<=groundReach&&valid(x,z)?floorAt(x,z):null);
 };
 /** Place an existing view on the storey beneath its eye, or on the ground. */
 const standAt=(x,z,feet)=>{
  const floors=stairFloorsAt(x,z).filter(floor=>Math.abs(floor-feet)<=1.2);
  if(floors.length)return floors.reduce((a,b)=>Math.abs(b-feet)<Math.abs(a-feet)?b:a);
  return valid(x,z)?floorAt(x,z):null;
 };
 const move=(position,dx,dz)=>{
  let floor=position.floor??floorAt(position.x,position.z);
  const holds=(x,z)=>{const next=support(x,z,floor);if(next===null)return false;floor=next;return true;};
  const next=walk({x:position.x,z:position.z},dx,dz,holds,floor<=groundReach);
  return {x:next.x,z:next.z,floor};
 };
 const walk=(position,dx,dz,valid,ground)=>{
  const next=moveWithCollision(position,dx,dz,valid);
  if(!ground)return next;
  const targetZ=position.z+dz;
  const remainingZ=targetZ-next.z;
  if(Math.abs(remainingZ)<1e-6||!inBellPassage(next.x,targetZ))return next;
  // A foot position inside the visible opening can catch on the jamb's inset.
  // Use the blocked forward step to slide inward, still testing solid geometry.
  const inset=bellClearance+.01;
  const clearX=Math.max(bellPassage.minX+inset,Math.min(next.x,bellPassage.maxX-inset));
  const correction=clearX-next.x;
  if(!correction)return next;
  const sideways=Math.sign(correction)*Math.min(Math.abs(correction),Math.abs(remainingZ));
  return moveWithCollision(next,sideways,remainingZ,valid);
 };
 const storeys={bounds:{x0:Math.min(...stairAreas.map(a=>a.x0)),x1:Math.max(...stairAreas.map(a=>a.x1)),z0:Math.min(...stairAreas.map(a=>a.z0)),z1:Math.max(...stairAreas.map(a=>a.z1))},floorsAt:stairFloorsAt};
 return {valid,floorAt,move,standAt,support,storeys};
}
