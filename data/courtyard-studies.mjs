/** Photo-informed studies, not surveyed locations or current as-built geometry.
 * Source/date/interpretation: data/references/online/2026-10-02-courtyards.md.
 * Coordinates follow the existing Three.js Y-up local campus frame.
 */
export const amphitheatre={x:40,z:-62,radius:7.8,pavingRadius:7.45,floor:.46};
// Revised from the inspected June 2025 bell photograph: soil, curved paths and sparse hedges.
export const bellGarden={x:-30,z:-70,outerRadius:7.8,innerRadius:6.1,hedgeRadius:5.4,floor:.43,soilFloor:.412};
export const bellHedges=Array.from({length:40},(_,i)=>{
 const a=i*Math.PI/20;return {x:bellGarden.x+Math.sin(a)*bellGarden.hedgeRadius,z:bellGarden.z+Math.cos(a)*bellGarden.hedgeRadius,w:.55,d:.55,angle:a};
}).filter(p=>Math.abs(p.x-bellGarden.x)>1.25); // Open crossings to the bell, not a closed barrier.
// Short tangent sections give the curved planter conservative collision bounds.
export const amphitheatrePlanters=Array.from({length:25},(_,i)=>{
 const angle=-1.2+i*.1,r=amphitheatre.radius,length=.82,depth=.62;
 return {x:amphitheatre.x+Math.sin(angle)*r,z:amphitheatre.z+Math.cos(angle)*r,angle,length,depth,
  w:Math.abs(Math.cos(angle))*length+Math.abs(Math.sin(angle))*depth,
  d:Math.abs(Math.sin(angle))*length+Math.abs(Math.cos(angle))*depth};
});
export const courtyardObstacles=[...amphitheatrePlanters,...bellHedges];
export function courtyardFloor(x,z){
 if(Math.hypot(x-amphitheatre.x,z-amphitheatre.z)<amphitheatre.pavingRadius)return amphitheatre.floor;
 const r=Math.hypot(x-bellGarden.x,z-bellGarden.z);
 if(r<bellGarden.outerRadius)return r>bellGarden.innerRadius||Math.abs(x-bellGarden.x)<1.1?bellGarden.floor:bellGarden.soilFloor;
 return null;
}
