/** Build the streets around the school without Blender.
 *
 * Mapped outlines (© OpenStreetMap contributors, ODbL) decide where roads, rivers
 * and existing buildings are. The infill houses, trees, windows, colours and all
 * heights are illustrative; none of them is a surveyed neighbour.
 */
import * as THREE from 'three';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Batches,saveGlb} from './node-glb.mjs';
import {frontStreetStudy as street} from '../data/front-street-study.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=async file=>JSON.parse(await readFile(root+file));
const setting=await read('data/air-itam-setting.json'),campus=await read('src/components/campus-data.json');

let state=276946;
const random=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const between=(a,b)=>a+(b-a)*random();

// ---- Occupied land, on a 2 m grid ----
const RADIUS=1100,CELL=2,SIZE=RADIUS*2/CELL,taken=new Uint8Array(SIZE*SIZE);
const col=v=>Math.floor((v+RADIUS)/CELL),centre=i=>(i+.5)*CELL-RADIUS;
function mark(minX,maxX,minZ,maxZ,hit,value=1){
 for(let j=Math.max(0,col(minZ));j<=Math.min(SIZE-1,col(maxZ));j++)for(let i=Math.max(0,col(minX));i<=Math.min(SIZE-1,col(maxX));i++)if(hit(centre(i),centre(j)))taken[j*SIZE+i]=value;
}
const segmentDistance=(x,z,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*t,z-az-dz*t);};
function inside(x,z,points){let r=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;}
const edges=points=>points.map((p,i)=>[p,points[(i+1)%points.length]]);
function area(points,margin){
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),list=edges(points);
 mark(Math.min(...xs)-margin,Math.max(...xs)+margin,Math.min(...zs)-margin,Math.max(...zs)+margin,(x,z)=>inside(x,z,points)||list.some(([a,b])=>segmentDistance(x,z,a,b)<margin));
}
function line(path,half){
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];mark(Math.min(a[0],b[0])-half,Math.max(a[0],b[0])+half,Math.min(a[1],b[1])-half,Math.max(a[1],b[1])+half,(x,z)=>segmentDistance(x,z,a,b)<half);}
}
const roadHalf={primary:4.3,primary_link:2.6,tertiary:3.5,residential:2.9,unclassified:2.5,service:1.8};
area(campus.boundary,9);
for(const f of campus.features)if(!f.campus)area(f.points,3);
for(const b of setting.buildings)if(b.points.length>2)area(b.points,3);
for(const l of setting.land)if(l.cover!=='residential')area(l.points,2);
for(const r of setting.rivers)for(const p of r.paths)line(p,8);
for(const r of setting.roads)for(const p of r.paths)line(p,(roadHalf[r.highway]??1)+1);
mark(street.minX,street.maxX,street.farZ-7,street.nearZ+8,()=>true);
// Keep the photographed view from the field to the two white towers open.
const towers=[[-46,428,24,17,33],[-14,452,22,17,31]];
for(const [x,z,w,d] of towers)mark(x-w/2-4,x+w/2+4,z-d/2-4,z+d/2+4,()=>true);

function claim(x,z,width,depth,angle,gap=.6){
 const c=Math.cos(angle),s=Math.sin(angle),cells=[];
 for(let u=-width/2+.4;u<=width/2;u+=1.4)for(let v=-depth/2-gap;v<=depth/2+gap;v+=1.4){
  const i=col(x+u*c+v*s),j=col(z-u*s+v*c);
  if(i<0||j<0||i>=SIZE||j>=SIZE||taken[j*SIZE+i]===1)return false;
  cells.push(j*SIZE+i);
 }
 for(const cell of cells)if(taken[cell]!==1)taken[cell]=2;
 return true;
}
// Houses occupy value 2 until the row is finished, so party walls may touch.
const settle=()=>{for(let i=0;i<taken.length;i++)if(taken[i]===2)taken[i]=1;};

