import {centreBlock} from '../../data/centre-block-study.mjs';
// Coordinates are in campus metres. Only the writer's floor position must be walkable.
export const wallReach=3.2;
export function withinWallReach(wall,x,floor,z){
 if(!wall||![wall.x,wall.y,wall.z,wall.nx,wall.nz].every(Number.isFinite))return false;
 const dx=x-wall.x,dz=z-wall.z,height=wall.y-floor;
 return height>=.28&&height<=2.6&&Math.abs(Math.hypot(wall.nx,wall.nz)-1)<.002&&
  dx*wall.nx+dz*wall.nz>0&&Math.hypot(dx,height-1.68,dz)<=wallReach+.01;
}

const paperHalf=.17,oldFront=-107.7,pierFront=centreBlock.front-.16;
const piers=centreBlock.groundPiers.flatMap(([a,b])=>[[centreBlock.x+a,centreBlock.x+b],[centreBlock.x-b,centreBlock.x-a]]);
/**
 * Where a saved note is shown. The front wall was rebuilt after some notes were pinned to it,
 * and its new piers stand forward of the old surface. Those notes move onto the pier in front
 * of them. The saved note itself is never changed.
 */
export function shownNote(note){
 if(!note.wall||note.wall.nz>-.9||Math.abs(note.z-oldFront)>.12)return note;
 const pier=piers.find(([a,b])=>note.x+paperHalf>a&&note.x-paperHalf<b);if(!pier)return note;
 const [a,b]=pier,room=Math.max(0,(b-a)/2-paperHalf),middle=(a+b)/2;
 return {...note,x:Math.max(middle-room,Math.min(middle+room,note.x)),z:pierFront};
}
