/**
 * Sculpts the first-person weapons and gloved hands and writes blender/game/weapons/weapons.glb.
 * Original sci-fi designs, not real firearms. The barrel points to -z and the origin, sight height
 * and muzzle match the simple shapes in outbreak-arms.mjs, which stand in until this file arrives.
 * The fourth number of a vertex colour says how metallic the surface is.
 * Usage: node scripts/build-weapons.mjs [output.glb]
 */
import fs from 'node:fs';
import * as THREE from 'three';
import {hypot,min,max,abs,sin,cos,PI,clamp,mix,step,join,cutOut,egg,rod,studio} from './sculpt.mjs';
const output=process.argv[2]??new URL('../blender/game/weapons/weapons.glb',import.meta.url);
const {parts,add,pack}=studio();
const rgb=h=>new THREE.Color(h).toArray(),blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const grain=(x,y,z,k)=>sin(x*k+1.7)*sin(y*k*1.13+.4)*sin(z*k*.93+2.2),rough=(x,y,z,k)=>.6*grain(x,y,z,k)+.4*grain(z+1,x,y,k*2.3);

// --- hard shapes
const box=(x,y,z,[cx,cy,cz],[w,h,d],r=.002)=>{const a=abs(x-cx)-w+r,b=abs(y-cy)-h+r,c=abs(z-cz)-d+r;return hypot(max(a,0),max(b,0),max(c,0))+min(max(a,b,c),0)-r;};
/** A box with its long edges cut off at the top, the bottom or both. */
const facet=(x,y,z,c,s,top,bottom=0,r=.002)=>{let d=box(x,y,z,c,s,r);const a=abs(x-c[0])-s[0],b=y-c[1];if(top)d=max(d,(a+b-s[1]+top)*.7071);if(bottom)d=max(d,(a-b-s[1]+bottom)*.7071);return d;};
const tubeZ=(x,y,z,[cx,cy],r,z0,z1,e=.0015)=>{const a=hypot(x-cx,y-cy)-r+e,b=abs(z-(z0+z1)/2)-(z1-z0)/2+e;return hypot(max(a,0),max(b,0))+min(max(a,b),0)-e;};
const tubeX=(x,y,z,[cy,cz],r,half,e=.0015)=>tubeZ(z,y,x,[cz,cy],r,-half,half,e);
const tilt=(y,z,[cy,cz],a)=>{const u=y-cy,v=z-cz;return [u*cos(a)+v*sin(a)+cy,-u*sin(a)+v*cos(a)+cz];};
const groove=(v,at,w=.0011,deep=.0014)=>deep*step(w+.0009,w,abs(v-at)),bolt=(x,y,z,cy,cz,face,r=.0038)=>max(tubeX(x,y,z,[cy,cz],r,face,.0008),-box(abs(x),y,z,[face,cy,cz],[.0012,.0007,r],.0002));
const every=(v,size)=>v-size*Math.round(v/size);

