import {BackSide,DoubleSide,EquirectangularReflectionMapping,FrontSide,MeshDepthMaterial,RGBADepthPacking,Vector4,WebGLRenderTarget} from 'three';
/**
 * Prepare surfaces before they are first seen. A browser builds a program for each kind of
 * surface, and building many in one frame freezes the page. This spreads the work over small
 * slices and waits for the graphics driver in the background.
 */
/**
 * Draw things nobody has seen yet, such as a muzzle flash, then put everything back. Some phones
 * finish preparing a surface only when it is first drawn, which would stall the first shot.
 * The caller draws the ordinary picture straight after, so this one never reaches the screen.
 */
export function rehearse(roots,draw){
 const undo=[];
 for(const root of roots)root.traverse(o=>{
  const {visible,frustumCulled,count}=o;undo.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;if(o.isInstancedMesh)o.count=count;});
  o.visible=true;o.frustumCulled=false;if(o.isInstancedMesh&&!count)o.count=1;
 });
 try{draw();}finally{for(const back of undo)back();}
}
/**
 * Things that have just joined the scene have no surfaces built yet, and drawing one stops the page
 * until it has. Keep them out of the picture; the returned function lets them in.
 */
export function holdArrivals({renderer,scene}){
 const held=[];
 const built=m=>renderer.properties.has(m)&&renderer.properties.get(m).programs!==undefined;
 scene.traverse(o=>{
  if(!o.isMesh||!o.layers.mask||[o.material].flat().some(m=>!m||built(m)))return;
  held.push([o,o.layers.mask]);o.layers.mask=0;
 });
 if(!held.length)return null;
 const admit=()=>{for(const [o,mask] of held.splice(0))if(!o.layers.mask)o.layers.mask=mask;};
 admit.meshes=held.map(([o])=>o);return admit;
}
/** A tiny hidden picture that takes exactly the surfaces the page's own canvas takes. */
export function createRehearsal(renderer){
 const attributes=renderer.getContext().getContextAttributes(),target=new WebGLRenderTarget(4,4,{samples:attributes?.antialias?4:0,stencilBuffer:Boolean(attributes?.stencil)});
 // three.js gives an ordinary target different colour handling, and so different programs, from the canvas.
 target.isXRRenderTarget=true;target.texture.colorSpace=renderer.outputColorSpace;target.texture.internalFormat='RGBA8';
 return target;
}
const pause=()=>new Promise(next=>setTimeout(next,16));
/** Resolves when the graphics driver has finished what it was asked so far, without holding up the page. */
async function driverDone(renderer){
 const gl=renderer.getContext(),fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
 for(const limit=performance.now()+400;fence&&performance.now()<limit;){await new Promise(next=>setTimeout(next));if(gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.UNSIGNALED)break;}
 gl.deleteSync(fence);
}
/** Pictures of the surfaces in view that the graphics card does not hold yet. The first frame would send them all at once. */
function missingPictures(renderer,root){
 const found=new Set();
 root.traverseVisible(o=>{
  for(const m of o.isMesh?[o.material].flat():[])for(const t of Object.values(m??{})){
   if(!t?.isTexture||t.isRenderTargetTexture||t.isVideoTexture||!t.version||!t.image||t.mapping===EquirectangularReflectionMapping)continue;
   if(t.image.complete===false||renderer.properties.has(t)&&renderer.properties.get(t).__version===t.version)continue;
   found.add(t);
  }
 });
 return found;
}
const shadowMakers=new WeakMap();
/**
 * three.js draws shadows with surfaces of its own, which it never offers for preparation. These have
 * the same settings, so they share its programs. They last as long as the renderer.
 */
