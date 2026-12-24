import {scoreHash,spotHash} from './campus-share-link.mjs';

const $=id=>document.getElementById(id);
const shapes={portrait:{width:1080,height:1350,strip:170},story:{width:1080,height:1920,strip:170},wide:{width:1920,height:1080,strip:150}};
const credit='Map data © OpenStreetMap contributors',school='Chung Ling High School, Penang';
const serif='Georgia,"Songti SC","Noto Serif CJK SC",serif',sans='"Trebuchet MS","PingFang SC","Noto Sans CJK SC",sans-serif';
const signatureKey='clhs.explorer.batch';

/** Shrink one line until it fits. Very long lines end in an ellipsis. */
function line(c,text,x,y,width,size,style,least=.6){
 let s=size;const font=()=>{c.font=style.replace('$',s+'px');};font();
 while(c.measureText(text).width>width&&s>size*least){s-=1;font();}
 let shown=text;while(shown.length>1&&c.measureText(shown).width>width)shown=[...shown].slice(0,-(shown.endsWith('…')?2:1)).join('').trimEnd()+'…';
 c.fillText(shown,x,y);
}
function sheet(width,height){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas;}

function photoCard({view,shape,caption}){
 const {width,height,strip}=shapes[shape],canvas=sheet(width,height),c=canvas.getContext('2d'),top=height-strip,pad=44;
 c.drawImage(view,0,0,width,top);
 c.fillStyle='#faf9ef';c.fillRect(0,top,width,strip);
 c.textBaseline='alphabetic';c.fillStyle='#253c32';line(c,caption,pad,top+strip*.46,width-pad*2,50,'italic $ '+serif);
 c.fillStyle='#4b6155';c.font='25px '+sans;c.fillText(school+' · 3D campus',pad,top+strip*.76);
 c.textAlign='right';c.font='19px '+sans;c.fillText(credit,width-pad,top+strip*.76);
 return canvas;
}

function scoreCard({view,round,name,batch}){
 const width=1080,height=1350,pad=72,canvas=sheet(width,height),c=canvas.getContext('2d');
 c.drawImage(view,0,0,width,height);
 const shade=c.createLinearGradient(0,0,0,height);
 for(const [at,alpha] of [[0,.72],[.24,.2],[.44,.3],[.64,.9],[1,.97]])shade.addColorStop(at,`rgba(15,29,24,${alpha})`);
 c.fillStyle=shade;c.fillRect(0,0,width,height);
 c.textBaseline='alphabetic';c.fillStyle='#f7f4e6';
 c.font='700 34px '+sans;c.fillText('Zombie escape',pad,108);
 c.font='26px '+sans;c.fillStyle='#dfe5d6';c.fillText(school,pad,148);
 const who=[name,batch&&'Batch '+batch].filter(Boolean).join(' · ');
 c.fillStyle='#ffd58a';line(c,(round.won?'Everyone made it':'Overrun')+(who?' · '+who:''),pad,820,width-pad*2,42,'700 $ '+sans);
 c.fillStyle='#f7f4e6';line(c,round.score.toLocaleString('en'),pad-6,1010,width-pad*2,200,'700 $ '+sans);
 const cells=[['Kills',round.kills],['Headshots',round.heads],['Accuracy',round.accuracy+'%'],['Time',round.time]],step=(width-pad*2)/4;
 cells.forEach(([label,value],i)=>{
  c.fillStyle='#dfe5d6';c.font='25px '+sans;c.fillText(label,pad+step*i,1092);
  c.fillStyle='#f7f4e6';c.font='700 46px '+sans;c.fillText(String(value),pad+step*i,1146);
 });
 c.fillStyle='#ffbf4d';c.fillRect(pad,1196,width-pad*2,3);
 c.fillStyle='#f7f4e6';line(c,'Beat my score at '+location.host,pad,1252,width-pad*2,32,'700 $ '+sans);
 c.fillStyle='#b9c4b6';c.font='19px '+sans;c.fillText(credit,pad,1292);
 return canvas;
}

/**
 * Photo mode, spot links and score cards. Images are drawn on this device and
 * leave it only when the visitor saves or shares them.
 */
