/**
 * Measures what can be seen from every patch of ground floor, by drawing the campus from thousands of
 * standing points. Solid objects are drawn in their own colour; glass and leaves are tested against them.
 * Needs the site running: CAMPUS_TEST_URL, port 3000 by default. Run again after changing the campus model.
 */
import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';
import {sightSources} from './sight-sources.mjs';
import {groundEye} from '../blender/game/campus-sight.mjs';
const json=file=>JSON.parse(fs.readFileSync(new URL('../blender/game/'+file,import.meta.url)));
const layout=json('campus/navigation.json'),navigation=createCampusNavigation(layout,json('dewan-collision.json'));
const cell=8,block=2.5,margin=2.5,points=[];
const xs=layout.boundary.map(p=>p.x??p[0]),zs=layout.boundary.map(p=>p.z??p[1]);
for(let x=Math.min(...xs);x<Math.max(...xs);x+=block)for(let z=Math.min(...zs);z<Math.max(...zs);z+=block){
 // Two well separated standing points for each block, so a doorway is looked through from both sides.
 const free=[];for(let i=.25;i<block;i+=.5)for(let j=.25;j<block;j+=.5)if(navigation.valid(x+i,z+j))free.push([x+i,z+j]);
 if(!free.length)continue;
 const first=free[0],last=free.reduce((a,b)=>Math.hypot(b[0]-first[0],b[1]-first[1])>Math.hypot(a[0]-first[0],a[1]-first[1])?b:a);
 for(const [px,pz] of last===first?[first]:[first,last]){const eye=navigation.floorAt(px,pz)+1.68;if(eye>groundEye.min&&eye<groundEye.max)points.push([+px.toFixed(2),+eye.toFixed(2),+pz.toFixed(2)]);}
}
const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000',browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:[]});
const sample=Number(process.env.SIGHT_SAMPLE??1),chosen=points.filter((_,i)=>i%sample===0),seen=new Map(),known=new Set();
console.log(points.length+' standing points');
for(const phone of [true,false]){
 const context=await browser.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1000,height:700}}),page=await context.newPage();
 page.setDefaultTimeout(0);let hooked=false;
 await page.route('**/campus-viewer.mjs',async route=>{const reply=await route.fetch(),body=(await reply.text()).replace(/campus:([\w$]+)\.scene,camera:([\w$]+)/g,(m,campus,c)=>{hooked=true;return `campus:(globalThis.__campus=${campus}.scene),camera:(globalThis.__camera=${c})`;});await route.fulfill({response:reply,body});});
 // Nothing may already be skipped, and visitors' notes stay out of the list.
 await page.route('**/campus/sight.json',route=>route.abort());await page.route('**/api/campus-notes?**',route=>route.fulfill({json:{notes:[],cursor:null}}));
 await page.goto(base+'/campus/index.html');await page.locator('#walk:enabled').waitFor();await page.waitForTimeout(8000);
 if(!hooked)throw new Error('The viewer no longer exposes its camera to this script');
 const result=await page.evaluate(async points=>{
  const T=await import('three'),{sightKey}=await import('/campus/campus-sight.mjs'),scene=__campus.parent,size=1024,pause=()=>new Promise(next=>setTimeout(next));
  const furnishing=scene.getObjectByName('Photo study / front classroom furnishings');if(furnishing)furnishing.visible=true;
  // Things that move, change or are too thin to measure stay out of the list, so they are always drawn.
  const list=[],moving=/net\b|net_|goal|hoop|zombie|^First-person|note|memor|keeper|ball|bell|clapper|student|mirror|sky|ground|hills|pigeon|bird|flag/i;
  scene.traverseVisible(o=>{if(o.isMesh&&!o.children.length&&o.layers.test(__camera.layers)&&o.count!==0)list.push(o);});
  const keys=[...new Set(list.map(sightKey))],named=k=>k&&!moving.test(k);
  const solid=[],soft=[];
  list.forEach((o,i)=>{
   const mats=[o.material].flat(),m=mats[0],lift={polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits};o.userData.id=i;o.instanceColor=null;
   if(mats.length>1||mats.some(m=>m.transparent||m.transmission>0||m.alphaTest>0||m.isShaderMaterial||m.visible===false)){soft.push(o);o.layers.set(3);o.material=new T.MeshBasicMaterial({...lift,side:T.DoubleSide,colorWrite:false,depthWrite:false,fog:false});}
   else{solid.push(o);o.layers.set(2);o.material=new T.MeshBasicMaterial({...lift,color:new T.Color().setRGB(((i+1)&255)/255,((i+1)>>8)/255,0,T.LinearSRGBColorSpace),side:m.side,fog:false,toneMapped:false});}
  });
  scene.background=scene.fog=scene.environment=null;scene.updateMatrixWorld();scene.matrixWorldAutoUpdate=false;
  const renderer=new T.WebGLRenderer({antialias:false}),gl=renderer.getContext(),target=new T.WebGLRenderTarget(size,size),camera=new T.PerspectiveCamera(90,1,.08,6000),pixels=new Uint8Array(size*size*4);
  renderer.autoClear=false;renderer.setClearColor(0,1);
  let current=null;const waiting=[],spare=[],found=points.map(()=>new Set());
  for(const o of soft){o.onBeforeRender=()=>{const q=spare.pop()??gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,q);waiting.push([q,o.userData.id,current]);};o.onAfterRender=()=>gl.endQuery(gl.ANY_SAMPLES_PASSED);}
  const collect=async all=>{while(waiting.length>(all?0:20000)){if(!gl.getQueryParameter(waiting[Math.min(waiting.length,4000)-1][0],gl.QUERY_RESULT_AVAILABLE)){await pause();continue;}for(const [q,id,at] of waiting.splice(0,4000)){if(gl.getQueryParameter(q,gl.QUERY_RESULT))found[at].add(id);spare.push(q);}}};
  const turns=[[0,0],[0,1],[0,2],[0,3],[1,0],[-1,0]],count=new Uint32Array(list.length+1);camera.rotation.order='YXZ';
  for(let p=0;p<points.length;p++){
   current=p;camera.position.fromArray(points[p]);
   for(const [up,turn] of turns){
    camera.rotation.set(up*Math.PI/2,turn*Math.PI/2+p*.37,0);camera.updateMatrixWorld(true);renderer.setRenderTarget(target);renderer.clear();
    camera.layers.set(2);renderer.render(scene,camera);camera.layers.set(3);renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,size,size,pixels);count.fill(0);const words=new Uint32Array(pixels.buffer);
    for(let i=0;i<words.length;i++)count[words[i]&65535]++;
    for(let i=1;i<count.length;i++)if(count[i])found[p].add(i-1);
   }
   if(p%8===0){await pause();await collect(false);}
  }
  await collect(true);
  const at=new Map(keys.map((k,i)=>[k,i]));
  return {known:keys.filter(named),keys,seen:found.map(ids=>[...new Set([...ids].map(id=>at.get(sightKey(list[id]))))]),error:gl.getError()};
 },chosen);
 if(result.error)throw new Error('Drawing failed: '+result.error);
 for(const key of result.known)known.add(key);
 result.seen.forEach((ids,i)=>{if(!seen.has(i))seen.set(i,new Set());for(const id of ids)seen.get(i).add(result.keys[id]);});
 console.log((phone?'phone':'computer')+': '+result.known.length+' named objects');await context.close();
}
await browser.close();
const keys=[...known].sort(),cellOf=v=>Math.floor(v/cell),x0=cellOf(Math.min(...points.map(p=>p[0]))),z0=cellOf(Math.min(...points.map(p=>p[2])));
const wide=cellOf(Math.max(...points.map(p=>p[0])))-x0+1,deep=cellOf(Math.max(...points.map(p=>p[2])))-z0+1;
const masks=[],cells=[];let hiddenTotal=0,used=0;
for(let cz=0;cz<deep;cz++)for(let cx=0;cx<wide;cx++){
 const left=(cx+x0)*cell,near=(cz+z0)*cell,inside=([x,,z],m)=>x>=left-m&&x<=left+cell+m&&z>=near-m&&z<=near+cell+m;
 if(!chosen.some(p=>inside(p,0))){cells.push(-1);continue;}
 const visible=new Set();chosen.forEach((p,i)=>{if(inside(p,margin))for(const key of seen.get(i))visible.add(key);});
 const bits=Buffer.alloc(Math.ceil(keys.length/8));keys.forEach((key,i)=>{if(!visible.has(key)){bits[i>>3]|=1<<(i&7);hiddenTotal++;}});used++;
 const text=bits.toString('base64');let i=masks.indexOf(text);if(i<0)i=masks.push(text)-1;cells.push(i);
}
fs.writeFileSync(new URL('../blender/game/campus/sight.json',import.meta.url),JSON.stringify({about:'Written by scripts/build-campus-sight.mjs. Do not edit.',points:chosen.length,sources:sightSources(),cell,x0,z0,wide,keys,masks,cells}));
console.log(`${used} patches of ground, ${masks.length} different; on average ${Math.round(hiddenTotal/used)} of ${keys.length} named objects are out of sight.`);
