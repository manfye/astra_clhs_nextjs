import * as THREE from 'three';

export const arenaRadius=11.5;

function paving(){
 const size=256,data=new Uint8Array(size*size*4);
 let seed=7402;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const row=Math.floor(y/64),u=(x+(row%2)*32)%64,v=y%64;
  const joint=Math.min(u,63-u,v,63-v);
  const grain=(seed/4294967296-.5)*12;
  const tone=58+5*Math.cos((x+y)*Math.PI/64)+grain+(joint<2?-19:joint===2?9:0);
  const i=(y*size+x)*4;
  data.set([tone*.79,tone*1.05,tone*1.13,255],i);
 }
 const t=new THREE.DataTexture(data,size,size);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(12,12);t.colorSpace=THREE.SRGBColorSpace;
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 return t;
}

// A soft contact print anchors each moving figure without a second scene render.
export function groundShadow(){
 const n=64,rgba=new Uint8Array(n*n*4);
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const r=((u+.5)/n-.5)**2+((v+.5)/n-.5)**2;
  const a=Math.max(0,1-4*r);
  rgba.set([14,20,28,Math.round(170*a*a)],(v*n+u)*4);
 }
 const t=new THREE.DataTexture(rgba,n,n);t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.89),
  new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(.035,.021,.035);return mesh;
}

function twilight(){
 const dome=new THREE.Mesh(new THREE.SphereGeometry(145,40,24),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 skyDir;void main(){skyDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 skyDir;
  void main(){vec3 p=normalize(skyDir);float h=smoothstep(-.06,.55,p.y);
   vec3 c=mix(vec3(.145,.192,.227),vec3(.020,.034,.076),h);
   float d=max(dot(p,normalize(vec3(-23.,20.,-88.))),0.);
   c+=vec3(.51,.31,.13)*(pow(d,36.)*.38+pow(d,290.)*.65);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }));dome.renderOrder=-5;return dome;
}

