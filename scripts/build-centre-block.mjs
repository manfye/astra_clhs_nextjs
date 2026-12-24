/** Author the photo-proportioned central frontage: node scripts/build-centre-block.mjs */
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {centreBlock as c} from '../data/centre-block-study.mjs';
import {frontStair as st,flightEnd,upperGalleries,galleryEnd} from '../data/front-stair-study.mjs';
import {Batches,saveGlb} from './node-glb.mjs';

const b=new Batches({
 'Frontage / white painted masonry':['#eceae2',.86],
 'Frontage / warm recessed plaster':['#e6dcc4',.88],
 'Frontage / gallery ceiling plaster':['#e9e6da',.9],
 'Frontage / green steel sash':['#1f4a3c',.5,.1],
 'Frontage / teal window glass':['#38786a',.16,.25],
 'Frontage / dark window glass':['#1c2b2a',.16,.25],
 'Frontage / dark grille':['#24211f',.55,.3],
 'Frontage / stained timber':['#4a2a1c',.6],
 'Frontage / gold relief':['#c0902c',.38,.7],
 'Frontage / shaded gallery wall':['#cfc4a8',.9],
 'Frontage / ochre dado':['#b3905a',.88],
 'Frontage / louvre blade':['#5b6f69',.4,.1],
 'Frontage / roof slab':['#c9c8bf',.94],
 'Frontage / stairwell plaster':['#ebe5d3',.9],
 'Frontage / daylit window glass':['#b9d9cc',.35],
 'Frontage / worn cement':['#a5a196',.93],
 'Frontage / stair nosing':['#6d6a61',.85],
 'Frontage / shut classroom door':['#8b8067',.72],
});
const white='Frontage / white painted masonry';
const X=c.x,F=c.front,wall=F+.02;
const mirrored=spans=>[-1,1].flatMap(s=>spans.map(([p,q])=>s<0?[X-q,X-p]:[X+p,X+q]));

/** Wall panel in the z plane with rectangular openings, built from solid boxes. */
function pierced(x0,x1,y0,y1,z0,z1,openings,finish=white){
 const ys=[...new Set([y0,y1,...openings.flatMap(o=>[o.y0,o.y1])])].filter(y=>y>=y0&&y<=y1).sort((a,b)=>a-b);
 for(let i=0;i<ys.length-1;i++){
  const mid=(ys[i]+ys[i+1])/2;
  const cuts=openings.filter(o=>o.y0<mid&&o.y1>mid).sort((a,b)=>a.x0-b.x0);
  let x=x0;
  for(const o of cuts){if(o.x0>x)b.box(finish,x,o.x0,ys[i],ys[i+1],z0,z1);x=Math.max(x,o.x1);}
  if(x1>x)b.box(finish,x,x1,ys[i],ys[i+1],z0,z1);
 }
}
/** Steel sash: glass set back in its reveal, glazing bars, projecting sill and hood. */
function sash(x0,x1,y0,y1,z,{columns=3,rows=4,dark=false,sill=true}={}){
 const w=x1-x0,h=y1-y0,plane=z+.2;
 b.box(dark?'Frontage / dark window glass':'Frontage / teal window glass',x0,x1,y0,y1,plane,plane+.03);
 const bar='Frontage / green steel sash';
 for(let i=0;i<=columns;i++){
  const x=x0+w*i/columns,half=i%columns?.02:.04;
  b.box(bar,Math.max(x0,x-half),Math.min(x1,x+half),y0,y1,plane-.05,plane);
 }
 for(let i=0;i<=rows;i++){
  const y=y0+h*i/rows,half=i%rows?.016:.04;
  b.box(bar,x0,x1,Math.max(y0,y-half),Math.min(y1,y+half),plane-.045,plane);
 }
 if(!sill)return;
 b.box(white,x0-.09,x1+.09,y0-.1,y0-.005,z-.13,z+.2,.94);
 b.box(white,x0-.07,x1+.07,y1+.005,y1+.09,z-.09,z+.1,.98);
}
/** Continuous cornice: two stacked mouldings give it a real shadow line. */
function cornice(x0,x1,y,z,reach=.24){
 b.box(white,x0,x1,y-.09,y+.09,z-reach,z);
 b.box(white,x0,x1,y-.2,y-.09,z-reach*.5,z,.97);
}

