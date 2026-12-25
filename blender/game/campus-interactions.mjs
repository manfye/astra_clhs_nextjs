import * as THREE from 'three';
import {createReflectionBudget} from './reflection-budget.mjs';
import {disposeObject} from './campus-resources.mjs';
import {drawFirst,warmSurfaces} from './campus-warm.mjs';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {bellInteraction} from './campus/bell-interaction.mjs';
import {nearBell} from './campus/bell-proximity.mjs';
import {MirrorDwell} from './campus/mirror-dwell.mjs';

export function installCampusInteractions({renderer,audio,scene,campus,camera,walker,manifest,holdMirror=()=>false,studentAsset={scene:new THREE.Group(),animations:[]},invalidate=()=>{}}){
 const groups=manifest.groups,meshes=new Map();
 campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)meshes.set(o.userData.source_object,o);});
 function members(label){return groups[label].objects.map(name=>{const mesh=meshes.get(name);if(!mesh)throw new Error(`Missing interactive mesh: ${name}`);return mesh;});}
 function regroup(label){const group=new THREE.Group();group.position.fromArray(groups[label].position);scene.add(group);group.updateMatrixWorld(true);for(const mesh of members(label))group.attach(mesh);return group;}
 const bellPivot=regroup('Bell swing pivot');bellPivot.name='Bell swing pivot';
 const originalStudent=regroup('Student in white uniform and green shorts');originalStudent.visible=false;
 const student=new THREE.Group();student.add(studentAsset.scene);scene.add(student);
 let mixer=new THREE.AnimationMixer(studentAsset.scene);for(const clip of studentAsset.animations)mixer.clipAction(clip).play();
 student.traverse(o=>o.layers.set(1));student.visible=false;
 const staticMirror=members('Dewan foyer mirror');
 const mirror=new Reflector(new THREE.PlaneGeometry(4.2,2.65),{textureWidth:512,textureHeight:512,color:0xe2e5e1,clipBias:.003});
 mirror.position.fromArray(groups['Dewan foyer mirror'].position);mirror.rotation.y=Math.PI;mirror.camera.layers.enable(1);mirror.visible=false;scene.add(mirror);
 /**
  * The reflection needs its own version of every visible material. Preparing them all in the
  * first mirrored frame froze the page, so they are compiled a few at a time on the way there.
  */
 let mirrorReady=!renderer,preparing=false,stale=false,hasStudent=false,liveRange=12,closed=false;
 const drawn=new Set();
 async function prepareMirror(){
  if(!renderer||!hasStudent||holdMirror())return;
  if(preparing){stale=true;return;}
  // Details loaded later change some surfaces. Hold the reflection until they are ready too.
  preparing=true;if(!mirrorActive)mirrorReady=false;
  const stopped=()=>closed,shared={renderer,scene,camera,stopped};
  try{
   await warmSurfaces({...shared,root:mirror});
   await warmSurfaces({...shared,root:student,target:mirror.getRenderTarget()});
   for(const texture of new Set(studentTextures()))renderer.initTexture(texture);
   await warmSurfaces({...shared,target:mirror.getRenderTarget(),layers:mirror.camera.layers});
   if(!mirrorActive)await drawFirst({...shared,target:mirror.getRenderTarget(),layers:mirror.camera.layers,also:[student],done:drawn});
  }catch(error){console.warn('Mirror preparation skipped',error);}
  finally{preparing=false;if(!closed){if(stale){stale=false;void prepareMirror();}else{mirrorReady=true;if(camera.position.distanceTo(mirror.position)<liveRange)invalidate();}}}
 }
 function studentTextures(){
  const list=[];student.traverse(o=>{for(const m of o.material?[o.material].flat():[])for(const v of Object.values(m))if(v?.isTexture&&v.image)list.push(v);});return list;
 }
 const reflectionBudget=createReflectionBudget();let reflectionRenders=0;const reflect=mirror.onBeforeRender;
 mirror.onBeforeRender=function(renderer,scene,camera){if(reflectionBudget.shouldRender(performance.now(),camera.matrixWorld.elements)){reflect.call(this,renderer,scene,camera);reflectionRenders++;}};
 const button=document.createElement('button');button.className='campus-interact';button.hidden=true;
 button.setAttribute('aria-keyshortcuts','Enter');
 const action=document.createElement('span'),keyHint=document.createElement('kbd');
 action.textContent='Ring bell';keyHint.textContent='Enter';keyHint.setAttribute('aria-hidden','true');
 button.append(action,keyHint);document.body.append(button);
 const caption=document.createElement('p');caption.className='mirror-memory';caption.setAttribute('aria-live','polite');caption.hidden=true;
 let delay=0;for(const char of '当年的你，现在还好吗？'){const span=document.createElement('span');span.textContent=char;span.style.transitionDelay=`${delay}ms`;caption.append(span);delay+=char==='，'?480:190;}document.body.append(caption);
 const bell=bellInteraction(bellPivot,message=>{action.textContent=message||'Ring bell';keyHint.hidden=Boolean(message);},audio?()=>audio.cue('bell'):undefined);
 const dwell=new MirrorDwell(),forward=new THREE.Vector3(),toMirror=new THREE.Vector3();let near=false,shown=false,bellRemaining=0,mirrorActive=false;
 const ring=()=>{if(near){bell.ring();bellRemaining=6;invalidate();}};button.addEventListener('click',ring);
 function key(e){if(e.target?.tagName==='CANVAS'&&e.code==='Enter'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&near){e.preventDefault();ring();}}
 function reset(){dwell.reset();shown=false;caption.classList.remove('revealed');caption.hidden=true;}
 function blur(){near=false;button.hidden=true;reset();}
 addEventListener('keydown',key);addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
 /** In the zombie game the mirror is dull, dusty glass. Its stand-in reflects only sky, which glows at dusk. */
 let clean=null;
 function setDusty(on){
  if(on===Boolean(clean))return;
  if(on){
   blur();mirrorActive=mirror.visible=student.visible=false;for(const mesh of staticMirror)mesh.visible=true;
   clean=[...new Set(staticMirror.map(mesh=>mesh.material))].map(material=>({material,color:material.color.clone(),roughness:material.roughness,metalness:material.metalness}));
   for(const {material} of clean){material.color.set('#8f8c8e');material.roughness=.36;material.metalness=.45;}
  }else{
   for(const {material,color,roughness,metalness} of clean){material.color.copy(color);material.roughness=roughness;material.metalness=metalness;}
   clean=null;
  }
 }
 return {setDusty,get animating(){return bellRemaining>0||mirrorActive;},get mirrored(){return mirrorActive;},get reflectionRenders(){return reflectionRenders;},setQuality(quality){reflectionBudget.setQuality(quality);liveRange=quality==='low'?7:12;const target=mirror.getRenderTarget(),size=quality==='low'?256:512,samples=quality==='low'?0:4;if(target.width!==size||target.samples!==samples){target.samples=samples;drawn.clear();target.setSize(size,size);target.dispose();}invalidate();},setStudent(asset){mixer.stopAllAction();mixer.uncacheRoot(studentAsset.scene);student.remove(studentAsset.scene);disposeObject(studentAsset.scene);studentAsset=asset;student.add(asset.scene);asset.scene.traverse(o=>o.layers.set(1));mixer=new THREE.AnimationMixer(asset.scene);for(const clip of asset.animations)mixer.clipAction(clip).play();hasStudent=true;void prepareMirror();},prepareMirror,update(dt,time){
  const previousBellAngle=bellPivot.rotation.z;
  const active=walker.active&&!document.hidden&&document.hasFocus();near=active&&nearBell(camera.position.x,camera.position.z);button.hidden=!near;bellRemaining=Math.max(0,bellRemaining-dt);bell.update(dt);
  const distance=camera.position.distanceTo(mirror.position),visible=active&&mirrorReady&&distance<liveRange&&(distance<7||Math.abs(camera.position.x-mirror.position.x)<4)&&camera.position.z<mirror.position.z-.15;
  mirrorActive=visible;mirror.visible=visible;for(const mesh of staticMirror)mesh.visible=!visible;student.visible=visible;if(visible)mixer.update(dt);
  if(visible){student.position.copy(camera.position);student.position.y-=1.68;camera.getWorldDirection(forward);student.rotation.y=Math.atan2(forward.x,forward.z);}
  camera.getWorldDirection(forward);toMirror.copy(mirror.position).sub(camera.position).normalize();
  const looking=visible&&distance<7&&forward.dot(toMirror)>.93;
  if(dwell.update(looking,time)){if(!shown){shown=true;caption.hidden=false;void caption.offsetWidth;caption.classList.add('revealed');}}else if(shown||!looking)reset();
  return previousBellAngle!==bellPivot.rotation.z;
 },dispose(){closed=true;mixer.stopAllAction();mixer.uncacheRoot(studentAsset.scene);scene.remove(student);const materials=new Set(),textures=new Set();studentAsset.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const material of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])materials.add(material);});for(const material of materials){for(const value of Object.values(material))if(value?.isTexture)textures.add(value);material.dispose();}for(const texture of textures)texture.dispose();bell.dispose();reset();button.remove();caption.remove();removeEventListener('keydown',key);removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);mirror.getRenderTarget().dispose();mirror.geometry.dispose();mirror.material.dispose();scene.remove(mirror);}};
}
