/**
 * Short grass on the school field, drawn only around a nearby camera. One patch of tufts wraps
 * around as the visitor moves, so the number drawn never changes. The planting is illustrative.
 */
import * as THREE from 'three';

const reach=9,scale=8,turfName='Game / Landscape / mixed tropical turf';
/** Visit upward faces of at least `area` square metres, in world space. */
function flatFaces(root,area,visit){
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();root.updateWorldMatrix(true,true);
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return;
  const p=mesh.geometry.attributes.position,index=mesh.geometry.index,n=index?index.count:p.count,at=i=>index?index.getX(i):i;
  for(let i=0;i<n;i+=3){
   [a,b,c].forEach((v,k)=>v.fromBufferAttribute(p,at(i+k)).applyMatrix4(mesh.matrixWorld));
   const up=((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z))/2;
   if(up>area&&Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)<.03)visit(a,b,c,mesh);
  }
 });
}
export function createFieldGrass(campus,{tufts=32000,blades=5}={}){
 const lawns=[];campus.traverse(o=>{if(o.isMesh&&o.material.name===turfName)lawns.push(o);});
 const faces=[],box=new THREE.Box2(),spot=new THREE.Vector2();
 // The two raised lawns of the front field. The base sheet below them also runs under buildings.
 for(const lawn of lawns)flatFaces(lawn,.01,(a,b,c)=>{if(a.y<.35)return;faces.push([a.clone(),b.clone(),c.clone()]);for(const v of [a,b,c])box.expandByPoint(spot.set(v.x,v.z));});
 if(!faces.length)return null;
 const size=box.getSize(new THREE.Vector2()),map=document.createElement('canvas');map.width=Math.ceil(size.x*scale);map.height=Math.ceil(size.y*scale);
 const brush=map.getContext('2d',{willReadFrequently:true});brush.fillStyle='#000';brush.fillRect(0,0,map.width,map.height);
 const paint=(points,colour)=>{brush.fillStyle=brush.strokeStyle=colour;brush.lineWidth=.6;brush.beginPath();for(const [i,v] of points.entries())brush[i?'lineTo':'moveTo']((v.x-box.min.x)*scale,(v.z-box.min.y)*scale);brush.closePath();brush.fill();brush.stroke();};
 // Red holds the height of the lawn, green its painted lines.
 for(const face of faces.sort((p,q)=>p[0].y-q[0].y))paint(face,`rgb(${Math.round(face[0].y*400)},0,0)`);
 const ground=new THREE.CanvasTexture(map);ground.flipY=false;ground.generateMipmaps=false;ground.minFilter=ground.magFilter=THREE.NearestFilter;ground.name='Field / lawn height and lines';

 const position=[],tip=[],lean=[];let seed=11;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
 for(let i=0;i<blades;i++){
  const a=i/blades*Math.PI*2+random(),r=.014+random()*.045,x=Math.cos(a)*r,z=Math.sin(a)*r,turn=random()*Math.PI,w=.0052+random()*.0034,h=.6+random()*.5,bend=.016+random()*.034;
  const side=[Math.cos(turn)*w,Math.sin(turn)*w];
  position.push(x-side[0],0,z-side[1],x+side[0],0,z+side[1],x,h,z);tip.push(0,0,1);
  lean.push(0,0,0,0,Math.cos(a)*bend,Math.sin(a)*bend);
 }
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3));
 geometry.setAttribute('tip',new THREE.Float32BufferAttribute(tip,1));geometry.setAttribute('lean',new THREE.Float32BufferAttribute(lean,2));
 const seeds=new Float32Array(tufts*4);for(let i=0;i<seeds.length;i++)seeds[i]=random();
 geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));geometry.instanceCount=tufts;
 const uniforms={fieldMap:{value:ground},fieldBox:{value:new THREE.Vector4(box.min.x,box.min.y,size.x,size.y)},viewer:{value:new THREE.Vector3()},breeze:{value:0}};
 const material=new THREE.MeshLambertMaterial({name:'Field / short grass',side:THREE.DoubleSide});material.fieldMap=ground;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=`uniform sampler2D fieldMap;uniform vec4 fieldBox;uniform vec3 viewer;uniform float breeze;
   attribute float tip;attribute vec2 lean;attribute vec4 seed;varying vec3 vBlade;\n`+shader.vertexShader.replace('#include <begin_vertex>',`
   const float reach=${reach.toFixed(1)};
   vec2 spot=viewer.xz+mod(seed.xy*2.0*reach-viewer.xz,2.0*reach)-reach;
   vec2 fieldUV=(spot-fieldBox.xy)/fieldBox.zw;
   vec4 field=all(greaterThan(fieldUV,vec2(0.0)))&&all(lessThan(fieldUV,vec2(1.0)))?texture2D(fieldMap,fieldUV):vec4(0.0);
   float away=length(spot-viewer.xz);
   float grown=step(0.05,field.r)*(1.0-smoothstep(reach*0.45,reach*0.98,away));
   float spin=seed.z*6.2832;mat2 facing=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));
   float wave=sin(breeze*1.7+spot.x*0.8+spot.y*0.55)*0.5+sin(breeze*3.1+seed.w*6.0)*0.3;
   vec3 transformed=vec3(facing*position.xz,0.0).xzy*(1.0+away*0.09);
   transformed.y=position.y*(0.046+0.044*seed.w)*grown;
   transformed.xz+=facing*lean*grown+vec2(0.010,0.006)*wave*tip*grown;
   transformed.xz+=spot;transformed.y+=field.r*255.0/400.0-0.004-(1.0-step(0.02,grown));
   vec3 leaf=mix(vec3(0.130,0.235,0.030),vec3(0.330,0.420,0.085),fract(seed.w*7.3+seed.x*3.1));
   leaf*=mix(0.34,1.35,tip);
   vBlade=mix(leaf,vec3(0.72,0.74,0.62),step(0.5,field.g)*mix(0.5,1.0,tip));`);
  shader.fragmentShader='varying vec3 vBlade;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=vBlade;')
   // Blades take their light from above on both faces, like the lawn they stand on.
   .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
 };
 material.customProgramCacheKey=()=>'field-grass-v1';
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Field grass';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.userData.noCastShadow=true;mesh.visible=false;
 return {mesh,
  /** Paint the pitch markings onto the blades that stand on them. */
  mark(asset){flatFaces(asset,0,(a,b,c,part)=>{if(a.y<.9&&part.material?.color&&Math.min(part.material.color.r,part.material.color.g,part.material.color.b)>.45)paint([a,b,c],`rgb(${brush.getImageData(Math.round((a.x-box.min.x)*scale),Math.round((a.z-box.min.y)*scale),1,1).data[0]||192},255,0)`);});ground.needsUpdate=true;},
  update(camera,quality,time){
   const p=camera.position;
   mesh.visible=quality!=='low'&&p.y<7&&p.x>box.min.x-reach&&p.x<box.max.x+reach&&p.z>box.min.y-reach&&p.z<box.max.y+reach;
   if(mesh.visible){uniforms.viewer.value.copy(p);uniforms.breeze.value=time/1000;}
  },
  dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();ground.dispose();}};
}
