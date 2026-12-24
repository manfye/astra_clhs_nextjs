// Shared spots, photo mode and the score card, on a desktop and a phone-sized page.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {readShared,scoreHash,spotHash} from '../blender/game/campus-share-link.mjs';

const eye=[-37.4,1.68,-73.8],target=[-32.4,2.68,-65.1];
const walk=readShared(spotHash({place:'bell-view',walking:true,eye,target}));
assert.equal(walk.place,'bell-view');assert.deepEqual(walk.eye,eye);
const unit=(a,b)=>{const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d);return d.map(v=>v/l);};
unit(eye,target).forEach((v,i)=>assert(Math.abs(v-unit(walk.eye,walk.target)[i])<.02,'A shared walk keeps its direction'));
assert.deepEqual(readShared(spotHash({place:'wide',walking:false,eye:[230,230,-330],target:[0,6,-20]})),{kind:'view',place:'wide',walking:false,eye:[230,230,-330],target:[0,6,-20]});
assert.deepEqual(readShared(scoreHash(4200,'2008')),{kind:'beat',score:4200,batch:'2008'});
assert.equal(readShared(scoreHash(4200,'20x8')).batch,'');
for(const bad of ['','#','#walk=a,1,2','#walk=a,1,2,3,NaN,0','#view=a,1,1,1,1,1,1','#view=a,1,1,1,99999,1,1','#beat=-5','#beat=12,<b>','#beat=5,2008,1','#walk=%E0%A4%A','#place=gate'])assert.equal(readShared(bad),null,bad);

const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000',shots=process.env.CAMPUS_SHARE_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(context,path){
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+path);const view=await (await page.locator('iframe').elementHandle()).contentFrame();
 await view.locator('#photo-open:enabled').waitFor({state:'attached',timeout:60000});return {page,view};
}
const camera=view=>view.evaluate(()=>document.querySelector('#render-stats').dataset.camera.split(',').map(Number));
const size=async download=>{const b=await readFile(await download.path());let i=2;while(b[i]===255&&![0xc0,0xc2].includes(b[i+1]))i+=2+b.readUInt16BE(i+2);return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];};
const snap=(page,name)=>shots&&page.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:85});

