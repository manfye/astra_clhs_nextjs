/** Package the Blender explorer for Next.js public hosting. Source assets stay in blender/game. */
import {constants} from 'node:fs';
import {access,copyFile,mkdir,readFile,writeFile,readdir,rm,stat} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {packageCampusOverview} from './package-campus-overview.mjs';
import {selectLeanCampus,selectWebAsset} from './select-web-asset.mjs';
import site from '../data/campus-site.json' with {type:'json'};
const root=process.cwd(),source=path.join(root,'blender/game'),dest=path.join(root,'public/campus');await mkdir(dest,{recursive:true});
// Reflink large checked-in models where the local filesystem supports it.
const copy=(from,to)=>copyFile(from,to,constants.COPYFILE_FICLONE);
const sourceFiles=await readdir(source,{recursive:true});
const moduleFiles=sourceFiles.filter(file=>file.endsWith('.mjs'));
const viewerEntries=['campus-viewer.mjs','library-study-viewer.mjs','gym-study-viewer.mjs','locker-study-viewer.mjs'];
const studyStart='study-start.mjs';
const entries=new Set([...viewerEntries,studyStart]);
// An incremental local build may still contain the retired arena entry points.
for(const name of ['zombie-arena.mjs','zombie-arena.css','spore-basin.mjs'])await rm(path.join(dest,name),{force:true});
await mkdir(path.join(dest,'data'),{recursive:true});
for(const name of ['campus-building-studies.mjs','gym-study.mjs','library-study.mjs','clock-crown-study.mjs','centre-block-study.mjs','front-stair-study.mjs','frontage-columns.mjs','comprehensive-building-study.mjs','courtyard-studies.mjs','memorial-study.mjs','front-street-study.mjs','entrance-tree-study.mjs','form6-walkway-study.mjs','hall-roof-study.mjs'])await copy(path.join(root,'data',name),path.join(dest,'data',name));
await mkdir(path.join(dest,'references'),{recursive:true});
for(const image of ['memorial-2025-cc0.jpg','chung-ling-class-of-1925.webp']){
 await copy(path.join(root,'data/references/online',image),path.join(dest,'references',image));
}
const optimizedRoot=path.join(root,'blender/web-assets');
const manifest=await readFile(path.join(optimizedRoot,'manifest.json'),'utf8').then(JSON.parse).catch(()=>null);
// Only an explicit download requests the assembled model.
const portable=path.join(root,'blender/exports/chung-ling-school.glb');
await copy(portable,path.join(dest,'chung-ling-school.glb')).catch(error=>{
 if(error.code!=='ENOENT')throw error;
});
let optimizedCount=0;
const registry=JSON.parse(await readFile(new URL('./campus-runtime-assets.json',import.meta.url),'utf8'));
const coreAsset=registry.find(entry=>entry.overview);
const assets=registry.map(entry=>entry.source??entry);
const outputDirectories=new Set([...assets,...moduleFiles].map(file=>path.dirname(path.join(dest,file))));
await Promise.all([...outputDirectories].map(dir=>mkdir(dir,{recursive:true})));
for(const file of assets){
 const selected=file.endsWith('.glb')?await selectWebAsset(source,optimizedRoot,file,manifest):{path:path.join(source,file),optimized:false};
 const lean=file===coreAsset.source&&!process.env.FULL_CAMPUS?await selectLeanCampus(root,selected.path):null;
 await copy(lean??selected.path,path.join(dest,file));
 if(selected.optimized)optimizedCount++;
}
await mkdir(path.join(dest,'vendor/three'),{recursive:true});
// Keep the public module URL shared by the viewer, studies and offline exporter.
const threeBuild=path.join(root,'node_modules/three/build');
await copy(path.join(threeBuild,'three.module.min.js'),path.join(dest,'vendor/three/three.module.js'));
await copy(path.join(threeBuild,'three.core.min.js'),path.join(dest,'vendor/three/three.core.min.js'));
await rm(path.join(dest,'vendor/three/three.core.js'),{force:true}); // Retired unminified engine.
await copy(path.join(root,'node_modules/three/LICENSE'),path.join(dest,'vendor/THREE-LICENSE.txt'));
const coreFile=await packageCampusOverview(path.dirname(path.join(dest,coreAsset.source)),coreAsset);
const coreBytes=(await stat(path.join(dest,'campus',coreFile))).size;
const html=(await readFile(path.join(source,'campus-preview.html'),'utf8'))
 .replace('href="./campus/campus-game.glb"','data-bytes="'+coreBytes+'" href="./campus/'+coreFile+'"')
 .replaceAll('/node_modules/three/build/three.module.js','/campus/vendor/three/three.module.js')
 .replaceAll('/node_modules/three/examples/jsm/','/campus/vendor/addons/');
