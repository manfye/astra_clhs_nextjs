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
    const connect=node.connect.bind(node);
    node.connect=(destination,...args)=>{
     if(destination instanceof GainNode)window.audioProbe.musicGain=()=>destination.gain.value;
     return connect(destination,...args);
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
  const soundtrack=filename=>frame.waitForFunction(file=>{
   const audio=document.querySelector('audio');
   return !audio.paused&&audio.currentSrc.endsWith('/'+file)&&audio.currentTime>.15&&window.audioProbe.signal?.();
  },filename);
  assert.equal(recordings.length,0);
  await press(view.locator('#outbreak-start'));
  await view.locator('body.outbreak').waitFor();
  await soundtrack('outbreak-loop.mp3');
  assert.ok(recordings.every(url=>url.endsWith('/outbreak-loop.mp3')));
  await press(view.locator('#outbreak-chime'));
  await frame.waitForFunction(()=>window.audioProbe.voices>=4);
  await press(view.locator('.game-audio'));
  await frame.waitForFunction(()=>document.querySelector('audio').paused&&document.querySelector('#campus-audio').value==='off');
  await press(view.locator('.game-audio'));
  await frame.waitForFunction(()=>!document.querySelector('audio').paused);
  await press(view.locator('#outbreak-exit'));
  await soundtrack('school-anthem.mp3');
  await frame.waitForFunction(()=>window.audioProbe.musicGain?.()<.25);
  await press(view.getByRole('button',{name:'Stop music',exact:true}));
  await frame.waitForFunction(()=>document.querySelector('audio').paused);
  await press(view.locator('#outbreak-start'));await view.locator('body.outbreak').waitFor();
  assert.equal(await view.locator('#campus-audio').inputValue(),'effects');
  assert.equal(await frame.locator('audio').evaluate(audio=>audio.paused),true);
  await press(view.getByRole('button',{name:'Play music',exact:true}));
  await soundtrack('outbreak-loop.mp3');
  await press(view.getByRole('button',{name:'Stop music',exact:true}));
  await press(view.locator('#outbreak-exit'));
  assert.equal(await frame.locator('audio').evaluate(audio=>audio.paused),true);
  await page.reload();await walk.waitFor();
  assert.equal(await view.locator('#campus-audio').inputValue(),'effects');
  const count=recordings.length;
  await press(view.locator('#outbreak-start'));await press(view.locator('#outbreak-chime'));
  const current=page.frames().find(f=>f.url().includes('/campus/'));
  await current.waitForFunction(()=>window.audioProbe.voices>=4&&document.querySelector('audio').paused);
  assert.equal(recordings.length,count);
  await page.close();console.log((touch?'Phone':'Desktop')+' — lazy soundtrack switching, quiet anthem, game bell, mute, and persistent music controls passed.');
 }
}finally{await browser.close();}
