import * as THREE from 'three';
/** Rendering-only refinements; source geometry, UVs and collision remain intact. */
export function refineCampusMaterials(root){
 const seen=new Set();
 root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(seen.has(m))continue;seen.add(m);
  if(m.name.includes('court paint')){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;}
  if(m.name.includes('polished green sports floor')){m.roughness=.72;m.metalness=0;m.envMapIntensity=.18;/* Remove the exaggerated highlight modulation, retain authored floor colour. */m.roughnessMap=null;m.normalScale?.setScalar(.22);}
  if(/plaster|masonry|concrete/i.test(m.name)){m.roughness=Math.max(m.roughness??0,.82);m.envMapIntensity=.2;}
  if(/fired clay/i.test(m.name)){m.roughness=.9;m.envMapIntensity=.18;}
 }});
}
export function addCampusAtmosphere(scene){
 // Muted horizon is visual context, not added geographic evidence.
 scene.fog=new THREE.Fog('#deddd0',500,1200);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.MeshStandardMaterial({color:'#d8d9c9',roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);return ground;
}
