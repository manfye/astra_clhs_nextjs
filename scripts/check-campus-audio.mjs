import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({channel:'chrome'});
try{
 for(const touch of [false,true]){
  const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1000,height:680}});
  // Inspect the real audio graph and decoded PCM while exercising the ordinary controls.
  await page.addInitScript(()=>{
   const proto=AudioContext.prototype,source=proto.createMediaElementSource,osc=proto.createOscillator;
   window.audioProbe={voices:0};
   proto.createMediaElementSource=function(media){
    const node=source.call(this,media),analyser=this.createAnalyser();node.connect(analyser);
    window.audioProbe.signal=()=>{
     const pcm=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(pcm);
     return pcm.some(x=>Math.abs(x)>.003);
    };
    return node;
   };
   proto.createOscillator=function(){window.audioProbe.voices++;return osc.call(this);};
  });
  const recordings=[];page.on('request',r=>{if(r.url().endsWith('.mp3'))recordings.push(r.url());});
  await page.goto(process.env.CAMPUS_TEST_URL??'http://127.0.0.1:3000');
  const view=page.frameLocator('iframe'),walk=view.locator('#walk:enabled');
  await walk.waitFor({timeout:120000});
  const frame=page.frames().find(f=>f.url().includes('/campus/'));
  const press=button=>touch?button.tap():button.click();
  assert.equal(recordings.length,0);
  await press(view.locator('#outbreak-start'));
  await view.locator('body.outbreak').waitFor();
  await frame.waitForFunction(()=>window.audioProbe.signal?.()&&document.querySelector('audio').currentTime>.15);
  await press(view.locator('#outbreak-chime'));
  await frame.waitForFunction(()=>window.audioProbe.voices>=4);
  await press(view.locator('.game-audio'));
  await frame.waitForFunction(()=>document.querySelector('audio').paused&&document.querySelector('#campus-audio').value==='off');
  await press(view.locator('.game-audio'));
  await frame.waitForFunction(()=>!document.querySelector('audio').paused);
  await press(view.locator('#outbreak-exit'));await press(view.locator('#tools-toggle'));
  await press(view.locator('#settings>summary'));
  await view.locator('#campus-audio').selectOption('effects');
  await frame.waitForFunction(()=>document.querySelector('audio').paused);
  await page.reload();await walk.waitFor();
  assert.equal(await view.locator('#campus-audio').inputValue(),'effects');
  const count=recordings.length;
  await press(view.locator('#outbreak-start'));await press(view.locator('#outbreak-chime'));
  const current=page.frames().find(f=>f.url().includes('/campus/'));
  await current.waitForFunction(()=>window.audioProbe.voices>=4&&document.querySelector('audio').paused);
  assert.equal(recordings.length,count);
  await page.close();console.log((touch?'Phone':'Desktop')+' — lazy anthem, decoded sound, game bell, mute, resume and saved effects-only mode passed.');
 }
}finally{await browser.close();}
