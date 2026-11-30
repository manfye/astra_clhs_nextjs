import path from 'node:path';
import {copyFile,mkdir,rename} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

/** These photo studies have no confirmed campus placement. Export each in its own frame. */
export async function exportInteriorStudies(page,root,temp,directory){
 await mkdir(directory,{recursive:true});
 for(const [name,script,maker] of [
  ['library','library-study-geometry','makeLibraryStudy'],
  ['gym','gym-study-geometry','makeGymStudy'],
  ['locker-corridor','locker-corridor-study','makeLockerCorridor'],
 ]){
  const download=page.waitForEvent('download',{timeout:60000});
  await page.evaluate(async({script,maker,name})=>{
   const THREE=await import('three');
   const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
   const model=(await import('./'+script+'.mjs'))[maker]();
   model.userData.description='Standalone photo study. Campus placement and dimensions are unconfirmed.';
   model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const material=mesh.material,weave=material.alphaMap;
    if(weave&&!material.map){
     // glTF uses base-colour alpha. Preserve the library chair's woven cutouts.
     const {data,width,height}=weave.image,rgba=new Uint8Array(width*height*4).fill(255);
     for(let i=0;i<width*height;i++)rgba[4*i+3]=data[4*i+1];
     const tex=new THREE.DataTexture(rgba,width,height);
     tex.wrapS=weave.wrapS;tex.wrapT=weave.wrapT;tex.repeat.copy(weave.repeat);
     tex.magFilter=weave.magFilter;tex.minFilter=weave.minFilter;tex.generateMipmaps=true;
     tex.needsUpdate=true;material.map=tex;material.alphaMap=null;
    }
   });
   const bytes=await new GLTFExporter().parseAsync(model,{binary:true});
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
   link.download=name+'.glb';link.click();
  },{script,maker,name});
  const raw=path.join(temp,name+'.glb'),packed=path.join(temp,name+'-packed.glb');
  await (await download).saveAs(raw);
  const result=spawnSync('python3',[path.join(root,'scripts/optimize-web-assets.py'),'--file',raw,packed],{stdio:'inherit'});
  if(result.status!==0)throw new Error('Could not compress '+name);
  const output=path.join(directory,name+'.glb'),staged=output+'.'+process.pid+'.tmp';
  await copyFile(packed,staged);await rename(staged,output);
 }
}
