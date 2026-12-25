/** Browser regression for in-campus first-person entry, mouse look, bell, return and touch. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader']});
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
 await explorer.locator('body.outbreak').waitFor();
 const locked=value=>served.waitForFunction(v=>(document.pointerLockElement===document.querySelector('body > canvas'))===v,value);
 const frames=()=>served.evaluate(()=>Number(document.querySelector('#render-stats').dataset.frames));
 await explorer.getByRole('dialog',{name:'Zombie escape'}).waitFor();
 assert.equal(await explorer.locator('#outbreak-hud').isVisible(),false,'Nothing starts before the briefing is read');
 assert.equal(await explorer.locator('input[name=outbreak-mode]').count(),2);
 await explorer.getByRole('button',{name:'Start escape'}).click();
 await locked(true);
 await explorer.locator('#outbreak-status').filter({hasText:'Find survivor 1 of 3'}).waitFor();
 const yaw=await served.evaluate(()=>document.querySelector('#render-stats').dataset.camera.split(',')[3]);
 await desktop.mouse.move(570,370);
 await served.waitForFunction(angle=>document.querySelector('#render-stats').dataset.camera.split(',')[3]!==angle,yaw);
 // Holding the button keeps firing; a tap of R refills the magazine from the reserve.
 const magazine=explorer.locator('#outbreak-magazine');
 assert.equal(await magazine.textContent(),'30');
 await desktop.mouse.down();
 await served.waitForFunction(()=>Number(document.querySelector('#outbreak-magazine').textContent)<=27);
 await desktop.mouse.up();
 await desktop.keyboard.press('r');
 await magazine.filter({hasText:/^30$/}).waitFor();
 assert(Number(await explorer.locator('#outbreak-reserve').textContent())<120);
 await desktop.mouse.down({button:'right'});
 await explorer.locator('#outbreak-hud[data-aim="on"]').waitFor();
 await desktop.mouse.up({button:'right'});
 await desktop.keyboard.press('2');
 await explorer.locator('#outbreak-weapon').filter({hasText:'Scatter blaster'}).waitFor();
 await desktop.keyboard.press('Space');
 await explorer.locator('#chime-state').filter({hasText:'Stunned'}).waitFor();
 assert(await explorer.locator('#outbreak-chime').isDisabled());
 await desktop.keyboard.press('Escape');
 await explorer.getByRole('dialog',{name:'Paused'}).waitFor();await locked(false);
 const paused=await magazine.textContent();let drawn=Infinity;
 // Campus details still loading may redraw the view once each. Drawing must then stop.
 for(let i=0;i<20&&drawn;i++){const before=await frames();await desktop.waitForTimeout(500);drawn=await frames()-before;}
 assert.equal(await magazine.textContent(),paused);assert.equal(drawn,0,'A paused game stops drawing');
 // Chrome refuses to capture the mouse again for about a second after Escape.
 await desktop.waitForTimeout(1300);
 await explorer.getByRole('button',{name:'Resume'}).click();
 await explorer.locator('#outbreak-menu').waitFor({state:'hidden'});await locked(true);
 // The look speed setting doubles how far the same mouse movement turns the view, and is remembered.
 const turnedBy=async()=>{
  const yaw=()=>served.evaluate(()=>Number(document.getElementById('render-stats').dataset.camera.split(',')[3]));
  await desktop.waitForTimeout(500);const from=await yaw();await served.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:60})));
  await desktop.waitForTimeout(600);const by=await yaw()-from;return Math.atan2(Math.sin(by),Math.cos(by));
 };
 const usual=await turnedBy();assert(Math.abs(usual)>.03,'Moving the mouse turns the view');
 await desktop.keyboard.press('Escape');await explorer.getByRole('dialog',{name:'Paused'}).waitFor();
 await explorer.getByRole('slider',{name:'Look speed'}).focus();for(let i=0;i<10;i++)await desktop.keyboard.press('ArrowRight');
 assert.equal(await explorer.locator('#outbreak-look-value').textContent(),'200%');assert.equal(await served.evaluate(()=>localStorage.getItem('clhs.outbreak.look')),'200');
 await desktop.waitForTimeout(1300);await explorer.getByRole('button',{name:'Resume'}).click();await explorer.locator('#outbreak-menu').waitFor({state:'hidden'});await locked(true);
 assert(Math.abs(await turnedBy()/usual-2)<.05,'Doubling the look speed doubles the turn');
 await desktop.waitForTimeout(300); // Let the game see the capture before the browser takes it back.
 await served.evaluate(()=>document.exitPointerLock());
 await explorer.getByRole('dialog',{name:'Paused'}).waitFor();
 const campusUrl=desktop.frames().find(frame=>frame.url().includes('/campus/')).url();
 assert.match(campusUrl,/index\.html/);
 await explorer.getByRole('button',{name:'Leave game'}).click();
 await explorer.locator('#outbreak-menu').waitFor({state:'hidden'});
 assert.equal(await explorer.locator('#destination').inputValue(),'west-academic');
 await explorer.getByRole('button',{name:'Menu',exact:true}).click();
 await explorer.locator('#map-panel summary').click();
 await explorer.locator('#campus-map').waitFor();
 await desktop.keyboard.press('Escape');
 await explorer.locator('#tools-panel').waitFor({state:'hidden'});
 assert.equal(await explorer.locator('a[href*="zombie-arena"]').count(),0);
 await desktop.goto(base+'/campus/zombie-arena.html?return=field-view');
 await desktop.locator('body.outbreak').waitFor({timeout:120000});
 assert.equal(await desktop.locator('#destination').inputValue(),'field-view');
 // Embedded browsers can refuse mouse capture. The view must still follow the mouse.
 await desktop.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new Error('refused'));});
 await desktop.goto(base+'/campus/index.html?mode=outbreak&view=front-classroom');
 await desktop.locator('#outbreak-play').click({timeout:60000});
 await desktop.locator('#outbreak-banner-title').filter({hasText:'Move the mouse to look'}).waitFor();
 const angle=()=>desktop.evaluate(()=>Number(document.querySelector('#render-stats').dataset.camera.split(',')[3]));
 await desktop.mouse.move(420,300);await desktop.waitForTimeout(300);const from=await angle();
 await desktop.mouse.move(540,300,{steps:4});await desktop.waitForTimeout(300);const to=await angle();
 assert(Math.abs(to-from)>.2,'Mouse look works without capture');
 await desktop.mouse.move(945,300);await desktop.waitForTimeout(300);const edge=await angle();
 await desktop.waitForTimeout(400);assert.notEqual(await angle(),edge,'Holding the mouse at the edge keeps turning');
 await desktop.mouse.move(480,300);await desktop.mouse.wheel(0,120);
 await desktop.locator('#outbreak-weapon').filter({hasText:'Scatter blaster'}).waitFor();
 await desktop.close();

 // Merits: buy from the locker, choose a card, and carry on where the round stopped.
 for(const viewport of [{width:390,height:844},{width:740,height:360}]){
  const loop=await browser.newPage({isMobile:true,hasTouch:true,viewport});loop.on('pageerror',e=>errors.push(e.message));
  await loop.addInitScript(()=>{localStorage.setItem('clhs.outbreak.locker','{"merits":90,"owned":{"early":1}}');});
  await loop.goto(base+'/campus/index.html');await loop.locator('#outbreak-start:enabled').tap({timeout:120000});
  await loop.locator('#outbreak-locker summary').tap();await loop.locator('#buy-practice').tap();await loop.locator('#locker-merits').filter({hasText:'40 merits'}).waitFor();
  assert(await loop.locator('#buy-fitness').isEnabled()&&await loop.locator('#buy-key').isDisabled());
  await loop.locator('#outbreak-play').tap();await loop.locator('#outbreak-cards').waitFor({timeout:60000});assert.equal(await loop.locator('.upgrade-cards button:visible').count(),3);
  for(const box of await Promise.all([0,1,2].map(i=>loop.locator('#outbreak-card-'+i).boundingBox())))assert(box.height>=44&&box.x>=0&&box.x+box.width<=viewport.width,'Cards fit the screen');
  await loop.waitForTimeout(400);await loop.locator('#outbreak-card-1').tap();await loop.locator('#outbreak-cards').waitFor({state:'hidden'});await loop.locator('#outbreak-hud').waitFor();assert(await loop.locator('#outbreak-upgrade').isHidden());
  // The upgrade button must never sit on the move control.
  assert(await loop.evaluate(()=>{
   const button=document.getElementById('outbreak-upgrade');button.hidden=false;const a=button.getBoundingClientRect();button.hidden=true;
   const sticks=[...document.querySelectorAll('.game-joystick-zone *')].map(e=>e.getBoundingClientRect()).filter(b=>b.width);
   return a.width>0&&sticks.length>0&&sticks.every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top);
  }),'The upgrade button is clear of the move control');
  if(process.env.SHOTS)await loop.screenshot({path:process.env.SHOTS+'/loop-'+viewport.width+'.png'});
  await loop.close();
 }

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
 await phone.getByRole('button',{name:'Start escape'}).tap();
 await phone.locator('.game-joystick-zone.active').waitFor();
 const buttons=['outbreak-aim','outbreak-fire','outbreak-reload','outbreak-swap','outbreak-bash','outbreak-chime','outbreak-pause'];
 const boxes=await Promise.all(buttons.map(id=>phone.locator('#'+id).boundingBox()));
 boxes.forEach((a,i)=>{
  assert(a.width>=44&&a.height>=44&&a.x>=0&&a.x+a.width<=390&&a.y+a.height<=844,buttons[i]+' fits the phone');
  boxes.slice(i+1).forEach((b,j)=>assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,buttons[i]+' is clear of '+buttons[i+1+j]));
 });
 await phone.locator('#outbreak-fire').tap();
 await phone.locator('#outbreak-magazine').filter({hasText:/^2\d$/}).waitFor();
 await phone.locator('#outbreak-aim').tap();
 await phone.locator('#outbreak-hud[data-aim="on"]').waitFor();
 await phone.locator('#outbreak-aim').tap();
 // The firing thumb steers while it holds the button.
 const phoneFrame=mobile.frames().find(f=>f.url().includes('/campus/'));
 const turned=await phoneFrame.evaluate(async()=>{
  const angle=()=>document.querySelector('#render-stats').dataset.camera.split(',')[3],fire=document.querySelector('#outbreak-fire'),before=angle();
  const send=(type,x)=>fire.dispatchEvent(new PointerEvent(type,{pointerId:9,pointerType:'touch',clientX:x,clientY:600,bubbles:true}));
  send('pointerdown',320);send('pointermove',280);await new Promise(r=>setTimeout(r,400));send('pointerup',280);return before!==angle();
 });
 assert(turned,'Sliding the Fire button turns the view');
 await phone.locator('#outbreak-swap').tap();
 await phone.locator('#outbreak-weapon').filter({hasText:'Scatter blaster'}).waitFor();
 await phone.locator('#outbreak-chime').tap();
 await phone.locator('#chime-state').filter({hasText:'Stunned'}).waitFor();
 await phone.getByRole('button',{name:'Pause'}).tap();
 await phone.getByRole('button',{name:'Leave game'}).tap();
 assert.equal(await phone.locator('#outbreak-hud').isVisible(),false);
 assert.equal(await phone.locator('a[href*="zombie-arena"]').count(),0);
 // Phones held sideways: Safari's bars leave little height, and the notch pushes some controls inwards.
 for(const [width,height,side] of [[844,280,47],[844,360,47],[667,290,0]]){
  const view=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width,height}}),page=await view.newPage();page.on('pageerror',e=>errors.push(e.message));
  await (await view.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride',{insets:{left:side,right:side,bottom:side?21:0}});
  await page.goto(campusUrl.split('?')[0]);await page.locator('#outbreak-start:enabled').click({timeout:120000});await page.locator('#outbreak-play').click();await page.locator('.game-joystick-zone.active').waitFor();
  const clashes=await page.evaluate(()=>{
   for(const id of ['outbreak-upgrade','outbreak-beacon','outbreak-boss'])document.getElementById(id).hidden=false;
   const parts=['#outbreak-aim','#outbreak-fire','#outbreak-reload','#outbreak-swap','#outbreak-bash','#outbreak-chime','#outbreak-pause','.game-joystick-base','#outbreak-upgrade','.shooter-health','.shooter-bars','.shooter-ammo'].map(q=>[q,document.querySelector(q).getBoundingClientRect()]),found=[];
   parts.forEach(([p,a],i)=>{
    if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)found.push(p+' leaves the screen');
    for(const [q,b] of parts.slice(i+1))if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)found.push(p+' covers '+q);
   });return found;
  });
  assert.deepEqual(clashes,[],'Game controls at '+width+' by '+height);
  // Standing still ends the round. The next go is on screen at once, without a wall of zeros above it.
  if(height===280){
   await page.locator('#outbreak-menu[data-kind="result"]').waitFor({timeout:120000});await page.waitForTimeout(700);
   assert.equal(await page.locator('#result-kills-row').isVisible(),false);assert.equal(await page.locator('#result-merits').textContent(),'+10');
   const reach=async()=>page.evaluate(()=>['outbreak-menu-title','result-track','outbreak-again','outbreak-exit'].filter(id=>{const b=document.getElementById(id).getBoundingClientRect();return b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth;}));
   assert.deepEqual(await reach(),[],'Result sideways');await page.setViewportSize({width:390,height:664});await page.waitForTimeout(300);assert.deepEqual(await reach(),[],'Result upright');
   await page.locator('#outbreak-again').tap();await page.locator('#outbreak-hud').waitFor();
  }
  await view.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Briefing, firing, reload, aiming, weapon swap, bell, pause and resume, touch controls and legacy bookmark return passed.');
}finally{await browser.close();}
