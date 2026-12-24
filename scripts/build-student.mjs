/**
 * Sculpts the uniformed student as smooth solids and writes blender/game/student/student-game.glb.
 * A generic, original figure: not a scan and not a likeness of any real person.
 * The skeleton, skin binding and idle movement are carried over from the existing file.
 * Usage: node scripts/build-student.mjs [output.glb]
 */
import fs from 'node:fs';
import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
const target=new URL('../blender/game/student/student-game.glb',import.meta.url),output=process.argv[2]??target;
const old=fs.readFileSync(target),cut=20+old.readUInt32LE(12),was=JSON.parse(old.subarray(20,cut)),blob=old.subarray(cut+8);
await MeshoptSimplifier.ready;MeshoptSimplifier.useExperimentalFeatures=true;

// --- skeleton
const nodes=was.nodes.map(n=>{const o=new THREE.Object3D();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
was.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));nodes.find(n=>n.name==='Student rig').updateMatrixWorld(true);
const joints=was.skins[0].joints,slot=Object.fromEntries(joints.map((n,i)=>[was.nodes[n].name,i]));
const at=name=>new THREE.Vector3().setFromMatrixPosition(nodes.find(n=>n.name===name).matrixWorld).toArray();
const shoulder=at('upper_arm.L'),elbow=at('forearm.L'),wrist=at('hand.L'),hip=at('thigh.L'),knee=at('shin.L'),ankle=at('foot.L');

// --- solids
const {hypot,min,max,abs,sin,cos,sqrt,exp,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const join=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k/4;},cutOut=(a,b,k)=>-join(-a,b,k);
const ball=(x,y,z,c,r)=>hypot(x-c[0],y-c[1],z-c[2])-r;
const egg=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=hypot(a,b,d),g=hypot(a/r[0],b/r[1],d/r[2]);return g<1e-9?-min(...r):k*(k-1)/g;};
/** A tapering rod. Returns the distance, and leaves how far along it the point is in `along`. */
let along=0;
const rod=(x,y,z,a,b,r0,r1=r0)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz));along=h;return hypot(x-a[0]-dx*h,y-a[1]-dy*h,z-a[2]-dz*h)-mix(r0,r1,h);};
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const profile=(rows,y)=>{if(y<=rows[0][0])return rows[0];for(let i=1;i<rows.length;i++)if(y<rows[i][0]){const a=rows[i-1],b=rows[i],t=step(a[0],b[0],y);return a.map((v,k)=>mix(v,b[k],t));}return rows.at(-1);};
const plate=(x,y,z,A,B,C,r)=>{const p=new THREE.Vector3(x,y,z);tri.a.fromArray(A);tri.b.fromArray(B);tri.c.fromArray(C);return tri.closestPointToPoint(p,hold).distanceTo(p)-r;},tri=new THREE.Triangle(),hold=new THREE.Vector3();
let seed=11;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};

