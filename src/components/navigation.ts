/** Ground-plane player collision, shared by desktop and touch movement. Metres. */
export type Rect={x:number;z:number;w:number;d:number};
export type Point={x:number;z:number};
export function inPolygon(x:number,z:number,p:number[][]){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;}
export function edgeDistance(x:number,z:number,p:number[][]){let result=Infinity;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];const dx=b[0]-a[0],dz=b[1]-a[1];const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));result=Math.min(result,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return result;}
export function rectBlocks(x:number,z:number,r:Rect,radius=.22){return Math.abs(x-r.x)<r.w/2+radius&&Math.abs(z-r.z)<r.d/2+radius;}
export function moveWithCollision(position:Point,dx:number,dz:number,valid:(x:number,z:number)=>boolean):Point{
 const next={...position};const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
 for(let i=0;i<count;i++){if(valid(next.x+dx/count,next.z))next.x+=dx/count;if(valid(next.x,next.z+dz/count))next.z+=dz/count;}
 return next;
}
export const wingSpecs=[{id:276946661,name:'West',x:-57,z:-82,rotation:0,corridorX:-50.5},{id:276946663,name:'East',x:68,z:-82,rotation:Math.PI,corridorX:61.5}];
// Five 12 m teaching bays per wing; dimensions and labels are interpretive.
export function roomWalls(x:number,z:number,rotation:number):Rect[]{
 const sign=rotation? -1:1;const rect=(lx:number,lz:number,w:number,d:number)=>({x:x+sign*lx,z:z+sign*lz,w,d});
 return [rect(-5,0,.22,12),rect(0,-6,10,.22),rect(0,6,10,.22),rect(5,-1.2,.22,9.6),rect(5,5.6,.22,.8),rect(4.2,3.6,1.6,.08)];
}

export function groundValidator(boundary:number[][],solids:number[][][],obstacles:Rect[]){return (x:number,z:number)=>inPolygon(x,z,boundary)&&edgeDistance(x,z,boundary)>.25&&!obstacles.some(o=>rectBlocks(x,z,o))&&!solids.some(p=>inPolygon(x,z,p)||edgeDistance(x,z,p)<.25);}
