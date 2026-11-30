// End-to-end guest flow against the production build and a loopback-only Blob fixture.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright-core';

const records=new Map();
const listen=async server=>{server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port;};
const fixture=createServer(async(req,res)=>{
 const url=new URL(req.url,blobBase);
 res.setHeader('Content-Type','application/json');
 if(req.method==='PUT'){
  const pathname=url.searchParams.get('pathname');
  if(req.headers['x-vercel-blob-access'] === 'public'){res.writeHead(400).end();return;}
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  if(records.has(pathname)&&req.headers['x-allow-overwrite']==='0'){res.writeHead(400).end(JSON.stringify({error:{code:'bad_request',message:'Already exists'}}));return;}
  const body=Buffer.concat(chunks).toString(),meta={pathname,url:blobBase+'/'+pathname,downloadUrl:blobBase+'/'+pathname,size:Buffer.byteLength(body),uploadedAt:new Date()};
  records.set(pathname,{body,meta});res.end(JSON.stringify(meta));return;
 }
 if(url.searchParams.has('prefix')){
  const prefix=url.searchParams.get('prefix');
  res.end(JSON.stringify({blobs:[...records.values()].map(r=>r.meta).filter(m=>m.pathname.startsWith(prefix)),hasMore:false}));return;
 }
 const record=records.get(url.pathname.slice(1));res.writeHead(record?200:404).end(record?.body);
});
const blobBase=await listen(fixture);
const probe=createServer(),base=await listen(probe),port=probe.address().port;
await new Promise(resolve=>probe.close(resolve));
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{
 env:{...process.env,VERCEL_BLOB_API_URL:blobBase,CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_fixture_only'},stdio:['ignore','pipe','pipe']
});
const notes=()=>[...records.values()].filter(r=>r.meta.pathname.startsWith('guest-notes/'));
let browser;
try{
 for(let i=0;i<100;i++){
  try{if((await fetch(base)).ok)break;}catch{}
  if(app.exitCode!==null)throw Error('Build the app first with npm run build.');
  await delay(100);
 }
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 for(const writer of [true,false]){
  const context=await browser.newContext({viewport:writer?{width:1000,height:680}:{width:390,height:844},hasTouch:!writer,isMobile:!writer});
  const page=await context.newPage();
  await page.goto(writer?base+'/campus/index.html?view=bell-view':base);
  const view=writer?page:await (await page.locator('iframe').elementHandle()).contentFrame();

  await view.locator('#walk:enabled').waitFor({timeout:120000});
  if(!writer)await view.selectOption('#destination','bell-view');
  if(writer){
   await page.route('**/api/campus-notes?session=1',route=>route.fulfill({status:503,body:'{}'}),{times:1});
   await page.keyboard.press('n');
  }
  else{await view.locator('#tools-toggle').click();await view.locator('#notes-open').click();}
  await view.locator('#notes-dialog[open]').waitFor();
  if(writer){
   await view.getByLabel('Leave a memory here').fill('Keep my draft');
   const retry=view.getByRole('button',{name:'Retry allowance'});
   await retry.waitFor({timeout:4000});
   assert(await view.locator('#note-submit').isDisabled());
   await retry.click();
   await view.getByText('3 of 3 notes left this session.').waitFor();
   assert.equal(await view.locator('#note-text').inputValue(),'Keep my draft');
   await view.locator('#note-text').fill('');
  }else{
   await view.getByText('3 of 3 notes left this session.').waitFor();
   assert(await view.locator('#notes-title').evaluate(el=>el===document.activeElement),'opening from the menu starts in reading mode');
  }
  if(writer){
   await page.keyboard.press('n');assert.equal(await view.locator('#note-text').inputValue(),'n');
   await view.getByLabel('Leave a memory here').fill('Meeting the class beside the bell.');
   await view.getByLabel('Batch year').fill('2012');
   await page.keyboard.press('Escape');
   await page.keyboard.press('n');
   assert.equal(await view.locator('#note-text').inputValue(),'Meeting the class beside the bell.');
   assert.equal(await view.getByLabel('Batch year').inputValue(),'2012');
   // The server stores the note, but the browser loses its success response.
   await view.evaluate(()=>{
    const send=window.fetch;
    window.fetch=async function(input,init){
     const response=await send.call(this,input,init);
     if(input==='/api/campus-notes'&&init?.method==='POST'&&response.status===201){
      window.fetch=send;
      throw new TypeError('Connection lost after saving.');
     }
     return response;
    };
   });
   await view.locator('#note-submit').click();
   await view.getByText(/Your draft is still here/).waitFor();
   await page.keyboard.press('Escape');await page.keyboard.press('n');
   await view.locator('#note-submit').click();
   await view.getByText('Pinned here for other visitors.').waitFor();
   assert.equal(notes().length,1);
   const note=JSON.parse(notes()[0].body);
   assert.equal(note.name,'');assert.equal(note.year,'2012');assert(Number.isFinite(note.y)&&Number.isFinite(Date.parse(note.date)));
  }else{
   await view.getByText('Meeting the class beside the bell.').waitFor();
   assert.match(await view.locator('#note-list').textContent(),/2012.*Right here/s);
   await view.getByLabel('Leave a memory here').fill('One more memory.');
   await view.locator('#note-submit').click();await view.getByText('Pinned here for other visitors.').waitFor();
   assert.match(await view.locator('#note-list').textContent(),/Anonymous/);
  }
  if(writer){
   await page.keyboard.press('Escape');
   await view.locator('.slip-target.at-feet:visible').click();
   await view.locator('#slip-reader[open]').waitFor();
   assert.equal(await view.locator('#slip-message').textContent(),'Meeting the class beside the bell.');
   await page.keyboard.press('Escape');
   await view.locator('canvas:focus').waitFor();
  }
  else{
   const row=view.locator('#note-list li').filter({hasText:'Meeting the class beside the bell.'});
   await view.locator('#note-text').fill('Back at the bell.');
   await view.getByLabel(/^From/).fill('Lin');
   await row.getByRole('button',{name:'Show spot'}).click();
   await view.locator('#map-panel[open] #map-note-caption:visible').waitFor();
   assert.match(await view.locator('#map-note-caption').textContent(),/right here/i);
   const note=JSON.parse(notes()[0].body);
   assert.equal(await view.locator('#map-note-pin').getAttribute('transform'),`translate(${note.x} ${note.z})`);
   assert(await view.locator('#map-note-pin').isVisible());
   for(const [width,height] of [[390,844],[568,320]]){
    await page.setViewportSize({width,height});
    const fits=await view.locator('#map-note-caption').evaluate(el=>{
     const caption=el.getBoundingClientRect(),panel=el.closest('[popover]').getBoundingClientRect();
     return caption.top>=panel.top&&caption.bottom<=panel.bottom&&caption.right<=panel.right;
    });
    assert(fits,'saved spot caption fits the open map');
   }
   assert(await view.locator('#map-panel summary').evaluate(e=>e===document.activeElement));
   await page.keyboard.press('Escape');
   assert(await view.locator('canvas:focus').count());
   await view.selectOption('#destination','field-view');
   await view.locator('#tools-toggle').tap();await view.locator('#map-panel summary').tap();
   await view.waitForFunction(()=>/\d+ m away/.test(document.querySelector('#map-note-caption').textContent));
   const metres=parseInt((await view.locator('#map-note-caption').textContent()).match(/\d+/)[0]);
   const pose=(await view.locator('#render-stats').getAttribute('data-camera')).split(',').map(Number);
   assert.equal(metres,Math.round(Math.hypot(note.x-pose[0],note.z-pose[2])),'distance follows the walking position');
   await page.keyboard.press('Escape');
   await view.locator('#tools-toggle').tap();await view.locator('#notes-open').tap();
   assert.equal(await view.locator('#note-text').inputValue(),'','The field must have its own draft');
   await view.locator('#notes-close').tap();
   await view.selectOption('#destination','bell-view');
   await view.locator('#tools-toggle').tap();await view.locator('#notes-open').tap();
   assert.equal(await view.locator('#note-text').inputValue(),'Back at the bell.');
   assert.equal(await view.getByLabel(/^From/).inputValue(),'Lin');
   await view.locator('#notes-close').tap();
  }
  assert(!await view.locator('#notes-dialog').isVisible());
  assert(await view.locator('body.walking').count());
  if(!writer){
   await view.locator('#walk').tap();await view.locator('#tools-toggle').tap();await view.locator('#map-panel summary').tap();
   assert(await view.locator('#map-note-caption').isHidden());
   assert(await view.locator('#map-note-pin').isHidden());
  }
  if(writer){
   const other=await context.newPage();await other.goto(base+'/api/campus-notes?area=bell-view');
   const submit=(target,id,text)=>target.evaluate(async({id,text,note})=>{
    const response=await fetch('/api/campus-notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...note,id,text})});
    return {status:response.status,body:await response.json()};
   },{id,text,note:JSON.parse(notes()[0].body)});
   const second=crypto.randomUUID();
   assert.equal((await submit(page,second,'Second note')).status,201);
   assert.equal((await submit(other,second,'Second note')).status,200,'Retry does not consume a slot');
   const competing=await Promise.all([submit(page,crypto.randomUUID(),'Final spot A'),submit(other,crypto.randomUUID(),'Final spot B')]);
   assert.deepEqual(competing.map(r=>r.status).sort(),[201,429]);
   await other.close();await page.bringToFront();
   await page.reload({waitUntil:'domcontentloaded'});await view.locator('#walk:enabled').waitFor({timeout:120000});await page.keyboard.press('n');
   await view.getByText('All 3 notes pinned for this session.').waitFor();
   assert(await view.locator('#note-submit').isDisabled());
   assert(await view.locator('#notes-title').evaluate(el=>el===document.activeElement),'after all notes are pinned, keyboard visitors can read the dialog');
   assert.equal(notes().length,3);
  }
  await context.close();
 }
 assert.equal(notes().length,4);
 // Two historical JSON notes share a real ground coordinate in front of the field spawn.
 const memories=['See you after sports day.','Same place next year?'];
 for(const text of memories){
  const id=crypto.randomUUID(),pathname='memories/v1/field-view/'+id+'.json';
  const note={id,area:'field-view',spot:'Football field',date:'2026-11-23T08:00:00Z',name:'Lin',year:'2012',x:52,y:.48,z:-164,text};
  records.set(pathname,{body:JSON.stringify(note),meta:{pathname,url:blobBase+'/'+pathname,size:220,uploadedAt:new Date()}});
 }
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1000,height:680},hasTouch:touch,isMobile:touch});
  await page.goto(base+'/campus/index.html?view=field-view');
  await page.locator('#walk:enabled').click({timeout:120000});
  const paper=page.locator('.paper-loaded .slip-target:not(.at-feet):visible');
  await page.keyboard.down('w');
  try{await paper.waitFor();}finally{await page.keyboard.up('w');}
  if(touch)await paper.tap();else await paper.click();
  assert.equal(await page.locator('#slip-message').textContent(),memories[0]);
  assert.match(await page.locator('#slip-signature').textContent(),/Lin · Batch 2012/);
  await page.locator('#slip-next').click();
  assert.equal(await page.locator('#slip-message').textContent(),memories[1]);
  assert.equal(await page.locator('#slip-count').textContent(),'2 of 2');
  await page.locator('#slip-close').click();
  await page.locator('canvas:focus').waitFor();
  await page.locator('#walk').click();
  await page.locator('#slip-targets').waitFor({state:'hidden'});
  await page.close();
 }
 console.log('Freshly posted and historical folded notes open directly at their saved spots by mouse and touch. Stacked notes, signatures, closing and leaving walk mode passed.');
 console.log('Keyboard and touch notes, draft recovery, map pin and distance, idempotent writes, session limits and independent guest sessions passed.');
}finally{
 await browser?.close();app.kill();fixture.closeAllConnections();fixture.close();
}