// --- finishes: colour, then how metallic
const SHELL=[...rgb('#cfcaba'),.42],GREEN=[...rgb('#24694f'),.45],DARK=[...rgb('#2c3336'),.62],STEEL=[...rgb('#8f9796'),1],BLACK=[...rgb('#191d1f'),.30],RUBBER=[...rgb('#1a1c1d'),.10],WOOD=[...rgb('#6b3d20'),.36],RUST=[...rgb('#b4552a'),.42],COPPER=[...rgb('#b06a3a'),1],BRASS=[...rgb('#b08d45'),1],GLASS=[...rgb('#16364a'),1],BARE=[...rgb('#aeb3b0'),1],GRIME=[...rgb('#1a1814'),.15];
/** Turn a list of [shape, finish] into one solid and its colouring, with worn edges and grime. */
function assemble(list){
 const solid=(x,y,z)=>{let d=1;for(const [f] of list){const v=f(x,y,z);if(v<d)d=v;}return d;};
 const colour=(x,y,z)=>{
  let best=1,finish=DARK;for(const [f,c] of list){const v=f(x,y,z);if(v<best){best=v;finish=c;}}
  let c=finish===WOOD?blend(WOOD,[...rgb('#3c1f10'),.36],.75*step(-.1,.8,sin(y*420+7*sin(z*17)+x*160+2*sin(z*61)))):finish;
  if(c[3]<.2)return c;
  // Edges that stand proud lose their paint first.
  const e=.0042,here=solid(x,y,z);let bend=-6*here;for(const [a,b,g] of [[e,0,0],[-e,0,0],[0,e,0],[0,-e,0],[0,0,e],[0,0,-e]])bend+=solid(x+a,y+b,z+g);
  const worn=step(.0046,.0084,bend+.0024*rough(x,y,z,150)),scratch=step(.93,.985,sin(z*230+y*900+3*sin(y*70+z*20)))*step(.25,.7,rough(x,y,z,42));
  c=blend(c,finish===WOOD?[...rgb('#9a6a42'),.3]:BARE,finish[3]===1?.35*worn:.82*max(worn,.55*scratch));
  return blend(c,GRIME,.45*step(.15,.8,rough(x+2,y,z,36))*(1-worn));
 };return {solid,colour};
}
const ONE={};
function weapon(name,list,bounds,h,full,light){const {solid,colour}=assemble(list);add(name,solid,bounds,h,colour,{full,light,error:.0022,weight:.10,ao:.85});ONE[name]=solid;}
const glow=(name,solid,bounds,h=.002,full=260,light=110)=>add(name,solid,bounds,h,()=>[1,1,1],{full,light,error:.002,ao:0});
/** The pistol grip shared by every weapon, with finger swells and a trigger ahead of it. */
const grip=(gy,gz)=>[
 [(X,Y,Z)=>{const [y,z]=tilt(Y,Z,[gy,gz],.32);return box(X,y,z,[0,gy-.004,gz],[.0155,.056,.0235-.0022*sin((y-gy)*190)],.0125)-.0006*sin(y*900)*sin((z+X)*700)*step(.010,.0135,abs(X));},RUBBER],
 [(x,y,z)=>max(abs(hypot(y-gy-.029,(z-gz+.056)*.86)-.0215)-.0022,abs(x)-.0048),DARK],
 [(x,y,z)=>rod(x,y,z,[0,gy+.052,gz-.048],[0,gy+.022,gz-.055],.0032,.0026),STEEL]];
const rail=(cy,z0,z1,w=.0105)=>(x,y,z)=>{const m=(z0+z1)/2;let d=facet(x,y,z,[0,cy,m],[w,.0062,(z1-z0)/2],.002,.004,.0008);return max(d,-box(x,y,every(z-m,.0125),[0,cy+.0062,0],[.03,.0036,.0030],.0004));};

// --- pulse rifle
const guard=(x,y,z,r,z0,z1)=>{const a=abs(x),b=abs(y);let d=max(a-r,b-r*1.1,(a+b)*.7071-r*1.08,z0-z,z-z1);return d;};
weapon('rifle',[
 [(x,y,z)=>{let d=facet(x,y,z,[0,.006,.02],[.0275,.035,.135],.013,.004);d+=groove(z,-.045)+groove(z,.085)+groove(y,.022)*step(.02,.03,abs(x));d=max(d,-box(abs(x),y,z,[.0285,.002,.02],[.0030,.0095,.064],.001));return max(d,-box(x,y,z,[.029,.027,-.078],[.004,.006,.022],.001));},SHELL],
 [(x,y,z)=>{let d=1;for(const [w,t] of [[.018,.050],[.0115,.112]])d=min(d,facet(abs(x),y,z,[.0262,w+.003,t],[.0040,.0085,.026],.001,.001,.0008));return d;},GREEN],
 [rail(.047,-.115,.135),DARK],
 [(x,y,z)=>{let d=facet(x,y,z,[0,-.036,.035],[.0205,.016,.105],0,.006);d=min(d,facet(x,y,z,[0,-.045,-.046],[.0215,.026,.036],0,.006));return d+groove(z,.0)+groove(y,-.036)*step(.015,.02,abs(x));},DARK],
 [(x,y,z)=>{let d=guard(x,y+.001,z,.0265,-.305,-.112);const s=every(z+.21,.034);d=max(d,-(abs(z+.21)<.086?max(hypot(max(abs(y)-.0045,0),s)-.0058,.019-abs(x)):1));d=max(d,-(abs(z+.21)<.086?max(hypot(max(abs(x)-.0045,0),s)-.0055,.020-y):1));return d+groove(z,-.125)+groove(z,-.292);},BLACK],
 [(x,y,z)=>{let d=tubeZ(x,y,z,[0,.002],.0125,-.42,-.30);d=min(d,tubeZ(x,y,z,[0,.002],.0168,-.345,-.33));return d;},STEEL],
 [(x,y,z)=>{let d=tubeZ(x,y,z,[0,.002],.0225,-.482,-.402,.003);d=max(d,-tubeZ(x,y,z,[0,.002],.0085,-.5,-.43));for(const k of [-.468,-.452,-.436])d=max(d,-box(abs(x),y,z,[.022,.002,k],[.010,.014,.0032],.0005));return max(d,-(abs(hypot(x,y-.002)-.0225)<.004?abs(z+.411)-.0042:1));},DARK],
 [(x,y,z)=>{let d=tubeZ(x,y,z,[0,-.004],.0145,.15,.31);for(const k of [.18,.2,.22,.24])d+=groove(z,k,.0016);return d;},STEEL],
 [(x,y,z)=>{let d=facet(x,y,z,[0,-.012,.258],[.0185,.029,.055],.010,.006);d=max(d,-box(x,y,z,[0,-.020,.262],[.05,.0065,.030],.004));return d+groove(z,.215);},SHELL],
 [(x,y,z)=>box(x,y,z,[0,-.020,.325],[.0205,.056,.0125],.007)-.0010*sin(y*420),RUBBER],
 // Reflex sight: a hooded window at eye height.
 [(x,y,z)=>{let d=facet(x,y,z,[0,.0585,.015],[.0165,.0065,.032],.002);d=min(d,max(box(x,y,z,[0,.083,.006],[.0265,.0245,.0125],.009),-box(x,y,z,[0,.084,.006],[.0225,.0200,.05],.007)));return min(d,tubeX(x-.018,y,z,[.060,.028],.0070,.006));},BLACK],
 [(x,y,z)=>min(bolt(abs(x),y,z,-.034,.108,.0228),bolt(abs(x),y,z,-.034,-.022,.0228),bolt(abs(x),y,z,-.008,.137,.0292),rod(x,y,z,[.026,.027,-.07],[.040,.029,-.066],.0042,.005)),STEEL],
 ...grip(-.082,.088)],[[-.05,-.16,-.49],[.05,.115,.345]],.0024,5200,1700);
