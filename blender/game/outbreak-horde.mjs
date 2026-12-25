/** Undead figures: original geometry, posed joint by joint and drawn in one batch per part. */
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {groundShadow} from './ground-shadow.mjs';
import {undead} from './outbreak-rules.mjs';

const skin=0x93a57c,flesh=0x7d3f3a,bone=0xd0c8a6,cloth=0x77736a,cloth2=0x8a7a5c,trouser=0x4b5058,dark=0x12100f;
const wobble=(x,y,z,k)=>Math.sin(x*k+1.7)*Math.sin(y*k*1.13+.4)*Math.sin(z*k*.93+2.2);
function piece(geometry,color,{at=[0,0,0],turn=[0,0,0],size=[1,1,1],rough=.012,shade=.22}={}){
 const g=geometry.index?geometry:mergeVertices(geometry);g.deleteAttribute('uv');
 g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...size)));
 const p=g.attributes.position,n=g.attributes.normal,base=new THREE.Color(color),c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=wobble(x,y,z,17);
  p.setXYZ(i,x+n.getX(i)*w*rough,y+n.getY(i)*w*rough,z+n.getZ(i)*w*rough);
  const stain=1-shade*(.5+.5*wobble(x+3,y,z-2,11))-.1*wobble(x,y,z,41);
  c.set([base.r*stain,base.g*stain,base.b*stain],i*3);
 }
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g.toNonIndexed();
}
// Phones use rounder shapes with fewer sides.
let detail=1;const sides=n=>Math.max(5,Math.round(n*detail));
const ball=(r,w=14,h=10)=>new THREE.SphereGeometry(r,sides(w),sides(h)),limb=(r,l)=>new THREE.CapsuleGeometry(r,l,detail<1?2:4,sides(10));
/** Torn hem: an open sleeve whose lower edge is ragged. */
function rag(top,bottom,height,color,options){
 const g=new THREE.CylinderGeometry(top,bottom,height,16,3,true),p=g.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)<-height*.45){const a=Math.atan2(p.getZ(i),p.getX(i));p.setY(i,p.getY(i)+height*.2*(Math.sin(a*5)+.6*Math.sin(a*9+1)));}
 return piece(g,color,{rough:.02,...options});
}
const parts={
 torso:()=>[
  piece(ball(.2),skin,{at:[0,.44,0],size:[1.12,1.08,.78],rough:.02}),piece(limb(.135,.2),skin,{at:[0,.15,.01],size:[1.05,1,.85]}),
  piece(ball(.165),trouser,{at:[0,-.02,0],size:[1.06,.72,.9]}),
  rag(.215,.25,.52,cloth,{at:[0,.36,0],size:[1.08,1,.82]}),rag(.17,.2,.2,cloth2,{at:[0,.02,0],size:[1.05,1,.9]}),
  // An open wound shows the ribs through the jacket.
  piece(ball(.115),flesh,{at:[.075,.36,.125],size:[1,1.25,.62],rough:.03}),
  ...[0,1,2].map(i=>piece(new THREE.TorusGeometry(.085,.013,5,10,Math.PI*1.1),bone,{at:[.075,.3+i*.062,.142],turn:[.5,0,-.15],size:[1,.55,1],rough:.002})),
  ...[-1,1].map(s=>piece(ball(.09),cloth,{at:[s*.225,.56,0],size:[1,.86,.95]})),
  piece(limb(.062,.09),skin,{at:[0,.67,.02],turn:[.28,0,0]}),
  piece(ball(.05,8,6),0x64784a,{at:[-.12,.6,-.12],rough:.03}),piece(ball(.035,8,6),0x64784a,{at:[-.17,.52,-.13],rough:.03}),
 ],
 head:()=>[
  piece(ball(.128,16,12),skin,{at:[0,.13,.01],size:[.95,1.16,1.08],rough:.01}),
  piece(ball(.082,12,8),skin,{at:[0,.035,.065],size:[.95,.62,1.02]}),
  piece(limb(.022,.12),skin,{at:[0,.17,.122],turn:[0,0,Math.PI/2],rough:.004}),
  ...[-1,1].map(s=>piece(ball(.034,10,8),dark,{at:[s*.05,.14,.118],size:[1.1,.9,.7],rough:0})),
  ...[-1,1].map(s=>piece(ball(.034,8,6),skin,{at:[s*.072,.095,.092],size:[1,.75,.8]})),
  piece(ball(.02,8,6),dark,{at:[0,.095,.142],size:[.8,1.2,.6],rough:0}),
  piece(ball(.05,12,8),dark,{at:[0,.04,.122],size:[1,.62,.6],rough:0}),
  ...[-2,-1,0,1,2].flatMap(i=>[piece(new THREE.ConeGeometry(.007,.022,4),bone,{at:[i*.016,.061,.148-Math.abs(i)*.004],turn:[Math.PI,0,0],rough:0}),piece(new THREE.ConeGeometry(.007,.02,4),bone,{at:[i*.016+.004,.019,.142-Math.abs(i)*.004],rough:0})]),
  piece(ball(.06,10,8),flesh,{at:[-.075,.22,.02],size:[.8,.75,1],rough:.02}),
  ...[-1,1].map(s=>piece(ball(.03,8,6),skin,{at:[s*.124,.12,0],size:[.45,1.2,.8]})),
  ...[0,1,2,3,4,5].map(i=>piece(new THREE.ConeGeometry(.03,.11,5),0x211d19,{at:[.09*Math.cos(i*1.1-.6),.235,-.03+.06*Math.sin(i*1.9)],turn:[-.9,i,.4],rough:.01})),
 ],
 eyes:()=>[-1,1].map(s=>piece(ball(.0165,8,6),0xffffff,{at:[s*.05,.14,.137],rough:0,shade:0})),
 arm:()=>[
  piece(limb(.05,.2),skin,{at:[0,-.14,0]}),rag(.068,.078,.24,cloth,{at:[0,-.1,0]}),
  piece(limb(.04,.2),skin,{at:[0,-.39,.03],turn:[-.2,0,0],rough:.014}),piece(ball(.034,8,6),flesh,{at:[.02,-.36,.05],size:[1,1.5,.7]}),
  piece(ball(.045,10,8),skin,{at:[0,-.55,.06],size:[.95,1.1,.6]}),
  ...[-1.5,-.5,.5,1.5].map(i=>piece(limb(.011,.07),i>1?bone:skin,{at:[i*.02,-.63,.085],turn:[-.5,0,i*.1],rough:.003})),
  piece(limb(.012,.05),skin,{at:[.05,-.56,.085],turn:[-.5,0,.7],rough:.003}),
 ],
 /** Swollen growths on the ones that spit and burst. */
 sac:()=>[[0,.24,.15,.13],[-.13,.4,.13,.085],[.14,.42,.12,.075],[-.09,.1,.14,.08],[.12,.13,.13,.07],[0,.56,.12,.06],[-.1,.46,-.16,.1],[.11,.34,-.17,.085]].map(([x,y,z,r])=>piece(ball(r,10,8),0xd8ff7a,{at:[x,y,z],rough:.02,shade:.5})),
 helmet:()=>[piece(new THREE.SphereGeometry(.165,16,9,0,Math.PI*2,0,Math.PI*.56),0x26343c,{at:[0,.155,-.005],size:[1,1.12,1.14],rough:.003,shade:.12}),piece(new THREE.TorusGeometry(.16,.014,6,20),0x141b1f,{at:[0,.13,0],turn:[Math.PI/2,0,0],size:[1,1.14,1],rough:0}),piece(new THREE.BoxGeometry(.2,.05,.02),0x8fb0b8,{at:[0,.2,.17],turn:[-.3,0,0],rough:0,shade:.1})],
 vest:()=>[piece(new THREE.CylinderGeometry(.25,.255,.4,14,2,true),0x26343c,{at:[0,.36,0],size:[1.08,1,.86],rough:.006,shade:.14}),...[-1,1].map(s=>piece(new THREE.BoxGeometry(.075,.2,.44),0x1b262c,{at:[s*.13,.56,0],turn:[0,0,s*-.12],rough:.004})),...[-.1,.02,.14].map(x=>piece(new THREE.BoxGeometry(.085,.1,.05),0x1b262c,{at:[x,.24,.225],rough:.004})),piece(new THREE.BoxGeometry(.18,.05,.012),0xd9d6c0,{at:[0,.47,.222],rough:0,shade:.1})],
 thigh:()=>[piece(limb(.078,.28),trouser,{at:[0,-.21,0]})],
 shin:()=>[piece(limb(.05,.28),skin,{at:[0,-.2,0]}),rag(.074,.082,.3,trouser,{at:[0,-.12,0]}),piece(ball(.062,10,8),0x1c1917,{at:[0,-.43,.055],size:[.85,.62,1.75]})],
};
export const hordeParts=Object.keys(parts);