export function buildBasin(scene,camera){
 scene.background=new THREE.Color('#25364d');scene.fog=new THREE.FogExp2('#34475a',.026);
 scene.add(twilight());
 scene.add(new THREE.HemisphereLight(0xd4e8ff,0x81998d,2.3));
 const key=new THREE.DirectionalLight(0xffd9ad,2.8);key.position.set(-9,17,-6);scene.add(key);
 const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
 const basalt=mat('#424250'),bronze=mat('#a87950'),lichen=mat('#718575');
 const glow=new THREE.MeshBasicMaterial({color:'#a9f7d5'}),amber=new THREE.MeshBasicMaterial({color:'#ffd494'});
 const tile=new THREE.MeshStandardMaterial({map:paving(),roughness:.77});
 const disk=new THREE.Mesh(new THREE.CircleGeometry(14.2,96),tile);
 disk.rotation.x=-Math.PI/2;scene.add(disk);
 const outside=new THREE.Mesh(new THREE.PlaneGeometry(300,300),mat('#28353f'));outside.rotation.x=-Math.PI/2;outside.position.y=-.08;scene.add(outside);
 function ring(radius,width,height,material){
  const o=new THREE.Mesh(new THREE.RingGeometry(radius-width,radius,96),material);
  o.rotation.x=-Math.PI/2;o.position.y=height;scene.add(o);
 }
 for(const r of [3.1,7.9,11.7,12.0])ring(r,r===11.7?.075:.035,.013, r===11.7?glow:bronze);
 let seed=2864;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const batches=new Map(),dummy=new THREE.Object3D();
 function add(geometry,material,x,y,z,sx,sy,sz,yaw=0,roll=0,pitch=0){
  const id=geometry.uuid+material.uuid;
  if(!batches.has(id))batches.set(id,{geometry,material,poses:[]});
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.updateMatrix();
  batches.get(id).poses.push(dummy.matrix.clone());
 }
 const column=new THREE.CylinderGeometry(.64,.92,1,7),rock=new THREE.IcosahedronGeometry(1,0);
 const cube=new THREE.BoxGeometry(1,1,1),cap=new THREE.SphereGeometry(1,12,6);
 // Broken basalt fins, shelf fungi and illuminated gates ring the playable floor.
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,r=15+rand()*5,h=2+rand()*5;
  const x=Math.sin(a)*r,z=Math.cos(a)*r;
  add(column,basalt,x,h*.43,z,1+rand(),h,1.6,a,rand()*.20-.10);
  for(let j=0;j<3;j++){
   const rr=r-.43-rand()*.55,y=.7+rand()*h*.65;
   add(cap,j===1?lichen:bronze,Math.sin(a)*rr,y,Math.cos(a)*rr,.62+rand(),.18,.56+rand(),a);
   add(cap,glow,Math.sin(a)*rr,y-.06,Math.cos(a)*rr,.52,.08,.55,a);
  }
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,dx=Math.cos(a),dz=-Math.sin(a),x=Math.sin(a)*13.5,z=Math.cos(a)*13.5;
  for(const side of [-1,1]){
   add(cube,basalt,x+dx*side*1.38,2,z+dz*side*1.38,.66,4.1,.91,a,-side*.09);
   add(cube,glow,x+dx*side*1.18-.39*Math.sin(a),2,z+dz*side*1.18-.39*Math.cos(a),.065,3.25,.12,a,-side*.09);
  }
  add(cube,bronze,x,4.07,z,3.2,.39,1,a);
  add(rock,amber,x,4.75,z,.29,.52,.29,a);
 }
 for(let i=0;i<82;i++){
  const a=rand()*Math.PI*2,r=28+rand()*42,h=3+rand()*17;
  add(rock,basalt,Math.cos(a)*r,h*.20,Math.sin(a)*r,3+rand()*7,h,3+rand()*7,a);
 }
 for(const {geometry,material,poses} of batches.values()){
  const o=new THREE.InstancedMesh(geometry,material,poses.length);
  poses.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingSphere();scene.add(o);
 }
 const moon=new THREE.Mesh(new THREE.SphereGeometry(5,32,16),new THREE.MeshBasicMaterial({color:'#eacfaf',fog:false}));
 moon.position.set(-23,20,-88);scene.add(moon);
 const motes=new Float32Array(160*3);
 for(let i=0;i<motes.length;i+=3){motes[i]=(rand()-.5)*36;motes[i+1]=.6+rand()*9;motes[i+2]=(rand()-.5)*36;}
 const dots=new THREE.BufferGeometry();dots.setAttribute('position',new THREE.BufferAttribute(motes,3));
 const dust=new THREE.Points(dots,new THREE.PointsMaterial({color:'#a4e4cb',size:.043,transparent:true,opacity:.72,depthWrite:false}));scene.add(dust);
 const tool=new THREE.Group();camera.add(tool);scene.add(camera);tool.scale.setScalar(.78);
 tool.position.set(.245,-.215,-.43);tool.rotation.x=.10;
 const grip=new THREE.Mesh(new THREE.IcosahedronGeometry(.12,1),mat('#484051',.54));grip.scale.set(.72,.83,1.45);tool.add(grip);
 for(let i=0;i<3;i++){
  const coil=new THREE.Mesh(new THREE.TorusGeometry(.066-i*.006,.011,8,24),i===1?glow:bronze);
  coil.position.set(0,.012,-.075-i*.043);tool.add(coil);
 }
 const cell=new THREE.Mesh(new THREE.OctahedronGeometry(.051),glow);
 cell.position.set(0,.012,-.15);cell.scale.z=1.7;tool.add(cell);
 for(const side of [-1,1]){
  const fork=new THREE.Mesh(new THREE.BoxGeometry(.024,.034,.18),basalt);
  fork.position.set(.067*side,.035,-.106);fork.rotation.z=side*-.32;tool.add(fork);
  const tip=new THREE.Mesh(new THREE.IcosahedronGeometry(.023,0),glow);
  tip.position.set(.067*side,.036,-.199);tool.add(tip);
 }
 return {tool,dust};
}