// --- head, measured from its middle
const HY=1.598,EYE=[.0315,-.006,.0705],EYE_R=.0125;
const cranium=(x,y,z)=>egg(x,y,z,[0,.018,-.012],[.0745,.0905,.093]);
/** Height of the open eye's edges. Outer corners sit a touch higher. */
const lids=x=>{const u=(x-EYE[0])/.0142,open=max(0,1-u*u);return {mid:EYE[1]+u*.0011,top:.0047*open**.60,low:-.0036*open**.8,u};};
function head(X,Y,Z){
 const x=abs(X),y=Y-HY,z=Z;
 let d=cranium(x,y,z);
 d=join(d,egg(x,y,z,[0,-.040,.018],[.0575,.080,.064]),.026);
 d=join(d,egg(x,y,z,[0,-.102,.0605],[.022,.0160,.0165]),.030);
 d=join(d,ball(x,y,z,[.043,-.060,.000],.018),.026);
 d=join(d,egg(x,y,z,[.040,-.032,.048],[.023,.020,.021]),.024);
 d=join(d,ball(x,y,z,[.029,-.060,.044],.0265),.026);
 d=join(d,rod(x,y,z,[.012,.016,.078],[.046,.017,.060],.0070),.024);
 d=cutOut(d,egg(x,y,z,[.032,-.005,.094],[.020,.0105,.0135]),.016);
 // Lids wrap the eye, then the opening is cut from them.
 const lid=lids(x);d=join(d,ball(x,y,z,EYE,EYE_R+.0016),.0055);
 if(z>EYE[2]&&abs(lid.u)<1.05){const over=max(y-lid.mid-lid.top,lid.mid+lid.low-y,(abs(lid.u)-1)*.014);d=max(d,-max(over,EYE[2]+.002-z));}
 // Nose.
 d=join(d,rod(x,y,z,[0,.004,.0815],[0,-.034,.0985],.0050,.0078),.014);
 d=join(d,ball(x,y,z,[0,-.0385,.0965],.0088),.009);
 d=join(d,egg(x,y,z,[.0108,-.0415,.0895],[.0068,.0062,.0085]),.006);
 d=cutOut(d,egg(x,y,z,[.0060,-.0482,.0945],[.0030,.0026,.0044]),.003);
 // Mouth, with the corners slightly up.
 const curve=.0056*(x/.026)**2;
 d=join(d,egg(x,y,z,[0,-.069,.0640],[.030,.016,.0120]),.022);
 if(z>.05&&abs(y+.072)<.03){
  const bump=(v,c,w)=>exp(-(((v-c)/w)**2)),ly=y-curve,wide=step(.0275,.010,x);
  d-=(.0030*bump(ly,-.0672,.0034)*(1-.22*bump(x,0,.0035))+.0040*bump(ly,-.0762,.0040)*step(.026,.006,x))*wide;
  d+=.0030*bump(ly,-.0712,.0013)*step(.0262,.0225,x)+.0012*bump(x,.0268,.0028)*bump(ly,-.0705,.004)+.0014*bump(ly,-.0845,.0035)*step(.018,.004,x);
 }
 d=cutOut(d,rod(x,y,z,[0,-.052,.0920],[0,-.0590,.0862],.0016),.006);
 // Ears.
 const ex=x-.0765,ey=y+.014,ez=z+.010,tilt=ey*.25+ez,flare=ex-(-ez)*.42;
 let ear=egg(flare,ey-(ez<0?.003:0),tilt,[0,0,0],[.0066,.0305,.0180]);
 ear=cutOut(ear,egg(flare,ey,tilt,[.0068,.003,.001],[.0062,.0190,.0098]),.004);
 ear=join(ear,egg(flare,ey,tilt,[.002,-.003,.0105],[.0035,.0065,.0040]),.004);
 d=join(d,ear,.007);
 // Neck.
 let neck=egg(x,Y,z,[0,1.44,-.016],[.051,.40,.053]);neck=max(neck,1.36-Y);
 neck=join(neck,rod(x,Y,z,[.047,1.53,-.012],[.014,1.40,.036],.0075),.02);
 return join(d,max(neck,Y-1.56),.022);
}
const locks=[];
{// Locks run over the head from a crown at the back, swept to one side in front.
 const surface=(a,b)=>{const v=[sin(b)*sin(a)*.0745,cos(b)*.0905+.018,sin(b)*cos(a)*.093-.012];return v;};
 for(let ring=0;ring<4;ring++){const count=[7,17,25,31][ring];
  for(let i=0;i<count;i++){
   const a=(i+random()*.6)/count*PI*2,front=cos(a),b0=[.05,.34,.62,.84][ring]+random()*.10,reach=ring===3?(front>.3?.40:front<-.2?.60:.30):.52;
   const sweep=front>-.1?.34:.10,b1=b0+reach*(.85+random()*.35),raise=ring<2?.0135:ring===2?.0125:.0085;
   const p=surface(a,b0),q=surface(a+sweep*.55,(b0+b1)/2),r=surface(a+sweep,b1),lift=(v,h)=>{const n=hypot(v[0],v[1]-.018,v[2]+.012);return [v[0]*(1+h/n),.018+(v[1]-.018)*(1+h/n),-.012+(v[2]+.012)*(1+h/n)];};
   const tip=front>.35?.0095+random()*.006:.0035+random()*.004,w=.0088+random()*.0035;
   locks.push([lift(p,raise-.004),lift(q,raise+random()*.004),lift(r,tip),w,.0016]);
  }}
}
const hairline=(x,y,z)=>{const a=Math.atan2(x,z+.012);return a<.75?.049-.004*cos(a*4):a<1.35?mix(.047,-.012,step(.80,1.30,a)):a<1.75?mix(-.012,.012,step(1.42,1.62,a)):mix(.010,-.062,step(1.85,2.5,a));};
function hair(X,Y,Z){
 const x=abs(X),y=Y-HY,z=Z,line=hairline(x,y,z),grow=step(-.004,.040,y-line);
 let d=max(cranium(x,y,z)-.0015-.0095*grow-.004*step(.03,.09,y),(line-y)*.8);
 if(d>.035)return d;
 for(const [a,b,c,r0,r1] of locks){const m=r0*.72+r1*.28;let e=rod(X,y,z,a,b,r0,m);e=min(e,rod(X,y,z,b,c,m,r1));d=join(d,e,.0032);}
 const comb=Math.atan2(X,z+.03)*31+y*75;
 return d+.00055*sin(comb*2.1)+.0004*sin(comb*4.7+1.3);
}
const brow=(X,Y,Z)=>{const x=abs(X),y=Y-HY;let d=min(rod(x,y,0,[.0160,.0138,0],[.0340,.0178,0],.0034,.0031),rod(x,y,0,[.0340,.0178,0],[.0490,.0135,0],.0031,.0006));d+=.0005*sin(x*2600-y*1500);return max(d,head(X,Y,Z)-.0016,.03-Z);};
const eyes=(X,Y,Z)=>ball(abs(X),Y-HY,Z,EYE,EYE_R);

