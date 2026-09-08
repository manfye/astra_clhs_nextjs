import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {bellInteraction} from './campus/bell-interaction.mjs';
import {nearBell} from './campus/bell-proximity.mjs';
import {MirrorDwell} from './campus/mirror-dwell.mjs';

export function installCampusInteractions({scene,campus,camera,walker,manifest,studentAsset}){
 const groups=manifest.groups,meshes=new Map();
 campus.traverse(o=>{if(o.isMesh&&o.userData.source_object)meshes.set(o.userData.source_object,o);});
 function members(label){return groups[label].objects.map(name=>{const mesh=meshes.get(name);if(!mesh)throw new Error(`Missing interactive mesh: ${name}`);return mesh;});}
 function regroup(label){const group=new THREE.Group();group.position.fromArray(groups[label].position);scene.add(group);group.updateMatrixWorld(true);for(const mesh of members(label))group.attach(mesh);return group;}
 const bellPivot=regroup('Bell swing pivot');
 const originalStudent=regroup('Student in white uniform and green shorts');originalStudent.visible=false;
 const student=new THREE.Group();student.add(studentAsset.scene);scene.add(student);
 const mixer=new THREE.AnimationMixer(studentAsset.scene);for(const clip of studentAsset.animations)mixer.clipAction(clip).play();
 student.traverse(o=>o.layers.set(1));student.visible=false;
 const staticMirror=members('Dewan foyer mirror');
 const mirror=new Reflector(new THREE.PlaneGeometry(4.2,2.65),{textureWidth:512,textureHeight:512,color:0xe2e5e1,clipBias:.003});
 mirror.position.fromArray(groups['Dewan foyer mirror'].position);mirror.rotation.y=Math.PI;mirror.camera.layers.enable(1);mirror.visible=false;scene.add(mirror);
 const button=document.createElement('button');button.className='campus-interact';button.hidden=true;button.textContent='E · Ring bell';document.body.append(button);
 const caption=document.createElement('p');caption.className='mirror-memory';caption.setAttribute('aria-live','polite');caption.hidden=true;
 let delay=0;for(const char of '当年的你，现在还好吗？'){const span=document.createElement('span');span.textContent=char;span.style.transitionDelay=`${delay}ms`;caption.append(span);delay+=char==='，'?480:190;}document.body.append(caption);
 const bell=bellInteraction(bellPivot,message=>{button.textContent=message||'E · Ring bell';});
 const dwell=new MirrorDwell(),forward=new THREE.Vector3(),toMirror=new THREE.Vector3();let near=false,shown=false;
 const ring=()=>{if(near)bell.ring();};button.addEventListener('click',ring);
 function key(e){if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&near){e.preventDefault();ring();}}
 function reset(){dwell.reset();shown=false;caption.classList.remove('revealed');caption.hidden=true;}
 function blur(){near=false;button.hidden=true;reset();}
 addEventListener('keydown',key);addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
 return {update(dt,time){
  const previousBellAngle=bellPivot.rotation.z;
  const active=walker.active&&!document.hidden&&document.hasFocus();near=active&&nearBell(camera.position.x,camera.position.z);button.hidden=!near;bell.update(dt);
  const distance=camera.position.distanceTo(mirror.position),visible=active&&distance<7&&camera.position.z<mirror.position.z-.15;
  mirror.visible=visible;for(const mesh of staticMirror)mesh.visible=!visible;student.visible=visible;if(visible)mixer.update(dt);
  if(visible){student.position.copy(camera.position);student.position.y-=1.68;camera.getWorldDirection(forward);student.rotation.y=Math.atan2(forward.x,forward.z);}
  camera.getWorldDirection(forward);toMirror.copy(mirror.position).sub(camera.position).normalize();
  const looking=visible&&forward.dot(toMirror)>.93;
  if(dwell.update(looking,time)){if(!shown){shown=true;caption.hidden=false;void caption.offsetWidth;caption.classList.add('revealed');}}else if(shown||!looking)reset();
  return previousBellAngle!==bellPivot.rotation.z;
 },dispose(){mixer.stopAllAction();mixer.uncacheRoot(studentAsset.scene);scene.remove(student);const materials=new Set(),textures=new Set();studentAsset.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const material of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])materials.add(material);});for(const material of materials){for(const value of Object.values(material))if(value?.isTexture)textures.add(value);material.dispose();}for(const texture of textures)texture.dispose();bell.dispose();reset();button.remove();caption.remove();removeEventListener('keydown',key);removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);mirror.getRenderTarget().dispose();mirror.geometry.dispose();mirror.material.dispose();scene.remove(mirror);}};
}
