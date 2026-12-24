/** Staircase beside the clock tower, in the front classroom block.
 * The user identified this location on 3 October 2026 and confirmed the side, right of
 * the tower seen from the field, on 24 December 2026. No photograph or plan shows the
 * stairwell, so its flights, landings, doorways and every dimension are interpretive. See references/online/2026-10-02-stairs-toilets.md.
 */
import {frontageColumns} from './frontage-columns.mjs';

export const frontStair={
 // Clear space inside the stairwell: gallery side, tower side, field side, hall side.
 west:-4.7,east:1.1,field:-106.95,rear:-102.76,
 wall:-5,
 storeys:[.4,4.2,8],ceiling:11.9,
 risers:11,tread:.29,start:-3.05,
 middle:-104.855,well:.14,
 door:{z0:-106.2,z1:-103.5,height:2.7},
};
const s=frontStair;
export const flightEnd=+(s.start+(s.risers-1)*s.tread).toFixed(3);
/** Gallery floors reached from the stairs, as already modelled in the front block. */
export const upperGalleries=[{bay:4.2,wing:4.3},{bay:8,wing:8.1}];
export const galleryEnd={x0:-54,x1:-53.82,height:1.12};

const body=.22,reach=.16;
const area=(x0,x1,z0,z1,y,rise)=>({x0,x1,z0,z1,y,rise});
/** Where a visitor's centre may stand. `rise` ramps the floor along x between flight ends. */
export const stairAreas=[];
const near=[s.middle+s.well+.2,s.rear-body],far=[s.field+body,s.middle-s.well-.2];
for(const [level,y] of s.storeys.entries()){
 stairAreas.push(area(s.west+body,s.start-.2,s.field+body,s.rear-body,y));
 stairAreas.push(area(s.wall-.45,s.west+body+.01,s.door.z0+body,s.door.z1-body,y));
 const top=s.storeys[level+1];
 if(top===undefined)continue;
 const half=(y+top)/2;
 stairAreas.push(area(s.start-.21,flightEnd+reach,...near,y,half-y));
 stairAreas.push(area(flightEnd+reach-.01,s.east-body,s.field+body,s.rear-body,half));
 stairAreas.push(area(s.start-.21,flightEnd+reach,...far,top,half-top));
}
const columns=[...frontageColumns.filter(x=>x<0),-13.2];
for(const {bay,wing} of upperGalleries){
 stairAreas.push(area(-13.1,s.wall-body,-106.9,-103,bay));
 stairAreas.push(area(galleryEnd.x1+body,-12.95,-106.45,-102.82,wing));
 // The parapet is reachable between columns.
 for(let i=0;i<columns.length-1;i++)stairAreas.push(area(columns[i]+.55,columns[i+1]-.55,-106.88,-106.44,wing));
}
/** Upper surfaces under a point, lowest first. Ground outside the stairwell is not included. */
export function stairFloorsAt(x,z){
 const floors=[];
 for(const a of stairAreas){
  if(x<a.x0||x>a.x1||z<a.z0||z>a.z1)continue;
  const t=a.rise?Math.max(0,Math.min(1,(x-s.start)/(flightEnd-s.start))):0;
  floors.push(a.y+(a.rise??0)*t);
 }
 return floors.sort((p,q)=>p-q);
}