// --- limbs
const fore=[],palm=lerp3(elbow,wrist,1.16),down=new THREE.Vector3().fromArray(wrist).sub(new THREE.Vector3().fromArray(elbow)).normalize().toArray();
const move=(p,s,dx,dz)=>[p[0]+down[0]*s+dx,p[1]+down[1]*s,p[2]+down[2]*s+dz];
for(let i=0;i<4;i++){const z=[.0265,.0095,-.0075,-.0235][i],len=[.066,.073,.068,.053][i],r=[.0082,.0085,.0080,.0070][i],knuckle=move(wrist,[.083,.087,.084,.077][i],0,z);
 const mid=move(knuckle,len*.52,-.005-i*.0015,-z*.05),end=move(knuckle,len*.96,-.018-i*.003,-z*.12);fore.push([knuckle,mid,end,r]);}
const thumb=[move(wrist,.020,-.004,.022),move(wrist,.056,-.012,.043),move(wrist,.086,-.018,.047)];
function arm(X,Y,Z){
 const x=abs(X),y=Y,z=Z;
 let d=rod(x,y,z,lerp3(shoulder,elbow,.25),elbow,.0395,.0330);
 d=join(d,rod(x,y,z,elbow,lerp3(elbow,wrist,.30),.0330,.0345),.008);
 d=join(d,rod(x,y,z,lerp3(elbow,wrist,.26),lerp3(elbow,wrist,.97),.0345,.0225),.008);
 if(y<wrist[1]+.05){
  const s=(x-wrist[0])*down[0]+(y-wrist[1])*down[1]+(z-wrist[2])*down[2],across=x-wrist[0]-down[0]*s,deep=z-wrist[2]-down[2]*s;
  d=join(d,egg(across,s,deep,[-.001,.045,.001],[.0150,.053,.0385]),.018);
  d=join(d,rod(x,y,z,thumb[0],thumb[1],.0130,.0098),.012);d=join(d,rod(x,y,z,thumb[1],thumb[2],.0098,.0074),.004);
  let f=1;for(const [a,b,c,r] of fore){f=min(f,join(rod(x,y,z,a,b,r*1.06,r),rod(x,y,z,b,c,r*.98,r*.80),.003));}
  d=join(d,f,.007);
 }
 return d;
}
function leg(X,Y,Z){
 const x=abs(X),y=Y,z=Z;
 let d=rod(x,y,z,lerp3(hip,knee,.35),knee,.066,.0470);
 d=join(d,egg(x,y,z,[knee[0],knee[1]-.002,knee[2]+.018],[.031,.040,.030]),.014);
 d=join(d,rod(x,y,z,knee,lerp3(knee,ankle,.34),.0445,.0455),.010);
 d=join(d,egg(x,y,z,[knee[0]+.004,mix(knee[1],ankle[1],.32),knee[2]-.018],[.038,.110,.038]),.018);
 return join(d,rod(x,y,z,lerp3(knee,ankle,.30),ankle,.0450,.0315),.010);
}
// --- uniform
const torso=[[.93,.140,.098],[.965,.146,.102],[1.01,.160,.114],[1.12,.158,.112],[1.25,.170,.112],[1.33,.166,.104],[1.385,.122,.084],[1.425,.076,.066],[1.450,.060,.060]];
const cuff=lerp3(shoulder,elbow,.80),sleeveTop=[shoulder[0]-.022,shoulder[1]-.018,shoulder[2]];
function shirtSolid(X,Y,Z){
 const x=abs(X),[,w,t]=profile(torso,Y),zz=Z+.008;
 let d=((abs(x/w)**2.35+abs(zz/t)**2.35)**(1/2.35)-1)*min(w,t);d=max(d,.945-Y,Y-1.447);
 return join(d,rod(x,Y,Z,sleeveTop,cuff,.056,.063),.045);
}
function shirt(X,Y,Z){
 const x=abs(X),front=step(.02,.07,Z);let d=shirtSolid(X,Y,Z);if(d>.03)return d;
 const s=(x-shoulder[0])*(cuff[0]-shoulder[0])+(Y-shoulder[1])*(cuff[1]-shoulder[1])+(Z-shoulder[2])*(cuff[2]-shoulder[2]),L=hypot(cuff[0]-shoulder[0],cuff[1]-shoulder[1],cuff[2]-shoulder[2]),t=s/L/L,sleeve=step(.165,.20,x);
 // Cloth gathers above the belt, under the arms and across the sleeve.
 const waist=exp(-(((Y-1.0)/.055)**2)),pull=exp(-(((Y-1.24)/.075)**2))*step(.07,.15,x);
 d+=.0030*waist*sin(Math.atan2(X,Z)*17+3*sin(Y*40))*(1-sleeve)+.0016*pull*sin(Y*85+x*55)+.0009*sin(Y*34+X*21+sin(Z*30)*2)*(1-sleeve*.5)+.0014*sleeve*sin(t*17+Z*42);
 if(sleeve>0){d=max(d,(t-1)*L);d-=.0016*step(.90,.915,t)*sleeve;if(t>.80)d=max(d,-(rod(x,Y,Z,shoulder,lerp3(shoulder,elbow,1.2),.0500,.0535)));}
 d-=.0020*front*step(.0165,.0145,x)*step(.95,.96,Y);                                              // button strip
 const px=X-.073,py=Y-1.262,edge=max(abs(px)-.034,abs(py)-.039-.006*(py<0?1-abs(px)/.034:0));     // pocket on the wearer's left
 d-=.0022*front*step(.001,-.001,edge);d+=.0011*front*exp(-(((edge+.004)/.0013)**2));
 return max(d,-rod(x,Y,Z,[0,1.36,-.014],[0,1.52,-.012],.053,.057));
}
function collar(X,Y,Z){
 const x=abs(X),zz=Z+.012,ring=hypot(x/1.0,zz/1.04),lean=Y-(1.448-.30*max(0,zz)-.02*zz);
 // The stand, open at the throat, and the folded leaf.
 let d=max(abs(ring-.0575)-.0022,abs(lean+.004)-.017);d=max(d,.010-x+(zz<0?1:0));
 const leaf=max(abs(ring-.0630-(-.42*min(0,lean-.012)))-.0021,lean-.0135,-.0245-lean,zz-.030);d=join(d,leaf,.004);
 d=min(d,plate(x,Y,Z,[.0610,1.4520,.014],[.0100,1.4330,.0560],[.0430,1.3870,.0905],.0021));
 d=min(d,plate(x,Y,Z,[.0610,1.4520,.014],[.0430,1.3870,.0905],[.0790,1.4200,.0220],.0021));
 return d;
}
const waistband=[[.80,.142,.084],[.87,.155,.100],[.94,.148,.104],[.985,.143,.101]];
function shorts(X,Y,Z){
 const x=abs(X),[,w,t]=profile(waistband,Y),zz=Z+.008;let d=max(((abs(x/w)**2.3+abs(zz/t)**2.3)**(1/2.3)-1)*min(w,t),.80-Y,Y-.978);
 const hem=[knee[0]+.012,.572,knee[2]+.004],top=[hip[0]+.004,.90,hip[2]-.006],k=clamp((.90-Y)/(.90-.572)),cx=mix(top[0],hem[0],k),cz=mix(top[2],hem[2],k),r=mix(.081,.0805,k),around=Math.atan2(x-cx,Z-cz);
 let l=hypot((x-cx)/.97,(Z-cz)/1.10)-r;l-=.0040*exp(-((around/.10)**2))*step(.90,.80,Y);                // ironed crease
 l+=.0022*sin(around*3+Y*48)*step(.60,.70,Y)+.0016*sin(Y*70+x*60)*step(.72,.84,Y);l=max(l,.572-Y,Y-.90);
 l-=.0016*step(.597,.594,Y);if(Y<.63)l=max(l,-(hypot((x-cx)/.97,(Z-cz)/1.10)-r+.0100));
 d=join(d,l,.040);const slant=x-.112-(.955-Y)*.22;d+=.0024*exp(-((slant/.0028)**2))*step(.86,.875,Y)*step(.02,.05,Z);
 return d;
}
const belt=(X,Y,Z)=>max(abs(((abs(X/.1475)**2.3+abs((Z+.008)/.1045)**2.3)**(1/2.3)-1)*.1045)-.0032,abs(Y-.966)-.0150);
const buckle=(X,Y,Z)=>{const o=max(abs(X)-.021,abs(Y-.966)-.0165,abs(Z-.0995)-.0030),i=max(abs(X)-.0155,abs(Y-.966)-.0112);return min(max(o,-i),max(abs(X-.004)-.0135,abs(Y-.966)-.0017,abs(Z-.1005)-.0028));};
const buttons=(X,Y,Z)=>{let d=1;for(const y of [1.345,1.275,1.205,1.135,1.065]){const s=shirtFront(y);d=min(d,egg(X,Y,Z,[0,y,s],[.0056,.0056,.0022]));}return d;};
const fronts=new Map(),shirtFront=y=>{if(!fronts.has(y)){let z=.2;while(shirt(0,y,z)>0&&z>0)z-=.0004;fronts.set(y,z+.0008);}return fronts.get(y);};
const badge=(X,Y,Z)=>{const x=X-.073,y=Y-1.268,shape=max(abs(x)-.0115,y-.013,-y-.015+abs(x)*.7);return max(shape,shirt(X,Y,Z)-.0016,.03-Z);};
const sock=(X,Y,Z)=>{const x=abs(X),around=Math.atan2(x-ankle[0],Z-ankle[2]);let d=leg(X,Y,Z)-.0046-.0008*sin(around*26);d-=.0018*step(.222,.226,Y);return max(d,.06-Y,Y-.243);};
const toe=.05,shoeX=ankle[0]+.006;
function shoeBase(X,Y,Z){
 const x=abs(X)-shoeX-.004*step(0,.16,Z),z=Z-ankle[2];
 const w=mix(.0325,.0445,step(-.06,.075,z))*sqrt(max(.02,1-max(0,(z-.080)/.092)**2.2))*sqrt(max(.02,1-max(0,(-.035-z)/.036)**2.4));
 const h=mix(.098,.043,step(-.005,.085,z))-.012*step(.10,.17,z);return {x,z,w,h};
}
function shoe(X,Y,Z){
 const {x,z,w,h}=shoeBase(X,Y,Z);let d=(sqrt((x/w)**2+(max(0,Y-.020)/(h-.012))**2)-1)*min(w,h-.012);d=max(d,.018-Y,z-.172,-.071-z);
 d=max(d,-rod(abs(X),Y,Z,[ankle[0],.085,ankle[2]],[ankle[0],.2,ankle[2]],.0365));
 d+=.0014*exp(-(((z-.104)/.0024)**2));                                                         // toe cap seam
 for(let i=0;i<4;i++){const lz=.030+i*.016,ly=mix(.098,.043,step(-.005,.085,lz))-.004;d=min(d,rod(x,Y,z,[-.015,ly-.004,lz],[.015,ly-.004,lz+.003],.0021));}
 return d;
}
const sole=(X,Y,Z)=>{const {x,z,w}=shoeBase(X,Y,Z);return max(abs(x)-w-.0025,Y-.0215,.002-Y,z-.1735,-.0725-z,z>-.012&&z<.018?.009-Y:-1);};