// Upper storeys, either side of the tower.
const inner=X-c.half,outer=X+c.half;
const windows=[...mirrored(c.middleWindows.spans).map(([x0,x1])=>({x0,x1,y0:c.middleWindows.y[0],y1:c.middleWindows.y[1]})),
 ...mirrored(c.upperWindows.spans).map(([x0,x1])=>({x0,x1,y0:c.upperWindows.y[0],y1:c.upperWindows.y[1]}))];
for(const [x0,x1] of mirrored([[c.towerHalf,c.half]])){
 pierced(x0,x1,c.storeys[0],c.shoulderTop,wall,wall+.34,windows.filter(o=>o.x0>=x0&&o.x1<=x1));
 for(const y of [c.storeys[0],c.storeys[1]])cornice(x0,x1,y,wall);
}
windows.forEach((o,i)=>sash(o.x0,o.x1,o.y0,o.y1,wall,{columns:o.x1-o.x0>1.8?3:2,dark:i===5||i===0}));
// Raised centre parapet, its shoulders and copings.
for(const [x0,x1] of mirrored([[c.towerHalf,c.raisedHalf]])){
 b.box(white,x0,x1,c.shoulderTop,c.parapetTop,wall,wall+.3);
 b.box(white,x0-.04,x1+.04,c.parapetTop,c.parapetTop+.1,wall-.08,wall+.38);
 cornice(x0,x1,c.shoulderTop+.55,wall,.1);
}
for(const [x0,x1] of mirrored([[c.raisedHalf,c.half]]))b.box(white,x0,x1,c.shoulderTop,c.shoulderTop+.1,wall-.08,wall+.42);
// Vertical fins: slim between the upper windows, a broad buttress at the parapet step.
for(const [x0,x1] of mirrored([[4.64,4.86],[6.44,6.66]]))b.box(white,x0,x1,c.storeys[1]+.09,13.35,wall-.16,wall);
for(const [x0,x1] of mirrored([[8.62,9.24]])){
 b.box(white,x0,x1,c.storeys[1]+.09,14.1,wall-.3,wall);
 b.box(white,x0-.05,x1+.05,14.1,14.2,wall-.35,wall+.02);
}
for(const [x0,x1] of mirrored([[11.35,c.half]])){
 b.box(white,x0,x1,c.storeys[0]+.09,c.shoulderTop-.35,wall-.2,wall);
 b.box(white,x0-.04,x1+.04,c.shoulderTop-.35,c.shoulderTop-.26,wall-.25,wall);
}
// Body behind the façade: sides, back and roof keep the block solid from the air.
b.box(white,outer-.3,outer,c.base,c.shoulderTop,wall+.34,c.back);
// The gallery-side wall opens into the staircase on every storey.
{
 const {z0,z1,height}=st.door;
 b.box(white,inner,inner+.3,c.base,c.shoulderTop,wall+.34,z0);
 b.box(white,inner,inner+.3,c.base,c.shoulderTop,z1,c.back);
 let y=c.base;
 for(const floor of st.storeys){
  if(floor>y)b.box(white,inner,inner+.3,y,floor,z0,z1);
  y=floor+height;
 }
 b.box(white,inner,inner+.3,y,c.shoulderTop,z0,z1);
}
for(const [x0,x1] of mirrored([[c.towerHalf,c.raisedHalf]]))b.box(white,x0,x1,12.44,c.parapetTop-.5,-103.1,c.back);
for(const [x0,x1] of mirrored([[c.raisedHalf-.3,c.raisedHalf]]))b.box(white,x0,x1,12.44,c.parapetTop,wall+.3,c.back);
b.box('Frontage / roof slab',inner,outer,12.2,12.44,wall+.34,c.back);
b.box('Frontage / warm recessed plaster',st.east+.15,outer-.3,c.storeys[0],12.2,-106.9,-106.8);

