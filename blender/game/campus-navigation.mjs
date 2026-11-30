import {disciplineThreshold,officeObstacles,onOfficeEntryFloor} from './campus-discipline-room.mjs';
import {inBellPassage,bellPassage} from './campus-bell-passage-layout.mjs';
import {comprehensiveStudy,inReplacementArea,isReplacedSolid,heritageObstacles,heritageFloorAt} from '../../data/comprehensive-building-study.mjs';
import {moveWithCollision} from './campus/navigation.mjs';
import {indexedGroundValidator} from './navigation-index.mjs';
import {courtyardObstacles,courtyardFloor} from '../../data/courtyard-studies.mjs';
import {frontagePoles} from './campus-photo-layout.mjs';
import {entranceTreeObstacles} from '../../data/entrance-tree-study.mjs';
import {walkwayObstacles,walkwayFloorAt} from '../../data/form6-walkway-study.mjs';
import {inCampusHall,campusHallPosition} from './campus/dewan-layout.mjs';
export {moveWithCollision};
export function createCampusNavigation(data,hall){
 const outside=indexedGroundValidator(data.boundary,[...data.solids.filter(p=>!isReplacedSolid(p)),comprehensiveStudy.outline],[...data.obstacles.filter(p=>!inReplacementArea(p.x,p.z)),...officeObstacles,...heritageObstacles,...frontagePoles,...courtyardObstacles,...entranceTreeObstacles,...walkwayObstacles]);
 const hallBoxes=hall.boxes.filter(b=>b.max[1]>.45&&b.min[1]<2.05);
 const valid=(x,z)=>{
  if(disciplineThreshold(x,z,.22)||inBellPassage(x,z,.22))return true;
  if(!inCampusHall(x,z))return outside(x,z);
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
 return {valid,floorAt};
}
