/** First-person weapons, gloves and shot effects. Original sci-fi designs, not real firearms. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {disposeObject} from './campus-resources.mjs';

const lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
function kit(){
 const make=(name,color,roughness,metalness,extra={})=>new THREE.MeshStandardMaterial({name:'Blaster / '+name,color,roughness,metalness,transparent:true,...extra});
 return {
  shell:make('ceramic shell',0xd9d6c8,.42,.05),frame:make('dark frame',0x20282a,.5,.55),accent:make('school green',0x1f5b45,.45,.15),
  steel:make('worn steel',0x7c8686,.32,.85),grip:make('rubber grip',0x15191a,.9,0),glove:make('glove',0x2c3430,.88,0),sleeve:make('sleeve',0x5b5f46,.95,0),
  cell:make('charge cell',0x1c3a35,.3,0,{emissive:0x4dffc4,emissiveIntensity:1.5}),hot:make('scatter cell',0x3a2a14,.3,0,{emissive:0xffa03c,emissiveIntensity:1.5}),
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
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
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

export function createArms(){
 const rig=new THREE.Group(),m=kit(),guns={rifle:rifle(m),scatter:scatter(m)};rig.name='First-person blaster';
 // Drawn last over a cleared depth buffer, so walls never cut through the weapon.
 const veil=new THREE.Mesh(new THREE.PlaneGeometry(.0001,.0001),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:true,depthTest:false,colorWrite:false}));
 veil.position.z=-.3;veil.frustumCulled=false;veil.renderOrder=1000;
 veil.onBeforeRender=renderer=>{renderer.state.buffers.depth.setMask(true);renderer.clearDepth();};
 rig.add(veil,guns.rifle,guns.scatter);
 const flash=new THREE.Group(),flare=[0xd9fff0,0xffd9a0].map(color=>new THREE.MeshBasicMaterial({color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
 const star=new THREE.Shape();for(let i=0;i<16;i++){const r=i%2?.022:.07+(i%4?0:.045),a=i*Math.PI/8;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
 const petals=[0,1].map(i=>{const p=new THREE.Mesh(new THREE.ShapeGeometry(star),flare[0]);p.rotation.y=i*Math.PI/2;p.scale.setScalar(i?.8:1);p.renderOrder=1002;p.frustumCulled=false;flash.add(p);return p;});
 rig.add(flash);
 let aim=0,kick=0,sprint=0,phase=0,swayX=0,swayY=0,flashFor=0,bash=0,charge=0;
 const muzzle=new THREE.Vector3();
 return {rig,get aim(){return aim;},
  fire(id){kick=Math.min(1.5,kick+(id==='scatter'?1.35:.55));flashFor=.05;charge=1;for(const p of petals)p.material=flare[id==='scatter'?1:0];flash.rotation.z=Math.random()*6;flash.scale.setScalar(id==='scatter'?1.7:.85+Math.random()*.35);},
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
   gun.position.set(lerp(.17*narrow,0,aim)+stepX-swayX+sprint*-.05-hit*.12,lerp(-.17,-gun.userData.sight,aim)+stepY+swayY-down*.32-dip*.07-sprint*.02+hit*.05,lerp(-.36,-.27,aim)+kick*.055-hit*.2);
   gun.rotation.set(kick*.075*(1-aim*.55)-down*.7+dip*.32-sprint*.22+swayY*1.3,swayX*1.6+sprint*.62+hit*.9+dip*.15,-dip*.55+sprint*.12-swayX*1.2+hit*.5);
   const {magazine,support,pump}=gun.userData;
   if(magazine){const out=arsenal.reloading?Math.sin(clamp((r-.12)/.62,0,1)*Math.PI):0;magazine.position.set(-out*.05,-out*.2,out*.05);support.position.set(-.006-out*.05,-.05-out*.17,-.19+out*.13);}
   if(pump){const pull=arsenal.reloading?Math.abs(Math.sin(r*Math.PI*4)):clamp(kick*1.1,0,1);pump.position.z=pull*.085;}
   m.cell.emissiveIntensity=1.1+charge*5;m.hot.emissiveIntensity=1.1+charge*5;
   muzzle.set(0,id==='rifle'?.002:.012,gun.userData.muzzle).applyEuler(gun.rotation).add(gun.position);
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
 const total=170,drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({toneMapped:true}),total);
 drops.frustumCulled=false;drops.setColorAt(0,new THREE.Color());root.add(drops);
 const grains=Array.from({length:total},()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),size:0,floor:0,glow:false}));
 const none=new THREE.Matrix4().makeScale(0,0,0),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),size=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3(),color=new THREE.Color();
 for(let i=0;i<total;i++)drops.setMatrixAt(i,none);
 let beam=0,grain=0;
 return {root,
  tracer(from,to,warm){
   const b=beams[beam=(beam+1)%beams.length],length=d.subVectors(to,from).length();if(length<.2)return;
   b.life=.07;b.mesh.visible=true;b.mesh.material.color.set(warm?0xffc27a:0x9dffdf);
   b.mesh.position.copy(from).addScaledVector(d,.5);b.mesh.scale.set(1,length,1);b.mesh.quaternion.setFromUnitVectors(up,d.normalize());
  },
  burst(point,kind,count,direction,floor){
   for(let i=0;i<count;i++){
    const index=grain=(grain+1)%total,g=grains[index],ichor=kind==='ichor';
    g.life=g.span=(ichor?.75:.32)*(.6+Math.random()*.6);g.p.copy(point);g.floor=floor;
    g.v.set(Math.random()-.5,Math.random()*.9,Math.random()-.5).multiplyScalar(ichor?3.1:4.2).addScaledVector(direction,ichor?1.5:-1.6);
    g.size=ichor?.012+Math.random()*.03:.007+Math.random()*.011;
    drops.setColorAt(index,color.set(ichor?(i%3?0x355c1c:0x8fc23e):kind==='dust'?0xcfc7b2:0xffe6a8));
   }
   drops.instanceColor.needsUpdate=true;
  },
  update(dt){
   for(const b of beams)if(b.life>0){b.life-=dt;b.mesh.material.opacity=Math.max(0,b.life/.07);b.mesh.visible=b.life>0;}
   let live=false;
   grains.forEach((g,i)=>{
    if(g.life<=0)return;live=true;g.life-=dt;g.v.y-=9.5*dt;g.p.addScaledVector(g.v,dt);
    if(g.p.y<g.floor+.015){g.p.y=g.floor+.015;g.v.multiplyScalar(.1);}
    drops.setMatrixAt(i,g.life>0?matrix.compose(g.p,q,size.setScalar(g.size*Math.min(1,g.life/g.span*2))):none);
   });
   if(live)drops.instanceMatrix.needsUpdate=true;
  },
  reset(){for(const b of beams){b.life=0;b.mesh.visible=false;}grains.forEach((g,i)=>{g.life=0;drops.setMatrixAt(i,none);});drops.instanceMatrix.needsUpdate=true;},
  dispose(){for(const b of beams){b.mesh.geometry.dispose();b.mesh.material.dispose();}drops.geometry.dispose();drops.material.dispose();drops.dispose();}};
}