// Ground floor: piers stand proud of a warm recessed wall with doors and windows.
const recess=wall+.55;
for(const [x0,x1] of mirrored([[c.towerHalf,c.half]])){
 const west=x0<X,at=(p,q)=>west?[X-q,X-p]:[X+p,X+q];
 const [dx0,dx1]=at(9.65,10.75),[ex0,ex1]=at(7.1,8.05),[wx0,wx1]=at(6.1,6.85),[vx0,vx1]=at(3.65,5.05);
 const openings=[{x0:dx0,x1:dx1,y0:c.base,y1:3.1},{x0:ex0,x1:ex1,y0:c.base,y1:2.75},
  {x0:wx0,x1:wx1,y0:1.35,y1:2.75},{x0:vx0,x1:vx1,y0:1.35,y1:2.75}];
 pierced(x0,x1,c.base,c.storeys[0]-.2,recess,recess+.2,openings,'Frontage / warm recessed plaster');
 b.box('Frontage / gallery ceiling plaster',x0,x1,4.2,c.storeys[0]-.2,wall,recess);
 b.box(white,x0,x1,3.72,4.2,wall,wall+.3);
 b.box(white,x0,x1,c.base,.55,recess-.12,recess,.8);
 for(const [i,o] of openings.entries()){
  if(i>1){sash(o.x0,o.x1,o.y0,o.y1,recess,{columns:2,rows:3,dark:true});continue;}
  const timber='Frontage / stained timber',z=recess+.06,w=o.x1-o.x0;
  b.box('Frontage / dark window glass',o.x0,o.x1,o.y0,o.y1,z+.07,z+.1);
  for(const x of [o.x0,(o.x0+o.x1)/2-.05,o.x1-.1])b.box(timber,x,x+.1,o.y0,o.y1,z,z+.07);
  for(const t of [0,.36,.6,.8,.965])b.box(timber,o.x0,o.x1,o.y0+(o.y1-o.y0)*t,o.y0+(o.y1-o.y0)*t+.09,z,z+.07);
  for(const x of [o.x0+.1,(o.x0+o.x1)/2+.05])b.box(timber,x,x+w/2-.15,o.y0+.05,o.y0+(o.y1-o.y0)*.36,z+.02,z+.06,.85);
 }
}
for(const [x0,x1] of mirrored(c.groundPiers)){
 b.box(white,x0,x1,c.base,c.storeys[0]-.2,wall-.18,wall+.55);
 b.box(white,x0-.07,x1+.07,c.base,.78,wall-.25,wall+.55,.93);
 b.box(white,x0-.05,x1+.05,3.62,3.74,wall-.23,wall+.3);
}
// Gilded motifs beneath the pier capitals.
for(const [x0,x1] of mirrored(c.groundPiers.slice(2))){
 const x=(x0+x1)/2;
 const g=new THREE.SphereGeometry(.1,12,8);g.scale(1,1.45,.4);g.translate(x,3.18,wall-.2);b.add('Frontage / gold relief',g);
 b.box('Frontage / gold relief',x-.035,x+.035,2.5,3.02,wall-.205,wall-.18);
}

// Clock tower shaft with recessed sash, above an open entrance.
const T=c.towerHalf,tf=F-.22,towerBack=c.back,top=c.crown[0][1],w=c.towerWindows;
const towerOpenings=w.rows.flatMap(([y0,y1])=>[-1,1].map(s=>({x0:X+s*w.offsets[0]-w.width/2,x1:X+s*w.offsets[0]+w.width/2,y0,y1})));
const slits=c.louvres.offsets.map(o=>({x0:X+o-.11,x1:X+o+.11,y0:c.louvres.y[0],y1:c.louvres.y[1]}));
pierced(X-T,X+T,c.storeys[0]-.2,top,tf,tf+.4,[...towerOpenings,...slits]);
b.box(white,X-T,X+T,c.storeys[0]-.2,top,tf+.4,towerBack);
towerOpenings.forEach((o,i)=>sash(o.x0,o.x1,o.y0,o.y1,tf,{columns:2,rows:4,dark:i>3}));
for(const o of slits)b.box('Frontage / dark window glass',o.x0,o.x1,o.y0,o.y1,tf+.2,tf+.23);
// Corner pilasters and the central strip that carries the school name.
for(const [x0,x1] of mirrored([[2.42,T]]))b.box(white,x0,x1,c.storeys[0],15.25,tf-.16,tf);
b.box(white,X-.56,X+.56,5.05,15.25,tf-.14,tf);
b.box(white,X-T-.04,X+T+.04,15.25,15.42,tf-.2,tf);
b.box(white,X-T-.05,X+T+.05,top,top+.1,tf-.08,towerBack+.04);
let below=top;
for(const [half,height] of c.crown.slice(1)){
 b.box(white,X-half,X+half,below,height,tf+.02,towerBack-.4);
 b.box(white,X-half-.05,X+half+.05,height,height+.09,tf-.06,towerBack-.34);
 below=height;
}
// Square boss behind the dial.
b.box(white,X-1.2,X+1.2,c.clock.y-1.2,c.clock.y+1.15,tf-.05,tf+.03);