export function installCampusShare({canvas,capture,spot,setZoom,light,round,notice}){
 const events=new AbortController(),listen=(target,type,fn,capturing=false)=>target.addEventListener(type,fn,{signal:events.signal,capture:capturing});
 const dialog=$('share-dialog'),preview=$('share-preview'),fields={caption:$('share-caption'),name:$('share-name'),batch:$('share-batch')};
 const base=new URL('/',location.href).href;
 let current=null,blob=null,url='',job=0,timer=0,framing=false,shape='portrait',restoreFocus=null;

 function status(message){$('share-status').textContent=message;}
 function clearImage(){blob=null;if(url)URL.revokeObjectURL(url);url='';preview.removeAttribute('src');}
 const file=()=>new File([blob],current.file+'.jpg',{type:'image/jpeg'});
 const link=()=>base+(current.kind==='score'?scoreHash(current.round.score,batch()):current.hash);
 const batch=()=>/^\d{4}$/.test(fields.batch.value)?fields.batch.value:'';
 function message(){
  if(current.kind==='score')return `I scored ${current.round.score.toLocaleString('en')} in the Chung Ling zombie escape${batch()?' for batch '+batch():''}. Can you beat it?`;
  return current.kind==='photo'?fields.caption.value.trim()||current.place:`Meet me here: ${current.place}, Chung Ling High School in 3D`;
 }
 async function draw(){
  const turn=++job;$('share-link').value=link();
  if(!current.view)return;
  const art=current.kind==='score'?scoreCard({view:current.view,round:current.round,name:fields.name.value.trim(),batch:batch()})
   :photoCard({view:current.view,shape:current.shape,caption:fields.caption.value.trim()||current.place});
  const next=await new Promise(done=>art.toBlob(done,'image/jpeg',.92));
  if(turn!==job||!current||events.signal.aborted)return;
  if(!next){status('The picture could not be made. Try again.');return;}
  const old=url;blob=next;url=URL.createObjectURL(blob);preview.src=url;if(old)URL.revokeObjectURL(old);
  $('share-save').disabled=false;offerShare();
 }
 function offerShare(){
  let able=Boolean(navigator.share);
  if(able&&blob)able=Boolean(navigator.canShare?.({files:[file()]}));
  $('share-send').hidden=!able;
 }
 function open(details,title,hint){
  clearTimeout(timer);clearImage();current=details;restoreFocus=document.activeElement;
  dialog.dataset.kind=details.kind;$('share-title').textContent=title;$('share-hint').textContent=hint;status('');
  preview.hidden=$('share-save').hidden=!details.view;$('share-save').disabled=true;
  $('share-caption-field').hidden=details.kind!=='photo';$('share-signature').hidden=details.kind!=='score';
  if(details.view)preview.alt=details.kind==='score'?`Score card showing ${details.round.score} points`:`Photo of ${details.place} in the 3D campus`;
  fields.caption.value='';fields.caption.placeholder=details.place??'';
  offerShare();dialog.showModal();dialog.scrollTop=0;$('share-title').focus();void draw();
 }
 function closed(){
  clearTimeout(timer);job++;clearImage();current=null;
  if(framing)$('photo-shutter').focus();else if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});
 }
 function save(){
  if(!blob)return;
  const a=document.createElement('a');a.href=url;a.download=current.file+'.jpg';document.body.append(a);a.click();a.remove();status('Picture saved to your downloads.');
 }
 async function copy(){
  const input=$('share-link');
  try{await navigator.clipboard.writeText(input.value);status('Link copied.');}
  catch{
   input.focus();input.select();
   let done=false;try{done=document.execCommand('copy');}catch{/* Manual copying still works. */}
   status(done?'Link copied.':'Link selected. Copy it from here.');
  }
 }
 async function send(){
  try{await navigator.share(blob?{files:[file()],text:message()+' '+link()}:{text:message(),url:link()});}
  catch(error){if(error.name!=='AbortError')status('Sharing is not available here. '+(blob?'Save the picture instead.':'Copy the link instead.'));}
 }
 listen($('share-close'),'click',()=>dialog.close());listen(dialog,'close',closed);
 // Typing and Escape belong to the dialog, not the walking controls or the game.
 for(const type of ['keydown','keyup'])listen(dialog,type,event=>event.stopPropagation());
 listen($('share-save'),'click',save);listen($('share-copy'),'click',()=>void copy());listen($('share-send'),'click',()=>void send());
 try{fields.batch.value=localStorage.getItem(signatureKey)?.match(/^\d{4}$/)?.[0]??'';}catch{/* Storage is optional. */}
 for(const input of Object.values(fields))listen(input,'input',()=>{
  if(input===fields.batch){input.value=input.value.replace(/\D/g,'');try{localStorage.setItem(signatureKey,batch());}catch{/* Storage is optional. */}}
  $('share-save').disabled=true;clearTimeout(timer);timer=setTimeout(()=>{if(current)void draw();},180);
 });
 listen($('share-form'),'submit',event=>event.preventDefault());

 // --- photo mode
 function layout(){
  if(!framing)return;
  const {width,height,strip}=shapes[shape],ratio=width/(height-strip),bar=$('photo-bar').offsetHeight;
  // The frame stays centred on the view so the picture matches what it surrounds.
  const tall=Math.min(innerHeight-2*(bar+18),(innerWidth-24)/ratio),frame=$('photo-frame');
  frame.style.height=tall+'px';frame.style.width=tall*ratio+'px';
 }
 function pick(name){shape=name;for(const button of $('photo-shapes').children)button.setAttribute('aria-pressed',String(button.dataset.shape===name));layout();}
 function lamp(){$('photo-light').textContent=light.value==='golden'?'Daylight':'Golden hour';}
 function enter(){
  if(framing||dialog.open||document.body.matches('.playing,.outbreak'))return;
  framing=true;document.body.classList.add('photo');$('photo-mode').hidden=false;$('photo-zoom').value='1';setZoom(1);lamp();pick(innerWidth>innerHeight?'wide':'portrait');
  // Keep canvas focus so walking keys and Escape continue to work.
  canvas.focus({preventScroll:true});
 }
 function leave(){
  if(!framing)return;
  framing=false;document.body.classList.remove('photo');$('photo-mode').hidden=true;setZoom(1);$('photo-open').focus({preventScroll:true});
 }
 function shoot(){
  const {width,height,strip}=shapes[shape],here=spot();
  let view;
  try{view=capture(width,height-strip,$('photo-frame').offsetHeight/innerHeight);}
  catch(error){console.warn('Photo unavailable',error);notice('The photo could not be taken. Try again.');return;}
  open({kind:'photo',view,shape,place:here.name,hash:spotHash(here),file:'chung-ling-'+here.place},'Your campus photo','The link opens the campus where you took it.');
 }
 listen($('photo-open'),'click',enter);listen($('photo-close'),'click',leave);listen($('photo-shutter'),'click',shoot);
 listen($('photo-shapes'),'click',event=>{const name=event.target.closest('[data-shape]')?.dataset.shape;if(name)pick(name);});
 listen($('photo-zoom'),'input',event=>setZoom(Number(event.target.value)));
 listen($('photo-light'),'click',()=>{light.value=light.value==='golden'?'day':'golden';light.dispatchEvent(new Event('change'));lamp();});
 listen(window,'resize',layout);
 listen(window,'keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||dialog.open)return;
  if(framing&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();leave();}
  else if(event.code==='KeyP'&&!event.repeat&&!event.target?.closest?.('input,textarea,select,dialog,[popover]')){event.preventDefault();if(framing)shoot();else enter();}
 },true);

 // --- links and scores
 listen($('spot-open'),'click',()=>{
  const here=spot();
  open({kind:'spot',place:here.name,hash:spotHash(here)},'Share this spot',`${here.name}. The link opens here, facing the way you are now.`);
 });
 listen($('outbreak-share'),'click',()=>{
  const result=round();if(!result)return;
  let view;
  try{view=capture(1080,1350,1);}
  catch(error){console.warn('Score card unavailable',error);notice('The score card could not be made. Try again.');return;}
  open({kind:'score',view,round:result,file:'zombie-escape-'+result.score},'Your score card','The link starts the game with your score to beat.');
 });
 return {get framing(){return framing;},enable(){for(const id of ['photo-open','spot-open'])$(id).disabled=false;},
  dispose(){events.abort();clearTimeout(timer);clearImage();if(dialog.open)dialog.close();document.body.classList.remove('photo');}};
}