// --- colour, in ordinary screen values
const rgb=h=>new THREE.Color(h).toArray(),blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const SKIN=rgb('#d8ad8b'),BLUSH=rgb('#c4745c'),LIP=rgb('#b8736a'),DEEP=rgb('#8d5a43'),LASH=rgb('#1b1210'),WHITE=rgb('#eceae2'),GREEN=rgb('#24543a'),HAIR=rgb('#15110f'),SHEEN=rgb('#3a2c24');
const blob3=(x,y,z,c,r)=>exp(-(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2));
function skinTone(X,Y,Z){
 const x=abs(X),y=Y-HY;let c=SKIN;
 if(Y>1.44){
  c=blend(c,BLUSH,.30*blob3(x,y,Z,[.042,-.036,.066],[.021,.017,.03])+.24*blob3(x,y,Z,[0,-.040,.104],[.013,.010,.014])+.30*blob3(x,y,Z,[.085,-.012,-.012],[.012,.03,.02]));
  const curve=.0056*(x/.026)**2,ly=y-curve,upper=ly>-.0711,edge=upper?-.0636-.0011*exp(-((x/.0028)**2))-.0040*(x/.024)**2:-.0806+.0092*(x/.026)**2.2,inside=upper?edge-ly:ly-edge;
  c=blend(c,LIP,.58*step(-.0010,.0016,inside)*step(.0265,.0215,x)*step(.06,.075,Z));
  c=blend(c,DEEP,.62*exp(-(((ly+.0712)/.0014)**2))*step(.0275,.0235,x)*step(.06,.075,Z));
  c=blend(c,DEEP,.8*blob3(x,y,Z,[.006,-.0482,.0935],[.0032,.0024,.007]));
  const lid=lids(x);if(Z>EYE[2]&&abs(lid.u)<1.12){const up=y-lid.mid-lid.top,low=lid.mid+lid.low-y;c=blend(c,LASH,.95*exp(-((max(0,up)/.0013)**2))*step(-.003,-.0002,up)+0);c=blend(c,DEEP,.40*exp(-((low/.0011)**2)));c=blend(c,DEEP,.34*exp(-(((up-.0048)/.0009)**2)));}
 }
 const knuckles=Y<1&&Y>.6&&x>.2?.12*step(wrist[1]-.07,wrist[1]-.16,Y):0,kneecap=.16*blob3(x,Y,Z,[knee[0],knee[1],knee[2]+.05],[.03,.03,.03]),bend=.10*exp(-(((Y-elbow[1])/.03)**2))*(x>.16?1:0);
 return blend(c,BLUSH,knuckles+kneecap+bend);
}
const flat=h=>{const c=rgb(h);return()=>c;};
function eyeColour(X,Y,Z){const x=abs(X)-EYE[0],y=Y-HY-EYE[1]-.0004,r=hypot(X>0?x:x,y);if(Z<EYE[2])return rgb('#d8d2c8');
 let c=blend(rgb('#ece8e0'),rgb('#cfae9f'),step(.0085,.0125,abs(x))*.6);c=blend(c,rgb('#20130d'),step(.0071,.0064,r));c=blend(c,rgb('#5a3722'),step(.0061,.0050,r)*(.65+.35*step(.004,-.004,y)));c=blend(c,rgb('#070504'),step(.0031,.0026,r));
 const g=hypot(x+(X>0?.0022:-.0022)*(X>0?-1:1)*-1,y-.0026);return blend(c,[1,1,1],step(.00165,.0009,g));}

