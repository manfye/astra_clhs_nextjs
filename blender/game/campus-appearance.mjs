import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {campusLightPreset} from './campus-light-presets.mjs';
import {createCampusSurfaceMap,addCampusSurfaceDetail} from './campus-surface-detail.mjs';
/** Rendering-only refinements; source geometry, UVs and collision remain intact. */
export function refineCampusMaterials(root){
 const seen=new Set();let surfaceMap;
 const detail=(m,kind)=>{if(m.userData.campusSurfaceDetail)return;surfaceMap??=createCampusSurfaceMap();addCampusSurfaceDetail(m,surfaceMap,kind);};
 root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(m.name==='Game / Landscape / mixed tropical turf'){o.userData.noCastShadow=true;o.receiveShadow=true;}
  if(seen.has(m))continue;seen.add(m);
  if(m.name==='Game / Landscape / mixed tropical turf'){
   // The exported normal texture repeats 16 times per authored UV tile.
   // Keep subtle short-grass relief; the surface receives external shadows
   // but does not cast depth-map shadows onto itself (visible striping).
   m.normalScale?.setScalar(.075);m.roughness=.98;m.metalness=0;m.envMapIntensity=.08;
   detail(m,'turf');
   for(const texture of [m.map,m.normalMap])if(texture){texture.anisotropy=8;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.needsUpdate=true;}
  }
  if(m.name.includes('court paint')){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;}
  if(m.name.includes('polished green sports floor')){m.roughness=.72;m.metalness=0;m.envMapIntensity=.18;/* Remove the exaggerated highlight modulation, retain authored floor colour. */m.roughnessMap=null;m.normalScale?.setScalar(.22);}
  if(/plaster|masonry|concrete/i.test(m.name)){m.roughness=Math.max(m.roughness??0,.82);m.envMapIntensity=.2;if(/plaster|masonry/i.test(m.name))detail(m,'plaster');}
  if(/fired clay/i.test(m.name)){m.roughness=.9;m.envMapIntensity=.18;}
 }});
}
export function addCampusAtmosphere(scene){
 // Analytic outdoor atmosphere; no mountains, buildings or geographic claims added.
 const sky=new Sky();sky.name='Campus / hazy outdoor sky';sky.scale.setScalar(10000);sky.frustumCulled=false;sky.userData.noCastShadow=true;
 sky.material.uniforms.mieCoefficient.value=.004;sky.material.uniforms.mieDirectionalG.value=.78;
 scene.add(sky);scene.fog=new THREE.Fog('#e4ded0',500,1200);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshStandardMaterial({color:'#d8d9c9',roughness:1}));
 ground.name='Campus / neutral context ground';ground.userData.noCastShadow=true;ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);
 let goldenHour=true;const environments=new Map();
 function setGoldenHour(golden){goldenHour=golden;const preset=campusLightPreset(golden);const uniforms=sky.material.uniforms;
  uniforms.sunPosition.value.fromArray(preset.direction);uniforms.turbidity.value=preset.turbidity;uniforms.rayleigh.value=preset.rayleigh;
  scene.background=new THREE.Color(preset.horizon);scene.fog.color.set(preset.horizon);
 }
 function environment(renderer){
  if(!environments.has(goldenHour)){
   const generator=new THREE.PMREMGenerator(renderer),background=new THREE.Scene();
   const environmentSky=sky.clone();background.add(environmentSky);
   try{environments.set(goldenHour,generator.fromScene(background,.04));}
   finally{background.remove(environmentSky);generator.dispose();}
  }
  return environments.get(goldenHour).texture;
 }
 setGoldenHour(true);return {sky,ground,setGoldenHour,environment,dispose(){for(const target of environments.values())target.dispose();environments.clear();}};
}