// Entrance portal and foyer sides. The clear width is inside the walking route.
const P=c.portalHalf;
for(const [x0,x1] of mirrored([[P,T]])){
 b.box(white,x0,x1,c.base,4.35,tf,-102.62);
 b.box(white,x0-.02,x1+.02,c.base,.8,tf-.07,tf,.93);
}
b.box(white,X-P,X+P,3.5,4.35,tf,tf+.5);
b.box('Frontage / gallery ceiling plaster',X-P,X+P,4.2,4.35,tf+.5,-102.62);
// Folded lattice gates against both jambs, below the lintel.
for(const s of [-1,1]){
 const x=X+s*(P-.09);
 for(let i=0;i<8;i++){const z=tf+.12+i*.1;b.box('Frontage / dark grille',x-.05,x+.05,.45,3.46,z,z+.03);}
 for(const y of [.6,1.7,2.8,3.4])b.box('Frontage / dark grille',x-.04,x+.04,y,y+.05,tf+.12,tf+.86);
}
b.box('Frontage / dark grille',X-P,X+P,3.3,3.5,tf+.1,tf+.16);
// Canopy with a stepped fascia for the raised bronze lettering.
const K=3.05,kf=-109.78;
b.box(white,X-K,X+K,4.28,5.02,kf,tf);
b.box(white,X-K-.1,X+K+.1,5.02,5.12,kf-.1,tf);
b.box(white,X-K-.06,X+K+.06,4.18,4.28,kf-.06,tf,.96);