// ---- Homes: [type, x, z, angle, width, height, depth, wall tone, roof tone] ----
const homes=[],trees=[];
const round=(n,d=100)=>Math.round(n*d)/d;
function row(origin,direction,length,normal,depth){
 const width=between(5.6,7.2),count=Math.floor(length/width),angle=-Math.atan2(direction[1],direction[0]);
 const height=random()<.68?6.4:3.5,wall=random(),roof=random();
 const run=3+Math.floor(random()*8);
 for(let i=0;i<count;i++){
  if(i%(run+1)===run)continue;
  const t=(i+.5)*width,x=origin[0]+direction[0]*t+normal[0]*depth/2,z=origin[1]+direction[1]*t+normal[1]*depth/2;
  // The front faces back towards the street.
  const facing=direction[0]*normal[1]-direction[1]*normal[0]>0?angle:angle+Math.PI;
  if(!claim(x,z,width,depth,facing))continue;
  homes.push([0,round(x),round(z),round(facing,1000),round(width),height,round(depth),round((wall+random()*.35)%1),round((roof+random()*.18)%1)]);
 }
 settle();
}
for(const r of setting.roads){
 if(!['residential','unclassified','service','tertiary','primary'].includes(r.highway))continue;
 for(const path of r.paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(length<13)continue;
  const d=[(b[0]-a[0])/length,(b[1]-a[1])/length];
  for(const side of [-1,1]){
   const n=[-d[1]*side,d[0]*side],offset=(roadHalf[r.highway]??2)+between(3.4,5);
   row([a[0]+n[0]*offset,a[1]+n[1]*offset],d,length,n,between(10.5,13.5));
  }
 }
}
// Beyond the mapped extract, streets follow invented quarters separated by planting.
const quarter=128;
for(let gx=-8;gx<=8;gx++)for(let gz=-8;gz<=8;gz++){
 const cx=gx*quarter+between(-14,14),cz=gz*quarter+between(-14,14),reach=Math.hypot(cx,cz);
 if(reach>RADIUS-90||random()<.13)continue;
 const mapped=cx>-390&&cx<450&&cz>-395&&cz<395;
 const angle=(Math.floor(random()*3)*.31+(gx+gz)%2*Math.PI/2),d=[Math.cos(angle),Math.sin(angle)],n=[-d[1],d[0]];
 if(!mapped&&random()<.16){
  for(let k=-1;k<=1;k++){
   const x=cx+n[0]*k*34,z=cz+n[1]*k*34,w=between(38,58),floors=5+Math.floor(random()*9);
   if(claim(x,z,w,13,-angle,4))homes.push([1,round(x),round(z),round(-angle,1000),round(w),floors*3+1,13,round(random()),0]);
  }
  settle();continue;
 }
 for(let k=-2;k<=2;k++){
  const length=between(70,104),at=[cx-d[0]*length/2+n[0]*k*25,cz-d[1]*length/2+n[1]*k*25];
  row(at,d,length,n,between(10.5,13));
 }
}

// ---- Trees: [x, z, crown radius, height, shade] ----
const grove=(x,z)=>Math.sin(x*.021+1.7)*Math.cos(z*.018-.6)+.6*Math.sin((x+z)*.043);
function plant(count,limit,spacing,scale=1){
 for(let k=0,made=0;k<count*30&&made<count;k++){
  const a=random()*Math.PI*2,q=limit[0]+(limit[1]-limit[0])*Math.sqrt(random()),x=7+q*Math.cos(a),z=q*Math.sin(a);
  const i=col(x),j=col(z);
  if(i<3||j<3||i>=SIZE-3||j>=SIZE-3||taken[j*SIZE+i])continue;
  if(grove(x,z)<-.55&&random()<.75)continue;
  const radius=between(2.5,4.9)*scale;
  mark(x-spacing,x+spacing,z-spacing,z+spacing,(u,v)=>Math.hypot(u-x,v-z)<spacing,3);
  trees.push([round(x,10),round(z,10),round(radius),round(radius*between(1.25,1.6)+between(2.4,4.4)),round(random())]);made++;
 }
}
plant(620,[60,330],4.4);
plant(5600,[300,RADIUS-20],5.2,1.3);

