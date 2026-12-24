/** First-person weapons, gloves and shot effects. Original sci-fi designs, not real firearms. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {disposeObject} from './campus-resources.mjs';
import {weapons} from './outbreak-rules.mjs';

const lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
function kit(transparent=true){
 const make=(name,color,roughness,metalness,extra={})=>new THREE.MeshStandardMaterial({name:'Blaster / '+name,color,roughness,metalness,transparent,...extra});
 return {
  shell:make('ceramic shell',0xd9d6c8,.42,.05),frame:make('dark frame',0x20282a,.5,.55),accent:make('school green',0x1f5b45,.45,.15),
  steel:make('worn steel',0x7c8686,.32,.85),grip:make('rubber grip',0x15191a,.9,0),glove:make('glove',0x2c3430,.88,0),sleeve:make('sleeve',0x5b5f46,.95,0),
  cell:make('charge cell',0x1c3a35,.3,0,{emissive:0x4dffc4,emissiveIntensity:1.5}),hot:make('scatter cell',0x3a2a14,.3,0,{emissive:0xffa03c,emissiveIntensity:1.5}),
  rust:make('orange shell',0xb4552a,.5,.2),arc:make('rail cell',0x16243a,.3,0,{emissive:0x5fb4ff,emissiveIntensity:1.5}),
 };
}
function builder(group){
 const add=(geometry,material,x,y,z,rx=0,ry=0,rz=0,parent=group)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.frustumCulled=false;mesh.renderOrder=1001;parent.add(mesh);return mesh;
 };
 return {add,box:(w,h,d,m,x,y,z,o={})=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*(o.r??.22)),m,x,y,z,o.rx,o.ry,o.rz,o.in),
  tube:(r,l,m,x,y,z,o={})=>add(new THREE.CylinderGeometry(r,o.r2??r,l,o.n??18),m,x,y,z,o.rx??Math.PI/2,o.ry,o.rz,o.in)};
}
function hand(b,m,parent,x,y,z,mirror=1){
 const g=new THREE.Group();g.userData.hand=mirror;g.position.set(x,y,z);parent.add(g);
 b.box(.062,.07,.085,m.glove,0,0,0,{r:.42,in:g});
 for(let i=0;i<4;i++)b.box(.05,.019,.022,m.glove,-.018*mirror,.026-i*.0185,-.046,{r:.45,ry:.35*mirror,in:g});
 b.box(.021,.022,.062,m.glove,-.03*mirror,.034,-.012,{r:.45,ry:-.2*mirror,in:g});
 b.tube(.034,.05,m.grip,.004*mirror,-.012,.058,{rx:Math.PI/2-.28,in:g});
 b.tube(.041,.3,m.sleeve,.022*mirror,-.062,.215,{rx:Math.PI/2-.3,ry:0,rz:-.1*mirror,r2:.056,in:g});
 return g;
}
function rifle(m){
 const g=new THREE.Group(),b=builder(g);
 b.box(.056,.074,.27,m.shell,0,0,.02);b.box(.047,.05,.2,m.frame,0,-.008,-.19);b.box(.06,.02,.3,m.accent,0,.034,.0);
 b.tube(.0165,.2,m.steel,0,.002,-.355);b.tube(.025,.06,m.frame,0,.002,-.445);b.tube(.021,.018,m.cell,0,.002,-.41);
 for(let i=0;i<5;i++)b.box(.06,.05,.007,m.steel,0,-.004,-.13-i*.03);
 b.box(.012,.022,.16,m.cell,.031,.006,.02);b.box(.012,.022,.16,m.cell,-.031,.006,.02);
 b.box(.036,.105,.05,m.grip,0,-.078,.085,{rx:.32});b.box(.045,.07,.17,m.frame,0,-.018,.23);b.box(.05,.1,.03,m.grip,0,-.03,.32);
 // Holographic sight: ring, posts and a dot at eye height.
 b.box(.034,.012,.07,m.frame,0,.05,.03);b.add(new THREE.TorusGeometry(.0235,.0032,8,28),m.frame,0,.083,.01);
 const magazine=new THREE.Group();g.add(magazine);b.box(.034,.12,.056,m.frame,0,-.09,-.045,{rx:-.14,in:magazine});b.box(.037,.05,.03,m.cell,0,-.085,-.047,{rx:-.14,in:magazine});
 hand(b,m,g,.006,-.082,.09,1);const support=hand(b,m,g,-.006,-.05,-.19,-1);
 g.userData={magazine,support,sight:.083,muzzle:-.48};return g;
}
function scatter(m){
 const g=new THREE.Group(),b=builder(g);
 b.box(.07,.085,.22,m.frame,0,0,.05);b.box(.074,.03,.23,m.accent,0,.034,.05);
 for(const x of [-.021,.021]){b.tube(.0215,.34,m.steel,x,.012,-.2);b.tube(.0255,.03,m.frame,x,.012,-.365);b.tube(.017,.01,m.hot,x,.012,-.383);}
 b.box(.05,.02,.28,m.shell,0,-.018,-.17);
 const pump=new THREE.Group();g.add(pump);b.box(.068,.05,.13,m.grip,0,-.034,-.2,{in:pump});for(let i=0;i<4;i++)b.box(.071,.05,.008,m.frame,0,-.034,-.155-i*.03,{in:pump});
 for(let i=0;i<4;i++)b.tube(.0095,.05,m.hot,.041,-.012+.0,.13-i*.03,{rx:0});
 b.box(.036,.105,.05,m.grip,0,-.082,.1,{rx:.34});b.box(.048,.075,.19,m.shell,0,-.03,.25,{rx:-.08});b.box(.052,.1,.03,m.grip,0,-.045,.35);
 b.box(.008,.018,.01,m.hot,0,.045,-.345);b.box(.03,.014,.014,m.frame,0,.053,.1);
 hand(b,m,g,.006,-.086,.105,1);hand(b,m,pump,-.004,-.066,-.2,-1);
 g.userData={pump,sight:.066,muzzle:-.4};return g;
}

function repeater(m){
 const g=new THREE.Group(),b=builder(g);
 b.box(.09,.1,.24,m.frame,0,-.01,.08);b.box(.096,.03,.2,m.rust,0,.036,.08);b.tube(.062,.05,m.shell,0,-.005,-.06);
 const spin=new THREE.Group();spin.position.set(0,-.005,-.24);g.add(spin);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;b.tube(.0105,.34,m.steel,Math.cos(a)*.034,Math.sin(a)*.034,0,{in:spin,n:10});}
 for(const z of [-.12,.02,.13])b.tube(.05,.016,m.frame,0,0,z,{in:spin});b.tube(.014,.3,m.hot,0,0,0,{in:spin});
 b.tube(.058,.085,m.shell,0,-.115,.06,{rx:0,rz:Math.PI/2});b.tube(.045,.09,m.hot,0,-.115,.06,{rx:0,rz:Math.PI/2});
 b.box(.036,.1,.05,m.grip,0,-.085,.19,{rx:.3});b.box(.02,.02,.16,m.grip,0,.095,.04);for(const z of [-.03,.11])b.box(.018,.06,.018,m.frame,0,.068,z);
 hand(b,m,g,.006,-.088,.195,1);hand(b,m,g,-.03,-.075,-.05,-1);
 g.userData={spin,sight:.118,muzzle:-.43};return g;
}
function launcher(m){
 const g=new THREE.Group(),b=builder(g);
 b.tube(.046,.42,m.accent,0,.01,-.15);b.tube(.053,.035,m.frame,0,.01,-.36);b.tube(.036,.012,m.hot,0,.01,-.372);b.tube(.052,.03,m.rust,0,.01,-.22);
 const spin=new THREE.Group();spin.position.set(0,-.018,.06);g.add(spin);b.tube(.066,.13,m.frame,0,0,0,{in:spin});
 for(let i=0;i<5;i++){const a=i*Math.PI*.4;b.tube(.019,.136,m.hot,Math.cos(a)*.042,Math.sin(a)*.042,0,{in:spin,n:12});}
 b.box(.05,.06,.12,m.shell,0,0,.18);b.box(.036,.105,.05,m.grip,0,-.09,.17,{rx:.32});b.box(.045,.07,.16,m.grip,0,-.02,.3);
 b.box(.014,.05,.012,m.frame,0,.075,-.3);b.box(.032,.03,.012,m.frame,0,.075,.12);
 hand(b,m,g,.006,-.094,.175,1);hand(b,m,g,-.006,-.055,-.17,-1);
 g.userData={spin,step:true,sight:.1,muzzle:-.38};return g;
}
function railgun(m){
 const g=new THREE.Group(),b=builder(g);
 b.box(.052,.07,.3,m.shell,0,-.004,.06);b.box(.056,.018,.32,m.accent,0,.032,.05);
 for(const y of [-.016,.022])b.box(.022,.014,.46,m.steel,0,y,-.3);for(let i=0;i<6;i++)b.box(.036,.054,.012,m.frame,0,.003,-.13-i*.07);
 b.box(.008,.012,.44,m.arc,0,.003,-.3);for(const x of [-.028,.028])b.box(.008,.018,.2,m.arc,x,.002,.06);
 b.tube(.024,.17,m.frame,0,.078,.02);b.tube(.027,.02,m.steel,0,.078,-.065);b.tube(.027,.02,m.steel,0,.078,.105);b.box(.016,.03,.05,m.frame,0,.052,.02);
 const magazine=new THREE.Group();g.add(magazine);b.box(.036,.07,.07,m.frame,0,-.06,-.02,{in:magazine});b.box(.039,.02,.05,m.arc,0,-.07,-.02,{in:magazine});
 b.box(.036,.105,.05,m.grip,0,-.08,.12,{rx:.32});b.box(.046,.08,.17,m.frame,0,-.022,.27);b.box(.05,.11,.03,m.grip,0,-.03,.36);
 hand(b,m,g,.006,-.084,.125,1);const support=hand(b,m,g,-.006,-.05,-.19,-1);
 g.userData={magazine,support,sight:.108,muzzle:-.54};return g;
}
/** Where each hand's bar or grip sits, and which cells glow, on the sculpted weapons. */
const fits={
 rifle:{grip:[0,-.082,.088],hold:[0,-.001,-.19],glow:'cell'},scatter:{grip:[0,-.086,.102],hold:[0,-.030,-.20],glow:'hot'},
 repeater:{grip:[0,-.092,.190],hold:[0,-.092,-.072],glow:'hot'},launcher:{grip:[0,-.094,.172],hold:[0,-.052,-.175],glow:'hot'},rail:{grip:[0,-.084,.122],hold:[0,-.006,-.19],glow:'arc'},
};
const moving=['magazine','pump','spin'];
/** Painted surface of the sculpted weapons: the vertex colour's fourth number is how metallic it is. */
function finish(transparent){
 const material=new THREE.MeshStandardMaterial({name:'Blaster / sculpted',vertexColors:true,roughness:1,metalness:1,transparent});
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(0.92,0.30,vColor.a);').replace('#include <metalnessmap_fragment>','float metalnessFactor=0.85*smoothstep(0.5,0.9,vColor.a);');};
 material.customProgramCacheKey=()=>'blaster-finish-v1';return material;
}
const sculpted=(asset,name,light)=>asset.getObjectByName(name+(light?'-light':''))?.geometry;
const models={rifle,scatter,repeater,launcher,rail:railgun};
/** Weapons lying in the school, without the hands that hold them. */
export function createDisplays(){
 const m=kit(false),stand={},spins={};let paint=null;
 for(const [id,make] of Object.entries(models)){
  const g=make(m);const hands=[];if(g.userData.spin)spins[id]=g.userData.spin.position.clone();g.traverse(o=>{if(o.userData.hand)hands.push(o);if(o.isMesh){o.renderOrder=0;o.frustumCulled=true;}});
  for(const h of hands){h.removeFromParent();h.traverse(o=>o.geometry?.dispose());}
  g.name='Loose weapon / '+id;g.scale.setScalar(1.7);stand[id]=g;
 }
 /** The sculpted versions, one group per weapon, ready to replace the simple ones. */
 function dress(asset){
  paint??=finish(false);const made={};
  for(const [id,{glow}] of Object.entries(fits)){
   const g=new THREE.Group();g.name='Loose weapon / '+id;g.scale.setScalar(1.7);
   for(const part of ['',...moving.map(k=>'-'+k)])for(const [end,material] of [['',paint],['-glow',m[glow]]]){
    const geometry=sculpted(asset,id+part+end,true);if(!geometry)continue;
    const mesh=new THREE.Mesh(geometry,material);if(part==='-spin')mesh.position.copy(spins[id]);g.add(mesh);
   }
   if(g.children.length)made[id]=g;
  }
  return made;
 }
 return {stand,dress,dispose(){paint?.dispose();for(const g of Object.values(stand))g.traverse(o=>o.geometry?.dispose());for(const x of Object.values(m))x.dispose();}};
}

