import {installCampusAudio} from './campus-audio.mjs';
import {loadCampusRelief} from './campus-surface-stream.mjs';
import {installClassroomLights,installWalkDetail} from './campus-walk-detail.mjs';
import {openDisciplineConnections} from './campus-discipline-room.mjs';
import {createScanApplicator} from './campus-scanned-finishes.mjs';
import {fitSportsCourt,fitSiteTrees} from './campus-school-finish.mjs';
import {installSchoolShelter,schoolShelterSurfaces} from './campus-shelter.mjs';
import {installGalleryLight} from './campus-gallery-light.mjs';
import {finishPenangTerrain} from './campus-landscape.mjs';
import {addAcademicWingRoofs,refineForm6Roof,updateAcademicRoofDetail} from './campus-building-roofs.mjs';
import {addForm6WindowDivisions,addAcademicGalleryRails,addAcademicWindowDivisions,installAcademicGalleries} from './campus-building-windows.mjs';
import {createHallSight} from './campus-hall-sight.mjs';
import {hiddenFromHall} from './campus-hall-hidden.mjs';
import {openBellPassage} from './campus-bell-passage.mjs';
import {addHeritageWalkway} from './campus-heritage-walkway.mjs';
import {inReplacementArea} from '../../data/comprehensive-building-study.mjs';
import {removeOldComprehensiveCluster,addComprehensiveBuilding,installCourtReflection} from './campus-comprehensive-building.mjs';
import {refineHallRoof} from './campus-hall-roof.mjs';
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createCampusNavigation} from './campus-navigation.mjs';
import {readStudyPose,studyPoseHash} from './campus-study-return.mjs';
import {installCampusWalk} from './campus-walk.mjs';
import {installCampusLighting} from './campus-lighting.mjs';
import {installCampusInteractions} from './campus-interactions.mjs';
import {destinations,tourStops,nearestDestination,walkingPlaces,referencePhotos} from './campus-destinations.mjs';
import {repaintSchool,toneSurroundings,refineCampusMaterials,addCampusAtmosphere,useTintedGlazing} from './campus-appearance.mjs';
import {refinePhotoClock,addPhotoWindowDivisions,addPhotoFlagpoles,addPhotoClockDial} from './campus-photo-details.mjs';
import {refineClockCrown,refineTowerBells} from './campus-clock-crown.mjs';
import {refineTowerWindows} from './campus-tower-windows.mjs';
import {installNeighbourhood} from './campus-neighbourhood.mjs';
import {installCentreBlock,fitEntranceSign} from './campus-centre-block.mjs';
import {addHallExterior,exposeHallExterior} from './campus-hall-exterior.mjs';
import {addGateDetails,hideSolidGateLeaves} from './campus-gate-details.mjs';
import {addFrontStreet} from './campus-front-street.mjs';
import {addEntranceTrees} from './campus-entrance-trees.mjs';
import {addFrontageCanopyDetails,refineEntranceLettering} from './campus-frontage-details.mjs';
import {refineForm6Walkway} from './campus-form6-walkway.mjs';
import {addMemorialStudy} from './campus-memorial.mjs';
import {addCourtyardStudies,installCourtFinishes,installCourtyardBranches} from './campus-courtyards.mjs';
import {createVegetation} from './campus-vegetation.mjs';
import {disposeObject,optionalTask} from './campus-resources.mjs';
import {installSchoolMemories} from './campus-school-memories.mjs';
import {installCampusNotes} from './campus-notes.mjs';
import {installCampusShare} from './campus-share.mjs';
import {readShared} from './campus-share-link.mjs';
import {createArrival,openingPose} from './campus-arrival.mjs';
import {warmSurfaces} from './campus-warm.mjs';
import {createFieldGrass} from './campus-grass.mjs';
import {createRenderSampler} from './render-sampling.mjs';