// --- binding
const segment=(p,a,b)=>{rod(p[0],p[1],p[2],a,b,0);return along;};
const pair=(a,b,t)=>t<=0?[[a,1]]:t>=1?[[b,1]]:[[a,1-t],[b,t]];
const side=x=>x>=0?'.L':'.R';
const bindArm=p=>{const q=[abs(p[0]),p[1],p[2]],s=side(p[0]),up=(elbow[1]-q[1]);if(q[1]>wrist[1]+.03)return pair('upper_arm'+s,'forearm'+s,step(-.035,.035,up));return pair('forearm'+s,'hand'+s,step(-.018,.018,wrist[1]-q[1]));};
const bindLeg=p=>{const s=side(p[0]);return p[1]>ankle[1]+.06?pair('thigh'+s,'shin'+s,step(-.045,.045,knee[1]-p[1])):pair('shin'+s,'foot'+s,step(-.02,.02,ankle[1]-p[1]));};
const bindShirt=p=>{const x=abs(p[0]),low=step(1.06,.95,p[1]);const arm=step(.118,.205,x+max(0,p[1]-1.30)*.10);return arm>.001?pair('spine','upper_arm'+side(p[0]),arm):pair('spine','pelvis',low);};
const bindShorts=p=>{const x=p[0],t=step(.93,.80,p[1]);if(t<=0)return [['pelvis',1]];const l=step(-.03,.03,x);return [['pelvis',1-t],['thigh.L',t*l],['thigh.R',t*(1-l)]].filter(w=>w[1]>.001);};
const bindHead=p=>pair('spine','head',step(1.40,1.475,p[1]));
const only=name=>()=>[[name,1]];

