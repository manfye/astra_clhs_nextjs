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
  const spread=garden?3.14+.54*Math.sin(seed):1.46+.36*Math.sin(seed);
  const prevailing=seed*2.61,drift=garden?.85:.43;
  for(const [j,p] of lobes.entries()){
   const m=p.matrix,phase=seed+j*2.4;
   const extension=.86+.26*Math.sin(phase*1.37);
   let dx=(m[3]-x)*spread*extension+Math.cos(prevailing)*drift;
   let dn=(m[7]-north)*spread*extension+Math.sin(prevailing)*drift;
   if(garden){
    // The bell garden photograph shows boughs reaching towards the open centre.
    const middle=x<0?-30:40,centreNorth=x<0?70:62;
    dx+=(middle-x)*.105;dn+=(centreNorth-north)*.105;
   }
   const reach=garden?1.60+.20*Math.cos(phase):1.15+.21*Math.cos(seed);
   shaped.push({x:x+dx,north:north+dn,height:m[11]+.87*Math.sin(seed)+.74*Math.sin(phase),
    sx:reach*(1+.12*Math.cos(phase)),sn:reach*(1+.12*Math.sin(phase)),
    sh:(garden?.66:.83)+.19*Math.sin(phase),angle:phase});
  }
 }
 return shaped;
}
