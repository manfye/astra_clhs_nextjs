// Run against a built explorer. The recess order only lives in the current document.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000';
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader']});
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:760},isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage();
  const archiveRequests=[];
  page.on('request',request=>{if(request.url().endsWith('chung-ling-class-of-1925.webp'))archiveRequests.push(request.url());});
  await page.goto(base);
  const viewer=page.frameLocator('iframe'), prompt=viewer.locator('#memory-discover'),dialog=viewer.locator('#school-memory');
  const act=async locator=>mobile?locator.tap():locator.click();
  const choose=async id=>viewer.locator('#destination').selectOption(id);
  const open=async label=>{
   await prompt.filter({hasText:label}).waitFor();
   if(mobile)await act(prompt);
   else{await viewer.locator('body>canvas').first().focus();await page.keyboard.press('Enter');}
   await dialog.waitFor();
   assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  };
  const snapshot=async name=>{
   if(process.env.MEMORY_SCREENSHOTS)await dialog.screenshot({path:process.env.MEMORY_SCREENSHOTS+'/'+(mobile?'mobile':'desktop')+'-'+name+'.png'});
  };
  const close=async()=>{
   if(mobile)await act(viewer.locator('#memory-close'));else await page.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   await viewer.locator('body.walking canvas:focus').waitFor();
  };
  await viewer.locator('#walk:enabled').waitFor({timeout:120000});
  assert.equal(await prompt.isVisible(),false);
  // A plain visit starts far over the town and lands in front of the school.
  const height=()=>viewer.locator('#render-stats').evaluate(el=>Number(el.dataset.camera?.split(',')[1]));
  await viewer.locator('#loading').waitFor({state:'hidden',timeout:60000});
  assert.ok(await height()>60,'The opening view starts high above the town');
  for(let i=0;i<60&&await height()>33;i++)await page.waitForTimeout(500);
  assert.ok(await height()<33,'The opening flight lands at the school front');
  await act(viewer.locator('#walk'));
  await choose('front-classroom');
  await open('Wipe the duty board');
  await snapshot('classroom');
  const rows=viewer.locator('#duty-rows button');
  if(mobile){
   for(const row of await rows.all()){await act(row);await row.and(viewer.locator(':disabled')).waitFor({state:'attached'});}
  }else{
   const first=await rows.first().boundingBox(), last=await rows.last().boundingBox();
   const x=first.x+first.width/2;
   await page.mouse.move(x,first.y+first.height/2);await page.mouse.down();
   await page.mouse.move(x,last.y+last.height/2,{steps:16});
   assert.equal(await viewer.locator('#duty-rows button:enabled').count(),3,'One stroke across the words leaves chalk behind');
   for(let pass=0;pass<4&&await viewer.locator('#chalk-farewell').isHidden();pass++)for(let y=first.y+8;y<last.y+last.height;y+=22){
    await page.mouse.move(first.x+30,y,{steps:10});await page.mouse.move(first.x+first.width-30,y+10,{steps:14});
   }
   await page.mouse.up();
  }
  await viewer.locator('#chalk-farewell').waitFor();
  await act(viewer.locator('#chalk-reset'));
  assert.equal(await rows.first().isEnabled(),true);await close();
  await choose('west-academic');await open('Pass a recess order');
  const input=viewer.locator('#recess-order');
  await input.fill('  Noodles & toast  ');await act(viewer.locator('#recess-form button'));
  await snapshot('recess');
  assert.equal(await viewer.locator('#ticket-order').innerText(),'Noodles & toast');
  await close();
  assert.equal(archiveRequests.length,0);
  await choose('middle');await open('Pick up a class photo');
  await viewer.locator('#yearbook-image').evaluate(img=>img.decode());
  await snapshot('yearbook');
  assert.ok(await viewer.locator('#yearbook-image').evaluate(img=>img.naturalWidth>=720));
  await act(viewer.locator('#yearbook-flip'));assert.match(await viewer.locator('#yearbook-back').innerText(),/October 1926/);
  await act(viewer.locator('#yearbook-flip'));await viewer.locator('#yearbook-front').waitFor();
  await close();await choose('gate');await prompt.waitFor({state:'hidden'});
  assert.equal(archiveRequests.length,1);
  await context.close();console.log('PASS '+(mobile?'touch':'desktop')+' — classroom erasing, recess ticket, lazy archive, walking focus and proximity.');
 }
}finally{await browser.close();}