function shadowMaterial(renderer,mesh,material){
 if(mesh.customDepthMaterial)return mesh.customDepthMaterial;
 if(!shadowMakers.has(renderer))shadowMakers.set(renderer,{target:new WebGLRenderTarget(1,1),materials:new Map()});
 const {materials}=shadowMakers.get(renderer),side=material.shadowSide??{[FrontSide]:BackSide,[BackSide]:FrontSide,[DoubleSide]:DoubleSide}[material.side];
 const {map,alphaMap,alphaTest}=material,key=[side,map?.channel,alphaMap?.channel,alphaTest>0].join();
 if(!materials.has(key))materials.set(key,new MeshDepthMaterial({depthPacking:RGBADepthPacking,side,map,alphaMap,alphaTest}));
 return materials.get(key);
}
function shadowProgramsOf({renderer,scene,camera},mesh,done){
 if(!renderer.shadowMap.enabled||!mesh.castShadow)return [];
 // Shadows know no haze, and three.js files surfaces with and without it separately.
 const own=mesh.material,{fog}=scene,shadows=[own].flat().map(m=>shadowMaterial(renderer,mesh,m));
 // A whole campus needs only about a dozen kinds.
 const {color,morphAttributes}={...mesh.geometry.attributes,morphAttributes:mesh.geometry.morphAttributes};
 const kind=[...shadows.map(m=>m.uuid),!!mesh.isInstancedMesh,!!mesh.instanceColor,!!mesh.isSkinnedMesh,color?.itemSize,Object.keys(morphAttributes??{})].join();
 if(done.has(kind))return [];done.add(kind);
 scene.fog=null;mesh.material=Array.isArray(own)?shadows:shadows[0];
 try{return programsOf({renderer,scene,camera,target:shadowMakers.get(renderer)?.target},mesh);}finally{mesh.material=own;scene.fog=fog;}
}
/** Ask for the programs one mesh needs in the given picture. Clear double-sided surfaces have one for each side. */
function programsOf({renderer,scene,camera,target},mesh){
 // Children are prepared separately.
 const {children}=mesh,previous=renderer.getRenderTarget(),found=new Set();mesh.children=[];
 if(target)renderer.setRenderTarget(target);
 try{for(const m of renderer.compile(mesh,camera,scene)){
  const {programs,currentProgram}=renderer.properties.get(m);for(const program of programs?.values()??[currentProgram])if(program)found.add(program);
 }}
 finally{if(target)renderer.setRenderTarget(previous);mesh.children=children;}
 return found;
}
export async function warmSurfaces({renderer,scene,camera,root=scene,target=null,layers=null,patience=15000,hurry=false,onProgress,onQueued,stopped=()=>false}){
 // Behind the loading screen there is no movement to keep smooth, only a progress bar.
 const slice=hurry?30:4,rest=hurry?()=>new Promise(next=>setTimeout(next)):pause;
 const seen=new Set(),queue=[],programs=new Set(),shadows=new Set();
 root.traverse(o=>{
  if(!o.isMesh||layers&&!o.layers.test(layers))return;
  // Skinned, instanced and coloured meshes each need their own version of a shared material.
  const kind=[!!o.isSkinnedMesh,!!o.isInstancedMesh,!!o.instanceColor,!!o.geometry.attributes.color,!!o.geometry.attributes.tangent,o.receiveShadow].join();
  const fresh=(Array.isArray(o.material)?o.material:[o.material]).filter(m=>m&&!seen.has(m.uuid+kind));
  if(!fresh.length)return;
  for(const m of fresh)seen.add(m.uuid+kind);queue.push(o);
 });
 // Reflection pictures are converted on the spot, which waits for everything asked for before them.
 const reflects=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.envMap?.mapping===EquirectangularReflectionMapping);
 queue.sort((a,b)=>reflects(b)-reflects(a));
 let began=performance.now();
 for(const mesh of queue){
  if(stopped())return false;
  for(const program of programsOf({renderer,scene,camera,target},mesh))programs.add(program);
  if(!target)for(const program of shadowProgramsOf({renderer,scene,camera},mesh,shadows))programs.add(program);
  if(performance.now()-began>slice){await rest();began=performance.now();}
 }
 // Send the pictures a few at a time while the driver builds the surfaces.
 for(const texture of missingPictures(renderer,root)){
  if(stopped())return false;
  renderer.initTexture(texture);
  if(performance.now()-began>Math.max(12,slice)){await new Promise(next=>setTimeout(next));began=performance.now();}
 }
 // The page may close or drop a surface while the driver works, so never wait on those.
 onQueued?.();
 const total=programs.size;
 for(const limit=performance.now()+patience;performance.now()<limit&&!stopped();await pause()){
  began=performance.now();
  for(const program of programs){
   if(!program.program){programs.delete(program);continue;}
   if(!program.isReady())continue;
   // The first use of a program looks up its inputs. Left to the first frame, dozens add up to a pause.
   program.getUniforms();program.getAttributes();programs.delete(program);
   if(performance.now()-began>slice)break;
  }
  onProgress?.(1-programs.size/total);
  if(!programs.size)break;
 }
 return !stopped();
}

/** Returns a function that draws only the given meshes, into a single dot, and puts everything back. */
function soloist({renderer,scene,camera,target}){
 const alone=31,eye=camera.clone(),lights=[],dot=new Vector4(0,0,1,1);eye.layers.set(alone);
 scene.traverseVisible(o=>{if(o.isLight)lights.push(o);});
 const area=target?target.scissor.clone():renderer.getScissor(new Vector4()),limited=target?target.scissorTest:renderer.getScissorTest();
 const crop=(box,on)=>{if(target){target.scissor.copy(box);target.scissorTest=on;}else{renderer.setScissor(box);renderer.setScissorTest(on);}};
 return meshes=>{
  const undo=[],previous=renderer.getRenderTarget(),mask=o=>{const {mask}=o.layers;undo.push(()=>{o.layers.mask=mask;});o.layers.enable(alone);};
  for(const mesh of meshes){
   for(let o=mesh;o;o=o.parent)if(!o.visible){const hidden=o;o.visible=true;undo.push(()=>{hidden.visible=false;});}
   mask(mesh);const {frustumCulled}=mesh;mesh.frustumCulled=false;undo.push(()=>{mesh.frustumCulled=frustumCulled;});
  }
  for(const light of lights){
   mask(light);
   // A shadow drawn now would hold nothing but these objects.
   if(light.shadow?.needsUpdate){light.shadow.needsUpdate=false;undo.push(()=>{light.shadow.needsUpdate=true;});}
  }
  crop(dot,true);renderer.setRenderTarget(target);
  try{renderer.render(scene,eye);}
  finally{for(const back of undo.reverse())back();crop(area,limited);renderer.setRenderTarget(previous);}
 };
}
/**
 * New detail can bring twelve megabytes of shapes, which the first frame to show it would send to the
 * graphics card at once. Send them in portions by drawing them into `target`, after `drawFirst`.
 */