// --- surfaces: a net of points where the solid's skin crosses a fine grid
function net(solid,[lo,hi],h){
 const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/h)+1),[nx,ny,nz]=n,v=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[id(i,j,k)]=solid(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const cell=new Int32Array(nx*ny*nz).fill(-1),points=[],index=[],corner=[];for(let c=0;c<8;c++)corner.push([c&1,c>>1&1,c>>2]);
 const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b]);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const c=corner.map(q=>v[id(i+q[0],j+q[1],k+q[2])]);let mask=0;c.forEach((d,q)=>{if(d<0)mask|=1<<q;});if(!mask||mask===255)continue;
  let x=0,y=0,z=0,m=0;for(const [a,b] of edges){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]),A=corner[a],B=corner[b];x+=mix(A[0],B[0],t);y+=mix(A[1],B[1],t);z+=mix(A[2],B[2],t);m++;}
  cell[id(i,j,k)]=points.length;points.push([lo[0]+(i+x/m)*h,lo[1]+(j+y/m)*h,lo[2]+(k+z/m)*h]);
 }
 const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0)return;flip?index.push(a,c,b,a,d,c):index.push(a,b,c,a,c,d);};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const s=v[id(i,j,k)]<0;
  if(s!==v[id(i+1,j,k)]<0)quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!s);
  if(s!==v[id(i,j+1,k)]<0)quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!s);
  if(s!==v[id(i,j,k+1)]<0)quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!s);
 }
 return {points,index};
}
const slope=(f,p,e)=>{const g=[f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)],l=hypot(...g)||1;return g.map(v=>v/l);};
const body=[[head,[1.33,1.72]],[hair,[1.50,1.74]],[arm,[.6,1.36]],[leg,[.05,.85]],[shirt,[.93,1.46]],[collar,[1.35,1.48]],[shorts,[.55,1]],[belt,[.94,.99]],[shoe,[0,.12]]];
/** How much open sky a point sees, from the solids around it. */
const shade=(p,n)=>{let hidden=0;for(const [i,s] of [.006,.014,.030,.055].entries()){const q=[p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s];let d=s;for(const [f,[a,b]] of body)if(q[1]>a-.06&&q[1]<b+.06)d=min(d,f(q[0],q[1],q[2]));hidden+=max(0,s-d)/s*[.34,.28,.22,.16][i];}return 1-.62*clamp(hidden);};
const materials={
 skin:{name:'Student / Warm skin',roughness:.56,parts:[]},cloth:{name:'Student / Cotton and twill',roughness:.92,parts:[]},
 hair:{name:'Student / Short dark hair',roughness:.68,parts:[]},gloss:{name:'Student / Eyes, shoes and buckle',roughness:.24,parts:[]}
};
let counted=0;
function add(kind,name,solid,box,h,colour,bind,{size,error=.004,ao=1,weight=.35}){
 let {points,index}=net(solid,box,h);const normals=points.map(p=>slope(solid,p,h*.45)),colours=points.map((p,i)=>{const c=colour(...p),a=ao?mix(1,shade(p,normals[i]),ao):1;return [c[0]*a,c[1]*(a*.985+.015*a*a),c[2]*a*mix(.94,1,a)];});
 const P=new Float32Array(points.flat()),A=new Float32Array(points.length*6);points.forEach((p,i)=>{A.set(normals[i],i*6);A.set(colours[i],i*6+3);});
 const goal=min(index.length,size*3),[small]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index),P,3,A,6,[weight,weight,weight,.8,.8,.8],null,goal,error,['ErrorAbsolute']);
 const map=new Map(),part={position:[],normal:[],color:[],joints:[],weights:[],index:[]};
 for(const i of small){if(!map.has(i)){map.set(i,map.size);part.position.push(...points[i]);part.normal.push(...normals[i]);part.color.push(...colours[i].map(v=>clamp(v)),1);const w=bind(points[i]).slice(0,4),sum=w.reduce((a,b)=>a+b[1],0);for(let q=0;q<4;q++){part.joints.push(w[q]?slot[w[q][0]]:0);part.weights.push(w[q]?w[q][1]/sum:0);}}part.index.push(map.get(i));}
 materials[kind].parts.push(part);counted+=small.length/3;console.log(name.padEnd(9),(index.length/3|0)+' → '+small.length/3);
}
const W=.42;
add('skin','head',head,[[-.10,1.375,-.12],[.10,1.71,.12]],.0021,skinTone,bindHead,{size:6800,error:0.00108});
add('hair','hair',hair,[[-.105,1.50,-.135],[.105,1.735,.125]],.0024,(x,y,z)=>blend(HAIR,SHEEN,clamp(.35+.35*sin(Math.atan2(x,z+.03)*38+y*70))*step(1.60,1.70,y)*.5),only('head'),{size:6400,error:0.003});
add('hair','brows',brow,[[-.06,1.595,.05],[.06,1.63,.10]],.0011,()=>rgb('#33251d'),only('head'),{size:420,error:0.00108,ao:0});
add('gloss','eyes',(X,Y,Z)=>max(eyes(X,Y,Z),EYE[2]-.002-Z),[[-.05,HY-.022,.064],[.05,HY+.012,.088]],.00065,eyeColour,only('head'),{size:1000,error:0.00045,ao:.55});
add('skin','arms',arm,[[-W,.60,-.10],[W,1.34,.13]],.0036,skinTone,bindArm,{size:3500,error:0.0033});
add('skin','legs',leg,[[-.18,.16,-.12],[.18,.80,.12]],.0055,skinTone,bindLeg,{size:2200,error:0.0048});
add('cloth','shirt',shirt,[[-W,.93,-.15],[W,1.46,.15]],.0042,()=>WHITE,bindShirt,{size:4000,error:0.0042});
add('cloth','collar',collar,[[-.11,1.35,-.10],[.11,1.48,.11]],.0019,()=>WHITE,only('spine'),{size:2600,error:0.0005});
add('cloth','buttons',buttons,[[-.01,1.05,.08],[.01,1.36,.13]],.0013,flat('#d8d5ca'),only('spine'),{size:200,error:0.00108});
add('cloth','badge',badge,[[.055,1.245,.05],[.092,1.29,.14]],.0012,(x,y)=>{const e=max(abs(x-.073)-.0095,y-1.268-.0108,-(y-1.268)-.0125+abs(x-.073)*.7);return e>0?rgb('#b99643'):rgb('#1d4a33');},only('spine'),{size:260,error:0.00072});
add('cloth','shorts',shorts,[[-.20,.55,-.15],[.20,1,.14]],.0045,()=>GREEN,bindShorts,{size:3000,error:0.0045});
add('gloss','belt',belt,[[-.17,.94,-.13],[.17,.99,.12]],.0030,flat('#15130f'),only('pelvis'),{size:500,error:0.003});
add('gloss','buckle',buckle,[[-.03,.94,.085],[.03,.99,.11]],.0014,flat('#a9a79e'),only('pelvis'),{size:200,error:0.00072});
add('cloth','socks',sock,[[-.16,.055,-.09],[.16,.25,.09]],.0034,()=>rgb('#e4e2da'),bindLeg,{size:900,error:0.004});
add('gloss','shoes',shoe,[[-.17,.0,-.14],[.17,.13,.22]],.0032,flat('#191817'),p=>[['foot'+side(p[0]),1]],{size:1700,error:0.0027});
add('cloth','soles',sole,[[-.17,-.004,-.14],[.17,.03,.22]],.0034,flat('#262522'),p=>[['foot'+side(p[0]),1]],{size:450,error:0.003});

