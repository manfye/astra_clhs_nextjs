import assert from 'node:assert/strict';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {noteLandmarks} from '../blender/game/campus-destinations.mjs';

const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000';
const out=process.env.CAMPUS_REVIEW_DIR??await mkdtemp(path.join(tmpdir(),'campus-graphics-'));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const results=[],motion=[],renderers=[];
const phoneTriangleLimits={'west-academic':900000,'front-classroom':1900000,'form6-walkway':900000,'gate':3000000};
const frameBudget=process.env.CAMPUS_FRAME_BUDGET_MS?Number(process.env.CAMPUS_FRAME_BUDGET_MS):null;
if(frameBudget!==null)assert(Number.isFinite(frameBudget)&&frameBudget>0);
async function checkClassicDemand(){
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.addInitScript(()=>{
   window.classicDraws=0;
   const draw=WebGL2RenderingContext.prototype.drawElements;
   WebGL2RenderingContext.prototype.drawElements=function(...args){
    window.classicDraws++;
    return draw.apply(this,args);
   };
  });
  await page.goto(base+'/classic');
  await page.waitForFunction(()=>window.classicDraws>0);
  const draws=()=>page.evaluate(()=>window.classicDraws);
  await page.waitForTimeout(500);
  let parked=await draws();
  await page.waitForTimeout(350);
  assert.equal(await draws(),parked,'The parked classic view must stop issuing GPU draws');
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();
  await page.waitForFunction(n=>window.classicDraws>n,parked);
  await page.getByRole('button',{name:'Walk around school',exact:true}).click();
  await page.locator('.campus-walk').waitFor();
  const walkingStart=page.getByRole('combobox',{name:'Start walking at'});
  await walkingStart.selectOption('gate');
  const canvas=page.locator('.scene canvas');
  await canvas.focus();
  await page.waitForTimeout(350);
  parked=await draws();
  await page.waitForTimeout(350);
  assert.equal(await draws(),parked,'Stationary walking must also sleep');
  await page.keyboard.down('KeyW');
  try{
   await page.waitForFunction(n=>window.classicDraws>n,parked);
   await page.keyboard.down('KeyS');
   try{
    await page.waitForTimeout(350);
    parked=await draws();
    await page.waitForTimeout(350);
    assert.equal(await draws(),parked,'Opposite movement keys should cancel');
   }finally{await page.keyboard.up('KeyS');}
   await page.waitForFunction(n=>window.classicDraws>n,parked,{timeout:2500});
  }finally{await page.keyboard.up('KeyW');}
  await walkingStart.selectOption('basketball');
  await page.getByRole('button',{name:/Play three-point shootout/}).click();
  await page.getByRole('button',{name:'Shoot ball'}).click();
  await page.getByText('Shot 2 of 5',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: classic idle draws stop, zoom and walking wake, and basketball finishes a shot.');
 }finally{await page.close();}
}
async function checkInteriorReturn(page,viewer,touch){
 const campusDocument=await viewer.evaluate(()=>performance.timeOrigin);
 if(!touch){
  await viewer.locator('#walk').click();
  await viewer.selectOption('#destination','form6-walkway');
 }else{
  // Leave the saved destination pose so a reset to its walking start would fail.
  await viewer.locator('body>canvas').first().focus();
  await page.keyboard.down('KeyE');await page.waitForTimeout(320);await page.keyboard.up('KeyE');
 }
 await viewer.locator('#tools-toggle').click();
 await viewer.locator('#settings > summary').click();
 const room=touch?'library':'gym';
 const link=viewer.locator('a[data-interior-study][href*="'+room+'-study"]');
 await link.click();
 const back=viewer.getByRole('link',{name:'Back to your campus spot'});
 await back.waitFor();
 if(touch){
  await page.setViewportSize({width:568,height:320});
  await viewer.locator('summary').tap();
  const reset=viewer.locator('#reset-study');
  await reset.scrollIntoViewIfNeeded();await reset.tap();
  const layout=await viewer.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect();
   return {width:box('canvas').width,height:box('canvas').height,tap:box('header>a').height,
    guide:box('summary').height,scroll:document.documentElement.scrollWidth};
  });
  assert(layout.width>=568*.55&&layout.height>=310,'The room guide squeezes out the landscape scene');
  assert(layout.tap>=44&&layout.guide>=44&&layout.scroll===568,'Interior touch controls must fit');
  await page.setViewportSize({width:390,height:844});
 }
 const departed=await back.evaluate(el=>{
  const p=new URLSearchParams(el.hash.slice(1));
  return {point:p.get('pose').split(',').map(Number),place:p.get('place'),mode:p.get('mode')};
 });
 assert.equal(departed.mode,touch?'walk':'orbit');
 const canReturnThroughHistory=await viewer.evaluate(()=>{
  const navigation=window.navigation;
  return !!(navigation?.canGoBack&&navigation.entries()[navigation.currentEntry.index-1]?.getState()?.studyDeparture===location.hash);
 });
 await back.click();
 await viewer.locator('#walk:enabled').waitFor();
 if(canReturnThroughHistory){
  const restored=await viewer.evaluate(time=>performance.timeOrigin===time||
   performance.getEntriesByType('navigation')[0]?.type==='back_forward',campusDocument);
  assert(restored,'An in-tab study return must traverse browser history');
 }
 await viewer.waitForFunction(({point,mode,place})=>{
  const values=document.querySelector('#render-stats')?.dataset.camera?.split(',').map(Number);
  if(!values||document.querySelector('#destination').value!==place||document.body.classList.contains('walking')!==(mode==='walk'))return false;
  const facing=Math.atan2(point[0]-point[3],point[2]-point[5]);
  return values.slice(0,3).every((v,i)=>Math.abs(v-point[i])<.015)&&
   (mode==='orbit'||Math.abs(Math.atan2(Math.sin(values[3]-facing),Math.cos(values[3]-facing)))<.01);
 },departed);
}
async function checkKeyboardTour(page,viewer){
 const start=viewer.locator('#tour-start'),next=viewer.locator('#tour-next');
 await start.focus();
 await page.keyboard.press('Enter');
 for(let stop=1;stop<=6;stop++){
  assert(await next.evaluate(el=>el===document.activeElement),'Keyboard focus left the tour');
  assert.equal(await viewer.locator('#tour-step').textContent(),`Stop ${stop} of 6`);
  await page.keyboard.press('Enter');
 }
 assert(await start.evaluate(el=>el===document.activeElement),'Finishing the tour lost keyboard focus');
 await page.keyboard.press('Enter');await page.keyboard.press('Tab');
 assert(await viewer.locator('#tour-end').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Enter');
 assert(await start.evaluate(el=>el===document.activeElement),'Ending the tour early lost keyboard focus');
}
async function checkWalkingRotation(page,viewer){
 const panel=viewer.locator('#map-panel'),stats=viewer.locator('#render-stats');
 await viewer.selectOption('#destination','bell-view');
 await viewer.locator('#tools-toggle').tap();
 await panel.locator('summary').tap();
 await viewer.waitForFunction(()=>document.querySelector('#map-location').dataset.place==='bell-view');
 const pose=await stats.getAttribute('data-camera');
 for(const [width,height] of [[844,390],[568,320],[320,568]]){
  const tick=Number(await stats.getAttribute('data-ticks'));
  await page.setViewportSize({width,height});
  await viewer.waitForFunction(({width,tick})=>innerWidth===width&&Number(document.querySelector('#render-stats').dataset.ticks)>tick,{width,tick});
  assert.equal(await stats.getAttribute('data-camera'),pose,'Rotation must preserve walking position and heading');
  assert(await viewer.locator('.visit').isHidden(),'Current destination is repeated beside the movement pad');
  const fits=await viewer.evaluate(()=>{
   const el=id=>document.getElementById(id),box=id=>el(id).getBoundingClientRect();
   const pop=box('tools-panel'),photo=box('place-photo'),map=el('campus-map');
   const bounds=map.viewBox.baseVal,points=map.querySelector('.boundary').points;
   return {photo:photo.top>=pop.top&&photo.bottom<=pop.bottom&&photo.width>=44&&photo.height>=44,
    outline:Array.from(points).every(p=>p.x>bounds.x&&p.x<bounds.x+bounds.width&&p.y>bounds.y&&p.y<bounds.y+bounds.height),
    marker:map.querySelector('#map-heading').getBoundingClientRect().height>=8};
  });
  assert(fits.photo&&fits.outline&&fits.marker,'Map reference, outline or heading is clipped at '+width+' × '+height);
 }
 await viewer.locator('#tools-toggle').tap();
 // Whole campus has a walking start, but the nearby landmark differs from the selector.
 await viewer.selectOption('#destination','wide');
 await viewer.locator('.visit:visible #location').waitFor();
 assert.match(await viewer.locator('#location').textContent(),/^Near /);
 await viewer.locator('#walk').tap();
 assert.equal(await viewer.locator('#walk').getAttribute('aria-pressed'),'false');
}

try{
 await checkClassicDemand();
 for(const [width,height,quality] of [[1000,680,'high'],[390,844,'low']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500,deviceScaleFactor:1});
  // Photo comparisons use an empty guestbook so visitors' pins and notes never
  // enter review screenshots. test:notes exercises the real API and Blob records.
  const areas=new Set(noteLandmarks.map(d=>d.id));
  await page.route('**/api/campus-notes?area=*',route=>{
   const area=new URL(route.request().url()).searchParams.get('area');
   if(route.request().method()!=='GET'||!areas.has(area))return route.continue();
   return route.fulfill({json:{notes:[],cursor:null}});
  });
  // Graphics fixtures have no guest store. Keep user content out of image comparisons.
  await page.route('**/api/campus-notes?area=*',route=>route.fulfill({json:{notes:[],cursor:null}}));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!m.location().url.endsWith('/favicon.ico'))errors.push(m.location().url+' '+m.text());});
  await page.addInitScript(q=>{localStorage.setItem('clhs.explorer.quality',q);localStorage.setItem('clhs.explorer.light-mode','day');},quality);
  await page.goto(base);
  const iframe=await page.locator('iframe[title="Chung Ling interactive Blender campus"]').elementHandle();
  const viewer=await iframe.contentFrame();
  assert(viewer,'The home page must load the campus viewer');
  await viewer.locator('#walk:enabled').waitFor({timeout:120000});
  const {architecture,decoders}=await viewer.evaluate(()=>{
   const url=document.querySelector('[data-campus-architecture]').href;
   const entries=performance.getEntriesByType('resource');
   const architecture=entries.find(entry=>entry.name===url)?.responseEnd;
   const decoders=entries.filter(entry=>/draco_(wasm_wrapper\.js|decoder\.wasm)$/.test(entry.name))
    .map(({name,startTime})=>({file:new URL(name).pathname.split('/').at(-1),startTime}));
   return {architecture,decoders};
  });
  assert(architecture,'The packaged campus overview must be loaded');
  for(const file of ['draco_wasm_wrapper.js','draco_decoder.wasm']){
   const matched=decoders.filter(entry=>entry.file===file);
   assert.equal(matched.length,1,`${file} must be fetched once`);
   assert(matched[0].startTime<architecture,`${file} must start before the campus download completes`);
  }
  const gpu=await viewer.locator('body>canvas').evaluate(canvas=>{
   const gl=canvas.getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
   return {backend:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    bufferWidth:gl.drawingBufferWidth,bufferHeight:gl.drawingBufferHeight};
  });
  renderers.push({width,height,quality,...gpu});
  for(const view of ['academic-roofs','west-academic','east-academic','front-classroom','form6-walkway','bell-view','hall-gallery','near','gate']){
   await viewer.selectOption('#destination',view);
   await page.waitForLoadState('networkidle');
   await viewer.waitForFunction(()=>document.querySelector('#render-stats').dataset.camera);
   // Wait for the demand renderer to settle after camera motion, decoding and material updates.
   let ticks,stable=0;
   for(let i=0;i<40&&stable<3;i++){
    await page.waitForTimeout(250);
    const current=await viewer.locator('#render-stats').getAttribute('data-ticks');
    stable=current===ticks?stable+1:0;ticks=current;
   }
   assert(stable>=3,'Scene did not settle: '+view);
   // Budgets below cover a steady view with cached sun shadows. A parked
   // renderer can otherwise still report the frame that rebuilt the shadow map.
   const lastDraw=Number(await viewer.locator('#render-stats').getAttribute('data-frames'));
   await viewer.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await viewer.waitForFunction(n=>Number(document.querySelector('#render-stats').dataset.frames)>n,lastDraw);
   const png=await page.screenshot({path:path.join(out,width+'-'+view+'.png')});
   const metrics=await viewer.evaluate(async ({data, roof, classroom, garden, west, gate, walkway, street, tower, field, bell, hall})=>{
    const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=160;canvas.height=100;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,image.width*.15,image.height*.3,image.width*.7,image.height*.45,0,0,160,100);
    const pixels=ctx.getImageData(0,0,160,100).data,levels=[];
    for(let i=0;i<pixels.length;i+=4)levels.push(Math.round(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]));
    levels.sort((a,b)=>a-b);
    const percentile=p=>levels[Math.floor(levels.length*p)];
    const toolbar=document.querySelector('.explore').getBoundingClientRect();
    const controls=['destination','walk','outbreak-start','tools-toggle'].map(id=>{
     const box=document.getElementById(id).getBoundingClientRect();
     return box.width>=44&&box.height>=44&&box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight;
    });
    let roofSpread;
    if(roof){
     // This fixed daylight crop contains only one unobstructed pale metal roof pan.
     canvas.width=40;canvas.height=25;
     ctx.drawImage(image,600,515,40,25,0,0,40,25);
     const patch=ctx.getImageData(0,0,40,25).data;
     let sum=0,squares=0;
     for(let i=0;i<patch.length;i+=4){
      const y=.299*patch[i]+.587*patch[i+1]+.114*patch[i+2];
      sum+=y;squares+=y*y;
     }
     const n=patch.length/4;roofSpread=Number(Math.sqrt(squares/n-(sum/n)**2).toFixed(2));
    }
    function patchChannels(x,y,width,height){
     canvas.width=width;canvas.height=height;
     ctx.drawImage(image,x,y,width,height,0,0,width,height);
     const patch=ctx.getImageData(0,0,width,height).data;
     return [0,1,2].map(channel=>{
      const values=[];
      for(let i=channel;i<patch.length;i+=4)values.push(patch[i]);
      return values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
     });
    }
    const frontagePane=tower?patchChannels(453,312,10,13):undefined;
    const shadedPaving=walkway?patchChannels(187,684,16,16):undefined;
    const streetAggregate=street?patchChannels(450,556,45,20):undefined;
    let hallGlass,hallGold;
    if(hall){
     hallGlass=patchChannels(...hall.glass);
     const [x,y,w,h]=hall.badge;
     canvas.width=w;canvas.height=h;ctx.drawImage(image,x,y,w,h,0,0,w,h);
     const rgba=ctx.getImageData(0,0,w,h).data;let gold=0;
     for(let i=0;i<rgba.length;i+=4){
      const [r,g,b]=rgba.subarray(i,i+3);
      if(r>95&&r>g*1.26&&g>b*1.7)gold++;
     }
     hallGold=gold/(w*h);
    }
    let grassDetail,grassColor;
    if(field){
     // Foreground turf away from the touch controls and painted field markings.
     const [x,y,w,h]=field;
     grassColor=patchChannels(x,y,w,h);
     const patch=ctx.getImageData(0,0,w,h).data,light=[];
     for(let i=0;i<patch.length;i+=4)light.push(.299*patch[i]+.587*patch[i+1]+.114*patch[i+2]);
     let squares=0;
     for(let row=2;row<h-2;row++)for(let col=2;col<w-2;col++){
      let sum=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)sum+=light[(row+dy)*w+col+dx];
      squares+=(light[row*w+col]-sum/25)**2;
     }
     grassDetail=Number(Math.sqrt(squares/((w-4)*(h-4))).toFixed(2));
    }
    let clockContrast,firstGlyphWidth;
    if(tower){
     // Saved front-on desktop view. Compare the centre with its own surrounding bezel.
     canvas.width=40;canvas.height=84;
     ctx.drawImage(image,478,218,40,84,0,0,40,84);
     const patch=ctx.getImageData(0,0,40,84).data,centre=[],rim=[],ink=[];
     for(let y=0;y<84;y++)for(let x=0;x<40;x++){
      const i=4*(40*y+x),luma=.2126*patch[i]+.7152*patch[i+1]+.0722*patch[i+2];
      const r=Math.hypot(x-20,y-20);
      if(r<4)centre.push(luma);
      if(r>=8.4&&r<9.6)rim.push(luma);
      if(y>=50&&y<=64&&x>=13&&x<=26&&luma<108)ink.push(x);
     }
     const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
     clockContrast=Math.round(median(centre)-median(rim));
     firstGlyphWidth=ink.length?Math.max(...ink)-Math.min(...ink)+1:0;
    }
    let deskToPaper;
    function greenFraction(x,y,w,h,redRatio,blueRatio){
     canvas.width=w;canvas.height=h;
     ctx.drawImage(image,x,y,w,h,0,0,w,h);
     const patch=ctx.getImageData(0,0,w,h).data;let green=0;
     for(let i=0;i<patch.length;i+=4)if(patch[i+1]>redRatio*patch[i]&&patch[i+1]>blueRatio*patch[i+2])green++;
     return Number((green/(w*h)).toFixed(3));
    }
    // The right side of the bell garden: its bare bed with the lawn behind it.
    const gardenTurfFraction=garden?greenFraction(640,524,120,70,1.10,1.25):undefined;
    let gardenSoilFraction;
    if(garden){
     const patch=ctx.getImageData(0,0,120,70).data;let soil=0;
     for(let i=0;i<patch.length;i+=4)if(patch[i]>1.12*patch[i+1]&&patch[i+1]>1.05*patch[i+2])soil++;
     gardenSoilFraction=Number((soil/(120*70)).toFixed(3));
    }
    const bellStep=garden?patchChannels(510,559,14,5):undefined;
    let crownCoverage;
    if(bell){
     const [x,y,w,h]=bell;canvas.width=w;canvas.height=h;
     ctx.drawImage(image,x,y,w,h,0,0,w,h);
     const rgba=ctx.getImageData(0,0,w,h).data;let gold=0;
     for(let i=0;i<rgba.length;i+=4){
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
      if(r>b+18&&g>b+15&&r>g*1.015&&r<g*1.32&&g>85)gold++;
     }
     crownCoverage=Number((gold/(w*h)).toFixed(3));
    }
    const facadeGreenFraction=west?greenFraction(30,380,330,200,1.045,1.19):undefined;
    const gateCrowns=gate?[greenFraction(5,298,108,68,1.045,1.19),greenFraction(297,328,83,51,1.045,1.19)]:undefined;
    if(classroom){
     function patchMedian(x,y,w,h){
      ctx.drawImage(image,x,y,w,h,0,0,w,h);
      const samples=ctx.getImageData(0,0,w,h).data,values=[];
      for(let i=0;i<samples.length;i+=4)values.push(.2126*samples[i]+.7152*samples[i+1]+.0722*samples[i+2]);
      values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)];
     }
     deskToPaper=Number((patchMedian(30,580,35,15)/patchMedian(3,577,11,8)).toFixed(3));
    }
    if(!matchMedia('(forced-colors: active)').matches){
     const caption=document.querySelector('#destination-caption'),select=document.querySelector('#destination');
     const range=document.createRange();range.selectNodeContents(caption);
     const text=range.getBoundingClientRect(),box=select.getBoundingClientRect();
     if(caption.textContent!==select.selectedOptions[0].textContent||text.width===0||text.left<box.left||text.right>box.right||text.top<box.top||text.bottom>box.bottom)throw Error('Destination caption is clipped or out of date');
    }
    return {hallGlass,hallGold,roofSpread,shadedPaving,streetAggregate,grassColor,grassDetail,frontagePane,clockContrast,firstGlyphWidth,deskToPaper,gardenTurfFraction,gardenSoilFraction,crownCoverage,bellStep,facadeGreenFraction,gateCrowns,midtones:percentile(.5),p05:percentile(.05),p95:percentile(.95),toolbarHeight:toolbar.height,controlsFit:controls.every(Boolean),render:document.querySelector('#render-stats').textContent};
   },{data:png.toString('base64'),roof:view==='academic-roofs'&&width===1000,classroom:view==='front-classroom'&&width===390,garden:view==='bell-view'&&width===1000,west:view==='west-academic'&&width===390,gate:view==='gate'&&width===390,street:view==='gate'&&width===1000,tower:view==='near'&&width===1000,walkway:view==='form6-walkway'&&width===390,
    hall:view==='hall-gallery'?(width===1000?{glass:[430,298,12,14],badge:[479,242,42,36]}:{glass:[168,394,11,9],badge:[178,352,34,28]}):null,
    field:view==='near'?(width===1000?[540,550,100,64]:[127,685,74,54]):null,
    bell:view==='bell-view'?(width===1000?[429,163,140,74]:[127,239,135,103]):null});
   if(metrics.hallGlass){
    const [r,g,b]=metrics.hallGlass;
    assert(g>r*1.5&&g>b*1.15&&g<95,'The rear gallery panes lost their shaded green finish');
    assert(metrics.hallGold>.10&&metrics.hallGold<.40,'The raised bell badge must remain visible inside its outline');
   }
   if(metrics.crownCoverage!==undefined)assert(metrics.crownCoverage>.13&&metrics.crownCoverage<.40,'Bell crown loops must be visible through open sky below the toolbar');
   if(metrics.bellStep){
    const [r,g,b]=metrics.bellStep;
    assert(g>=105&&g<=165&&r>g&&g>b&&r-b>=16,'Bell step lost its warm weathered stone finish');
   }
   if(metrics.grassColor){
    const [r,g,b]=metrics.grassColor;
    assert(Math.abs(r-g)<=18&&g-b>=45,'Field turf lost its sunlit olive colour');
    assert(metrics.grassDetail>=5&&metrics.grassDetail<=13,'Fine grass detail is too smooth or too coarse');
   }
   if(metrics.frontagePane){
    const [r,g,b]=metrics.frontagePane;
    assert(g>=85&&g<=140&&g-r>=16&&g-b>=8,'Frontage panes lost their green tint in daylight');
   }
   if(metrics.clockContrast!==undefined){
    assert(metrics.clockContrast>=45,'Clock centre and bezel have lost their daylight contrast');
    assert(metrics.firstGlyphWidth>=10&&metrics.firstGlyphWidth<=17,'Raised school name lost its proportion to the dial');
   }
   if(metrics.streetAggregate){
    const [r,g,b]=metrics.streetAggregate;
    assert(g>=105&&g<=170&&r>=g&&g>=b&&r-b>=6&&r-b<=42,'Street at the front gate lost its faded, warm-grey finish');
   }
   if(metrics.shadedPaving){
    const darkest=Math.min(...metrics.shadedPaving),lightest=Math.max(...metrics.shadedPaving);
    assert(darkest>=40&&lightest<=105&&lightest-darkest<=18,'Shaded corridor concrete lost its neutral grey finish');
   }
   if(metrics.gateCrowns)assert(metrics.gateCrowns.every(n=>n>.60&&n<.95),'Gate trees lost their visible crown or sky gaps');
   if(metrics.facadeGreenFraction!==undefined)assert(metrics.facadeGreenFraction<.40,'Foliage obscures the west courtyard facade');
   if(metrics.roofSpread!==undefined)assert(metrics.roofSpread<7,'Pale roof has lost its low-contrast finish');
   if(metrics.gardenTurfFraction!==undefined)assert(metrics.gardenTurfFraction>.05&&metrics.gardenTurfFraction<.45&&metrics.gardenSoilFraction>.2,'Garden floor has lost its mix of visible soil and turf');
   if(metrics.deskToPaper!==undefined){
    assert(metrics.deskToPaper>=.30&&metrics.deskToPaper<=.55,'Desk laminate lost its charcoal finish beside the white page');
   }
   const triangleLimit=width===390?phoneTriangleLimits[view]:view==='near'?3300000:undefined;
   if(triangleLimit){
    const triangles=Number(metrics.render.match(/([\d,]+) triangles/)[1].replaceAll(',',''));
    assert(triangles<=triangleLimit,view+' draws '+triangles+' triangles, above the '+quality+' budget of '+triangleLimit);
   }
   assert(metrics.p95-metrics.p05>=16,'Nearly uniform or blank scene: '+view);
   assert(metrics.controlsFit,'A primary control is clipped or too small');
   assert(await viewer.locator('#notice').isHidden(),'Optional scene detail failed');
   results.push({width,height,quality,view,...metrics});
  }
  if(width===390){
   const stats=viewer.locator('#render-stats');
   const before=Number(await stats.getAttribute('data-frames'));
   await viewer.locator('body>canvas').tap({position:{x:195,y:420}});
   await page.waitForTimeout(850);
   assert(Number(await stats.getAttribute('data-frames'))-before<=2,'A stationary tap kept rendering the campus');
  }
  // The outside overview faces the gate. A walker starting there faces the clock tower.
  await viewer.locator('#walk').click();
  for(const entry of ['walk button','destination picker']){
   if(entry==='destination picker'){
    await viewer.selectOption('#destination','bell-view');
    await viewer.waitForFunction(()=>Number(document.querySelector('#render-stats').dataset.camera.split(',')[2])>-100);
    await viewer.selectOption('#destination','gate');
   }
   await viewer.waitForFunction(()=>{
    const [x,y,z,yaw]=document.querySelector('#render-stats').dataset.camera.split(',').map(Number);
    const dx=7-x,dz=-105-z;
    return document.body.classList.contains('walking')&&y<2.5&&Math.hypot(x+48,z+210)<.25
       &&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/Math.hypot(dx,dz)>.98;
   },null,{timeout:6000});
   if(entry==='walk button')await page.screenshot({path:path.join(out,width+'-gate-walk.png')});
  }
  await viewer.locator('#walk').click();
  const touch=width===390;
  // Use the map as a visitor would, including leaving a place with a public reference.
  for(const [view,expected] of [['east-academic','CLHS_Amphitheatre.JPG'],['gate','Chung_Ling_High_School_gate_(220723).jpg'],['near','clhsimage.jpg'],['field-view','clhsimage.jpg'],['front-classroom',null]]){
   await viewer.selectOption('#destination',view);
   await viewer.locator('#tools-toggle').click();
   const map=viewer.locator('#map-panel');
   if(!await map.evaluate(el=>el.open))await map.locator('summary').click();
   await viewer.waitForFunction(id=>document.querySelector('#map-location').dataset.place===id,view);
   const link=viewer.locator('#place-photo');
   if(expected){
    assert(await link.isVisible()&&(await link.getAttribute('href')).endsWith(expected),'Map must show the reference for the selected destination');
   }else assert(await link.isHidden()&&await link.getAttribute('href')===null,'Map retained the previous public photo');
   await viewer.locator('#tools-toggle').click();
  }
  await viewer.selectOption('#destination',touch?'field-view':'west-academic');
  const beforeWalk=Number(await viewer.locator('#render-stats').getAttribute('data-ticks'));
  await viewer.locator('#walk').click();
  await viewer.waitForFunction(()=>document.body.classList.contains('walking')&&document.activeElement?.tagName==='CANVAS');
  await viewer.waitForFunction(tick=>{
   const stats=document.querySelector('#render-stats').dataset;
   return Number(stats.ticks)>tick&&Number(stats.camera.split(',')[1])<2.5;
  },beforeWalk);
  // Closing the map via the same Menu control should return keyboard movement
  // to the scene. The timed sample below then turns or walks without refocusing.
  await viewer.locator('#tools-toggle').click();
  await viewer.locator('#map-panel summary').click();
  await viewer.locator('#tools-toggle').click();
  await viewer.waitForFunction(()=>document.activeElement?.tagName==='CANVAS'&&!document.querySelector('#tools-panel').matches(':popover-open'));
  const pose=()=>viewer.locator('#render-stats').evaluate(el=>{
   const [x,,z,yaw]=el.dataset.camera.split(',').map(Number);
   return {x,z,yaw,frames:Number(el.dataset.frames)};
  });
  const start=await pose();
  const session=touch?await page.context().newCDPSession(page):null;
  try{
   if(touch){
    const pad=await viewer.locator('.game-joystick-zone.active').boundingBox();
    assert(pad,'Walking has a touch movement pad');
    const x=pad.x+pad.width/2,y=pad.y+pad.height/2;
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-38}]});
   }else await page.keyboard.down('KeyE');
   const timing=await viewer.evaluate(async()=>{
    const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    for(let i=0;i<8;i++)await next();
    const elapsed=[];let previous=await next();
    for(let i=0;i<45;i++){
     const time=await next();elapsed.push(time-previous);previous=time;
    }
    elapsed.sort((a,b)=>a-b);
    return {medianMs:elapsed[22],p95Ms:elapsed[42]};
   });
   const end=await pose();
   const yawChange=Math.abs(Math.atan2(Math.sin(end.yaw-start.yaw),Math.cos(end.yaw-start.yaw)));
   const distance=Math.hypot(end.x-start.x,end.z-start.z);
   const framesDrawn=end.frames-start.frames;
   assert((touch?distance>.2:yawChange>.05)&&framesDrawn>=3,'Frame sample did not capture rendered movement');
   motion.push({width,quality,input:touch?'touch joystick':'keyboard turn',...timing,framesDrawn,yawChange,distance});
   if(frameBudget!==null)assert(timing.p95Ms<=frameBudget,'Walking exceeds the configured frame-time budget');
  }finally{
   if(touch){
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await session.detach();
   }else await page.keyboard.up('KeyE');
  }
  if(touch)await checkWalkingRotation(page,viewer);
  else{
   await page.keyboard.press('Escape');
   assert(await viewer.locator('#walk').evaluate(el=>el===document.activeElement&&el.getAttribute('aria-pressed')==='false'));
   await checkKeyboardTour(page,viewer);
  }
  await viewer.selectOption('#destination','bell-view');
  await viewer.locator('#walk').click();
  const ring=viewer.getByRole('button',{name:/Ring bell/});
  await ring.waitFor();
  assert.equal(await ring.locator('kbd').isVisible(),!touch);
  if(touch)await ring.tap();else await page.keyboard.press('Enter');
  await viewer.getByRole('button',{name:/Ringing|Bell swinging/}).waitFor();
  await checkInteriorReturn(page,viewer,touch);
  assert.deepEqual(errors,[]);await page.close();
 }
 await writeFile(path.join(out,'metrics.json'),JSON.stringify({browser:browser.version(),renderers,results,motion},null,2));
 console.log(out,results,motion);
}finally{await browser.close();}