for(const file of sourceFiles.filter(file=>!file.includes(path.sep)&&file.endsWith('.css')))await copy(path.join(source,file),path.join(dest,file));
const enginePreloads=['three.module.js','three.core.min.js'].map(file=>'<link rel="modulepreload" href="/campus/vendor/three/'+file+'">').join('');
// The viewer and its standalone studies also open directly, outside the Next.js layout.
function packagePage(html, page, preloads) {
 const escape = value => String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const canonical = new URL(page.path,site.origin).href;
 const preview = page.image ?? site.image;
 const image = new URL(preview.path,site.origin).href;
 const tags = {
  description:page.description,
  'og:type':'website', 'og:site_name':site.name, 'og:locale':'en_MY',
  'og:title':page.title, 'og:description':page.description, 'og:url':canonical,
  'og:image':image, 'og:image:alt':preview.alt, 'og:image:type':'image/jpeg',
  'og:image:width':site.image.width, 'og:image:height':site.image.height,
  'twitter:card':'summary_large_image', 'twitter:title':page.title, 'twitter:description':page.description,
  'twitter:image':image, 'twitter:image:alt':preview.alt,
 };
 const metadata = Object.entries(tags).map(([key,value]) =>
  `<meta ${key.startsWith('og:')?'property':'name'}="${key}" content="${escape(value)}">`
 ).join('\n');
 return html.replace(/<title>[^<]*<\/title>/, `<title>${escape(page.title)}</title>`)
  .replace('</head>',`<link rel="canonical" href="${escape(canonical)}"><link rel="icon" href="/icon.svg">\n${metadata}\n${enginePreloads}${preloads}</head>`);
}
await copy(path.join(source,'zombie-arena.html'),path.join(dest,'zombie-arena.html'));
for(const id of ['destination','walk','reset','quality','light-mode','loading','status','retry','campus-map','tour-start']){
 if(!html.includes(`id="${id}"`))throw new Error(`Missing viewer control: ${id}`);
}
const references=new Set([...entries].map(file=>path.join(dest,file)));
await Promise.all(moduleFiles.filter(file=>!entries.has(file)).map(async file=>{
 const content=(await readFile(path.join(source,file),'utf8')).replaceAll('../../data/','./data/');
 await writeFile(path.join(dest,file),content);
 for(const match of content.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g))references.add(path.resolve(dest,path.dirname(file),match[1]));
}));
// Existing entry URLs and named exports still work for the offline exporter.
// Optional games keep their dynamic imports.
const {metafile}=await build({
 entryPoints:viewerEntries.map(name=>path.join(source,name)),
 outdir:dest,format:'esm',platform:'browser',target:'es2022',bundle:true,splitting:true,minify:true,
 metafile:true,
 chunkNames:'modules/[name]-[hash]',outExtension:{'.js':'.mjs'},
 plugins:[{name:'shared-three',setup(build){
  build.onResolve({filter:/^three$/},()=>({path:'three',external:true}));
 }}]
});
// Keep recovery and return navigation independent of the larger room module graph.
await build({entryPoints:[path.join(source,studyStart)],outfile:path.join(dest,studyStart),
 format:'esm',target:'es2022',platform:'browser',bundle:true,minify:true});
await Promise.all([...references].map(file=>access(file)));

// Publish only the add-ons used by the viewer and studies, plus the codecs
// fetched at runtime and the exporter imported by scripts/export-school.mjs.
const addonsPrefix='node_modules/three/examples/jsm/';
const addonsSource=path.join(root,addonsPrefix);
const addonsDest=path.join(dest,'vendor/addons');
const addonFiles=new Set([
 ...Object.keys(metafile.inputs).filter(file=>file.startsWith(addonsPrefix)).map(file=>file.slice(addonsPrefix.length)),
 'exporters/GLTFExporter.js',
 ...['draco_decoder.js','draco_decoder.wasm','draco_wasm_wrapper.js'].map(file=>'libs/draco/gltf/'+file),
]);
await mkdir(addonsDest,{recursive:true});
const oldAddons=await readdir(addonsDest,{recursive:true,withFileTypes:true});
await Promise.all(oldAddons.filter(entry=>!entry.isDirectory()).map(entry=>{
 const file=path.join(entry.parentPath??entry.path,entry.name);
 const relative=path.relative(addonsDest,file).split(path.sep).join('/');
 if(!addonFiles.has(relative))return rm(file,{force:true});
}));
await Promise.all([...addonFiles].map(async file=>{
 const target=path.join(addonsDest,file);
 await mkdir(path.dirname(target),{recursive:true});
 await copy(path.join(addonsSource,file),target);
}));

// Fetch the shared static imports with the entry point. Game modules stay on demand.
function staticModulePreloads(entry){
 const prefix='public/campus/';
 const files=new Set();
 function visit(file){
  for(const dependency of metafile.outputs[file].imports){
   if(dependency.external||dependency.kind!=='import-statement'||files.has(dependency.path))continue;
   files.add(dependency.path);
   visit(dependency.path);
  }
 }
 visit(prefix+entry);
 return [...files].map(file=>`<link rel="modulepreload" href="./${file.slice(prefix.length)}">`).join('');
}
await writeFile(path.join(dest,'index.html'),packagePage(html,site.pages.home,staticModulePreloads(viewerEntries[0])));
for(const page of [site.pages.locker,site.pages.library,site.pages.gym]){
 const file=path.basename(page.path);
 const entry=file.replace('.html','-viewer.mjs');
 await writeFile(path.join(dest,file),packagePage(await readFile(path.join(source,file),'utf8'),page,staticModulePreloads(entry)));
}
await rm(path.join(dest,'campus/campus-overview.glb'),{force:true});
console.log(`Packaged shared campus viewer, styles, runtime assets and Three.js (${optimizedCount} verified optimized models).`);