async function desktop(){
 const context=await browser.newContext({viewport:{width:1100,height:700},permissions:['clipboard-read','clipboard-write']});
 // A friend's link opens the public page upstairs, walking, facing the same way.
 const {page,view}=await open(context,'/#walk=first-floor-gallery,-20,5.98,-104.7,-90,-5');
 await view.locator('body.walking').waitFor();await page.waitForTimeout(500);
 const [x,y,z,yaw]=await camera(view);
 assert(Math.abs(x+20)<.05&&Math.abs(y-5.98)<.05&&Math.abs(z+104.7)<.05,'The link opens on the shared floor, got '+[x,y,z]);
 assert(Math.abs(yaw-Math.PI/2)<.03,'The link keeps the shared direction, got '+yaw);
 await snap(page,'spot');
 await view.locator('#spot-open').click();
 const link=await view.locator('#share-link').inputValue();
 assert(link.startsWith(base+'/#walk=')&&link.length<120,link);
 await view.locator('#share-copy').click();await view.locator('#share-status').filter({hasText:'Link copied.'}).waitFor();
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),link);
 await snap(page,'spot-dialog');
 // Escape closes the dialog without ending the walk.
 await page.keyboard.press('Escape');await view.locator('#share-dialog').waitFor({state:'hidden'});
 assert(await view.evaluate(()=>document.body.classList.contains('walking')),'Closing the dialog keeps walking');
 await view.locator('#photo-open').click();
 const before=await view.evaluate(()=>[document.querySelector('body>canvas').width,document.querySelector('body>canvas').height]);
 for(const [shape,expected] of [['portrait',[1080,1350]],['story',[1080,1920]],['wide',[1920,1080]]]){
  await view.locator(`[data-shape="${shape}"]`).click();
  const gap=await view.evaluate(()=>document.querySelector('#photo-bar').getBoundingClientRect().top-document.querySelector('#photo-frame').getBoundingClientRect().bottom);
  assert(gap>=4,'The photo frame clears the controls');
  if(shape==='wide'){await view.locator('#photo-zoom').fill('1.5');await snap(page,'photo-mode');}
  await view.locator('#photo-shutter').click();await view.locator('#share-save:enabled').waitFor();
  if(shape==='wide'){await view.locator('#share-caption').fill('Same corridor, twenty years later');await view.locator('#share-save:disabled').waitFor();await view.locator('#share-save:enabled').waitFor();await snap(page,'photo-dialog');}
  const [download]=await Promise.all([page.waitForEvent('download'),view.locator('#share-save').click()]);
  assert.deepEqual(await size(download),expected);if(shots)await download.saveAs(shots+'/photo-'+shape+'.jpg');
  await view.locator('#share-close').click();
 }
 assert.deepEqual(await view.evaluate(()=>[document.querySelector('body>canvas').width,document.querySelector('body>canvas').height]),before,'Taking photos restores the canvas');
 await page.keyboard.press('Escape');await view.locator('#photo-mode').waitFor({state:'hidden'});
 assert(await view.evaluate(()=>document.body.classList.contains('walking')),'Leaving photo mode keeps walking');
 // A second link in the same tab moves the visitor.
 await page.evaluate(()=>{location.hash='#walk=bell-view,-37.4,1.68,-73.8,60,10';});
 await page.waitForFunction(()=>{const d=document.querySelector('iframe').contentDocument;return Math.abs(Number(d?.querySelector('#render-stats')?.dataset.camera?.split(',')[0])+37.4)<.1;},null,{timeout:60000});
 await context.close();
}
async function phone(){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 // Stand in for the phone's share sheet.
 await context.addInitScript(()=>{navigator.canShare=()=>true;navigator.share=async data=>{window.shared={text:data.text,url:data.url,files:(data.files??[]).map(f=>[f.name,f.type,f.size])};};});
 const {page,view}=await open(context,'/#beat=900,2008');
 await view.locator('#outbreak-menu-text').filter({hasText:'Score to beat: 900 from batch 2008.'}).waitFor({timeout:60000});await snap(page,'challenge');
 await view.locator('#outbreak-play').tap();
 // Standing still ends the round.
 await view.locator('#outbreak-menu[data-kind="result"]').waitFor({timeout:90000});
 await view.locator('#outbreak-menu-text').filter({hasText:'batch 2008'}).waitFor();await snap(page,'result');
 const score=(await view.locator('#result-score').textContent()).replaceAll(',','');
 await view.locator('#outbreak-share').tap();await view.locator('#share-save:enabled').waitFor();
 await view.locator('#share-name').fill('Wei');await view.locator('#share-batch').fill('1998');
 await view.locator('#share-save:disabled').waitFor();await view.locator('#share-save:enabled').waitFor();await snap(page,'score-dialog');
 assert.equal(await view.locator('#share-link').inputValue(),base+'/#beat='+score+',1998');
 await view.locator('#share-send').tap();
 const sent=await view.evaluate(()=>window.shared);
 assert(sent.text.includes('batch 1998')&&sent.files[0][1]==='image/jpeg'&&sent.files[0][2]>30000,'The phone shares the picture');
 const [download]=await Promise.all([page.waitForEvent('download'),view.locator('#share-save').tap()]);
 assert.deepEqual(await size(download),[1080,1350]);if(shots)await download.saveAs(shots+'/score.jpg');
 await view.locator('#share-close').tap();await view.locator('#outbreak-exit').tap();
 const overlaps=()=>view.evaluate(()=>{const boxes=['.explore','.tools-actions','#capture-tools','.visit','footer','.game-joystick-zone','#walk-help','.campus-interact:not([hidden])'].map(s=>[s,document.querySelector(s)?.getBoundingClientRect()]).filter(([,r])=>r?.width);
  return boxes.flatMap(([a,p],i)=>boxes.slice(i+1).filter(([,q])=>p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom).map(([b])=>a+' and '+b));});
 assert.deepEqual(await overlaps(),[]);await snap(page,'phone-home');
 await view.locator('#walk').tap();await view.locator('body.walking').waitFor();
 for(const [width,height] of [[844,390],[390,844],[768,1024]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(500);await snap(page,'walk-'+width);
  await view.evaluate(()=>{document.querySelector('#location').textContent='Near Huai Ze Hall · courtyard side';});
  assert.deepEqual((await overlaps()).filter(o=>o.includes('capture-tools')),[],width+'x'+height);
 }
 await page.setViewportSize({width:844,height:390});await view.locator('#photo-open').tap();await page.waitForTimeout(300);await snap(page,'photo-844');
 await view.locator('#photo-close').tap();await page.setViewportSize({width:390,height:844});await view.locator('#walk').tap();
 await view.locator('#photo-open').tap();await page.waitForTimeout(300);await snap(page,'phone-photo');
 const fits=await view.evaluate(()=>[...document.querySelectorAll('#photo-bar button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44;}));
 assert(fits,'Every photo control fits the phone');
 await context.close();
}
try{await Promise.all([desktop(),phone()]);}finally{await browser.close();}
assert.deepEqual(errors,[]);
console.log('Shared spots, photo mode, score cards and challenge links passed.');
