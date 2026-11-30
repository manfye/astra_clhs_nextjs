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
 await explorer.getByRole('button',{name:'Campus zombie escape'}).click();
 await explorer.locator('body.walking.outbreak').waitFor();
 await explorer.locator('#outbreak-guide').filter({hasText:'Amber signal'}).waitFor();
 const campusUrl=desktop.frames().find(frame=>frame.url().includes('/campus/')).url();
 assert.match(campusUrl,/index\.html/);
 await desktop.keyboard.press('Escape');
 await explorer.locator('#outbreak-hud').waitFor({state:'hidden'});
 assert.equal(await explorer.locator('#destination').inputValue(),'west-academic');
 await explorer.locator('#settings summary').first().click();
 await explorer.getByRole('link',{name:/Play Zombie FPS/}).click();
 await explorer.locator('#brief').filter({hasText:'Clear three waves'}).waitFor();
 await desktop.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.activeElement?.id==='arena');
 await explorer.locator('#arena').click({position:{x:480,y:320}});
 await desktop.waitForFunction(()=>document.querySelector('iframe')?.contentDocument?.querySelector('#score')?.textContent==='1');
 assert.equal(await explorer.locator('#remaining').textContent(),'3');
 await desktop.keyboard.press('Escape');
 await explorer.getByRole('heading',{name:'Paused'}).waitFor();
 await explorer.locator('#resume').click();
 await explorer.locator('#exit').click();
 await explorer.locator('#walk:enabled').waitFor({timeout:120000});
 assert.equal(await explorer.locator('#destination').inputValue(),'west-academic');
 await desktop.close();

 const mobile=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(base);
 const phone=mobile.frameLocator('iframe');
 await phone.getByRole('button',{name:'Campus zombie escape'}).tap({timeout:120000});
 await phone.locator('.game-joystick-zone.active').waitFor();
 await phone.getByRole('button',{name:'Exit game'}).tap();
 await phone.locator('#settings summary').first().tap();
 await phone.getByRole('link',{name:/Play Zombie FPS/}).tap();
 await phone.locator('#brief').filter({hasText:'Move with the pad'}).waitFor();
 await phone.locator('#pulse').tap();
 await phone.locator('#score').filter({hasText:/^1$/}).waitFor();
 await phone.locator('#pause').tap();await phone.locator('#resume').tap();
 assert.equal(await phone.locator('#overlay').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('Campus outbreak entry and exit passed on desktop and touch. Arcade shooting, pause/resume and destination return passed.');
}finally{await browser.close();}
