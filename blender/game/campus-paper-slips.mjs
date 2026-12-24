import * as THREE from 'three';
import {disposeObject} from './campus-resources.mjs';
import {noteLandmarks as landmarks} from './campus-destinations.mjs';
import {shownNote} from './note-wall-anchor.mjs';

const reach=6;
const refreshMs=120000;


// Notes are filed under their nearest landmark. Include adjacent landmark regions
// when their dividing line comes within reach, even before the visitor crosses it.
function nearbyAreas(x,z){
 const distance=d=>(x-d.spawn[0])**2+(z-d.spawn[1])**2;
 return landmarks.filter(d=>landmarks.every(e=>distance(d)-distance(e)<=
  2*(reach+1)*Math.hypot(d.spawn[0]-e.spawn[0],d.spawn[1]-e.spawn[1])))
  .sort((a,b)=>distance(a)-distance(b)).map(d=>d.id);
}

export function installPaperSlips({scene,camera,canvas,valid,loadModel,invalidate,signal}){
 const layer=document.getElementById('slip-targets'),reader=document.getElementById('slip-reader');
 const message=document.getElementById('slip-message'),signed=document.getElementById('slip-signature');
 const next=document.getElementById('slip-next'),count=document.getElementById('slip-count');
 const dates=new Intl.DateTimeFormat('en-MY',{dateStyle:'medium',timeZone:'Asia/Kuala_Lumpur'});
 const group=new THREE.Group();group.name='Guest paper slips';scene.add(group);
 const views=new Map(),areas=new Map(),fresh=new Map();
 const anchor=new THREE.Vector3(),last=new THREE.Vector2(Infinity,Infinity);
 let wanted=[],visible=false,busy=false,dirty=true,refreshAt=0,reading=[],index=0;

 let source=null,loading=false,retryModelAt=0;
 async function prepareModel(){
  if(source||loading||Date.now()<retryModelAt)return;
  loading=true;
  try{
   const asset=await loadModel('./school/folded-note.glb');
   if(signal.aborted){disposeObject(asset.scene);return;}
   source=asset.scene;
   for(const {mesh} of views.values())mesh.add(source.clone(true));
   layer.classList.add('paper-loaded');invalidate();
  }catch{retryModelAt=Date.now()+30000;}
  finally{loading=false;}
 }

 function renderPage(){
  const note=reading[index];message.textContent=note.text;
  signed.textContent=[note.name||'Anonymous',note.year&&'Batch '+note.year,dates.format(new Date(note.date))].filter(Boolean).join(' · ');
  document.getElementById('slip-place').textContent=note.spot;
  count.textContent=(index+1)+' of '+reading.length;count.hidden=next.hidden=reading.length<2;
 }
 function unfold(notes){
  if(!visible||document.querySelector('dialog[open],:popover-open'))return;
  reading=notes.slice();index=0;renderPage();reader.showModal();
  document.getElementById('slip-close').focus();invalidate();
 }
 next.addEventListener('click',()=>{index=(index+1)%reading.length;renderPage();},{signal});
 document.getElementById('slip-close').addEventListener('click',()=>reader.close(),{signal});
 window.addEventListener('keydown',e=>{
  if(reader.open&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();reader.close();}
 },{capture:true,signal});
 reader.addEventListener('close',()=>{reading=[];canvas.focus({preventScroll:true});invalidate();},{signal});

 function area(id){
  if(!areas.has(id))areas.set(id,{notes:new Map(),due:0});
  return areas.get(id);
 }
 function remember(note){
  // A cached listing may predate a successful post in this tab.
  fresh.set(note.id,{note,until:Date.now()+refreshMs});dirty=true;invalidate();
 }
 async function load(){
  if(busy||!visible||signal.aborted)return;
  busy=true;
  try{
   while(visible&&!signal.aborted){
    const id=wanted.find(key=>area(key).due<=Date.now());if(!id)break;
    const cache=area(id),notes=new Map();
    try{
     let cursor;
     do{
      const query=new URLSearchParams({area:id});if(cursor)query.set('cursor',cursor);
      const response=await fetch('/api/campus-notes?'+query,{signal});
      if(!response.ok)throw Error('Notes unavailable');
      const page=await response.json();
      for(const note of page.notes)notes.set(note.id,note);
      cursor=page.cursor;
      if(signal.aborted||!visible||!wanted.includes(id))break;
     }while(cursor);
     if(!cursor&&!signal.aborted){cache.notes=notes;cache.due=Date.now()+refreshMs;}
    }catch{cache.due=Date.now()+30000;}
    if(!signal.aborted){dirty=true;invalidate();}
   }
  }finally{busy=false;}
 }

 function refresh(){
  const groups=new Map(),seen=new Set(),now=Date.now();
  function add(saved){
   const note=shownNote(saved);
   if(seen.has(note.id)||Math.hypot(note.x-camera.position.x,note.z-camera.position.z)>reach+.4)return;
   seen.add(note.id);
   const coords=[note.x,note.y,note.z];
   if(note.wall)coords.push(note.wall.nx,note.wall.nz);
   const key=coords.map(v=>v.toFixed(2)).join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(note);
  }
  for(const id of wanted)for(const note of area(id).notes.values())add(note);
  for(const [id,item] of fresh)if(item.until>now)add(item.note);else fresh.delete(id);
  for(const [key,view] of views)if(!groups.has(key)){
   view.mesh.removeFromParent();view.button.remove();views.delete(key);
  }
  for(const [key,notes] of groups){
   let view=views.get(key);
   if(!view){
    const note=notes[0],mesh=new THREE.Group();
    if(source)mesh.add(source.clone(true));
    mesh.position.set(note.x,note.y,note.z);
    if(note.wall){
     const {nx,nz}=note.wall;
     mesh.position.x+=.012*nx;mesh.position.z+=.012*nz;
     mesh.rotation.set(Math.PI/2,Math.atan2(nx,nz),0,'YXZ');
    }else{
     mesh.position.y+=.035;
     mesh.rotation.y=(parseInt(note.id.slice(0,4),16)||0)*.017;
    }
    const button=document.createElement('button');button.type='button';button.className='slip-target';
    button.textContent='Unfold note';button.hidden=true;
    view={mesh,button,notes};
    mesh.userData.spot=key;
    button.onclick=()=>unfold(view.notes);
    layer.append(button);group.add(mesh);views.set(key,view);
   }
   view.notes=notes;
   const point=view.mesh.position,wall=notes[0].wall;
   // The walk collider has a body radius. End the sightline on the readable side of a wall.
   const x=point.x+(wall?.nx??0)*.40,z=point.z+(wall?.nz??0)*.40;
   view.reachable=canReach(x,z);
  }
  if(views.size)void prepareModel();
 }
 function canReach(x,z){
  const steps=Math.ceil(Math.hypot(x-camera.position.x,z-camera.position.z)/.18);
  for(let i=1;i<steps;i++){
   const t=i/steps;
   if(!valid(camera.position.x+(x-camera.position.x)*t,camera.position.z+(z-camera.position.z)*t))return false;
  }
  return true;
 }
 function update(active){
  if(visible!==active){visible=active;group.visible=active;layer.hidden=!active;dirty=true;}
  if(!active)return;
  const p=camera.position,now=Date.now();
  if(dirty||Math.hypot(last.x-p.x,last.y-p.z)>.35||now>=refreshAt){
   wanted=nearbyAreas(p.x,p.z);last.set(p.x,p.z);refresh();dirty=false;
   refreshAt=now+30000;void load();
  }
  if(!views.size)return;
  camera.updateMatrixWorld();
  let atFeet=null,nearest=1.65;
  for(const view of views.values()){
   const {mesh,button}=view,distance=Math.hypot(mesh.position.x-p.x,mesh.position.z-p.z);
   const wall=view.notes[0].wall;
   view.frontFacing=!wall||(p.x-mesh.position.x)*wall.nx+(p.z-mesh.position.z)*wall.nz>0;
   anchor.copy(mesh.position);if(!wall)anchor.y+=.05;anchor.project(camera);
   view.onScreen=view.frontFacing&&view.reachable&&distance<=reach&&Math.abs(anchor.x)<1&&Math.abs(anchor.y)<1&&Math.abs(anchor.z)<1;
   if(view.onScreen){
    button.style.left=(50+anchor.x*50)+'%';button.style.top=(50-anchor.y*50)+'%';
    button.style.zIndex=String(Math.round((reach-distance)*10));
   }else if(!wall&&view.reachable&&distance<nearest){atFeet=view;nearest=distance;}
  }
  for(const view of views.values()){
   view.button.classList.toggle('at-feet',view===atFeet);
   view.button.hidden=!view.onScreen&&view!==atFeet;
  }
 }

 // The paper may fill more of the screen than its minimum-size touch target.
 // Accept a click on any visible facet, but let dragging rotate the camera.
 const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
 let press;
 canvas.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY,e.pointerId];},{signal});
 canvas.addEventListener('pointermove',e=>{
  if(press&&press[2]===e.pointerId&&Math.hypot(e.clientX-press[0],e.clientY-press[1])>6)press=null;
 },{signal});
 canvas.addEventListener('pointercancel',()=>{press=null;},{signal});
 canvas.addEventListener('click',e=>{
  if(!press||!visible||!views.size)return;
  press=null;const rect=canvas.getBoundingClientRect();
  mouse.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
  ray.setFromCamera(mouse,camera);ray.far=reach+.6;
  for(const hit of ray.intersectObjects(group.children,true)){
   let parent=hit.object;while(parent&&parent.parent!==group)parent=parent.parent;
   const view=views.get(parent?.userData.spot);
   if(view?.frontFacing&&view.reachable){unfold(view.notes);return;}
  }
 },{signal});
 return {update,remember,dispose(){
  group.removeFromParent();if(source)disposeObject(source);
  layer.replaceChildren();views.clear();areas.clear();fresh.clear();
 }};
}