export async function sendShapes({renderer,scene,camera,target,meshes,portion=1<<20,stopped=()=>false}){
 const draw=soloist({renderer,scene,camera,target}),sent=new Set();let group=[],size=0;
 const flush=async()=>{if(!group.length)return;draw(group.filter(o=>{let top=o;while(top.parent)top=top.parent;return top===scene;}));group=[];size=0;await driverDone(renderer);};
 for(const mesh of meshes){
  if(stopped())return;
  const {geometry}=mesh;if(mesh.isReflector||mesh.count===0||!geometry.attributes.position||!mesh.isInstancedMesh&&sent.has(geometry))continue;
  sent.add(geometry);group.push(mesh);
  for(const a of [...Object.values(geometry.attributes),geometry.index,mesh.instanceMatrix])size+=(a?.data?.array??a?.array)?.byteLength??0;
  if(size>portion)await flush();
 }
 if(!stopped())await flush();
}

/**
 * Preparing a surface is not the end of it: the graphics driver finishes each kind the first time it
 * is drawn into a given picture. Draw one of each into a single dot of `target` and let the driver
 * finish it before the next, so a picture full of new surfaces does not stop the page.
 * Call it after `warmSurfaces` for the same picture. `done` remembers kinds between calls.
 * Without a target it draws in the corner of the page's own canvas, which must be covered.
 */
export async function drawFirst({renderer,scene,camera,target=null,layers=camera.layers,also=[],done=new Set(),markOnly=false,patience=4000,onProgress,stopped=()=>false}){
 const kinds=new Map(),draw=soloist({renderer,scene,camera,target});
 const shape=g=>Object.entries(g.attributes).map(([name,a])=>[name,a.itemSize,a.normalized,(a.data?.array??a.array).constructor.name,a.data?.stride].join()).join(';');
 const gather=o=>{
  // `holdArrivals` keeps things on no layer at all. Those need this most: they are about to be let in.
  if(!o.isMesh||o.isReflector||o.count===0||o.layers.mask&&!o.layers.test(layers)||!o.geometry.attributes.position)return;
  const materials=[o.material].flat();
  // Surfaces that share a program and are blended alike share this last step too.
  const kind=[...materials.map(m=>[renderer.properties.get(m).currentProgram?.id??m.uuid,m.side,m.transparent,m.blending,m.depthWrite,m.depthTest,m.colorWrite].join()),!!o.isInstancedMesh,!!o.instanceColor,shape(o.geometry)].join();
  if(!kinds.has(kind)&&!done.has(kind))kinds.set(kind,o);
 };
 scene.traverseVisible(gather);for(const root of also)root.traverse(gather);
 // A device that has drawn all this before has nothing to finish.
 if(markOnly){for(const kind of kinds.keys())done.add(kind);return true;}
 const pending=[...kinds].map(([kind,mesh])=>({kind,mesh,waiting:null,limit:0})),total=pending.length;let drawn=0;
 /** Whichever is built comes first, so this can start while the driver still builds the others. */
 const ready=()=>{
  for(const entry of pending){
   if(!entry.waiting){entry.waiting=[...programsOf({renderer,scene,camera,target},entry.mesh)];entry.limit=performance.now()+patience;}
   entry.waiting=entry.waiting.filter(program=>program.program&&!program.isReady());
   if(!entry.waiting.length||performance.now()>entry.limit)return pending.splice(pending.indexOf(entry),1)[0];
  }
 };
 while(pending.length){
  if(stopped())return false;
  const entry=ready();if(!entry){await pause();continue;}
  const {kind,mesh,waiting}=entry;if(waiting.length)continue;
  // Its place in the campus may have been taken over while waiting.
  let top=mesh;while(top.parent)top=top.parent;if(top!==scene)continue;
  draw([mesh]);done.add(kind);
  // Ask for the next one only when the driver is through with this one, without holding up the page.
  await driverDone(renderer);onProgress?.(++drawn/total);
 }
 return true;
}