glow('rifle-glow',(x,y,z)=>min(box(abs(x),y,z,[.0262,.002,.02],[.0016,.0070,.060],.001),tubeZ(x,y,z,[0,.002],.0200,-.4145,-.4075)),[[-.03,-.03,-.42],[.03,.03,.09]]);
const magazine=(Y,Z)=>tilt(Y,Z,[-.09,-.047],-.14);
weapon('rifle-magazine',[[(x,Y,Z)=>{const [y,z0]=magazine(Y,Z),z=z0-1.4*(y+.05)**2*(y<-.05?1:0);let d=facet(x,y,z,[0,-.092,-.047],[.0145,.062,.026],0,.003);d=max(d,-box(abs(x),y,z,[.0155,-.098,-.047],[.0028,.030,.0085],.001));return d+.0011*step(.4,.9,sin(y*520))*step(.009,.013,abs(z+.047));},DARK],[(x,Y,Z)=>{const [y,z]=magazine(Y,Z);return box(x,y,z,[0,-.156,-.046],[.0170,.0055,.030],.002);},RUBBER]],[[-.025,-.17,-.1],[.025,-.02,.01]],.0020,900,320);
glow('rifle-magazine-glow',(x,Y,Z)=>{const [y,z0]=magazine(Y,Z),z=z0-1.4*(y+.05)**2*(y<-.05?1:0);return box(abs(x),y,z,[.0125,-.098,-.047],[.0010,.0275,.0062],.0008);},[[-.02,-.14,-.075],[.02,-.055,-.02]],.0016,120,60);