// ---- Mapped neighbours whose outlines were plain blocks ----
const palette={
 'Neighbour paint':['#ece7da',.92],'Neighbour cream':['#e3d3ae',.92],'Neighbour band':['#c9c4b6',.9],
 'Neighbour glazing':['#31454b',.32,.1],'Neighbour tiles':['#7f4a3a',.88],'Neighbour metal':['#a9b0ad',.62,.25],
 'Tower paint':['#f3f2ee',.88],'Tower recess':['#b9bdbb',.9],'Tower glazing':['#5b7683',.25,.15],
};
const kit=new Batches(palette);
/** Upright rectangle on an outward-facing wall line. */
function panel(finish,a,b,y0,y1,out,tone=1){
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/length*out,nz=-(b[0]-a[0])/length*out;
 const p=[a[0]+nx,a[1]+nz],q=[b[0]+nx,b[1]+nz];
 kit.face(finish,[[p[0],y0,p[1]],[p[0],y1,p[1]],[q[0],y1,q[1]],[q[0],y0,q[1]]],tone);
}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function outward(points){
 const p=points.slice();if(p.length>1&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();
 const sum=edges(p).reduce((s,[a,b])=>s+a[0]*b[1]-b[0]*a[1],0);return sum>0?p:p.reverse();
}
const top=8.5,storeys=[[1.05,2.5],[3.75,5.2],[6.45,7.65]];
for(const f of campus.features){
 if(f.campus||!f.building||f.pitch||f.building==='roof')continue;
 const wall=f.building==='school'||f.id%2?'Neighbour cream':'Neighbour paint';
 for(const [a,b] of edges(outward(f.points))){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.4)continue;
  panel(wall,a,b,.02,top+.45,.12);panel(wall,b,a,top,top+.45,.18,.9);
  for(const y of [3.05,5.85,top+.25])panel('Neighbour band',a,b,y-.13,y+.13,.3);
  const bays=Math.floor(length/3.3);
  for(let i=0;i<bays;i++)for(const [y0,y1] of storeys){
   const c=(i+.5)/bays,h=.95/length;
   panel('Neighbour glazing',mix(a,b,c-h),mix(a,b,c+h),y0,y1,.24,.8+.4*random());
  }
 }
}
/** Pitched roof over an axis-aligned plot; ridge runs along z. */
function pitched(x0,x1,z0,z1,y,rise,finish){
 const m=(x0+x1)/2;
 kit.face(finish,[[x0,y,z0],[x0,y,z1],[m,y+rise,z1],[m,y+rise,z0]],.94);kit.face(finish,[[x1,y,z1],[x1,y,z0],[m,y+rise,z0],[m,y+rise,z1]]);
 kit.face('Neighbour paint',[[x0,y,z0],[m,y+rise,z0],[x1,y,z0]]);kit.face('Neighbour paint',[[x1,y,z1],[m,y+rise,z1],[x0,y,z1]]);
}
// Terrace beside the field: two rows of lots stepping along the street.
for(let i=0;i<14;i++){
 const z0=-215.3+i*7.12,z1=z0+7.02,lift=(i%2)*.12;
 for(const [x0,x1] of [[-100.4,-87.7],[-87.5,-74.7]])pitched(x0,x1,z0,z1,8.95+lift,2.5,'Neighbour tiles');
}
pitched(-100.2,-87.5,-106.6,-80.1,8.95,2.4,'Neighbour tiles');pitched(-105,-72.3,-75.5,-50.2,8.95,2.6,'Neighbour metal');
pitched(-152,-132.4,-77.4,-26.8,8.95,2.9,'Neighbour tiles');pitched(-150.6,-123.5,-22.2,-12.7,8.95,1.9,'Neighbour tiles');
pitched(-168.4,-121.4,-110.6,-78,8.95,3.6,'Neighbour metal');pitched(-116.6,-72.6,-29.4,-18.9,8.95,1.7,'Neighbour metal');

// ---- White residential towers behind the front block ----
function tower(points,floors,height){
 const outline=outward(points),step=height/floors;
 for(const [a,b] of edges(outline)){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<1)continue;
  const bays=Math.max(1,Math.round(length/7.4));
  panel('Tower paint',a,b,0,height+2.4,.9);panel('Tower paint',b,a,height,height+2.4,-.3,.9);
  for(let i=0;i<bays;i++){
   const at=(u0,u1)=>[mix(a,b,(i+u0)/bays),mix(a,b,(i+u1)/bays)];
   panel('Tower recess',...at(.12,.52),2,height-.4,1.4);
   for(let f=0;f<floors;f++){
    const y=f*step;
    panel('Tower glazing',...at(.15,.49),y+1.2,y+step-.45,1.9,.75+.5*random());
    // Balcony fronts stand proud of the recess and give the facade its stripes.
    panel('Tower paint',...at(.1,.54),y+.05,y+1.15,2.7);
    const [p,q]=at(.1,.54),n=[(b[1]-a[1])/length,-(b[0]-a[0])/length],o=(v,d)=>[v[0]+n[0]*d,v[1]+n[1]*d];
    const [p0,p1,q0,q1]=[o(p,1.4),o(p,2.7),o(q,1.4),o(q,2.7)];
    kit.face('Tower recess',[[p0[0],y+.05,p0[1]],[p1[0],y+.05,p1[1]],[q1[0],y+.05,q1[1]],[q0[0],y+.05,q0[1]]],.8);
    panel('Tower glazing',...at(.64,.86),y+1.05,y+step-.65,1.4,.75+.5*random());
   }
  }
 }
 const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
 kit.face('Tower recess',THREE.ShapeUtils.triangulateShape(outline.map(p=>new THREE.Vector2(...p)),[]).length?outline.slice().reverse().map(p=>[p[0],height+.05,p[1]]).reverse():[]);
 kit.box('Tower paint',x-9,x+9,height,height+6.5,z-6,z+6);kit.box('Tower paint',x-4,x+4,height+6.5,height+9.5,z-3.5,z+3.5);
}
const condo=setting.buildings.find(b=>b.id===994854460);
tower(condo.points,40,122.8);
for(const [x,z,w,d,floors] of towers)tower([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],floors,floors*3.05);

const scene=kit.group('Neighbourhood');
scene.userData={attribution:setting.attribution,note:'Mapped outlines only. Infill homes, trees, heights, windows and colours are illustrative.',homes:homes.flat(),trees:trees.flat()};
await saveGlb(scene,root+'blender/game/school/neighbourhood.glb');
console.log(homes.length+' homes, '+trees.length+' trees');
