export const FRONT_BUILDING_ID=276946665;
/** Recess only the field-facing edge, retaining the remainder of the mapped complex. */
export function frontageMassing(points:number[][]){return points.map(([x,z])=>[x,Math.max(z,-102.3)]);}
export const frontageColumns=[-53,-46.4,-39.8,-33.2,-26.6,-20,34,40.4,46.8,53.2,59.6,66];
export const frontageObstacles=[{x:7,z:-105.1,w:40,d:5.6},...frontageColumns.map(x=>({x,z:-107,w:.6,d:.6}))];

import type {Rect} from './navigation';
export const COURT_ID=276973515;
export const court={x:-22.91,z:132.31,angle:Math.atan2(16.12,43.12),width:46.05,depth:37.66};
export function courtPoint(x:number,z:number){const c=Math.cos(court.angle),s=Math.sin(court.angle);return {x:court.x+x*c+z*s,z:court.z-x*s+z*c};}
export const landmarkObstacles:Rect[]=[...frontageObstacles];
for(let x=-22;x<=22;x+=8.8)for(const z of [-18,18])landmarkObstacles.push({...courtPoint(x,z),w:.8,d:.8});
for(const x of [-15.6,15.6])for(const z of [-9,9])landmarkObstacles.push({...courtPoint(x,z),w:.9,d:.9});

// User-identified Form 6 area; architectural and parking details are inferred.
export const FORM6_ID=276973517;
export const form6={x:-51.9,z:79.8,angle:court.angle};
export const parking={x:-22,z:76,angle:court.angle,width:25,depth:38};
export function form6Point(x:number,z:number){const c=Math.cos(form6.angle),s=Math.sin(form6.angle);return{x:form6.x+x*c+z*s,z:form6.z-x*s+z*c};}
export function parkingPoint(x:number,z:number){const c=Math.cos(parking.angle),s=Math.sin(parking.angle);return{x:parking.x+x*c+z*s,z:parking.z-x*s+z*c};}
export function inForm6Landscape(x:number,z:number){
 const dx=x-parking.x,dz=z-parking.z,c=Math.cos(parking.angle),s=Math.sin(parking.angle);
 const px=dx*c-dz*s,pz=dx*s+dz*c;
 const bx=x-form6.x,bz=z-form6.z;
 return (Math.abs(px)<parking.width/2+3&&Math.abs(pz)<parking.depth/2+4)||(Math.abs(bx*c-bz*s-8)<4&&Math.abs(bx*s+bz*c)<24);
}
export const parkedCars=[{x:-8,z:-13,color:'#e3dfd4'},{x:-8,z:-5,color:'#485e6a'},{x:-8,z:7,color:'#a34f42'},{x:-8,z:15,color:'#bec4be'},{x:8,z:-9,color:'#dedbd0'},{x:8,z:3,color:'#4d5559'},{x:8,z:11,color:'#697c84'}];
export const form6Obstacles:Rect[]=parkedCars.map(car=>({...parkingPoint(car.x,car.z),w:4.8,d:3.7}));
for(const z of [-18,-12,-6,0,6,12,18])form6Obstacles.push({...form6Point(9,z),w:.55,d:.55});
