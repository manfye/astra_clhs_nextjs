/** Package the detailed viewer as a portable static school model with no external textures. */
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,mkdir,mkdtemp,rm,rename} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {packSchoolModel} from './pack-school-model.mjs';
import {exportInteriorStudies} from './export-interior-studies.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),publicDir=path.join(root,'public');
const output=path.resolve(process.argv[2]??path.join(root,'blender/exports/chung-ling-school.glb'));
const temp=await mkdtemp(path.join(tmpdir(),'clhs-school-export-'));
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),file=path.resolve(publicDir,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(publicDir+path.sep))throw new Error('Invalid asset path');
  const info=await stat(file);
  if(!info.isFile())throw new Error('Not an asset');
  res.writeHead(200,{'Content-Type':types[path.extname(file)]??'application/octet-stream','Content-Length':info.size});
  createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end();}
});
let browser;
try{
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/campus/index.html`);
 await page.locator('#walk:enabled').waitFor({timeout:150000});
 const download=page.waitForEvent('download',{timeout:300000});
 await page.evaluate(async()=>{
  const THREE=await import('three');
  const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
  const {getSchoolExportScene}=await import('./campus-viewer.mjs');
  const {prepareSchoolGeometry}=await import('./school-export-geometry.mjs');
  const prepare=prepareSchoolGeometry();
  const scene=await getSchoolExportScene();
  scene.updateMatrixWorld(true);
  const school=new THREE.Group();
  school.name='Chung Ling High School • Air Itam, Penang';
  school.userData={attribution:'Campus footprints © OpenStreetMap contributors, ODbL. https://www.openstreetmap.org/copyright',
   description:'Photo-informed architectural reconstruction. Building heights, room layouts and planting are approximate.',
   origin:[5.4032,100.2952],osmBoundaryWay:165209027,units:'metres'};
  let canopy;
  scene.traverse(o=>{if(o.isInstancedMesh&&o.material.name==='Canopy / vertex-coloured leaves'&&(!canopy||o.geometry.attributes.position.count<canopy.geometry.attributes.position.count))canopy=o;});
  const groups=new Map();
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.material.isShaderMaterial||!o.geometry.attributes.position?.count||o.count===0)return;
   if(o.name==='Campus / neutral context ground')return;
   for(let parent=o.parent;parent;parent=parent.parent)if(parent.userData.externalSetting)return;
   o.geometry.computeBoundingBox();
   const extent=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).getSize(new THREE.Vector3());
   if(!o.isInstancedMesh&&Math.max(extent.x,extent.z)>1500)return;
   const mesh=o.clone(false);
   // Store an actual leafy crown even for areas currently displayed as distant billboards.
   if(canopy&&o.material.name==='Canopy / shaded distant leaves'){mesh.geometry=canopy.geometry;mesh.material=canopy.material;}
   if(mesh.isInstancedMesh&&mesh.instanceColor?.count>mesh.count)mesh.instanceColor=new THREE.InstancedBufferAttribute(mesh.instanceColor.array.slice(0,mesh.count*3),3);
   // Preserve the decoded pixels when the exporter draws a source image to canvas.
   for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])
    for(const t of Object.values(m))if(t?.isTexture)t.userData.mimeType='image/png';
   prepare(mesh,o.matrixWorld);
   o.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
   mesh.matrixAutoUpdate=true;mesh.updateMatrix();
   let parent=o.parent;
   while(parent&&parent!==scene&&!parent.name)parent=parent.parent;
   const name=parent&&parent!==scene?parent.name:'Campus site and planting';
   if(!groups.has(name)){const group=new THREE.Group();group.name=name;school.add(group);groups.set(name,group);}
   groups.get(name).add(mesh);
  });
  const bytes=await new GLTFExporter().parseAsync(school,{binary:true,onlyVisible:true});
  const blob=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.download='school.glb';a.href=blob;a.click();
 });
 const raw=path.join(temp,'school.glb');await (await download).saveAs(raw);
 if(!process.argv[2])await exportInteriorStudies(page,root,temp,path.join(path.dirname(output),'studies'));
 await browser.close();browser=null;
 const intermediate=path.join(temp,'portable.glb');
 const result=spawnSync('python3',[path.join(root,'scripts/optimize-web-assets.py'),'--file',raw,intermediate],{stdio:'inherit'});
 if(result.status!==0)throw new Error('Portable GLB compression failed');
 await mkdir(path.dirname(output),{recursive:true});
 // The temporary directory may be on a different volume. Stage beside the output.
 const {copyFile}=await import('node:fs/promises');
 const staged=output+'.'+process.pid+'.tmp';
 const packed=path.join(temp,'final.glb');
 await packSchoolModel(intermediate,packed,temp);
 await copyFile(packed,staged);
 await rename(staged,output);
 if(!process.argv[2])await copyFile(output,path.join(publicDir,'campus/chung-ling-school.glb'));
 console.log(`Saved ${output} (${(await stat(output)).size.toLocaleString()} bytes)`);
}finally{
 await browser?.close();await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});
}
