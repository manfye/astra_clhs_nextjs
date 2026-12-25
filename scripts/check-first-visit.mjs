// Opens the real viewer as a device that has never been here, and reports anything that stops the page.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const base=process.env.CAMPUS_TEST_URL||'http://localhost:3000',limit=Number(process.env.FIRST_VISIT_FREEZE_MS)||700;
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']});
try{for(const walk of [false,true])for(const phone of [true,false]){
 const page=await browser.newPage(phone?{viewport:{width:390,height:664},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1100,height:700}}),problems=[];
 page.on('pageerror',error=>problems.push(error.message));page.on('console',message=>/GL_INVALID|WebGL.*error/i.test(message.text())&&problems.push(message.text()));
 await page.route('**/api/campus-notes?**',route=>route.fulfill({json:{notes:[],cursor:null}}));
 await page.addInitScript(digits=>{
  // A slightly different constant keeps the computer from reusing surfaces it built before.
  const gl=WebGL2RenderingContext.prototype,{shaderSource,linkProgram}=gl;Error.stackTraceLimit=40;
  gl.shaderSource=function(shader,text){return shaderSource.call(this,shader,text.replace('0.3183098861837907','0.318'+digits));};
  // A surface first asked for by a frame, not by the preparation before it, holds that frame up.
  globalThis.late=[];gl.linkProgram=function(program){
   const text=this.getShaderSource(this.getAttachedShaders(program)[1])||'',type=text.match(/#define SHADER_TYPE (.*)/)?.[1];
   if(/^Mesh(Standard|Physical|Depth)/.test(type)&&!new Error().stack.includes('.compile '))late.push(text.match(/#define SHADER_NAME (.*)/)?.[1]||(/MeshDepth/.test(type)?'shadow':'unnamed'));
   return linkProgram.call(this,program);
  };
  globalThis.gaps=[];let last=performance.now();const tick=now=>{gaps.push(now-last);last=now;requestAnimationFrame(tick);};requestAnimationFrame(tick);
 },String(1000000+Math.floor(Math.random()*8999999)));
 const check=async stage=>{
  const {late,worst}=await page.evaluate(()=>({late:globalThis.late.splice(0),worst:Math.max(0,...globalThis.gaps.splice(0))}));
  console.log(`${phone?'phone':'computer'} · ${stage}: longest pause ${Math.round(worst)} ms`);
  assert.deepEqual(late,[],`${stage}: every surface is prepared before it is drawn`);assert(worst<limit,`${stage}: the page stops for ${Math.round(worst)} ms`);
 };
 await page.goto(base+'/campus/index.html'+(walk?'?view=near':''));await page.locator('#outbreak-start:enabled').waitFor({timeout:120000});await check('opening');
 if(walk){
  await page.locator('#walk').click();await page.locator('body.walking').waitFor();await page.waitForTimeout(9000);await check('walking at once');
  assert.deepEqual(problems,[]);await page.close();continue;
 }
 // Look around while the finishing details arrive.
 const {width,height}=page.viewportSize(),x=width/2,y=height*.45;
 await page.mouse.move(x,y);await page.mouse.down();for(let i=0;i<220;i++){await page.mouse.move(x+Math.sin(i/12)*60,y);await page.waitForTimeout(25);}await page.mouse.up();await check('looking around');
 await page.locator('#outbreak-start').click();await page.waitForTimeout(8000);await check('zombie briefing');
 await page.locator('#outbreak-play').click();await page.waitForTimeout(4000);await check('round');
 assert.deepEqual(problems,[]);await page.close();
}}finally{await browser.close();}
console.log('A first visit opens, looks around and starts a round or a walk without a freeze.');