// --- scatter gun: walnut and steel
const breech=(x,y,z)=>{let d=facet(x,y,z,[0,.001,.045],[.0305,.041,.112],.015,.008);d+=groove(z,-.035)+groove(z,.125)+groove(y,-.022)*step(.02,.03,abs(x));return max(d,-box(x,y,z,[.031,.012,.02],[.004,.012,.036],.003));};
weapon('scatter',[
 [breech,DARK],[(x,y,z)=>box(x,y,z,[.0262,.012,.02],[.0020,.0105,.034],.002),STEEL],
 [(x,y,z)=>facet(x,y,z,[0,.0425,.03],[.0075,.0035,.10],.001)+.0008*sin(z*700),STEEL],
 [(x,y,z)=>{let d=1;for(const s of [-.0205,.0205])d=min(d,max(tubeZ(x,y,z,[s,.012],.0200,-.400,-.055),-tubeZ(x,y,z,[s,.012],.0150,-.5,-.384)));return d;},STEEL],
 [(x,y,z)=>{let d=1;for(const k of [-.392,-.300,-.075])for(const s of [-.0205,.0205])d=min(d,max(tubeZ(x,y,z,[s,.012],.0232,k-.009,k+.009),-tubeZ(x,y,z,[s,.012],.0152,-.5,-.384)));return d;},DARK],
 [(x,y,z)=>max(box(x,y,z,[0,.0345,-.23],[.0048,.0032,.168],.001),-box(x,y,every(z,.030),[0,.0315,0],[.02,.0020,.0085],.0005)),DARK],
 [(x,y,z)=>min(tubeZ(x,y,z,[0,-.026],.0150,-.345,-.05),tubeZ(x,y,z,[0,-.026],.0172,-.358,-.335,.003)),DARK],
 [(x,Y,Z)=>{const [y,z]=tilt(Y,Z,[-.028,.16],.09),t=step(.15,.36,z);const d=box(x,y,z,[0,-.030-.014*t,.255],[mix(.0205,.0235,t),mix(.024,.050,t),.098],.017);return d;},WOOD],
 [(x,y,z)=>box(x,y,z,[0,-.062,.359],[.0225,.054,.0085],.006)-.0009*sin(y*420),RUBBER],
 [(x,y,z)=>{let d=1;for(let i=0;i<4;i++)d=min(d,tubeZ(x,z,y,[.0405,.105-i*.0225],.0100,-.034,-.024));return d;},BRASS],
 [(x,y,z)=>box(x,y,z,[.0345,-.018,.071],[.0060,.0085,.046],.002),RUBBER],
 [(x,y,z)=>min(max(box(x,y,z,[0,.0535,.115],[.0145,.0085,.006],.001),-box(x,y,z,[0,.062,.115],[.0035,.0065,.02],.0005)),bolt(abs(x),y,z,-.006,.092,.0322),bolt(abs(x),y,z,-.006,-.018,.0322)),STEEL],
 ...grip(-.086,.102)],[[-.06,-.17,-.41],[.06,.075,.38]],.0024,4600,1500);
glow('scatter-glow',(x,y,z)=>{let d=box(x,y,z,[0,.044,-.388],[.0024,.0068,.004],.001);for(let i=0;i<4;i++)d=min(d,tubeZ(x,z,y,[.0405,.105-i*.0225],.0092,-.024,.018,.002));return d;},[[-.01,-.035,-.4],[.055,.06,.12]],.0018,420,180);
weapon('scatter-pump',[[(x,y,z)=>{const u=y+.030;let d=max(abs(x)-.0335,abs(u)-.0265,(abs(x)+abs(u))*.7071-.0325,abs(z+.2)-.070);d=max(d,-tubeZ(x,y,z,[0,-.026],.0165,-.4,0));for(const s of [-.0205,.0205])d=max(d,-tubeZ(x,y,z,[s,.012],.0215,-.4,0));return d+.0021*step(.1,.9,sin((z+.2)*430))*step(.062,.052,abs(z+.2));},WOOD]],[[-.04,-.065,-.28],[.04,.01,-.12]],.0021,1100,380);

