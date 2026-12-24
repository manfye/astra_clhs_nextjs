/**
 * Finds what can never be seen from inside the school hall, by drawing every object in its own
 * colour from a grid of standing points. Needs the site running: CAMPUS_TEST_URL, port 3000 by default.
 * Run again after changing the hall, its doors or the campus model.
 */
import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {hallZone} from '../blender/game/campus-hall-sight.mjs';
const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000',browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:[]});
const most=new Map();let views=0;
for(const phone of [true,false]){
 const context=await browser.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1000,height:700}}),page=await context.newPage();
 let hooked=false;
 await page.route('**/campus-viewer.mjs',async route=>{const reply=await route.fetch(),body=(await reply.text()).replace(/(?<=campus:[\w$]+\.scene,)camera:([\w$]+)/g,(m,c)=>{hooked=true;return `camera:(globalThis.__camera=${c})`;});await route.fulfill({response:reply,body});});
 await page.goto(base+'/campus/index.html');await page.locator('#outbreak-start:enabled').click();if(!hooked)throw new Error('The viewer no longer exposes its camera to this script');
 await page.waitForTimeout(6000);await page.locator('label:has(input[value=defence])').click();await page.locator('#outbreak-play').click();await page.waitForTimeout(phone?2500:4000);
 const result=await page.evaluate(async zone=>{
  const T=await import('three'),scene=__camera.parent,list=[],width=320,height=240;
  document.querySelector('#outbreak-pause').click();await new Promise(next=>setTimeout(next,500));
  for(const o of scene.children)if(/zombie escape|^First-person/i.test(o.name))o.visible=false;
  scene.traverseVisible(o=>{if(o.isMesh&&o.layers.test(__camera.layers))list.push(o);});
  list.forEach((o,i)=>{if([o.material].flat().every(m=>m.transparent||m.transmission>0))o.visible=false;else o.material=new T.MeshBasicMaterial({color:new T.Color().setRGB(((i+1)&255)/255,((i+1)>>8)/255,0,T.LinearSRGBColorSpace),side:T.DoubleSide,fog:false,toneMapped:false});});
  const glass=list.map(o=>!o.visible);scene.background=scene.fog=scene.environment=null;
  const renderer=new T.WebGLRenderer({antialias:false}),target=new T.WebGLRenderTarget(width,height),camera=new T.PerspectiveCamera(80,width/height,.05,3000),pixels=new Uint8Array(width*height*4),most=new Float64Array(list.length);let views=0;
  for(let x=zone.x0;x<=zone.x1;x+=(zone.x1-zone.x0)/10)for(let z=zone.z0;z<=zone.z1;z+=(zone.z1-zone.z0)/20)for(let k=0;k<4;k++){
   camera.position.set(x,2.15,z);camera.rotation.set(0,k*Math.PI/2,0);camera.updateMatrixWorld(true);renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);views++;
   const count=new Uint32Array(list.length);for(let i=0;i<pixels.length;i+=4){const id=pixels[i]+pixels[i+1]*256;if(id&&id<=list.length)count[id-1]++;}
   count.forEach((n,i)=>{if(n>most[i])most[i]=n;});
  }
  return {views,seen:list.map((o,i)=>[o.name,glass[i]?Infinity:most[i]]).map(([name,n])=>[name,Number.isFinite(n)?n:1e9])};
 },hallZone);
 views+=result.views;for(const [name,n] of result.seen)if(name)most.set(name,Math.max(most.get(name)??0,n));
 await context.close();
}
await browser.close();
// A few stray pixels through a door gap are not worth drawing whole trees for.
const hidden=[...most].filter(([,n])=>n<=6).map(([name])=>name).sort();
fs.writeFileSync(new URL('../blender/game/campus-hall-hidden.mjs',import.meta.url),'// Written by scripts/build-hall-sight.mjs from '+views+' views. Do not edit.\nexport const hiddenFromHall='+JSON.stringify(hidden,null,1)+';\n');
console.log(hidden.length+' of '+most.size+' named objects are never seen from the hall.');