export function createArms(){
 const rig=new THREE.Group(),m=kit(),guns=Object.fromEntries(Object.entries(models).map(([id,make])=>[id,make(m)]));rig.name='First-person blaster';
 // Drawn last over a cleared depth buffer, so walls never cut through the weapon.
 const veil=new THREE.Mesh(new THREE.PlaneGeometry(.0001,.0001),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:true,depthTest:false,colorWrite:false}));
 veil.position.z=-.3;veil.frustumCulled=false;veil.renderOrder=1000;
 veil.onBeforeRender=renderer=>{renderer.state.buffers.depth.setMask(true);renderer.clearDepth();};
 rig.add(veil,...Object.values(guns));
 const flash=new THREE.Group(),flare=[0xd9fff0,0xffd9a0].map(color=>new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
 const star=new THREE.Shape();for(let i=0;i<16;i++){const r=i%2?.022:.07+(i%4?0:.045),a=i*Math.PI/8;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
 const petals=[0,1].map(i=>{const p=new THREE.Mesh(new THREE.ShapeGeometry(star),flare[0]);p.rotation.y=i*Math.PI/2;p.scale.setScalar(i?.8:1);p.renderOrder=1002;p.frustumCulled=false;flash.add(p);return p;});
 rig.add(flash);
 let aim=0,kick=0,sprint=0,phase=0,swayX=0,swayY=0,flashFor=0,bash=0,charge=0,whirl=0,spun=0,turned=0;
 const muzzle=new THREE.Vector3();let paint=null;
 /** Swap the simple shapes for the sculpted ones, keeping every moving part's own group. */
 function dress(asset,light=false){
  if(paint)return;paint=finish(true);
  const put=(parent,name,material,at)=>{const geometry=sculpted(asset,name,light);if(!geometry)return;const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=1001;if(at)mesh.position.copy(at);parent.add(mesh);};
  for(const [id,g] of Object.entries(guns)){
   const {grip,hold,glow}=fits[id];if(!sculpted(asset,id,light))continue;
   const holders=[[g,id],...moving.filter(k=>g.userData[k]).map(k=>[g.userData[k],id+'-'+k])],hands=[];g.traverse(o=>{if(o.userData.hand)hands.push(o);});
   for(const holder of [...holders.map(([h])=>h),...hands])for(const mesh of holder.children.filter(o=>o.isMesh)){mesh.removeFromParent();mesh.geometry.dispose();}
   for(const [holder,name] of holders){put(holder,name,paint);put(holder,name+'-glow',m[glow]);}
   for(const h of hands){const right=h.userData.hand>0;put(h,right?'grip-hand':'hold-hand',paint,new THREE.Vector3(...(right?grip:hold)).sub(h.position));}
  }
 }
 return {rig,dress,get aim(){return aim;},
  fire(id){const {warm,kick:punch}=weapons[id],heavy=punch>.03;kick=Math.min(1.5,kick+(heavy?1.35:id==='repeater'?.3:.55));turned+=id==='launcher'?Math.PI*.4:0;whirl=Math.min(34,whirl+7);flashFor=.05;charge=1;for(const p of petals)p.material=flare[warm?1:0];flash.rotation.z=Math.random()*6;flash.scale.setScalar(heavy?1.7:.85+Math.random()*.35);},
  bash(){bash=.36;},
  muzzle(target){rig.updateWorldMatrix(true,false);return target.copy(muzzle).applyMatrix4(rig.matrixWorld);},
  look(dx,dy){swayX=clamp(swayX+dx*.0006,-.045,.045);swayY=clamp(swayY+dy*.0006,-.035,.035);},
  update(dt,{arsenal,aiming,moving,sprinting,calm,narrow=1}){
   const damp=k=>1-Math.exp(-k*dt);
   aim+=((aiming&&!arsenal.reloading&&!arsenal.swapping?1:0)-aim)*damp(15);
   sprint+=((sprinting&&!aiming?1:0)-sprint)*damp(9);
   kick*=Math.exp(-11*dt);charge*=Math.exp(-7*dt);swayX*=Math.exp(-9*dt);swayY*=Math.exp(-9*dt);
   flashFor-=dt;bash=Math.max(0,bash-dt);
   phase+=dt*(moving?(sprinting?13.5:9):1.4);
   const id=arsenal.current,gun=guns[id];for(const [k,g] of Object.entries(guns))g.visible=k===id;
   const sway=(calm?0:1)*(1-aim*.85),stepX=Math.sin(phase)*(moving?.011:.0025)*sway,stepY=-Math.abs(Math.cos(phase))*(moving?.012:.003)*sway;
   const down=arsenal.swapping?Math.sin(Math.min(1,arsenal.swapping/.42)*Math.PI/2):0;
   const r=arsenal.reloadProgress,dip=arsenal.reloading?Math.sin(Math.PI*clamp(r*1.05,0,1)):0,hit=Math.sin(bash/.36*Math.PI);
   gun.position.set(lerp(.17*narrow,0,aim)+stepX-swayX+sprint*-.05-hit*.12-dip*.05*narrow,lerp(-.17-(1-narrow)*.05,-gun.userData.sight,aim)+stepY+swayY-down*.32+dip*.055-sprint*.02+hit*.05,lerp(-.36-(1-narrow)*.08,-.27,aim)+kick*.055-hit*.2);
   gun.rotation.set(kick*.075*(1-aim*.55)-down*.7+dip*.32-sprint*.22+swayY*1.3,swayX*1.6+sprint*.62+hit*.9+dip*.15,-dip*.55+sprint*.12-swayX*1.2+hit*.5);
   const {magazine,support,pump,spin,step}=gun.userData;
   whirl*=Math.exp(-1.6*dt);spun+=whirl*dt;if(spin)spin.rotation.z=(step?turned:spun)+(arsenal.reloading?r*Math.PI*2:0);
   if(magazine){const out=arsenal.reloading?Math.sin(clamp((r-.12)/.62,0,1)*Math.PI):0;magazine.position.set(-out*.05,-out*.2,out*.05);support.position.set(-.006-out*.05,-.05-out*.17,-.19+out*.13);}
   if(pump){const pull=arsenal.reloading?Math.abs(Math.sin(r*Math.PI*4)):clamp(kick*1.1,0,1);pump.position.z=pull*.085;}
   m.cell.emissiveIntensity=1.1+charge*5;m.hot.emissiveIntensity=m.arc.emissiveIntensity=1.1+charge*5;
   muzzle.set(0,.006,gun.userData.muzzle).applyEuler(gun.rotation).add(gun.position);
   flash.visible=flashFor>0;flash.position.copy(muzzle);
  },
  dispose(){disposeObject(rig);for(const x of flare)x.dispose();}};
}

/** Tracers, sparks and ichor. Every pool is fixed in size. */
export function createShotEffects(){
 const root=new THREE.Group();root.name='Shot effects';
 const beams=Array.from({length:14},()=>{
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,1,5,1,true),new THREE.MeshBasicMaterial({color:0x9dffdf,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  mesh.visible=false;mesh.frustumCulled=false;root.add(mesh);return {mesh,life:0};
 });
 const total=260,drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({toneMapped:true}),total);
 drops.frustumCulled=false;drops.setColorAt(0,new THREE.Color());root.add(drops);
 const grains=Array.from({length:total},()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),size:0,floor:0,glow:false}));
 const none=new THREE.Matrix4().makeScale(0,0,0),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),size=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3(),color=new THREE.Color();
 for(let i=0;i<total;i++)drops.setMatrixAt(i,none);
 // Marks stay on walls and floors for the rest of the round, oldest replaced first.
 const n=32,spot=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(x+.5)/n*2-1,dy=(y+.5)/n*2-1,a=Math.atan2(dy,dx),r=Math.hypot(dx,dy)*(1+.16*Math.sin(a*5+1)+.1*Math.sin(a*9));spot.set([255,255,255,Math.round(255*Math.max(0,Math.min(1,(.86-r)*3.2)))],(y*n+x)*4);}
 const spotMap=new THREE.DataTexture(spot,n,n);spotMap.magFilter=THREE.LinearFilter;spotMap.needsUpdate=true;
 const marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:spotMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),90);
 marks.frustumCulled=false;marks.renderOrder=2;marks.setColorAt(0,new THREE.Color());root.add(marks);let mark=0;
 const front=new THREE.Vector3(0,0,1),roll=new THREE.Quaternion();
 function stamp(point,normal,wide,shade){
  const i=mark=(mark+1)%marks.count;q.setFromUnitVectors(front,normal).multiply(roll.setFromAxisAngle(front,Math.random()*6.28));
  marks.setMatrixAt(i,matrix.compose(d.copy(point).addScaledVector(normal,.006),q,size.set(wide,wide*(.8+Math.random()*.3),1)));marks.setColorAt(i,color.set(shade));
  marks.instanceMatrix.needsUpdate=marks.instanceColor.needsUpdate=true;
 }
 // Spent cells tumble out of the weapon and roll to a stop.
 const cells=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0065,.0065,.03,7),new THREE.MeshBasicMaterial(),24);
 cells.frustumCulled=false;cells.setColorAt(0,new THREE.Color());root.add(cells);
 const spent=Array.from({length:24},()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),turn:new THREE.Vector3(),floor:0,spin:0})),euler=new THREE.Euler();let cell=0;
 for(let i=0;i<marks.count;i++)marks.setMatrixAt(i,none);for(let i=0;i<spent.length;i++)cells.setMatrixAt(i,none);
 let beam=0,grain=0;
 // Explosions: a fireball, a ring along the floor and smoke that drifts away.
 const ringShape=new THREE.RingGeometry(.82,1,40).rotateX(-Math.PI/2),puffShape=new THREE.PlaneGeometry(1,1);
 const soft=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1);soft.set([255,255,255,Math.round(255*Math.max(0,1-r)**1.5)],(y*n+x)*4);}
 const softMap=new THREE.DataTexture(soft,n,n);softMap.magFilter=THREE.LinearFilter;softMap.needsUpdate=true;
 const glare=()=>new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const blasts=Array.from({length:6},()=>{const g=new THREE.Group(),ball=new THREE.Mesh(puffShape,glare()),wave=new THREE.Mesh(ringShape,glare());g.add(ball,wave);g.visible=false;root.add(g);return {g,ball,wave,life:0,radius:1};});
 const puffs=Array.from({length:20},()=>{const mesh=new THREE.Mesh(puffShape,new THREE.MeshBasicMaterial({map:softMap,transparent:true,depthWrite:false}));mesh.visible=false;root.add(mesh);return {mesh,life:0,span:1,size:1,v:new THREE.Vector3()};});
 for(const b of blasts)b.ball.material.map=softMap;
 const flames=Array.from({length:30},()=>{const mesh=new THREE.Mesh(puffShape,glare());mesh.material.map=softMap;mesh.visible=false;root.add(mesh);return {mesh,life:0,span:1,size:1,goo:false,v:new THREE.Vector3()};});
 let boom=0,puff=0,flame=0;
 return {root,stamp,
  /** `goo` bursts are green, the rest are fire. */
  blast(point,radius,goo=false,floor=point.y){
   const b=blasts[boom=(boom+1)%blasts.length];b.life=.42;b.radius=radius;b.g.position.copy(point);b.wave.position.y=floor+.08-point.y;b.g.visible=true;
   b.ball.material.color.set(goo?0x9ddc3a:0xffa040);b.wave.material.color.set(goo?0xc8ff70:0xffd79a);
   for(let i=0;i<8;i++){const s=flames[flame=(flame+1)%flames.length],angle=i*Math.PI/4+Math.random();s.life=s.span=.28+Math.random()*.32;s.size=radius*(.32+Math.random()*.3);s.goo=goo;s.v.set(Math.cos(angle)*radius*1.5,Math.random()*radius*1.5,Math.sin(angle)*radius*1.5);s.mesh.position.copy(point);s.mesh.visible=true;}
   for(let i=0;i<5;i++){const s=puffs[puff=(puff+1)%puffs.length];s.life=s.span=1.1+Math.random()*.9;s.size=radius*(.5+Math.random()*.35);s.mesh.material.color.set(goo?0x6f8a45:0x4a4642);
    s.mesh.position.copy(point).add(d.set((Math.random()-.5)*radius*.7,Math.random()*.7,(Math.random()-.5)*radius*.7));s.v.set((Math.random()-.5)*.9,.5+Math.random()*.7,(Math.random()-.5)*.9);s.mesh.visible=true;}
   this.burst(point,goo?'ichor':'fire',26,d.set(0,-.6,0).clone(),floor);
   stamp(point.clone().setY(floor+.004),up,radius*(goo?.75:.62),goo?0x33491a:0x1b1815);
  },
  eject(from,side,floor,warm){
   const i=cell=(cell+1)%spent.length,c=spent[i];c.life=3;c.p.copy(from);c.floor=floor+.008;c.spin=9+Math.random()*10;c.turn.set(Math.random()*6,Math.random()*6,0);
   c.v.copy(side).multiplyScalar(1.3+Math.random()*.9).setY(1.5+Math.random()*.8);cells.setColorAt(i,color.set(warm?0xc0632c:0xb79a52));cells.instanceColor.needsUpdate=true;
  },
  tracer(from,to,warm,wide=1){
   const b=beams[beam=(beam+1)%beams.length],length=d.subVectors(to,from).length();if(length<.2)return;
   b.life=.07;b.mesh.visible=true;b.mesh.material.color.set(warm?0xffc27a:0x9dffdf);
   b.mesh.position.copy(from).addScaledVector(d,.5);b.mesh.scale.set(wide,length,wide);b.span=b.life=wide>1?.22:.07;b.mesh.quaternion.setFromUnitVectors(up,d.normalize());
  },
  burst(point,kind,count,direction,floor){
   for(let i=0;i<count;i++){
    const index=grain=(grain+1)%total,g=grains[index],ichor=kind==='ichor';
    g.life=g.span=(ichor?.75:.32)*(.6+Math.random()*.6);g.p.copy(point);g.floor=floor;
    g.v.set(Math.random()-.5,Math.random()*.9,Math.random()-.5).multiplyScalar(ichor?3.1:4.2).addScaledVector(direction,ichor?1.5:-1.6);
    g.size=ichor?.012+Math.random()*.03:.007+Math.random()*.011;
    drops.setColorAt(index,color.set(ichor?(i%3?0x355c1c:0x8fc23e):kind==='dust'?0xcfc7b2:kind==='fire'?(i%3?0xff8a2c:0xffd070):0xffe6a8));
   }
   drops.instanceColor.needsUpdate=true;
  },
  update(dt,camera){
   for(const b of blasts)if(b.life>0){
    b.life-=dt;const t=1-Math.max(0,b.life/.42),open=1-(1-t)**3;b.g.visible=b.life>0;b.ball.scale.setScalar(b.radius*2.1*open+.05);if(camera)b.ball.quaternion.copy(camera.quaternion);b.wave.scale.setScalar(b.radius*open+.05);
    b.ball.material.opacity=(1-t)**2.4;b.wave.material.opacity=.7*(1-t);
   }
   for(const s of flames)if(s.life>0){
    s.life-=dt;const t=1-Math.max(0,s.life/s.span);s.v.multiplyScalar(Math.exp(-5*dt));s.mesh.position.addScaledVector(s.v,dt);if(camera)s.mesh.quaternion.copy(camera.quaternion);
    s.mesh.scale.setScalar(s.size*(.6+t*1.1));if(s.goo)s.mesh.material.color.setRGB(.55-.3*t,.95-.5*t,.15);else s.mesh.material.color.setRGB(1,.72-.55*t,.3*(1-t)**2);s.mesh.material.opacity=.95*(1-t);s.mesh.visible=s.life>0;
   }
   for(const s of puffs)if(s.life>0){
    s.life-=dt;const t=1-Math.max(0,s.life/s.span);s.mesh.position.addScaledVector(s.v,dt);if(camera)s.mesh.quaternion.copy(camera.quaternion);
    s.mesh.scale.setScalar(s.size*(.7+t*1.5));s.mesh.material.opacity=.5*Math.min(1,t*10)*(1-t);s.mesh.visible=s.life>0;
   }
   for(const b of beams)if(b.life>0){b.life-=dt;b.mesh.material.opacity=Math.max(0,b.life/(b.span??.07));b.mesh.visible=b.life>0;}
   let live=false;
   grains.forEach((g,i)=>{
    if(g.life<=0)return;live=true;g.life-=dt;g.v.y-=9.5*dt;g.p.addScaledVector(g.v,dt);
    if(g.p.y<g.floor+.015){g.p.y=g.floor+.015;g.v.multiplyScalar(.1);}
    drops.setMatrixAt(i,g.life>0?matrix.compose(g.p,q,size.setScalar(g.size*Math.min(1,g.life/g.span*2))):none);
   });
   if(live)drops.instanceMatrix.needsUpdate=true;
   let rolling=false;
   spent.forEach((c,i)=>{
    if(c.life<=0)return;rolling=true;c.life-=dt;c.v.y-=9.5*dt;c.p.addScaledVector(c.v,dt);c.turn.x+=c.spin*dt;c.turn.z+=c.spin*.6*dt;
    if(c.p.y<c.floor){c.p.y=c.floor;c.v.y=Math.abs(c.v.y)>.5?-c.v.y*.36:0;c.v.x*=.55;c.v.z*=.55;c.spin*=.4;c.turn.x=Math.PI/2;}
    cells.setMatrixAt(i,c.life>0?matrix.compose(c.p,q.setFromEuler(euler.set(c.turn.x,c.turn.y,c.turn.z)),size.setScalar(Math.min(1,c.life*4))):none);
   });
   if(rolling)cells.instanceMatrix.needsUpdate=true;
  },
  reset(){for(const b of blasts){b.life=0;b.g.visible=false;}for(const s of [...puffs,...flames]){s.life=0;s.mesh.visible=false;}
   for(const b of beams){b.life=0;b.mesh.visible=false;}grains.forEach((g,i)=>{g.life=0;drops.setMatrixAt(i,none);});drops.instanceMatrix.needsUpdate=true;
   for(let i=0;i<marks.count;i++)marks.setMatrixAt(i,none);spent.forEach((c,i)=>{c.life=0;cells.setMatrixAt(i,none);});marks.instanceMatrix.needsUpdate=cells.instanceMatrix.needsUpdate=true;},
  dispose(){for(const x of [ringShape,puffShape,softMap])x.dispose();for(const b of blasts){b.ball.material.dispose();b.wave.material.dispose();}for(const s of [...puffs,...flames])s.mesh.material.dispose();
   for(const b of beams){b.mesh.geometry.dispose();b.mesh.material.dispose();}drops.geometry.dispose();drops.material.dispose();drops.dispose();spotMap.dispose();for(const m of [marks,cells]){m.geometry.dispose();m.material.dispose();m.dispose();}}};
}
