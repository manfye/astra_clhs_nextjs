// Walks every reachable part of the campus in the real viewer and reports freezes, errors and places a visitor gets stuck.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {createCampusNavigation} from '../blender/game/campus-navigation.mjs';

const json=async file=>JSON.parse(await readFile(new URL('../blender/game/'+file,import.meta.url)));
const layout=await json('campus/navigation.json');layout.obstacles.push((await json('kancil/placement.json')).collision);
const navigation=createCampusNavigation(layout,await json('dewan-collision.json'));

/** Always continue to the nearest place not yet seen, using the same movement rules as a visitor. */
export function roam(start,{step=.5,block=4}={}){
 const cells=new Map(),around=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,z,floor)=>Math.round(x/step)+','+Math.round(z/step)+','+Math.round(floor);
 const place=(x,z,floor)=>{const k=key(x,z,floor);let cell=cells.get(k);if(!cell){cell={x,z,floor,k,seen:Math.floor(x/block)+','+Math.floor(z/block)+','+Math.round(floor/3),next:null};cells.set(k,cell);}return cell;};
 const exits=cell=>cell.next??=around.flatMap(([dx,dz])=>{
  let at={x:cell.x,z:cell.z,floor:cell.floor};
  for(let i=0;i<5;i++)at=navigation.move(at,dx*step/5,dz*step/5);
  return Math.hypot(at.x-cell.x-dx*step,at.z-cell.z-dz*step)<.01?[place(cell.x+dx*step,cell.z+dz*step,at.floor)]:[];
 });
 const [x,z]=start.map(n=>Math.round(n/step)*step);let here=place(x,z,navigation.floorAt(x,z));
 const seen=new Set([here.seen]),route=[here];
 while(true){
  const from=new Map([[here,null]]),queue=[here];let goal=null;
  for(let i=0;i<queue.length&&!goal;i++)for(const next of exits(queue[i])){
   if(from.has(next))continue;from.set(next,queue[i]);queue.push(next);if(!seen.has(next.seen)){goal=next;break;}
  }
  if(!goal)break;
  const leg=[];for(let c=goal;c!==here;c=from.get(c))leg.push(c);
  for(const cell of leg.reverse()){seen.add(cell.seen);route.push(cell);}
  here=goal;
 }
 return {route,blocks:seen.size,cells:cells.size};
}
const began=performance.now(),{route,blocks,cells}=roam([7,-119]);
const upstairs=route.filter(p=>p.floor>2).length;
console.log(`Route: ${Math.round(route.length*.5)} m, ${blocks} blocks, ${cells} cells, ${upstairs} upstairs, planned in ${Math.round(performance.now()-began)} ms`);
if(process.argv.includes('--plan'))process.exit();

const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000',limit=Number(process.env.ROAM_FREEZE_MS??150);
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader']});
const problems=new Map(),note=text=>problems.set(text,(problems.get(text)??0)+1);
try{
 const page=await browser.newPage({viewport:{width:1100,height:760}});
 page.on('pageerror',e=>note('Page error: '+e.message));page.on('crash',()=>note('The page crashed'));
 // The notes service needs its production token, so an unavailable answer is expected in a local preview.
 page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/status of 503/.test(m.text()))note(m.text().replace(/0x[\da-f]+/,'').slice(0,240));});
 // Borrow the running viewer's own walker instead of adding a test hook to the shipped page.
 await page.route('**/campus-viewer.mjs',async route=>{
  const response=await route.fetch();let body=await response.text(),found=0;
  body=body.replace(/(?<=campus:[\w$]+\.scene,)camera:([\w$]+),walker:([\w$]+),manifest:/,(_,c,w)=>(found++,`camera:(globalThis.__roam={camera:${c},walker:${w}},${c}),walker:${w},manifest:`))
   .replace(/canvas:([\w$]+)\.domElement,orbit:/,(_,r)=>(found++,`canvas:(globalThis.__renderer=${r}).domElement,orbit:`));
  assert.equal(found,2,'The viewer exposes its walker to the check');await route.fulfill({response,body});
 });
 // The computer keeps surfaces it has built before. A slightly different constant makes every run a first visit.
 await page.addInitScript(digits=>{const send=WebGL2RenderingContext.prototype.shaderSource;WebGL2RenderingContext.prototype.shaderSource=function(shader,text){return send.call(this,shader,text.replace('0.3183098861837907','0.318'+digits));};},String(1000000+Math.floor(Math.random()*8999999)));
 await page.goto(base+'/campus/index.html?view=near');await page.locator('#photo-open:enabled').waitFor({timeout:60000});await page.waitForTimeout(3000);
 await page.locator('#walk').click();await page.locator('body.walking').waitFor();await page.locator('body>canvas').first().focus();await page.keyboard.down('w');
 const report=await page.evaluate(async({points,limit})=>{
  const {camera,walker}=globalThis.__roam,info=globalThis.__renderer.info,frames=[],freezes=[],stuck=[],loads=()=>performance.getEntriesByType('resource').length;
  walker.start(points[0][0],points[0][1],7,-100,undefined,points[0][2]);
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));document.querySelector('body>canvas').dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));
  let i=1,tries=0,last=performance.now(),yaw=camera.rotation.y,programs=info.programs.length,loaded=loads();
  await new Promise(done=>{
   function step(now){
    const gap=now-last;last=now;frames.push(gap);
    if(gap>limit)freezes.push({ms:Math.round(gap),at:[camera.position.x,camera.position.y,camera.position.z].map(n=>+n.toFixed(1)),shaders:info.programs.length-programs,files:loads()-loaded});
    programs=info.programs.length;loaded=loads();
    for(let n=0;n<48&&i<points.length;n++){
     const [x,z,floor]=points[i],dx=x-camera.position.x,dz=z-camera.position.z;
     if(Math.hypot(dx,dz)<.1){i++;tries=0;continue;}
     camera.rotation.y=Math.atan2(-dx,-dz);walker.update(1/60);
     if(++tries>40){stuck.push([+camera.position.x.toFixed(1),+camera.position.z.toFixed(1),x,z]);tries=0;walker.start(x,z,x+dx,z+dz,undefined,floor);window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));}
    }
    // Render a steady walking view, not every small step of the route.
    const heading=camera.rotation.y;yaw+=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*.12;camera.rotation.y=yaw;
    if(i>=points.length||!walker.active)done();else requestAnimationFrame(step);
   }
   requestAnimationFrame(step);
  });
  frames.sort((a,b)=>a-b);
  return {reached:i,total:points.length,active:walker.active,frames:frames.length,median:frames[frames.length>>1],p99:frames[Math.floor(frames.length*.99)],worst:frames.at(-1),freezes,stuck,programs:info.programs.length,textures:info.memory.textures,geometries:info.memory.geometries};
 },{points:route.map(p=>[+p.x.toFixed(2),+p.z.toFixed(2),p.floor]),limit});
 const {freezes,stuck,...rest}=report;console.log(JSON.stringify(rest));
 for(const f of freezes)console.log('freeze',JSON.stringify(f));
 console.log('stuck',stuck.length,JSON.stringify(stuck.slice(0,12)));
 for(const [text,count] of problems)console.log('problem ×'+count,text);
 assert(report.active&&report.reached===report.total,'The visitor walked the whole route');
 assert.equal(freezes.length,0,'No pause is longer than '+limit+' ms');assert(stuck.length<=route.length*.001,'The visitor is not trapped');assert.equal(problems.size,0,'No browser errors');
 console.log('Walked every reachable place without a freeze, an error or a trap.');
}finally{await browser.close();}
