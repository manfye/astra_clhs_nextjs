// Coordinates are in campus metres. Only the writer's floor position must be walkable.
export const wallReach=3.2;
export function withinWallReach(wall,x,floor,z){
 if(!wall||![wall.x,wall.y,wall.z,wall.nx,wall.nz].every(Number.isFinite))return false;
 const dx=x-wall.x,dz=z-wall.z,height=wall.y-floor;
 return height>=.28&&height<=2.6&&Math.abs(Math.hypot(wall.nx,wall.nz)-1)<.002&&
  dx*wall.nx+dz*wall.nz>0&&Math.hypot(dx,height-1.68,dz)<=wallReach+.01;
}
