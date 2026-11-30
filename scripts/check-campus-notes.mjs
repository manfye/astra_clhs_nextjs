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
  if(req.headers['x-allow-overwrite']!=='0'||req.headers['x-vercel-blob-access'] === 'public'){res.writeHead(400).end();return;}
  if(records.has(pathname)){res.writeHead(409).end();return;}
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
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
  await page.goto(base+'/campus/index.html?view=bell-view');
  await page.locator('#walk:enabled').waitFor({timeout:120000});
  await page.locator('#tools-toggle').click();await page.locator('#notes-open').click();
  await page.locator('#notes-dialog[open]').waitFor();
  if(writer){
   await page.getByLabel('Leave a memory here').fill('Meeting the class beside the bell.');
   await page.getByLabel('Batch year').fill('2012');
   await page.locator('#note-submit').click();
   await page.getByText('Pinned here for other visitors.').waitFor();
   assert.equal(records.size,1);
   const note=JSON.parse([...records.values()][0].body);
   assert.equal(note.name,'');assert.equal(note.year,'2012');assert(Number.isFinite(note.y)&&Number.isFinite(Date.parse(note.date)));
  }else{
   await page.getByText('Meeting the class beside the bell.').waitFor();
   assert.match(await page.locator('#note-list').textContent(),/2012.*Right here/s);
   await page.getByLabel('Leave a memory here').fill('One more memory.');
   await page.locator('#note-submit').click();await page.getByText('Pinned here for other visitors.').waitFor();
   assert.match(await page.locator('#note-list').textContent(),/Anonymous/);
  }
  if(writer)await page.keyboard.press('Escape');else await page.getByRole('button',{name:'Show spot'}).first().click();
  assert(!await page.locator('#notes-dialog').isVisible());
  assert(await page.locator('body.walking').count());
  await context.close();
 }
 assert.equal(records.size,2);
 console.log('Two independent guest sessions posted and read location-stamped notes through Next.js and the Blob SDK using a local fixture.');
}finally{
 await browser?.close();app.kill();fixture.closeAllConnections();fixture.close();
}
