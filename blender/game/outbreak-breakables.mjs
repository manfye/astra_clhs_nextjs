/**
 * Furniture and planters that shatter during a round and return when it ends.
 * The campus model stores furniture in large shared batches, so breaking one object hides only
 * the triangles inside its own box. The model, walking map and shot map are all put back.
 */
import * as THREE from 'three';

const kinds={
 desk:{health:85,base:.52,top:1.62,parts:[['slab',0x3b3a38,2],['strip',0x2a2c2d,6],['shell',0x1177a0,4],['sheet',0xf1eee2,3]]},
 teacher:{health:170,base:.52,top:1.62,parts:[['slab',0x6b5636,4],['strip',0x4c3d28,6],['sheet',0xf1eee2,5]]},
 planter:{health:45,base:.355,floor:.375,top:2.6,parts:[['shard',0xa8623c,11],['crumb',0x33261b,7],['leaf',0x4f7a34,16]]},
};
const shapes={slab:[.42,.028,.3],strip:[.03,.03,.46],shell:[.26,.02,.22],sheet:[.2,.004,.28],shard:[.13,.025,.11],crumb:[.05,.04,.05],leaf:[.07,.006,.05]};
const airy={sheet:3.4,leaf:2.6};

/** Objects that can break, from the mapped furniture and the planters found in the model. */
export function breakableProps(layout,planters=[]){
 const props=[];
 const add=(kind,x,z,w,d,obstacle)=>props.push({kind,x,z,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:kinds[kind].base,y1:kinds[kind].top,obstacle,health:kinds[kind].health,broken:false,faces:[],copies:[]});
 for(const o of layout.obstacles){
  const wing=Math.abs(o.x+57)<5||Math.abs(o.x-68)<5,front=o.z>-103&&o.z<-92;
  if(o.w===1.05&&o.d===1.45&&front||Math.abs(o.w-1.17)<.02&&Math.abs(o.d-1.16)<.02&&wing)add('desk',o.x,o.z,o.w+.1,o.d+.1,o);
  else if(o.w===2.4&&o.d===1&&wing)add('teacher',o.x,o.z,2.5,1.1,o);
 }
 for(const p of planters)add('planter',p.x,p.z,1.15,1.15,undefined);
 return props;
}
/** Potted shrubs in front of the entrance, located by their leaves. */
function findPlanters(campus){
 const spots=[],p=new THREE.Vector3();
 campus.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||!/Living foliage shade 0/.test(mesh.material.name))return;
  const a=mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i+=9){
   p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   const near=spots.find(s=>Math.hypot(s.x/s.n-p.x,s.z/s.n-p.z)<.75);if(near){near.x+=p.x;near.z+=p.z;near.n++;}else spots.push({x:p.x,z:p.z,n:1});
  }
 });
 return spots.filter(s=>s.n>40).map(s=>({x:s.x/s.n,z:s.z/s.n}));
}

