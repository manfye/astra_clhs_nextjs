import {inPolygon,edgeDistance,rectBlocks} from './campus/navigation.mjs';
const EMPTY=Object.freeze([]);
/** Edge distance as far as it matters here: edges beyond the clearance are skipped unmeasured. */
const clearance=.25;
function closeEdge(x,z,polygon){
 let least=Infinity;
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length];
  if(x<Math.min(a[0],b[0])-.26||x>Math.max(a[0],b[0])+.26||z<Math.min(a[1],b[1])-.26||z>Math.max(a[1],b[1])+.26)continue;
  least=Math.min(least,edgeDistance(x,z,[a,b]));
 }
 return least;
}
/** Broad phase only: the original exact polygon/rectangle tests still decide collision. */
export function indexedGroundValidator(boundary,solids,obstacles,cellSize=12){
 const cells=new Map();
 function add(item,minX,minZ,maxX,maxZ){
  for(let x=Math.floor(minX/cellSize);x<=Math.floor(maxX/cellSize);x++){
   for(let z=Math.floor(minZ/cellSize);z<=Math.floor(maxZ/cellSize);z++){
    const key=`${x},${z}`;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(item);
   }
  }
 }
 for(const rect of obstacles)add({rect},rect.x-rect.w/2-.22,rect.z-rect.d/2-.22,rect.x+rect.w/2+.22,rect.z+rect.d/2+.22);
 for(const polygon of solids){const xs=polygon.map(p=>p[0]),zs=polygon.map(p=>p[1]);add({polygon},Math.min(...xs)-.25,Math.min(...zs)-.25,Math.max(...xs)+.25,Math.max(...zs)+.25);}
 return (x,z)=>{
  if(!inPolygon(x,z,boundary)||closeEdge(x,z,boundary)<=clearance)return false;
  const nearby=cells.get(`${Math.floor(x/cellSize)},${Math.floor(z/cellSize)}`)??EMPTY;
  for(const item of nearby){if(item.rect?!item.rect.broken&&rectBlocks(x,z,item.rect):inPolygon(x,z,item.polygon)||closeEdge(x,z,item.polygon)<clearance)return false;}
  return true;
 };
}