const $=id=>document.getElementById(id),coarse=matchMedia('(pointer: coarse)'),small=matchMedia('(max-width: 767px)');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const select=$('destination'),walkButton=$('walk'),loading=$('loading'),status=$('status');
const destinationGroups=[
 ['Entrance & frontage',['gate','near','entrance-detail','front-gallery','front-stairs','first-floor-gallery','front-classroom','discipline-room']],
 ['Hall & courtyards',['middle','hall-gallery','mirror-view','memorial-view','hall-roof','hall-side','west-academic','east-academic','academic-roofs','bell-passage','bell-view','amphitheatre-view']],
 ['Form 6 & comprehensive block',['form6-walkway','form6-roof','cars-view','comprehensive-facade','comprehensive-court','heritage-walkway','comprehensive-view']],
 ['Field & courts',['field-view','hills','court-view']]
];
const optionParents=new Map();
for(const [label,ids] of destinationGroups){
 const group=document.createElement('optgroup');group.label=label;select.append(group);
 for(const id of ids)optionParents.set(id,group);
}
for(const d of destinations){
 const option=new Option(d.name,d.id);
 const parent=optionParents.get(d.id);
 if(parent)parent.append(option);else select.insertBefore(option,select.firstChild);
}
select.value='wide';
let disposed=false,graphicsLost=false,renderer,scene,camera,controls,academicRoofs,draco,atmosphere,lighting,vegetation,neighbourhood,photoTrees,walker,interactions,penalty,basketball;
let raf=0,detailsFrame=0,lastFrame=0,lastSample=0,dirty=true,frameCount=0,drawCount=0,tourIndex=-1;
let autoLow=false,slowFrames=0,quality='high',coreReady=false,navReady=false,lastVegetationPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
let vegetationShadowsPending=false,photoZoom=1,share,arrival=null,flightReady=false;
const stats=$('render-stats'),statsSampler=createRenderSampler();
const mirrorLocation=new THREE.Vector3(7,2,-100),courtLocation=new THREE.Vector3(-30,2,125);
const cleanup=[],failed=new Map(),tasks=[],overviewTasks=[],restoreGlazing=[],direction=new THREE.Vector3();
const listen=(target,event,fn,options)=>{target.addEventListener(event,fn,options);cleanup.push(()=>target.removeEventListener(event,fn,options));};
const audio=installCampusAudio({control:$('campus-audio'),music:$('campus-music'),musicControl:$('music-toggle'),listen});
cleanup.push(audio.dispose);
for(const id of ['quality','light-mode']){
 const control=$(id),key='clhs.explorer.'+id;
 try{
  const saved=localStorage.getItem(key);
  if([...control.options].some(option=>option.value===saved))control.value=saved;
 }catch{/* Browser storage is optional. */}
 listen(control,'change',()=>{try{localStorage.setItem(key,control.value);}catch{/* Keep the current session setting. */}});
}
const notice=(message)=>{$('notice').hidden=!message;$('notice').querySelector('span').textContent=message;};
const passingNotice=message=>{notice(message);setTimeout(()=>{if(!disposed&&$('notice').querySelector('span').textContent===message)updateFailureNotice();},6000);};
/** Prepare newly loaded surfaces in the background, starting before their first frame where possible. */
let warming=false,warmAgain=false,warmTimer=0;
function warm(){
 if(warmTimer)return;
 warmTimer=setTimeout(async()=>{
  warmTimer=0;
  if(disposed||graphicsLost||!drawCount)return;
  if(warming){warmAgain=true;return;}
  warming=true;
  try{await warmSurfaces({renderer,scene,camera,stopped:()=>disposed||graphicsLost});if(!disposed)void interactions?.prepareMirror();}
  catch(error){if(!disposed)console.warn('Surface preparation skipped',error);}
  finally{warming=false;if(warmAgain){warmAgain=false;warm();}}
 });
}
cleanup.push(()=>clearTimeout(warmTimer));
function updateFailureNotice(){const names=[...failed.keys()];notice(names.length?`${names.join(', ')} could not load. You can keep exploring.`:'');$('retry-extras').hidden=!names.length;}
let shadeArrivals;
function task(name,run){const t=optionalTask(async()=>{await run();if(!disposed)shadeArrivals?.();warm();failed.delete(name);updateFailureNotice();invalidate();},error=>{if(disposed)return;console.warn(`${name} unavailable`,error);failed.set(name,t);updateFailureNotice();});tasks.push(t);return t;}
$('retry-extras').onclick=()=>{const retry=[...failed.values()];notice('Retrying optional details…');for(const t of retry)void t.load();};
$('retry').onclick=()=>location.reload();
async function json(path){const r=await fetch(path);if(!r.ok)throw new Error(`${path}: ${r.status}`);return r.json();}
/** The public page embeds this viewer, so a shared link's fragment can sit on either address. */
function sharedLink(){
 const own=readShared(location.hash);if(own||window.parent===window)return own;
 try{return readShared(window.parent.location.hash);}catch{return null;}
}
if(window.parent!==window)try{
 // A second link pasted into an open tab changes only the outer fragment.
 listen(window.parent,'hashchange',()=>{if(readShared(window.parent.location.hash))location.replace(location.pathname);});
}catch{/* Embedded elsewhere: only this frame's own address is readable. */}
function invalidate(){dirty=true;if(!disposed&&!graphicsLost&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
function openingFailed(message){
 const retry=$('retry'),canvas=renderer?.domElement;
 loading.dataset.phase='error';loading.hidden=false;status.textContent=message;retry.hidden=false;
 if(canvas){
  const hadFocus=document.activeElement===canvas;
  canvas.inert=true;
  if(hadFocus)retry.focus({preventScroll:true});
 }
}
function updateProjection(active=walker?.active??false){
 const destination=destinations.find(d=>d.id===select.value);
 const framing=innerWidth<700?destination?.portraitFov:destination?.landscapeFov;
 camera.fov=active?52:framing??52;
 if(photoZoom!==1)camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/photoZoom));
 camera.updateProjectionMatrix();
}
/** Stop the opening flight wherever it is and hand the camera back. */
function land(){if(!arrival)return;arrival=null;controls.enabled=!walker?.active;invalidate();}
function openingFrame(){const pose=openingPose(innerWidth/innerHeight);updateProjection();camera.position.copy(pose.position);controls.target.copy(pose.target);controls.update();invalidate();}
function view(d){land();updateProjection();camera.position.fromArray(d.position);controls.target.fromArray(d.target);controls.update();invalidate();}
function endTour(){tourIndex=-1;$('tour-start').hidden=false;$('tour-step').hidden=true;$('tour-next').hidden=true;$('tour-end').hidden=true;}
function setDestination(id){
 select.value=id;
 $('destination-caption').textContent=select.selectedOptions[0].textContent;
}
function startDestinationWalk(d){
 const [x,z]=d.walkTarget??[d.target[0],d.target[2]];
 return walker.start(...d.spawn,x,z,d.walkLookHeight,d.floor);
}
function choose(id){if(!coreReady)return;const d=destinations.find(d=>d.id===id)??destinations[0];setDestination(d.id);
 if(walker?.active){if(!startDestinationWalk(d)){notice('This walking start is unavailable. Choose another destination.');return;}}
 else view(d);
 $('location').textContent=d.name;invalidate();
}
select.onchange=()=>{endTour();choose(select.value);};
$('reset').onclick=()=>{endTour();walker?.stop();choose('wide');openingFrame();toolsPanel.hidePopover();select.focus();};
$('tour-start').onclick=()=>{
 walker?.stop();tourIndex=0;advanceTour();
 $('tour-next').focus({preventScroll:true});
};
function advanceTour(){choose(tourStops[tourIndex]);$('tour-start').hidden=true;$('tour-step').hidden=false;$('tour-next').hidden=false;$('tour-end').hidden=false;$('tour-step').textContent=`Stop ${tourIndex+1} of ${tourStops.length}`;$('tour-next').textContent=tourIndex===tourStops.length-1?'Finish tour':'Next stop';}
function finishTour(){endTour();$('tour-start').focus({preventScroll:true});}
$('tour-next').onclick=()=>{if(++tourIndex>=tourStops.length){finishTour();return;}advanceTour();};
$('tour-end').onclick=finishTour;
const toolsPanel=$('tools-panel');
const studyLinks=toolsPanel.querySelectorAll('a[data-interior-study]');
function updateStudyLinks(){
 if(!coreReady)return;
 const walking=!!walker?.active;
 const target=walking?camera.getWorldDirection(new THREE.Vector3()).add(camera.position):controls.target;
 const hash=studyPoseHash(select.value,walking,camera.position.toArray(),target.toArray());
 for(const link of studyLinks)link.hash=hash;
}
for(const link of studyLinks){
 listen(link,'focus',updateStudyLinks);
 listen(link,'contextmenu',updateStudyLinks);
 listen(link,'auxclick',updateStudyLinks);
 listen(link,'click',event=>{
  updateStudyLinks();
  if(coreReady&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
   history.replaceState({...history.state,studyDeparture:link.hash},'');
   const navigation=window.navigation;
   if(navigation?.currentEntry)navigation.updateCurrentEntry({
    state:{...navigation.currentEntry.getState(),studyDeparture:link.hash}
   });
   toolsPanel.hidePopover();
  }
 });
}
listen($('map-panel'),'toggle',()=>{if(coreReady)updateMap();invalidate();});
listen(toolsPanel,'toggle',event=>{
 if(event.newState==='open')updateStudyLinks();
 if(event.newState==='closed'){
  $('map-panel').open=false;
  $('settings').open=false;
  if(walker?.active&&document.activeElement===$('tools-toggle'))renderer.domElement.focus({preventScroll:true});
 }
});
listen(window,'keydown',event=>{
 if(event.key==='Escape'&&toolsPanel.matches(':popover-open')){
  event.preventDefault();event.stopImmediatePropagation();toolsPanel.hidePopover();
  (walker?.active?renderer.domElement:$('tools-toggle')).focus();
 }
},{capture:true});
function updateWalkHelp(active){
 $('walk-help').textContent=active?(coarse.matches||small.matches?'Drag the scene to look':'WASD: move · Q/E: turn · R/F: look · N: notes · Enter: interact · Esc: exit'):(coarse.matches?'Drag to orbit · Pinch to zoom':'WASD to walk · Drag to orbit · Scroll to zoom');
}
updateWalkHelp(false);
function walkState(active){if(active)land();updateProjection(active);document.body.classList.toggle('walking',active);walkButton.textContent=active?'Exit walk':'Walk around';walkButton.setAttribute('aria-pressed',String(active));updateWalkHelp(active);
 if(active)endTour();
 else if(document.activeElement===renderer.domElement)walkButton.focus({preventScroll:true});
 invalidate();}
