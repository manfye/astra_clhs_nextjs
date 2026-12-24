import * as THREE from 'three';
import {pickNoteWall} from './campus-wall-picking.mjs';
import {shownNote} from './note-wall-anchor.mjs';
import {installPaperSlips} from './campus-paper-slips.mjs';
import {nearestDestination,noteLandmarks} from './campus-destinations.mjs';

export function installCampusNotes({scene,camera,walker,canvas,startWalk,notice=()=>{},valid,floorAt,loadModel,invalidate}){
 const byId=id=>document.getElementById(id);
 const dialog=byId('notes-dialog'),form=byId('note-form'),status=byId('note-status');
 const list=byId('note-list'),more=byId('notes-more'),submit=byId('note-submit');
 const events=new AbortController();
 const on=(node,type,fn,capture=false)=>node.addEventListener(type,fn,{capture,signal:events.signal});
 const slips=installPaperSlips({scene,camera,canvas,valid,loadModel,invalidate,signal:events.signal});
 const dates=new Intl.DateTimeFormat('en-MY',{dateStyle:'medium',timeZone:'Asia/Kuala_Lumpur'});
 // Construct a single folded-paper marker only when a visitor asks to see a saved spot.
 const pin=byId('map-note-pin'),caption=byId('map-note-caption'),mapPanel=byId('map-panel');
 let marker,selectedNote;
 function updateSpot(visible){
  if(!selectedNote)return;
  if(!visible){
   selectedNote=null;marker.visible=false;pin.setAttribute('hidden','');caption.hidden=true;
   return;
  }
  if(!mapPanel.open)return;
  const metres=Math.round(Math.hypot(selectedNote.x-camera.position.x,selectedNote.z-camera.position.z));
  const label=metres<2?'Note · right here':'Note · '+metres+' m away';
  if(caption.textContent!==label)caption.textContent=label;
 }
 function showSpot(saved){
  const note=shownNote(saved);
  if(!marker){
   const icon=document.createElement('canvas');icon.width=icon.height=96;
   const brush=icon.getContext('2d');
   brush.lineWidth=4;brush.strokeStyle='#365343';brush.fillStyle='#fff7cc';
   brush.beginPath();brush.moveTo(15,9);brush.lineTo(62,9);brush.lineTo(81,28);brush.lineTo(81,73);brush.lineTo(54,73);brush.lineTo(44,87);brush.lineTo(43,73);brush.lineTo(15,73);brush.closePath();brush.fill();brush.stroke();
   brush.beginPath();brush.moveTo(62,10);brush.lineTo(62,28);brush.lineTo(80,28);brush.moveTo(27,41);brush.lineTo(68,41);brush.moveTo(27,52);brush.lineTo(58,52);brush.stroke();
   const texture=new THREE.CanvasTexture(icon);texture.colorSpace=THREE.SRGBColorSpace;
   marker=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthWrite:false}));marker.scale.set(.44,.44,1);
   marker.name='Selected guest note';scene.add(marker);
  }
  marker.position.set(note.x,note.y+(note.wall ? .30 : .95),note.z);marker.visible=true;
  selectedNote=note;pin.removeAttribute('hidden');caption.hidden=false;
  pin.setAttribute('transform',`translate(${note.x} ${note.z})`);
  dialog.close('spot');invalidate();
 }
 let wall,location,pendingId,cursor,loadRequest,saving=false,remaining=null,opening=0;
 const drafts=new Map();
 const quota=byId('notes-quota'),retry=byId('notes-retry'),title=byId('notes-title');
 function showAllowance(){
  quota.textContent=remaining===null?'Checking your note allowance…':remaining===0?'All 3 notes pinned for this session.':remaining+' of 3 notes left this session.';
  if(remaining===0&&byId('notes-fields').contains(document.activeElement))title.focus();
  byId('notes-fields').disabled=saving||remaining===0;
  submit.disabled=saving||remaining===null||remaining===0;
 }
 async function checkAllowance(){
  const response=await fetch('/api/campus-notes?session=1',{cache:'no-store',signal:events.signal});
  if(!response.ok)throw Error();
  return (await response.json()).remaining;
 }
 function append(note,first=false){
  if([...list.children].some(row=>row.dataset.id===note.id))return;
  const row=document.createElement('li'),message=document.createElement('p'),by=document.createElement('small');
  row.dataset.id=note.id;message.textContent=note.text;
  const metres=Math.round(Math.hypot(note.x-location.x,note.z-location.z));
  by.textContent=[note.name||(!note.year?'Anonymous':''),note.year?'Batch '+note.year:'',dates.format(new Date(note.date)),metres<2?'Right here':metres+' m away'].filter(Boolean).join(' · ');
  const pin=document.createElement('button');pin.type='button';pin.textContent='Show spot';
  pin.onclick=()=>showSpot(note);
  row.append(message,by,pin);if(first)list.prepend(row);else list.append(row);
 }
 async function read(){
  loadRequest?.abort();const request=new AbortController();loadRequest=request;
  const params=new URLSearchParams({area:location.area.id});if(cursor)params.set('cursor',cursor);
  more.disabled=true;byId('notes-read-status').textContent='Loading notes…';
  try{
   const response=await fetch('/api/campus-notes?'+params,{signal:request.signal});
   if(!response.ok)throw Error();
   const page=await response.json();if(request.signal.aborted)return;
   for(const note of page.notes)append(note);
   cursor=page.cursor;more.hidden=!cursor;more.textContent='More notes';
   byId('notes-read-status').textContent=list.children.length?'':'Be the first to leave a memory here.';
  }catch{
   if(request.signal.aborted)return;
   more.hidden=false;more.textContent='Try again';
   byId('notes-read-status').textContent='Nearby notes could not load.';
  }finally{if(!request.signal.aborted)more.disabled=false;}
 }
 async function openNotes(focusEditor){
  if(dialog.open||document.body.matches('.outbreak,.playing')||byId('notes-open').disabled)return;
  ++opening;
  byId('tools-panel').hidePopover();
  if(!walker.active)startWalk();
  if(!walker.active)return;
  // Pins store ground coordinates only, so one left upstairs would land below.
  if(walker.upstairs){notice('Campus notes work on the ground floor. Go downstairs to read or leave one.');return;}
  const {x,z}=camera.position,area=nearestDestination(x,z,noteLandmarks);
  // A small step still counts as returning to a draft. Keep its original pin coordinates.
  location={x,z,area};let nearest=1;
  for(const spot of drafts.keys()){
   const distance=Math.hypot(spot.x-x,spot.z-z);
   if(spot.area.id===area.id&&distance<nearest){nearest=distance;location=spot;}
  }
  const draft=drafts.get(location);
  wall=draft?.wall;showSurface();
  byId('note-spot').textContent='Near '+location.area.name;
  pendingId=draft?.id??crypto.randomUUID();cursor=null;list.replaceChildren();form.reset();
  if(draft){
   form.elements.message.value=draft.text;form.elements.signature.value=draft.name;form.elements.batch.value=draft.year;
  }
  status.textContent=draft?'Draft restored at this spot.':'';
  remaining=null;showAllowance();more.hidden=true;dialog.returnValue='';dialog.showModal();
  (focusEditor?form.elements.message:title).focus();void read();
  await refreshAllowance();
 }
 async function refreshAllowance(){
  const generation=opening;
  retry.hidden=true;quota.textContent='Checking your note allowance…';
  try{
   // First-time tabs share the same session cookie before either can submit.
   const count=navigator.locks?await navigator.locks.request('campus-notes-session',checkAllowance):await checkAllowance();
   if(generation!==opening||!dialog.open)return;
   remaining=count;showAllowance();
  }catch{
   if(generation!==opening||!dialog.open)return;
   quota.textContent='Could not check your note allowance.';retry.hidden=false;
  }
 }
 const wallButton=byId('note-choose-wall'),floorButton=byId('note-use-floor'),picker=byId('wall-picker');
 function showSurface(){
  byId('note-surface').textContent=wall?'On the selected wall':'On the floor here';
  wallButton.textContent=wall?'Change wall spot':'Choose wall spot';
  floorButton.hidden=!wall;
 }
 function endPick(){
  dialog.classList.remove('choosing-wall');picker.hidden=true;
  dialog.setAttribute('aria-labelledby','notes-title');wallButton.focus();
 }
 on(wallButton,'click',()=>{
  byId('wall-pick-hint').textContent=matchMedia('(pointer: coarse)').matches
   ?'Tap the wall where you want your note.'
   :'Click a wall spot, or press Enter to choose the centre.';
  dialog.setAttribute('aria-labelledby','wall-pick-hint');
  picker.hidden=false;dialog.classList.add('choosing-wall');byId('wall-surface').focus();
 });
 on(byId('wall-cancel'),'click',endPick);
 on(byId('wall-surface'),'click',event=>{
  const rect=canvas.getBoundingClientRect();
  const x=event.detail?event.clientX:rect.left+rect.width/2;
  const y=event.detail?event.clientY:rect.top+rect.height/2;
  const hit=pickNoteWall({scene,camera,canvas,valid,location,floor:floorAt(location.x,location.z)},x,y);
  if(!hit){byId('wall-pick-hint').textContent='Choose a clear patch of wall within three metres. You can close the note to walk closer.';return;}
  wall=hit;showSurface();saveDraft();endPick();
 });
 on(floorButton,'click',()=>{wall=undefined;showSurface();saveDraft();wallButton.focus();});
 on(byId('notes-open'),'click',()=>openNotes(false));
 on(retry,'click',refreshAllowance);
 function shortcut(event){
  if(event.key.toLowerCase()!=='n'||event.repeat||event.isComposing||event.defaultPrevented||
     event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||dialog.open||
     event.target?.closest?.('input,textarea,select,[contenteditable="true"],dialog')||
     document.body.matches('.outbreak,.playing')||byId('notes-open').disabled)return;
  event.preventDefault();void openNotes(true);
 }
 on(window,'keydown',shortcut);
 // The first key can land in the Next.js shell before the iframe receives focus.
 if(window.parent!==window&&document.referrer&&new URL(document.referrer).origin===window.location.origin)on(window.parent,'keydown',shortcut);
 on(more,'click',read);
 on(dialog,'cancel',event=>{if(!picker.hidden){event.preventDefault();endPick();}else if(saving)event.preventDefault();});
 on(byId('notes-close'),'click',()=>dialog.close());
 on(dialog,'close',()=>{
  loadRequest?.abort();
  if(dialog.returnValue==='spot'){
   byId('tools-panel').showPopover();mapPanel.open=true;updateSpot(true);
   mapPanel.querySelector('summary').focus({preventScroll:true});
  }else canvas.focus({preventScroll:true});
 });
 on(window,'keydown',event=>{
  if(dialog.open&&event.code==='Escape'){event.stopImmediatePropagation();event.preventDefault();if(!picker.hidden)endPick();else if(!saving)dialog.close();}
 },true);
 function saveDraft(){
  pendingId=crypto.randomUUID();
  const {message,signature,batch}=form.elements;
  if(wall||message.value||signature.value||batch.value){
   drafts.set(location,{id:pendingId,text:message.value,name:signature.value,year:batch.value,wall});
  }else drafts.delete(location);
 }
 on(form,'input',saveDraft);
 on(form,'submit',async event=>{
  event.preventDefault();if(saving||remaining===null||remaining===0)return;
  if(!form.elements.message.value.trim()){status.textContent='Write a note first.';form.elements.message.focus();return;}
  const payload={id:pendingId,text:form.elements.message.value.trim(),name:form.elements.signature.value.trim(),year:form.elements.batch.value,x:location.x,z:location.z,wall};
  saving=true;list.inert=true;byId('notes-fields').disabled=true;submit.disabled=true;byId('notes-close').disabled=true;status.textContent='Pinning your note…';
  try{
   const response=await fetch('/api/campus-notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:events.signal});
   const result=await response.json();if(Number.isInteger(result.remaining))remaining=result.remaining;
   if(!response.ok)throw Error(result.error||'Please try again.');
   slips.remember(result.note);
   append(result.note,true);byId('notes-read-status').textContent='';drafts.delete(location);form.reset();wall=undefined;showSurface();pendingId=crypto.randomUUID();
   status.textContent='Pinned here for other visitors.';
  }catch(error){if(!events.signal.aborted)status.textContent=error.message+' Your draft is still here.';}
  finally{saving=false;list.inert=false;showAllowance();byId('notes-close').disabled=false;}
 });
 byId('notes-open').disabled=false;
 return {
  update(visible){updateSpot(visible);slips.update(visible);},
  dispose(){
   events.abort();loadRequest?.abort();slips.dispose();
   if(marker){marker.removeFromParent();marker.material.map.dispose();marker.material.dispose();}
  }
 };
}
