/**
 * Sun shadows for things that move. The school's own shadow is drawn once and reused, because
 * drawing it takes most of a frame. A copy of it is kept here, and each frame starts from that
 * copy and adds only the moving figures.
 */
import * as THREE from 'three';

export function createMovingShadows({renderer,scene,sun}){
 const gl=renderer.getContext(),figures=new THREE.Scene(),twins=new Map();
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide,blending:THREE.NoBlending});
 // An empty mesh drawn before everything else, so this runs after the school's shadow and before its use.
 const first=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3)),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 first.name='Campus / moving shadows';first.geometry.setDrawRange(0,0);first.frustumCulled=false;first.renderOrder=-1e6;first.userData.noCastShadow=true;
 let still=null,fresh=false,busy=false,drawn=false,source=null;
 const before=()=>{if(!busy&&sun.shadow.needsUpdate)fresh=true;};
 function copy(from,to){
  const {state,properties}=renderer,size=from.width;
  state.setScissorTest(false);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,properties.get(from).__webglFramebuffer);state.bindFramebuffer(gl.DRAW_FRAMEBUFFER,properties.get(to).__webglFramebuffer);
  gl.blitFramebuffer(0,0,size,size,0,0,size,size,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
 }
 /** A stand-in that shares the figure's own buffers, so there is nothing of its own to release. */
 function twinOf(mesh){
  let twin;
  if(mesh.isInstancedMesh){twin=new THREE.InstancedMesh(mesh.geometry,depth,0);twin.instanceMatrix=mesh.instanceMatrix;}
  else if(mesh.isSkinnedMesh){twin=new THREE.SkinnedMesh(mesh.geometry,depth);twin.skeleton=mesh.skeleton;twin.bindMatrix.copy(mesh.bindMatrix);}
  else twin=new THREE.Mesh(mesh.geometry,depth);
  twin.frustumCulled=twin.matrixAutoUpdate=twin.matrixWorldAutoUpdate=false;twins.set(mesh,twin);figures.add(twin);return twin;
 }
 // Ask for the three kinds of figure now. By the time one moves, the driver has built them in the background.
 {
  const sample=new THREE.Scene(),shape=new THREE.BoxGeometry(),skinned=new THREE.SkinnedMesh(shape,depth),bone=new THREE.Bone(),picture=new THREE.WebGLRenderTarget(1,1),previous=renderer.getRenderTarget();
  skinned.add(bone);skinned.bind(new THREE.Skeleton([bone]));sample.add(new THREE.Mesh(shape,depth),new THREE.InstancedMesh(shape,depth,1),skinned);
  renderer.setRenderTarget(picture);
  try{renderer.compile(sample,sun.shadow.camera);}finally{renderer.setRenderTarget(previous);picture.dispose();shape.dispose();skinned.skeleton.dispose();}
 }
 let round=0;
 function gather(o){
  if(!o.visible)return;
  if(o.isMesh&&o.userData.movingShadow&&o.count!==0){
   const twin=twins.get(o)??twinOf(o);twin.geometry=o.geometry;twin.matrixWorld.copy(o.matrixWorld);twin.userData.round=round;
   if(o.isInstancedMesh)twin.count=o.count;else if(o.isSkinnedMesh)twin.bindMatrixInverse.copy(o.bindMatrixInverse);
  }
  for(const child of o.children)gather(child);
 }
 function sync(){
  round++;gather(source);
  for(const [mesh,twin] of twins)if(twin.userData.round!==round){twin.removeFromParent();twins.delete(mesh);}
  return twins.size>0;
 }
 first.onBeforeRender=()=>{
  const live=sun.shadow.map;if(busy||!source||!live)return;
  const any=sync();if(!any&&!drawn&&!fresh)return;
  const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),{autoClear}=renderer;
  busy=true;
  try{
   if(still?.width!==live.width){still?.dispose();still=new THREE.WebGLRenderTarget(live.width,live.height,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});renderer.initRenderTarget(still);if(!drawn)fresh=true;}
   if(fresh)copy(live,still);else if(drawn)copy(still,live);
   fresh=drawn=false;
   if(any){renderer.autoClear=false;renderer.setRenderTarget(live);renderer.render(figures,sun.shadow.camera);drawn=true;}
  }finally{renderer.autoClear=autoClear;renderer.setRenderTarget(target,face,level);busy=false;}
 };
 function clear(){source=null;if(drawn)sun.shadow.needsUpdate=true;drawn=fresh=false;still?.dispose();still=null;figures.clear();twins.clear();}
 return {
  /** Follow everything in this group marked `userData.movingShadow`, or nothing. */
  follow(group){
   if(source===group)return;clear();source=group;
   if(group){scene.add(first);scene.onBeforeRender=before;}else{first.removeFromParent();scene.onBeforeRender=()=>{};}
  },
  dispose(){this.follow(null);first.geometry.dispose();first.material.dispose();depth.dispose();},
 };
}
