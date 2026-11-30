// Keep the original trunk centres. Reshape the five branch-end crowns as one tree
// so the Blender limbs and all three runtime foliage levels share their endpoints.
export function campusCrownShapes(canopies){
 const shaped=[];
 for(let i=0;i<canopies.length;i+=5){
  const lobes=canopies.slice(i,i+5);
  const x=lobes.reduce((sum,p)=>sum+p.matrix[3],0)/lobes.length;
  const north=lobes.reduce((sum,p)=>sum+p.matrix[7],0)/lobes.length;
  const garden=(x>-50&&x<-10&&north>44&&north<92)||(x>26&&x<62&&north>43&&north<88);
  const seed=i*.289+1.74;
  const spread=garden?1.95+.18*Math.sin(seed):1.18+.21*Math.sin(seed);
  for(const [j,p] of lobes.entries()){
   const m=p.matrix,phase=seed+j*2.4;
   let dx=(m[3]-x)*spread,dn=(m[7]-north)*spread;
   if(garden){
    // The bell garden photograph shows boughs reaching towards the open centre.
    const middle=x<0?-30:40,centreNorth=x<0?70:62;
    dx+=(middle-x)*.075;dn+=(centreNorth-north)*.075;
   }
   const reach=garden?1.38:1.07+.16*Math.cos(seed);
   shaped.push({x:x+dx,north:north+dn,height:m[11]+.70*Math.sin(seed)+.52*Math.sin(phase),
    sx:reach*(1+.12*Math.cos(phase)),sn:reach*(1+.12*Math.sin(phase)),
    sh:(garden?.80:.91)+.13*Math.sin(phase),angle:phase});
  }
 }
 return shaped;
}
