/** Radial dead zone and capped travel; y is screen-down. */
export function joystickVector(dx:number,dy:number,radius=46){
 const distance=Math.hypot(dx,dy);
 if(!Number.isFinite(distance)||distance<=radius*.12)return {x:0,y:0};
 const strength=Math.min(1,(distance/radius-.12)/.88);
 return {x:dx/distance*strength,y:dy/distance*strength};
}
