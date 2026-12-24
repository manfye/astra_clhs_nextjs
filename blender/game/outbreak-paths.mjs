/** Walking distances over the same collision data that visitors use, stairs and storeys included. */
const cell=.5,step=.45;
export function createPaths(navigation,boundary,shared){
 const xs=boundary.map(p=>p[0]),zs=boundary.map(p=>p[1]);
 const left=Math.floor(Math.min(...xs)),top=Math.floor(Math.min(...zs));
 const columns=Math.ceil((Math.max(...xs)-left)/cell)+1,rows=Math.ceil((Math.max(...zs)-top)/cell)+1,cells=columns*rows;
 const place=i=>({x:left+(i%columns)*cell,z:top+Math.floor(i/columns)*cell});
 /** Ground cells come first. Each stair or gallery surface then has a node of its own. */
 const open=shared?.open??new Int8Array(cells).fill(-1);
 const upper=shared?.upper??(()=>{
  const at=new Map(),home=[],height=[],b=navigation.storeys?.bounds;
  if(b)for(let r=Math.floor((b.z0-top)/cell);r<=Math.ceil((b.z1-top)/cell);r++)for(let c=Math.floor((b.x0-left)/cell);c<=Math.ceil((b.x1-left)/cell);c++){
   const i=r*columns+c,p=place(i),list=[];
   for(const y of navigation.storeys.floorsAt(p.x,p.z)){
    if(list.some(n=>Math.abs(height[n]-y)<.2))continue;
    list.push(home.length);home.push(i);height.push(y);
   }
   if(list.length)at.set(i,list);
  }
  return {at,home,height};
 })();
 // Partitions can be thinner than a cell, so every step east or south is checked once.
 const links=shared?.links??[new Int8Array(cells).fill(-1),new Int8Array(cells).fill(-1)];
 const nodes=cells+upper.home.length,steps=new Uint16Array(nodes),stamp=new Uint32Array(nodes),queue=new Int32Array(nodes);
 let round=0,count=0;
 /** Nobody walks exactly on a grid line, so a point must hold a little to every side. */
 const roomy=(x,z)=>navigation.valid(x,z)&&navigation.valid(x+.05,z+.05)&&navigation.valid(x-.05,z-.05)&&navigation.valid(x+.05,z-.05)&&navigation.valid(x-.05,z+.05);
 function walkable(i){
  if(open[i]<0){const p=place(i);open[i]=Number(roomy(p.x,p.z));}
  return open[i]===1;
 }
 const between=(x,z,tx,tz)=>{for(const t of [.25,.75])if(!navigation.valid(x+(tx-x)*t,z+(tz-z)*t))return false;return true;};
 /** Neighbouring ground cells with nothing between them. */
 function joined(i,j){
  if(!walkable(i)||!walkable(j))return false;
  const a=Math.min(i,j),list=links[Math.abs(i-j)===1?0:1];
  if(list[a]<0){const p=place(i),q=place(j);list[a]=Number(roomy((p.x+q.x)/2,(p.z+q.z)/2)&&between(p.x,p.z,q.x,q.z));}
  return list[a]===1;
 }
 const home=n=>n<cells?n:upper.home[n-cells];
 const heightOf=n=>{if(n>=cells)return upper.height[n-cells];const p=place(n);return navigation.floorAt(p.x,p.z);};
 const spot=n=>{const p=place(home(n));p.floor=heightOf(n);return p;};
 /** Nodes one straight step away. */
 function neighbours(n,out){
  out.length=0;
  const i=home(n),c=i%columns,ground=n<cells;
  for(const j of [c>0?i-1:-1,c<columns-1?i+1:-1,i-columns,i+columns]){
   if(j<0||j>=cells)continue;
   const above=upper.at.get(j);
   if(ground&&!above){if(joined(i,j))out.push(j);continue;}
   const y=heightOf(n);
   if(ground?joined(i,j):walkable(j)&&Math.abs(heightOf(j)-y)<=step)out.push(j);
   if(above)for(const k of above)if(Math.abs(upper.height[k]-y)<=step)out.push(cells+k);
  }
  return out;
 }
 /** Check the ground around a point again after furniture there breaks or returns. */
 function forget(x,z){
  const c=Math.round((x-left)/cell),r=Math.round((z-top)/cell);
  for(let dr=-4;dr<=4;dr++)for(let dc=-4;dc<=4;dc++){const i=(r+dr)*columns+c+dc;if(c+dc<0||c+dc>=columns||i<0||i>=cells)continue;open[i]=-1;for(const list of links)list[i]=-1;}
 }
 function nearest(x,z,floor){
  const c=Math.round((x-left)/cell),r=Math.round((z-top)/cell);
  let best=-1,distance=Infinity;
  for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){
   const cc=c+dc,rr=r+dr;if(cc<0||rr<0||cc>=columns||rr>=rows)continue;
   const i=rr*columns+cc,p=place(i),d=Math.hypot(p.x-x,p.z-z);
   if((floor===undefined||floor<=1)&&d<distance&&walkable(i)&&(d<.05||between(x,z,p.x,p.z))){best=i;distance=d;}
   if(floor!==undefined)for(const k of upper.at.get(i)??[]){
    const total=d+Math.abs(upper.height[k]-floor)*.5;
    if(Math.abs(upper.height[k]-floor)<.8&&total<distance){best=cells+k;distance=total;}
   }
  }
  return best;
 }
 const around=[];
 /** Recalculate distances out to `reach` metres of walking. */
 function flood(x,z,reach=44,floor,area){
  round++;count=0;
  const start=nearest(x,z,floor);if(start<0)return 0;
  const limit=Math.min(65000,reach/cell);
  steps[start]=0;stamp[start]=round;queue[count++]=start;
  for(let head=0;head<count;head++){
   const n=queue[head],next=steps[n]+1;if(next>limit)break;
   neighbours(n,around);
   for(const j of around){
    if(stamp[j]===round)continue;
    if(area){const p=place(home(j));if(p.x<area.x0||p.x>area.x1||p.z<area.z0||p.z>area.z1)continue;}
    stamp[j]=round;steps[j]=next;queue[count++]=j;}
  }
  return count;
 }
 /** Check an area ahead of time in short slices, so the first long route does not stall the page. */
 async function survey(area,{stopped=()=>false,hurry=()=>false,slice=5,pause=()=>new Promise(next=>setTimeout(next,hurry()?0:8))}={}){
  const c0=Math.max(0,Math.floor((area.x0-left)/cell)),c1=Math.min(columns-2,Math.ceil((area.x1-left)/cell)),r0=Math.max(0,Math.floor((area.z0-top)/cell)),r1=Math.min(rows-2,Math.ceil((area.z1-top)/cell));
  let began=performance.now();
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
   const i=r*columns+c;joined(i,i+1);joined(i,i+columns);
   if(performance.now()-began>(hurry()?28:slice)){await pause();if(stopped())return false;began=performance.now();}
  }
  return true;
 }
 return {forget,survey,flood,shared:{open,upper,links},get reach(){return count?steps[queue[count-1]]*cell:0;},
  distance(x,z,floor){const n=nearest(x,z,floor);return n<0||stamp[n]!==round?Infinity:steps[n]*cell;},
  /** Nearest point on the walking grid. */
  snap(x,z,floor){const n=nearest(x,z,floor);return n<0?null:spot(n);},
  /** Neighbouring point that leads towards the start of the flood. */
  next(x,z,floor){
   const n=nearest(x,z,floor);if(n<0||stamp[n]!==round)return null;
   let best=n,value=steps[n];
   for(const j of neighbours(n,around))if(stamp[j]===round&&steps[j]<value){value=steps[j];best=j;}
   if(n<cells){
    const c=n%columns;
    // Corners stay clear: a diagonal needs both neighbouring cells.
    for(const dr of [-1,1])for(const dc of [-1,1]){
     if(c+dc<0||c+dc>=columns)continue;const j=n+dr*columns+dc;
     if(j<0||j>=cells||stamp[j]!==round||!joined(n,n+dc)||!joined(n+dc,j)||!joined(n,n+dr*columns)||!joined(n+dr*columns,j))continue;
     if(steps[j]+.1<value){value=steps[j]+.1;best=j;}
    }
   }
   return spot(best);
  },
  /** Random reachable point between two walking distances that passes `accept`. */
  pick(min,max,random,accept=()=>true,tries=24){
   const bound=d=>{let a=0,b=count;while(a<b){const m=(a+b)>>1;if(steps[queue[m]]*cell<d)a=m+1;else b=m;}return a;};
   const low=bound(min),high=bound(max);
   for(let n=0;n<tries&&high>low;n++){
    const p=spot(queue[low+Math.min(high-low-1,Math.floor(random()*(high-low)))]);
    if(accept(p.x,p.z,p.floor))return p;
   }
   return null;
  }};
}
