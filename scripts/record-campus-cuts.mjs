/**
 * Authoring step: opens the campus and notes which boxes the viewer always cuts out of each
 * part before the first view. `npm run build:lean` leaves out what lies wholly inside them.
 * Run it against a local server after changing the cuts: npm run record:cuts, then build:lean.
 * With --check it only confirms that the page still makes every recorded cut.
 */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright-core';

const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader']});
async function record(options){
 const page=await browser.newPage(options);
 // Every other model is refused, so cuts that make room for one of them are not recorded:
 // the original part must still be whole if that download fails.
 await page.route('**/*.glb',route=>/campus-overview-/.test(route.request().url())?route.continue():route.abort());
 await page.route('**/api/**',route=>route.abort());
 await page.route('**/campus-viewer.mjs',async route=>{
  const response=await route.fetch();let body=await response.text(),cutters=0,scenes=0;
  body=body.replace(/function ([\w$]+)\(([\w$]+),([\w$]+),([\w$]+)\)\{(?=let [\w$]+=Object\.entries\(\2\.attributes\))/,(_,name,g,m,b)=>{cutters++;return `function ${name}(g,m,b){const next=${name}Cut(g,m,b);if(next)(globalThis.__cuts??=[]).push({from:g.uuid,to:next.uuid,matrix:m.toArray(),box:[...b.min.toArray(),...b.max.toArray()]});return next;}function ${name}Cut(${g},${m},${b}){`;})
   .replace(/(?<=const |let |,)([\w$]+)=await ([\w$]+)\(([\w$]+),([\w$]+)=>\{if\(([\w$]+)\.dataset\.phase!=="download"\)return;/,(text,campus,load,url,event)=>{if(!campus)return text;scenes++;return text.replace(`await ${load}(`,`globalThis.__campus=await ${load}(`);});
  assert.deepEqual([cutters,scenes],[1,1],'The viewer exposes its cuts and its campus');await route.fulfill({response,body});
 });
 await page.goto(base+'/campus/index.html?view=near');await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:60000});await page.waitForTimeout(4000);
 const found=await page.evaluate(()=>{
  const made=new Map(__cuts.map(cut=>[cut.to,cut])),parts={};
  for(const [mesh,link] of __campus.parser.associations){
   if(!mesh.isMesh||link.meshes===undefined)continue;
   const boxes=[];let matrix;for(let cut=made.get(mesh.geometry.uuid);cut;cut=made.get(cut.from)){boxes.unshift(cut.box);matrix=cut.matrix;}
   if(boxes.length)parts[link.meshes]={matrix,boxes};
  }
  return {cuts:__cuts.length,parts};
 });
 await page.close();return found;
}
try{
 const desktop=await record({viewport:{width:1100,height:760}}),phone=await record({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 assert.deepEqual(phone.parts,desktop.parts,'Phones and computers cut the same parts');assert(Object.keys(desktop.parts).length>20);
 const file=new URL('../blender/web-assets/campus/campus-cuts.json',import.meta.url);
 if(process.argv.includes('--check')){
  // A recorded cut the page no longer makes would leave a hole where the model was trimmed.
  for(const [part,{matrix,boxes}] of Object.entries(JSON.parse(readFileSync(file)))){
   const now=desktop.parts[part];assert.deepEqual(now?.matrix,matrix,'Part '+part+' is still cut in the same place');
   for(const box of boxes)assert(now.boxes.some(other=>other.every((n,i)=>n===box[i])),'Part '+part+' is still cut by '+box);
  }
  console.log('PASS: the page still makes every cut that the opening model leaves out.');
 }else{writeFileSync(file,JSON.stringify(desktop.parts)+'\n');console.log('Recorded cuts:',desktop.cuts,'in',Object.keys(desktop.parts).length,'parts.');}
}finally{await browser.close();}