/** Draw one still of the current view. `part` is the share of the view height inside the photo frame. */
function captureView(width,height,part=1){
 const {fov,aspect}=camera,still=document.createElement('canvas'),ratio=renderer.getPixelRatio();
 still.width=width;still.height=height;
 try{
  camera.aspect=width/height;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov/2))*part));camera.updateProjectionMatrix();
  renderer.setDrawingBufferSize(width,height,1);renderer.render(scene,camera);
  still.getContext('2d').drawImage(renderer.domElement,0,0,width,height);
 }finally{
  camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();
  renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);renderer.render(scene,camera);invalidate();
 }
 return still;
}
/** Where the visitor is now, for links and captions. */
function currentSpot(){
 const walking=Boolean(walker?.active),eye=camera.position.toArray();
 const target=walking?camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10).add(camera.position).toArray():controls.target.toArray();
 const place=walking?nearestDestination(eye[0],eye[2],walkingPlaces(walker.upstairs)):destinations.find(d=>d.id===select.value)??destinations[0];
 return {place:place.id,name:place.name.replace(/ · (.* )?study$/,'').replace(' · ',', '),walking,eye,target};
}
function updateMap(){
 if(!walker?.active&&!$('map-panel').open)return;
 const point=walker?.active?camera.position:controls.target;camera.getWorldDirection(direction);
 if($('map-panel').open)$('map-heading').setAttribute('transform',`translate(${point.x} ${point.z}) rotate(${Math.atan2(direction.x,-direction.z)*180/Math.PI})`);
 const place=walker?.active?nearestDestination(point.x,point.z,walkingPlaces(walker.upstairs)):destinations.find(d=>d.id===select.value);
 const name=walker?.active?`Near ${place.name}`:place?.name??'Campus';
 if($('map-panel').open&&$('map-location').dataset.place!==place?.id){
  $('map-location').dataset.place=place?.id??'';
  const photo=referencePhotos.find(ref=>ref.places.includes(place?.id)),link=$('place-photo');
  link.hidden=!photo;
  if(photo){link.href=photo.url;link.textContent=photo.label;}
  else{link.removeAttribute('href');link.textContent='';}
 }
 if($('map-panel').open&&$('map-location').textContent!==name)$('map-location').textContent=name;
 if(walker?.active){
  const label=$('location');
  if(label.textContent!==name)label.textContent=name;
  label.toggleAttribute('data-at-destination',place.id===select.value);
 }

}
function drawMap(data){
 const x=data.boundary.map(point=>point[0]),z=data.boundary.map(point=>point[1]);
 const left=Math.min(...x)-12,top=Math.min(...z)-12;
 $('campus-map').setAttribute('viewBox',[left,top,Math.max(...x)+12-left,Math.max(...z)+12-top].join(' '));
 for(const [i,points] of [data.boundary,...data.solids].entries()){
  const shape=document.createElementNS('http://www.w3.org/2000/svg','polygon');
  shape.setAttribute('points',points.map(point=>point.join(',')).join(' '));
  if(i===0)shape.classList.add('boundary');
  $('map-shapes').append(shape);
 }
}
const viewportSize=new THREE.Vector2();
function selectedQuality(){
 const choice=$('quality').value;
 return choice==='auto'?(coarse.matches||innerWidth<700||autoLow?'low':'high'):choice;
}
const pixelRatio=tier=>Math.min(devicePixelRatio,tier==='low'?1:1.5);
function applyQuality(){
 quality=selectedQuality();
 if(!renderer)return;
 const ratio=pixelRatio(quality);
 renderer.getSize(viewportSize);
 if(viewportSize.x!==innerWidth||viewportSize.y!==innerHeight||renderer.getPixelRatio()!==ratio){
  // Update physical size and density together to avoid reallocating the old phone viewport.
  renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
  renderer.domElement.style.width=innerWidth+'px';renderer.domElement.style.height=innerHeight+'px';
 }
 lighting?.setQuality(quality);interactions?.setQuality(quality);lastVegetationPosition.setScalar(Infinity);invalidate();
}
$('quality').onchange=()=>{autoLow=false;slowFrames=0;applyQuality();};
function setDaylight(golden){lighting?.setGoldenHour(golden);atmosphere?.setGoldenHour(golden);if(atmosphere)scene.environment=atmosphere.environment(renderer);invalidate();}
$('light-mode').onchange=()=>{if(scene)setDaylight($('light-mode').value==='golden');};
function frame(time){
 raf=0;if(disposed||graphicsLost||document.hidden||!coreReady)return;const dt=lastFrame?Math.min(.05,(time-lastFrame)/1000):0;lastFrame=time;
 // OrbitControls emits change for every damping step that moves the camera.
 if(arrival&&flightReady){dirty=true;if(!arrival.step(dt))land();}
 const orbitMoving=!arrival&&!walker?.active&&controls.enabled&&controls.update();
 if(walker?.active)walker.update(dt);
 if(outbreak?.active)outbreak.update(dt);
 else {penalty?.update(dt);basketball?.update(dt);}
 if(!outbreak?.active&&interactions?.update(dt,time)){lighting?.invalidate();dirty=true;}
 const active=outbreak?.active?outbreak.running:walker?.moving||interactions?.animating||penalty?.active||basketball?.active;
 const flying=Boolean(arrival&&flightReady);
 if(active&&!flying&&$('quality').value==='auto'&&quality==='high'){slowFrames=dt>.028?slowFrames+1:Math.max(0,slowFrames-1);if(slowFrames>90){autoLow=true;applyQuality();}}
 if(time-lastSample>180||!active&&!flying){
  if(camera.position.distanceToSquared(lastVegetationPosition)>.04){
   const campusTreesChanged=vegetation?.update(camera,quality);
   const streetsChanged=neighbourhood?.update(camera,quality);
   const frontageTreesChanged=photoTrees?.update(camera,quality);
   if(campusTreesChanged||frontageTreesChanged||streetsChanged)vegetationShadowsPending=true;
   lastVegetationPosition.copy(camera.position);
  }
  updateMap();maybeLoadNearby();lastSample=time;
 }
 // Camera-driven leaf detail can reuse the walking shadow until the sun's
 // focus moves. Refresh once at rest so the parked view uses the final trees.
 if(!active&&vegetationShadowsPending){
  vegetationShadowsPending=false;lighting?.invalidate();dirty=true;
 }
 const exploring=Boolean(walker?.active&&!outbreak?.active&&!penalty?.active&&!basketball?.active);
 const onGround=exploring&&!walker.upstairs;
 guestNotes?.update(onGround);
 schoolMemories?.update(onGround);
 walkDetail?.updateRoomLight(camera);
 if(updateAcademicRoofDetail(academicRoofs,camera,renderer.domElement.height))lighting?.invalidate();
 // Shadows drawn from inside the hall lack the trees outside, so walking out redraws them.
 hallSight??=createHallSight(scene,hiddenFromHall);if(hallSight.leaving(camera))lighting?.invalidate();
 lighting?.update();
 grass?.update(camera,quality,time);
 if(dirty||active||flying||orbitMoving){
  renderer.info.reset();
  try{
   hallSight.draw(camera,()=>renderer.render(scene,camera));
  }
  catch(error){
   console.error(error);
   graphicsLost=true;openingFailed('The browser could not render the 3D view.');
   return;
  }
  drawCount++;dirty=false;
  if(drawCount===1&&!graphicsLost){
   // The opening flight waits briefly for the town below it. A slow connection starts without it.
   const waiting=arrival;if(!waiting)loading.hidden=true;
   // Give the browser one visible campus frame before starting background detail.
   detailsFrame=requestAnimationFrame(()=>{
    detailsFrame=0;
    if(disposed||graphicsLost)return;
    maybeLoadNearby();
    const details=overviewTasks.map(detail=>detail.load());
    if(waiting){
     const depart=()=>{if(disposed||graphicsLost||loading.hidden)return;loading.hidden=true;flightReady=true;invalidate();};
     void Promise.allSettled(details).then(()=>requestAnimationFrame(depart));setTimeout(depart,2500);
    }
   });
  }
 }
 frameCount++;
 const continuing=active||flying||dirty||orbitMoving;
 if(statsSampler.due(time,continuing)){
 stats.textContent=`${quality} detail · ${renderer.info.render.calls} draw calls · ${renderer.info.render.triangles.toLocaleString()} triangles · ${renderer.info.memory.geometries} geometries · ${drawCount} frames drawn · ${vegetation?.uploads??0} tree buffer uploads · ${interactions?.reflectionRenders??0} mirror passes`;
 // Read-only counters for repeatable local QA, kept on the visible diagnostic output.
 stats.dataset.mirrorPasses=String(interactions?.reflectionRenders??0);stats.dataset.frames=String(drawCount);stats.dataset.ticks=String(frameCount);stats.dataset.camera=[camera.position.x,camera.position.y,camera.position.z,camera.rotation.y].map(n=>n.toFixed(3)).join(',');
 }
 if(continuing)invalidate();
}
let hallSight,grass,studentTask,basketballTask,outbreak,walkDetail,guestNotes,schoolMemories;
const closeDetails=[];
function loadOnApproach(resource,inView){
 closeDetails.push({resource,inView});
}
function maybeLoadNearby(){
 if(!navReady||!drawCount)return;
 for(const {resource,inView} of closeDetails){
  if(!resource.attempted&&inView(camera.position))void resource.load();
 }
 if(studentTask&&!studentTask.attempted&&camera.position.distanceTo(mirrorLocation)<22)void studentTask?.load();if(basketballTask&&!basketballTask.attempted&&camera.position.distanceTo(courtLocation)<35)void basketballTask?.load();}
