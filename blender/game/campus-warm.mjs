/**
 * Prepare surfaces before they are first seen. A browser builds a program for each kind of
 * surface, and building many in one frame freezes the page. This spreads the work over small
 * slices and waits for the graphics driver in the background.
 */
const slice=4;
const pause=()=>new Promise(next=>setTimeout(next,16));
export async function warmSurfaces({renderer,scene,camera,root=scene,target=null,layers=null,stopped=()=>false}){
 const seen=new Set(),queue=[],programs=new Set();
 root.traverse(o=>{
  if(!o.isMesh||layers&&!o.layers.test(layers))return;
  // Skinned, instanced and coloured meshes each need their own version of a shared material.
  const kind=[!!o.isSkinnedMesh,!!o.isInstancedMesh,!!o.instanceColor,!!o.geometry.attributes.color,!!o.geometry.attributes.tangent,o.receiveShadow].join();
  const fresh=(Array.isArray(o.material)?o.material:[o.material]).filter(m=>m&&!seen.has(m.uuid+kind));
  if(!fresh.length)return;
  for(const m of fresh)seen.add(m.uuid+kind);queue.push(o);
 });
 let began=performance.now();
 for(const mesh of queue){
  if(stopped())return false;
  // Children are queued separately, so prepare this mesh alone.
  const {children}=mesh,previous=renderer.getRenderTarget();mesh.children=[];
  if(target)renderer.setRenderTarget(target);
  try{for(const m of renderer.compile(mesh,camera,scene)){const program=renderer.properties.get(m).currentProgram;if(program)programs.add(program);}}
  finally{if(target)renderer.setRenderTarget(previous);mesh.children=children;}
  if(performance.now()-began>slice){await pause();began=performance.now();}
 }
 // The page may close or drop a surface while the driver works, so never wait on those.
 for(const limit=performance.now()+15000;performance.now()<limit&&!stopped();await pause()){
  began=performance.now();
  for(const program of programs){
   if(!program.program){programs.delete(program);continue;}
   if(!program.isReady())continue;
   // The first use of a program looks up its inputs. Left to the first frame, dozens add up to a pause.
   program.getUniforms();program.getAttributes();programs.delete(program);
   if(performance.now()-began>slice)break;
  }
  if(!programs.size)break;
 }
 return !stopped();
}