// --- repeater
const REPY=-.01;
weapon('repeater',[
 [(x,y,z)=>{let d=facet(x,y,z,[0,REPY,.085],[.0425,.050,.122],.018,.012);d+=groove(z,.02)+groove(z,.17)+groove(y,.012)*step(.03,.04,abs(x));for(let i=0;i<5;i++)d=max(d,-box(abs(x),y,z,[.044,-.012,.055+i*.021],[.0045,.020,.0052],.003));return d;},RUST],
 [(x,y,z)=>facet(x,y,z,[0,.0425,.085],[.0165,.0065,.10],.003),DARK],
 [(x,y,z)=>{let d=tubeZ(x,y,z,[0,-.005],.062,-.088,-.032,.006);for(let i=0;i<8;i++){const a=i*PI/4;d=max(d,-tubeZ(x,y,z,[cos(a)*.062,-.005+sin(a)*.062],.0085,-.075,-.045));}return d;},SHELL],
 [(x,y,z)=>max(tubeZ(x,y,z,[0,-.005],.050,-.108,-.08,.003),-tubeZ(x,y,z,[0,-.005],.042,-.2,-.098)),DARK],
 [(x,y,z)=>{let d=tubeX(x,y,z,[-.115,.062],.055,.040,.005);d+=.0016*step(.5,.9,sin(Math.atan2(y+.115,z-.062)*14))*step(.030,.036,hypot(y+.115,z-.062));return max(d,-(abs(hypot(y+.115,z-.062)-.030)<.0045?.0365-abs(x):1));},DARK],
 [(x,y,z)=>tubeX(x,y,z,[-.115,.062],.014,.043),STEEL],
 [(x,y,z)=>{let d=rod(x,y,z,[0,.096,-.035],[0,.096,.118],.0105);return d-.0009*sin(z*420);},RUBBER],
 [(x,y,z)=>min(rod(x,y,z,[0,.040,-.018],[0,.094,-.034],.0082,.0075),rod(x,y,z,[0,.040,.105],[0,.094,.117],.0082,.0075)),DARK],
 // A bar under the barrels for the other hand.
 [(x,y,z)=>{const d=max(guard(x,y+.092,z,.0205,-.135,-.005));return d+.0016*step(.1,.9,sin(z*430));},RUBBER],[(x,y,z)=>min(rod(x,y,z,[0,-.060,-.045],[0,-.078,-.055],.012),rod(x,y,z,[0,-.05,.0],[0,-.082,-.012],.012)),DARK],
 [(x,y,z)=>box(x,y,z,[0,-.012,.215],[.032,.036,.014],.008),RUBBER],
 [(x,y,z)=>min(bolt(abs(x),y,z,-.045,.0,.0445),bolt(abs(x),y,z,-.045,.185,.0445),bolt(abs(x),y,z,.022,.185,.0445)),STEEL],
 ...grip(-.092,.190)],[[-.075,-.178,-.145],[.075,.115,.235]],.0026,5200,1700);
glow('repeater-glow',(x,y,z)=>max(abs(hypot(y+.115,z-.062)-.030)-.0036,abs(abs(x)-.0372)-.0012),[[-.042,-.15,.025],[.042,-.08,.1]],.0020,260,120);
weapon('repeater-spin',[
 [(x,y,z)=>{let d=1;for(let i=0;i<6;i++){const a=i*PI/3,c=[cos(a)*.034,sin(a)*.034];d=min(d,max(tubeZ(x,y,z,c,.0112,-.175,.165),-tubeZ(x,y,z,c,.0068,-.3,-.155)));}return d;},STEEL],
 [(x,y,z)=>{let d=1;for(const [k,w] of [[-.128,.010],[.02,.007],[.13,.012]])d=min(d,tubeZ(x,y,z,[0,0],.0495,k-w,k+w,.002));for(let i=0;i<6;i++){const a=(i+.5)*PI/3;d=max(d,-tubeZ(x,y,z,[cos(a)*.050,sin(a)*.050],.0095,-.2,.2));}return d;},DARK]],[[-.055,-.055,-.18],[.055,.055,.17]],.0024,2600,800);
glow('repeater-spin-glow',(x,y,z)=>tubeZ(x,y,z,[0,0],.0125,-.150,.13,.003),[[-.016,-.016,-.155],[.016,.016,.135]],.003,120,60);