export async function createBreakables({campus,layout,walls,stopped=()=>false,pause=()=>new Promise(next=>setTimeout(next,16))}){
 campus.updateWorldMatrix(true,true);
 const props=breakableProps(layout,findPlanters(campus)),grid=new Map(),key=(x,z)=>Math.floor(x)*4096+Math.floor(z);
 for(const prop of props)for(let x=Math.floor(prop.x0);x<=Math.floor(prop.x1);x++)for(let z=Math.floor(prop.z0);z<=Math.floor(prop.z1);z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(prop);}
 const inside=(prop,v,slack=0)=>v.x>=prop.x0-slack&&v.x<=prop.x1+slack&&v.z>=prop.z0-slack&&v.z<=prop.z1+slack&&v.y>=prop.y0-.02-slack&&v.y<=prop.y1+slack;
 const at=(x,z)=>grid.get(key(x,z));
 const area=new THREE.Box3();for(const prop of props){area.expandByPoint(new THREE.Vector3(prop.x0,prop.y0,prop.z0));area.expandByPoint(new THREE.Vector3(prop.x1,prop.y1,prop.z1));}
 const meshes=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),centre=new THREE.Vector3(),matrix=new THREE.Matrix4(),box=new THREE.Box3();
 campus.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.geometry?.attributes.position)meshes.push(o);});
 let began=performance.now();
 for(const mesh of meshes){
  if(stopped())return null;
  const g=mesh.geometry;
  if(mesh.isInstancedMesh){
   if(!g.boundingBox)g.computeBoundingBox();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);box.copy(g.boundingBox).applyMatrix4(matrix.premultiply(mesh.matrixWorld));box.getCenter(centre);
    if(box.max.x-box.min.x>2.6||box.max.z-box.min.z>2.6||box.max.y>1.9)continue;
    const prop=at(centre.x,centre.z)?.find(p=>centre.x>p.x0&&centre.x<p.x1&&centre.z>p.z0&&centre.z<p.z1&&box.min.y>p.y0-.1);
    if(prop)prop.copies.push({mesh,i});
   }
  }else if(g.index&&g.index.array.length){
   if(!g.boundingBox)g.computeBoundingBox();
   if(!box.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld).intersectsBox(area))continue;
   const position=g.attributes.position,index=g.index,found=new Map();
   for(let i=0;i<index.count;i+=3){
    a.fromBufferAttribute(position,index.getX(i)).applyMatrix4(mesh.matrixWorld);const near=at(a.x,a.z);if(!near)continue;
    b.fromBufferAttribute(position,index.getX(i+1)).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(position,index.getX(i+2)).applyMatrix4(mesh.matrixWorld);
    // Whatever lies flat on the floor stays: tiles, paint and dirt.
    const prop=near.find(p=>inside(p,a)&&inside(p,b)&&inside(p,c)&&Math.max(a.y,b.y,c.y)>p.y0+.015);
    if(prop){const list=found.get(prop);if(list)list.push(i);else found.set(prop,[i]);}
   }
   for(const [prop,list] of found)prop.faces.push({index,list:Uint32Array.from(list),saved:null});
  }
  if(performance.now()-began>7){await pause();began=performance.now();}
 }
 const ready=props.filter(p=>p.faces.length||p.copies.length);

 // --- flying pieces
 const root=new THREE.Group();root.name='Broken furniture';
 const total=260,pieces=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({name:'Broken pieces',roughness:.85}),total);
 pieces.frustumCulled=false;pieces.receiveShadow=pieces.userData.movingShadow=true;pieces.setColorAt(0,new THREE.Color());root.add(pieces);
 const none=new THREE.Matrix4().makeScale(0,0,0),bits=Array.from({length:total},()=>({life:0,rest:false,p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Euler(),w:new THREE.Vector3(),size:new THREE.Vector3(),floor:0,drag:0}));
 for(let i=0;i<total;i++)pieces.setMatrixAt(i,none);
 const n=48,soft=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1);soft.set([255,255,255,Math.round(255*Math.max(0,1-r)**1.7)],(y*n+x)*4);}
 const softMap=new THREE.DataTexture(soft,n,n);softMap.magFilter=THREE.LinearFilter;softMap.needsUpdate=true;
 const plane=new THREE.PlaneGeometry(1,1),clouds=Array.from({length:12},()=>{const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({name:'Dust',map:softMap,color:0xb9ae98,transparent:true,opacity:0,depthWrite:false}));mesh.visible=false;root.add(mesh);return {mesh,life:0,span:1,v:new THREE.Vector3(),size:1};});
 const q=new THREE.Quaternion(),scale=new THREE.Vector3(),colour=new THREE.Color();let bit=0,cloud=0,moving=false;
 function scatter(prop,push){
  const middle=(prop.y0+Math.min(prop.y1,1.4))/2;
  for(const [shape,shade,count] of kinds[prop.kind].parts)for(let k=0;k<count;k++){
   const i=bit=(bit+1)%total,s=bits[i],size=shapes[shape],drag=airy[shape]??0;
   s.life=16+Math.random()*8;s.rest=false;s.drag=drag;s.floor=kinds[prop.kind].floor??prop.y0-.02;
   s.p.set(prop.x+(Math.random()-.5)*.7,middle+(Math.random()-.3)*.5,prop.z+(Math.random()-.5)*.7);
   s.v.set((Math.random()-.5)*3.4+push.x*2.6,1.4+Math.random()*(drag?3.6:2.8),(Math.random()-.5)*3.4+push.z*2.6);
   s.r.set(Math.random()*6,Math.random()*6,Math.random()*6);s.w.set((Math.random()-.5)*16,(Math.random()-.5)*12,(Math.random()-.5)*16);
   s.size.set(...size).multiplyScalar(.75+Math.random()*.5);pieces.setColorAt(i,colour.set(shade).multiplyScalar(.85+Math.random()*.35));
  }
  pieces.instanceColor.needsUpdate=true;
  for(let k=0;k<3;k++){const s=clouds[cloud=(cloud+1)%clouds.length];s.life=s.span=.8+Math.random()*.6;s.size=.7+Math.random()*.5;s.mesh.position.set(prop.x+(Math.random()-.5)*.6,middle+Math.random()*.3,prop.z+(Math.random()-.5)*.6);s.v.set(push.x*.5+(Math.random()-.5)*.5,.35,push.z*.5+(Math.random()-.5)*.5);s.mesh.visible=true;}
  moving=true;
 }

 function hide(prop){
  for(const part of prop.faces){
   part.saved=new Uint32Array(part.list.length*3);
   part.list.forEach((start,k)=>{for(let e=0;e<3;e++){part.saved[k*3+e]=part.index.getX(start+e);part.index.setX(start+e,0);}});
   part.index.addUpdateRange(part.list[0],part.list[part.list.length-1]+3-part.list[0]);part.index.needsUpdate=true;
  }
  for(const copy of prop.copies){copy.saved=new THREE.Matrix4();copy.mesh.getMatrixAt(copy.i,copy.saved);copy.mesh.setMatrixAt(copy.i,none);copy.mesh.instanceMatrix.needsUpdate=true;}
 }
 function show(prop){
  for(const part of prop.faces){
   part.list.forEach((start,k)=>{for(let e=0;e<3;e++)part.index.setX(start+e,part.saved[k*3+e]);});part.saved=null;
   part.index.addUpdateRange(part.list[0],part.list[part.list.length-1]+3-part.list[0]);part.index.needsUpdate=true;
  }
  for(const copy of prop.copies){copy.mesh.setMatrixAt(copy.i,copy.saved);copy.mesh.instanceMatrix.needsUpdate=true;}
 }
 function smash(prop,push){
  if(prop.broken)return false;
  prop.broken=true;hide(prop);if(prop.obstacle)prop.obstacle.broken=true;walls?.clear(prop);scatter(prop,push);return true;
 }
 return {root,props:ready,
  /** The unbroken object at a point, such as where a shot landed. */
  find:(v,slack=.05)=>at(v.x,v.z)?.find(p=>!p.broken&&(p.faces.length||p.copies.length)&&inside(p,v,slack)),
  /** The first planter a shot passes through. Leaves are too fine for the shot map. */
  along(from,dir,range){
   for(let t=.2;t<Math.min(range,40);t+=.12){
    centre.copy(from).addScaledVector(dir,t);const prop=at(centre.x,centre.z)?.find(p=>p.kind==='planter'&&!p.broken&&inside(p,centre,-.16));
    if(prop)return {prop,distance:t};
   }
   return null;
  },
  /** The nearest unbroken object within reach on the ground, optionally only ahead. */
  near(x,z,floor,reach,ahead){
   if(floor>1.2)return null;let best=null,distance=reach;
   for(const p of ready){
    if(p.broken||Math.abs(p.x-x)>4||Math.abs(p.z-z)>4)continue;
    const dx=Math.max(p.x0-x,0,x-p.x1),dz=Math.max(p.z0-z,0,z-p.z1),d=Math.hypot(dx,dz);
    if(d<distance&&(!ahead||(p.x-x)*ahead.x+(p.z-z)*ahead.z>.35*Math.hypot(p.x-x,p.z-z))){best=p;distance=d;}
   }
   return best;
  },
  damage(prop,amount,push){prop.health-=amount;return prop.health<=0&&smash(prop,push);},
  update(dt,camera){
   if(!moving)return;
   let live=false;
   bits.forEach((s,i)=>{
    if(s.life<=0)return;live=true;s.life-=dt;
    if(!s.rest){
     s.v.y-=9.5*dt;if(s.drag){const slow=Math.exp(-s.drag*dt);s.v.multiplyScalar(slow);s.v.x+=Math.sin(s.life*5+i)*dt*1.4;}
     s.p.addScaledVector(s.v,dt);s.r.x+=s.w.x*dt;s.r.y+=s.w.y*dt;s.r.z+=s.w.z*dt;
     const lie=s.floor+s.size.y/2+.004;
     if(s.p.y<lie&&s.v.y<0){
      s.p.y=lie;s.v.y*=-.34;s.v.x*=.62;s.v.z*=.62;s.w.multiplyScalar(.45);
      if(Math.abs(s.v.y)<.55){s.rest=true;s.r.x=s.r.z=0;}
     }
    }else if(s.life>.5)return;
    pieces.setMatrixAt(i,s.life>0?matrix.compose(s.p,q.setFromEuler(s.r),scale.copy(s.size).multiplyScalar(Math.min(1,s.life*2))):none);pieces.instanceMatrix.needsUpdate=true;
   });
   for(const s of clouds){
    if(s.life<=0)continue;live=true;s.life-=dt;const t=1-s.life/s.span;
    s.mesh.position.addScaledVector(s.v,dt);s.mesh.quaternion.copy(camera.quaternion);s.mesh.scale.setScalar(s.size*(1+t*1.8));s.mesh.material.opacity=.62*Math.min(1,t*8)*(1-t);s.mesh.visible=s.life>0;
   }
   moving=live;
  },
  /** Put every object back. Returns the ones that had been broken. */
  restore(){
   const back=ready.filter(p=>p.broken);
   for(const prop of back){show(prop);prop.broken=false;if(prop.obstacle)delete prop.obstacle.broken;}
   for(const prop of ready)prop.health=kinds[prop.kind].health;
   if(back.length)walls?.restore();
   bits.forEach((s,i)=>{s.life=0;pieces.setMatrixAt(i,none);});pieces.instanceMatrix.needsUpdate=true;for(const s of clouds){s.life=0;s.mesh.visible=false;}moving=false;
   return back;
  },
  dispose(){this.restore();root.removeFromParent();pieces.geometry.dispose();pieces.material.dispose();pieces.dispose();plane.dispose();for(const s of clouds)s.mesh.material.dispose();softMap.dispose();}};
}