// --- file
const views=[],accessors=[],chunks=[];let length=0;
const push=(bytes,target)=>{const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad;}views.push({buffer:0,byteOffset:length,byteLength:bytes.length,...(target?{target}:{})});chunks.push(bytes);length+=bytes.length;return views.length-1;};
const store=(array,type,componentType,{target=34962,normalized,range}={})=>{const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],a={bufferView:push(Buffer.from(array.buffer,array.byteOffset,array.byteLength),target),componentType,count:array.length/size,type};if(normalized)a.normalized=true;if(range){a.min=[0,1,2].map(k=>{let m=1e9;for(let i=k;i<array.length;i+=3)m=min(m,array[i]);return m;});a.max=[0,1,2].map(k=>{let m=-1e9;for(let i=k;i<array.length;i+=3)m=max(m,array[i]);return m;});}accessors.push(a);return accessors.length-1;};
const copied=new Map(),copy=i=>{if(!copied.has(i)){const a=was.accessors[i],v=was.bufferViews[a.bufferView],size={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type]*4,from=(v.byteOffset??0)+(a.byteOffset??0);if(v.byteStride&&v.byteStride!==size)throw new Error('Unexpected layout');const {byteOffset,...rest}=a;copied.set(i,accessors.push({...rest,bufferView:push(Buffer.from(blob.subarray(from,from+a.count*size)))})-1);}return copied.get(i);};
const meshes=[],list=[],names=[];
for(const {name,roughness,parts} of Object.values(materials)){
 const all={position:[],normal:[],color:[],joints:[],weights:[],index:[]};for(const p of parts){const base=all.position.length/3;for(const k of Object.keys(all))for(const v of p[k])all[k].push(k==='index'?v+base:v);}
 list.push({name:name.replace('Student / ',''),pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:roughness}});names.push(name);
 const bytes=all.weights.map(v=>Math.round(v*255));for(let i=0;i<bytes.length;i+=4)bytes[i]+=255-bytes[i]-bytes[i+1]-bytes[i+2]-bytes[i+3];
 meshes.push({name,primitives:[{attributes:{POSITION:store(new Float32Array(all.position),'VEC3',5126,{range:true}),NORMAL:store(new Float32Array(all.normal),'VEC3',5126),COLOR_0:store(new Uint16Array(all.color.map(v=>Math.round(v*65535))),'VEC4',5123,{normalized:true}),JOINTS_0:store(new Uint8Array(all.joints),'VEC4',5121),WEIGHTS_0:store(new Uint8Array(bytes),'VEC4',5121,{normalized:true})},indices:store(new Uint16Array(all.index),'SCALAR',5123,{target:34963}),material:list.length-1}]});
}
// Bones keep their numbers. The figure's meshes take the places after them.
const bones=joints.length,rig=was.nodes.findIndex(n=>n.name==='Student rig'),root=was.nodes.findIndex(n=>n.name==='root');
if(root>=bones||joints.some(j=>j>=bones))throw new Error('Unexpected skeleton order');
const out=was.nodes.slice(0,bones);meshes.forEach((m,i)=>out.push({name:m.name,mesh:i,skin:0}));out.push({...was.nodes[rig],children:[...meshes.map((_,i)=>bones+i),root]});
const doc={asset:{version:'2.0',generator:'scripts/build-student.mjs'},scene:0,scenes:[{name:'Student',nodes:[out.length-1]}],nodes:out,meshes,materials:list,
 skins:[{...was.skins[0],inverseBindMatrices:copy(was.skins[0].inverseBindMatrices)}],
 animations:was.animations.map(a=>({...a,samplers:a.samplers.map(s=>({...s,input:copy(s.input),output:copy(s.output)}))})),accessors,bufferViews:views};
delete doc.skins[0].skeleton;
const bin=Buffer.concat(chunks);doc.buffers=[{byteLength:bin.length}];
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const tail=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
const headBytes=Buffer.alloc(20);headBytes.write('glTF');headBytes.writeUInt32LE(2,4);headBytes.writeUInt32LE(28+json.length+tail.length,8);headBytes.writeUInt32LE(json.length,12);headBytes.write('JSON',16);
const mark=Buffer.alloc(8);mark.writeUInt32LE(tail.length);mark.write('BIN\0',4);
fs.writeFileSync(output,Buffer.concat([headBytes,json,mark,tail]));console.log(counted+' triangles, '+((28+json.length+tail.length)/1024|0)+' kB, '+meshes.length+' materials');