// --- shell launcher
weapon('launcher',[
 [(x,y,z)=>{let d=max(tubeZ(x,y,z,[0,.01],.0460,-.365,-.02,.002),-tubeZ(x,y,z,[0,.01],.0360,-.5,-.20));return d+groove(z,-.29)+groove(z,-.12);},GREEN],
 [(x,y,z)=>{let d=1;for(const [k,w,r] of [[-.362,.013,.0525],[-.335,.004,.0495],[-.022,.012,.0520]])d=min(d,tubeZ(x,y,z,[0,.01],r,k-w,k+w,.002));return max(d,-tubeZ(x,y,z,[0,.01],.0362,-.5,-.20));},DARK],
 [(x,y,z)=>max(tubeZ(x,y,z,[0,.01],.0486,-.245,-.205),-tubeZ(x,y,z,[0,.01],.0360,-.5,-.20)),RUST],
 [(x,y,z)=>facet(x,y,z,[0,.0555,.02],[.0150,.0085,.135],.005),DARK],[(x,y,z)=>facet(x,y,z,[0,-.088,.065],[.0140,.0065,.085],0,.003),DARK],
 [(x,y,z)=>{let d=facet(x,y,z,[0,-.004,.185],[.0310,.046,.052],.014,.008);return d+groove(z,.165)+groove(y,.010)*step(.02,.03,abs(x));},SHELL],
 [(x,y,z)=>{let d=max(guard(x,y+.052,z,.0205,-.265,-.085));return d+.0017*step(.1,.9,sin(z*430));},RUBBER],
 [(x,Y,Z)=>{const [y,z]=tilt(Y,Z,[-.02,.24],.10);let d=facet(x,y,z,[0,-.020,.285],[.0195,.031,.060],.012,.006);return max(d,-box(x,y,z,[0,-.026,.285],[.05,.008,.030],.005));},DARK],
 [(x,y,z)=>box(x,y,z,[0,-.034,.348],[.0215,.054,.0100],.006)-.0009*sin(y*420),RUBBER],
 [(x,y,z)=>{let d=max(box(x,y,z,[0,.085,.105],[.0180,.0220,.0045],.002),-box(x,y,z,[0,.090,.105],[.0125,.0190,.02],.002));d=min(d,box(x,y,z,[0,.078,.105],[.013,.0015,.002],.0005));return min(d,box(x,y,z,[0,.078,-.345],[.0030,.0205,.0045],.001));},DARK],
 [(x,y,z)=>min(bolt(abs(x),y,z,-.020,.165,.0325),bolt(abs(x),y,z,-.020,.21,.0325)),STEEL],
 ...grip(-.094,.172)],[[-.06,-.175,-.385],[.06,.115,.365]],.0026,4600,1500);
weapon('launcher-spin',[[(x,y,z)=>{let d=tubeZ(x,y,z,[0,0],.0640,-.066,.066,.004);for(let i=0;i<5;i++){const a=i*PI*.4,b=a+PI*.2;d=max(d,-tubeZ(x,y,z,[cos(b)*.069,sin(b)*.069],.0150,-.075,.045,.004));d=max(d,-tubeZ(x,y,z,[cos(a)*.040,sin(a)*.040],.0205,.058,.09));}return d;},STEEL]],[[-.07,-.07,-.07],[.07,.07,.07]],.0026,1500,500);
glow('launcher-spin-glow',(x,y,z)=>{let d=1;for(let i=0;i<5;i++){const a=i*PI*.4;d=min(d,tubeZ(x,y,z,[cos(a)*.040,sin(a)*.040],.0180,.052,.069,.003));}return d;},[[-.065,-.065,.045],[.065,.065,.075]],.0028,420,180);

// --- rail gun
weapon('rail',[
 [(x,y,z)=>{let d=facet(x,y,z,[0,-.002,.055],[.0270,.037,.152],.012,.006);d+=groove(z,-.02)+groove(z,.13)+groove(y,.020)*step(.02,.03,abs(x));return max(d,-box(abs(x),y,z,[.028,.002,.055],[.0030,.0098,.062],.001));},SHELL],
 [(x,y,z)=>{let d=1;for(const k of [-.05,.155])d=min(d,facet(abs(x),y,z,[.0258,.002,k],[.0040,.0135,.026],.003,.003,.0008));return d;},GREEN],
 [rail(.0395,-.085,.19,.0100),DARK],
 [(x,y,z)=>{let d=1;for(const s of [-.0185,.0255])d=min(d,box(x,y,z,[0,s,-.31],[.0120,.0085,.235],.002));return d+.0009*step(.6,.95,sin(z*300));},STEEL],
 [(x,y,z)=>{let d=1;for(let i=0;i<6;i++){const k=-.135-i*.07;d=min(d,max(box(x,y,z,[0,.0035,k],[.0205,.0325,.0085],.005),-box(x,y,z,[0,.0035,k],[.0085,.0095,.05],.002)));}return max(d,-(abs(z+.52)<.04?box(x,y,z,[0,.0035,-.5],[.0085,.0095,.09],.002):1));},DARK],
 [(x,y,z)=>{let d=1;for(let i=0;i<6;i++){const k=-.135-i*.07;d=min(d,max(box(x,y,z,[0,.0035,k],[.0232,.0350,.0045],.004)-.0007*sin(z*2600),-box(x,y,z,[0,.0035,k],[.0088,.0098,.05],.002)));}return d;},COPPER],
 [(x,y,z)=>{const u=abs(x)-.0145;return max(box(x,y,z,[0,-.030,-.19],[.0215,.0085,.078],.005)+.0012*step(.1,.9,sin(z*430)),-1-u);},RUBBER],
 // Telescopic sight.
 [(x,y,z)=>{const c=[0,.0805];let d=tubeZ(x,y,z,c,.0165,-.06,.10);d=min(d,tubeZ(x,y,z,c,.0245,-.098,-.045,.004),tubeZ(x,y,z,c,.0220,.085,.128,.004));d=max(d,-tubeZ(x,y,z,c,.0200,-.2,-.090),-tubeZ(x,y,z,c,.0180,.119,.2));d=min(d,tubeX(x-.012,y,z,[.0805,.018],.0095,.013),tubeZ(x,z,y,[0,.018],.0095,.085,.106));return d+.0007*step(.0,.9,sin(z*900))*step(.09,.10,z);},BLACK],
 [(x,y,z)=>min(tubeZ(x,y,z,[0,.0805],.0200,-.090,-.087,.0005),tubeZ(x,y,z,[0,.0805],.0180,.116,.119,.0005)),GLASS],
 [(x,y,z)=>{let d=1;for(const k of [-.025,.062])d=min(d,facet(x,y,z,[0,.0575,k],[.0120,.0125,.0085],.002),max(tubeZ(x,y,z,[0,.0805],.0195,k-.0075,k+.0075),-1));return d;},DARK],
 [(x,y,z)=>{let d=facet(x,y,z,[0,-.024,.262],[.0195,.038,.060],.012,.008);d=max(d,-box(x,y,z,[0,-.030,.262],[.05,.0085,.034],.005));return d+groove(z,.215);},SHELL],
 [(x,y,z)=>box(x,y,z,[0,-.030,.334],[.0215,.057,.0120],.007)-.0010*sin(y*420),RUBBER],
 [(x,y,z)=>min(bolt(abs(x),y,z,-.028,.10,.0288),bolt(abs(x),y,z,-.028,-.07,.0288),bolt(abs(x),y,z,.018,.10,.0288)),STEEL],
 ...grip(-.084,.122)],[[-.05,-.165,-.55],[.05,.115,.352]],.0024,5600,1800);