/** Build, colour and posture of each kind. `wide` swells the trunk. */
const looks={
 walker:{tint:[1,1,1]},runner:{tint:[1,1,1]},brute:{tint:[1,.72,.66]},crawler:{tint:[1.08,.9,.82]},
 spitter:{tint:[.78,1.12,.62],sac:.72},burster:{tint:[1.18,1.06,.6],sac:1.25,wide:1.42},screamer:{tint:[1.32,1.3,1.42],wide:.82},
 guard:{tint:[.86,.95,1.02],armour:true},titan:{tint:[1.05,.6,.52],wide:1.28,sac:.8},
};
/** Clothes colours, as multiples of the grey cloth on the model. */
const shirts=[[1,1,1],[2.7,2.65,2.45],[.75,1.05,1.75],[1.7,.55,.5],[.95,1.15,.6],[2.1,1.6,.75],[.42,.44,.5],[1.35,1.9,2.4]],trousers=[[1,1,1],[.45,.6,1.15],[2.3,1.85,1.15],[.42,.4,.4],[1.35,1.05,.72]],uniform=[[.8,1.05,1.5],[.4,.42,.5]];
export const fallTime=.72;
const lieTime=2.05,riseTime=1.05;
/** How a body comes to rest. Chosen once at death, so no two in a pile lie alike. */
function resting(a){
 const pick=k=>{const v=Math.sin(a.phase*k+k)*4375.85;return v-Math.floor(v);},back=a.fallSide>0,near=.25+pick(17.9)*.75,wide=.5+pick(19.3)*1.9;
 return {at:a.diedAt,twist:(pick(3.1)-.5)*1.3,roll:(pick(5.3)-.5)*.34,curl:(pick(7.7)-.35)*.3,neck:(pick(9.1)<.5?-1:1)*(.45+pick(11.3)*.6),nod:pick(13.7)*.3-.1,
  // Arms spread in the plane of the floor, one often thrown wide and the other close to the body.
  arms:pick(23.1)<.5?[near,wide]:[wide,near],legs:[.05+pick(29.3)*.3,.05+pick(31.7)*.3],
  // On its back a knee may stay up. Face down the legs lie flat.
  knee:back&&pick(37.1)<.55?.35+pick(41.9)*.5:0,bent:pick(43.7)<.5?0:1};
}
export function createHorde(capacity=40,{light=false}={}){
 detail=light?.64:1;
 const root=new THREE.Group();root.name='Campus undead';
 const body=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,side:THREE.DoubleSide});
 // A little sky light along the silhouette keeps the figures readable against dark rooms.
 const lit=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float rim=pow(1.0-abs(dot(normalize(vViewPosition),normal)),3.0);
  outgoingLight+=vec3(0.30,0.36,0.34)*rim*0.42+diffuseColor.rgb*0.05;
  #include <opaque_fragment>`);};
 body.onBeforeCompile=lit;body.customProgramCacheKey=()=>'undead-rim-v2';
 // On sculpted parts the colour's fourth number says what to dye: 0 the shirt, a half the trousers, 1 nothing.
 const dressed=body.clone();dressed.customProgramCacheKey=()=>'undead-dyed-v3';
 dressed.onBeforeCompile=shader=>{lit(shader);shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 shirtDye;attribute vec3 trouserDye;attribute vec2 form;varying float vSide;')
  // form.x mirrors a figure so its wounds change sides. form.y closes the open chest under torn cloth.
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 vSide=form.x;
 float mend=form.y*step(0.9,color.a)*step(0.05,position.z)*step(length((position.xy-vec2(0.085,0.35))/vec2(0.13,0.15)),1.0);
 objectNormal=mix(objectNormal,normalize(vec3(position.x*1.6,0.1,0.85)),mend);objectNormal.x*=form.x;`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.z=mix(transformed.z,0.128*sqrt(max(0.0,1.0-pow(position.x/0.235,2.0))),mend);transformed.x*=form.x;`)
  .replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb*=color.a<0.25?shirtDye:color.a<0.75?trouserDye:vec3(1.0);vColor.a=1.0;\n if(form.y>0.5&&color.a>0.9&&position.z>0.05&&length((position.xy-vec2(0.085,0.35))/vec2(0.13,0.15))<1.0)vColor.rgb=vec3(0.13,0.12,0.105)*shirtDye;');
  // Mirroring turns every face around, so the lighting has to be told which way is out.
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSide;')
   .replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing','(gl_FrontFacing==(vSide>0.0))'));};
 const glow=new THREE.MeshBasicMaterial({color:0xffb43c,toneMapped:false}),ooze=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,emissive:0x7fae1e,emissiveIntensity:.75});
 // The sculpted growths already follow the trunk, so they need far less resizing.
 const batches={};let grown=false;
 for(const [name,make] of Object.entries(parts)){
  const list=make(),pair=['arm','thigh','shin'].includes(name);
  const geometry=mergeVertices(mergeGeometries(list));for(const g of list)g.dispose();
  const mesh=new THREE.InstancedMesh(geometry,name==='eyes'?glow:name==='sac'?ooze:body,capacity*(pair?2:1));
  mesh.name='Undead / '+name;mesh.userData.movingShadow=name!=='eyes';mesh.receiveShadow=name!=='eyes';mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if(name!=='eyes'){mesh.setColorAt(0,new THREE.Color(1,1,1));mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);}
  root.add(mesh);batches[name]=mesh;
 }
 const source=groundShadow(),shadow=new THREE.InstancedMesh(source.geometry,source.material,capacity);
 source.updateMatrix();shadow.frustumCulled=false;shadow.count=0;root.add(shadow);

 const m={base:new THREE.Matrix4(),torso:new THREE.Matrix4(),joint:new THREE.Matrix4(),out:new THREE.Matrix4(),leg:new THREE.Matrix4()};
 const q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s=new THREE.Vector3(),tint=new THREE.Color();
 const local=(target,x,y,z,rx=0,ry=0,rz=0,k=1)=>target.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.setScalar(k));
 const ease=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));

 /** Pose every actor and remember where its head is, for aiming. */
 function draw(actors,time){
  let n=0,sacs=0,helmets=0,vests=0;
  for(const a of actors){
   if(n>=capacity)break;
   const kind=undead[a.kind],dead=a.diedAt!==undefined,since=dead?time-a.diedAt:0;
   const rise=ease(clamp((time-a.bornAt)/riseTime)),fall=dead&&a.kind!=='crawler'?clamp((since-.08)/(fallTime-.08))**2.1:0;
   const lie=dead?a.lie?.at===a.diedAt?a.lie:a.lie=resting(a):null,settle=dead?ease(clamp(since/(fallTime*1.15))):0,rest=(from,to)=>dead?from+(to-from)*settle:from;
   // The legs give way first, then the body follows and rocks once as it lands.
   const buckle=dead&&a.kind!=='crawler'?Math.sin(clamp(since/fallTime)*Math.PI)*.8*(1-fall):0,rock=dead?Math.sin(clamp((since-fallTime)/.24)*Math.PI)*.05+(a.toss??0)*Math.sin(clamp(since/fallTime)*Math.PI):0;
   const look=looks[a.kind],crawl=a.kind==='crawler',girth=a.girth??=kind.heavy||look.sac||look.wide?1:.93+(a.phase*733%1)*.17,wide=(look.wide??1)*girth,scream=clamp(1-Math.abs(time-(a.screamAt??-9)-.6)/.6);
   const run=a.kind==='runner'||a.fury>time||a.rush&&!crawl&&!kind.heavy,g=a.gait,stride=run?.85:.42,swing=Math.sin(g)*stride;
   const stagger=clamp(1-(time-a.hitAt)/.28),strike=a.strike===undefined?0:Math.sin(clamp((time-a.strike)/(kind.windup*1.5))*Math.PI);
   const sink=dead?clamp((since-fallTime-lieTime*.6)/(lieTime*.4))*.5:0;
   const y=a.y-(1-rise)*1.85*a.scale-sink;
   local(m.base,a.x,y+((a.fallSide<0?.12:.1)*fall+rock)*a.scale,a.z,-fall*Math.PI/2*a.fallSide,a.angle+(lie?lie.twist*settle:0),0,a.scale);
   const bob=Math.abs(Math.cos(g))*.03*(dead?0:1),hips=crawl?.24-settle*.1:rest(.92-(run?.07:.02)+bob,.92)-(1-Math.cos(buckle))*.9;
   const lean=crawl?1.22+strike*-.3:(run?.42:.16)+strike*.22-stagger*.4-scream*.45,roll=Math.sin(g)*(run?.05:.09)+a.lurch;
   m.torso.multiplyMatrices(m.base,local(m.joint,0,hips,0,rest(lean,crawl?1.5:lie?.curl)+buckle*.25*(lie?-lie.curl*3:0),rest(Math.sin(g)*.12,lie?.roll),rest(roll,lie?.roll)));
   const outfit=a.outfit??=a.kind==='guard'?uniform:[shirts[Math.floor(a.phase*997)%shirts.length],trousers[Math.floor(a.phase*4999)%trousers.length]];
   // Growths are modelled for one side, so those figures are never mirrored.
   const side=look.sac||a.phase*311%1<.5?1:-1,mended=!look.sac&&a.phase*1709%1<.45?1:0;
   const flash=stagger*1.6;
   const fury=a.fury>time?.35:0;tint.setRGB(a.tone*look.tint[0]+flash+fury,a.tone*look.tint[1]+flash,a.tone*look.tint[2]+flash);
   if(a.stunned)tint.setRGB(.62,1.25,1.7);
   const put=(name,index,matrix)=>{batches[name].setMatrixAt(index,matrix);if(batches[name].instanceColor)batches[name].setColorAt(index,tint);const {shirtDye,trouserDye}=batches[name].geometry.attributes;if(shirtDye){shirtDye.setXYZ(index,...outfit[0]);trouserDye.setXYZ(index,...outfit[1]);const trunk=name==='torso';batches[name].geometry.attributes.form.setXY(index,trunk||name==='head'?side:1,trunk?mended:0);}};
   m.out.copy(m.torso).scale(s.set(wide,1+(wide-1)*.25,wide));put('torso',n,m.out);
   if(look.sac){const swell=a.kind==='burster'?1+.05*Math.sin(time*5+a.phase)+(dead?clamp(since*8)*.4:0):1;m.leg.copy(m.out).scale(s.setScalar((grown?.86+look.sac*.115:look.sac/wide*1.12)*swell));put('sac',sacs++,m.leg);}
   if(look.armour)put('vest',vests++,m.out);
   m.out.multiplyMatrices(m.torso,local(m.joint,0,.72,.055,rest(-lean*.75-stagger*.35-scream*.35,crawl?-.2:lie?.nod),rest(Math.sin(g*.5+a.phase)*.16,lie?.neck),rest(a.lurch*2.2+Math.sin(g*.7)*.07,0)));
   if(a.headless){m.out.scale(s.setScalar(.001));}
   put('head',n,m.out);if(a.helmet&&!a.headless)put('helmet',helmets++,m.out);
   const pupil=dead?.001:1;m.leg.copy(m.out).scale(s.setScalar(pupil));batches.eyes.setMatrixAt(n,m.leg);
   (a.head??=new THREE.Vector3()).set(0,.125,.02).applyMatrix4(m.out);
   for(const [i,side] of [[0,-1],[1,1]]){
    const reach=run?-.75+Math.sin(g+side)*.75:-1.25+Math.sin(g*.5+side+a.phase)*.14+(side>0?.28:0);
    const angle=crawl?-2.2+Math.sin(g*.8+(side>0?Math.PI:0))*.55-strike*.5:scream>0?-1.3-scream*1.5:reach*rise-strike*(side>0?1.15:.9)-(1-rise)*2.7;
    m.out.multiplyMatrices(m.torso,local(m.joint,side*.245*wide**.8,.57,.02,rest(crawl?angle:angle-lean*.6,crawl?-2.7:a.fallSide*.06),0,side*rest(.1+scream*.5,crawl?.35:lie?.arms[i])));put('arm',n*2+i,m.out);
    const leg=side*swing,drag=!run&&side===a.limp?.45:1;
    m.leg.multiplyMatrices(m.base,local(m.joint,side*.095,hips,0,crawl?1.42+leg*.25+settle*.1:rest(-leg*drag-(run?.2:.06),lie?.bent===i?-lie.knee:0)-buckle,0,side*(crawl?.16:rest(.03,lie?.legs[i]))));put('thigh',n*2+i,m.leg);
    m.out.multiplyMatrices(m.leg,local(m.joint,0,-.44,0,rest(.14+(crawl?.1:0)+Math.max(0,leg)*(run?1.25:.7)*drag+(run?.3:0),lie?.bent===i?.05+lie.knee*1.8:.05)+buckle*1.9));put('shin',n*2+i,m.out);
   }
   // The shadow follows the trunk down and lengthens under a fallen body.
   v.set(0,.12*fall,0).applyMatrix4(m.torso);const sx=v.x,sz=v.z;
   local(m.out,sx,a.y+.021,sz,-Math.PI/2,0,a.angle+(lie?lie.twist*settle:0)-Math.PI/2,Math.max(.001,rise*(1-sink*2))*a.scale);m.out.scale(s.set(1+.6*fall,1+.1*fall,1));shadow.setMatrixAt(n,m.out);
   n++;
  }
  for(const [name,mesh] of Object.entries(batches)){mesh.count=name==='sac'?sacs:name==='helmet'?helmets:name==='vest'?vests:n*(['arm','thigh','shin'].includes(name)?2:1);mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   const {shirtDye,trouserDye,form}=mesh.geometry.attributes;if(shirtDye)shirtDye.needsUpdate=trouserDye.needsUpdate=form.needsUpdate=true;}
  shadow.count=n;shadow.instanceMatrix.needsUpdate=true;
 }
 function spawn(kind,x,y,z,time,random){
  const rule=undead[kind];
  return {kind,helmet:kind==='guard',x,y,z,angle:random()*Math.PI*2,health:rule.health,scale:rule.scale*(.96+random()*.09),speed:rule.speed*(.88+random()*.24),
   tone:.78+random()*.4,phase:random()*6,lurch:(random()-.5)*.22,limp:random()<.5?-1:1,gait:random()*6,fallSide:random()<.7?1:-1,bornAt:time,hitAt:-9};
 }
 /** Swap the simple shapes for the sculpted parts. A part that is missing keeps its simple shape. */
 function dress(asset){
  for(const [name,mesh] of Object.entries(batches)){
   const part=asset.getObjectByName(name+(light?'-light':''))?.geometry;if(!part?.attributes.color)continue;
   if(name==='sac'){grown=true;ooze.emissiveIntensity=.3;}
   mesh.geometry.dispose();mesh.geometry=part;
   if(mesh.material!==body)continue;
   for(const dye of ['shirtDye','trouserDye'])part.setAttribute(dye,new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3).fill(1),3).setUsage(THREE.DynamicDrawUsage));
   part.setAttribute('form',new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*2).fill(1),2).setUsage(THREE.DynamicDrawUsage));
   mesh.material=dressed;
  }
 }
 return {root,dress,draw,spawn,ready:(a,time)=>time-a.bornAt>=riseTime*.85,expired:(a,time)=>a.diedAt!==undefined&&time-a.diedAt>fallTime+lieTime,
  dispose(){for(const mesh of [...Object.values(batches),shadow]){mesh.geometry.dispose();mesh.dispose();}body.dispose();dressed.dispose();glow.dispose();ooze.dispose();source.material.map.dispose();source.material.dispose();}};
}
/** Distance along a unit ray to an actor, and whether it met the head. Null when it misses. */
export function rayToUndead(origin,direction,a,ease=1){
 const sphere=(cx,cy,cz,r)=>{
  const x=cx-origin.x,y=cy-origin.y,z=cz-origin.z,b=x*direction.x+y*direction.y+z*direction.z;
  const d=r*r-(x*x+y*y+z*z-b*b);return b>0&&d>=0?Math.max(0,b-Math.sqrt(d)):null;
 };
 const k=a.scale,h=a.head;
 const head=h&&!a.headless?sphere(h.x,h.y,h.z,.165*k*ease):null;
 let trunk=null;
 // Stacked spheres follow the leaning body closely enough for a moving target.
 for(const [t,r] of [[.12,.19],[.3,.21],[.48,.24],[.66,.27],[.82,.26]]){
  const x=h?a.x+(h.x-a.x)*t:a.x,z=h?a.z+(h.z-a.z)*t:a.z,y=a.y+(h?(h.y-a.y)*t:1.7*k*t);
  const d=sphere(x,y,z,r*k*ease);if(d!==null&&(trunk===null||d<trunk))trunk=d;
 }
 if(head===null&&trunk===null)return null;
 return head!==null&&(trunk===null||head<=trunk+.12)?{distance:head,head:true}:{distance:trunk,head:false};
}
