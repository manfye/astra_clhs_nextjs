// These walk-up encounters are interpretations. Their source notes live in data/references.
export function installSchoolMemories({canvas,camera,destinations,valid}){
 const $=id=>document.getElementById(id);
 const controller=new AbortController();
 const on=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:controller.signal});
 const locations=[
  ['front-classroom','classroom','Wipe the duty board','After the last class'],
  ['west-academic','recess','Pass a recess order','The recess order'],
  ['middle','dewan','Pick up a class photo','From the yearbook']
 ].map(([id,panel,prompt,title])=>({point:destinations.find(place=>place.id===id).spawn,panel,prompt,title}));
 const trigger=$('memory-discover'), dialog=$('school-memory'), title=$('memory-title');
 let nearby=null,lastX,lastZ,lastExploring;
 function update(exploring){
  const {x,z}=camera.position;
  if(x===lastX&&z===lastZ&&exploring===lastExploring)return;
  lastX=x;lastZ=z;lastExploring=exploring;
  const next=exploring&&locations.find(({point:[px,pz]})=>{
   if((px-x)**2+(pz-z)**2>9)return false;
   const steps=Math.ceil(Math.hypot(px-x,pz-z)/.25);
   for(let i=1;i<steps;i++)if(!valid(x+(px-x)*i/steps,z+(pz-z)*i/steps))return false;
   return true;
  })||null;
  if(next===nearby)return;
  nearby=next;trigger.hidden=!nearby;
  if(nearby)trigger.firstElementChild.textContent=nearby.prompt;
 }
 function open(){
  if(!nearby||!document.body.matches('.walking:not(.playing):not(.outbreak)')||document.querySelector('dialog[open],:popover-open'))return;
  for(const {panel} of locations)$('memory-'+panel).hidden=panel!==nearby.panel;
  title.textContent=nearby.title;
  if(nearby.panel==='dewan'&&!$('yearbook-image').hasAttribute('src')){
   $('yearbook-image').src='./references/chung-ling-class-of-1925.webp';
  }
  dialog.showModal();title.focus({preventScroll:true});
 }
 on(trigger,'click',open);
 on(window,'keydown',event=>{
  if(dialog.open&&event.key==='Escape'){
   event.preventDefault();event.stopPropagation();dialog.close();return;
  }
  if(event.target===canvas&&event.key==='Enter'&&!event.repeat&&!event.isComposing&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!trigger.hidden){
   event.preventDefault();open();
  }
 },{capture:true});
 on($('memory-close'),'click',()=>dialog.close());
 on(dialog,'close',()=>canvas.focus({preventScroll:true}));
 const rows=$('duty-rows'), duties=[...rows.children], reset=$('chalk-reset');
 function erase(row){
  if(!duties.includes(row)||row.disabled)return;
  row.disabled=true;
  if(duties.every(button=>button.disabled)){
   rows.hidden=true;$('chalk-farewell').hidden=false;reset.hidden=false;
   $('chalk-status').textContent='Under the duty list, someone left a farewell.';
   reset.focus({preventScroll:true});
  }
 }
 on(rows,'click',event=>erase(event.target.closest('button')));
 on(rows,'pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  rows.setPointerCapture(event.pointerId);erase(event.target.closest('button'));
 });
 on(rows,'pointermove',event=>{
  if(rows.hasPointerCapture(event.pointerId)){
   erase(document.elementFromPoint(event.clientX,event.clientY)?.closest('button'));
  }
 });
 on(reset,'click',()=>{
  for(const row of duties)row.disabled=false;
  rows.hidden=false;$('chalk-farewell').hidden=true;reset.hidden=true;
  $('chalk-status').textContent='Swipe down the duty list, or tap each line to erase it.';
  duties[0].focus();
 });
 const form=$('recess-form'), input=$('recess-order'), ticket=$('recess-ticket');
 on(input,'input',()=>input.setCustomValidity(''));
 on(form,'submit',event=>{
  event.preventDefault();
  const order=input.value.trim();
  if(!order){input.setCustomValidity('Write your order first.');input.reportValidity();return;}
  $('ticket-order').textContent=order;form.hidden=true;ticket.hidden=false;$('recess-another').focus();
 });
 on($('recess-another'),'click',()=>{ticket.hidden=true;form.hidden=false;form.reset();input.focus();});
 on($('yearbook-flip'),'click',event=>{
  const front=$('yearbook-front'),back=$('yearbook-back');
  front.hidden=!front.hidden;back.hidden=!front.hidden;
  event.currentTarget.textContent=front.hidden?'Show photograph':'Turn photo over';
 });
 return {update,dispose(){controller.abort();if(dialog.open)dialog.close();trigger.hidden=true;}};
}