glow('rail-glow',(x,y,z)=>min(box(abs(x),y,z,[.0258,.002,.055],[.0016,.0072,.058],.001),box(x,y,z,[0,.0035,-.30],[.0040,.0042,.215],.002)),[[-.03,-.01,-.52],[.03,.02,.12]],.0022,260,120);
weapon('rail-magazine',[[(x,y,z)=>{let d=facet(x,y,z,[0,-.062,-.02],[.0185,.038,.037],0,.006);return max(d,-box(abs(x),y,z,[.0195,-.070,-.02],[.0030,.0105,.024],.001))+groove(y,-.048);},DARK]],[[-.03,-.11,-.065],[.03,-.015,.03]],.0021,600,220);
glow('rail-magazine-glow',(x,y,z)=>box(abs(x),y,z,[.0165,-.070,-.02],[.0012,.0085,.021],.001),[[-.022,-.085,-.05],[.022,-.055,.01]],.0018,100,50);

// --- hands: tactical gloves and a rolled field jacket
const GLOVE=[...rgb('#5c635f'),.12],PAD=[...rgb('#2b2f30'),.34],SLEEVE=[...rgb('#5d6349'),.02],SEAM=[...rgb('#3b4030'),.02];
const finger=(x,y,z,pts,r0,r1)=>{let d=1;for(let i=0;i<pts.length-1;i++){const t=i/(pts.length-1),u=(i+1)/(pts.length-1);d=join(d,rod(x,y,z,pts[i],pts[i+1],mix(r0,r1,t),mix(r0,r1,u)),.0035);}return d;};
function forearm(name,digits,palm,wrist,elbow,bounds,pads){
 const at=t=>wrist.map((v,i)=>mix(v,elbow[i],t)),along=(x,y,z)=>{let s=0,n=0;for(const [i,v] of [x,y,z].entries()){const k=elbow[i]-wrist[i];s+=(v-wrist[i])*k;n+=k*k;}return s/n;};
 const glove=(x,y,z)=>{let d=palm(x,y,z);for(const [p,a,b] of digits)d=join(d,finger(x,y,z,p,a,b),.006);const t=along(x,y,z);d=join(d,rod(x,y,z,at(-.10),at(.30),.0255,.0285),.018);
  d=min(d,max(rod(x,y,z,at(.02),at(.30),.0290,.0315),.055-t,t-.17));return d+.0010*rough(x,y,z,130)+.0014*sin(t*170)*step(.17,.24,t);};
 const knuckle=(x,y,z)=>{let d=1;for(const [p,r] of pads)d=min(d,egg(x,y,z,p,r));return max(d,-glove(x,y,z)-.004);};
 const cloth=(x,y,z)=>{const t=along(x,y,z);let d=rod(x,y,z,at(.2),at(1.25),.0365,.060);d+=.0030*sin(t*44+x*60+2*sin(y*40))+.0022*sin(t*83+z*50);d=max(d,.265-t+.02*sin(x*90),t-1.12);d=min(d,max(rod(x,y,z,at(.2),at(.6),.0405,.047),.262-t,t-.335));return max(d,-max(rod(x,y,z,at(.1),at(.6),.0325,.036),t-.42));};
 const paint=(x,y,z)=>{const g=glove(x,y,z),k=knuckle(x,y,z),t=along(x,y,z),dirt=.4*step(.1,.8,rough(x,y,z,50));if(cloth(x,y,z)<min(g,k))return blend(blend(SLEEVE,SEAM,step(.006,.002,abs(t-.335)*.3)),[...rgb('#33331f'),.02],dirt);if(k<g)return PAD;return blend(t>.055&&t<.17?PAD:GLOVE,GRIME,dirt);};
 add(name,(x,y,z)=>min(glove(x,y,z),knuckle(x,y,z),cloth(x,y,z)),bounds,.0030,paint,{full:3000,light:1000,error:.0025,weight:.12,ao:.9});
}
{ // Right hand, round the pistol grip. The origin is the middle of the grip.
 const digits=[];for(let i=0;i<3;i++){const y=.016-i*.0215,z=.006+i*.007;digits.push([[[.026,y,z+.018],[.0275,y-.001,z-.018],[.006,y-.002,z-.036],[-.018,y-.001,z-.026],[-.0225,y,z-.010]],.0112,.0088]);}
 digits.push([[[.027,.038,.014],[.028,.040,-.022],[.021,.036,-.046],[.004,.034,-.056]],.0112,.0086]);
 digits.push([[[.012,.034,.044],[-.014,.040,.030],[-.0245,.036,.006],[-.0255,.031,-.014]],.0130,.0095]);
 forearm('grip-hand',digits,(x,y,z)=>join(egg(x,y,z,[.024,.004,.024],[.0165,.044,.032]),egg(x,y,z,[.006,.020,.044],[.024,.032,.017]),.016),[.022,-.014,.052],[.085,-.150,.300],[[-.05,-.23,-.08],[.16,.07,.38]],[[[.039,.024,.016],[.0055,.011,.011]],[[.038,.004,.022],[.0055,.010,.011]]]);
}
{ // Left hand, wrapped under a bar that runs along z. The origin is the middle of the bar.
 const digits=[];for(let i=0;i<4;i++){const z=-.036+i*.0232;digits.push([[[-.020,-.050,z+.004],[.016,-.0445,z],[.0375,-.0285,z],[.0385,-.003,z+.001],[.0345,.010,z+.002]],.0116,.0088]);}
 digits.push([[[-.033,-.034,.028],[-.0415,-.010,.006],[-.0400,.012,-.022],[-.0365,.021,-.040]],.0138,.0098]);
 forearm('hold-hand',digits,(x,y,z)=>join(egg(x,y,z,[-.018,-.047,.002],[.032,.0150,.043]),egg(x,y,z,[-.036,-.034,.022],[.0150,.026,.030]),.018),[-.042,-.056,.034],[-.215,-.255,.225],[[-.32,-.37,-.06],[.06,.05,.36]],[[[-.040,-.056,-.010],[.012,.008,.014]],[[-.052,-.024,.022],[.0055,.011,.014]]]);
}
const file=pack('Weapons','Weapon','scripts/build-weapons.mjs');fs.mkdirSync(new URL('../blender/game/weapons/',import.meta.url),{recursive:true});fs.writeFileSync(output,file);
const n=k=>parts[k].index.length/3;for(const id of ['rifle','scatter','repeater','launcher','rail'])console.log(id,...['','-light'].map(e=>Object.keys(parts).filter(k=>(k===id+e||k.startsWith(id+'-'))&&k.endsWith('-light')===(e!=='')).reduce((s,k)=>s+n(k),0)));
console.log('hands',n('grip-hand')+n('hold-hand'),n('grip-hand-light')+n('hold-hand-light'),'file',file.length>>10,'kB');
