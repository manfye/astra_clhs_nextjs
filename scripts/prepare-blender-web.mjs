/** Package the Blender explorer for Next.js public hosting. Source assets stay in blender/game. */
import {cp,mkdir,readFile,writeFile,readdir,rm,stat} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {packageCampusOverview} from './package-campus-overview.mjs';
import {selectWebAsset} from './select-web-asset.mjs';
const root=process.cwd(),source=path.join(root,'blender/game'),dest=path.join(root,'public/campus');await mkdir(dest,{recursive:true});
// An incremental local build may still contain the retired arena entry points.
for(const name of ['zombie-arena.mjs','zombie-arena.css','spore-basin.mjs'])await rm(path.join(dest,name),{force:true});
await mkdir(path.join(dest,'data'),{recursive:true});
for(const name of ['campus-building-studies.mjs','gym-study.mjs','library-study.mjs','clock-crown-study.mjs','comprehensive-building-study.mjs','courtyard-studies.mjs','memorial-study.mjs','front-street-study.mjs','entrance-tree-study.mjs','form6-walkway-study.mjs','hall-roof-study.mjs'])await cp(path.join(root,'data',name),path.join(dest,'data',name));
await mkdir(path.join(dest,'references'),{recursive:true});
for(const image of ['memorial-2025-cc0.jpg','chung-ling-class-of-1925.webp']){
 await cp(path.join(root,'data/references/online',image),path.join(dest,'references',image));
}
const optimizedRoot=path.join(root,'blender/web-assets');
const manifest=await readFile(path.join(optimizedRoot,'manifest.json'),'utf8').then(JSON.parse).catch(()=>null);
// Only an explicit download requests the assembled model.
const portable=path.join(root,'blender/exports/chung-ling-school.glb');
await cp(portable,path.join(dest,'chung-ling-school.glb')).catch(error=>{
 if(error.code!=='ENOENT')throw error;
});
let optimizedCount=0;
const registry=JSON.parse(await readFile(new URL('./campus-runtime-assets.json',import.meta.url),'utf8'));
const coreAsset=registry.find(entry=>entry.overview);
const assets=registry.map(entry=>entry.source??entry);
for(const file of [...assets,...(await readdir(source,{recursive:true})).filter(f=>f.endsWith('.mjs'))]){await mkdir(path.dirname(path.join(dest,file)),{recursive:true});const selected=file.endsWith('.glb')?await selectWebAsset(source,optimizedRoot,file,manifest):{path:path.join(source,file),optimized:false};await cp(selected.path,path.join(dest,file));if(selected.optimized)optimizedCount++;}
await mkdir(path.join(dest,'vendor/three'),{recursive:true});
// Keep the public module URL shared by the viewer, studies and offline exporter.
const threeBuild=path.join(root,'node_modules/three/build');
await cp(path.join(threeBuild,'three.module.min.js'),path.join(dest,'vendor/three/three.module.js'));
await cp(path.join(threeBuild,'three.core.min.js'),path.join(dest,'vendor/three/three.core.min.js'));
await cp(path.join(root,'node_modules/three/examples/jsm'),path.join(dest,'vendor/addons'),{recursive:true});
await cp(path.join(root,'node_modules/three/LICENSE'),path.join(dest,'vendor/THREE-LICENSE.txt'));
const coreFile=await packageCampusOverview(path.dirname(path.join(dest,coreAsset.source)),coreAsset);
const coreBytes=(await stat(path.join(dest,'campus',coreFile))).size;
const html=(await readFile(path.join(source,'campus-preview.html'),'utf8'))
 .replace('href="./campus/campus-game.glb"','data-bytes="'+coreBytes+'" href="./campus/'+coreFile+'"')
 .replaceAll('/node_modules/three/build/three.module.js','/campus/vendor/three/three.module.js')
 .replaceAll('/node_modules/three/examples/jsm/','/campus/vendor/addons/');
for(const file of (await readdir(source)).filter(f=>f.endsWith('.css')))await cp(path.join(source,file),path.join(dest,file));
const enginePreloads=['three.module.js','three.core.min.js'].map(file=>'<link rel="modulepreload" href="/campus/vendor/three/'+file+'">').join('');
function preloadEngine(page){return page.replace('</head>',enginePreloads+'</head>');}
await writeFile(path.join(dest,'index.html'),preloadEngine(html));
for(const file of ['locker-study.html','library-study.html','gym-study.html']){
 await writeFile(path.join(dest,file),preloadEngine(await readFile(path.join(source,file),'utf8')));
}
await cp(path.join(source,'zombie-arena.html'),path.join(dest,'zombie-arena.html'));
for(const id of ['destination','walk','reset','quality','light-mode','loading','status','retry','campus-map','tour-start']){
 if(!html.includes(`id="${id}"`))throw new Error(`Missing viewer control: ${id}`);
}
for(const file of (await readdir(source,{recursive:true})).filter(f=>f.endsWith('.mjs'))){
 const content=(await readFile(path.join(dest,file),'utf8')).replaceAll('../../data/','./data/');
 await writeFile(path.join(dest,file),content);
 for(const match of content.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g))await readFile(path.resolve(dest,path.dirname(file),match[1]));
}
// Bundle after copying authoring modules. Existing entry URLs and named exports
// remain usable by the offline exporter. Optional games keep their dynamic imports.
await build({
 entryPoints:['campus-viewer','library-study-viewer','gym-study-viewer','locker-study-viewer'].map(name=>path.join(source,name+'.mjs')),
 outdir:dest,format:'esm',platform:'browser',target:'es2022',bundle:true,splitting:true,minify:true,
 chunkNames:'modules/[name]-[hash]',outExtension:{'.js':'.mjs'},
 plugins:[{name:'shared-three',setup(build){
  build.onResolve({filter:/^three$/},()=>({path:'three',external:true}));
 }}]
});
// Keep recovery and return navigation independent of the larger room module graph.
await build({entryPoints:[path.join(source,'study-start.mjs')],outfile:path.join(dest,'study-start.mjs'),
 format:'esm',target:'es2022',platform:'browser',bundle:true,minify:true});
console.log(`Packaged shared campus viewer, styles, runtime assets and Three.js (${optimizedCount} verified optimized models).`);
