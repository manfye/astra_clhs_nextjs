import * as THREE from 'three';
import {createMovingShadows} from './campus-moving-shadows.mjs';
import {campusLightPreset} from './campus-light-presets.mjs';
/** Cached, focus-following sun shadows. Geometry is static except for the bell. */
export function installCampusLighting({scene,camera,renderer,sun,fill,controls,walker,canopyBatches}){
 const coarse=matchMedia('(pointer: coarse)').matches;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const initial=campusLightPreset(true);sun.color.set(initial.sun);sun.intensity=initial.intensity;sun.castShadow=true;
 sun.shadow.mapSize.setScalar(coarse?1024:2048);sun.shadow.bias=-.00004;sun.shadow.normalBias=.08;
 sun.shadow.autoUpdate=false;scene.add(sun.target);
 const offset=new THREE.Vector3().fromArray(initial.direction),focus=new THREE.Vector3(),lastFocus=new THREE.Vector3(Infinity,Infinity,Infinity);
 let lastRadius=0,disposed=false,moving=null;
 function applyPreset(golden){
  const preset=campusLightPreset(golden);offset.fromArray(preset.direction);sun.color.set(preset.sun);sun.intensity=preset.intensity;
  if(fill){fill.color.set(preset.skyFill);fill.groundColor.set(preset.groundFill);fill.intensity=preset.fillIntensity;}
  scene.environmentIntensity=preset.environmentIntensity;renderer.toneMappingExposure=preset.exposure;
 }
 applyPreset(true);
 scene.traverse(o=>{
  if(!o.isMesh)return;
  if(o.userData.noCastShadow){o.castShadow=false;return;}
  const mats=Array.isArray(o.material)?o.material:[o.material];
  o.receiveShadow=true;o.castShadow=mats.every(m=>!m.transmission&&(!m.transparent||m.alphaTest>0));
  if(mats.some(m=>m.name.includes('court paint')))o.castShadow=false;
 });
 // Alpha-tested distant leaf cards cast their cutout silhouette.
 for(const list of canopyBatches)for(const batch of list){batch.castShadow=true;batch.receiveShadow=true;}
 function update(force=false){
  if(disposed)return;
  const walking=walker.active;
  focus.copy(walking?camera.position:controls.target);focus.y=0;
  // The walking shadow covers a 56 m square. Reuse it for steps within a 4 m cell.
  const grid=walking?4:1;
  focus.x=Math.round(focus.x/grid)*grid;focus.z=Math.round(focus.z/grid)*grid;
  const radius=walking?28:Math.max(18,Math.min(180,Math.ceil(camera.position.distanceTo(controls.target)*.7/4)*4));
  if(!force&&focus.distanceToSquared(lastFocus)<1&&radius===lastRadius)return;
  lastFocus.copy(focus);lastRadius=radius;sun.target.position.copy(focus);sun.position.copy(focus).add(offset);
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:650});sun.shadow.camera.updateProjectionMatrix();sun.target.updateMatrixWorld(true);sun.shadow.needsUpdate=true;
 }
 update(true);
 return {update,setQuality(quality){const size=quality==='low'?1024:2048;if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.setScalar(size);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true;}},setGoldenHour(golden){applyPreset(golden);update(true);},invalidate(){sun.shadow.needsUpdate=true;},/** The next frame draws the school's shadow again. */get pending(){return sun.shadow.needsUpdate;},
  /** Get the shadows of moving things ready ahead of the first game. */
  prepareMoving(){moving??=createMovingShadows({renderer,scene,sun});},
  /** Give the marked meshes in this group sun shadows that follow them, or stop with nothing. */
  follow(group){if(group||moving)(moving??=createMovingShadows({renderer,scene,sun})).follow(group);},
  dispose(){disposed=true;moving?.dispose();sun.shadow.map?.dispose();sun.shadow.mapPass?.dispose();scene.remove(sun.target);}};
}
