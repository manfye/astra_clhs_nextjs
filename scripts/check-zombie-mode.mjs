/** Browser regression for first-person entry, pulse, pointer lock, pause, return and touch. */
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
 await explorer.locator('#destination').selectOption('west-academic',{timeout:120000});
 await explorer.locator('#game-mode').selectOption('zombie');
 await explorer.locator('#brief').filter({hasText:'Clear three waves'}).waitFor();
 await desktop.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.activeElement?.id==='arena');
 await explorer.locator('#arena').click({position:{x:480,y:320}});
 await desktop.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.querySelector('#score')?.textContent==='1');
 await desktop.keyboard.press('Escape');
 await explorer.getByRole('heading',{name:'Paused'}).waitFor();
 await explorer.locator('#resume').click();
 await explorer.locator('#exit').click();
 await explorer.locator('#walk:enabled').waitFor({timeout:120000});
 assert.equal(await explorer.locator('#destination').inputValue(),'west-academic');
 await desktop.close();

 const mobile=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(new URL('/campus/zombie-arena.html',base).href);
 await mobile.locator('#brief').filter({hasText:'Move with the pad'}).waitFor();
 await mobile.locator('#pulse').tap();
 await mobile.waitForFunction(()=>document.querySelector('#score').textContent==='1');
 await mobile.locator('#pause').tap();await mobile.locator('#resume').tap();
 assert.equal(await mobile.locator('#overlay').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('Zombie FPS entry, mouse shot, pause/resume, destination return and touch shot passed.');
}finally{await browser.close();}
