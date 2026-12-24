/** Undead figures: original geometry, posed joint by joint and drawn in one batch per part. */
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {groundShadow} from './ground-shadow.mjs';
import {undead} from './outbreak-rules.mjs';

const skin=0x71805f,flesh=0x5a3b38,bone=0xb9b190,cloth=0x3c3a35,cloth2=0x4a4335,trouser=0x2b2d30,dark=0x12100f;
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
const ball=(r,w=14,h=10)=>new THREE.SphereGeometry(r,w,h),limb=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10);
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
 thigh:()=>[piece(limb(.078,.28),trouser,{at:[0,-.21,0]})],
 shin:()=>[piece(limb(.05,.28),skin,{at:[0,-.2,0]}),rag(.074,.082,.3,trouser,{at:[0,-.12,0]}),piece(ball(.062,10,8),0x1c1917,{at:[0,-.43,.055],size:[.85,.62,1.75]})],
};
export const hordeParts=Object.keys(parts);

const fallTime=.55,lieTime=2.2,riseTime=1.05;
export function createHorde(capacity=40){
 const root=new THREE.Group();root.name='Campus undead';
 const body=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,side:THREE.DoubleSide});
 const glow=new THREE.MeshBasicMaterial({color:0xffb43c,toneMapped:false});
 const batches={};
 for(const [name,make] of Object.entries(parts)){
  const list=make(),pair=['arm','thigh','shin'].includes(name);
  const geometry=mergeVertices(mergeGeometries(list));for(const g of list)g.dispose();
  const mesh=new THREE.InstancedMesh(geometry,name==='eyes'?glow:body,capacity*(pair?2:1));
  mesh.name='Undead / '+name;mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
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
  let n=0;
  for(const a of actors){
   if(n>=capacity)break;
   const kind=undead[a.kind],dead=a.diedAt!==undefined,since=dead?time-a.diedAt:0;
   const rise=ease(clamp((time-a.bornAt)/riseTime)),fall=dead?clamp(since/fallTime)**1.7:0;
   const run=a.kind==='runner',g=a.gait,stride=dead?.1:run?.85:.42,swing=Math.sin(g)*stride;
   const stagger=clamp(1-(time-a.hitAt)/.28),strike=a.strike===undefined?0:Math.sin(clamp((time-a.strike)/(kind.windup*1.5))*Math.PI);
   const sink=dead?clamp((since-fallTime-lieTime*.6)/(lieTime*.4))*.5:0;
   const y=a.y-(1-rise)*1.85*a.scale-sink;
   local(m.base,a.x,y+(fall>.6?.1*a.scale:0),a.z,-fall*Math.PI/2*a.fallSide,a.angle,fall*a.phase*.05,a.scale);
   if(a.fallSide<0)local(m.base,a.x,y+.12*fall*a.scale,a.z,fall*Math.PI/2,a.angle,0,a.scale);
   const bob=Math.abs(Math.cos(g))*.03*(dead?0:1),hips=.92-(run?.07:.02)+bob;
   const lean=(run?.42:.16)+strike*.22-stagger*.4,roll=Math.sin(g)*(run?.05:.09)+a.lurch;
   m.torso.multiplyMatrices(m.base,local(m.joint,0,hips,0,dead?0:lean,Math.sin(g)*.12,roll));
   const flash=stagger*1.6;
   tint.setRGB(a.tone+flash,a.tone*(a.kind==='brute'?.72:1)+flash,a.tone*(a.kind==='brute'?.66:1)+flash);
   if(a.stunned)tint.setRGB(.62,1.25,1.7);
   const put=(name,index,matrix)=>{batches[name].setMatrixAt(index,matrix);if(batches[name].instanceColor)batches[name].setColorAt(index,tint);};
   put('torso',n,m.torso);
   m.out.multiplyMatrices(m.torso,local(m.joint,0,.72,.055,(dead?.3:-lean*.75)-stagger*.35,Math.sin(g*.5+a.phase)*.16,a.lurch*2.2+Math.sin(g*.7)*.07));
   if(a.headless){m.out.scale(s.setScalar(.001));}
   put('head',n,m.out);
   const pupil=dead?.001:1;m.leg.copy(m.out).scale(s.setScalar(pupil));batches.eyes.setMatrixAt(n,m.leg);
   (a.head??=new THREE.Vector3()).set(0,.125,.02).applyMatrix4(m.out);
   for(const [i,side] of [[0,-1],[1,1]]){
    const reach=run?-.75+Math.sin(g+side)*.75:-1.25+Math.sin(g*.5+side+a.phase)*.14+(side>0?.28:0);
    const angle=dead?-2.4+side*.4:reach*rise-strike*(side>0?1.15:.9)-(1-rise)*2.7;
    m.out.multiplyMatrices(m.torso,local(m.joint,side*.245,.57,.02,angle-lean*.6,0,side*(.1+fall*.7)));put('arm',n*2+i,m.out);
    const leg=side*swing,drag=!run&&side===a.limp?.45:1;
    m.leg.multiplyMatrices(m.base,local(m.joint,side*.095,hips,0,-leg*drag-(run?.2:.06),0,side*.03));put('thigh',n*2+i,m.leg);
    m.out.multiplyMatrices(m.leg,local(m.joint,0,-.44,0,.14+Math.max(0,leg)*(run?1.25:.7)*drag+(run?.3:0)));put('shin',n*2+i,m.out);
   }
   local(m.out,a.x+.02,a.y+.021,a.z+.02,-Math.PI/2,0,0,Math.max(.001,rise*(1-sink*2))*a.scale);shadow.setMatrixAt(n,m.out);
   n++;
  }
  for(const [name,mesh] of Object.entries(batches)){mesh.count=n*(['arm','thigh','shin'].includes(name)?2:1);mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  shadow.count=n;shadow.instanceMatrix.needsUpdate=true;
 }
 function spawn(kind,x,y,z,time,random){
  const rule=undead[kind];
  return {kind,x,y,z,angle:random()*Math.PI*2,health:rule.health,scale:rule.scale*(.96+random()*.09),speed:rule.speed*(.88+random()*.24),
   tone:.78+random()*.4,phase:random()*6,lurch:(random()-.5)*.22,limp:random()<.5?-1:1,gait:random()*6,fallSide:random()<.7?1:-1,bornAt:time,hitAt:-9};
 }
 return {root,draw,spawn,ready:(a,time)=>time-a.bornAt>=riseTime*.85,expired:(a,time)=>a.diedAt!==undefined&&time-a.diedAt>fallTime+lieTime,
  dispose(){for(const mesh of [...Object.values(batches),shadow]){mesh.geometry.dispose();mesh.dispose();}body.dispose();glow.dispose();source.material.map.dispose();source.material.dispose();}};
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
