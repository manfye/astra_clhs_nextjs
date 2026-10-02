// Existing user-identified Form 6 block placement, OSM building 276973517.
// Corridor proportions and the photo-informed fit are interpretive.
export const form6Walkway={x:-51.9,z:79.8,angle:Math.atan2(16.12,43.12),floor:.445};
export function walkwayPoint(x,z){const c=Math.cos(form6Walkway.angle),s=Math.sin(form6Walkway.angle);return{x:form6Walkway.x+x*c+z*s,z:form6Walkway.z-x*s+z*c};}
export const walkwayPosts=[...Array.from({length:13},(_,i)=>({x:9,z:-18+i*3})),...Array.from({length:7},(_,i)=>({x:6.3,z:-18+i*6}))];
export const walkwayObstacles=walkwayPosts.map(p=>({...walkwayPoint(p.x,p.z),w:.48,d:.48}));
export function walkwayFloorAt(x,z){
 const dx=x-form6Walkway.x,dz=z-form6Walkway.z,c=Math.cos(form6Walkway.angle),s=Math.sin(form6Walkway.angle);
 const localX=dx*c-dz*s,localZ=dx*s+dz*c;
 return localX>=5.95&&localX<=9.35&&Math.abs(localZ)<=21?form6Walkway.floor:null;
}