function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);cancelAnimationFrame(detailsFrame);for(const f of cleanup)f();outbreak?.dispose();basketball?.dispose();penalty?.dispose();interactions?.dispose();walker?.dispose();lighting?.dispose();const releasedTextures=new Set();vegetation?.dispose(releasedTextures);controls?.dispose();controls?.stopListenToKeyEvents();if(scene)disposeObject(scene,releasedTextures);atmosphere?.dispose();draco?.dispose();renderer?.dispose();renderer?.forceContextLoss();}
listen(window,'pagehide',event=>{if(!event.persisted)dispose();else{cancelAnimationFrame(raf);raf=0;}});
listen(window,'pageshow',()=>{raf=0;lastFrame=0;invalidate();});
listen(document,'visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;lastFrame=0;}else invalidate();});
listen(window,'focus',invalidate);
try{
 scene=new THREE.Scene();scene.background=new THREE.Color('#ded8c5');camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,15000);
 renderer=new THREE.WebGLRenderer({antialias:true});
 // Asking the driver for shader error reports stalls the page, so only local copies do.
 renderer.debug.checkShaderErrors=/^(localhost|127\.|\[::1\])/.test(location.hostname);
 renderer.info.autoReset=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;document.body.append(renderer.domElement);applyQuality();
 renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Interactive campus overview. Drag to orbit or use arrow keys to pan.');renderer.domElement.setAttribute('aria-describedby','full-help');
 listen(renderer.domElement,'webglcontextlost',event=>{
  event.preventDefault();graphicsLost=true;
  cancelAnimationFrame(raf);raf=0;cancelAnimationFrame(detailsFrame);detailsFrame=0;
  openingFailed('The graphics connection was interrupted.');
 });
 const fill=new THREE.HemisphereLight();fill.name='Campus / sky and ground bounce';scene.add(fill);const sun=new THREE.DirectionalLight(0xffebc5,2);sun.position.set(-100,160,-90);scene.add(sun);atmosphere=addCampusAtmosphere(scene);atmosphere.setGoldenHour($('light-mode').value==='golden');scene.environment=atmosphere.environment(renderer);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=!reducedMotion.matches;controls.maxDistance=750;controls.minDistance=1;controls.listenToKeyEvents(renderer.domElement);listen(controls,'change',invalidate);
 listen(reducedMotion,'change',()=>{controls.enableDamping=!reducedMotion.matches;invalidate();});
 draco=new DRACOLoader();draco.setDecoderPath(new URL('../libs/draco/gltf/',import.meta.resolve('three/addons/loaders/DRACOLoader.js')).href);
 const loader=new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
 const load=async(path,progress)=>{const asset=await loader.loadAsync(path,progress);if(disposed){disposeObject(asset.scene);throw new Error('Viewer disposed');}return asset;};
 async function loadActivity(module,modelPath){
  const asset=load(modelPath);
  try{return await Promise.all([module,asset]);}
  catch(error){void asset.then(model=>disposeObject(model.scene),()=>{});throw error;}
 }
 // Collision metadata starts alongside the only required visual asset.
 const navigationPromise=Promise.all([json('./campus/navigation.json'),json('./dewan-collision.json'),json('./kancil/placement.json'),json('./campus/interactions.json')]);
 void navigationPromise.catch(()=>{});
 const preload=document.querySelector('link[data-campus-architecture]'),coreUrl=preload.href;
 const progress=$('load-progress'),amount=$('load-amount');
 function preparing(){
  if(loading.dataset.phase!=='download')return;
  loading.dataset.phase='prepare';status.textContent='Preparing the 3D view…';
  progress.removeAttribute('value');amount.textContent='';
 }
 // Requested with the architecture so the opening view already has the photo façade.
 const centreBlock=load('./frontage/centre-block.glb');centreBlock.catch(()=>{});
 const campus=await load(coreUrl,event=>{
  if(loading.dataset.phase!=='download')return;
  const total=Number(preload.dataset.bytes)||event.total;
  if(total){
   const percent=Math.min(100,Math.floor(event.loaded/total*100));
   if(percent===100)preparing();
   else if(amount.textContent!==percent+'%'){progress.value=percent/100;amount.textContent=percent+'%';}
  }else amount.textContent=(event.loaded/1e6).toFixed(1)+' MB';
 });
 preparing();
 const detail=campus.parser.json.asset.extras;
 if(detail?.campusReliefPack){
  const relief=task('Campus surface detail',async()=>{
   await loadCampusRelief(scene,new URL(detail.campusReliefPack,coreUrl),detail.campusReliefBytes,()=>disposed);
   if(!disposed)invalidate();
  });
  loadOnApproach(relief,p=>p.y<90);
 }
 openBellPassage(campus.scene);removeOldComprehensiveCluster(campus.scene);const comprehensive=addComprehensiveBuilding(campus.scene);addHeritageWalkway(campus.scene);scene.add(campus.scene);refineClockCrown(campus.scene);refineTowerBells(campus.scene);refineTowerWindows(campus.scene);refinePhotoClock(campus.scene);addPhotoClockDial(campus.scene);addPhotoWindowDivisions(campus.scene);addPhotoFlagpoles(campus.scene);hideSolidGateLeaves(campus.scene);addGateDetails(campus.scene);addFrontStreet(campus.scene);photoTrees=addEntranceTrees(campus.scene);addFrontageCanopyDetails(campus.scene);
 const fallbackLetters=refineEntranceLettering(campus.scene);
 refineForm6Walkway(campus.scene);refineHallRoof(campus.scene);academicRoofs=addAcademicWingRoofs(campus.scene);refineForm6Roof(campus.scene);addForm6WindowDivisions(campus.scene);const fallbackRails=addAcademicGalleryRails(campus.scene),academicDivisions=addAcademicWindowDivisions(campus.scene);exposeHallExterior(campus.scene);addHallExterior(campus.scene);openDisciplineConnections(campus.scene);const courtyard=addCourtyardStudies(campus.scene);let photoFrontage=false;
 const fitCentreBlock=async asset=>{installCentreBlock(campus.scene,(await asset).scene);photoFrontage=true;};
 const centreTask=task('Central frontage',()=>fitCentreBlock(load('./frontage/centre-block.glb')));
 await fitCentreBlock(centreBlock).catch(()=>{if(!disposed)overviewTasks.push(centreTask);});
 if(disposed)throw new Error('Viewer disposed');
 const hallFloor=refineCampusMaterials(campus.scene);repaintSchool(campus.scene);campus.scene.updateMatrixWorld(true);
 // The hall photo shows an even wash from the two long side galleries.
 for(const z of [-87,-61])for(const x of [1,13]){const light=new THREE.PointLight(0xfff3df,42,24,2);light.position.set(x,7,z);scene.add(light);}
 const lightClassroom=installClassroomLights(campus.scene);
 const walkerProxy={get active(){return walker?.active??false;}};
 lighting=installCampusLighting({scene,camera,renderer,sun,fill,controls,walker:walkerProxy,canopyBatches:[]});lighting.setGoldenHour($('light-mode').value==='golden');applyQuality();
 restoreGlazing.push(useTintedGlazing(campus.scene));
 const shared=sharedLink();
 const returning=new URLSearchParams(location.search).get('view');
 const fromHistory=performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&history.state?.studyDeparture;
 const pose=readStudyPose(location.hash||fromHistory||'')??(shared?.kind!=='beat'?shared:null);
 const restoredPlace=destinations.find(d=>d.id===pose?.place);
 const initialDestination=restoredPlace??destinations.find(d=>d.id===returning)??destinations[0];
 setDestination(initialDestination.id);view(initialDestination);$('location').textContent=initialDestination.name;
 if(restoredPlace){
  camera.position.fromArray(pose.eye);controls.target.fromArray(pose.target);controls.update();
  const {studyDeparture,...rest}=history.state??{};
  history.replaceState(rest,'',location.pathname+location.search);
 }
 // A plain visit glides in from over the town. Links and chosen places open directly.
 if(!restoredPlace&&!destinations.some(d=>d.id===returning)&&shared?.kind!=='beat'){
  if(reducedMotion.matches)openingFrame();
  else{
   arrival=createArrival({camera,controls,aspect:innerWidth/innerHeight});controls.enabled=false;
   for(const type of ['pointerdown','wheel'])listen(renderer.domElement,type,land,{capture:true,passive:true});
   listen(window,'keydown',land,{capture:true});
  }
 }
 grass=createFieldGrass(campus.scene);if(grass){scene.add(grass.mesh);cleanup.push(grass.dispose);}
 coreReady=true;select.disabled=false;$('reset').disabled=false;$('tour-start').disabled=false;invalidate();
 // Enrich the already usable overview. Failures never tear down core architecture.
 const treesTask=task('Trees',async()=>{const results=await Promise.allSettled([json('./vegetation/placements.json'),load('./vegetation/canopy-far.glb')]);const failure=results.find(r=>r.status==='rejected');if(failure){for(const r of results.slice(1))if(r.status==='fulfilled')disposeObject(r.value.scene);throw failure.reason;}const [data,farAsset]=results.map(r=>r.value);if(disposed){disposeObject(farAsset.scene);return;}vegetation=createVegetation({scene,data,farAsset,entranceTrees:photoTrees,exclude:inReplacementArea});lastVegetationPosition.setScalar(Infinity);vegetation.update(camera,quality);lighting.invalidate();});
 overviewTasks.push(treesTask);
 const shelterSurfaces=schoolShelterSurfaces(campus.scene);
 let applyShelter;
 function includeShelterMaterials(asset){
  for(const material of schoolShelterSurfaces(asset)){
   shelterSurfaces.add(material);applyShelter?.(material);
  }
 }
 // Downloads finish in any order, so whatever each one adds gets the school's skylight shading.
 shadeArrivals=()=>includeShelterMaterials(campus.scene);
 const sportFinish=task('Covered court finishes',async()=>{
  const asset=await load('./school/sports-court.glb');
  if(disposed){disposeObject(asset.scene);return;}
  fitSportsCourt(campus.scene,asset.scene);
  includeShelterMaterials(asset.scene);
  lighting.invalidate();
 });overviewTasks.push(sportFinish);
 let applyScans;
 const scanTask=task('Scanned wall and paving finishes',async()=>{
  const asset=await load('./school/surface-scans.glb');
  if(disposed){disposeObject(asset.scene);return;}
  applyScans=createScanApplicator(asset.scene,scene);
  applyScans(campus.scene);invalidate();
 });loadOnApproach(scanTask,p=>p.y<80);
 const secondaryFacades=task('School window and roofline details',async()=>{
  const asset=await load('./school/secondary-facades.glb');
  if(disposed){disposeObject(asset.scene);return;}
  asset.scene.name='Secondary school elevations';repaintSchool(asset.scene);
  asset.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  campus.scene.add(asset.scene);
  includeShelterMaterials(asset.scene);
  applyScans?.(asset.scene);
  lighting.invalidate();
 });overviewTasks.push(secondaryFacades);
 const siteTrees=task('Campus planting detail',async()=>{
  const asset=await load('./school/planting.glb');
  if(disposed){disposeObject(asset.scene);return;}
  fitSiteTrees(campus.scene,asset.scene);lighting.invalidate();
 });overviewTasks.push(siteTrees);
 const settingTask=task('Air Itam surroundings',async()=>{
  const asset=await load('./school/air-itam-setting.glb');
  if(disposed){disposeObject(asset.scene);return;}
  asset.scene.name='Air Itam surroundings';toneSurroundings(asset.scene);
  asset.scene.userData.externalSetting=true;
  asset.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!/lane|asphalt|pavement|land cover/i.test(o.material.name);}});
  scene.add(asset.scene);lighting.invalidate();
 });overviewTasks.push(settingTask);
 const neighbourhoodTask=task('Neighbouring homes and trees',async()=>{
  const asset=await load('./school/neighbourhood.glb');
  // Its nearer trees borrow the school's leafy crown, so they wait for that attempt.
  await treesTask.load();
  if(disposed){disposeObject(asset.scene);return;}
  neighbourhood=installNeighbourhood(asset.scene,vegetation?.batches[2][0]);neighbourhood.update(camera,quality);
  scene.add(neighbourhood.group);lighting.invalidate();
 });overviewTasks.push(neighbourhoodTask);
 const shelterTask=task('School skylight',async()=>{
  const asset=await load('./school/shelter.glb');
  if(disposed){disposeObject(asset.scene);return;}
  applyShelter=installSchoolShelter(shelterSurfaces,asset.scene);
 });overviewTasks.push(shelterTask);
 const galleryTask=task('Gallery lighting',async()=>{
  const response=await fetch('./frontage/gallery-skylight.bin');
  if(!response.ok)throw new Error('Could not load the gallery lighting');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(!disposed)installGalleryLight(campus.scene,bytes);
 });overviewTasks.push(galleryTask);
 if(hallFloor){
  const hallReflection=task('Hall floor reflection',async()=>{
   const texture=await new THREE.TextureLoader().loadAsync('./school/hall-reflection.jpg');
   if(disposed){texture.dispose();return;}
   // Reflect the indoor window bays from a baked room probe as the visitor
   // moves. The floor retains the original base colour and varnish wear map.
   texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
   hallFloor.envMap=texture;hallFloor.envMapIntensity=1.5;hallFloor.roughness=.84;
   hallFloor.needsUpdate=true;invalidate();
  });loadOnApproach(hallReflection,p=>p.y<18&&Math.abs(p.x-7)<29&&Math.abs(p.z+74)<33);
 }
 const nearCourtyards=p=>Math.hypot(p.x,p.y,p.z+62)<165;
 const branchesTask=task('Courtyard trees',async()=>{
  const asset=await load('./academic/courtyard-branches.glb');
  if(disposed){disposeObject(asset.scene);return;}
  installCourtyardBranches(campus.scene,asset.scene);lighting.invalidate();
 });loadOnApproach(branchesTask,nearCourtyards);
 const reflectionTask=task('Covered court glazing',async()=>{
  const texture=await new THREE.TextureLoader().loadAsync('./academic/court-reflection.jpg');
  if(disposed){texture.dispose();return;}
  installCourtReflection(comprehensive,texture);
 });overviewTasks.push(reflectionTask);
 const courtTask=task('Courtyard finishes',async()=>{
  const asset=await load('./academic/courtyard-finishes.glb');
  if(disposed){disposeObject(asset.scene);return;}
  installCourtFinishes(courtyard,asset.scene);
 });loadOnApproach(courtTask,nearCourtyards);
 const academicTask=task('Academic galleries',async()=>{
  const asset=await load('./academic/gallery-details.glb');
  if(disposed){disposeObject(asset.scene);return;}
  repaintSchool(asset.scene);installAcademicGalleries(campus.scene,asset.scene,fallbackRails,academicDivisions);applyScans?.(asset.scene);lighting.invalidate();
 });overviewTasks.push(academicTask);
 const signTask=task('Entrance joinery',async()=>{
  const asset=await load('./frontage/entrance-joinery.glb');
  if(disposed){disposeObject(asset.scene);return;}
  asset.scene.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.receiveShadow=true;});
  for(const panel of fallbackLetters)panel.visible=false;
  if(photoFrontage)fitEntranceSign(asset.scene);
  campus.scene.add(asset.scene);lighting.invalidate();
 });overviewTasks.push(signTask);
 const terrainTask=task('Penang hills',async()=>{
  const terrain=await load('./landscape/penang-hills.glb');
  if(disposed){disposeObject(terrain.scene);return;}
  finishPenangTerrain(terrain.scene,atmosphere.sky);scene.add(terrain.scene);
 });overviewTasks.push(terrainTask);
 const memorialTask=task('Memorial detail',async()=>{const texture=await new THREE.TextureLoader().loadAsync('./references/memorial-2025-cc0.jpg');if(disposed){texture.dispose();return;}addMemorialStudy(campus.scene,texture);lighting.invalidate();});loadOnApproach(memorialTask,p=>p.distanceTo(mirrorLocation)<35);
 const navigationTask=task('Walking controls',async()=>{
  const [data,hall,placement,manifest]=await navigationPromise.catch(()=>Promise.all([json('./campus/navigation.json'),json('./dewan-collision.json'),json('./kancil/placement.json'),json('./campus/interactions.json')]));if(disposed)return;
  data.obstacles.push(placement.collision);const navigation=createCampusNavigation(data,hall);drawMap(data);
  const furnishingTask=task('Paving and classroom furnishings',async()=>{
   const asset=await load('./school/walk-detail.glb');
   if(disposed)return;
   walkDetail=installWalkDetail(campus.scene,asset.scene,data.obstacles,lightClassroom);
   includeShelterMaterials(campus.scene);lighting.invalidate();
  });loadOnApproach(furnishingTask,p=>p.y<45);
  walker=installCampusWalk({camera,canvas:renderer.domElement,orbit:controls,navigation,onState:walkState,invalidate,
   requestWalk(){
    if(!document.body.matches('.playing,.outbreak')&&!toolsPanel.matches(':popover-open')&&!$('notes-dialog').open)walkButton.click();
   }});
  if(restoredPlace&&pose.walking&&select.value===pose.place&&camera.position.distanceToSquared(new THREE.Vector3(...pose.eye))<.001){
   const [x,y,z]=pose.eye,[tx,ty,tz]=pose.target;
   if(!walker.start(x,z,tx,tz,ty,y-1.68))view(restoredPlace);
  }
  walkButton.disabled=false;walkButton.onclick=()=>{
   if(walker.active){walker.stop();return;}
   const d=destinations.find(d=>d.id===select.value)??destinations[0];
   const framedLandmark=d.walkLookHeight!==undefined&&camera.position.distanceToSquared(new THREE.Vector3(...d.position))<.01;
   if(!framedLandmark&&camera.position.y<12&&navigation.standAt(camera.position.x,camera.position.z,camera.position.y-1.68)!==null){
    walker.start(camera.position.x,camera.position.z,controls.target.x,controls.target.z,undefined,camera.position.y-1.68);
   }else startDestinationWalk(d);
  };
  guestNotes=installCampusNotes({scene,camera,walker,valid:navigation.valid,floorAt:navigation.floorAt,loadModel:load,canvas:renderer.domElement,startWalk:()=>walkButton.click(),notice:passingNotice,invalidate});
  schoolMemories=installSchoolMemories({canvas:renderer.domElement,camera,destinations,valid:navigation.valid});
  cleanup.push(guestNotes.dispose,schoolMemories.dispose);
  interactions=installCampusInteractions({renderer,audio,scene,campus:campus.scene,camera,walker,manifest,invalidate});interactions.setQuality(quality);
  studentTask=task('Mirror character',async()=>{const asset=await load('./student/student-game.glb').catch(error=>{interactions.setStudent({scene:new THREE.Group(),animations:[]});throw error;});if(disposed)return;interactions.setStudent(asset);});
  basketballTask=task('Basketball',async()=>{const [module,ballAsset]=await loadActivity(import('./campus-basketball.mjs'),'./basketball/basketball-game.glb');if(disposed){disposeObject(ballAsset.scene);return;}basketball=module.installCampusBasketball({audio,ballAsset,scene,campus:campus.scene,camera,controls,walker,manifest,invalidateShadow:()=>{lighting.invalidate();invalidate();}});});
  const penaltyTask=task('Penalty kicks',async()=>{const module=await import('./campus-penalty.mjs');if(disposed)return;penalty=module.installCampusPenalty({audio,scene,campus:campus.scene,camera,controls,walker,manifest,invalidateShadow:()=>{lighting.invalidate();invalidate();}});});
  const pitchTask=task('Football field detail',async()=>{
   await penaltyTask.load();
   if(!penalty)throw new Error('Football controls unavailable');
   const asset=await load('./school/football.glb');
   if(disposed){disposeObject(asset.scene);return;}
   penalty.installFinish(asset.scene);grass?.mark(asset.scene);
  });loadOnApproach(pitchTask,p=>p.y<80&&Math.abs(p.x)<130&&Math.abs(p.z+156)<105);
  const carTask=task('Car detail',async()=>{
   const asset=await load('./kancil/blue-kancil.glb');
   if(disposed)return;
   const car=asset.scene;car.position.fromArray(placement.position);car.rotation.y=placement.rotation_y;
   car.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=!mesh.material.transmission;mesh.receiveShadow=true;}});
   restoreGlazing.push(useTintedGlazing(car,{seeThrough:true}));
   campus.scene.add(car);lighting.invalidate();
  });
  const carLocation=new THREE.Vector3(...placement.position);
  loadOnApproach(carTask,p=>p.distanceTo(carLocation)<90);
  const outbreakButton=$('outbreak-start');
  const startOutbreak=async(event)=>{
   if(outbreakButton.disabled||penalty?.active||basketball?.active)return;
   outbreakButton.disabled=true;outbreakButton.textContent='Opening outbreak…';endTour();
   if(arrival){land();openingFrame();}
   try{
    audio.beginOutbreak(event?.isTrusted===true);
    if(!outbreak){
     const {createOutbreak}=await import('./campus-outbreak.mjs');
     if(disposed)return;
     outbreak=createOutbreak({audio,scene,campus:campus.scene,camera,walker,controls,navigation,layout:data,invalidate,
      warm:root=>warmSurfaces({renderer,scene,camera,root,stopped:()=>disposed||graphicsLost}).catch(()=>{}),loadStudent:()=>load('./student/student-game.glb'),loadUndead:()=>load('./zombie/zombie-parts.glb'),loadWeapons:()=>load('./weapons/weapons.glb'),furnish:()=>furnishingTask.load(),invalidateShadow:()=>lighting.invalidate(),dusk:on=>{setDaylight(on?'dusk':$('light-mode').value==='golden');interactions?.setDusty(on);}});
    }
    if(!disposed)outbreak.start(destinations.find(d=>d.id===select.value),shared?.kind==='beat'?shared:null);
   }catch(error){if(!disposed){if(!outbreak?.active)audio.game(null);console.warn('Campus outbreak unavailable',error);notice('Could not open the outbreak. Select Zombie escape to retry.');}}
   finally{outbreakButton.disabled=false;outbreakButton.textContent='Zombie escape';}
  };
  share=installCampusShare({canvas:renderer.domElement,capture:captureView,spot:currentSpot,light:$('light-mode'),notice:passingNotice,round:()=>outbreak?.round,
   setZoom(zoom){photoZoom=zoom;updateProjection();invalidate();}});
  cleanup.push(share.dispose);share.enable();
  navReady=true;maybeLoadNearby();outbreakButton.disabled=false;outbreakButton.onclick=startOutbreak;
  if(shared?.kind==='beat'||new URLSearchParams(location.search).get('mode')==='outbreak')void startOutbreak();
 });void navigationTask.load();
 listen(window,'resize',()=>{
  renderer.getSize(viewportSize);
  if(viewportSize.x===innerWidth&&viewportSize.y===innerHeight&&quality===selectedQuality()&&renderer.getPixelRatio()===pixelRatio(quality))return;
  camera.aspect=innerWidth/innerHeight;updateProjection();applyQuality();updateWalkHelp(Boolean(walker?.active));
 });
}catch(error){if(!disposed&&!graphicsLost){console.error(error);openingFailed('The 3D campus could not open.');}}

// The offline authoring tool opens a dedicated viewer and snapshots its assembled
// scene. Ordinary visitors never load the GLB exporter or trigger this work.
export async function getSchoolExportScene(){
 if(!navReady)throw new Error('Campus navigation is still loading');
 await Promise.all([...overviewTasks,...closeDetails.map(({resource})=>resource)].map(resource=>resource.load()));
 await Promise.all(tasks.filter(t=>t.attempted).map(t=>t.load()));
 if(basketballTask)await basketballTask.load();
 if(failed.size)throw new Error('Missing school assets: '+[...failed.keys()].join(', '));
 for(const restore of restoreGlazing)restore();
 updateAcademicRoofDetail(academicRoofs,null);
 walkDetail?.showForExport();
 grass?.mesh.removeFromParent();
 return scene;
}
