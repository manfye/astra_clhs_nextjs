/** Browser regression for in-campus first-person entry, mouse look, bell, return and touch. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const base=process.env.CAMPUS_TEST_URL??'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
 const desktop=await browser.newPage({viewport:{width:960,height:640}});
 desktop.on('pageerror',e=>errors.push(e.message));
 await desktop.goto(base);
 const explorer=desktop.frameLocator('iframe');
 await explorer.locator('#walk:enabled').waitFor({timeout:120000});
 const served=desktop.frames().find(frame=>frame.url().includes('/campus/'));
 const carRequested=()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/blue-kancil.glb'));
 assert.equal(await served.evaluate(carRequested),false,'Overview defers the parked car');
 await desktop.keyboard.down('w');
 try{
  await explorer.locator('body.walking').waitFor();
  await served.waitForFunction(()=>Number(document.querySelector('#render-stats').dataset.camera.split(',')[1])<10);
  const start=await served.evaluate(()=>document.querySelector('#render-stats').dataset.camera.split(',').map(Number));
  await served.waitForFunction(([x,,z])=>{
   const current=document.querySelector('#render-stats').dataset.camera.split(',').map(Number);
   return Math.hypot(current[0]-x,current[2]-z)>.12;
  },start);
 }finally{await desktop.keyboard.up('w');}
 await desktop.keyboard.press('Escape');
 await explorer.locator('#destination').selectOption('cars-view');
 await served.waitForFunction(carRequested);
 await explorer.locator('#destination').selectOption('west-academic',{timeout:120000});
 await explorer.getByRole('button',{name:'Campus zombie escape'}).click();
 await explorer.locator('body.walking.outbreak').waitFor();
 await explorer.locator('#outbreak-guide').filter({hasText:'Amber signal'}).waitFor();
 const canvas=explorer.locator('body > canvas');
 await canvas.click({position:{x:480,y:350}});
 await served.waitForFunction(()=>document.pointerLockElement===document.querySelector('body > canvas'));
 const yaw=await served.evaluate(()=>document.querySelector('#render-stats').dataset.camera.split(',')[3]);
 await desktop.mouse.move(570,370);
 await served.waitForFunction(angle=>document.querySelector('#render-stats').dataset.camera.split(',')[3]!==angle,yaw);
 await explorer.locator('#jelly-count').filter({hasText:'1 jelly popped'}).waitFor();
 await desktop.mouse.down();await desktop.mouse.up();
 await desktop.keyboard.press('Space');
 await explorer.locator('#chime-state').filter({hasText:'Frozen'}).waitFor();
 assert(await explorer.locator('#outbreak-chime').isDisabled());
 const campusUrl=desktop.frames().find(frame=>frame.url().includes('/campus/')).url();
 assert.match(campusUrl,/index\.html/);
 await desktop.keyboard.press('Escape');
 await explorer.locator('#outbreak-hud').waitFor({state:'hidden'});
 assert.equal(await explorer.locator('#destination').inputValue(),'west-academic');
 await explorer.getByRole('button',{name:'Menu',exact:true}).click();
 await explorer.locator('#map-panel summary').click();
 await explorer.locator('#campus-map').waitFor();
 await desktop.keyboard.press('Escape');
 await explorer.locator('#tools-panel').waitFor({state:'hidden'});
 assert.equal(await explorer.locator('a[href*="zombie-arena"]').count(),0);
 await desktop.goto(base+'/campus/zombie-arena.html?return=field-view');
 await desktop.locator('body.walking.outbreak').waitFor({timeout:120000});
 assert.equal(await desktop.locator('#destination').inputValue(),'field-view');
 await desktop.close();

 const mobile=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(base);
 const phone=mobile.frameLocator('iframe');
 await phone.locator('#walk:enabled').waitFor({timeout:120000});
 assert((await phone.locator('.explore').boundingBox()).height<=62,'Phone toolbar fits one row');
 await phone.getByRole('button',{name:'Menu',exact:true}).tap();
 await phone.locator('#settings>summary').tap();
 await phone.locator('#quality').selectOption('low');
 await mobile.reload();
 await phone.getByRole('button',{name:'Menu',exact:true}).tap();
 await phone.locator('#settings>summary').tap();
 assert.equal(await phone.locator('#quality').inputValue(),'low');
 await phone.locator('#reset:enabled').tap();
 assert.equal(await phone.locator('#tools-panel').isVisible(),false);
 await phone.getByRole('button',{name:'Campus zombie escape'}).tap({timeout:120000});
 await phone.locator('.game-joystick-zone.active').waitFor();
 await phone.locator('#outbreak-fire').tap();
 await phone.locator('#outbreak-points').filter({hasText:'25 pts'}).waitFor();
 await phone.locator('#outbreak-chime').tap();
 await phone.locator('#chime-state').filter({hasText:'Frozen'}).waitFor();
 await phone.getByRole('button',{name:'Exit game'}).tap();
 assert.equal(await phone.locator('#outbreak-hud').isVisible(),false);
 assert.equal(await phone.locator('a[href*="zombie-arena"]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('First-person campus rounds, jelly hits, scoring, mouse look, bell, touch controls and legacy bookmark return passed.');
}finally{await browser.close();}