// Wing gallery bays between the narrower centre block and the existing colonnade.
for(const [x0,x1] of [[c.oldMinX,inner],[outer,c.oldMaxX]]){
 const mid=(x0+x1)/2;
 for(const [y0,y1] of [[4.0,4.2],[7.8,8.0],[12.1,12.34]])b.box('Frontage / gallery ceiling plaster',x0,x1,y0,y1,-107.3,c.back);
 for(const [y0,y1,y2] of [[3.6,4.2,5.12],[7.35,8,9.02],[11.25,11.9,12.66]]){
  b.box(white,x0,x1,y0,y1,-107.5,-107.2);
  b.box(white,x0,x1,y1,y2,-107.32,-107.12);
  b.box(white,x0,x1,y2,y2+.07,-107.38,-107.06);
 }
 for(const x of [x0+.2,mid])b.box(white,x-.16,x+.16,c.base,12.6,-107.5,-107.18);
 // Shaded back wall with louvred windows and a door, following the wing rooms.
 const back='Frontage / shaded gallery wall',z=c.back-.2;
 const bays=[(x0+mid)/2,(mid+x1)/2];
 for(const floor of [0,1,2]){
  const y=floor?floor*3.8+.4:c.base,windowsHere=bays.map(x=>({x0:x-1.05,x1:x+1.05,y0:y+1.15,y1:y+2.75}));
  pierced(x0,x1,y,y+3.8,z,z+.2,windowsHere,back);
  if(!floor)b.box('Frontage / ochre dado',x0,x1,y,y+1.1,z-.015,z);
  for(const o of windowsHere){
   b.box('Frontage / dark window glass',o.x0,o.x1,o.y0,o.y1,z+.14,z+.17);
   for(let i=0;i<=3;i++)b.box('Frontage / green steel sash',o.x0+.7*i-(i?i===3?.05:.025:0),o.x0+.7*i+(i===3?0:i?.025:.05),o.y0,o.y1,z+.02,z+.1);
   for(let i=0;i<9;i++)b.box('Frontage / louvre blade',o.x0,o.x1,o.y0+.06+i*.18,o.y0+.1+i*.18,z+.02,z+.13);
  }
 }
}
// Staircase beside the tower: two flights per storey around a narrow well.
{
 const plaster='Frontage / stairwell plaster',cement='Frontage / worn cement',nosing='Frontage / stair nosing';
 const steel='Frontage / green steel sash',base=st.storeys[0],roof=st.ceiling,{west,east,field,rear,start,tread,risers,middle,well}=st;
 /** Quad wound so its visible side faces the given direction. */
 const facing=(finish,points,normal)=>{
  const [p,q,t]=points.map(v=>new THREE.Vector3(...v));
  const n=q.clone().sub(p).cross(t.clone().sub(p));
  b.face(finish,n.dot(new THREE.Vector3(...normal))>0?points:[...points].reverse());
 };
 // Lining. The street windows stay glazed; the wall is open behind those inside the stairwell.
 const lit=windows.filter(o=>o.x0>west&&o.x1<east);
 pierced(west,east,base,roof,field-.15,field,lit,plaster);
 for(const o of lit){
  // The street-side sash seen from the stairs: bright panes and their glazing bars.
  const pane=wall+.245,w=o.x1-o.x0,h=o.y1-o.y0,columns=w>1.8?3:2;
  b.box('Frontage / daylit window glass',o.x0,o.x1,o.y0,o.y1,pane,pane+.01);
  for(let i=0;i<=columns;i++){const x=Math.min(o.x1-.04,o.x0+w*i/columns);b.box(steel,x,x+.04,o.y0,o.y1,pane+.01,pane+.05);}
  for(let i=0;i<=4;i++){const y=Math.min(o.y1-.035,o.y0+h*i/4);b.box(steel,o.x0,o.x1,y,y+.035,pane+.01,pane+.045);}
  b.box(plaster,o.x0-.02,o.x0,o.y0,o.y1,wall+.34,field-.15);b.box(plaster,o.x1,o.x1+.02,o.y0,o.y1,wall+.34,field-.15);
  b.box(plaster,o.x0-.02,o.x1+.02,o.y0-.02,o.y0,wall+.34,field-.15);b.box(plaster,o.x0-.02,o.x1+.02,o.y1,o.y1+.02,wall+.34,field-.15);
 }
 b.box(plaster,west,east,base,roof,rear,c.back-.02);
 b.box(plaster,east,east+.15,base,roof,field-.15,c.back-.02);
 b.box('Frontage / gallery ceiling plaster',west,east,roof,roof+.15,field-.15,c.back-.02);
 // Rails: a sloping or level bar on evenly spaced uprights.
 const bar=(x0,y0,x1,y1,z,size=.05,finish=steel)=>{
  const g=new THREE.BoxGeometry(Math.hypot(x1-x0,y1-y0),size,size);
  g.rotateZ(Math.atan2(y1-y0,x1-x0));g.translate((x0+x1)/2,(y0+y1)/2,z);b.add(finish,g);
 };
 const upright=(x,y,z,h=.95)=>b.box(steel,x-.014,x+.014,y,y+h,z-.014,z+.014);
 const levels=st.storeys.length;
 for(let i=0;i<levels;i++){
  const y=st.storeys[i],next=st.storeys[i+1];
  // Entry landing and the threshold through the wall.
  const slab=i?.2:.14;
  b.box(cement,west,start,y-slab,y,field,rear);
  b.box(cement,inner,west,y-slab,y,st.door.z0,st.door.z1);
  if(next===undefined)continue;
  const rise=(next-y)/2/risers,half=(y+next)/2,nearZ=[middle+well,rear],farZ=[field,middle-well];
  const flight=(z0,z1,bottom,up)=>{
   for(let n=0;n<risers-1;n++){
    // Treads run from the gallery end for the first flight, from the tower end for the return.
    const x0=up>0?start+n*tread:flightEnd-(n+1)*tread,top=bottom+(n+1)*rise;
    b.box(cement,x0,x0+tread,top-rise-.13,top,z0,z1,n%2?1:.985);
    const lip=up>0?x0:x0+tread-.05;
    b.box(nosing,lip,lip+.05,top,top+.006,z0+.02,z1-.02);
   }
   const x0=up>0?start:flightEnd,x1=up>0?flightEnd:start,top=bottom+(risers-1)*rise;
   // Sloping soffit hides the stepped underside.
   const s0=[x0,bottom-.13],s1=[x1,top-.13],lift=.2;
   const quad=[[s0[0],s0[1]-lift,z0],[s1[0],s1[1]-lift,z0],[s1[0],s1[1]-lift,z1],[s0[0],s0[1]-lift,z1]];
   facing(plaster,quad,[0,-1,0]);
   for(const z of [z0,z1]){
    const side=[[s0[0],s0[1]-lift,z],[s1[0],s1[1]-lift,z],[s1[0],s1[1]+rise,z],[s0[0],s0[1]+rise,z]];
    facing(plaster,side,[0,0,z===z0?-1:1]);
   }
   const railZ=up>0?z0-.05:z1+.05;
   for(let n=0;n<risers-1;n++)upright(up>0?start+(n+.5)*tread:flightEnd-(n+.5)*tread,bottom+(n+.5)*rise,railZ,.98);
   bar(x0,bottom+.95+rise*.5,x1,top+.95+rise*.5,railZ,.06,'Frontage / stained timber');
   bar(x0,bottom+.45+rise*.5,x1,top+.45+rise*.5,railZ,.03);
   if(up>0)bar(x0,bottom+.95,x1,top+.95,rear-.07,.045,'Frontage / stained timber');
  };
  flight(...nearZ,y,1);flight(...farZ,half,-1);
  // Painted dado climbs with each flight, then runs level around the half landing.
  const dado='Frontage / ochre dado',d=1.05,e=.006;
  facing(dado,[[start,y,rear-e],[flightEnd,half,rear-e],[flightEnd,half+d,rear-e],[start,y+d,rear-e]],[0,0,-1]);
  facing(dado,[[flightEnd,half,field+e],[start,next,field+e],[start,next+d,field+e],[flightEnd,half+d,field+e]],[0,0,1]);
  facing(dado,[[flightEnd,half,rear-e],[east,half,rear-e],[east,half+d,rear-e],[flightEnd,half+d,rear-e]],[0,0,-1]);
  facing(dado,[[flightEnd,half,field+e],[east,half,field+e],[east,half+d,field+e],[flightEnd,half+d,field+e]],[0,0,1]);
  facing(dado,[[east-e,half,field],[east-e,half,rear],[east-e,half+d,rear],[east-e,half+d,field]],[-1,0,0]);
  b.box(cement,flightEnd,east,half-.2,half,field,rear);
  // Closed store beneath the lowest return flight.
  if(!i){
   b.box(plaster,start,start+.12,base,next-.2,field,middle-well);
   b.box(plaster,start+.12,flightEnd,base,half-.2,middle-well-.12,middle-well);
   b.box('Frontage / shut classroom door',start-.025,start,base,base+2.05,-106.4,-105.5);
   for(const [z0,z1,y0,y1] of [[-106.48,-106.4,base,base+2.13],[-105.5,-105.42,base,base+2.13],[-106.4,-105.5,base+2.05,base+2.13]])b.box('Frontage / stained timber',start-.05,start,y0,y1,z0,z1);
  }
  b.box(steel,flightEnd+.02,flightEnd+.06,half,half+1.0,middle-well,middle+well);
 }
 // Guard rail where the last landing meets the open well.
 const y=st.storeys.at(-1);
 for(let z=middle-well;z<rear;z+=.15)upright(start-.05,y,z,1);
 for(const h of [.5,1])b.box(h===1?'Frontage / stained timber':steel,start-.08,start-.02,y+h-.03,y+h+.03,middle-well-.02,rear);
 // Ochre dado, repeated from the ground gallery.
 for(const y of st.storeys)for(const [z,n] of [[rear-.006,-1],[field+.006,1]])facing('Frontage / ochre dado',[[west,y,z],[start,y,z],[start,y+1.05,z],[west,y+1.05,z]],[0,0,n]);
 // Closed gallery end and shut classroom doors along the upper west galleries.
 for(const {wing} of upperGalleries){
  b.box(white,galleryEnd.x0,galleryEnd.x1,wing,wing+galleryEnd.height,-107.1,-102.3);
  b.box(white,galleryEnd.x0-.05,galleryEnd.x1+.05,wing+galleryEnd.height,wing+galleryEnd.height+.08,-107.1,-102.3);
  for(let n=0;n<8;n++){
   const x=-54+4+n*4.6+.5,z=-102.3,w=.46,timber='Frontage / stained timber';
   b.box('Frontage / shut classroom door',x-w,x+w,wing,wing+2.1,z-.045,z-.005);
   b.box('Frontage / dark window glass',x-w,x+w,wing+2.18,wing+2.6,z-.03,z-.005);
   for(const t of [.2,1.12])b.box('Frontage / shut classroom door',x-w+.1,x+w-.1,wing+t,wing+t+.8,z-.06,z-.045,.88);
   for(const s of [-1,1])b.box(timber,x+s*(w+.04)-.04,x+s*(w+.04)+.04,wing,wing+2.68,z-.08,z-.002);
   for(const h of [2.1,2.6])b.box(timber,x-w,x+w,wing+h,wing+h+.08,z-.08,z-.002);
   b.box('Frontage / dark grille',x+w-.12,x+w-.09,wing+.98,wing+1.12,z-.1,z-.045);
  }
 }
}
// Small floodlights on the first-floor ledge, seen in the school photograph.
for(const [x0,x1] of mirrored([[5.7,5.95],[8.75,9]]))b.box('Frontage / dark grille',x0,x1,8.2,8.36,wall-.42,wall-.2);

await saveGlb(b.group('Central frontage'),fileURLToPath(new URL('../blender/game/frontage/centre-block.glb',import.meta.url)));
