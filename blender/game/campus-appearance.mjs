import * as THREE from 'three';
import {addHighClouds} from './campus-landscape.mjs';
import {Sky} from 'three/addons/objects/Sky.js';
import {campusLightPreset} from './campus-light-presets.mjs';
import {createCampusSurfaceMap,addCampusSurfaceDetail} from './campus-surface-detail.mjs';
/** Use tinted panes in the viewer without Three.js's extra scene-wide refraction pass. */
export function useTintedGlazing(root,{seeThrough=false}={}){
 const restore=[];
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(!material.transmission)continue;
   const {transmission,transparent,opacity}=material;
   const frontage=material.name==='Game / Exterior / subtle green clear glass';
   const color=frontage?material.color.clone():null;
   material.transmission=0;
   if(frontage)material.color.setRGB(.215,.37,.25);
   if(seeThrough){material.transparent=true;material.opacity=opacity*(1-transmission);}
   material.needsUpdate=true;
   restore.push(()=>{
    Object.assign(material,{transmission,transparent,opacity});
    if(color)material.color.copy(color);
    material.needsUpdate=true;
   });
  }
 });
 return ()=>{for(const callback of restore)callback();};
}

/** The lawn opens with the baked grass and gains the scanned grass nearby. These tints give both
 * the same average colour, so the field does not change colour in front of the visitor. */
export const lawnTint={baked:[1.243,.953,.625],scanned:[.9,1.01,1.35]};

/** Rendering-only refinements; source geometry, UVs and collision remain intact. */
export function refineCampusMaterials(root){
 const seen=new Set();let surfaceMap,hallFloor;
 const detail=(m,kind)=>{if(m.userData.campusSurfaceDetail)return;surfaceMap??=createCampusSurfaceMap();addCampusSurfaceDetail(m,surfaceMap,kind);};
 root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(m.name==='Game / Landscape / mixed tropical turf'){o.userData.noCastShadow=true;o.receiveShadow=true;}
  if(seen.has(m))continue;seen.add(m);
  if(m.name==='Game / Landscape / mixed tropical turf'){
   // The exported normal texture repeats 16 times per authored UV tile.
   // Keep subtle short-grass relief; the surface receives external shadows
   // but does not cast depth-map shadows onto itself (visible striping).
   m.normalScale?.setScalar(.075);m.roughness=.98;m.metalness=0;m.envMapIntensity=.08;m.color.setRGB(...lawnTint.baked);
   detail(m,'turf');
   for(const texture of [m.map,m.normalMap])if(texture){texture.anisotropy=8;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.needsUpdate=true;}
  }
  if(m.name.includes('court paint')){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;}
  if(m.name==='Game / Hall / polished green sports floor'){
   hallFloor=m;m.roughness=1;m.metalness=0;m.envMapIntensity=.08;m.normalScale?.setScalar(.22);
  }
  if(/plaster|masonry|concrete/i.test(m.name)){m.roughness=Math.max(m.roughness??0,.82);m.envMapIntensity=.2;if(/plaster|masonry/i.test(m.name))detail(m,'plaster');}
  if(m.name.startsWith('Game / Roof / fired clay tone')){m.color.set('#bac5cf');m.roughness=.93;m.envMapIntensity=.18;}
 }});
 return hallFloor;
}
// Neutral sheet #d8d9c9 under the mapped land cover, both toned to tropical green.
const landTone=new THREE.Color(.50,.62,.36);
const contextGround=new THREE.Color('#d8d9c9').multiply(landTone);

// Repaint noted in the 2025 photographs: white structure, cream infill panels and
// railings. The authored textures keep their wear; only the tint changes.
const repaint=new Map([
 ['Game / Material_401',[1.13,1.12,1.08]],['Game / Material_499',[1.13,1.12,1.08]],['Game / Material_458',[1.10,1.06,.96]],
 ['Game / Material_583',[1.10,1.09,1.05]],['Gallery limewash','#eee4c6'],['Sheltered concrete','#e4e2d8'],
 ['Painted steel balustrade','#e8dcae'],['Plaster window hood','#e9d79c'],['Painted jamb','#efece0'],
 ['Oxidised window frame','#4d5a54'],['Cast concrete sill','#dcd9cc'],
]);
export function repaintSchool(root){
 const seen=new Set();
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   const tint=repaint.get(m.name);
   if(!tint||seen.has(m)||m.userData.repainted)continue;
   seen.add(m);m.userData.repainted=true;
   if(Array.isArray(tint))m.color.setRGB(...tint);else m.color.set(tint);
  }
 });
}

/** Green the pale map sheet to the same tone as the ground beyond it. */
export function toneSurroundings(root){
 root.traverse(mesh=>{if(mesh.isMesh&&/land cover/i.test(mesh.material.name))mesh.material.color.copy(landTone);});
}

export function addCampusAtmosphere(scene){
 const sky=new Sky();sky.name='Campus / hazy outdoor sky';sky.scale.setScalar(10000);sky.frustumCulled=false;sky.userData.noCastShadow=true;
 sky.material.uniforms.mieCoefficient.value=.004;sky.material.uniforms.mieDirectionalG.value=.78;
 addHighClouds(sky);scene.add(sky);scene.fog=new THREE.Fog('#e4ded0',620,2100);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshStandardMaterial({color:contextGround,roughness:1}));
 ground.name='Campus / neutral context ground';ground.userData.noCastShadow=true;ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);
 let goldenHour=true;const environments=new Map();
 function setGoldenHour(golden){goldenHour=golden;const preset=campusLightPreset(golden);const uniforms=sky.material.uniforms;
  uniforms.sunPosition.value.fromArray(preset.skyDirection??preset.direction);uniforms.turbidity.value=preset.turbidity;uniforms.rayleigh.value=preset.rayleigh;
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
